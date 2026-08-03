"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search as SearchIcon, X, Clock, ShoppingBag } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Product } from "@/types";
import { formatCurrency } from "@/lib/utils";
import ProductCard from "@/components/storefront/ProductCard";
import Skeleton from "@/components/ui/Skeleton";
import Button from "@/components/ui/Button";

function SearchContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const queryParam = searchParams.get("q") || "";

  const [query, setQuery] = useState(queryParam);
  const [results, setResults] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  // Load recent searches from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem("lux_recent_searches");
      if (stored) setRecentSearches(JSON.parse(stored));
    } catch (e) {
      console.error(e);
    }
  }, []);

  // Save query to recent searches
  const saveRecentSearch = (searchVal: string) => {
    if (!searchVal.trim()) return;
    const cleanVal = searchVal.trim().toUpperCase();
    
    setRecentSearches((prev) => {
      const filtered = prev.filter((s) => s !== cleanVal);
      const updated = [cleanVal, ...filtered].slice(0, 5); // limit to 5
      try {
        localStorage.setItem("lux_recent_searches", JSON.stringify(updated));
      } catch (e) {
        console.error(e);
      }
      return updated;
    });
  };

  // Fetch search results on queryParam change
  useEffect(() => {
    const fetchResults = async () => {
      if (!queryParam.trim()) {
        setResults([]);
        return;
      }
      
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from("products")
          .select("id,title,slug,category_id,price,sale_price,sku,stock_quantity,status,created_at,updated_at,images:product_images(id,product_id,image_url,sort_order,alt_text)")
          .eq("status", "active")
          .or(`title.ilike.%${queryParam}%,description.ilike.%${queryParam}%`);

        if (error) throw error;
        if (data) setResults(data as Product[]);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };

    fetchResults();
  }, [queryParam]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    saveRecentSearch(query);
    router.push(`/search?q=${encodeURIComponent(query.trim())}`);
  };

  const handleRecentClick = (s: string) => {
    setQuery(s);
    saveRecentSearch(s);
    router.push(`/search?q=${encodeURIComponent(s)}`);
  };

  const clearRecentSearches = () => {
    setRecentSearches([]);
    try {
      localStorage.removeItem("lux_recent_searches");
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="font-sans max-w-[1440px] mx-auto px-6 md:px-16 py-12 md:py-20">
      
      {/* Search Input Area */}
      <form onSubmit={handleSearchSubmit} className="max-w-2xl mx-auto mb-12 relative flex items-center">
        <input
          type="text"
          placeholder="SEARCH FOR VASES, LINENS, CUSHIONS..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full h-14 pl-12 pr-12 text-sm tracking-wider uppercase border border-black/10 rounded-none bg-white focus:outline-none focus:border-accent"
        />
        <SearchIcon className="w-5 h-5 text-[#6B6B6B] absolute left-4 pointer-events-none" />
        {query && (
          <button 
            type="button" 
            onClick={() => setQuery("")} 
            className="absolute right-4 p-1 text-[#6B6B6B] hover:text-[#1A1A1A]"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </form>

      {/* Recent Searches */}
      {recentSearches.length > 0 && !queryParam && (
        <div className="max-w-2xl mx-auto mb-12">
          <div className="flex justify-between items-center mb-4 border-b border-black/5 pb-2">
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#6B6B6B]">Recent Searches</h3>
            <button 
              onClick={clearRecentSearches} 
              className="text-[9px] uppercase tracking-wider text-[#6B6B6B] hover:underline"
            >
              Clear
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {recentSearches.map((s) => (
              <button
                key={s}
                onClick={() => handleRecentClick(s)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#F5F5F0] hover:bg-[#EAEAE0] text-[10px] uppercase font-semibold text-[#1A1A1A] transition-colors"
              >
                <Clock className="w-3 h-3 text-[#6B6B6B]" /> {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Search Results Display */}
      {queryParam && (
        <div className="space-y-8">
          <h2 className="text-lg font-serif text-[#1A1A1A] border-b border-black/5 pb-3">
            {loading ? "Searching..." : `Search Results for "${queryParam}" (${results.length})`}
          </h2>

          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="flex flex-col gap-4">
                  <Skeleton className="aspect-[3/4]" />
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-4 w-1/3" />
                </div>
              ))}
            </div>
          ) : results.length === 0 ? (
            <div className="text-center py-20 bg-[#F5F5F0] border border-black/5 flex flex-col items-center justify-center space-y-4 max-w-xl mx-auto">
              <p className="text-sm text-[#6B6B6B]">No matching items found. Try searching for other collections.</p>
              <Button variant="outline" onClick={() => { setQuery(""); router.push("/search"); }}>
                Reset Search
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 animate-fadeIn">
              {results.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={
      <div className="font-sans max-w-[1440px] mx-auto px-6 md:px-16 py-12 text-center space-y-8">
        <Skeleton className="h-14 max-w-2xl mx-auto" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="flex flex-col gap-4">
              <Skeleton className="aspect-[3/4]" />
              <Skeleton className="h-4 w-2/3" />
            </div>
          ))}
        </div>
      </div>
    }>
      <SearchContent />
    </Suspense>
  );
}
