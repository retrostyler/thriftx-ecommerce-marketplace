import { getAdminDb } from "@/lib/firebaseAdmin";
import { NextResponse } from "next/server";

import {
  createShiprocketOrderWithMetadata,
  checkShiprocketServiceability,
  assignCourierAndGenerateAWB,
} from "../../../../lib/shipping/shiprocket/shiprocketHelpers";


function groupItemsBySeller(items) {
  const grouped = {};
  for (const item of items) {
    if (!grouped[item.sellerId]) grouped[item.sellerId] = [];
    grouped[item.sellerId].push(item);
  }
  return grouped;
}

function calculateShipmentWeight(items) {
  const BASE_WEIGHT = 0.5;
  const EXTRA_PER_ITEM = 0.5;
  if (items.length <= 1) return BASE_WEIGHT;
  return BASE_WEIGHT + (items.length - 1) * EXTRA_PER_ITEM;
}

function generateSubOrderId(orderId, index) {
  const suffix = String.fromCharCode(65 + index);
  return `${orderId}-${suffix}`;
}


function pickCheapestCourier(couriers = []) {
  if (!couriers.length) return null;

  return couriers.reduce((cheapest, current) => {
    if (!cheapest) return current;
    return current.rate < cheapest.rate ? current : cheapest;
  }, null);
}


export async function POST(req) {
  const db = getAdminDb();

  try {
    const { orderData } = await req.json();

    if (!orderData?.orderNumber) {
      return NextResponse.json(
        { error: "orderNumber missing" },
        { status: 400 }
      );
    }

    const mainOrderId = orderData.orderNumber;
    const orderRef = db.collection("orders").doc(mainOrderId);

    try {
      await db.runTransaction(async (tx) => {
        const existingOrder = await tx.get(orderRef);
        if (existingOrder.exists) return;

        for (const item of orderData.items) {
          const productRef = db.collection("products").doc(item.productId);
          const productSnap = await tx.get(productRef);

          if (!productSnap.exists) {
            throw new Error(`Product not found: ${item.productId}`);
          }

          const { stock } = productSnap.data();
          if (stock < item.quantity) {
            throw new Error(
              `Sold out: ${item.productName || item.productId}`
            );
          }

          tx.update(productRef, { stock: stock - item.quantity });
        }

        tx.set(orderRef, {
          ...orderData,
          payment_status: "paid",
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      });
    } catch (err) {
      return NextResponse.json(
        { error: err.message || "Item sold out" },
        { status: 409 }
      );
    }


    const grouped = groupItemsBySeller(orderData.items);
    let index = 0;
    const shipments = [];

    for (const sellerId of Object.keys(grouped)) {
      const items = grouped[sellerId];
      const subOrderId = generateSubOrderId(mainOrderId, index);
      const weight = calculateShipmentWeight(items);

      const sellerSnap = await db.collection("users").doc(sellerId).get();
      if (!sellerSnap.exists) {
        throw new Error(`Seller not found: ${sellerId}`);
      }

      const seller = sellerSnap.data();

      console.log(' Seller data:', {
        sellerId,
        hasShiprocketPickupLocation: !!seller.shiprocketPickupLocation,
        pickupLocation: seller.shiprocketPickupLocation
      });

      if (!seller.shiprocketPickupLocation) {
        console.error(`Seller ${sellerId} missing shiprocketPickupLocation`);
        throw new Error(
          `Shiprocket pickup not registered for seller ${sellerId}`
        );
      }

  

      await createShiprocketOrderWithMetadata(
        {
          orderId: subOrderId,
          orderNumber: subOrderId,
          buyerId: orderData.buyerId,
          shippingAddress: orderData.shippingAddress,
          items,
          total: items.reduce(
            (sum, i) => sum + i.price * i.quantity,
            0
          ),
          weight,
        },
        {
          uid: sellerId,
          shiprocketPickupLocation: seller.shiprocketPickupLocation,
          email: seller.email,
          fullName: seller.name,
        }
      );

      const couriers = await checkShiprocketServiceability({
        pickupPincode: seller.pickupPincode,
        deliveryPincode: orderData.shippingAddress.zipCode,
        weight,
        cod: false, 
      });

      const selectedCourier = pickCheapestCourier(couriers);
      if (!selectedCourier) {
        throw new Error(
          `No courier available for shipment ${subOrderId}`
        );
      }

      console.log(
        "[SHIPROCKET] Selected courier:",
        selectedCourier.courier_name,
        "Rate:",
        selectedCourier.rate
      );

      assignCourierAndGenerateAWB({
        orderId: subOrderId,
        courier_id: selectedCourier.courier_company_id,
      }).catch((err) => {
        console.error(
          "[SHIPROCKET][AWB FAILED]",
          subOrderId,
          err.message
        );
      });

      shipments.push(subOrderId);
      index++;
    }

    return NextResponse.json({
      success: true,
      orderId: mainOrderId,
      shipments,
      redirectUrl: `/payment-success?orderId=${mainOrderId}`,
    });

  } catch (err) {
    console.error("VERIFY PAYMENT ERROR:", err);
    return NextResponse.json(
      { error: err.message || "Internal server error" },
      { status: 500 }
    );
  }
}