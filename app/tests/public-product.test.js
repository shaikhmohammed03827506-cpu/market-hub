'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {publicProduct}=require('../public-product');

test('public product projection hides private sourcing, inventory and checkout metadata',()=>{
  const result=publicProduct({
    id:'product-1',sku:'SKU-1',name:'Useful item',price_inr:250,stock_quantity:8,
    status:'published',published_at:'2026-12-08T00:00:00Z',is_active:true,
    checkout_product_id:123456,low_stock_variants:[{sku:'SKU-1',stock_quantity:2}],
    specifications:{Material:'Steel',source:{url:'https://supplier.invalid/item',id:'S-1'},source_catalogue:'vendor-a',source_page:19,source_code:'V-1',supplier_unit_cost_inr:75,purchase_cost:80,wholesale_price:100,pack_size:1},
    variants:[{id:'variant-1',sku:'SKU-1-BLUE',price_inr:250,stock_quantity:8,checkout_variant_id:123457,barcode:'000111222333',options:{Colour:'Blue'}}]
  });

  assert.equal(result.name,'Useful item');
  assert.equal(result.price_inr,250);
  assert.equal(result.stock_quantity,8);
  assert.deepEqual(result.specifications,{Material:'Steel',pack_size:1});
  assert.deepEqual(result.variants,[{id:'variant-1',sku:'SKU-1-BLUE',price_inr:250,stock_quantity:8,options:{Colour:'Blue'}}]);
  for(const key of ['checkout_product_id','status','published_at','is_active','low_stock_variants']) assert.equal(key in result,false);
});
