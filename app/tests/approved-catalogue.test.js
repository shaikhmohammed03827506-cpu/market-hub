'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { importApprovedCatalogue } = require('../approved-catalogue');

function makeDatabase(existingRows = []) {
  const calls = [];
  let nextId = 1;
  const categories = new Map();
  const products = new Map(existingRows.map(row => [String(row.sku).toLowerCase(), { ...row }]));
  const images = new Set();
  async function query(sql, params = []) {
    const text = String(sql).replace(/\s+/g, ' ').trim().toLowerCase();
    calls.push(text);
    if (['begin', 'commit', 'rollback'].includes(text) || text.startsWith('select pg_advisory_xact_lock')) return { rows: [] };
    if (text.startsWith('select id, sku, specifications from products')) {
      return { rows: params[0].flatMap(sku => products.has(String(sku).toLowerCase()) ? [products.get(String(sku).toLowerCase())] : []) };
    }
    if (text.startsWith('insert into categories')) {
      categories.set(params[1], { id: `category-${categories.size + 1}`, slug: params[1] });
      return { rows: [] };
    }
    if (text.startsWith('select id, slug from categories')) return { rows: params[0].flatMap(slug => categories.has(slug) ? [categories.get(slug)] : []) };
    if (text.startsWith('insert into products')) {
      const count = (text.match(/\(\$\d+::uuid/g) || []).length;
      const rows = [];
      for (let i = 0; i < count; i++) {
        const offset = i * 9;
        const sku = String(params[offset + 1]);
        const previous = products.get(sku.toLowerCase());
        const row = { id: previous?.id || `product-${nextId++}`, sku,
          stock_quantity: previous?.stock_quantity ?? Number(params[offset + 7]),
          specifications: JSON.parse(params[offset + 5]) };
        products.set(sku.toLowerCase(), row);
        rows.push({ id: row.id, sku });
      }
      return { rows };
    }
    if (text.startsWith('insert into product_images')) {
      const count = params.length / 3;
      for (let i = 0; i < count; i++) images.add(`${params[i * 3]}:${params[i * 3 + 1]}`);
      return { rows: [] };
    }
    throw new Error(`Unexpected query: ${text}`);
  }
  return { calls, products, images, connect: async () => ({ query, release() {} }) };
}

const sample = [
  { sku: 'SZ-1', name: 'Approved Item', category: 'Home & Kitchen', price_inr: 299, stock_quantity: 100, image_url: '/assets/catalogue/item.jpg', source_code: 'SZ-1', source_page: 1, weight_grams: 250 }
];

test('approved catalogue import adds products/images without deleting existing data', async () => {
  const db = makeDatabase();
  const result = await importApprovedCatalogue({ database: () => db, items: sample });
  assert.deepEqual(result, { products: 1, categories: 1, alreadyImported: false });
  assert.equal(db.products.get('sz-1').sku, 'SZ-1');
  assert.equal(db.images.size, 1);
  assert.equal(db.calls.some(sql => sql.startsWith('delete ')), false);
});

test('approved catalogue import refuses to replace a manually managed SKU and rolls back', async () => {
  const db = makeDatabase([{ id: 'keep-me', sku: 'SZ-1', specifications: { brand: 'Manual' } }]);
  await assert.rejects(() => importApprovedCatalogue({ database: () => db, items: sample }), /conflicts with a manually managed product/);
  assert.equal(db.products.get('sz-1').id, 'keep-me');
  assert.equal(db.calls.at(-1), 'rollback');
});

test('rerunning the approved catalogue import does not reset sold stock to the starting quantity', async () => {
  const db = makeDatabase([{ id: 'managed-product', sku: 'SZ-1', stock_quantity: 42,
    specifications: { source_catalogue: 'hemico', source_code: 'SZ-1', source_page: 1 } }]);
  const result = await importApprovedCatalogue({ database: () => db, items: sample });
  assert.equal(result.alreadyImported, true);
  assert.equal(db.products.get('sz-1').stock_quantity, 42);
});
