

import { getAdminDb } from "@/lib/firebaseAdmin";
import { actorFor, apiError } from "@/lib/apiSecurity";
import { ownsOrder, validId } from "@/lib/securityCore";

export async function GET(request, { params }) {
  try {
    const actor = await actorFor(request);
    const adminDb = getAdminDb();
    const { orderId } = await params;

    if (!validId(orderId)) {
      return Response.json(
        { error: "orderId is required" },
        { status: 400 }
      );
    }

    const orderDoc = await adminDb.collection("orders").doc(orderId).get();

    if (!orderDoc.exists || !ownsOrder(actor, orderDoc.data())) {
      return Response.json(
        { error: "Order not found" },
        { status: 404 }
      );
    }

    const orderData = {
      id: orderDoc.id,
      ...orderDoc.data(),
      createdAt: orderDoc.data().createdAt?.toDate?.()?.toISOString() || orderDoc.data().createdAt,
      updatedAt: orderDoc.data().updatedAt?.toDate?.()?.toISOString() || orderDoc.data().updatedAt,
    };

    return Response.json({
      success: true,
      order: orderData,
    });

  } catch (error) {
    return apiError(error);
  }
}