import { apiError, ApiError, readRaw } from '@/lib/apiSecurity';
import { getAdminDb } from '@/lib/firebaseAdmin';
import { validId, webhookSignatureValid } from '@/lib/securityCore';
import { finalizePayment } from '@/lib/finalizePayment';

export async function POST(request) {
  try {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!secret) throw new ApiError(503, 'Webhook not configured');
    const raw = await readRaw(request, 131072);
    if (!webhookSignatureValid(raw, request.headers.get('x-razorpay-signature'), secret))
      throw new ApiError(401, 'Invalid webhook signature');
    let event;
    try { event = JSON.parse(raw.toString('utf8')); } catch { throw new ApiError(400, 'Invalid webhook JSON'); }
    if (event?.event !== 'payment.captured') return Response.json({ success: true, ignored: true });
    const payment = event.payload?.payment?.entity;
    if (!validId(payment?.order_id) || !validId(payment?.id)) throw new ApiError(400, 'Invalid payment event');
    const intent = await getAdminDb().collection('payment_intents').doc(payment.order_id).get();
    if (!intent.exists) {
      // Return a retryable response in case the checkout intent has not yet been persisted.
      throw new ApiError(503, 'Payment requires reconciliation');
    }
    const result = await finalizePayment(payment.order_id, payment.id);
    return Response.json({ success: true, refundReview: Boolean(result.refundReview) });
  } catch (error) { return apiError(error); }
}
