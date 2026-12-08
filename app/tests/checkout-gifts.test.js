const test=require('node:test');
const assert=require('node:assert/strict');
const {eligibleCheckoutGiftSkus}=require('../db');

test('under ₹499 no checkout gift is included, including first orders',()=>{
  for(const subtotalInr of [0,1,498]){
    assert.deepEqual(eligibleCheckoutGiftSkus({subtotalInr,hasPreviousOrder:false}),[]);
    assert.deepEqual(eligibleCheckoutGiftSkus({subtotalInr,hasPreviousOrder:true}),[]);
  }
});

test('₹499 through ₹998 earns exactly one mystery gift',()=>{
  for(const subtotalInr of [499,799,998]){
    assert.deepEqual(eligibleCheckoutGiftSkus({subtotalInr,hasPreviousOrder:false}),['MH-GIFT-MYSTERY']);
    assert.deepEqual(eligibleCheckoutGiftSkus({subtotalInr,hasPreviousOrder:true}),['MH-GIFT-MYSTERY']);
  }
});

test('₹999+ returning customers get only one Limited Edition Tumbler',()=>{
  for(const subtotalInr of [999,1000,10000000]){
    assert.deepEqual(eligibleCheckoutGiftSkus({subtotalInr,hasPreviousOrder:true}),['MH-GIFT-TUMBLER']);
  }
});

test('₹999+ first orders get one mystery gift and one Limited Edition Tumbler',()=>{
  assert.deepEqual(eligibleCheckoutGiftSkus({subtotalInr:999,hasPreviousOrder:false}),['MH-GIFT-MYSTERY','MH-GIFT-TUMBLER']);
  assert.deepEqual(eligibleCheckoutGiftSkus({subtotalInr:1499,hasPreviousOrder:false}),['MH-GIFT-MYSTERY','MH-GIFT-TUMBLER']);
});

test('negative subtotal is treated as zero',()=>{
  assert.deepEqual(eligibleCheckoutGiftSkus({subtotalInr:-50,hasPreviousOrder:false}),[]);
});
