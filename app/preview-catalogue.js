const fs = require('node:fs');
const path = require('node:path');
const { database } = require('./db');

function slug(value) {
  return String(value || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'catalogue-item';
}

// Preview-only one-time seed: public catalogue fields only; never reads the
// private costing ledger. Refuses to mix with any existing product records.
async function importPreviewCatalogue() {
  if (process.env.VERCEL_ENV !== 'preview' || !process.env.STAGING_DATABASE_URL) {
    throw new Error('Public catalogue seeding is available only for the configured Preview database.');
  }
  const file = path.join(__dirname, 'assets', 'catalogue', 'products.json');
  const items = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!Array.isArray(items) || !items.length) throw new Error('The public catalogue is empty.');
  for (const item of items) {
    if (!item.sku || !item.name || !item.category || !(Number(item.price_inr) > 0) || !Number.isInteger(Number(item.stock_quantity)) || !item.image_url) {
      throw new Error('The public catalogue contains an invalid product row.');
    }
  }

  const client = await database().connect();
  try {
    await client.query('begin');
    await client.query("select pg_advisory_xact_lock(hashtext('market-hub-preview-public-catalogue-seed'))");
    const existing = await client.query('select count(*)::integer as total from products');
    if (Number(existing.rows[0].total) > 0) {
      const seeded = await client.query("select count(*)::integer as total from products where specifications->>'source_catalogue'='hemico'");
      if (Number(existing.rows[0].total) === items.length && Number(seeded.rows[0].total) === items.length) {
        await client.query('commit');
        return { products: items.length, categories: new Set(items.map(item => item.category)).size, alreadyImported: true };
      }
      throw new Error('Preview database is not empty; refusing to overwrite or mix catalogue data.');
    }

    const categories = [...new Set(items.map(item => item.category))];
    for (const category of categories) {
      await client.query('insert into categories (name, slug) values ($1, $2) on conflict (slug) do nothing', [category, slug(category)]);
    }
    const categoryRows = await client.query('select id, slug from categories where slug = any($1::text[])', [categories.map(slug)]);
    const categoryIds = new Map(categoryRows.rows.map(row => [row.slug, row.id]));
    const imported = [];
    for (let start = 0; start < items.length; start += 100) {
      const batch = items.slice(start, start + 100), values = [], params = [];
      batch.forEach((item, index) => {
        const at = index * 9;
        values.push(`($${at+1}::uuid,$${at+2}::text,$${at+3}::text,$${at+4}::text,$${at+5}::text,$${at+6}::jsonb,$${at+7}::numeric,$${at+8}::integer,$${at+9}::numeric,true,'published',now())`);
        params.push(categoryIds.get(slug(item.category)) || null, item.sku, item.name,
          `${slug(item.name)}-${slug(item.sku)}`, item.description || `Catalogue item. Pack size: ${item.pack_size || 1}.`,
          JSON.stringify({ source_catalogue: 'hemico', source_code: item.source_code, source_page: item.source_page, weight_grams: item.weight_grams, pack_size: item.pack_size, price_as_of: '2026-11-30' }),
          item.price_inr, item.stock_quantity, Number(item.weight_grams || 500) / 1000);
      });
      const result = await client.query(`insert into products (category_id,sku,name,slug,description,specifications,price_inr,stock_quantity,weight_kg,is_active,status,published_at) values ${values.join(',')} returning id,sku`, params);
      imported.push(...result.rows);
    }
    const bySku = new Map(imported.map(row => [String(row.sku), row.id]));
    for (let start = 0; start < items.length; start += 200) {
      const batch = items.slice(start, start + 200), values = [], params = [];
      batch.forEach((item, index) => {
        const at = index * 3;
        values.push(`($${at+1}::uuid,$${at+2}::text,$${at+3}::text,0)`);
        params.push(bySku.get(String(item.sku)), item.image_url, item.name);
      });
      await client.query(`insert into product_images (product_id,url,alt_text,sort_order) values ${values.join(',')}`, params);
    }
    await client.query('commit');
    return { products: imported.length, categories: categories.length, alreadyImported: false };
  } catch (error) {
    await client.query('rollback');
    throw error;
  } finally {
    client.release();
  }
}

module.exports = { importPreviewCatalogue };
