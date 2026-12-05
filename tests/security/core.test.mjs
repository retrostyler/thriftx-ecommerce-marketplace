import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { secretMatches, webhookSignatureValid, paymentSignatureValid, paymentMatches, ownsOrder, validId, calculatePrice } from '../../src/lib/securityCore.js';

test('signature must match the stored gateway order and payment ID', () => {
  const signature = createHmac('sha256','test-key').update('order_1|pay_1').digest('hex');
  assert.equal(paymentSignatureValid('order_1','pay_1',signature,'test-key'), true);
  for (const [order,pay,sig,key] of [
    ['order_2','pay_1',signature,'test-key'], ['order_1','pay_2',signature,'test-key'],
    ['order_1','pay_1','bad','test-key'], ['order_1','pay_1',signature,''],
    ['order_1','pay_1',signature,'other-key']
  ]) assert.equal(paymentSignatureValid(order,pay,sig,key),false);
});
test('webhook token fails closed and compares exact bytes', () => {
  assert.equal(secretMatches('secret','secret'),true);
  assert.equal(secretMatches('secret ','secret'),false);
  assert.equal(secretMatches('',''),false);
  assert.equal(secretMatches(null,'secret'),false);
});
test('captured payment must match amount, currency and order', () => {
  const intent={gatewayOrderId:'order_1',amount:11880};
  const payment={status:'captured',order_id:'order_1',currency:'INR',amount:11880};
  assert.equal(paymentMatches(payment,intent),true);
  for (const patch of [{status:'authorized'},{status:'failed'},{amount:1},{currency:'USD'},{order_id:'order_2'}])
    assert.equal(paymentMatches({...payment,...patch},intent),false);
});
test('only participants and administrators own orders', () => {
  const order={buyerId:'buyer',sellerId:'seller'};
  assert.equal(ownsOrder({uid:'buyer'},order),true);
  assert.equal(ownsOrder({uid:'seller'},order),true);
  assert.equal(ownsOrder({uid:'other'},order),false);
  assert.equal(ownsOrder({uid:'admin',admin:true},order),true);
  assert.equal(ownsOrder(null,order),false);
  assert.equal(ownsOrder({uid:'buyer'},undefined),false);
});
test('prices are computed in integer paise with server fee and tax', () => {
  assert.deepEqual(calculatePrice([{quantity:2,price:50}]),{subtotal:10000,fee:1000,tax:800,amount:11800});
  assert.deepEqual(calculatePrice([{quantity:1,price:99.99}]),{subtotal:9999,fee:1000,tax:800,amount:11799});
  for (const item of [{quantity:-1,price:100},{quantity:1.5,price:100},{quantity:1,price:0},{quantity:1,price:Infinity},{quantity:51,price:100}])
    assert.throws(()=>calculatePrice([item]));
});
test('document IDs cannot contain path separators or whitespace', () => {
  assert.equal(validId('ORD-261205-ABC-A'),true);
  for(const id of [null,'','../orders','a/b','a b','x'.repeat(129)]) assert.equal(validId(id),false);
});

test('gateway webhook signatures cover the exact raw bytes', () => {
  const body = Buffer.from('{"event":"payment.captured"}');
  const signature = createHmac('sha256','webhook-secret').update(body).digest('hex');
  assert.equal(webhookSignatureValid(body,signature,'webhook-secret'),true);
  assert.equal(webhookSignatureValid(Buffer.from('{"event": "payment.captured"}'),signature,'webhook-secret'),false);
  assert.equal(webhookSignatureValid(body,signature,''),false);
});
