import { NextResponse } from "next/server";
import { getAwbForOrder } from "../../../../lib/shipping/shiprocket/getawbForOrder";

export async function POST(req) {
  try {
    const body = await req.json();
    console.log("[GET-AWB] Request body:", body);

    const { orderId } = body;

    if (!orderId) {
      throw new Error("orderId missing in request body");
    }

    const result = await getAwbForOrder(orderId);

    console.log("[GET-AWB] Success:", result);

    return NextResponse.json({
      success: true,
      awb: result.awb,
    });

  } catch (err) {
    console.error("GETAWB API ERROR ");
    console.error("Name:", err.name);
    console.error("Message:", err.message);
    console.error("Stack:", err.stack);

    return NextResponse.json(
      {
        success: false,
        error: err.message,
        stack: err.stack,
      },
      { status: 500 }
    );
  }
}
