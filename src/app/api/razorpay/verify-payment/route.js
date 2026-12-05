import { getAdminDb } from '@/lib/firebaseAdmin';
import { actorFor, apiError, ApiError, readJson, limitActor } from '@/lib/apiSecurity';
import { paymentSignatureValid, validId } from '@/lib/securityCore';
import { finalizePayment } from '@/lib/finalizePayment';
export async function POST(request) {
  try {
    const actor = await actorFor(request);
    await limitActor(actor, 'payment_verify', 30, 60000);
    const { razorpay_order_id: gatewayId, razorpay_payment_id: paymentId, razorpay_signature: signature } = await readJson(request);
    if (!validId(gatewayId) || !validId(paymentId)) throw new ApiError(400, 'Invalid payment identifiers');
    const intent = (await getAdminDb().collection('payment_intents').doc(gatewayId).get()).data();
    if (!intent || intent.buyerId !== actor.uid) throw new ApiError(404, 'Payment intent not found');
    if (!paymentSignatureValid(intent.gatewayOrderId, paymentId, signature, process.env.RAZORPAY_KEY_SECRET))
      throw new ApiError(400, 'Invalid payment signature');
    const result = await finalizePayment(gatewayId, paymentId);
    return Response.json(result, { status: result.refundReview ? 409 : 200 });
  } catch (error) { return apiError(error); }
}
