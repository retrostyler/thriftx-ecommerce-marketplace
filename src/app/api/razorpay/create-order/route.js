import Razorpay from "razorpay";

export async function POST(request) {
  try {
    const body = await request.json();

    const {
      total_amount,
      subtotal,
      tax_amount,
      delivery_fee,
      receipt,
      notes,
    } = body;

    const amount = Number(total_amount);

    if (!amount || amount <= 0) {
      return Response.json(
        { success: false, message: "Invalid total amount" },
        { status: 400 }
      );
    }

    const razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });

    const options = {
      amount: Math.round(amount * 100), // paise
      currency: "INR",
      receipt: receipt || `rcpt_${Date.now()}`,
      notes: {
        subtotal: subtotal ?? null,
        tax_amount: tax_amount ?? null,
        delivery_fee: delivery_fee ?? null,
        total_amount: amount,
        ...notes,
      },
    };

    const order = await razorpay.orders.create(options);

    return Response.json(
      {
        success: true,
        order,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Razorpay create-order error:", error);

    return Response.json(
      {
        success: false,
        message: "Failed to create Razorpay order",
        error: error.message,
      },
      { status: 500 }
    );
  }
}