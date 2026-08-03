"use client";

import React, { useState, useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence, useAnimation } from "framer-motion";
import { ChevronRight, Star, Heart, Plus, Minus, ArrowLeftRight, Truck, Award, ShoppingBag, Sparkles } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Product, Review } from "@/types";
import { formatCurrency } from "@/lib/utils";
import { useCart } from "@/hooks/useCart";
import { useAuth } from "@/hooks/useAuth";
import ProductCard from "@/components/storefront/ProductCard";
import Button from "@/components/ui/Button";
import Skeleton from "@/components/ui/Skeleton";
import useToast from "@/components/ui/Toast";

export default function ProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { addItem, setCartDrawerOpen } = useCart();
  const { user } = useAuth();
  const toast = useToast();
  
  const slug = params.slug as string;

  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  // Detail States
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedColor, setSelectedColor] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [activeAccordion, setActiveAccordion] = useState<string | null>("desc");

  // Review Form States
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewBody, setReviewBody] = useState("");
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  // Flying Image Animation State
  const [flyingGhost, setFlyingGhost] = useState<{
    x: number;
    y: number;
    w: number;
    h: number;
    targetX: number;
    targetY: number;
    src: string;
  } | null>(null);

  const mainImageRef = useRef<HTMLImageElement>(null);

  // Fetch Product details, Reviews, and Related products
  useEffect(() => {
    const fetchProductDetails = async () => {
      setLoading(true);
      try {
        const { data: prod, error } = await supabase
          .from("products")
          .select("*, images:product_images(*), category:categories!products_category_id_fkey(*), product_categories(category_id, category:categories(*))")
          .eq("slug", slug)
          .eq("status", "active")
          .single();

        if (error || !prod) {
          toast.error("Product not found");
          router.push("/products");
          return;
        }

        const pData = prod as Product;
        setProduct(pData);
        
        // Auto select first variant values if available
        if (pData.stock_quantity > 0) {
          setSelectedSize("M"); // Fallbacks
          setSelectedColor("Cream");
        }

        // Fetch Reviews
        const { data: revs } = await supabase
          .from("reviews")
          .select("*, profiles(*)")
          .eq("product_id", pData.id)
          .order("created_at", { ascending: false });
        if (revs) setReviews(revs as Review[]);

        // Fetch Related Products
        const { data: rel } = await supabase
          .from("products")
          .select("*, images:product_images(*), category:categories!products_category_id_fkey(*), product_categories!inner(category_id, category:categories(*))")
          .eq("product_categories.category_id", pData.category_id)
          .neq("id", pData.id)
          .limit(4);
        
        if (rel && rel.length > 0) {
          setRelatedProducts(rel as Product[]);
        } else {
          // Fallback mocks
          setRelatedProducts([]);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    if (slug) fetchProductDetails();
  }, [slug]);

  // Handle Add to Cart with Flying Arc Animation
  const handleAddToCart = async () => {
    if (!product) return;

    const mainImgSrc = product.images?.[selectedImage]?.image_url || "/placeholder-image.svg";
    
    // Coordinates calculation
    const mainImgEl = mainImageRef.current;
    const cartIconEl = document.querySelector('[aria-label="Open shopping cart"]');

    if (mainImgEl && cartIconEl) {
      const imgRect = mainImgEl.getBoundingClientRect();
      const cartRect = cartIconEl.getBoundingClientRect();

      setFlyingGhost({
        x: imgRect.left,
        y: imgRect.top,
        w: imgRect.width,
        h: imgRect.height,
        targetX: cartRect.left,
        targetY: cartRect.top,
        src: mainImgSrc,
      });
    }

    // Add to cart state
    addItem({
      productId: product.id,
      variantId: null,
      title: product.title,
      price: product.sale_price ? Number(product.sale_price) : Number(product.price),
      image: mainImgSrc,
      stock: product.stock_quantity,
      variantInfo: selectedSize || selectedColor ? {
        ...(selectedSize && { Size: selectedSize }),
        ...(selectedColor && { Color: selectedColor }),
      } : null,
      quantity,
    });

    toast.success(`${product.title} added to cart!`);
    
    // Clear flying ghost after animation completes (0.8s)
    setTimeout(() => {
      setFlyingGhost(null);
    }, 800);
  };

  // Handle Review Submit
  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product || !user) return;

    setIsSubmittingReview(true);
    try {
      const { data, error } = await supabase.from("reviews").insert({
        product_id: product.id,
        user_id: user.id,
        rating: reviewRating,
        title: reviewTitle,
        body: reviewBody,
        is_verified: true, // Auto verifying reviews for this demo
      }).select("*, profiles(*)").single();

      if (error) {
        toast.error("Failed to submit review.");
      } else {
        toast.success("Review submitted successfully!");
        setReviews((prev) => [data as Review, ...prev]);
        setReviewTitle("");
        setReviewBody("");
      }
    } catch (err) {
      toast.error("Error submitting review");
    } finally {
      setIsSubmittingReview(false);
    }
  };

  // Average Rating Calculation
  const avgRating = reviews.length > 0 
    ? (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1)
    : "5.0";

  if (loading) {
    return (
      <div className="font-sans max-w-[1440px] mx-auto px-6 md:px-16 py-12 space-y-8 animate-pulse">
        <Skeleton className="h-6 w-1/4" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
          <Skeleton className="aspect-[3/4]" />
          <div className="space-y-6">
            <Skeleton className="h-10 w-2/3" />
            <Skeleton className="h-6 w-1/4" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) return null;

  const mainImage = product.images?.[selectedImage]?.image_url || "/placeholder-image.svg";

  return (
    <div className="font-sans bg-[#fcfaf7]"><div className="max-w-[1440px] mx-auto px-5 md:px-12 py-8 md:py-12">
      {/* Breadcrumbs */}
      <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest text-[#6B6B6B] mb-8">
        <Link href="/" className="hover:text-[#1A1A1A]">Home</Link>
        <ChevronRight className="w-3 h-3" />
        <Link href="/products" className="hover:text-[#1A1A1A]">Products</Link>
        <ChevronRight className="w-3 h-3" />
        <span className="text-[#1A1A1A] font-semibold">{product.title}</span>
      </div>

      {/* Main PDP Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_.9fr] gap-8 lg:gap-16 mb-24">
        
        {/* Left Side: Images Gallery */}
        <div className="flex flex-col gap-4">
          <div className="grain-surface relative aspect-[4/5] bg-[#e9e0d5] overflow-hidden shadow-[0_20px_45px_rgba(42,27,18,.12)]">
            <AnimatePresence mode="wait">
              <motion.img
                key={selectedImage}
                ref={mainImageRef}
                src={mainImage}
                alt={product.title}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="w-full h-full object-cover"
                id="product-main-image"
              />
            </AnimatePresence>
          </div>

          {/* Thumbnails strip */}
          {product.images && product.images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-2">
              {product.images.map((img, i) => (
                <button
                  key={img.id}
                  onClick={() => setSelectedImage(i)}
                  className={`w-20 aspect-[3/4] bg-[#F5F5F0] relative overflow-hidden flex-shrink-0 border-2 transition-smooth ${
                    selectedImage === i ? "border-accent" : "border-transparent"
                  }`}
                >
                  <img src={img.image_url} alt="thumbnail" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Side: Product Details */}
        <div className="flex flex-col self-start lg:sticky lg:top-8 border border-[#241b16]/10 bg-[#fffdfa] p-6 md:p-9 shadow-[0_18px_50px_rgba(42,27,18,.06)]">
          {/* Header */}
          <span className="text-[10px] uppercase tracking-[0.22em] text-[#9a7a52] font-semibold mb-3">
            {product.category?.name || "Collection"}
          </span>
          <h1 className="text-4xl lg:text-5xl font-serif text-[#1A1A1A] mb-4">{product.title}</h1><div className="luxury-rule mb-5" />
          
          {/* Rating */}
          <div className="flex items-center gap-2 mb-6">
            <div className="flex text-yellow-500">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className={`w-4 h-4 ${i < Math.round(Number(avgRating)) ? "fill-current" : ""}`} />
              ))}
            </div>
            <span className="text-xs text-[#6B6B6B] font-medium">({reviews.length} Customer Reviews)</span>
          </div>

          {/* Pricing */}
          <div className="flex items-baseline gap-3 mb-6">
            {product.sale_price ? (
              <>
                <span className="text-2xl font-semibold text-red-600">
                  {formatCurrency(Number(product.sale_price))}
                </span>
                <span className="text-sm text-[#6B6B6B] line-through">
                  {formatCurrency(Number(product.price))}
                </span>
              </>
            ) : (
              <span className="text-2xl font-semibold text-[#1A1A1A]">
                {formatCurrency(Number(product.price))}
              </span>
            )}
            <span className="text-[10px] text-[#A3A3A3] uppercase tracking-widest ml-auto">SKU: {product.sku}</span>
          </div>

          <hr className="border-black/5 mb-6" />

          {/* Short Description */}
          <p className="text-sm text-[#6B6B6B] font-light leading-relaxed mb-8 whitespace-pre-line">
            {product.description || "A carefully composed fragrance made to leave a beautiful, memorable impression."}
          </p>
          <div className="mb-8 grid grid-cols-3 border-y border-[#241b16]/10 py-4 text-center">{[["TOP","Fresh opening"], ["HEART","Signature notes"], ["BASE","Lasting trail"]].map(([name, note]) => <div key={name} className="px-2"><Sparkles className="mx-auto mb-2 h-3.5 w-3.5 text-[#b28b45]" /><p className="text-[9px] font-bold tracking-[.16em] text-[#6f2d3c]">{name}</p><p className="mt-1 text-[10px] text-[#6B6B6B]">{note}</p></div>)}</div>

          {/* Variant: Colors */}
          <div className="mb-6">
            <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#1A1A1A] mb-3">Choose your bottle</h4>
            <div className="flex gap-3">
              {["Gold", "Onyx", "Blush"].map((col) => (
                <button
                  key={col}
                  onClick={() => setSelectedColor(col)}
                  className={`w-8 h-8 rounded-full border transition-all flex items-center justify-center ${
                    selectedColor === col ? "border-[#1A1A1A] scale-110 shadow-sm" : "border-black/10"
                  }`}
                  style={{
                    backgroundColor: col === "Gold" ? "#c9a35b" : col === "Onyx" ? "#252221" : "#e5b7ad",
                  }}
                  title={col}
                >
                  {selectedColor === col && (
                    <span className={`block w-1.5 h-1.5 rounded-full ${col === "Gold" ? "bg-black" : "bg-white"}`} />
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Variant: Sizes */}
          <div className="mb-8">
            <div className="flex justify-between items-center mb-3">
              <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#1A1A1A]">Select Size</h4>
              <button className="text-[9px] uppercase tracking-wider text-[#6B6B6B] hover:text-[#1A1A1A] underline">
                Size Guide
              </button>
            </div>
            <div className="flex gap-2">
              {["30ml", "50ml", "100ml"].map((sz) => {
                const isOutOfStock = product.stock_quantity === 0;
                return (
                  <button
                    key={sz}
                    disabled={isOutOfStock}
                    onClick={() => setSelectedSize(sz)}
                    className={`w-11 h-11 text-xs font-bold border transition-colors flex items-center justify-center relative ${
                      isOutOfStock ? "opacity-40 line-through cursor-not-allowed border-dashed" : ""
                    } ${
                      selectedSize === sz
                        ? "bg-[#1A1A1A] text-white border-[#1A1A1A]"
                        : "bg-white text-[#1A1A1A] border-black/10 hover:border-[#1A1A1A]"
                    }`}
                  >
                    {sz}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity and Cart Controls */}
          <div className="flex gap-4 mb-8">
            <div className="flex items-center border border-black/10">
              <button
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                className="p-3 text-[#6B6B6B] hover:text-[#1A1A1A]"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="px-4 text-sm font-semibold w-12 text-center text-[#1A1A1A]">
                {quantity}
              </span>
              <button
                onClick={() => setQuantity(Math.min(product.stock_quantity, quantity + 1))}
                className="p-3 text-[#6B6B6B] hover:text-[#1A1A1A]"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <Button
              variant="primary"
              shimmer
              onClick={handleAddToCart}
              disabled={product.stock_quantity === 0}
              className="flex-grow uppercase font-semibold h-[48px]"
              size="lg"
            >
              {product.stock_quantity > 0 ? (
                <span className="flex items-center justify-center gap-2">
                  <ShoppingBag className="w-4.5 h-4.5" /> Add To Cart
                </span>
              ) : (
                "Out of Stock"
              )}
            </Button>
          </div>

          <hr className="border-black/5 mb-8" />

          {/* Bullet trust specs */}
          <div className="space-y-4 text-xs text-[#6B6B6B]">
            <div className="flex items-center gap-3">
              <Truck className="w-4 h-4 text-[#1A1A1A]" />
              <span>Complimentary insured shipping on all orders over Rs. 1,500</span>
            </div>
            <div className="flex items-center gap-3">
              <ArrowLeftRight className="w-4 h-4 text-[#1A1A1A]" />
              <span>14-day replacement warranty and return pickup</span>
            </div>
            <div className="flex items-center gap-3">
              <Award className="w-4 h-4 text-[#1A1A1A]" />
              <span>Authentic fragrances, carefully packed for your collection</span>
            </div>
          </div>

        </div>

      </div>

      {/* Accordion specs details */}
      <section className="mb-20">
        <div className="border-y border-black/5 divide-y divide-black/5">
          {/* Description */}
          <div className="py-4">
            <button
              onClick={() => setActiveAccordion(activeAccordion === "desc" ? null : "desc")}
              className="w-full flex justify-between items-center text-xs font-bold uppercase tracking-widest text-[#1A1A1A] py-2"
            >
              Product Description
              <span>{activeAccordion === "desc" ? "—" : "+"}</span>
            </button>
            <AnimatePresence initial={false}>
              {activeAccordion === "desc" && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden text-xs text-[#6B6B6B] leading-relaxed pt-2 space-y-2 font-light"
                >
                  <p className="whitespace-pre-line">{product.description || "A refined fragrance made for moments that deserve to be remembered."}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Specifications */}
          <div className="py-4">
            <button
              onClick={() => setActiveAccordion(activeAccordion === "specs" ? null : "specs")}
              className="w-full flex justify-between items-center text-xs font-bold uppercase tracking-widest text-[#1A1A1A] py-2"
            >
              Specifications
              <span>{activeAccordion === "specs" ? "—" : "+"}</span>
            </button>
            <AnimatePresence initial={false}>
              {activeAccordion === "specs" && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden text-xs text-[#6B6B6B] pt-2"
                >
                  <table className="w-full text-left divide-y divide-black/5 font-sans">
                    <tbody>
                      <tr className="py-2"><td className="font-bold py-2">Fragrance family</td><td>Signature Eau de Parfum</td></tr>
                      <tr className="py-2"><td className="font-bold py-2">Concentration</td><td>Long-lasting fragrance oil blend</td></tr>
                      <tr className="py-2"><td className="font-bold py-2">Origin</td><td>Carefully curated for your collection</td></tr>
                    </tbody>
                  </table>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* Reviews Section */}
      <section className="mb-20 border-t border-black/5 pt-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
          {/* Breakdown */}
          <div>
            <h3 className="text-xl font-serif text-[#1A1A1A] mb-4">Customer Reviews</h3>
            <div className="flex items-center gap-3 mb-6">
              <span className="text-4xl font-semibold tracking-tight">{avgRating}</span>
              <div>
                <div className="flex text-yellow-500">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className={`w-4 h-4 ${i < Math.round(Number(avgRating)) ? "fill-current" : ""}`} />
                  ))}
                </div>
                <span className="text-[10px] uppercase text-[#6B6B6B] tracking-wider mt-1 block">Based on {reviews.length} reviews</span>
              </div>
            </div>
            
            {/* Submit form link */}
            {user ? (
              <form onSubmit={handleReviewSubmit} className="space-y-4 border border-black/5 p-4 bg-[#FAFAFA]">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#1A1A1A]">Write a Review</h4>
                <div>
                  <label className="block text-[9px] uppercase tracking-widest text-[#6B6B6B] mb-1">Rating</label>
                  <select
                    value={reviewRating}
                    onChange={(e) => setReviewRating(Number(e.target.value))}
                    className="w-full h-8 px-2 text-xs border border-black/10 bg-white"
                  >
                    {[5, 4, 3, 2, 1].map((r) => (
                      <option key={r} value={r}>{r} Stars</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[9px] uppercase tracking-widest text-[#6B6B6B] mb-1">Review Title</label>
                  <input
                    type="text"
                    required
                    value={reviewTitle}
                    onChange={(e) => setReviewTitle(e.target.value)}
                    className="w-full h-8 px-2 text-xs border border-black/10 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[9px] uppercase tracking-widest text-[#6B6B6B] mb-1">Comments</label>
                  <textarea
                    required
                    rows={3}
                    value={reviewBody}
                    onChange={(e) => setReviewBody(e.target.value)}
                    className="w-full p-2 text-xs border border-black/10 bg-white resize-none"
                  />
                </div>
                <Button type="submit" variant="primary" disabled={isSubmittingReview} size="sm" className="w-full">
                  {isSubmittingReview ? "Submitting..." : "Submit Review"}
                </Button>
              </form>
            ) : (
              <p className="text-xs text-[#6B6B6B] font-light">
                Please <Link href="/account/auth" className="underline font-medium text-accent">login</Link> to share your review.
              </p>
            )}
          </div>

          {/* List of Reviews */}
          <div className="md:col-span-2 space-y-6">
            {reviews.length === 0 ? (
              <p className="text-xs text-[#6B6B6B] font-light italic">No reviews yet for this product. Be the first to write a review!</p>
            ) : (
              reviews.map((rev) => (
                <div key={rev.id} className="pb-6 border-b border-black/5 last:border-0 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#1A1A1A]">{rev.profiles?.full_name || rev.profiles?.email || "Verified Buyer"}</span>
                    <span className="text-[10px] text-[#A3A3A3] font-light">
                      {new Date(rev.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex text-yellow-500">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className={`w-3 h-3 ${i < rev.rating ? "fill-current" : ""}`} />
                    ))}
                  </div>
                  {rev.title && <h5 className="text-xs font-bold text-[#1A1A1A]">{rev.title}</h5>}
                  <p className="text-xs text-[#6B6B6B] font-light leading-relaxed">{rev.body}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="border-t border-black/5 pt-16">
          <h3 className="text-2xl font-serif text-[#1A1A1A] mb-8 text-center">You May Also Like</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Flying Ghost Image Portal */}
      <AnimatePresence>
        {flyingGhost && (
          <motion.img
            src={flyingGhost.src}
            initial={{
              position: "fixed",
              top: flyingGhost.y,
              left: flyingGhost.x,
              width: flyingGhost.w,
              height: flyingGhost.h,
              opacity: 0.8,
              zIndex: 9999,
              scale: 1,
              rotate: 0,
            }}
            animate={{
              top: flyingGhost.targetY,
              left: flyingGhost.targetX,
              width: 30,
              height: 40,
              opacity: 0.1,
              scale: 0.2,
              rotate: 10,
            }}
            exit={{ opacity: 0 }}
            transition={{
              duration: 0.75,
              ease: [0.25, 0.46, 0.45, 0.94], // Custom ease curved arc simulation
            }}
            className="pointer-events-none object-cover"
          />
        )}
      </AnimatePresence>
    </div></div>
  );
}
