"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { Check, Calendar, MapPin, Package, ArrowRight } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Order } from "@/types";
import { formatCurrency, formatDate } from "@/lib/utils";
import Button from "@/components/ui/Button";
import Skeleton from "@/components/ui/Skeleton";

function ConfirmationContent() {
  const searchParams = useSearchParams();
  const orderNumber = searchParams.get("orderNumber");
  const orderId = searchParams.get("orderId");
  
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrder = async () => {
      if (!orderId) return;
      try {
        const { data } = await supabase
          .from("orders")
          .select("*, order_items(*)")
          .eq("id", orderId)
          .single();
        if (data) setOrder(data as Order);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchOrder();
  }, [orderId]);

  // Delivery estimation (e.g. 4 days from now)
  const getDeliveryDate = () => {
    const d = new Date();
    d.setDate(d.getDate() + 4);
    return formatDate(d.toISOString());
  };

  return (
    <div className="font-sans max-w-xl mx-auto px-6 py-16 md:py-24 text-center">
      {/* Checkmark Animation */}
      <div className="flex justify-center mb-8">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 20 }}
          className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center border-2 border-green-200"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, duration: 0.3 }}
          >
            <Check className="w-10 h-10 text-green-600 stroke-[3px]" />
          </motion.div>
        </motion.div>
      </div>

      <span className="text-[10px] uppercase tracking-widest text-green-600 font-bold block mb-2">Order Confirmed</span>
      <h1 className="text-3xl font-serif text-[#1A1A1A] mb-4">Thank You for Your Order</h1>
      <p className="text-xs text-[#6B6B6B] font-light max-w-md mx-auto mb-10 leading-relaxed">
        Your payment has been successfully authorized and your shipment is being processed. An email receipt was dispatched.
      </p>

      {loading ? (
        <div className="space-y-4 max-w-md mx-auto">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : (
        <div className="border border-black/5 bg-[#FAFAFA] text-left p-6 mb-10 space-y-5 font-sans">
          {/* Order Details */}
          <div className="flex justify-between items-center text-xs text-[#6B6B6B] border-b border-black/5 pb-3">
            <span>Order Number:</span>
            <span className="font-bold text-[#1A1A1A]">{orderNumber || order?.order_number || "ORD-xxxxx"}</span>
          </div>

          {/* Delivery Estimate */}
          <div className="flex gap-3 text-xs text-[#6B6B6B]">
            <Calendar className="w-4 h-4 text-[#1A1A1A] flex-shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-[#1A1A1A] block">Estimated Delivery Date</span>
              <span className="font-light">{getDeliveryDate()}</span>
            </div>
          </div>

          {/* Delivery Address */}
          {order?.shipping_address && (
            <div className="flex gap-3 text-xs text-[#6B6B6B]">
              <MapPin className="w-4 h-4 text-[#1A1A1A] flex-shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-[#1A1A1A] block">Shipping Destination</span>
                <span className="font-light">
                  {order.shipping_address.addressLine1}, {order.shipping_address.city}, {order.shipping_address.state}
                </span>
              </div>
            </div>
          )}

          {/* Total Price */}
          {order?.total && (
            <div className="flex justify-between items-center text-xs text-[#6B6B6B] border-t border-black/5 pt-4">
              <span>Total Cost Charged:</span>
              <span className="font-bold text-base text-[#1A1A1A]">{formatCurrency(Number(order.total))}</span>
            </div>
          )}
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row gap-3 justify-center items-center font-sans">
        <Link href="/products" className="w-full sm:w-auto">
          <Button variant="primary" className="w-full sm:w-auto uppercase">
            Continue Shopping
          </Button>
        </Link>
        <Link href="/account" className="w-full sm:w-auto">
          <Button variant="outline" className="w-full sm:w-auto uppercase flex items-center justify-center gap-1.5">
            Track Order <ArrowRight className="w-4 h-4" />
          </Button>
        </Link>
      </div>
    </div>
  );
}

export default function OrderConfirmationPage() {
  return (
    <Suspense fallback={
      <div className="font-sans max-w-xl mx-auto px-6 py-16 text-center space-y-6">
        <Skeleton className="w-20 h-20 rounded-full mx-auto" />
        <Skeleton className="h-8 w-2/3 mx-auto" />
        <Skeleton className="h-4 w-1/2 mx-auto" />
        <Skeleton className="h-32 w-full" />
      </div>
    }>
      <ConfirmationContent />
    </Suspense>
  );
}
