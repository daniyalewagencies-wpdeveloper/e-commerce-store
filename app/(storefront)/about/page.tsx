import React from "react";

export default function AboutPage() {
  return (
    <div className="font-sans max-w-[1440px] mx-auto px-6 md:px-16 py-12 md:py-20">
      
      <div className="text-center max-w-xl mx-auto mb-16">
        <span className="text-[10px] uppercase tracking-widest text-[#6B6B6B] font-bold block mb-2">Our Story</span>
        <h1 className="text-3xl md:text-5xl font-serif text-[#1A1A1A] mb-3">Refined Living Aesthetics</h1>
        <div className="w-12 h-0.5 bg-accent/20 mx-auto mt-4" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-12 lg:gap-20 items-center">
        {/* Text */}
        <div className="space-y-6 text-xs md:text-sm text-[#6B6B6B] font-light leading-relaxed">
          <p>
            Established in 2024, LuxStore is founded on a single premise: objects in our home should be both highly functional and beautifully crafted. We collaborate directly with independent artisans across the country to create small-batch collections of stoneware, Belgian linen, and Italian travertine.
          </p>
          <p>
            Each design embraces organic geometry, natural textures, and a warm minimalist color palette. By focusing on durable materials and premium details, we build hallmarks designed to bring a sense of sanctuary to modern living spaces.
          </p>
        </div>

        {/* Image */}
        <div className="aspect-[4/3] bg-[#F5F5F0] overflow-hidden shadow-premium border border-black/5">
          <img
            src="https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=800&q=80"
            alt="Minimalist Living Space"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

    </div>
  );
}
