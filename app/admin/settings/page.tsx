"use client";

import React, { useState, useEffect } from "react";
import { Save } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { SiteSettings } from "@/types";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Skeleton from "@/components/ui/Skeleton";
import useToast from "@/components/ui/Toast";

export default function AdminSettingsPage() {
  const toast = useToast();
  
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Settings State Form
  const [siteName, setSiteName] = useState("");
  const [tagline, setTagline] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [businessAddress, setBusinessAddress] = useState("");
  
  const [taxRate, setTaxRate] = useState("18");
  const [announcementActive, setAnnouncementActive] = useState(false);
  const [announcementText, setAnnouncementText] = useState("");
  const [announcementLink, setAnnouncementLink] = useState("");

  const [socialInstagram, setSocialInstagram] = useState("");
  const [socialFacebook, setSocialFacebook] = useState("");
  const [socialTwitter, setSocialTwitter] = useState("");

  useEffect(() => {
    const fetchSettings = async () => {
      setLoading(true);
      try {
        const { data } = await supabase
          .from("site_settings")
          .select("*")
          .eq("id", 1)
          .single();

        if (data) {
          const s = data as SiteSettings;
          setSiteName(s.site_name);
          setTagline(s.tagline || "");
          setLogoUrl(s.logo_url || "");
          setContactEmail(s.contact_email || "");
          setContactPhone(s.contact_phone || "");
          setBusinessAddress(s.business_address || "");
          setTaxRate(s.tax_rate.toString());
          setAnnouncementActive(s.announcement_bar_active);
          setAnnouncementText(s.announcement_bar_text || "");
          setAnnouncementLink(s.announcement_bar_link || "");
          setSocialInstagram(s.social_instagram || "");
          setSocialFacebook(s.social_facebook || "");
          setSocialTwitter(s.social_twitter || "");
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const { error } = await supabase
        .from("site_settings")
        .update({
          site_name: siteName,
          tagline: tagline || null,
          logo_url: logoUrl || null,
          contact_email: contactEmail || null,
          contact_phone: contactPhone || null,
          business_address: businessAddress || null,
          tax_rate: parseFloat(taxRate) || 18.00,
          announcement_bar_active: announcementActive,
          announcement_bar_text: announcementText || null,
          announcement_bar_link: announcementLink || null,
          social_instagram: socialInstagram || null,
          social_facebook: socialFacebook || null,
          social_twitter: socialTwitter || null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", 1);

      if (error) throw error;
      toast.success("Site settings updated successfully!");
    } catch (err: any) {
      toast.error(err.message || "Failed to save settings");
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6 font-sans">
      <div className="border-b border-black/5 pb-4">
        <h1 className="text-2xl font-serif font-bold text-[#1A1A1A]">Site Settings</h1>
        <p className="text-xs text-[#6B6B6B]">Configure branding logo, contacts, taxes, and social links.</p>
      </div>

      <form onSubmit={handleSaveSettings} className="space-y-6 bg-white border border-black/5 p-6 md:p-8 max-w-3xl shadow-sm">
        
        {/* Core Profile Branding */}
        <div>
          <h3 className="text-xs font-bold uppercase tracking-widest text-[#1A1A1A] mb-4 border-b border-black/5 pb-2">Branding</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="SITE NAME *" required value={siteName} onChange={(e) => setSiteName(e.target.value)} />
            <Input label="TAGLINE" value={tagline} onChange={(e) => setTagline(e.target.value)} />
          </div>
          <Input label="LOGO IMAGE URL" value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)} />
        </div>

        {/* Contact Info */}
        <div>
          <h3 className="text-xs font-bold uppercase tracking-widest text-[#1A1A1A] mb-4 border-b border-black/5 pb-2">Contacts & Billing</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="BUSINESS EMAIL" type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} />
            <Input label="BUSINESS PHONE" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="BUSINESS POSTAL ADDRESS" value={businessAddress} onChange={(e) => setBusinessAddress(e.target.value)} />
            <Input label="TAX RATE (GST %)" type="number" value={taxRate} onChange={(e) => setTaxRate(e.target.value)} />
          </div>
        </div>

        {/* Announcement Bar */}
        <div>
          <h3 className="text-xs font-bold uppercase tracking-widest text-[#1A1A1A] mb-4 border-b border-black/5 pb-2">Announcement Banner</h3>
          <div className="flex items-center gap-2 mb-4">
            <label className="flex items-center gap-1.5 text-xs text-[#1A1A1A] cursor-pointer font-semibold">
              <input 
                type="checkbox" 
                checked={announcementActive} 
                onChange={(e) => setAnnouncementActive(e.target.checked)} 
                className="rounded-none text-accent focus:ring-accent"
              />
              Show Announcement Bar on top
            </label>
          </div>
          {announcementActive && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 animate-fadeIn">
              <Input label="ANNOUNCEMENT TEXT" value={announcementText} onChange={(e) => setAnnouncementText(e.target.value)} />
              <Input label="LINK NAVIGATION URL" value={announcementLink} onChange={(e) => setAnnouncementLink(e.target.value)} />
            </div>
          )}
        </div>

        {/* Social Accounts */}
        <div>
          <h3 className="text-xs font-bold uppercase tracking-widest text-[#1A1A1A] mb-4 border-b border-black/5 pb-2">Social Integrations</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input label="INSTAGRAM URL" value={socialInstagram} onChange={(e) => setSocialInstagram(e.target.value)} />
            <Input label="FACEBOOK URL" value={socialFacebook} onChange={(e) => setSocialFacebook(e.target.value)} />
            <Input label="TWITTER/X URL" value={socialTwitter} onChange={(e) => setSocialTwitter(e.target.value)} />
          </div>
        </div>

        {/* Action Button */}
        <div className="pt-4 border-t border-black/5 flex justify-end">
          <Button variant="primary" type="submit" disabled={isSaving} className="w-full sm:w-auto uppercase flex items-center gap-1.5" size="lg">
            <Save className="w-4.5 h-4.5" /> {isSaving ? "Saving Settings..." : "Save Settings"}
          </Button>
        </div>

      </form>
    </div>
  );
}
