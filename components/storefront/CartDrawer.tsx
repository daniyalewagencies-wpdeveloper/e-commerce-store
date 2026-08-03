"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Trash2, Plus, Minus, Tag } from "lucide-react";
import Link from "next/link";
import { useCart } from "@/hooks/useCart";
import { formatCurrency } from "@/lib/utils";
import Button from "@/components/ui/Button";
import { supabase } from "@/lib/supabase";
import { couponAppliesToCart } from "@/lib/couponEligibility";
import useToast from "@/components/ui/Toast";

export function CartDrawer() {
  const {
    items,
    isCartDrawerOpen,
    setCartDrawerOpen,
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
        // Check validity dates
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

        // Apply discount
        if (data.type === "percentage") {
          setDiscountPercent(Number(data.value));
        } else {
          // fixed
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
  const estimatedTax = (subtotal - discountAmount) * 0.18; // 18% GST standard
  const estimatedShipping = subtotal > 1500 || subtotal === 0 ? 0 : 150;
  const finalTotal = subtotal - discountAmount + estimatedTax + estimatedShipping;

  return (
    <AnimatePresence>
      {isCartDrawerOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden font-sans">
          {/* Backdrop blur overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCartDrawerOpen(false)}
            className="absolute inset-0 bg-black/30 backdrop-blur-sm transition-opacity"
          />

          <div className="absolute inset-y-0 right-0 pl-10 max-w-full flex">
            {/* Drawer Panel */}
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "tween", duration: 0.4, ease: [0.25, 0.1, 0.25, 1] }}
              className="w-screen max-w-md bg-white border-l border-black/5 shadow-premium flex flex-col"
            >
              {/* Header */}
              <div className="p-6 border-b border-black/5 flex items-center justify-between">
                <h2 className="text-lg font-medium text-[#1A1A1A]">Shopping Cart</h2>
                <button
                  onClick={() => setCartDrawerOpen(false)}
                  className="p-1 text-[#6B6B6B] hover:text-[#1A1A1A] transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Items List */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                <AnimatePresence initial={false}>
                  {items.length === 0 ? (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="h-full flex flex-col items-center justify-center text-center space-y-4"
                    >
                      <div className="w-16 h-16 rounded-full bg-[#F5F5F0] flex items-center justify-center">
                        <Tag className="w-8 h-8 text-[#6B6B6B]" />
                      </div>
                      <p className="text-sm text-[#6B6B6B]">Your cart is currently empty.</p>
                      <Button
                        variant="outline"
                        onClick={() => setCartDrawerOpen(false)}
                        className="text-xs uppercase"
                      >
                        Continue Shopping
                      </Button>
                    </motion.div>
                  ) : (
                    items.map((item) => (
                      <motion.div
                        key={`${item.productId}-${item.variantId}`}
                        layout
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 50, height: 0, paddingBottom: 0, marginBottom: 0 }}
                        transition={{ duration: 0.3 }}
                        className="flex gap-4 pb-4 border-b border-black/5 last:border-0"
                      >
                        {/* Image */}
                        <div className="w-20 h-24 bg-[#F5F5F0] relative overflow-hidden flex-shrink-0">
                          {item.image ? (
                            <img
                              src={item.image}
                              alt={item.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[10px] text-secondary-text uppercase">
                              No Image
                            </div>
                          )}
                        </div>

                        {/* Details */}
                        <div className="flex-grow flex flex-col justify-between">
                          <div>
                            <div className="flex justify-between text-sm">
                              <h3 className="font-medium text-[#1A1A1A] line-clamp-1">
                                {item.title}
                              </h3>
                              <p className="font-medium text-[#1A1A1A]">
                                {formatCurrency(item.price)}
                              </p>
                            </div>
                            {item.variantInfo && (
                              <p className="text-[11px] text-[#6B6B6B] mt-0.5">
                                {Object.entries(item.variantInfo)
                                  .map(([k, v]) => `${k}: ${v}`)
                                  .join(" / ")}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center justify-between">
                            {/* Quantity Controls */}
                            <div className="flex items-center border border-black/10">
                              <button
                                onClick={() =>
                                  updateQuantity(item.productId, item.variantId, item.quantity - 1)
                                }
                                className="p-1 text-[#6B6B6B] hover:text-[#1A1A1A]"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="px-2 text-xs font-medium w-8 text-center text-[#1A1A1A]">
                                {item.quantity}
                              </span>
                              <button
                                onClick={() =>
                                  updateQuantity(item.productId, item.variantId, item.quantity + 1)
                                }
                                className="p-1 text-[#6B6B6B] hover:text-[#1A1A1A]"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            {/* Remove button */}
                            <button
                              onClick={() => removeItem(item.productId, item.variantId)}
                              className="text-red-500 hover:text-red-700 transition-colors flex items-center gap-1 text-[11px]"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    ))
                  )}
                </AnimatePresence>
              </div>

              {/* Footer Calculations */}
              {items.length > 0 && (
                <div className="p-6 border-t border-black/5 bg-[#FAFAFA] space-y-4">
                  {/* Coupon Area */}
                  <div className="flex gap-2">
                    <div className="relative flex-grow">
                      <input
                        type="text"
                        placeholder="COUPON CODE"
                        value={couponCode}
                        onChange={(e) => setCouponCode(e.target.value)}
                        disabled={appliedCoupon !== null}
                        className="w-full h-9 px-3 text-xs tracking-wider uppercase border border-black/10 rounded-none bg-white focus:outline-none focus:border-[#2563EB] disabled:opacity-60"
                      />
                    </div>
                    <Button
                      variant={appliedCoupon ? "secondary" : "outline"}
                      size="sm"
                      onClick={handleApplyCoupon}
                      disabled={isApplying || appliedCoupon !== null}
                      className="h-9 px-4 text-[10px]"
                    >
                      {appliedCoupon ? "Applied" : isApplying ? "Applying..." : "Apply"}
                    </Button>
                  </div>

                  {/* Calculations */}
                  <div className="space-y-1.5 text-xs text-[#6B6B6B]">
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span className="text-[#1A1A1A]">{formatCurrency(subtotal)}</span>
                    </div>
                    {discountPercent > 0 && (
                      <div className="flex justify-between text-red-600">
                        <span>Discount ({discountPercent.toFixed(0)}%)</span>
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
                    <div className="flex justify-between text-sm font-semibold border-t border-black/5 pt-2 mt-2">
                      <span className="text-[#1A1A1A]">Total</span>
                      <span className="text-[#1A1A1A]">{formatCurrency(finalTotal)}</span>
                    </div>
                  </div>

                  {/* Checkout CTA */}
                  <Link href="/checkout" onClick={() => setCartDrawerOpen(false)} className="block w-full">
                    <Button variant="primary" shimmer className="w-full mt-2" size="lg">
                      Proceed to Checkout
                    </Button>
                  </Link>
                </div>
              )}
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
}

export default CartDrawer;
