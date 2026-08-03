"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { ShoppingBag, Heart } from "lucide-react";
import Link from "next/link";
import { Product } from "@/types";
import { formatCurrency } from "@/lib/utils";
import { useCart } from "@/hooks/useCart";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import useToast from "@/components/ui/Toast";
import { AnimatePresence } from "framer-motion";

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addItem } = useCart();
  const { user } = useAuth();
  const toast = useToast();
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  // Check if product is new (created in the last 7 days)
  const isNew = () => {
    const createdDate = new Date(product.created_at);
    const diffTime = Math.abs(new Date().getTime() - createdDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays <= 7;
  };

  const mainImage = product.images?.[0]?.image_url || "/placeholder-image.svg";
  const hoverImage = product.images?.[1]?.image_url || mainImage;
  const regularPrice = Number(product.price);
  const salePrice = Number(product.sale_price);
  const hasValidSale = Boolean(product.sale_price) && Number.isFinite(salePrice) && salePrice > 0 && salePrice < regularPrice;
  const discountPercent = hasValidSale ? Math.round(((regularPrice - salePrice) / regularPrice) * 100) : 0;

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    addItem({
      productId: product.id,
      variantId: null, // Default
      title: product.title,
      price: hasValidSale ? salePrice : regularPrice,
      image: mainImage,
      stock: product.stock_quantity,
      variantInfo: null,
    });
    
    toast.success(`${product.title} added to cart!`);
  };

  const handleToggleWishlist = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!user) {
      toast.info("Please login to wishlist products");
      return;
    }

    try {
      if (isWishlisted) {
        const { error } = await supabase
          .from("wishlist")
          .delete()
          .eq("user_id", user.id)
          .eq("product_id", product.id);

        if (!error) {
          setIsWishlisted(false);
          toast.success("Removed from wishlist");
        }
      } else {
        const { error } = await supabase
          .from("wishlist")
          .insert({ user_id: user.id, product_id: product.id });

        if (!error) {
          setIsWishlisted(true);
          toast.success("Added to wishlist");
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="group relative flex flex-col font-sans bg-[#fffdfa] border border-[#201916]/8 shadow-[0_14px_35px_rgba(36,24,18,0.06)] overflow-hidden transition-all duration-500 hover:-translate-y-1 hover:shadow-[0_22px_45px_rgba(36,24,18,0.13)]"
    >
      {/* Product Image Area */}
      <Link href={`/products/${product.slug}`} className="relative block aspect-[4/5] bg-[#eee8e0] overflow-hidden">
        {/* Badges */}
        <div className="absolute top-3 left-3 z-30 flex flex-col gap-1.5 pointer-events-none">
          {isNew() && (
            <span className="bg-[#6f2d3c] text-white text-[9px] font-semibold uppercase tracking-widest px-2.5 py-1">
              NEW
            </span>
          )}
          {hasValidSale && (
            <span className="bg-red-600 text-white text-[9px] font-semibold uppercase tracking-widest px-2.5 py-1">
              {discountPercent}% OFF
            </span>
          )}
        </div>

        {/* Wishlist Button */}
        <button
          onClick={handleToggleWishlist}
          className="absolute top-3 right-3 z-30 p-2 bg-white/80 backdrop-blur-sm rounded-full text-[#1A1A1A] hover:bg-white hover:text-red-500 shadow-sm transition-all focus:outline-none"
        >
          <motion.div whileTap={{ scale: 0.8 }} animate={isWishlisted ? { scale: [1, 1.2, 1] } : {}}>
            <Heart className={`w-4 h-4 ${isWishlisted ? "fill-red-500 text-red-500" : ""}`} />
          </motion.div>
        </button>

        {/* Primary and secondary image transition */}
        <div className="w-full h-full relative">
          <motion.img
            src={mainImage}
            alt={product.title}
            className="w-full h-full object-cover"
            animate={{
              scale: isHovered ? 1.05 : 1,
              opacity: isHovered && hoverImage !== mainImage ? 0 : 1,
            }}
            transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
          />
          {hoverImage !== mainImage && (
            <motion.img
              src={hoverImage}
              alt={`${product.title} Alternate`}
              className="absolute inset-0 w-full h-full object-cover opacity-0"
              animate={{
                scale: isHovered ? 1.05 : 1,
                opacity: isHovered ? 1 : 0,
              }}
              transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
            />
          )}
        </div>

        {/* Quick Add Button Slide Up */}
        <AnimatePresence>
          {isHovered && product.stock_quantity > 0 && (
            <motion.button
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 20, opacity: 0 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              onClick={handleQuickAdd}
              className="absolute bottom-4 left-4 right-4 z-20 bg-white text-[#1A1A1A] border border-black/10 py-3 text-[10px] font-bold uppercase tracking-widest shadow-md hover:bg-[#1A1A1A] hover:text-white transition-all flex items-center justify-center gap-1.5"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              Quick Add
            </motion.button>
          )}
        </AnimatePresence>
      </Link>

      {/* Info details */}
      <div className="p-5 flex flex-col flex-grow bg-[#fffdfa] z-10">
        <span className="text-[9px] uppercase tracking-[0.18em] text-[#9a7a52] font-semibold mb-2">
          {product.category?.name || "Collection"}
        </span>
        <h3 className="font-serif text-lg text-[#1A1A1A] line-clamp-1 mb-3">
          <Link href={`/products/${product.slug}`} className="hover:underline">
            {product.title}
          </Link>
        </h3>
        <div className="mt-auto flex items-baseline gap-2">
          {hasValidSale ? (
            <>
              <span className="text-sm font-semibold text-red-600">
                {formatCurrency(salePrice)}
              </span>
              <span className="text-xs text-[#6B6B6B] line-through">
                {formatCurrency(regularPrice)}
              </span>
              <span className="rounded-full bg-red-50 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-red-700">
                Save {discountPercent}%
              </span>
            </>
          ) : (
            <span className="text-sm font-semibold text-[#1A1A1A]">
              {formatCurrency(regularPrice)}
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
}

export default ProductCard;
