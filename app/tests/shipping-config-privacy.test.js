'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');

process.env.VERCEL_ENV='preview';
process.env.DELHIVERY_API_TOKEN='test-only-token';
process.env.DELHIVERY_CLIENT_NAME='Test client';
process.env.DELHIVERY_PICKUP_LOCATION='Private Test Warehouse';
process.env.DELHIVERY_COD_ENABLED='true';
process.env.SHIPROCKET_CHECKOUT_API_KEY='test-only-key';
process.env.SHIPROCKET_CHECKOUT_SECRET_KEY='test-only-secret';
process.env.SHIPROCKET_CHECKOUT_WEBHOOK_SECRET='test-only-webhook';
process.env.RAZORPAY_KEY_ID='test-only-public-key';
process.env.RAZORPAY_KEY_SECRET='test-only-secret';
process.env.SHIPROCKET_API_EMAIL='test@example.invalid';
process.env.SHIPROCKET_API_PASSWORD='test-only-secret';
process.env.SHIPROCKET_CHANNEL_ID='123';
const requestHandler=require('../server');

async function call(method,url){
  const response={writeHead(status,headers){this.status=status;this.headers=headers},end(body){this.body=body}};
  await requestHandler({method,url,headers:{host:'test.local'}},response);
  return response;
}

test('Preview config hides pickup location and disables live payment and shipment writes',async()=>{
  const response=await call('GET','/api/config/shipping');
  assert.equal(response.status,200);
  const body=JSON.parse(response.body);
  assert.deepEqual(Object.keys(body).sort(),['cashOnDelivery','provider','ready']);
  assert.equal(body.ready,false);
  assert.equal(body.cashOnDelivery,false);
  assert.equal(JSON.stringify(body).includes('Private Test Warehouse'),false);

  const payment=JSON.parse((await call('GET','/api/config/payment')).body);
  assert.equal(payment.ready,false);
  assert.equal('keyId' in payment,false);
  assert.deepEqual(JSON.parse((await call('GET','/api/config/shiprocket-checkout')).body),{ready:false,webhookReady:false});
  assert.deepEqual(JSON.parse((await call('GET','/api/config/shiprocket-shipping')).body),{ready:false,channelId:null});

  const checkout=await call('POST','/api/checkout/shiprocket/access-token');
  assert.equal(checkout.status,503);
  assert.match(JSON.parse(checkout.body).error,/disabled on Preview/);
  const shipment=await call('POST','/api/admin/delhivery/shipments/11111111-1111-4111-8111-111111111111');
  assert.equal(shipment.status,503);
  assert.match(JSON.parse(shipment.body).error,/disabled on Preview/);
});
