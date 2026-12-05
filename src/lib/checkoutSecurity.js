import { randomUUID } from 'node:crypto';
import { ApiError } from './apiSecurity';
import { calculatePrice, validId } from './securityCore';

export async function prepareCheckout(db, actor, input) {
  if (!Array.isArray(input.items) || !input.items.length || input.items.length > 30) throw new ApiError(400, 'Invalid cart');
  if (input.appliedCoupons?.length) throw new ApiError(409, 'Coupon checkout is temporarily unavailable; remove coupons and retry');
  const quantities = new Map();
  for (const item of input.items) {
    if (!validId(item.productId) || !Number.isSafeInteger(item.quantity) || item.quantity < 1 || item.quantity > 50)
      throw new ApiError(400, 'Invalid cart item');
    const quantity = (quantities.get(item.productId) || 0) + item.quantity;
    if (quantity > 50) throw new ApiError(400, 'Invalid quantity');
    quantities.set(item.productId, quantity);
  }
  const docs = await Promise.all([...quantities.keys()].map(id => db.collection('products').doc(id).get()));
  const items = docs.map(doc => {
    const p = doc.data(), quantity = quantities.get(doc.id);
    if (!p || p.approvalStatus !== 'approved' || p.isLive !== true || !validId(p.sellerId) ||
      !Number.isSafeInteger(p.stock) || p.stock < quantity || p.sellerId === actor.uid ||
      typeof p.price !== 'number' || !Number.isFinite(p.price) || p.price <= 0)
      throw new ApiError(409, 'An item is unavailable; refresh your cart');
    const item = { productId: doc.id, productName: String(p.title || p.name || 'Product').slice(0, 100),
      sellerId: p.sellerId, quantity, price: p.price, sku: doc.id };
    if (Array.isArray(p.images) && typeof p.images[0] === 'string') item.image = p.images[0];
    return item;
  });
  const sellers = new Set(items.map(i => i.sellerId));
  if (sellers.size !== 1) throw new ApiError(409, 'Please check out items from one seller at a time');
  const sellerId = items[0].sellerId;
  const address = input.shippingAddress;
  const required = ['fullName','email','phone','address','city','state','zipCode'];
  if (!address || required.some(k => typeof address[k] !== 'string' || !address[k].trim() || address[k].length > 250) ||
      !/^[1-9][0-9]{5}$/.test(address.zipCode) || !/^\+?[0-9 ()-]{10,18}$/.test(address.phone) ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address.email)) throw new ApiError(400, 'Invalid shipping address');
  const shippingAddress = Object.fromEntries(required.map(k => [k, address[k].trim()]));
  let price;
  try { price = calculatePrice(items); } catch { throw new ApiError(400, 'Invalid cart total'); }
  if (!Number.isFinite(input.total) || Math.round(input.total * 100) !== price.amount)
    throw new ApiError(409, 'Cart price changed; refresh your cart');
  const orderNumber = 'ORD-' + new Date().toISOString().slice(2,10).replace(/-/g,'') + '-' + randomUUID().replace(/-/g,'').slice(0,20).toUpperCase();
  return { amount: price.amount, buyerId: actor.uid, sellerId, orderNumber, items, shippingAddress,
    userId: actor.uid, user: { name: shippingAddress.fullName, email: shippingAddress.email, phone: shippingAddress.phone },
    subtotal: price.subtotal / 100, shipping: 0, mandatoryCharge: price.fee / 100,
    tax: price.tax / 100, total: price.amount / 100, appliedCoupons: [], status: 'pending' };
}
