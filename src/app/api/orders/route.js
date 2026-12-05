import { getAdminDb } from '@/lib/firebaseAdmin';
import { actorFor, apiError } from '@/lib/apiSecurity';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const actor = await actorFor(request);
    const userId = actor.uid;
    if (searchParams.has('userId') && searchParams.get('userId') !== actor.uid) return Response.json({ error: 'Forbidden' }, { status: 403 });

    if (!userId) {
      return Response.json(
        { error: 'User ID required' },
        { status: 400 }
      );
    }

    const adminDb = getAdminDb();

    const buyerOrdersQuery = adminDb
      .collection('orders')
      .where('buyerId', '==', userId)
      .orderBy('createdAt', 'desc')
      .limit(50);

    const buyerSnapshot = await buyerOrdersQuery.get();
    const buyerOrders = buyerSnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
      type: 'purchase',
    }));

    const sellerOrdersQuery = adminDb
      .collection('orders')
      .where('sellerId', '==', userId)
      .orderBy('createdAt', 'desc')
      .limit(50);

    const sellerSnapshot = await sellerOrdersQuery.get();
    const sellerOrders = sellerSnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
      type: 'sale',
    }));

    const allOrders = [...buyerOrders, ...sellerOrders].sort((a, b) => {
      const dateA =
        a.createdAt?.toDate?.() || new Date(a.createdAt || 0);
      const dateB =
        b.createdAt?.toDate?.() || new Date(b.createdAt || 0);
      return dateB.getTime() - dateA.getTime();
    });

    return Response.json({ orders: allOrders });

  } catch (error) {
    return apiError(error);
  }
}