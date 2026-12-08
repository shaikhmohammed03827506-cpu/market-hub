'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');

process.env.DELHIVERY_API_TOKEN='test-only-token';
process.env.DELHIVERY_CLIENT_NAME='Test client';
process.env.DELHIVERY_PICKUP_LOCATION='Private Test Warehouse';
process.env.DELHIVERY_COD_ENABLED='true';
const requestHandler=require('../server');

test('public shipping config reports status without disclosing the pickup location',async()=>{
  const response={writeHead(status,headers){this.status=status;this.headers=headers},end(body){this.body=body}};
  await requestHandler({method:'GET',url:'/api/config/shipping',headers:{host:'test.local'}},response);
  assert.equal(response.status,200);
  const body=JSON.parse(response.body);
  assert.deepEqual(Object.keys(body).sort(),['cashOnDelivery','provider','ready']);
  assert.equal(JSON.stringify(body).includes('Private Test Warehouse'),false);
});
