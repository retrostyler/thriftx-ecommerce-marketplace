import Razorpay from 'razorpay';
import { getAdminDb } from '@/lib/firebaseAdmin';
import { actorFor, apiError, readJson, limitActor } from '@/lib/apiSecurity';
import { prepareCheckout } from '@/lib/checkoutSecurity';

export async function POST(request) {
  try {
    const actor = await actorFor(request);
    await limitActor(actor, 'checkout', 10, 60000);
    const db = getAdminDb();
    const intent = await prepareCheckout(db, actor, await readJson(request));
    const gateway = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });
    const order = await gateway.orders.create({ amount: intent.amount, currency: 'INR',
      receipt: intent.orderNumber, notes: { orderNumber: intent.orderNumber, buyerId: actor.uid } });
    await db.collection('payment_intents').doc(order.id).create({
      ...intent, gatewayOrderId: order.id, createdAt: new Date(), state: 'pending'
    });
    return Response.json({ success: true, order, orderNumber: intent.orderNumber });
  } catch (error) { return apiError(error); }
}
