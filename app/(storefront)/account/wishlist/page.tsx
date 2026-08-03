"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Heart, ChevronRight, ShoppingBag } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/lib/supabase";
import { Product } from "@/types";
import ProductCard from "@/components/storefront/ProductCard";
import Skeleton from "@/components/ui/Skeleton";
import Button from "@/components/ui/Button";

export default function WishlistPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  
  const [wishlistProducts, setWishlistProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);

  // Redirect if not logged in
  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/account/auth");
    }
  }, [user, authLoading, router]);

  // Load Wishlist items
  useEffect(() => {
    const fetchWishlist = async () => {
      if (!user) return;
      setLoadingProducts(true);
      try {
        const { data, error } = await supabase
          .from("wishlist")
          .select("*, products(*, product_images(*), category:categories!products_category_id_fkey(*))")
          .eq("user_id", user.id);

        if (data) {
          // Extract nested product objects
          const prods = data
            .map((item: any) => item.products)
            .filter((p) => p !== null) as Product[];
          
          // Re-map images to match ProductCard's layout joined format
          const mappedProds = prods.map((p: any) => ({
            ...p,
            images: p.product_images || [],
            category: p.category || null,
          }));

          setWishlistProducts(mappedProds as Product[]);
        }
      } catch (err) {
        console.error("Wishlist fetch error:", err);
      } finally {
        setLoadingProducts(false);
      }
    };

    if (user) fetchWishlist();
  }, [user]);

  if (authLoading || loadingProducts) {
    return (
      <div className="font-sans max-w-[1440px] mx-auto px-6 md:px-16 py-12 space-y-8 animate-pulse">
        <div className="text-center">
          <Skeleton className="h-10 w-1/4 mx-auto mb-3" />
          <Skeleton className="h-4 w-1/6 mx-auto" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="flex flex-col gap-4">
              <Skeleton className="aspect-[3/4]" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-1/3" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="font-sans max-w-[1440px] mx-auto px-6 md:px-16 py-8">
      {/* Breadcrumbs */}
      <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest text-[#6B6B6B] mb-8">
        <Link href="/" className="hover:text-[#1A1A1A]">Home</Link>
        <ChevronRight className="w-3 h-3" />
        <Link href="/account" className="hover:text-[#1A1A1A]">Account</Link>
        <ChevronRight className="w-3 h-3" />
        <span className="text-[#1A1A1A] font-semibold">Wishlist</span>
      </div>

      <div className="text-center mb-12">
        <h1 className="text-3xl font-serif text-[#1A1A1A] mb-3">Your Wishlist</h1>
        <p className="text-xs text-[#6B6B6B] uppercase tracking-widest font-light">
          Your saved items and collections.
        </p>
      </div>

      {wishlistProducts.length === 0 ? (
        <div className="text-center py-20 bg-[#F5F5F0] border border-black/5 flex flex-col items-center justify-center space-y-4 max-w-xl mx-auto">
          <div className="w-16 h-16 rounded-full bg-white flex items-center justify-center shadow-sm">
            <Heart className="w-6 h-6 text-[#6B6B6B]" />
          </div>
          <p className="text-sm text-[#6B6B6B]">You haven't saved any items yet.</p>
          <Link href="/products">
            <Button variant="primary">Start Exploring</Button>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {wishlistProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
