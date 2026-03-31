import { getAdminDb } from "@/lib/firebaseAdmin";
import { getShiprocketToken } from "./auth";

const BASE_URL = "https://apiv2.shiprocket.in/v1/external";

export async function getShiprocketLabelForOrder(orderId) {
  const db = getAdminDb();
  const ref = db.collection("shiprocket_shipments").doc(orderId);
  const snap = await ref.get();

  if (!snap.exists) {
    throw new Error("Shipment not found");
  }

  const shipment = snap.data();

  if (shipment.labelUrl || shipment.invoiceUrl || shipment.manifestUrl) {
    return {
      labelUrl: shipment.labelUrl || null,
      invoiceUrl: shipment.invoiceUrl || null,
      manifestUrl: shipment.manifestUrl || null,
      cached: true,
    };
  }

  if (!shipment.awb || !shipment.shipment_id || !shipment.orderNumber) {
    throw new Error("Shipment not ready for label");
  }

  const token = await getShiprocketToken();

  let labelUrl = shipment.labelUrl || null;

  if (!labelUrl) {
    const labelRes = await fetch(`${BASE_URL}/courier/generate/label`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        shipment_id: [shipment.shipment_id],
      }),
    });

    const labelData = await labelRes.json();
    labelUrl = labelData?.label_url || null;
  }

  let invoiceUrl = shipment.invoiceUrl || null;

  if (!invoiceUrl) {
    const invoiceRes = await fetch(
      `${BASE_URL}/orders/print/invoice`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ids: [shipment.shipment_id], 
        }),
      }
    );

    const invoiceData = await invoiceRes.json();
    invoiceUrl = invoiceData?.invoice_url || null;
  }

  let manifestUrl = shipment.manifestUrl || null;

  if (!manifestUrl) {
    const manifestRes = await fetch(
      `${BASE_URL}/manifests/generate`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          shipment_id: [shipment.shipment_id],
        }),
      }
    );

    const manifestData = await manifestRes.json();
    manifestUrl = manifestData?.manifest_url || null;
  }

  await ref.set(
    {
      labelUrl,
      invoiceUrl,
      manifestUrl,
      status: "label_generated",
      updatedAt: new Date(),
    },
    { merge: true }
  );

  return {
    labelUrl,
    invoiceUrl,
    manifestUrl,
    cached: false,
  };
}
