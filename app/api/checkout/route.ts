import { NextResponse } from "next/server";
import { razorpay } from "@/lib/Razorpay";

export async function POST(request: Request) {
  try {
    const { amount, receipt } = await request.json();

    if (!amount || amount <= 0) {
      return NextResponse.json({ error: "Invalid amount" }, { status: 400 });
    }

    const isPlaceholder = 
      !process.env.NEXT_PUBLIC_Razorpay_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_Razorpay_PUBLISHABLE_KEY.includes("yourkeyid") ||
      process.env.NEXT_PUBLIC_Razorpay_PUBLISHABLE_KEY.includes("placeholder");

    if (isPlaceholder) {
      return NextResponse.json({
        id: `order_mock_${Math.random().toString(36).slice(2, 11)}`,
        amount: Math.round(amount * 100),
        currency: "PKR",
        isMock: true,
      });
    }

    // Amount in Razorpay is in subunit (1 PKR = 100 Paisa)
    const options = {
      amount: Math.round(amount * 100),
      currency: "PKR",
      receipt: receipt || `rec_${Date.now()}`,
    };

    const order = await razorpay.orders.create(options);

    return NextResponse.json({
      id: order.id,
      amount: order.amount,
      currency: order.currency,
    });
  } catch (error: any) {
    console.error("Razorpay order creation error, falling back to mock:", error);
    const { amount } = await request.clone().json().catch(() => ({ amount: 0 }));
    return NextResponse.json({
      id: `order_mock_${Math.random().toString(36).slice(2, 11)}`,
      amount: Math.round((amount || 0) * 100),
      currency: "PKR",
      isMock: true,
    });
  }
}
