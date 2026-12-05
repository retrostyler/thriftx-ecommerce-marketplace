import { getAdminDb } from "@/lib/firebaseAdmin";


const BASE_URL = "https://apiv2.shiprocket.in/v1/external";


let cachedToken = null;
let tokenExpiry = 0;

async function getShiprocketToken() {
  if (cachedToken && Date.now() < tokenExpiry) {
    return cachedToken;
  }

  const res = await fetch(`${BASE_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: process.env.SHIPROCKET_EMAIL,
      password: process.env.SHIPROCKET_PASSWORD,
    }),
  });

  const data = await res.json();

  if (!data?.token) {
    console.error("Shiprocket authentication failed");
    throw new Error("Shiprocket auth failed");
  }

  cachedToken = data.token;
  tokenExpiry = Date.now() + 7 * 24 * 60 * 60 * 1000;

  return cachedToken;
}


function sanitizeFirestoreData(obj) {
  return Object.fromEntries(
    Object.entries(obj).filter(([_, v]) => v !== undefined)
  );
}


export async function updateShiprocketMetadata(orderId, data) {
  const db = getAdminDb();
  await db
    .collection("shiprocket_shipments")
    .doc(orderId)
    .set(
      sanitizeFirestoreData({ orderId, ...data, updatedAt: new Date() }),
      { merge: true }
    );
}

export async function getShiprocketMetadata(orderId) {
  const db = getAdminDb();
  const doc = await db
    .collection("shiprocket_shipments")
    .doc(orderId)
    .get();

  return doc.exists ? doc.data() : null;
}


export async function checkShiprocketServiceability({
  pickupPincode,
  deliveryPincode,
  weight,
  cod,
}) {
  const token = await getShiprocketToken();

  const url =
    `${BASE_URL}/courier/serviceability/?` +
    `pickup_postcode=${pickupPincode}` +
    `&delivery_postcode=${deliveryPincode}` +
    `&weight=${weight}` +
    `&cod=${cod ? 1 : 0}`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });

  const data = await res.json();

  if (!data?.data?.available_courier_companies) {
    throw new Error("Serviceability failed");
  }

  return data.data.available_courier_companies;
}


export async function createShiprocketOrderWithMetadata(
  orderData,
  sellerData
) {
  const existing = await getShiprocketMetadata(orderData.orderId);
  if (existing?.shipment_id) {
    return { success: true, metadata: existing, idempotent: true };
  }

  if (!sellerData.shiprocketPickupLocation) {
    throw new Error("Shiprocket pickup not registered for seller");
  }

  const token = await getShiprocketToken();

  const fullName = orderData.shippingAddress.fullName || "";
const nameParts = fullName.trim().split(" ");
const firstName = nameParts[0] || "Customer";
const lastName = nameParts.slice(1).join(" ") || "NA";

const subTotal = orderData.items.reduce(
  (sum, i) => sum + Number(i.price) * Number(i.quantity),
  0
);

const payload = {
  order_id: orderData.orderNumber,
  order_date: new Date().toISOString().slice(0, 10),

  pickup_location: sellerData.shiprocketPickupLocation,

  billing_customer_name: firstName,
  billing_last_name: lastName,
  billing_phone: String(orderData.shippingAddress.phone)
    .replace(/\D/g, "")
    .slice(-10),
  billing_email: orderData.shippingAddress.email || "",
  billing_address: orderData.shippingAddress.address,
  billing_city: orderData.shippingAddress.city,
  billing_state: orderData.shippingAddress.state,
  billing_pincode: String(orderData.shippingAddress.zipCode),
  billing_country: "India",

  shipping_is_billing: true,

  payment_method: "Prepaid",

  sub_total: subTotal,

  order_items: orderData.items.map((i) => ({
    name: i.productName,
    sku: i.sku || "THRIFT-ITEM",
    units: Number(i.quantity),
    selling_price: Number(i.price),
  })),

  weight: Number(orderData.weight || 0.5),
  length: 25,
  breadth: 20,
  height: 5,
};


  const res = await fetch(`${BASE_URL}/orders/create/adhoc`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const data = await res.json();

  if (!data?.shipment_id) {
    console.error("Shiprocket order creation failed");
    throw new Error(data?.message || "Order creation failed");
  }

  const metadata = {
    orderId: orderData.orderId,
    orderNumber: orderData.orderNumber,
    sellerId: sellerData.uid,
    buyerId: orderData.buyerId,
    shipment_id: data.shipment_id,
    status: "order_created",
    createdAt: new Date(),
  };

  await updateShiprocketMetadata(orderData.orderId, metadata);

  return { success: true, metadata, idempotent: false };
}


export async function assignCourierAndGenerateAWB({ orderId, courier_id }) {
  const db = getAdminDb();

  const metadata = await getShiprocketMetadata(orderId);
  if (!metadata?.shipment_id) {
    throw new Error("Shipment not ready for AWB");
  }

  if (metadata.awb) {
    return metadata.awb;
  }

  const token = await getShiprocketToken();

  const res = await fetch(`${BASE_URL}/courier/assign/awb`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      shipment_id: metadata.shipment_id,
      courier_id, 
    }),
  });

  const data = await res.json();

 const awbPayload = data?.response?.data;

if (!awbPayload?.awb_code) {
  console.error("Shiprocket AWB assignment failed");
  throw new Error("AWB generation failed");
}

await updateShiprocketMetadata(orderId, {
  awb: awbPayload.awb_code,
  shiprocket_order_id: awbPayload.order_id, 
  courier_id: awbPayload.courier_company_id,
  courier_name: awbPayload.courier_name || metadata.courier_name || null,
  status: "awb_assigned",
  awbGeneratedAt: new Date(),
});

  return awbPayload.awb_code;

}
 



export async function getOrCreateShiprocketLabel(orderId) {
  const metadata = await getShiprocketMetadata(orderId);
  if (!metadata?.shipment_id) {
    throw new Error("shipment_id missing");
  }

  if (metadata.labelUrl) {
    return { success: true, cached: true, labelUrl: metadata.labelUrl };
  }

  const token = await getShiprocketToken();

  const res = await fetch(`${BASE_URL}/courier/generate/label`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      shipment_id: [metadata.shipment_id],
    }),
  });

  const data = await res.json();

  if (!data?.label_url) {
    return { success: false, pending: true };
  }

  await updateShiprocketMetadata(orderId, {
    labelUrl: data.label_url,
    invoiceUrl: data.invoice_url,
    status: "label_generated",
  });

  return { success: true, labelUrl: data.label_url };
}


export async function trackShiprocketShipment({ orderId }) {
  const metadata = await getShiprocketMetadata(orderId);
  if (!metadata?.awb) {
    throw new Error("AWB missing");
  }

  const token = await getShiprocketToken();

  const res = await fetch(
    `${BASE_URL}/courier/track/awb/${metadata.awb}`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );

  const data = await res.json();
  if (!data?.tracking_data) {
    throw new Error("Invalid tracking response");
  }

  const track = data.tracking_data;

  const parentOrderId = metadata.orderId
    .split("-")
    .slice(0, 3)
    .join("-");

  const db = getAdminDb();

  await db.collection("orders").doc(parentOrderId).set(
    {
      tracking: {
        awb: metadata.awb,
        status: track.shipment_status,
        location: track.current_location || null,
        remark: track.current_status_body || null,
        courier: metadata.courier_name || null,
        trackingUrl: `https://shiprocket.co/tracking/${metadata.awb}`,
        updatedAt: new Date(),
      },
    },
    { merge: true }
  );

  return { success: true, tracking: track };
}