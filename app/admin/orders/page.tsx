"use client";

import React, { useState, useEffect } from "react";
import { Eye, Truck, Check, Edit2, ShieldAlert } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Order } from "@/types";
import { formatCurrency, getOrderStatusColor, formatDate } from "@/lib/utils";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import Skeleton from "@/components/ui/Skeleton";
import useToast from "@/components/ui/Toast";
import { useAuth } from "@/hooks/useAuth";

export default function AdminOrdersPage() {
  const toast = useToast();
  const { user } = useAuth();
  
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Detail Modal State
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [newFulfillmentStatus, setNewFulfillmentStatus] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [trackingCarrier, setTrackingCarrier] = useState("");
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const loadOrders = async () => {
    setLoading(true);
    try {
      const { data } = await supabase
        .from("orders")
        .select("*, order_items(*), profiles(*)")
        .order("created_at", { ascending: false });
      if (data) setOrders(data as Order[]);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const openDetailModal = (o: Order) => {
    setSelectedOrder(o);
    setNewFulfillmentStatus(o.fulfillment_status);
    setTrackingNumber(o.tracking_number || "");
    setTrackingCarrier(o.tracking_carrier || "");
  };

  const handleUpdateFulfillment = async () => {
    if (!selectedOrder) return;
    setUpdatingStatus(true);
    try {
      // 1. Update Order in DB
      const { error } = await supabase
        .from("orders")
        .update({
          fulfillment_status: newFulfillmentStatus,
          tracking_number: trackingNumber || null,
          tracking_carrier: trackingCarrier || null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", selectedOrder.id);

      if (error) throw error;

      // 2. Insert into Order Timeline
      await supabase.from("order_timeline").insert({
        order_id: selectedOrder.id,
        status: newFulfillmentStatus,
        note: `Fulfillment status changed to: ${newFulfillmentStatus}. ${
          trackingNumber ? `Tracking added: ${trackingCarrier} (${trackingNumber})` : ""
        }`,
        created_by: user?.id || null,
      });

      toast.success("Order status updated successfully!");
      setSelectedOrder(null);
      loadOrders();
    } catch (err: any) {
      toast.error(err.message || "Failed to update status");
    } finally {
      setUpdatingStatus(false);
    }
  };

  // Search filter
  const filteredOrders = orders.filter((o) => {
    const term = searchTerm.toLowerCase();
    return (
      o.order_number.toLowerCase().includes(term) ||
      o.email.toLowerCase().includes(term) ||
      (o.shipping_address?.fullName || "").toLowerCase().includes(term)
    );
  });

  return (
    <div className="space-y-6 font-sans">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-black/5 pb-4 gap-4">
        <div>
          <h1 className="text-2xl font-serif font-bold text-[#1A1A1A]">Orders Management</h1>
          <p className="text-xs text-[#6B6B6B]">Fulfill purchases, update tracking details, and manage payment milestones.</p>
        </div>
        {/* Search */}
        <input
          type="text"
          placeholder="SEARCH BY ORDER#, EMAIL, NAME"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="h-10 px-4 text-xs tracking-wider border border-black/10 rounded-none bg-white w-full sm:w-64 focus:outline-none focus:border-accent"
        />
      </div>

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="text-center py-20 bg-white border border-black/5">
          <p className="text-xs text-[#6B6B6B]">No order records match the search parameters.</p>
        </div>
      ) : (
        <div className="bg-white border border-black/5 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs text-[#1A1A1A]">
              <thead>
                <tr className="border-b border-black/5 text-[#6B6B6B] uppercase text-[10px] font-bold tracking-wider py-3 px-6 bg-[#F8F9FA]">
                  <th className="py-3 px-6">Order Number</th>
                  <th>Date</th>
                  <th>Customer Name</th>
                  <th>Payment Status</th>
                  <th>Fulfillment Status</th>
                  <th>Total Charged</th>
                  <th className="text-right pr-6">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {filteredOrders.map((ord) => (
                  <tr key={ord.id} className="hover:bg-[#F8F9FA]/50 transition-colors">
                    <td className="py-4 px-6 font-semibold">{ord.order_number}</td>
                    <td>{formatDate(ord.created_at)}</td>
                    <td>
                      <span className="font-semibold block">{ord.shipping_address?.fullName || "Guest Account"}</span>
                      <span className="text-[10px] text-[#6B6B6B]">{ord.email}</span>
                    </td>
                    <td>
                      <span className={`px-2 py-0.5 text-[9px] uppercase tracking-wider font-bold border ${
                        ord.payment_status === "paid"
                          ? "bg-green-50 text-green-700 border-green-200"
                          : "bg-yellow-50 text-yellow-700 border-yellow-200"
                      }`}>
                        {ord.payment_status}
                      </span>
                    </td>
                    <td>
                      <span className={`px-2 py-0.5 text-[9px] uppercase tracking-wider font-bold border ${getOrderStatusColor(ord.fulfillment_status)}`}>
                        {ord.fulfillment_status}
                      </span>
                    </td>
                    <td className="font-semibold">{formatCurrency(Number(ord.total))}</td>
                    <td className="text-right pr-6">
                      <button onClick={() => openDetailModal(ord)} className="p-1.5 bg-[#F5F5F0] hover:bg-[#1A1A1A] hover:text-white transition-colors" title="View details">
                        <Eye className="w-4 h-4 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Order Detail Modal */}
      <Modal
        isOpen={selectedOrder !== null}
        onClose={() => setSelectedOrder(null)}
        title={selectedOrder ? `Fulfill Order ${selectedOrder.order_number}` : ""}
        className="max-w-3xl"
      >
        {selectedOrder && (
          <div className="space-y-6 font-sans text-xs">
            {/* Customer Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-b border-black/5 pb-4">
              <div>
                <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#6B6B6B] mb-2">Delivery Destination</h4>
                <p className="text-[#1A1A1A] font-light leading-relaxed">
                  <strong>{selectedOrder.shipping_address?.fullName}</strong><br />
                  {selectedOrder.shipping_address?.addressLine1}, {selectedOrder.shipping_address?.addressLine2 ? `${selectedOrder.shipping_address.addressLine2}, ` : ""}<br />
                  {selectedOrder.shipping_address?.city}, {selectedOrder.shipping_address?.state} - {selectedOrder.shipping_address?.zip}<br />
                  Tel: {selectedOrder.shipping_address?.phone} | Email: {selectedOrder.email}
                </p>
              </div>
              
              <div>
                <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#6B6B6B] mb-2">Payment Details</h4>
                <p className="text-[#1A1A1A] font-light leading-relaxed">
                  Gateway: <strong>Razorpay Online</strong><br />
                  Payment ID: <strong className="font-mono">{selectedOrder.razorpay_payment_id || "N/A"}</strong><br />
                  Status: <span className="font-semibold uppercase text-green-700">{selectedOrder.payment_status}</span>
                </p>
              </div>
            </div>

            {/* Items Table */}
            <div>
              <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#6B6B6B] mb-3">Purchased Items</h4>
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-black/5 text-[#6B6B6B] uppercase text-[9px] font-bold pb-2">
                    <th className="py-2">Item Description</th>
                    <th>Qty</th>
                    <th>Unit Price</th>
                    <th className="text-right">Line Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/5 text-[#1A1A1A]">
                  {selectedOrder.order_items?.map((item) => (
                    <tr key={item.id}>
                      <td className="py-3">
                        <span className="font-semibold block">{item.title}</span>
                        {item.variant_info && (
                          <span className="text-[9px] text-[#6B6B6B]">
                            {Object.entries(item.variant_info).map(([k,v]) => `${k}:${v}`).join("/")}
                          </span>
                        )}
                      </td>
                      <td>{item.quantity}</td>
                      <td>{formatCurrency(Number(item.unit_price))}</td>
                      <td className="text-right font-semibold">{formatCurrency(Number(item.line_total))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Price Calculations */}
            <div className="border-t border-black/5 pt-4 flex flex-col items-end space-y-1.5 text-[#6B6B6B]">
              <div className="flex gap-12 justify-between w-60">
                <span>Subtotal:</span>
                <span className="text-[#1A1A1A] font-semibold">{formatCurrency(Number(selectedOrder.subtotal))}</span>
              </div>
              <div className="flex gap-12 justify-between w-60">
                <span>Estimated Taxes (GST):</span>
                <span className="text-[#1A1A1A] font-semibold">{formatCurrency(Number(selectedOrder.tax_amount))}</span>
              </div>
              <div className="flex gap-12 justify-between w-60">
                <span>Shipping cost:</span>
                <span className="text-[#1A1A1A] font-semibold">{formatCurrency(Number(selectedOrder.shipping_cost))}</span>
              </div>
              <div className="flex gap-12 justify-between w-60 text-sm font-semibold text-[#1A1A1A] border-t border-black/5 pt-2 mt-2">
                <span>Grand Total:</span>
                <span>{formatCurrency(Number(selectedOrder.total))}</span>
              </div>
            </div>

            {/* Fulfillment Status Update Section */}
            <div className="border-t border-black/5 pt-6 space-y-4 bg-[#F8F9FA] p-5">
              <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#1A1A1A]">Update Order Fulfillment</h4>
              
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[9px] uppercase tracking-widest text-[#6B6B6B] mb-2">Fulfillment Status</label>
                  <select
                    value={newFulfillmentStatus}
                    onChange={(e) => setNewFulfillmentStatus(e.target.value)}
                    className="w-full h-10 px-2 border border-black/10 bg-white focus:outline-none"
                  >
                    <option value="pending">Pending</option>
                    <option value="processing">Processing</option>
                    <option value="shipped">Shipped</option>
                    <option value="delivered">Delivered</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>

                <div>
                  <Input
                    label="CARRIER COURIER"
                    value={trackingCarrier}
                    onChange={(e) => setTrackingCarrier(e.target.value)}
                    className="h-10"
                  />
                </div>

                <div>
                  <Input
                    label="TRACKING WAYBILL #"
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    className="h-10"
                  />
                </div>
              </div>

              <div className="flex gap-2 justify-end pt-2">
                <Button variant="outline" size="sm" type="button" onClick={() => setSelectedOrder(null)}>
                  Close
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  disabled={updatingStatus}
                  onClick={handleUpdateFulfillment}
                  className="flex items-center gap-1.5"
                >
                  <Truck className="w-4 h-4" /> {updatingStatus ? "Updating..." : "Save Status & Fulfill"}
                </Button>
              </div>
            </div>

          </div>
        )}
      </Modal>
    </div>
  );
}
