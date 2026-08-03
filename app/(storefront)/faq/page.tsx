"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

export default function FAQPage() {
  const [activeFaq, setActiveFaq] = useState<number | null>(0);

  const faqs = [
    {
      q: "What materials do you use in your ceramic vases?",
      a: "Our vases are handcrafted using durable natural stoneware clay. Each piece is hand-finished with organic matte glazes, creating unique variations in texture and tone.",
    },
    {
      q: "Where do you ship, and what is the delivery timeline?",
      a: "We ship nationwide across Pakistan. Standard shipping takes 3-5 business days and is free for orders over Rs. 1,500. Express shipping takes 1-2 business days at a flat rate of Rs. 350.",
    },
    {
      q: "How can I return an item I purchased?",
      a: "You can initiate a return within 14 days of delivery. Log into your Account Dashboard, go to your Order history, and request a return. We will schedule a complimentary return pickup.",
    },
  ];

  return (
    <div className="font-sans max-w-xl mx-auto px-6 py-12 md:py-20">
      
      <div className="text-center mb-16">
        <span className="text-[10px] uppercase tracking-widest text-[#6B6B6B] font-bold block mb-2">Inquiries</span>
        <h1 className="text-3xl md:text-5xl font-serif text-[#1A1A1A] mb-3">Frequently Asked Questions</h1>
        <div className="w-12 h-0.5 bg-accent/20 mx-auto mt-4" />
      </div>

      <div className="border-y border-black/5 divide-y divide-black/5">
        {faqs.map((faq, index) => (
          <div key={index} className="py-4">
            <button
              onClick={() => setActiveFaq(activeFaq === index ? null : index)}
              className="w-full flex justify-between items-center text-xs md:text-sm font-bold uppercase tracking-widest text-[#1A1A1A] py-2 text-left"
            >
              {faq.q}
              <span className="ml-4 flex-shrink-0">{activeFaq === index ? "—" : "+"}</span>
            </button>
            <AnimatePresence initial={false}>
              {activeFaq === index && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden text-xs text-[#6B6B6B] leading-relaxed pt-2 font-light pr-4"
                >
                  {faq.a}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>

    </div>
  );
}
