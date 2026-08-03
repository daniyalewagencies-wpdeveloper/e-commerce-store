"use client";

import React, { useState } from "react";

export default function PoliciesPage() {
  const [activeTab, setActiveTab] = useState<"shipping" | "privacy" | "terms">("shipping");

  return (
    <div className="font-sans max-w-[1440px] mx-auto px-6 md:px-16 py-12 md:py-20">
      
      <div className="text-center max-w-xl mx-auto mb-16">
        <span className="text-[10px] uppercase tracking-widest text-[#6B6B6B] font-bold block mb-2">Legal</span>
        <h1 className="text-3xl md:text-5xl font-serif text-[#1A1A1A] mb-3">Store Policies</h1>
        <div className="w-12 h-0.5 bg-accent/20 mx-auto mt-4" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
        
        {/* Sidebar Tabs */}
        <aside className="col-span-1 border-r border-black/5 pr-6 space-y-2 flex flex-col">
          <button
            onClick={() => setActiveTab("shipping")}
            className={`text-left px-3 py-2.5 text-xs font-bold uppercase tracking-wider transition-colors ${
              activeTab === "shipping" ? "bg-[#1A1A1A] text-white" : "text-[#6B6B6B] hover:bg-[#F5F5F0] hover:text-[#1A1A1A]"
            }`}
          >
            Shipping & Returns
          </button>
          <button
            onClick={() => setActiveTab("privacy")}
            className={`text-left px-3 py-2.5 text-xs font-bold uppercase tracking-wider transition-colors ${
              activeTab === "privacy" ? "bg-[#1A1A1A] text-white" : "text-[#6B6B6B] hover:bg-[#F5F5F0] hover:text-[#1A1A1A]"
            }`}
          >
            Privacy Policy
          </button>
          <button
            onClick={() => setActiveTab("terms")}
            className={`text-left px-3 py-2.5 text-xs font-bold uppercase tracking-wider transition-colors ${
              activeTab === "terms" ? "bg-[#1A1A1A] text-white" : "text-[#6B6B6B] hover:bg-[#F5F5F0] hover:text-[#1A1A1A]"
            }`}
          >
            Terms of Service
          </button>
        </aside>

        {/* Content */}
        <main className="md:col-span-3 text-xs md:text-sm text-[#6B6B6B] font-light leading-relaxed space-y-6">
          {activeTab === "shipping" && (
            <div className="space-y-4 animate-fadeIn">
              <h2 className="text-xl font-serif text-[#1A1A1A] border-b border-black/5 pb-2">Shipping & Returns</h2>
              <h3 className="font-bold text-[#1A1A1A] uppercase text-xs tracking-wider pt-2">Domestic Shipping</h3>
              <p>
                We offer complimentary insured standard delivery within Pakistan for all orders above Rs. 1,500. Standard delivery orders typically arrive within 3–5 business days. Express overnight delivery is available at a flat rate of Rs. 350.
              </p>
              <h3 className="font-bold text-[#1A1A1A] uppercase text-xs tracking-wider pt-2">Return & Replacement</h3>
              <p>
                We accept returns on all original, unused items within 14 days of delivery receipt. Please initiate the return through your Account Dashboard to receive a complimentary return shipping waybill. Replacements are offered in case of transit damage.
              </p>
            </div>
          )}

          {activeTab === "privacy" && (
            <div className="space-y-4 animate-fadeIn">
              <h2 className="text-xl font-serif text-[#1A1A1A] border-b border-black/5 pb-2">Privacy Policy</h2>
              <p>
                We prioritize user data privacy. We collect billing name, email address, phone contact, and physical shipment location details solely to fulfill order transactions. Credit card and banking transactions are processed entirely using secure encryption via our secure gateway; we do not store financial credentials on our databases.
              </p>
            </div>
          )}

          {activeTab === "terms" && (
            <div className="space-y-4 animate-fadeIn">
              <h2 className="text-xl font-serif text-[#1A1A1A] border-b border-black/5 pb-2">Terms of Service</h2>
              <p>
                By visiting our online storefront and purchasing our curated lifestyle objects, you agree to comply with our Terms of Service. All descriptions of stoneware, ceramics, and wood objects are subject to change. Prices are represented in PKR and are tax-inclusive by default.
              </p>
            </div>
          )}
        </main>

      </div>

    </div>
  );
}
