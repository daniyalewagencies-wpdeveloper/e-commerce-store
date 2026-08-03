import { NextResponse } from "next/server";
import crypto from "crypto";
import { createClient } from "@supabase/supabase-js";

// Initialize Supabase Admin client to write order records securely
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      // Order insertion payload
      userId,
      email,
      shippingAddress,
      billingAddress,
      shippingMethod,
      shippingCost,
      subtotal,
      discountAmount,
      taxAmount,
      total,
      couponCode,
      cartItems,
      isMock,
    } = body;

    const isMockPayment = isMock || razorpay_order_id?.startsWith("order_mock_");

    if (!isMockPayment) {
      // Verify signature
      const secret = process.env.Razorpay_SECRET_KEY || "";
      const generated_signature = crypto
        .createHmac("sha256", secret)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest("hex");

      const isSignatureValid = generated_signature === razorpay_signature;

      if (!isSignatureValid) {
        return NextResponse.json({ error: "Payment verification failed" }, { status: 400 });
      }
    }

    // Insert Order into Supabase
    const { data: orderData, error: orderError } = await supabaseAdmin
      .from("orders")
      .insert({
        user_id: userId || null,
        email,
        shipping_address: shippingAddress,
        billing_address: billingAddress,
        shipping_method: shippingMethod,
        shipping_cost: shippingCost,
        subtotal,
        discount_amount: discountAmount,
        tax_amount: taxAmount,
        total,
        coupon_code: couponCode || null,
        payment_status: "paid",
        fulfillment_status: "pending",
        razorpay_payment_id: razorpay_payment_id,
      })
      .select()
      .single();

    if (orderError || !orderData) {
      console.error("Supabase order insertion error:", orderError);
      return NextResponse.json({ error: "Failed to save order details" }, { status: 500 });
    }

    // Insert Order Items
    const itemsPayload = cartItems.map((item: any) => ({
      order_id: orderData.id,
      product_id: item.productId,
      variant_id: item.variantId || null,
      title: item.title,
      variant_info: item.variantInfo || null,
      quantity: item.quantity,
      unit_price: item.price,
      line_total: item.price * item.quantity,
    }));

    const { error: itemsError } = await supabaseAdmin
      .from("order_items")
      .insert(itemsPayload);

    if (itemsError) {
      console.error("Supabase order items insertion error:", itemsError);
      // We still have the order, so log it, but do not crash the verified payment redirect
    }

    // Create Order Timeline Event
    await supabaseAdmin.from("order_timeline").insert({
      order_id: orderData.id,
      status: "pending",
      note: isMockPayment 
        ? "Order created successfully. Payment processed via secure simulation." 
        : "Order created successfully. Payment processed via Razorpay.",
      created_by: userId || null,
    });

    return NextResponse.json({
      success: true,
      orderNumber: orderData.order_number,
      orderId: orderData.id,
    });
  } catch (error: any) {
    console.error("Order verification exception:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}
