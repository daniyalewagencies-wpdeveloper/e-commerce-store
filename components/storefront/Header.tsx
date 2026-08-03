"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, ShoppingBag, User as UserIcon, Menu, X, Heart, ChevronDown } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCart } from "@/hooks/useCart";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/lib/supabase";
import { HeaderMenuItem, Product, SiteSettings } from "@/types";

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { itemCount, setCartDrawerOpen } = useCart();
  const { user, profile } = useAuth();
  
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Product[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [menuItems, setMenuItems] = useState<HeaderMenuItem[]>([]);
  const [openMobileMenuId, setOpenMobileMenuId] = useState<string | null>(null);

  // Shrink header on scroll
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 20) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const loadMenu = async () => {
      const { data, error } = await supabase
        .from("header_menu_items")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });
      if (!error && data) setMenuItems(data as HeaderMenuItem[]);
    };
    loadMenu();
  }, []);

  useEffect(() => {
    const term = searchQuery.trim();
    if (term.length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    const timer = window.setTimeout(async () => {
      setIsSearching(true);
      const { data, error } = await supabase
        .from("products")
        .select("*, images:product_images(*)")
        .eq("status", "active")
        .ilike("title", `%${term}%`)
        .limit(5);
      if (!error) setSearchResults((data || []) as Product[]);
      setIsSearching(false);
    }, 250);

    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  // Fetch Site Settings
  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const { data, error } = await supabase
          .from("site_settings")
          .select("*")
          .eq("id", 1)
          .single();
        if (data) {
          setSettings(data as SiteSettings);
        }
      } catch (err) {
        console.error("Failed to load header settings:", err);
      }
    };
    fetchSettings();
  }, []);

  const fallbackNavLinks = [
    { label: "Shop", href: "/products" },
    { label: "New Arrivals", href: "/products?category=new-arrival" },
    { label: "Under 2000", href: "/products?maxPrice=2000" },
    { label: "About", href: "/about" },
    { label: "Contact", href: "/contact" },
  ];
  const navLinks = menuItems.length > 0
    ? menuItems.filter((item) => !item.parent_id).map((item) => ({
        ...item,
        children: menuItems.filter((child) => child.parent_id === item.id),
      }))
    : fallbackNavLinks.map((item, index) => ({ ...item, id: `default-${index}`, children: [] as HeaderMenuItem[] }));

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const term = searchQuery.trim();
    if (!term) return;
    setSearchResults([]);
    router.push(`/search?q=${encodeURIComponent(term)}`);
  };

  return (
    <>
      <header className={`sticky top-0 z-40 w-full bg-[#101010] text-white transition-shadow duration-300 ${isScrolled ? "shadow-lg" : ""}`}>
        <div className="border-b border-white/15 px-6 py-1.5 text-center text-[11px] font-bold">
          {settings?.announcement_bar_active ? settings.announcement_bar_text : "Enjoy Free Shipping on Orders Above Rs. 3000"}
        </div>
        <div className="relative mx-auto flex h-[70px] max-w-[1440px] items-center justify-between gap-4 px-6 md:px-10">
          
          {/* Mobile Menu Icon */}
          <button
            onClick={() => setIsMobileMenuOpen(true)}
            className="-ml-2 p-2 text-white transition-colors hover:text-white/70 md:hidden"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <form onSubmit={submitSearch} className="relative hidden w-[320px] lg:block">
            <input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Search" className="h-11 w-full rounded-full bg-white px-5 pr-11 text-sm text-[#1A1A1A] outline-none placeholder:text-[#9CA3AF] focus:ring-2 focus:ring-white/60" aria-label="Search products" />
            <button type="submit" className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-black" aria-label="Submit product search"><Search className="h-5 w-5 stroke-[3]" /></button>
            {searchQuery.trim().length >= 2 && (
              <div className="absolute left-0 top-[calc(100%+8px)] w-full overflow-hidden rounded-lg border border-black/10 bg-white py-2 text-[#1A1A1A] shadow-xl">
                {isSearching ? <p className="px-4 py-3 text-xs text-[#6B6B6B]">Searching products...</p> : searchResults.length > 0 ? searchResults.map((product) => (
                  <Link key={product.id} href={`/products/${product.slug}`} onClick={() => setSearchResults([])} className="flex items-center gap-3 px-4 py-2 hover:bg-[#F5F5F0]">
                    <span className="h-9 w-9 overflow-hidden rounded bg-[#F5F5F0]">{product.images?.[0] && <img src={product.images[0].image_url} alt="" className="h-full w-full object-cover" />}</span>
                    <span className="min-w-0 flex-1 truncate text-xs font-medium">{product.title}</span>
                  </Link>
                )) : <p className="px-4 py-3 text-xs text-[#6B6B6B]">No matching products found.</p>}
                <button type="submit" className="w-full border-t border-black/5 px-4 pt-2 text-left text-[10px] font-bold uppercase tracking-wider text-accent">View all results</button>
              </div>
            )}
          </form>

          {/* Logo */}
          <div className="flex flex-1 justify-center lg:absolute lg:left-1/2 lg:-translate-x-1/2">
            <Link href="/" className="flex-shrink-0">
              <img
                src="/images/solvera-logo.png"
                alt="Solvéra"
                className="h-16 w-36 object-cover object-[center_52%] mix-blend-screen"
              />
            </Link>
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden">
          {navLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.label}
                  href={link.href}
                  className={`relative py-2 text-[#1A1A1A] hover:text-accent transition-smooth ${
                    isActive ? "font-semibold text-accent" : "text-[#1A1A1A]/80"
                  }`}
                >
                  {link.label}
                  {isActive && (
                    <motion.div
                      layoutId="activeNavLine"
                      className="absolute bottom-0 left-0 w-full h-[1px] bg-accent"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Utility Icons */}
          <div className="flex flex-1 items-center justify-end gap-2 text-white md:gap-4">
            {/* Search Icon */}
            <Link
              href="/search"
              className="p-2 transition-colors hover:text-white/70 lg:hidden"
              aria-label="Search catalog"
            >
              <Search className="w-4.5 h-4.5" />
            </Link>

            {/* Profile Icon / Admin */}
            {profile?.role === "admin" && (
              <Link
                href="/admin"
                className="hidden sm:inline-block text-[10px] font-sans font-semibold tracking-widest uppercase text-accent border border-accent/20 px-2.5 py-1 hover:bg-accent hover:text-white transition-smooth"
              >
                Admin
              </Link>
            )}

            <Link
              href={user ? "/account" : "/account/auth"}
                className="flex items-center gap-2 p-2 transition-colors hover:text-white/70"
              aria-label="User account dashboard"
            >
              <UserIcon className="h-5 w-5" />
              <span className="hidden text-[11px] font-bold uppercase tracking-[0.18em] sm:inline">Account</span>
            </Link>

            {/* Wishlist Link */}
            {user && (
              <Link
                href="/account/wishlist"
                className="hidden sm:block p-2 hover:text-accent transition-colors"
                aria-label="View wishlist"
              >
                <Heart className="w-4.5 h-4.5" />
              </Link>
            )}

            {/* Shopping Cart Icon */}
            <button
              onClick={() => setCartDrawerOpen(true)}
              className="relative flex items-center gap-2 p-2 transition-colors hover:text-white/70"
              aria-label="Open shopping cart"
            >
              <ShoppingBag className="h-5 w-5" />
              <span className="hidden text-[11px] font-bold uppercase tracking-[0.18em] sm:inline">Cart</span>
              
              {/* Spring bouncing cart badge */}
              <AnimatePresence>
                {itemCount > 0 && (
                  <motion.div
                    key={itemCount}
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.5, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 450, damping: 12 }}
                    className="absolute -top-0.5 -right-0.5 bg-accent text-white text-[8px] font-bold rounded-full w-4 h-4 flex items-center justify-center font-sans"
                  >
                    {itemCount}
                  </motion.div>
                )}
              </AnimatePresence>
            </button>
          </div>
        </div>
        <nav className="hidden h-[54px] items-center justify-center gap-10 border-t border-white/15 px-6 md:flex">
          {navLinks.map((link) => (
            <div key={link.id} className="group relative h-full flex items-center">
              <Link href={link.href} className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-white transition-colors hover:text-white/65">
                {link.label} {link.children.length > 0 && <ChevronDown className="h-3.5 w-3.5" />}
              </Link>
              {link.children.length > 0 && (
                <div className="invisible absolute left-1/2 top-full min-w-52 -translate-x-1/2 border border-black/10 bg-white py-2 opacity-0 shadow-xl transition-all duration-150 group-hover:visible group-hover:opacity-100">
                  {link.children.map((child) => (
                    <Link key={child.id} href={child.href} className="block px-5 py-3 text-[10px] font-semibold uppercase tracking-widest text-[#1A1A1A] transition-colors hover:bg-[#F5F5F0] hover:text-accent">
                      {child.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
        </nav>
      </header>

      {/* Mobile Drawer Menu */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex md:hidden font-sans">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileMenuOpen(false)}
              className="fixed inset-0 bg-black/20 backdrop-blur-sm"
            />

            {/* Drawer */}
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "tween", duration: 0.35, ease: [0.25, 0.1, 0.25, 1] }}
              className="relative w-4/5 max-w-sm bg-white shadow-premium flex flex-col p-6 focus:outline-none"
            >
              {/* Close Button */}
              <div className="flex justify-end mb-8">
                <button
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="p-1 text-[#6B6B6B] hover:text-[#1A1A1A] transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Navigation Links */}
              <nav className="flex flex-col gap-6 font-sans text-xs uppercase tracking-widest font-medium">
                {navLinks.map((link, index) => (
                  <motion.div
                    key={link.label}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 + 0.1, ease: "easeOut" }}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3">
                        <Link
                          href={link.href}
                          onClick={() => setIsMobileMenuOpen(false)}
                          className={`block py-1 hover:text-accent transition-colors ${pathname === link.href ? "text-accent font-semibold" : "text-[#1A1A1A]"}`}
                        >
                          {link.label}
                        </Link>
                        {link.children.length > 0 && <button type="button" onClick={() => setOpenMobileMenuId(openMobileMenuId === link.id ? null : link.id)} aria-label={`Toggle ${link.label} submenu`}><ChevronDown className={`h-4 w-4 transition-transform ${openMobileMenuId === link.id ? "rotate-180" : ""}`} /></button>}
                      </div>
                      {openMobileMenuId === link.id && link.children.length > 0 && (
                        <div className="mt-3 ml-3 flex flex-col gap-3 border-l border-black/10 pl-4 text-[10px]">
                          {link.children.map((child) => <Link key={child.id} href={child.href} onClick={() => setIsMobileMenuOpen(false)} className="text-[#6B6B6B] hover:text-accent">{child.label}</Link>)}
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}
              </nav>

              {/* Mobile Info Footer */}
              <div className="mt-auto border-t border-black/5 pt-6 text-[10px] tracking-wider uppercase text-[#6B6B6B] space-y-2">
                {settings?.contact_email && <p>Email: {settings.contact_email}</p>}
                {settings?.contact_phone && <p>Tel: {settings.contact_phone}</p>}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

export default Header;
