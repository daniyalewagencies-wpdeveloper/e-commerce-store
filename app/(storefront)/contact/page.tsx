"use client";

import React, { useState } from "react";
import { Mail, Phone, MapPin, Send } from "lucide-react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import useToast from "@/components/ui/Toast";

export default function ContactPage() {
  const toast = useToast();
  
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !message) return;

    setSubmitting(true);
    // Simulate API submission delay
    setTimeout(() => {
      toast.success("Thank you! Your message has been received.");
      setName("");
      setEmail("");
      setMessage("");
      setSubmitting(false);
    }, 1000);
  };

  return (
    <div className="font-sans max-w-[1440px] mx-auto px-6 md:px-16 py-12 md:py-20">
      
      <div className="text-center max-w-xl mx-auto mb-16">
        <span className="text-[10px] uppercase tracking-widest text-[#6B6B6B] font-bold block mb-2">Connect</span>
        <h1 className="text-3xl md:text-5xl font-serif text-[#1A1A1A] mb-3">Contact Customer Care</h1>
        <div className="w-12 h-0.5 bg-accent/20 mx-auto mt-4" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-12 lg:gap-20">
        
        {/* Info Column */}
        <div className="space-y-8 font-light text-sm text-[#6B6B6B] leading-relaxed">
          <p>
            Whether you are inquiring about product dimensions, custom material sourcing, or tracking an active order, our concierge representatives are ready to assist.
          </p>

          <div className="space-y-6 pt-4 text-[#1A1A1A]">
            <div className="flex items-start gap-4">
              <Mail className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold uppercase tracking-widest text-[#1A1A1A] mb-0.5">Electronic Mail</h4>
                <p className="text-xs text-[#6B6B6B] font-light">care@luxstore.com</p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <Phone className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold uppercase tracking-widest text-[#1A1A1A] mb-0.5">Telephone Concierge</h4>
                <p className="text-xs text-[#6B6B6B] font-light">+91 (124) 456-7890 (Mon-Fri 9am - 6pm)</p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <MapPin className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold uppercase tracking-widest text-[#1A1A1A] mb-0.5">Design Atelier Address</h4>
                <p className="text-xs text-[#6B6B6B] font-light">
                  Sector 43, Golf Course Road, Gurugram, Haryana, 122002
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Contact Form Column */}
        <form onSubmit={handleSubmit} className="border border-black/5 p-6 md:p-8 bg-white space-y-4 shadow-sm self-start">
          <h3 className="text-xs font-bold uppercase tracking-widest text-[#1A1A1A] mb-4">Send a Message</h3>
          
          <Input label="YOUR FULL NAME" required value={name} onChange={(e) => setName(e.target.value)} />
          <Input label="EMAIL ADDRESS" required type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          
          <div>
            <label className="block text-[10px] uppercase font-bold tracking-widest text-[#6B6B6B] mb-2">Message Body</label>
            <textarea
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full p-3 text-xs border border-[#E5E5E0] bg-white rounded-none resize-none focus:outline-none focus:border-accent"
              placeholder="Detail your inquiry here..."
            />
          </div>

          <div className="pt-2">
            <Button
              type="submit"
              variant="primary"
              disabled={submitting}
              className="w-full h-11 uppercase flex items-center justify-center gap-1.5"
            >
              {submitting ? "Sending..." : (
                <span className="flex items-center gap-1.5">
                  Send Message <Send className="w-3.5 h-3.5" />
                </span>
              )}
            </Button>
          </div>
        </form>

      </div>

    </div>
  );
}
