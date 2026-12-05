import { getAdminAuth, getAdminDb } from '@/lib/firebaseAdmin';
import { ownsOrder, validId } from './securityCore';
export class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export function apiError(error) {
  if (error instanceof ApiError) return Response.json({ success: false, error: error.message, message: error.message }, { status: error.status });
  console.error('API request failed', error?.code || error?.name || 'Error');
  return Response.json({ success: false, error: 'Request failed' }, { status: 500 });
}
export async function actorFor(request) {
  const header = request.headers.get('authorization') || '';
  if (!header.startsWith('Bearer ') || header.length > 8192) throw new ApiError(401, 'Authentication required');
  let token;
  try { token = await getAdminAuth().verifyIdToken(header.slice(7), true); }
  catch { throw new ApiError(401, 'Invalid or expired session'); }
  const profile = (await getAdminDb().collection('users').doc(token.uid).get()).data();
  if (profile?.isActive === false || profile?.status === 'banned') throw new ApiError(403, 'Account disabled');
  return { uid: token.uid, email: token.email || '', admin: token.role === 'admin' || token.role === 'superadmin', seller: profile?.role === 'seller' };
}
export async function requireAdmin(request) {
  const actor = await actorFor(request);
  if (!actor.admin) throw new ApiError(403, 'Administrator required');
  return actor;
}
export async function orderFor(actor, id, sellerOnly = false) {
  if (!validId(id)) throw new ApiError(400, 'Invalid order ID');
  const db = getAdminDb();
  const shipment = await db.collection('shiprocket_shipments').doc(id).get();
  const order = shipment.exists ? shipment.data() : (await db.collection('orders').doc(id).get()).data();
  if (!ownsOrder(actor, order) || (sellerOnly && !actor.admin && (!actor.seller || order.sellerId !== actor.uid))) throw new ApiError(404, 'Order not found');
  return order;
}
export async function readRaw(request, maxBytes = 65536) {
  if (Number(request.headers.get('content-length')) > maxBytes) throw new ApiError(413, 'Request too large');
  const reader = request.body?.getReader();
  if (!reader) throw new ApiError(400, 'Invalid JSON');
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) { await reader.cancel(); throw new ApiError(413, 'Request too large'); }
      chunks.push(Buffer.from(value));
    }
  } finally { reader.releaseLock(); }
  return Buffer.concat(chunks);
}
export async function readJson(request, maxBytes = 65536) {
  const raw = await readRaw(request, maxBytes);
  try { const value = JSON.parse(raw.toString('utf8')); if (!value || Array.isArray(value) || typeof value !== 'object') throw new Error(); return value; }
  catch { throw new ApiError(400, 'Invalid JSON'); }
}

export async function limitActor(actor, action, maximum, windowMs) {
  const now = Date.now(), window = Math.floor(now / windowMs);
  const ref = getAdminDb().collection('api_rate_limits').doc(actor.uid + '_' + action + '_' + window);
  await getAdminDb().runTransaction(async tx => {
    const snapshot = await tx.get(ref);
    const count = snapshot.data()?.count || 0;
    if (count >= maximum) throw new ApiError(429, 'Too many requests; try again shortly');
    tx.set(ref, { count: count + 1, expiresAt: new Date((window + 2) * windowMs) });
  });
}
