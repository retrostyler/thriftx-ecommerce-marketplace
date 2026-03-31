import { getAdminDb } from "@/lib/firebaseAdmin";
import { getShiprocketToken } from "@/lib/shipping/shiprocket/auth";

const BASE_URL = "https://apiv2.shiprocket.in/v1/external";

export async function getAwbForOrder(orderId) {
  const db = getAdminDb();
  const ref = db.collection("shiprocket_shipments").doc(orderId);
  const snap = await ref.get();

  if (!snap.exists) {
    throw new Error("Shipment not found");
  }

  const shipment = snap.data();

  if (shipment.awb) {
    return { awb: shipment.awb, cached: true };
  }

  if (!shipment.shipment_id) {
    throw new Error("Shipment not ready for AWB");
  }

  const token = await getShiprocketToken();

  const res = await fetch(`${BASE_URL}/courier/assign/awb`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      shipment_id: shipment.shipment_id,
      courier_id: shipment.courier_id,
    }),
  });

  const data = await res.json();


  let awb =
    data?.awb_code ||
    data?.response?.data?.awb_code ||
    null;

  if (!awb && data?.response?.data?.awb_assign_error) {
    const match = data.response.data.awb_assign_error.match(/\b\d{10,}\b/);
    if (match) {
      awb = match[0];
    }
  }

  if (!awb) {
    await ref.set(
      {
        awbError: data,
        status: "awb_failed",
        updatedAt: new Date(),
      },
      { merge: true }
    );

    throw new Error("AWB not ready yet. Try again.");
  }

  await ref.set(
    {
      awb,
      awbError: null,
      status: "awb_assigned",
      updatedAt: new Date(),
    },
    { merge: true }
  );

  return { awb, cached: false };
}
