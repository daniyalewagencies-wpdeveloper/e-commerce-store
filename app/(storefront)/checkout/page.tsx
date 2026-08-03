"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronRight, ShieldCheck, CreditCard, CheckCircle, ArrowLeft } from "lucide-react";
import { useCart } from "@/hooks/useCart";
import { useAuth } from "@/hooks/useAuth";
import { formatCurrency } from "@/lib/utils";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import useToast from "@/components/ui/Toast";

export default function CheckoutPage() {
  const router = useRouter();
  const toast = useToast();
  const { items, subtotal, clearCart } = useCart();
  const { user } = useAuth();

  // Redirect if cart is empty
  useEffect(() => {
    if (items.length === 0) {
      router.push("/cart");
    }
  }, [items, router]);

  // Steps: 1 = Shipping, 2 = Review & Place Order
  const [step, setStep] = useState(1);
  const [isProcessing, setIsProcessing] = useState(false);
  const [savedCoupon, setSavedCoupon] = useState<{ code: string; type: "percentage" | "fixed"; value: number } | null>(null);

  // Form Fields
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState(user?.email || "");
  const [phone, setPhone] = useState("");
  const [addressLine1, setAddressLine1] = useState("");
  const [addressLine2, setAddressLine2] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [zip, setZip] = useState("");
  const [country, setCountry] = useState("Pakistan");

  const [shippingMethod, setShippingMethod] = useState("standard");
  const shippingCost = shippingMethod === "express" ? 350 : 150;

  useEffect(() => {
    try {
      const stored = localStorage.getItem("lux_applied_coupon");
      if (stored) setSavedCoupon(JSON.parse(stored));
    } catch { localStorage.removeItem("lux_applied_coupon"); }
  }, []);

  const discountAmount = savedCoupon ? Math.min(savedCoupon.type === "percentage" ? subtotal * (savedCoupon.value / 100) : savedCoupon.value, subtotal) : 0;
  const estimatedTax = (subtotal - discountAmount) * 0.18;
  const finalTotal = subtotal - discountAmount + estimatedTax + shippingCost;

  // Sync user email if logged in later
  useEffect(() => {
    if (user?.email) {
      setEmail(user.email);
    }
  }, [user]);

  // Load Razorpay Script
  const loadRazorpay = () => {
    return new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName || !email || !phone || !addressLine1 || !city || !state || !zip) {
      toast.error("Please fill in all required shipping fields");
      return;
    }
    setStep(2);
  };

  const handlePayment = async () => {
    setIsProcessing(true);
    
    try {
      // 1. Create order on server side
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: finalTotal,
          receipt: `rcpt_${Date.now().toString().slice(-6)}`,
        }),
      });

      const orderData = await res.json();
      if (!orderData || !orderData.id) {
        throw new Error(orderData.error || "Failed to create transaction order");
      }

      // 2. Handle simulated mock transaction
      if (orderData.isMock) {
        toast.info("Simulating secure payment gateway transaction...");
        setTimeout(async () => {
          try {
            const verifyRes = await fetch("/api/checkout/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                razorpay_order_id: orderData.id,
                razorpay_payment_id: "pay_mock_" + Math.random().toString(36).substr(2, 9),
                razorpay_signature: "mock_signature",
                userId: user?.id || null,
                email,
                shippingAddress: { fullName, phone, addressLine1, addressLine2, city, state, zip, country },
                billingAddress: { fullName, phone, addressLine1, addressLine2, city, state, zip, country },
                shippingMethod,
                shippingCost,
                subtotal,
                discountAmount,
                taxAmount: estimatedTax,
                total: finalTotal,
                couponCode: savedCoupon?.code,
                cartItems: items,
                isMock: true,
              }),
            });

            const verifyData = await verifyRes.json();
            if (verifyData.success) {
              clearCart();
              toast.success("Order placed successfully!");
              router.replace(`/checkout/confirmation?orderNumber=${verifyData.orderNumber}&orderId=${verifyData.orderId}`);
            } else {
              toast.error(verifyData.error || "Order placement verification failed");
              setIsProcessing(false);
            }
          } catch (e) {
            console.error("Verification error:", e);
            toast.error("Internal order confirmation failure");
            setIsProcessing(false);
          }
        }, 1500);
        return;
      }

      // 3. Load Razorpay Script for real payment
      const scriptLoaded = await loadRazorpay();
      if (!scriptLoaded) {
        toast.error("Failed to load payment gateway script");
        setIsProcessing(false);
        return;
      }

      // 4. Open Razorpay Checkout Modal
      const options = {
        key: process.env.NEXT_PUBLIC_Razorpay_PUBLISHABLE_KEY || "rzp_test_placeholder",
        amount: orderData.amount,
        currency: orderData.currency,
        name: "LuxStore",
        description: "Premium Curated Purchases",
        order_id: orderData.id,
        handler: async function (response: any) {
          // Verification check payload
          try {
            const verifyRes = await fetch("/api/checkout/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                // Order metadata
                userId: user?.id || null,
                email,
                shippingAddress: { fullName, phone, addressLine1, addressLine2, city, state, zip, country },
                billingAddress: { fullName, phone, addressLine1, addressLine2, city, state, zip, country },
                shippingMethod,
                shippingCost,
                subtotal,
                discountAmount,
                taxAmount: estimatedTax,
                total: finalTotal,
                couponCode: savedCoupon?.code,
                cartItems: items,
              }),
            });

            const verifyData = await verifyRes.json();
            if (verifyData.success) {
              clearCart();
              toast.success("Payment completed successfully!");
              router.replace(`/checkout/confirmation?orderNumber=${verifyData.orderNumber}&orderId=${verifyData.orderId}`);
            } else {
              toast.error(verifyData.error || "Payment verification failed");
            }
          } catch (e) {
            console.error("Verification error:", e);
            toast.error("Internal payment confirmation failure");
          }
        },
        prefill: {
          name: fullName,
          email: email,
          contact: phone,
        },
        theme: {
          color: "#1A1A1A",
        },
        modal: {
          ondismiss: function () {
            toast.info("Transaction cancelled by customer");
            setIsProcessing(false);
          },
        },
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.open();
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Payment processing exception");
      setIsProcessing(false);
    }
  };

  return (
    <div className="font-sans max-w-[1440px] mx-auto px-6 md:px-16 py-12 md:py-20">
      <h1 className="text-3xl font-serif text-[#1A1A1A] mb-8 text-center md:text-left">Checkout</h1>

      {/* Multi-step indicator bar */}
      <div className="max-w-xl mx-auto md:mx-0 mb-12 flex items-center justify-between relative">
        <div className="absolute left-0 right-0 h-0.5 bg-[#E5E5E0] top-1/2 -translate-y-1/2 -z-10" />
        <div 
          className="absolute left-0 h-0.5 bg-accent top-1/2 -translate-y-1/2 -z-10 transition-all duration-300"
          style={{ width: step === 1 ? "0%" : "100%" }}
        />
        
        {/* Step 1 badge */}
        <div className="flex flex-col items-center">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold font-sans transition-colors duration-200 border-2 ${
            step >= 1 ? "bg-accent text-white border-accent" : "bg-white text-[#6B6B6B] border-[#E5E5E0]"
          }`}>
            1
          </div>
          <span className="text-[10px] uppercase font-bold tracking-widest text-[#1A1A1A] mt-2">Shipping</span>
        </div>

        {/* Step 2 badge */}
        <div className="flex flex-col items-center">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold font-sans transition-colors duration-200 border-2 ${
            step >= 2 ? "bg-accent text-white border-accent" : "bg-white text-[#6B6B6B] border-[#E5E5E0]"
          }`}>
            2
          </div>
          <span className="text-[10px] uppercase font-bold tracking-widest text-[#1A1A1A] mt-2">Review</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        {/* Main interactive step form */}
        <div className="lg:col-span-2">
          <AnimatePresence mode="wait">
            {step === 1 ? (
              <motion.form
                key="step1"
                initial={{ opacity: 0, x: -15 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 15 }}
                onSubmit={handleNextStep}
                className="space-y-6"
              >
                <h2 className="text-xl font-serif text-[#1A1A1A] mb-4">Shipping Information</h2>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input label="FULL NAME *" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
                  <Input label="EMAIL ADDRESS *" required type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input label="CONTACT NUMBER *" required type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
                  <Input label="ADDRESS LINE 1 *" required value={addressLine1} onChange={(e) => setAddressLine1(e.target.value)} />
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input label="ADDRESS LINE 2" value={addressLine2} onChange={(e) => setAddressLine2(e.target.value)} />
                  <Input label="CITY *" required value={city} onChange={(e) => setCity(e.target.value)} />
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <Input label="STATE/PROVINCE *" required value={state} onChange={(e) => setState(e.target.value)} />
                  <Input label="ZIP/POSTAL CODE *" required value={zip} onChange={(e) => setZip(e.target.value)} />
                  <Input label="COUNTRY *" required disabled value="Pakistan" onChange={() => {}} />
                </div>

                {/* Shipping Method Card Selector */}
                <div className="pt-4">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-[#1A1A1A] mb-4">Delivery Method</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-sans">
                    <label className={`border p-4 flex flex-col justify-between cursor-pointer rounded-none relative transition-smooth ${
                      shippingMethod === "standard" ? "border-accent bg-accent/5" : "border-black/10 bg-white"
                    }`}>
                      <input 
                        type="radio" 
                        name="shipping" 
                        value="standard" 
                        checked={shippingMethod === "standard"} 
                        onChange={() => setShippingMethod("standard")} 
                        className="sr-only" 
                      />
                      <div>
                        <span className="text-xs font-bold uppercase tracking-wider block text-[#1A1A1A]">Standard Delivery</span>
                        <span className="text-[10px] text-[#6B6B6B] mt-1 block">Arrives in 3–5 Business Days</span>
                      </div>
                      <span className="text-sm font-semibold text-[#1A1A1A] mt-4">{formatCurrency(150)}</span>
                    </label>

                    <label className={`border p-4 flex flex-col justify-between cursor-pointer rounded-none relative transition-smooth ${
                      shippingMethod === "express" ? "border-accent bg-accent/5" : "border-black/10 bg-white"
                    }`}>
                      <input 
                        type="radio" 
                        name="shipping" 
                        value="express" 
                        checked={shippingMethod === "express"} 
                        onChange={() => setShippingMethod("express")} 
                        className="sr-only" 
                      />
                      <div>
                        <span className="text-xs font-bold uppercase tracking-wider block text-[#1A1A1A]">Express Delivery</span>
                        <span className="text-[10px] text-[#6B6B6B] mt-1 block">Arrives in 1–2 Business Days</span>
                      </div>
                      <span className="text-sm font-semibold text-[#1A1A1A] mt-4">{formatCurrency(350)}</span>
                    </label>
                  </div>
                </div>

                <div className="pt-6">
                  <Button type="submit" variant="primary" className="w-full sm:w-auto uppercase" size="lg">
                    Review Order details
                  </Button>
                </div>
              </motion.form>
            ) : (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 15 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -15 }}
                className="space-y-8"
              >
                <div>
                  <button 
                    onClick={() => setStep(1)} 
                    className="text-xs uppercase tracking-widest text-[#6B6B6B] hover:text-[#1A1A1A] flex items-center gap-1.5 mb-6"
                  >
                    <ArrowLeft className="w-4 h-4" /> Back to Shipping details
                  </button>
                  <h2 className="text-xl font-serif text-[#1A1A1A] mb-4">Review Your Order</h2>
                </div>

                {/* Shipping Review Details */}
                <div className="border border-black/5 p-5 bg-[#F5F5F0]">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-[#1A1A1A] mb-3">Delivery Destination</h3>
                  <p className="text-xs text-[#6B6B6B] leading-relaxed font-light">
                    <strong>{fullName}</strong><br />
                    {addressLine1}, {addressLine2 ? `${addressLine2}, ` : ""}{city}, {state} - {zip}<br />
                    Contact: {phone} | Email: {email}
                  </p>
                </div>

                {/* Gateway Warning info */}
                <div className="border border-black/5 p-5 bg-[#FAFAFA] flex items-start gap-4">
                  <ShieldCheck className="w-6 h-6 text-green-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-widest text-[#1A1A1A] mb-1">Encrypted Secure Payment</h3>
                    <p className="text-[11px] text-[#6B6B6B] font-light leading-relaxed">
                      Transactions are secured and processed via our fully integrated, compliant secure checkout gateway system.
                    </p>
                  </div>
                </div>

                {/* Place Order CTA */}
                <Button
                  variant="primary"
                  shimmer
                  disabled={isProcessing}
                  onClick={handlePayment}
                  className="w-full flex items-center justify-center gap-2"
                  size="lg"
                >
                  <CreditCard className="w-5 h-5" /> {isProcessing ? "Processing Transaction..." : "Complete & Pay Order"}
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Sticky Cart Summary Column */}
        <div className="bg-[#F5F5F0] p-6 border border-black/5 self-start space-y-6">
          <h3 className="text-xs font-bold uppercase tracking-widest text-[#1A1A1A] border-b border-black/5 pb-3">Purchased Items</h3>
          
          <div className="divide-y divide-black/5 max-h-60 overflow-y-auto pr-1">
            {items.map((item) => (
              <div key={`${item.productId}-${item.variantId}`} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                <div className="w-12 h-16 bg-white relative overflow-hidden flex-shrink-0">
                  <img src={item.image} alt={item.title} className="w-full h-full object-cover" />
                </div>
                <div className="flex-grow text-[11px] font-sans">
                  <h4 className="text-[#1A1A1A] font-semibold line-clamp-1">{item.title}</h4>
                  {item.variantInfo && (
                    <p className="text-[#6B6B6B] text-[9px] mt-0.5">
                      {Object.entries(item.variantInfo).map(([k,v]) => `${k}:${v}`).join("/")}
                    </p>
                  )}
                  <div className="flex justify-between text-[#6B6B6B] mt-2">
                    <span>Qty: {item.quantity}</span>
                    <span className="font-semibold text-[#1A1A1A]">{formatCurrency(item.price * item.quantity)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-black/5 pt-4 space-y-2 text-xs text-[#6B6B6B]">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="text-[#1A1A1A]">{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span>Taxes (18% GST)</span>
              <span className="text-[#1A1A1A]">{formatCurrency(estimatedTax)}</span>
            </div>
            <div className="flex justify-between">
              <span>Shipping</span>
              <span className="text-[#1A1A1A]">{formatCurrency(shippingCost)}</span>
            </div>
            <div className="flex justify-between text-sm font-semibold border-t border-black/5 pt-3 mt-3">
              <span className="text-[#1A1A1A]">Order Total</span>
              <span className="text-[#1A1A1A]">{formatCurrency(finalTotal)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
