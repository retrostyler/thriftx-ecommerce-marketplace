

import { getAdminDb } from "@/lib/firebaseAdmin";

export async function GET(request, { params }) {
  const adminDb = getAdminDb();

  try {
    const { orderId } = params;

    if (!orderId) {
      return Response.json(
        { error: "orderId is required" },
        { status: 400 }
      );
    }

    const orderDoc = await adminDb.collection("orders").doc(orderId).get();

    if (!orderDoc.exists) {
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
    console.error("Error fetching order:", error);

    return Response.json(
      {
        success: false,
        error: "Failed to fetch order",
        message: error.message,
      },
      { status: 500 }
    );
  }
}