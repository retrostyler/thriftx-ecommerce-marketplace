import { actorFor, apiError, ApiError, readJson, orderFor } from '@/lib/apiSecurity';
import { getAwbForOrder } from '@/lib/shipping/shiprocket/getawbForOrder';
export async function POST(request) {
  try {
    const actor = await actorFor(request);
    const { orderId } = await readJson(request);
    const order = await orderFor(actor, orderId);
    if (order.awb) return Response.json({ success: true, awb: order.awb });
    if (!actor.admin && order.sellerId !== actor.uid) throw new ApiError(409, 'Tracking not available yet');
    const result = await getAwbForOrder(orderId);
    return Response.json({ success: true, awb: result.awb });
  } catch (error) { return apiError(error); }
}
