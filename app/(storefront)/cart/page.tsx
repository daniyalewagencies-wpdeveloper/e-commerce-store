"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Trash2, Plus, Minus, Tag, ArrowRight, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useCart } from "@/hooks/useCart";
import { formatCurrency } from "@/lib/utils";
import Button from "@/components/ui/Button";
import { supabase } from "@/lib/supabase";
import { couponAppliesToCart } from "@/lib/couponEligibility";
import useToast from "@/components/ui/Toast";

export default function CartPage() {
  const {
    items,
    removeItem,
    updateQuantity,
    subtotal,
  } = useCart();

  const toast = useToast();
  const [couponCode, setCouponCode] = useState("");
  const [discountPercent, setDiscountPercent] = useState(0);
  const [isApplying, setIsApplying] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    setIsApplying(true);
    try {
      const { data, error } = await supabase
        .from("coupons")
        .select("*")
        .eq("code", couponCode.trim().toUpperCase())
        .eq("is_active", true)
        .single();

      if (error || !data) {
        toast.error("Invalid or expired coupon code");
        setDiscountPercent(0);
        setAppliedCoupon(null);
      } else {
        const now = new Date();
        const validFrom = data.valid_from ? new Date(data.valid_from) : null;
        const validTo = data.valid_to ? new Date(data.valid_to) : null;

        if (validFrom && now < validFrom) {
          toast.error("Coupon is not active yet");
          return;
        }
        if (validTo && now > validTo) {
          toast.error("Coupon has expired");
          return;
        }

        if (subtotal < Number(data.min_order_amount)) {
          toast.error(`Minimum order amount of ${formatCurrency(Number(data.min_order_amount))} required`);
          return;
        }

        if (!(await couponAppliesToCart(supabase, data, items))) {
          toast.error("This coupon does not apply to the products in your cart");
          return;
        }

        if (data.type === "percentage") {
          setDiscountPercent(Number(data.value));
        } else {
          const pct = (Number(data.value) / subtotal) * 100;
          setDiscountPercent(Math.min(pct, 100));
        }
        setAppliedCoupon(data.code);
        localStorage.setItem("lux_applied_coupon", JSON.stringify({ code: data.code, type: data.type, value: Number(data.value) }));
        toast.success(`Coupon "${data.code}" applied successfully!`);
      }
    } catch (e) {
      toast.error("Error applying coupon");
    } finally {
      setIsApplying(false);
    }
  };

  const discountAmount = (subtotal * discountPercent) / 100;
  const estimatedTax = (subtotal - discountAmount) * 0.18;
  const estimatedShipping = subtotal > 1500 || subtotal === 0 ? 0 : 150;
  const finalTotal = subtotal - discountAmount + estimatedTax + estimatedShipping;

  return (
    <div className="font-sans max-w-[1440px] mx-auto px-6 md:px-16 py-12 md:py-20">
      <h1 className="text-3xl md:text-4xl font-serif text-[#1A1A1A] mb-8">Your Cart</h1>

      {items.length === 0 ? (
        <div className="text-center py-24 bg-[#F5F5F0] border border-black/5 flex flex-col items-center justify-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-white flex items-center justify-center shadow-sm">
            <ShoppingBag className="w-6 h-6 text-[#6B6B6B]" />
          </div>
          <p className="text-sm text-[#6B6B6B]">Your shopping cart is empty.</p>
          <Link href="/products">
            <Button variant="primary">Continue Shopping</Button>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
          {/* Items List */}
          <div className="lg:col-span-2 space-y-6">
            <AnimatePresence initial={false}>
              {items.map((item) => (
                <motion.div
                  key={`${item.productId}-${item.variantId}`}
                  layout
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: 50, height: 0, paddingBottom: 0, marginBottom: 0 }}
                  transition={{ duration: 0.3 }}
                  className="flex flex-col sm:flex-row gap-4 pb-6 border-b border-black/5 last:border-0"
                >
                  {/* Image */}
                  <div className="w-24 h-32 bg-[#F5F5F0] relative overflow-hidden flex-shrink-0">
                    <img src={item.image} alt={item.title} className="w-full h-full object-cover" />
                  </div>

                  {/* Details */}
                  <div className="flex-grow flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between text-base font-medium text-[#1A1A1A]">
                        <h3 className="line-clamp-2">{item.title}</h3>
                        <p className="ml-4">{formatCurrency(item.price)}</p>
                      </div>
                      {item.variantInfo && (
                        <p className="text-xs text-[#6B6B6B] mt-1">
                          {Object.entries(item.variantInfo)
                            .map(([k, v]) => `${k}: ${v}`)
                            .join(" / ")}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between mt-4">
                      {/* Quantity Selector */}
                      <div className="flex items-center border border-black/10 bg-white">
                        <button
                          onClick={() => updateQuantity(item.productId, item.variantId, item.quantity - 1)}
                          className="p-1.5 text-[#6B6B6B] hover:text-[#1A1A1A]"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-3 text-xs font-semibold w-8 text-center text-[#1A1A1A]">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.productId, item.variantId, item.quantity + 1)}
                          className="p-1.5 text-[#6B6B6B] hover:text-[#1A1A1A]"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Remove Button */}
                      <button
                        onClick={() => removeItem(item.productId, item.variantId)}
                        className="text-red-500 hover:text-red-700 transition-colors flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider"
                      >
                        <Trash2 className="w-4 h-4" /> Remove
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          {/* Summary Column */}
          <div className="bg-[#F5F5F0] p-6 border border-black/5 space-y-6 self-start">
            <h2 className="text-lg font-medium text-[#1A1A1A] border-b border-black/5 pb-3">Order Summary</h2>

            {/* Coupon Code */}
            <div className="space-y-2">
              <label className="block text-[10px] font-bold uppercase tracking-widest text-[#6B6B6B]">Promotional Code</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="COUPON"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  disabled={appliedCoupon !== null}
                  className="flex-grow h-10 px-3 text-xs uppercase tracking-wider border border-black/10 bg-white focus:outline-none focus:border-accent disabled:opacity-60"
                />
                <Button
                  variant={appliedCoupon ? "secondary" : "outline"}
                  onClick={handleApplyCoupon}
                  disabled={isApplying || appliedCoupon !== null}
                  className="h-10 text-xs"
                >
                  {appliedCoupon ? "Applied" : isApplying ? "..." : "Apply"}
                </Button>
              </div>
            </div>

            {/* Price Calculations */}
            <div className="space-y-3 text-xs text-[#6B6B6B]">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="text-[#1A1A1A]">{formatCurrency(subtotal)}</span>
              </div>
              {discountPercent > 0 && (
                <div className="flex justify-between text-red-600">
                  <span>Promo Discount ({discountPercent}%)</span>
                  <span>-{formatCurrency(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Estimated Taxes (18% GST)</span>
                <span className="text-[#1A1A1A]">{formatCurrency(estimatedTax)}</span>
              </div>
              <div className="flex justify-between">
                <span>Shipping</span>
                <span className="text-[#1A1A1A]">
                  {estimatedShipping === 0 ? "FREE" : formatCurrency(estimatedShipping)}
                </span>
              </div>
              <div className="flex justify-between text-sm font-semibold border-t border-black/5 pt-3 mt-3">
                <span className="text-[#1A1A1A]">Total</span>
                <span className="text-[#1A1A1A]">{formatCurrency(finalTotal)}</span>
              </div>
            </div>

            {/* Checkout CTA */}
            <Link href="/checkout" className="block w-full">
              <Button variant="primary" shimmer className="w-full" size="lg">
                Proceed to Checkout <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </Link>

            <Link href="/products" className="block text-center text-xs uppercase tracking-widest text-[#6B6B6B] hover:text-[#1A1A1A] hover:underline pt-2">
              Continue Shopping
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
