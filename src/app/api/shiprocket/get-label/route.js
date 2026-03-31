import { NextResponse } from "next/server";
import { getShiprocketLabelForOrder } from
  "../../../../lib/shipping/shiprocket/getLabelForOrder";

export async function POST(req) {
  try {
    const { orderId } = await req.json();

    if (!orderId) {
      return NextResponse.json(
        {
          success: false,
          error: "orderId required",
        },
        { status: 400 }
      );
    }
    
    const {
      labelUrl,
      invoiceUrl,
      manifestUrl,
      cached,
    } = await getShiprocketLabelForOrder(orderId);

    return NextResponse.json({
      success: true,
      labelUrl,
      invoiceUrl,
      manifestUrl,
      cached,
    });
  } catch (err) {
    console.error("[SHIPROCKET][LABEL+INVOICE+MANIFEST ERROR]", err);

    return NextResponse.json(
      {
        success: false,
        error: err.message || "Documents not ready yet",
      },
      { status: 500 }
    );
  }
}
