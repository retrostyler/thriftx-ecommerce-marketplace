import { createHmac, timingSafeEqual } from 'node:crypto';

export function secretMatches(actual, expected) {
  if (typeof actual !== 'string' || typeof expected !== 'string' || !expected) return false;
  const a = Buffer.from(actual), b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
export function paymentSignatureValid(orderId, paymentId, signature, secret) {
  if (![orderId, paymentId, signature, secret].every(x => typeof x === 'string' && x.length)) return false;
  return secretMatches(signature, createHmac('sha256', secret).update(orderId + '|' + paymentId).digest('hex'));
}
export function validId(value) {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(value);
}
export function ownsOrder(actor, order) {
  return Boolean(actor && order && (actor.admin || order.buyerId === actor.uid || order.sellerId === actor.uid));
}
export function paymentMatches(payment, intent) {
  return Boolean(payment && intent && payment.status === 'captured' &&
    payment.order_id === intent.gatewayOrderId && payment.currency === 'INR' &&
    Number.isSafeInteger(intent.amount) && payment.amount === intent.amount);
}
export function calculatePrice(items) {
  let subtotal = 0;
  for (const item of items) {
    if (!Number.isSafeInteger(item.quantity) || item.quantity < 1 || item.quantity > 50 ||
        !Number.isFinite(item.price) || item.price <= 0) throw new Error('Invalid item');
    const paise = Math.round(item.price * 100);
    if (!Number.isSafeInteger(paise) || paise < 1 || paise > 10000000) throw new Error('Invalid price');
    subtotal += paise * item.quantity;
  }
  const fee = 1000;
  const tax = Math.floor((subtotal + fee) * 0.08 / 100) * 100;
  const amount = subtotal + fee + tax;
  if (!Number.isSafeInteger(amount) || amount > 100000000) throw new Error('Invalid total');
  return { subtotal, fee, tax, amount };
}

export function webhookSignatureValid(raw, signature, secret) {
  if (!Buffer.isBuffer(raw) || typeof secret !== 'string' || !secret || typeof signature !== 'string') return false;
  return secretMatches(signature, createHmac('sha256', secret).update(raw).digest('hex'));
}
