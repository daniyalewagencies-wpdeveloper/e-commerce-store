"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { User as UserIcon, Package, MapPin, Settings, LogOut, Plus, Trash2, Check, Clock } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/lib/supabase";
import { Order, Address } from "@/types";
import { formatCurrency, getOrderStatusColor, formatDate } from "@/lib/utils";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import useToast from "@/components/ui/Toast";
import Skeleton from "@/components/ui/Skeleton";

export default function AccountDashboard() {
  const router = useRouter();
  const toast = useToast();
  const { user, profile, signOut, loading: authLoading } = useAuth();

  const [activeTab, setActiveTab] = useState<"dashboard" | "orders" | "addresses" | "settings">("dashboard");
  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  // Address Form State
  const [isAddingAddress, setIsAddingAddress] = useState(false);
  const [addrName, setAddrName] = useState("");
  const [addrPhone, setAddrPhone] = useState("");
  const [addrLine1, setAddrLine1] = useState("");
  const [addrLine2, setAddrLine2] = useState("");
  const [addrCity, setAddrCity] = useState("");
  const [addrState, setAddrState] = useState("");
  const [addrZip, setAddrZip] = useState("");
  const [addrCountry, setAddrCountry] = useState("Pakistan");

  // Profile Settings Form State
  const [profileName, setProfileName] = useState("");
  const [profilePhone, setProfilePhone] = useState("");
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);

  // Redirect if not logged in
  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/account/auth");
    }
  }, [user, authLoading, router]);

  // Load User Data
  useEffect(() => {
    const loadData = async () => {
      if (!user) return;
      setLoadingData(true);
      try {
        // 1. Fetch Orders
        const { data: ords } = await supabase
          .from("orders")
          .select("*, order_items(*)")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false });
        if (ords) setOrders(ords as Order[]);

        // 2. Fetch Addresses
        const { data: addrs } = await supabase
          .from("addresses")
          .select("*")
          .eq("user_id", user.id)
          .order("is_default", { ascending: false });
        if (addrs) setAddresses(addrs as Address[]);

        // 3. Set profile form inputs
        if (profile) {
          setProfileName(profile.full_name || "");
          setProfilePhone(profile.phone || "");
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingData(false);
      }
    };

    if (user) loadData();
  }, [user, profile]);

  const handleSignOut = async () => {
    await signOut();
    toast.success("Signed out successfully.");
    router.replace("/account/auth");
  };

  // Add Address
  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from("addresses")
        .insert({
          user_id: user.id,
          full_name: addrName,
          phone: addrPhone,
          address_line1: addrLine1,
          address_line2: addrLine2 || null,
          city: addrCity,
          state: addrState,
          zip: addrZip,
          country: addrCountry,
          is_default: addresses.length === 0, // Mark default if first address
        })
        .select()
        .single();

      if (error) {
        toast.error("Failed to add address");
      } else {
        toast.success("Address saved successfully!");
        setAddresses((prev) => [data as Address, ...prev]);
        setIsAddingAddress(false);
        // Reset form
        setAddrName("");
        setAddrPhone("");
        setAddrLine1("");
        setAddrLine2("");
        setAddrCity("");
        setAddrState("");
        setAddrZip("");
      }
    } catch (e) {
      toast.error("Error adding address");
    }
  };

  // Delete Address
  const handleDeleteAddress = async (id: string) => {
    try {
      const { error } = await supabase.from("addresses").delete().eq("id", id);
      if (error) {
        toast.error("Failed to delete address");
      } else {
        toast.success("Address deleted.");
        setAddresses((prev) => prev.filter((a) => a.id !== id));
      }
    } catch (e) {
      toast.error("Error deleting address");
    }
  };

  // Update Profile
  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setIsUpdatingProfile(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: profileName,
          phone: profilePhone,
          updated_at: new Date().toISOString(),
        })
        .eq("id", user.id);

      if (error) {
        toast.error("Failed to update profile info");
      } else {
        toast.success("Profile details updated successfully!");
      }
    } catch (e) {
      toast.error("Error updating profile");
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  if (authLoading || loadingData) {
    return (
      <div className="font-sans max-w-[1440px] mx-auto px-6 md:px-16 py-16 space-y-8 animate-pulse">
        <Skeleton className="h-10 w-1/4" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <Skeleton className="h-60 w-full" />
          <div className="md:col-span-3 space-y-6">
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        </div>
      </div>
    );
  }

  const navItems = [
    { id: "dashboard", label: "Dashboard", icon: <UserIcon className="w-4 h-4" /> },
    { id: "orders", label: "Orders History", icon: <Package className="w-4 h-4" /> },
    { id: "addresses", label: "Address Book", icon: <MapPin className="w-4 h-4" /> },
    { id: "settings", label: "Profile Settings", icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div className="font-sans max-w-[1440px] mx-auto px-6 md:px-16 py-12 md:py-16">
      <h1 className="text-3xl font-serif text-[#1A1A1A] mb-8">My Account</h1>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
        
        {/* Sidebar Nav */}
        <aside className="space-y-4 col-span-1 border-r border-black/5 pr-6">
          <div className="pb-6 border-b border-black/5">
            <h3 className="text-base font-bold text-[#1A1A1A]">{profile?.full_name || "Customer Account"}</h3>
            <span className="text-xs text-[#6B6B6B]">{user?.email}</span>
          </div>

          <nav className="flex flex-col gap-2 pt-4">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => { setActiveTab(item.id as any); setIsAddingAddress(false); }}
                className={`flex items-center gap-3 px-3 py-2.5 text-xs font-semibold uppercase tracking-wider transition-colors text-left ${
                  activeTab === item.id
                    ? "bg-[#1A1A1A] text-white"
                    : "text-[#6B6B6B] hover:bg-[#F5F5F0] hover:text-[#1A1A1A]"
                }`}
              >
                {item.icon} {item.label}
              </button>
            ))}
            <button
              onClick={handleSignOut}
              className="flex items-center gap-3 px-3 py-2.5 text-xs font-semibold uppercase tracking-wider text-red-600 hover:bg-red-50 transition-colors text-left"
            >
              <LogOut className="w-4 h-4" /> Sign Out
            </button>
          </nav>
        </aside>

        {/* Core Tab Panels */}
        <main className="md:col-span-3">
          <AnimatePresence mode="wait">
            {activeTab === "dashboard" && (
              <motion.div
                key="dashboard"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                <div className="bg-[#F5F5F0] p-6 border border-black/5">
                  <h2 className="text-xl font-serif text-[#1A1A1A] mb-2">
                    Welcome Back, {profile?.full_name || "Valued Customer"}
                  </h2>
                  <p className="text-xs text-[#6B6B6B] font-light leading-relaxed">
                    Access your recent transactions, manage saved shipping profiles, or update details dynamically.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {/* Total Orders Box */}
                  <div className="border border-black/5 p-5 bg-white shadow-sm flex items-center justify-between">
                    <div>
                      <span className="text-[10px] uppercase font-bold tracking-widest text-[#6B6B6B]">Total Orders</span>
                      <p className="text-3xl font-serif text-[#1A1A1A] mt-2">{orders.length}</p>
                    </div>
                    <Package className="w-8 h-8 text-[#A3A3A3] stroke-[1.5]" />
                  </div>
                  {/* Default Address */}
                  <div className="border border-black/5 p-5 bg-white shadow-sm flex items-center justify-between">
                    <div>
                      <span className="text-[10px] uppercase font-bold tracking-widest text-[#6B6B6B]">Default Address</span>
                      <p className="text-xs text-[#1A1A1A] mt-2 font-light line-clamp-2">
                        {addresses.find((a) => a.is_default)?.address_line1 || "None Configured"}
                      </p>
                    </div>
                    <MapPin className="w-8 h-8 text-[#A3A3A3] stroke-[1.5]" />
                  </div>
                </div>

                {/* Quick Recent Orders */}
                <div className="pt-4">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-[#1A1A1A] mb-4">Recent Orders</h3>
                  {orders.length === 0 ? (
                    <p className="text-xs text-[#6B6B6B] italic font-light">No order records found.</p>
                  ) : (
                    <div className="border border-black/5 divide-y divide-black/5">
                      {orders.slice(0, 2).map((order) => (
                        <div key={order.id} className="p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white">
                          <div>
                            <span className="text-xs font-bold text-[#1A1A1A] block">{order.order_number}</span>
                            <span className="text-[10px] text-[#6B6B6B] font-light mt-0.5 block">{formatDate(order.created_at)}</span>
                          </div>
                          <span className={`px-2.5 py-1 text-[10px] uppercase tracking-wider font-bold border ${getOrderStatusColor(order.fulfillment_status)}`}>
                            {order.fulfillment_status}
                          </span>
                          <span className="text-xs font-bold text-[#1A1A1A]">{formatCurrency(Number(order.total))}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {/* Orders History Tab */}
            {activeTab === "orders" && (
              <motion.div
                key="orders"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                <h2 className="text-lg font-serif text-[#1A1A1A] border-b border-black/5 pb-3">Purchased History</h2>

                {orders.length === 0 ? (
                  <p className="text-xs text-[#6B6B6B] italic font-light py-6 text-center bg-[#FAFAFA] border border-black/5">
                    No orders have been recorded under this account yet.
                  </p>
                ) : (
                  <div className="space-y-6">
                    {orders.map((order) => (
                      <div key={order.id} className="border border-black/5 bg-white shadow-sm overflow-hidden">
                        {/* Header Details */}
                        <div className="p-4 bg-[#F5F5F0] border-b border-black/5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                          <div className="flex gap-6 text-[11px] font-sans text-[#6B6B6B]">
                            <div>
                              <span className="block font-bold text-[#1A1A1A]">ORDER NUMBER</span>
                              <span className="font-light">{order.order_number}</span>
                            </div>
                            <div>
                              <span className="block font-bold text-[#1A1A1A]">DATE ORDERED</span>
                              <span className="font-light">{formatDate(order.created_at)}</span>
                            </div>
                            <div>
                              <span className="block font-bold text-[#1A1A1A]">TOTAL PAID</span>
                              <span className="font-semibold text-[#1A1A1A]">{formatCurrency(Number(order.total))}</span>
                            </div>
                          </div>
                          <span className={`px-2.5 py-1 text-[10px] uppercase tracking-wider font-bold border ${getOrderStatusColor(order.fulfillment_status)}`}>
                            Fulfillment: {order.fulfillment_status}
                          </span>
                        </div>

                        {/* Order Items */}
                        <div className="p-4 divide-y divide-black/5">
                          {order.order_items?.map((item) => (
                            <div key={item.id} className="py-4 flex gap-4 first:pt-0 last:pb-0 items-start">
                              <div className="w-12 h-16 bg-[#F5F5F0] flex-shrink-0 relative overflow-hidden">
                                <span className="absolute inset-0 flex items-center justify-center text-[8px] text-[#A3A3A3] font-semibold">ITEM</span>
                              </div>
                              <div className="flex-grow text-xs font-sans">
                                <h4 className="font-semibold text-[#1A1A1A]">{item.title}</h4>
                                {item.variant_info && (
                                  <p className="text-[10px] text-[#6B6B6B] mt-0.5">
                                    {Object.entries(item.variant_info).map(([k, v]) => `${k}: ${v}`).join(" / ")}
                                  </p>
                                )}
                                <p className="text-[#6B6B6B] mt-1">
                                  Qty: {item.quantity} × {formatCurrency(Number(item.unit_price))}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Order Timeline Visuals */}
                        {order.tracking_number && (
                          <div className="p-4 bg-[#FAFAFA] border-t border-black/5 text-xs text-[#6B6B6B] font-light flex items-center justify-between">
                            <span>Courier Carrier: <strong>{order.tracking_carrier}</strong></span>
                            <span>Waybill: <strong>{order.tracking_number}</strong></span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}

            {/* Address Book Tab */}
            {activeTab === "addresses" && (
              <motion.div
                key="addresses"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                <div className="flex justify-between items-center border-b border-black/5 pb-3">
                  <h2 className="text-lg font-serif text-[#1A1A1A]">Address Book</h2>
                  {!isAddingAddress && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setIsAddingAddress(true)}
                      className="flex items-center gap-1 text-[10px]"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add New Address
                    </Button>
                  )}
                </div>

                <AnimatePresence mode="wait">
                  {isAddingAddress ? (
                    <motion.form
                      key="address-form"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      onSubmit={handleAddAddress}
                      className="border border-black/5 p-6 bg-white space-y-4"
                    >
                      <h3 className="text-xs font-bold uppercase tracking-widest text-[#1A1A1A] mb-2">New Address Profile</h3>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Input label="FULL NAME" required value={addrName} onChange={(e) => setAddrName(e.target.value)} />
                        <Input label="CONTACT PHONE" required type="tel" value={addrPhone} onChange={(e) => setAddrPhone(e.target.value)} />
                      </div>

                      <Input label="ADDRESS LINE 1" required value={addrLine1} onChange={(e) => setAddrLine1(e.target.value)} />
                      <Input label="ADDRESS LINE 2" value={addrLine2} onChange={(e) => setAddrLine2(e.target.value)} />

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Input label="CITY" required value={addrCity} onChange={(e) => setAddrCity(e.target.value)} />
                        <Input label="STATE/PROVINCE" required value={addrState} onChange={(e) => setAddrState(e.target.value)} />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Input label="ZIP/POSTAL CODE" required value={addrZip} onChange={(e) => setAddrZip(e.target.value)} />
                        <Input label="COUNTRY" required disabled value="Pakistan" onChange={() => {}} />
                      </div>

                      <div className="flex gap-2 justify-end pt-4">
                        <Button variant="outline" size="sm" type="button" onClick={() => setIsAddingAddress(false)}>
                          Cancel
                        </Button>
                        <Button variant="primary" size="sm" type="submit">
                          Save Address
                        </Button>
                      </div>
                    </motion.form>
                  ) : (
                    <motion.div key="address-list" className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      {addresses.length === 0 ? (
                        <p className="text-xs text-[#6B6B6B] italic font-light sm:col-span-2 py-6 text-center bg-[#FAFAFA] border border-black/5">
                          No address records found. Add an address profile.
                        </p>
                      ) : (
                        addresses.map((address) => (
                          <div key={address.id} className="border border-black/5 p-5 bg-white relative flex flex-col justify-between shadow-sm">
                            <div>
                              <div className="flex justify-between items-center mb-3">
                                <span className="text-xs font-bold text-[#1A1A1A]">{address.full_name}</span>
                                {address.is_default && (
                                  <span className="text-[9px] uppercase tracking-widest font-bold text-green-600 bg-green-50 border border-green-200 px-2 py-0.5">
                                    Default
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-[#6B6B6B] font-light leading-relaxed mb-4">
                                {address.address_line1}, {address.address_line2 ? `${address.address_line2}, ` : ""}{address.city}, {address.state} - {address.zip}<br />
                                Tel: {address.phone}
                              </p>
                            </div>

                            <button
                              onClick={() => handleDeleteAddress(address.id)}
                              className="text-red-500 hover:text-red-700 transition-colors flex items-center gap-1.5 text-[10px] uppercase font-bold tracking-wider mt-2 border-t border-black/5 pt-3 w-max"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Delete Address
                            </button>
                          </div>
                        ))
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )}

            {/* Profile Settings Tab */}
            {activeTab === "settings" && (
              <motion.div
                key="settings"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                <h2 className="text-lg font-serif text-[#1A1A1A] border-b border-black/5 pb-3">Profile Settings</h2>

                <form onSubmit={handleUpdateProfile} className="border border-black/5 p-6 bg-white space-y-4 max-w-lg">
                  <Input label="FULL NAME" required value={profileName} onChange={(e) => setProfileName(e.target.value)} />
                  <Input label="CONTACT NUMBER" type="tel" value={profilePhone} onChange={(e) => setProfilePhone(e.target.value)} />
                  <Input label="EMAIL ADDRESS" disabled value={user?.email || ""} />

                  <div className="pt-4">
                    <Button variant="primary" type="submit" disabled={isUpdatingProfile} className="w-full sm:w-auto uppercase">
                      {isUpdatingProfile ? "Saving Details..." : "Save Profile Details"}
                    </Button>
                  </div>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

      </div>
    </div>
  );
}
