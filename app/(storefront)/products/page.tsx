"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { SlidersHorizontal, ChevronDown, X, Eye, ShoppingBag } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Product, Category } from "@/types";
import { formatCurrency } from "@/lib/utils";
import ProductCard from "@/components/storefront/ProductCard";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Skeleton from "@/components/ui/Skeleton";
import useToast from "@/components/ui/Toast";
import { useCart } from "@/hooks/useCart";

function PLPContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();
  const { addItem } = useCart();

  // Filters State
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);
  const pageSize = 8;

  // Active filters loaded from URL params
  const [selectedCategory, setSelectedCategory] = useState<string>(searchParams.get("category") || "all");
  const [minPrice, setMinPrice] = useState<string>(searchParams.get("minPrice") || "");
  const [maxPrice, setMaxPrice] = useState<string>(searchParams.get("maxPrice") || "");
  const [selectedSize, setSelectedSize] = useState<string>(searchParams.get("size") || "all");
  const [selectedColor, setSelectedColor] = useState<string>(searchParams.get("color") || "all");
  const [sortBy, setSortBy] = useState<string>(searchParams.get("sort") || "newest");
  const [isFilterSidebarOpen, setIsFilterSidebarOpen] = useState(false);

  // Quick View Modal State
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [selectedQuickSize, setSelectedQuickSize] = useState("");
  const [selectedQuickColor, setSelectedQuickColor] = useState("");
  const [quickQty, setQuickQty] = useState(1);

  // Load Categories on mount
  useEffect(() => {
    const fetchCategories = async () => {
      const { data } = await supabase
        .from("categories")
        .select("*")
        .order("sort_order", { ascending: true });
      if (data) setCategories(data as Category[]);
    };
    fetchCategories();
  }, []);

  // Update URL params when filters change
  useEffect(() => {
    const params = new URLSearchParams();
    if (selectedCategory !== "all") params.set("category", selectedCategory);
    if (minPrice) params.set("minPrice", minPrice);
    if (maxPrice) params.set("maxPrice", maxPrice);
    if (selectedSize !== "all") params.set("size", selectedSize);
    if (selectedColor !== "all") params.set("color", selectedColor);
    if (sortBy !== "newest") params.set("sort", sortBy);

    router.replace(`/products?${params.toString()}`, { scroll: false });
    setPage(1); // Reset page on filter change
    fetchProducts(1, true);
  }, [selectedCategory, minPrice, maxPrice, selectedSize, selectedColor, sortBy]);

  // Fetch Products based on page and filters
  const fetchProducts = async (currentPage: number, replace: boolean = false) => {
    if (currentPage === 1) setLoading(true);
    else setLoadingMore(true);

    try {
      // Do not embed multiple category relationships here: nested embeds can time
      // out and make a valid collection look empty.
      const productSelect = "id,title,slug,category_id,price,sale_price,sku,stock_quantity,status,created_at,updated_at,images:product_images(id,product_id,image_url,sort_order,alt_text)";
      let query = supabase
        .from("products")
        .select(productSelect)
        .eq("status", "active");

      // Filter by Category
      if (selectedCategory !== "all") {
        // Resolve collection tags separately; this stays fast even with many categories.
        const { data: catData, error: categoryError } = await supabase
          .from("categories")
          .select("id")
          .eq("slug", selectedCategory)
          .maybeSingle();
        if (categoryError) throw categoryError;
        if (!catData) {
          setProducts([]);
          setHasMore(false);
          return;
        }

        const { data: assignments, error: assignmentsError } = await supabase
          .from("product_categories")
          .select("product_id")
          .eq("category_id", catData.id);
        if (assignmentsError) throw assignmentsError;
        const productIds = (assignments || []).map((assignment) => assignment.product_id);
        if (productIds.length === 0) {
          setProducts([]);
          setHasMore(false);
          return;
        }
        query = query.in("id", productIds);
      }

      // Filter by Price Range
      if (minPrice) {
        query = query.gte("price", parseFloat(minPrice));
      }
      if (maxPrice) {
        query = query.lte("price", parseFloat(maxPrice));
      }

      // Sorting
      const effectiveSort = sortBy;
      if (effectiveSort === "price-low") {
        query = query.order("price", { ascending: true });
      } else if (effectiveSort === "price-high") {
        query = query.order("price", { ascending: false });
      } else if (effectiveSort === "newest") {
        // newest
        query = query.order("created_at", { ascending: false });
      }

      // Pagination
      const from = (currentPage - 1) * pageSize;
      const to = from + pageSize - 1;
      query = query.range(from, to);

      const { data, error } = await query;

      if (error) throw error;

      if (data) {
        const pageData = data as Product[];
        if (replace) {
          setProducts(pageData);
        } else {
          setProducts((prev) => [...prev, ...pageData]);
        }
        setHasMore(pageData.length === pageSize);
      }
    } catch (err) {
      console.error("Fetch products failed:", err);
      toast.error("Unable to load this collection. Please refresh and try again.");
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const loadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    fetchProducts(nextPage, false);
  };

  // Clear all filters
  const handleClearFilters = () => {
    setSelectedCategory("all");
    setMinPrice("");
    setMaxPrice("");
    setSelectedSize("all");
    setSelectedColor("all");
    setSortBy("newest");
  };

  // Quick View Add to Cart
  const handleQuickViewAdd = () => {
    if (!quickViewProduct) return;
    
    const mainImg = quickViewProduct.images?.[0]?.image_url || "/placeholder-image.svg";
    
    addItem({
      productId: quickViewProduct.id,
      variantId: null,
      title: quickViewProduct.title,
      price: quickViewProduct.sale_price ? Number(quickViewProduct.sale_price) : Number(quickViewProduct.price),
      image: mainImg,
      stock: quickViewProduct.stock_quantity,
      variantInfo: selectedQuickSize || selectedQuickColor ? {
        ...(selectedQuickSize && { Size: selectedQuickSize }),
        ...(selectedQuickColor && { Color: selectedQuickColor }),
      } : null,
      quantity: quickQty,
    });

    toast.success(`${quickViewProduct.title} added to cart!`);
    setQuickViewProduct(null);
  };

  const activeCategory = selectedCategory === "all" ? null : categories.find((category) => category.slug === selectedCategory);

  return (
    <div className="font-sans max-w-[1440px] mx-auto px-6 md:px-16 pb-12">
      {/* Page Header */}
      {activeCategory?.image_url ? (
        <section className="relative mb-12 h-[calc(100vh-5rem)] min-h-[28rem] overflow-hidden bg-[#1A1A1A] w-[calc(100vw)] max-w-none -mx-6 md:-mx-16">
          <img src={activeCategory.image_url} alt={activeCategory.name} className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-black/40" />
          <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center text-white">
            <h1 className="text-4xl font-serif md:text-5xl">{activeCategory.name}</h1>
            {activeCategory.description && <p className="mt-3 max-w-2xl text-xs uppercase tracking-widest text-white/85">{activeCategory.description}</p>}
          </div>
        </section>
      ) : (
        <div className="pt-12 mb-12 text-center">
          <h1 className="mb-3 text-4xl font-serif text-[#1A1A1A] md:text-5xl">{activeCategory?.name || "Shop All Products"}</h1>
          <p className="text-xs font-light uppercase tracking-widest text-[#6B6B6B]">
            {activeCategory?.description || "Objects curated for style, purpose, and utility."}
          </p>
        </div>
      )}

      {/* Filter and Sort Toolbar */}
      <div className="flex items-center justify-between border-b border-black/5 pb-4 mb-8">
        <button
          onClick={() => setIsFilterSidebarOpen(true)}
          className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#1A1A1A] hover:text-accent transition-colors"
        >
          <SlidersHorizontal className="w-4 h-4" /> Filters
        </button>

        {/* Sort Select */}
        <div className="relative flex items-center gap-1.5 text-xs">
          <span className="text-[#6B6B6B] uppercase tracking-widest font-medium">Sort By:</span>
          <div className="relative">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="appearance-none pr-8 bg-transparent text-[#1A1A1A] font-bold uppercase tracking-wider focus:outline-none cursor-pointer"
            >
              <option value="newest">Newest</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="best">Best Selling</option>
            </select>
            <ChevronDown className="w-3 h-3 absolute right-0 top-1/2 -translate-y-1/2 pointer-events-none text-[#6B6B6B]" />
          </div>
        </div>
      </div>

      {/* Active Filter Chips */}
      <div className="flex flex-wrap gap-2 mb-8">
        {selectedCategory !== "all" && (
          <span className="inline-flex items-center gap-1 px-3 py-1 bg-[#F5F5F0] text-[10px] uppercase font-semibold text-[#1A1A1A]">
            Category: {selectedCategory}
            <button onClick={() => setSelectedCategory("all")}><X className="w-3 h-3 ml-1" /></button>
          </span>
        )}
        {(minPrice || maxPrice) && (
          <span className="inline-flex items-center gap-1 px-3 py-1 bg-[#F5F5F0] text-[10px] uppercase font-semibold text-[#1A1A1A]">
            Price: {minPrice || "0"} - {maxPrice || "Max"}
            <button onClick={() => { setMinPrice(""); setMaxPrice(""); }}><X className="w-3 h-3 ml-1" /></button>
          </span>
        )}
        {selectedSize !== "all" && (
          <span className="inline-flex items-center gap-1 px-3 py-1 bg-[#F5F5F0] text-[10px] uppercase font-semibold text-[#1A1A1A]">
            Size: {selectedSize}
            <button onClick={() => setSelectedSize("all")}><X className="w-3 h-3 ml-1" /></button>
          </span>
        )}
        {selectedColor !== "all" && (
          <span className="inline-flex items-center gap-1 px-3 py-1 bg-[#F5F5F0] text-[10px] uppercase font-semibold text-[#1A1A1A]">
            Color: {selectedColor}
            <button onClick={() => setSelectedColor("all")}><X className="w-3 h-3 ml-1" /></button>
          </span>
        )}
        {(selectedCategory !== "all" || minPrice || maxPrice || selectedSize !== "all" || selectedColor !== "all") && (
          <button
            onClick={handleClearFilters}
            className="text-[10px] font-bold uppercase tracking-widest text-[#6B6B6B] hover:text-[#1A1A1A] underline transition-colors ml-2"
          >
            Clear All
          </button>
        )}
      </div>

      {/* Products Display Section */}
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="flex flex-col gap-4">
              <Skeleton className="aspect-[3/4]" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-1/3" />
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-20 bg-[#F5F5F0] border border-black/5 space-y-4">
          <p className="text-sm text-[#6B6B6B]">No products found matching the selected filters.</p>
          <Button variant="outline" onClick={handleClearFilters}>
            Clear Filters
          </Button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {products.map((product) => (
              <div key={product.id} className="relative group/plp">
                <ProductCard product={product} />
                {/* Hover Eye Icon for Quick View */}
                <button
                  onClick={() => {
                    setQuickViewProduct(product);
                    setQuickQty(1);
                    setSelectedQuickSize("");
                    setSelectedQuickColor("");
                  }}
                  className="absolute top-[35%] left-1/2 -translate-x-1/2 -translate-y-1/2 z-30 bg-white/95 backdrop-blur-sm p-3 rounded-full text-[#1A1A1A] opacity-0 group-hover/plp:opacity-100 transition-opacity duration-300 shadow-md hover:bg-[#1A1A1A] hover:text-white"
                  aria-label="Quick view product"
                >
                  <Eye className="w-4.5 h-4.5" />
                </button>
              </div>
            ))}
          </div>

          {/* Load More Trigger */}
          {hasMore && (
            <div className="text-center mt-16">
              <Button
                variant="outline"
                onClick={loadMore}
                disabled={loadingMore}
                className="w-44 text-xs font-bold"
              >
                {loadingMore ? "Loading..." : "Load More"}
              </Button>
            </div>
          )}
        </>
      )}

      {/* 5. Filters Drawer/Sidebar (Animate from Left) */}
      <AnimatePresence>
        {isFilterSidebarOpen && (
          <div className="fixed inset-0 z-50 flex">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsFilterSidebarOpen(false)}
              className="fixed inset-0 bg-black/20 backdrop-blur-sm"
            />

            {/* Sidebar Drawer */}
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "tween", duration: 0.35, ease: [0.25, 0.1, 0.25, 1] }}
              className="relative w-screen max-w-sm bg-white shadow-premium flex flex-col p-6 overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-black/5 pb-4 mb-6">
                <h3 className="text-sm font-bold uppercase tracking-widest text-[#1A1A1A]">Filters</h3>
                <button onClick={() => setIsFilterSidebarOpen(false)} className="p-1 text-[#6B6B6B] hover:text-[#1A1A1A]">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Categories Filter */}
              <div className="mb-8">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#1A1A1A] mb-3">Categories</h4>
                <div className="flex flex-col gap-2">
                  <button
                    onClick={() => setSelectedCategory("all")}
                    className={`text-left text-xs py-1.5 transition-colors uppercase tracking-wider ${
                      selectedCategory === "all" ? "text-accent font-semibold" : "text-[#6B6B6B] hover:text-[#1A1A1A]"
                    }`}
                  >
                    All Collections
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => setSelectedCategory(cat.slug)}
                      className={`text-left text-xs py-1.5 transition-colors uppercase tracking-wider ${
                        selectedCategory === cat.slug ? "text-accent font-semibold" : "text-[#6B6B6B] hover:text-[#1A1A1A]"
                      }`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Price Filter */}
              <div className="mb-8">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#1A1A1A] mb-3">Price Range</h4>
                <div className="flex items-center gap-3">
                  <div className="relative flex-grow">
                    <input
                      type="number"
                      placeholder="MIN"
                      value={minPrice}
                      onChange={(e) => setMinPrice(e.target.value)}
                      className="w-full h-10 px-3 text-xs border border-black/10 rounded-none bg-white focus:outline-none focus:border-accent"
                    />
                  </div>
                  <span className="text-xs text-[#6B6B6B]">—</span>
                  <div className="relative flex-grow">
                    <input
                      type="number"
                      placeholder="MAX"
                      value={maxPrice}
                      onChange={(e) => setMaxPrice(e.target.value)}
                      className="w-full h-10 px-3 text-xs border border-black/10 rounded-none bg-white focus:outline-none focus:border-accent"
                    />
                  </div>
                </div>
              </div>

              {/* Sizes Filter */}
              <div className="mb-8">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#1A1A1A] mb-3">Sizes</h4>
                <div className="flex flex-wrap gap-2">
                  {["XS", "S", "M", "L", "XL"].map((sz) => (
                    <button
                      key={sz}
                      onClick={() => setSelectedSize(selectedSize === sz ? "all" : sz)}
                      className={`px-3 py-1.5 text-[10px] font-bold border transition-colors ${
                        selectedSize === sz
                          ? "bg-[#1A1A1A] text-white border-[#1A1A1A]"
                          : "bg-white text-[#1A1A1A] border-black/10 hover:border-[#1A1A1A]"
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>

              {/* Colors Filter */}
              <div className="mb-8">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#1A1A1A] mb-3">Colors</h4>
                <div className="flex flex-wrap gap-2">
                  {["Off-White", "Cream", "Charcoal", "Black", "Oak"].map((col) => (
                    <button
                      key={col}
                      onClick={() => setSelectedColor(selectedColor === col ? "all" : col)}
                      className={`px-3 py-1.5 text-[10px] font-bold border transition-colors ${
                        selectedColor === col
                          ? "bg-[#1A1A1A] text-white border-[#1A1A1A]"
                          : "bg-white text-[#1A1A1A] border-black/10 hover:border-[#1A1A1A]"
                      }`}
                    >
                      {col}
                    </button>
                  ))}
                </div>
              </div>

              {/* Apply Button */}
              <Button
                variant="primary"
                onClick={() => setIsFilterSidebarOpen(false)}
                className="w-full mt-auto"
              >
                Apply Filters
              </Button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 6. Quick View Modal */}
      <Modal
        isOpen={quickViewProduct !== null}
        onClose={() => setQuickViewProduct(null)}
        title={quickViewProduct?.title}
      >
        {quickViewProduct && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Image */}
            <div className="aspect-[3/4] bg-[#F5F5F0] overflow-hidden">
              <img
                src={quickViewProduct.images?.[0]?.image_url || "/placeholder-image.svg"}
                alt={quickViewProduct.title}
                className="w-full h-full object-cover"
              />
            </div>

            {/* Info */}
            <div className="flex flex-col justify-between">
              <div>
                <span className="text-[10px] uppercase tracking-widest text-[#6B6B6B] block mb-1">
                  {quickViewProduct.sku}
                </span>
                <p className="text-xl font-semibold text-[#1A1A1A] mb-4">
                  {formatCurrency(quickViewProduct.sale_price ? Number(quickViewProduct.sale_price) : Number(quickViewProduct.price))}
                </p>
                <p className="text-xs text-[#6B6B6B] font-light leading-relaxed mb-6">
                  {quickViewProduct.description}
                </p>

                {/* Size Selector */}
                <div className="mb-4">
                  <h4 className="text-[10px] font-bold uppercase tracking-wider text-[#1A1A1A] mb-2">Select Size</h4>
                  <div className="flex gap-2">
                    {["S", "M", "L"].map((sz) => (
                      <button
                        key={sz}
                        onClick={() => setSelectedQuickSize(sz)}
                        className={`w-9 h-9 text-xs font-bold border transition-colors ${
                          selectedQuickSize === sz
                            ? "bg-[#1A1A1A] text-white border-[#1A1A1A]"
                            : "bg-white text-[#1A1A1A] border-black/10 hover:border-[#1A1A1A]"
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Color Selector */}
                <div className="mb-6">
                  <h4 className="text-[10px] font-bold uppercase tracking-wider text-[#1A1A1A] mb-2">Select Color</h4>
                  <div className="flex gap-2">
                    {["Cream", "Charcoal"].map((col) => (
                      <button
                        key={col}
                        onClick={() => setSelectedQuickColor(col)}
                        className={`px-3 py-1.5 text-xs font-bold border transition-colors ${
                          selectedQuickColor === col
                            ? "bg-[#1A1A1A] text-white border-[#1A1A1A]"
                            : "bg-white text-[#1A1A1A] border-black/10 hover:border-[#1A1A1A]"
                        }`}
                      >
                        {col}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Add to Cart CTA */}
              <div className="space-y-4">
                {quickViewProduct.stock_quantity > 0 ? (
                  <Button
                    variant="primary"
                    shimmer
                    onClick={handleQuickViewAdd}
                    className="w-full flex items-center justify-center gap-1.5"
                  >
                    <ShoppingBag className="w-4 h-4" /> Add to Cart
                  </Button>
                ) : (
                  <Button variant="primary" disabled className="w-full">
                    Out of Stock
                  </Button>
                )}
                <Link
                  href={`/products/${quickViewProduct.slug}`}
                  onClick={() => setQuickViewProduct(null)}
                  className="block text-center text-xs uppercase tracking-wider text-[#6B6B6B] hover:text-[#1A1A1A] hover:underline"
                >
                  View Full Product Details
                </Link>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default function ProductListingPage() {
  return (
    <Suspense fallback={
      <div className="font-sans max-w-[1440px] mx-auto px-6 md:px-16 py-12 space-y-12">
        <div className="text-center">
          <Skeleton className="h-8 w-1/3 mx-auto mb-3" />
          <Skeleton className="h-4 w-1/4 mx-auto" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="flex flex-col gap-4">
              <Skeleton className="aspect-[3/4]" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-1/3" />
            </div>
          ))}
        </div>
      </div>
    }>
      <PLPContent />
    </Suspense>
  );
}
