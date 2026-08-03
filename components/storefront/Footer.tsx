"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Camera, ThumbsUp, Send, Play } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { SiteSettings } from "@/types";

export function Footer() {
  const [settings, setSettings] = useState<SiteSettings | null>(null);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const { data } = await supabase
          .from("site_settings")
          .select("*")
          .eq("id", 1)
          .single();
        if (data) {
          setSettings(data as SiteSettings);
        }
      } catch (e) {
        console.error("Failed to load footer settings:", e);
      }
    };
    fetchSettings();
  }, []);

  const currentYear = new Date().getFullYear();

  return (
    <footer className="w-full bg-[#1A1A1A] text-[#FAFAFA] font-sans border-t border-white/5 py-16 md:py-24">
      <div className="max-w-[1440px] mx-auto px-6 md:px-16 grid grid-cols-1 md:grid-cols-4 gap-12 md:gap-8">
        
        {/* Brand Info */}
        <div className="space-y-4 md:col-span-1">
          <Link href="/" className="text-xl font-serif font-bold tracking-tight text-white block">
            <img src="/images/solvera-logo-header.png" alt="Solvéra" className="h-20 w-auto object-contain" />
          </Link>
          <p className="text-[12px] text-[#A3A3A3] leading-relaxed max-w-xs font-light">
            {settings?.tagline || "Curated premium lifestyle objects, crafted with precision and minimalism."}
          </p>
          {/* Social Icons */}
          <div className="flex gap-4 pt-4 text-[#A3A3A3]">
            {settings?.social_instagram && (
              <a href={settings.social_instagram} target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">
                <Camera className="w-4.5 h-4.5" />
              </a>
            )}
            {settings?.social_facebook && (
              <a href={settings.social_facebook} target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">
                <ThumbsUp className="w-4.5 h-4.5" />
              </a>
            )}
            {settings?.social_twitter && (
              <a href={settings.social_twitter} target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">
                <Send className="w-4.5 h-4.5" />
              </a>
            )}
            {settings?.social_youtube && (
              <a href={settings.social_youtube} target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">
                <Play className="w-4.5 h-4.5" />
              </a>
            )}
          </div>
        </div>

        {/* Navigation Links */}
        <div className="space-y-4">
          <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#A3A3A3]">Shop</h4>
          <ul className="space-y-2 text-xs text-[#E5E5E5] font-light">
            <li><Link href="/products" className="hover:text-white transition-colors">New Arrivals</Link></li>
            <li><Link href="/products" className="hover:text-white transition-colors">Best Sellers</Link></li>
            <li><Link href="/products" className="hover:text-white transition-colors">Sale</Link></li>
          </ul>
        </div>

        {/* Company Links */}
        <div className="space-y-4">
          <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#A3A3A3]">Company</h4>
          <ul className="space-y-2 text-xs text-[#E5E5E5] font-light">
            <li><Link href="/about" className="hover:text-white transition-colors">Our Story</Link></li>
            <li><Link href="/contact" className="hover:text-white transition-colors">Contact</Link></li>
            <li><Link href="/faq" className="hover:text-white transition-colors">FAQs</Link></li>
          </ul>
        </div>

        {/* Customer Support & Contact */}
        <div className="space-y-4">
          <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#A3A3A3]">Support</h4>
          <ul className="space-y-2 text-xs text-[#E5E5E5] font-light">
            <li><Link href="/policies" className="hover:text-white transition-colors">Shipping & Returns</Link></li>
            <li><Link href="/policies" className="hover:text-white transition-colors">Privacy Policy</Link></li>
            <li><Link href="/policies" className="hover:text-white transition-colors">Terms of Service</Link></li>
          </ul>
          <div className="pt-2 text-[11px] text-[#A3A3A3] font-light">
            {settings?.contact_email && <p>Email: {settings.contact_email}</p>}
            {settings?.contact_phone && <p>Tel: {settings.contact_phone}</p>}
          </div>
        </div>

      </div>

      {/* Footer Bottom */}
      <div className="max-w-[1440px] mx-auto px-6 md:px-16 border-t border-white/5 mt-16 pt-8 flex flex-col sm:flex-row justify-between items-center gap-4 text-[10px] uppercase tracking-widest text-[#A3A3A3]">
        <p>&copy; {currentYear} {settings?.site_name || "LUXSTORE"}. All Rights Reserved.</p>
        
        {/* Payment Icons */}
        <div className="flex gap-3 items-center opacity-70">
          <span className="border border-white/10 px-1 py-0.5 rounded text-[8px]">UPI</span>
          <span className="border border-white/10 px-1 py-0.5 rounded text-[8px]">CARD</span>
          <span className="border border-white/10 px-1 py-0.5 rounded text-[8px]">NET BANKING</span>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
