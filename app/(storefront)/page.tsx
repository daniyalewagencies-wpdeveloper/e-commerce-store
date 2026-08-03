"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Star, ShieldCheck, Truck, RefreshCw, Send } from "lucide-react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { Product, Category, HeroSlide } from "@/types";
import ProductCard from "@/components/storefront/ProductCard";
import Button from "@/components/ui/Button";
import useToast from "@/components/ui/Toast";

const HERO_SLIDES: HeroSlide[] = [
  { id: "solvera-midnight-noir", image_url: "/images/banners/banner-1.png", heading: "The Art of Leaving a Trace", subheading: "Discover fragrances created for the moments people remember.", cta_text: "Explore the collection", cta_link: "/products", sort_order: 1, is_active: true },
  { id: "solvera-prestige", image_url: "/images/banners/banner-2.png", heading: "A Scent, Made Personal", subheading: "Find the signature that feels unmistakably yours.", cta_text: "Find your fragrance", cta_link: "/products", sort_order: 2, is_active: true },
  { id: "solvera-ysl", image_url: "/images/banners/banner-3.png", heading: "Every Note Has a Story", subheading: "Bold blends, soft florals, and beautiful long-lasting memories.", cta_text: "Discover scents", cta_link: "/products", sort_order: 3, is_active: true },
];

const PERFUME_CATEGORY_SLUGS = ["signature-perfume", "strong-perfume", "floral-perfume", "sweet-perfume"];
const PERFUME_CATEGORY_FALLBACKS: Record<string, Pick<Category, "name" | "slug" | "description" | "image_url">> = {
  "signature-perfume": { name: "Signature Perfume", slug: "signature-perfume", description: "Your unforgettable everyday scent.", image_url: "https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=1400&q=85" },
  "strong-perfume": { name: "Strong Perfume", slug: "strong-perfume", description: "Bold fragrances with a lasting trail.", image_url: "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=1400&q=85" },
  "floral-perfume": { name: "Floral Perfume", slug: "floral-perfume", description: "Soft blooms captured in every note.", image_url: "https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=1400&q=85" },
  "sweet-perfume": { name: "Sweet Perfume", slug: "sweet-perfume", description: "Warm, delicious and inviting scents.", image_url: "https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=1400&q=85" },
};

export default function HomePage() {
  const toast = useToast();
  const [heroSlides] = useState<HeroSlide[]>(HERO_SLIDES);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [categories, setCategories] = useState<Category[]>([]);
  const [newArrivals, setNewArrivals] = useState<Product[]>([]);
  const [bestSellers, setBestSellers] = useState<Product[]>([]);
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [countdown, setCountdown] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [isSubmittingNewsletter, setIsSubmittingNewsletter] = useState(false);

  // Countdown timer end date (e.g. 5 days from now for promotional banner)
  useEffect(() => {
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + 3); // 3 days sale
    
    const interval = setInterval(() => {
      const now = new Date().getTime();
      const difference = targetDate.getTime() - now;

      const days = Math.floor(difference / (1000 * 60 * 60 * 24));
      const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((difference % (1000 * 60)) / 1000);

      if (difference < 0) {
        clearInterval(interval);
      } else {
        setCountdown({ days, hours, minutes, seconds });
      }
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Fetch Homepage Data
  useEffect(() => {
    const fetchData = async () => {
      try {
        // Collection sections must never retain or fall back to unrelated products.
        setNewArrivals([]);
        setBestSellers([]);
        // 1. Fetch Categories. Hero banners are managed from the supplied local assets.
        const { data: cats } = await supabase
          .from("categories")
          .select("*")
          .in("slug", PERFUME_CATEGORY_SLUGS);
        
        const categoryBySlug = new Map((cats || []).map((category: Category) => [category.slug, category]));
        setCategories(PERFUME_CATEGORY_SLUGS.map((slug, index) => categoryBySlug.get(slug) || {
          id: `fallback-${slug}`,
          ...PERFUME_CATEGORY_FALLBACKS[slug],
          parent_id: null,
          sort_order: index + 1,
          created_at: "",
        }) as Category[]);

        // 2. Fetch products explicitly tagged in the New Arrival collection.
        // This deliberately uses only stable columns so an unfinished optional
        // collection-sorting migration can never hide tagged products.
        const { data: newArrivalCategory, error: newArrivalCategoryError } = await supabase
          .from("categories")
          .select("id")
          .eq("slug", "new-arrival")
          .maybeSingle();

        if (newArrivalCategoryError) {
          console.error("Unable to load New Arrival collection:", newArrivalCategoryError.message);
        } else if (newArrivalCategory) {
          const { data: newArrivalProducts, error: newArrivalProductsError } = await supabase
            .from("products")
            .select("*, images:product_images(*), product_categories!inner(category_id)")
            .eq("status", "active")
            .eq("product_categories.category_id", newArrivalCategory.id)
            .order("created_at", { ascending: false })
            .limit(4);
          if (newArrivalProductsError) console.error("Unable to load New Arrival products:", newArrivalProductsError.message);
          else setNewArrivals((newArrivalProducts || []) as Product[]);
        }

        // 3. Fetch products explicitly tagged in the Best Seller collection.
        const { data: bestSellerCategory, error: bestSellerCategoryError } = await supabase
          .from("categories")
          .select("id")
          .eq("slug", "best-seller")
          .maybeSingle();

        if (bestSellerCategoryError) {
          console.error("Unable to load Best Seller collection:", bestSellerCategoryError.message);
        } else if (bestSellerCategory) {
          const { data: bestSellerProducts, error: bestSellerProductsError } = await supabase
            .from("products")
            .select("*, images:product_images(*), product_categories!inner(category_id)")
            .eq("status", "active")
            .eq("product_categories.category_id", bestSellerCategory.id)
            .order("created_at", { ascending: false })
            .limit(4);
          if (bestSellerProductsError) console.error("Unable to load Best Seller products:", bestSellerProductsError.message);
          else setBestSellers((bestSellerProducts || []) as Product[]);
        }
      } catch (err) {
        console.error("Failed to fetch page data", err);
      }
    };
    fetchData();
  }, []);

  // Auto rotate hero slides
  useEffect(() => {
    if (heroSlides.length === 0) return;
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % heroSlides.length);
    }, 6000);
    return () => clearInterval(interval);
  }, [heroSlides]);

  // Handle Newsletter Submission
  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;

    setIsSubmittingNewsletter(true);
    try {
      const { error } = await supabase
        .from("subscribers")
        .insert({ email: newsletterEmail.trim() });

      if (error) {
        if (error.code === "23505") {
          toast.info("This email is already subscribed.");
        } else {
          toast.error("Subscription failed. Please try again.");
        }
      } else {
        toast.success("Thank you for subscribing to our updates!");
        setNewsletterEmail("");
      }
    } catch (err) {
      toast.error("Something went wrong");
    } finally {
      setIsSubmittingNewsletter(false);
    }
  };

  return (
    <div className="font-sans min-h-screen">
      {/* 1. Hero Section Slider */}
      <section className="relative w-full min-h-[600px] h-[calc(100vh-124px)] bg-[#211815] overflow-hidden">
        {heroSlides.length > 0 && (
          <div className="w-full h-full relative">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentSlide}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.8 }}
                className="absolute inset-0 w-full h-full"
              >
                {/* Background image */}
                <div className="absolute inset-0 bg-gradient-to-r from-[#170f0d]/80 via-[#170f0d]/35 to-transparent z-10" />
                <img
                  src={heroSlides[currentSlide].image_url}
                  alt={heroSlides[currentSlide].heading}
                  className="w-full h-full object-cover object-center"
                />

                {/* Overlay CTA */}
                {heroSlides[currentSlide].heading && <div className="absolute inset-0 flex items-center z-20">
                  <div className="max-w-[1440px] w-full mx-auto px-6 md:px-16 flex flex-col items-start text-white">
                    <span className="mb-5 border border-white/45 px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.28em] text-white/90">Solvéra fragrance house</span>
                    {/* Word-by-word stagger animation */}
                    <h1 className="text-5xl md:text-7xl font-serif font-medium leading-[1.04] max-w-2xl mb-5 text-white drop-shadow-sm">
                      {heroSlides[currentSlide].heading.split(" ").map((word, i) => (
                        <motion.span
                          key={i}
                          initial={{ opacity: 0, y: 15 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.15 + 0.2, duration: 0.5 }}
                          className="inline-block mr-4"
                        >
                          {word}
                        </motion.span>
                      ))}
                    </h1>
                    <motion.p
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.6, duration: 0.5 }}
                      className="text-sm md:text-base text-[#F5F5F0] font-light max-w-md tracking-wide mb-8 leading-relaxed"
                    >
                      {heroSlides[currentSlide].subheading}
                    </motion.p>
                    <motion.div
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.8, duration: 0.5 }}
                    >
                      <Link href={heroSlides[currentSlide].cta_link}>
                        <Button variant="primary" shimmer className="bg-[#f8f1e7] text-[#251b17] hover:bg-white px-8">
                          {heroSlides[currentSlide].cta_text}
                        </Button>
                      </Link>
                    </motion.div>
                  </div>
                </div>}
              </motion.div>
            </AnimatePresence>

            {/* Slider Dots */}
            <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-35 flex gap-2">
              {heroSlides.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setCurrentSlide(i)}
                  className={`w-12 h-1 transition-all rounded-none ${
                    i === currentSlide ? "bg-white" : "bg-white/40"
                  }`}
                  aria-label={`Go to slide ${i + 1}`}
                />
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 2. Trust Badges / Infobar */}
      <section className="bg-white border-y border-black/5 py-8">
        <div className="max-w-[1440px] mx-auto px-6 md:px-16 grid grid-cols-1 sm:grid-cols-3 gap-8 text-center sm:text-left">
          <div className="flex items-center gap-4 justify-center sm:justify-start">
            <Truck className="w-6 h-6 text-[#1A1A1A]" />
            <div>
              <h4 className="text-xs font-bold uppercase tracking-widest text-[#1A1A1A]">Complimentary Delivery</h4>
              <p className="text-[11px] text-[#6B6B6B]">Free shipping on orders above Rs. 1,500</p>
            </div>
          </div>
          <div className="flex items-center gap-4 justify-center sm:justify-start">
            <RefreshCw className="w-6 h-6 text-[#1A1A1A]" />
            <div>
              <h4 className="text-xs font-bold uppercase tracking-widest text-[#1A1A1A]">Hassle-Free Returns</h4>
              <p className="text-[11px] text-[#6B6B6B]">14-day premium return policy</p>
            </div>
          </div>
          <div className="flex items-center gap-4 justify-center sm:justify-start">
            <ShieldCheck className="w-6 h-6 text-[#1A1A1A]" />
            <div>
              <h4 className="text-xs font-bold uppercase tracking-widest text-[#1A1A1A]">Secure Gateway</h4>
              <p className="text-[11px] text-[#6B6B6B]">Fully encrypted checkout compliance</p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Perfume Categories */}
      <section className="py-14 md:py-20 bg-white">
        <div className="max-w-[1440px] mx-auto px-5 md:px-10">
          <div className="flex justify-between items-end mb-7 md:mb-9">
            <div>
              <span className="text-[10px] uppercase tracking-[0.22em] text-[#6B6B6B] font-semibold block mb-2">Find your fragrance</span>
              <h2 className="text-3xl md:text-4xl font-serif text-[#1A1A1A]">Shop by Category</h2>
            </div>
            <Link href="/products" className="hidden sm:flex text-xs uppercase tracking-widest font-bold text-[#1A1A1A] hover:text-accent transition-colors items-center gap-1.5">
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4">
            {categories.map((cat) => (
              <Link key={cat.id} href={`/products?category=${cat.slug}`} className="group relative aspect-[16/8] md:aspect-[16/7] rounded-[1.35rem] bg-[#EAE5DF] overflow-hidden">
                <img
                  src={cat.image_url || "/placeholder-image.svg"}
                  alt={cat.name}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-black/45 via-black/5 to-transparent z-10" />
                <div className="absolute inset-y-0 left-0 z-20 flex max-w-[70%] flex-col justify-center p-6 md:p-10">
                  <span className="mb-2 text-[9px] uppercase tracking-[0.2em] text-white/75">Perfume collection</span>
                  <h3 className="font-serif text-2xl md:text-4xl text-white font-medium">{cat.name}</h3>
                  <span className="text-[9px] uppercase tracking-widest text-white border-b border-white/60 pb-1 mt-4 inline-block w-fit">
                    Explore scents
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. New Arrivals */}
      <section className="py-20 md:py-28 bg-white border-t border-black/5">
        <div className="max-w-[1440px] mx-auto px-6 md:px-16">
          <div className="text-center max-w-xl mx-auto mb-16">
            <span className="text-[10px] uppercase tracking-widest text-[#6B6B6B] font-semibold block mb-2">Lately Released</span>
            <h2 className="text-3xl md:text-4xl font-serif text-[#1A1A1A]">New Arrivals</h2>
            <div className="w-12 h-0.5 bg-accent/20 mx-auto mt-4" />
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {newArrivals.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* 5. Promotional Sale Banner with Countdown */}
      <section className="relative py-24 md:py-32 bg-[#3a2026] text-white overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_0%,rgba(210,174,111,.22),transparent_45%),radial-gradient(ellipse_at_100%_100%,rgba(255,255,255,.08),transparent_40%)] pointer-events-none" />
        <div className="max-w-[1440px] mx-auto px-6 md:px-16 relative z-10 flex flex-col md:flex-row items-center justify-between gap-12">
          
          <div className="space-y-4 max-w-lg text-center md:text-left">
            <span className="text-[10px] uppercase tracking-[0.24em] text-[#dfc38a] font-bold">A special indulgence</span>
            <h2 className="text-4xl md:text-6xl font-serif leading-tight">The Scent<br/>Edit</h2>
            <p className="text-xs md:text-sm text-[#A3A3A3] font-light max-w-sm">
              Take 20% off selected fragrances. A beautiful excuse to begin your next signature scent.
            </p>
          </div>

          {/* Countdown Clock */}
          <div className="flex flex-col items-center gap-6">
            <div className="flex gap-4 md:gap-6 font-sans">
              <div className="flex flex-col items-center">
                <span className="text-3xl md:text-5xl font-semibold tracking-tight">{String(countdown.days).padStart(2, "0")}</span>
                <span className="text-[9px] uppercase tracking-widest text-[#A3A3A3] mt-1">Days</span>
              </div>
              <span className="text-3xl md:text-5xl font-light text-[#A3A3A3]">:</span>
              <div className="flex flex-col items-center">
                <span className="text-3xl md:text-5xl font-semibold tracking-tight">{String(countdown.hours).padStart(2, "0")}</span>
                <span className="text-[9px] uppercase tracking-widest text-[#A3A3A3] mt-1">Hours</span>
              </div>
              <span className="text-3xl md:text-5xl font-light text-[#A3A3A3]">:</span>
              <div className="flex flex-col items-center">
                <span className="text-3xl md:text-5xl font-semibold tracking-tight">{String(countdown.minutes).padStart(2, "0")}</span>
                <span className="text-[9px] uppercase tracking-widest text-[#A3A3A3] mt-1">Minutes</span>
              </div>
              <span className="text-3xl md:text-5xl font-light text-[#A3A3A3]">:</span>
              <div className="flex flex-col items-center">
                <span className="text-3xl md:text-5xl font-semibold tracking-tight">{String(countdown.seconds).padStart(2, "0")}</span>
                <span className="text-[9px] uppercase tracking-widest text-[#A3A3A3] mt-1">Seconds</span>
              </div>
            </div>
            <Link href="/products">
                <Button variant="primary" className="bg-[#f8f1e7] text-[#3a2026] hover:bg-white" size="lg">
                Explore the edit
              </Button>
            </Link>
          </div>

        </div>
      </section>

      {/* 6. Best Sellers */}
      <section className="py-20 md:py-28 bg-[#FAFAFA]">
        <div className="max-w-[1440px] mx-auto px-6 md:px-16">
          <div className="text-center max-w-xl mx-auto mb-16">
            <span className="text-[10px] uppercase tracking-widest text-[#6B6B6B] font-semibold block mb-2">Most Coveted</span>
            <h2 className="text-3xl md:text-4xl font-serif text-[#1A1A1A]">Best Sellers</h2>
            <div className="w-12 h-0.5 bg-accent/20 mx-auto mt-4" />
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {bestSellers.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* 7. Testimonials */}
      <section className="py-20 bg-white border-t border-black/5">
        <div className="max-w-[1440px] mx-auto px-6 md:px-16 text-center">
          <span className="text-[10px] uppercase tracking-widest text-[#6B6B6B] font-semibold block mb-8">Testimonials</span>
          <div className="max-w-3xl mx-auto">
            <div className="flex justify-center gap-1 text-yellow-500 mb-6">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="w-4.5 h-4.5 fill-current" />
              ))}
            </div>
            <blockquote className="font-serif text-xl md:text-2xl text-[#1A1A1A] italic leading-relaxed mb-6">
              "The Travertine tray and vase arrived yesterday. Exceptional craftsmanship and beautiful packaging. Their design aesthetics fits my interior space seamlessly. Highly recommended!"
            </blockquote>
            <cite className="text-xs uppercase tracking-widest font-bold text-[#6B6B6B] not-italic">
              Aria V. — Architect & Designer
            </cite>
          </div>
        </div>
      </section>

      {/* 8. Newsletter Section */}
      <section className="py-20 md:py-28 bg-[#F5F5F0] border-t border-black/5">
        <div className="max-w-[1440px] mx-auto px-6 md:px-16 text-center max-w-2xl">
          <span className="text-[10px] uppercase tracking-widest text-[#6B6B6B] font-bold block mb-3">Newsletter</span>
          <h2 className="text-3xl font-serif text-[#1A1A1A] mb-4">Stay in our Loop</h2>
          <p className="text-xs text-[#6B6B6B] max-w-md mx-auto mb-8 font-light leading-relaxed">
            Subscribe to receive priority notifications on seasonal launches, editorial features, and exclusive previews.
          </p>

          <form onSubmit={handleNewsletterSubmit} className="flex flex-col sm:flex-row gap-2 max-w-md mx-auto">
            <input
              type="email"
              placeholder="ENTER YOUR EMAIL"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              className="flex-grow h-11 px-4 text-xs tracking-wider border border-black/10 rounded-none bg-white focus:outline-none focus:border-[#2563EB]"
            />
            <Button
              type="submit"
              variant="primary"
              disabled={isSubmittingNewsletter}
              className="h-11 px-6 text-xs uppercase"
            >
              {isSubmittingNewsletter ? "Subscribing..." : (
                <span className="flex items-center gap-1">
                  Subscribe <Send className="w-3 h-3" />
                </span>
              )}
            </Button>
          </form>
        </div>
      </section>
    </div>
  );
}
