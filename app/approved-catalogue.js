'use strict';

const fs = require('node:fs');
const path = require('node:path');

function slug(value) {
  return String(value || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'catalogue-item';
}

function validateCatalogue(items) {
  if (!Array.isArray(items) || !items.length) throw new Error('The public catalogue is empty.');
  const skus = new Set();
  for (const item of items) {
    if (!item || !item.sku || !item.name || !item.category || !(Number(item.price_inr) > 0) ||
        !Number.isInteger(Number(item.stock_quantity)) || Number(item.stock_quantity) < 0 || !item.image_url) {
      throw new Error('The public catalogue contains an invalid product row.');
    }
    const sku = String(item.sku).trim().toLowerCase();
    if (skus.has(sku)) throw new Error('The public catalogue contains duplicate product SKUs.');
    skus.add(sku);
  }
}

// Add/update only products owned by the approved HEMICO catalogue. Existing
// customer/order data, unrelated products, supplier cost tables, and images are
// never deleted. Conflicting manual SKUs stop the whole transaction.
async function importApprovedCatalogue({ database, items, cataloguePath } = {}) {
  if (!items) {
    const file = cataloguePath || path.join(__dirname, 'assets', 'catalogue', 'products.json');
    items = JSON.parse(fs.readFileSync(file, 'utf8'));
  }
  validateCatalogue(items);
  const db = database || require('./db').database;
  const client = await db().connect();
  try {
    await client.query('begin');
    await client.query("select pg_advisory_xact_lock(hashtext('market-hub-approved-public-catalogue-import'))");
    const skus = items.map(item => String(item.sku));
    const existing = await client.query('select id, sku, specifications from products where sku = any($1::text[]) for update', [skus]);
    const existingBySku = new Map(existing.rows.map(row => [String(row.sku).toLowerCase(), row]));
    for (const item of items) {
      const row = existingBySku.get(String(item.sku).toLowerCase());
      if (row && row.specifications?.source_catalogue !== 'hemico' &&
          !(row.specifications?.source_code && row.specifications?.source_page)) {
        throw new Error('A catalogue SKU conflicts with a manually managed product; no products were changed.');
      }
    }

    const categories = [...new Set(items.map(item => String(item.category)))];
    for (const category of categories) {
      await client.query('insert into categories (name, slug) values ($1, $2) on conflict (slug) do update set name = excluded.name, is_active = true', [category, slug(category)]);
    }
    const categoryRows = await client.query('select id, slug from categories where slug = any($1::text[])', [categories.map(slug)]);
    const categoryIds = new Map(categoryRows.rows.map(row => [row.slug, row.id]));
    const imported = [];

    for (let start = 0; start < items.length; start += 100) {
      const batch = items.slice(start, start + 100), values = [], params = [];
      batch.forEach((item, index) => {
        const at = index * 9;
        values.push(`($${at+1}::uuid,$${at+2}::text,$${at+3}::text,$${at+4}::text,$${at+5}::text,$${at+6}::jsonb,$${at+7}::numeric,$${at+8}::integer,$${at+9}::numeric,true,'published',now())`);
        params.push(categoryIds.get(slug(item.category)) || null, String(item.sku), String(item.name),
          `${slug(item.name)}-${slug(item.sku)}`, item.description || `Single item. Pack size: ${item.pack_size || 1}.`,
          JSON.stringify({ source_catalogue: 'hemico', source_code: item.source_code, source_page: item.source_page,
            weight_grams: item.weight_grams, pack_size: item.pack_size, price_as_of: '2026-11-30' }),
          Number(item.price_inr), Number(item.stock_quantity), Number(item.weight_grams || 500) / 1000);
      });
      const result = await client.query(`insert into products (category_id,sku,name,slug,description,specifications,price_inr,stock_quantity,weight_kg,is_active,status,published_at) values ${values.join(',')}
        on conflict (sku) do update set category_id=excluded.category_id,name=excluded.name,slug=excluded.slug,description=excluded.description,specifications=excluded.specifications,price_inr=excluded.price_inr,stock_quantity=excluded.stock_quantity,weight_kg=excluded.weight_kg,is_active=true,status='published',published_at=coalesce(products.published_at,now()),updated_at=now()
        returning id,sku`, params);
      imported.push(...result.rows);
    }

    const productIds = new Map(imported.map(row => [String(row.sku), row.id]));
    for (let start = 0; start < items.length; start += 200) {
      const batch = items.slice(start, start + 200), values = [], params = [];
      batch.forEach((item, index) => {
        const at = index * 3;
        values.push(`($${at+1}::uuid,$${at+2}::text,$${at+3}::text,0)`);
        params.push(productIds.get(String(item.sku)), String(item.image_url), String(item.name));
      });
      await client.query(`insert into product_images (product_id,url,alt_text,sort_order)
        select incoming.product_id,incoming.url,incoming.alt_text,incoming.sort_order
        from (values ${values.join(',')}) as incoming(product_id,url,alt_text,sort_order)
        where not exists (select 1 from product_images current where current.product_id=incoming.product_id and current.url=incoming.url)`, params);
    }

    await client.query('commit');
    return { products: imported.length, categories: categories.length, alreadyImported: existing.rows.length === items.length };
  } catch (error) {
    try { await client.query('rollback'); } catch {}
    throw error;
  } finally {
    client.release();
  }
}

module.exports = { importApprovedCatalogue, validateCatalogue };
