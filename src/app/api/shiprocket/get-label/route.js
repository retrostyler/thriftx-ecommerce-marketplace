import { actorFor, apiError, readJson, orderFor, ApiError } from '@/lib/apiSecurity';
import { getShiprocketLabelForOrder } from '@/lib/shipping/shiprocket/getLabelForOrder';
export async function POST(request) {
  try {
    const actor = await actorFor(request);
    const { orderId } = await readJson(request);
    const shipment = await orderFor(actor, orderId);
    if (!actor.admin && shipment.sellerId !== actor.uid) {
      if (!shipment.invoiceUrl) throw new ApiError(409, 'Invoice not available yet');
      return Response.json({ success: true, invoiceUrl: shipment.invoiceUrl });
    }
    const result = await getShiprocketLabelForOrder(orderId);
    return Response.json({ success: true, ...result });
  } catch (error) { return apiError(error); }
}
