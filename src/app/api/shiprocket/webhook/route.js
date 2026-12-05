import { getAdminDb } from '@/lib/firebaseAdmin';
import { apiError, ApiError, readJson } from '@/lib/apiSecurity';
import { secretMatches } from '@/lib/securityCore';
import { createHash } from 'node:crypto';

export async function POST(request) {
  try {
    if (!process.env.SHIPROCKET_WEBHOOK_TOKEN) throw new ApiError(503, 'Webhook not configured');
    if (!secretMatches(request.headers.get('x-api-key'), process.env.SHIPROCKET_WEBHOOK_TOKEN))
      throw new ApiError(401, 'Invalid webhook token');
    const event = await readJson(request, 131072);
    const db = getAdminDb();
    const awb = String(event.awb || event.awb_code || '');
    const shipmentId = String(event.shipment_id || '');
    const status = event.current_status || event.status;
    if ((!awb && !shipmentId) || (awb && !/^[A-Za-z0-9_-]{1,64}$/.test(awb)) ||
        (shipmentId && !/^\d{1,30}$/.test(shipmentId)) || typeof status !== 'string' ||
        !status.trim() || status.length > 100) throw new ApiError(400, 'Invalid shipment event');
    const collection = db.collection('shiprocket_shipments');
    let candidates = [];
    if (shipmentId) {
      for (const id of [shipmentId, Number(shipmentId)]) {
        const q = await collection.where('shipment_id', '==', id).limit(2).get();
        candidates.push(...q.docs);
      }
    } else {
      const q = await collection.where('awb', '==', awb).limit(2).get();
      candidates = q.docs;
    }
    candidates = [...new Map(candidates.map(d => [d.id,d])).values()];
    if (candidates.length !== 1) throw new ApiError(404, 'Shipment not found');
    const shipment = candidates[0];
    const data = shipment.data();
    if (awb && data.awb && String(data.awb) !== awb) throw new ApiError(409, 'Shipment identifiers conflict');
    const parentId = shipment.id.replace(/-[A-Z]$/, '');
    const order = db.collection('orders').doc(parentId);
    const eventKey = createHash('sha256').update(JSON.stringify([shipment.id, awb, shipmentId, status, event.current_timestamp || event.delivered_date || event.event_time || '', event.status_code || ''])).digest('hex');
    const eventRef = db.collection('shipping_events').doc(eventKey);
    await db.runTransaction(async tx => {
      const [previous, freshShipment, parent] = await Promise.all([tx.get(eventRef),tx.get(shipment.ref),tx.get(order)]);
      if (previous.exists) return;
      if (!freshShipment.exists || !parent.exists) throw new ApiError(404, 'Shipment not found');
      const terminal = ['delivered','cancelled','rto delivered','rto_delivered'];
      const previousStatus = String(freshShipment.data().shipping_status || '').toLowerCase();
      const nextStatus = status.trim().toLowerCase();
      const eventTime = Date.parse(event.current_timestamp || event.event_time || '');
      const lastEventTime = freshShipment.data().lastCarrierEventAt?.toMillis?.() || 0;
      const stale = (Number.isFinite(eventTime) && eventTime < lastEventTime) ||
        (terminal.includes(previousStatus) && previousStatus !== nextStatus);
      tx.create(eventRef, { shipmentId: shipment.id, status: nextStatus, receivedAt: new Date(), ignored: stale });
      if (stale) return;
      const patch = { shipping_status: nextStatus, updatedAt: new Date() };
      if (Number.isFinite(eventTime)) patch.lastCarrierEventAt = new Date(eventTime);
      if (typeof event.etd === 'string' && event.etd.length <= 80) patch.estimated_delivery = event.etd;
      if (typeof event.courier_name === 'string' && event.courier_name.length <= 100) patch.courier_name = event.courier_name;
      tx.update(shipment.ref, patch);
      tx.update(order, { shipping_status: nextStatus, updatedAt: new Date() });
    });
    return Response.json({ success: true });
  } catch (error) { return apiError(error); }
}
export async function GET() { return Response.json({ status: 'active' }); }
