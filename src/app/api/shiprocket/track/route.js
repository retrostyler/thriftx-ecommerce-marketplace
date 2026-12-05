import { trackShipment } from '@/utils/shiprocket';
import { actorFor, apiError, ApiError, orderFor } from '@/lib/apiSecurity';
export async function GET(request) {
  try {
    const actor = await actorFor(request);
    const params = new URL(request.url).searchParams;
    const shipment = await orderFor(actor, params.get('orderId'));
    if (!shipment.awb) throw new ApiError(409, 'Tracking not available yet');
    const tracking = await trackShipment(shipment.awb);
    return Response.json({ success: true, data: tracking });
  } catch (error) { return apiError(error); }
}
