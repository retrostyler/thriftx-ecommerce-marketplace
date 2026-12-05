import { cancelShipment } from '@/utils/shiprocket';
import { getAdminDb } from '@/lib/firebaseAdmin';
import { actorFor, apiError, ApiError, readJson, orderFor } from '@/lib/apiSecurity';
export async function POST(request) {
  try {
    const actor = await actorFor(request);
    const { orderId, reason } = await readJson(request);
    const shipment = await orderFor(actor, orderId, true);
    if (!shipment.awb) throw new ApiError(409, 'Shipment does not have a tracking number');
    const result = await cancelShipment(shipment.awb);
    if (!result || result.success === false) throw new ApiError(502, 'Carrier cancellation failed');
    const db = getAdminDb();
    const ref = db.collection('shiprocket_shipments').doc(orderId);
    if (!(await ref.get()).exists) throw new ApiError(409, 'Shipment metadata unavailable');
    await ref.update({ shipping_status: 'cancellation_requested', cancellation_reason: String(reason || '').slice(0,200), updatedAt: new Date() });
    return Response.json({ success: true, message: 'Cancellation requested' });
  } catch (error) { return apiError(error); }
}
