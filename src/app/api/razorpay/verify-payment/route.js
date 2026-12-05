import Razorpay from 'razorpay';
import { getAdminDb } from '@/lib/firebaseAdmin';
import { actorFor, apiError, ApiError, readJson, limitActor } from '@/lib/apiSecurity';
import { paymentSignatureValid, paymentMatches, validId } from '@/lib/securityCore';
import { createShiprocketOrderWithMetadata, checkShiprocketServiceability, assignCourierAndGenerateAWB } from '@/lib/shipping/shiprocket/shiprocketHelpers';

export async function POST(request) {
  try {
    const actor = await actorFor(request);
    await limitActor(actor, "payment_verify", 30, 60000);
    const db = getAdminDb();
    const { razorpay_order_id: gatewayId, razorpay_payment_id: paymentId, razorpay_signature: signature } = await readJson(request);
    if (!validId(gatewayId) || !validId(paymentId)) throw new ApiError(400, 'Invalid payment identifiers');
    const intentRef = db.collection('payment_intents').doc(gatewayId);
    const snap = await intentRef.get();
    const intent = snap.data();
    if (!intent || intent.buyerId !== actor.uid) throw new ApiError(404, 'Payment intent not found');
    if (!paymentSignatureValid(intent.gatewayOrderId, paymentId, signature, process.env.RAZORPAY_KEY_SECRET))
      throw new ApiError(400, 'Invalid payment signature');
    const gateway = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });
    const payment = await gateway.payments.fetch(paymentId);
    if (!paymentMatches(payment, intent)) throw new ApiError(409, 'Payment not confirmed as captured for this order');
    const orderRef = db.collection('orders').doc(intent.orderNumber);
    const paymentRef = db.collection('verified_payments').doc(paymentId);
    const outcome = await db.runTransaction(async tx => {
      const [fresh, existing, used] = await Promise.all([tx.get(intentRef), tx.get(orderRef), tx.get(paymentRef)]);
      if (existing.exists) {
        if (existing.data().razorpay_payment_id !== paymentId || existing.data().buyerId !== actor.uid)
          throw new ApiError(409, 'Order already exists');
        return 'existing';
      }
      if (used.exists && used.data().gatewayOrderId !== gatewayId) throw new ApiError(409, 'Payment already used');
      if (!fresh.exists || fresh.data().buyerId !== actor.uid) throw new ApiError(404, 'Payment intent not found');
      const refs = intent.items.map(item => db.collection('products').doc(item.productId));
      const products = await Promise.all(refs.map(ref => tx.get(ref)));
      if (products.some((p,i) => !p.exists || !Number.isSafeInteger(p.data().stock) || p.data().stock < intent.items[i].quantity ||
         p.data().sellerId !== intent.items[i].sellerId || p.data().approvalStatus !== 'approved' || p.data().isLive !== true)) {
        tx.set(paymentRef, { gatewayOrderId: gatewayId, orderNumber: intent.orderNumber, state: 'refund_review', updatedAt: new Date() });
        tx.update(intentRef, { state: 'refund_review', paymentId, updatedAt: new Date() });
        return 'refund_review';
      }
      if (fresh.data().state === 'refund_review') return 'refund_review';
      products.forEach((p,i) => tx.update(refs[i], { stock: p.data().stock - intent.items[i].quantity }));
      const { state, gatewayOrderId, amount, createdAt, ...order } = intent;
      tx.create(orderRef, { ...order, payment_status: 'paid', razorpay_order_id: gatewayId,
        razorpay_payment_id: paymentId, shipping_status: 'processing', createdAt: new Date(), updatedAt: new Date() });
      tx.create(paymentRef, { gatewayOrderId: gatewayId, orderNumber: intent.orderNumber, state: 'verified', createdAt: new Date() });
      tx.update(intentRef, { state: 'verified', paymentId, updatedAt: new Date() });
      return 'created';
    });
    if (outcome === 'refund_review') throw new ApiError(409, 'Payment captured but stock unavailable. Contact support for refund review.');
    const subOrderId = intent.orderNumber + '-A';
    // Only the transaction winner starts fulfillment; failures require reconciliation, never a second automatic shipment.
    if (outcome === 'created') {
      try {
        const seller = (await db.collection('users').doc(intent.sellerId).get()).data();
        if (!seller?.shiprocketPickupLocation) throw new Error('Pickup unavailable');
        const weight = 0.5 * intent.items.reduce((sum,i) => sum + i.quantity,0);
        await createShiprocketOrderWithMetadata({ orderId: subOrderId, orderNumber: subOrderId,
          buyerId: actor.uid, shippingAddress: intent.shippingAddress, items: intent.items,
          total: intent.subtotal, weight }, { uid: intent.sellerId, shiprocketPickupLocation: seller.shiprocketPickupLocation,
          email: seller.email, fullName: seller.name });
        const couriers = await checkShiprocketServiceability({ pickupPincode: seller.pickupPincode || seller.pickupAddress?.pincode,
          deliveryPincode: intent.shippingAddress.zipCode, weight, cod: false });
        const courier = Array.isArray(couriers) && couriers.filter(c => Number.isFinite(Number(c.rate))).sort((a,b) => Number(a.rate)-Number(b.rate))[0];
        if (!courier) throw new Error('No courier');
        await assignCourierAndGenerateAWB({ orderId: subOrderId, courier_id: courier.courier_company_id });
        await orderRef.update({ shipping_status: 'shipment_created', updatedAt: new Date() });
      } catch {
        await orderRef.update({ shipping_status: 'manual_review', updatedAt: new Date() });
      }
    }
    return Response.json({ success: true, orderId: intent.orderNumber, redirectUrl: '/orders/' + intent.orderNumber });
  } catch (error) { return apiError(error); }
}
