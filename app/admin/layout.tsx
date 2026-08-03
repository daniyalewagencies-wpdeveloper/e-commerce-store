"use client";

import React, { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { 
  LayoutDashboard, 
  ShoppingBag, 
  Layers, 
  ShoppingCart, 
  Users, 
  Tag, 
  Settings, 
  Globe, 
  Image as ImageIcon, 
  BarChart3, 
  MenuSquare,
  CircleDot,
  LogOut, 
  Menu, 
  X,
  UserCheck
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import Skeleton from "@/components/ui/Skeleton";
import useToast from "@/components/ui/Toast";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const toast = useToast();
  const { user, profile, isAdmin, loading, signOut } = useAuth();
  
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // Enforce admin permission check
  useEffect(() => {
    if (!loading) {
      if (!user) {
        toast.error("Please login to access admin console");
        router.replace("/account/auth");
      } else if (!isAdmin) {
        toast.error("Access denied: Admin credentials required");
        router.replace("/");
      }
    }
  }, [user, isAdmin, loading, router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex flex-col items-center justify-center p-6 space-y-4">
        <Skeleton className="w-16 h-16 rounded-full shimmer" />
        <Skeleton className="h-6 w-48 shimmer" />
        <p className="text-xs uppercase tracking-widest text-[#6B6B6B] animate-pulse">
          Authorizing credentials...
        </p>
      </div>
    );
  }

  if (!user) {
    return <div className="min-h-screen bg-[#F8F9FA] p-6 text-center text-sm text-[#6B6B6B]">Redirecting to sign in…</div>;
  }

  if (!isAdmin) {
    return <div className="min-h-screen bg-[#F8F9FA] p-6 text-center text-sm text-[#6B6B6B]">Checking administrator access…</div>;
  }

  const menuItems = [
    { label: "Dashboard", href: "/admin", icon: <LayoutDashboard className="w-4 h-4" /> },
    { label: "Products", href: "/admin/products", icon: <ShoppingBag className="w-4 h-4" /> },
    { label: "Categories", href: "/admin/categories", icon: <Layers className="w-4 h-4" /> },
    { label: "Header Menu", href: "/admin/navigation", icon: <MenuSquare className="w-4 h-4" /> },
    { label: "Spin Wheel", href: "/admin/spin-wheel", icon: <CircleDot className="w-4 h-4" /> },
    { label: "Orders", href: "/admin/orders", icon: <ShoppingCart className="w-4 h-4" /> },
    { label: "Customers", href: "/admin/customers", icon: <Users className="w-4 h-4" /> },
    { label: "Coupons", href: "/admin/coupons", icon: <Tag className="w-4 h-4" /> },
    { label: "Media Library", href: "/admin/media", icon: <ImageIcon className="w-4 h-4" /> },
    { label: "Site Settings", href: "/admin/settings", icon: <Settings className="w-4 h-4" /> },
    { label: "SEO Management", href: "/admin/seo", icon: <Globe className="w-4 h-4" /> },
  ];

  const handleLogout = async () => {
    await signOut();
    toast.success("Logged out successfully");
    router.replace("/");
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex font-sans">
      
      {/* Sidebar Nav */}
      <aside
        className={`bg-white border-r border-black/5 flex flex-col transition-all duration-300 z-30 ${
          isSidebarOpen ? "w-64" : "w-0 md:w-20 -translate-x-full md:translate-x-0"
        } fixed md:sticky top-0 h-screen`}
      >
        {/* Brand header */}
        <div className="h-16 border-b border-black/5 px-6 flex items-center justify-between overflow-hidden">
          <Link href="/admin" className="flex items-center gap-2 font-serif font-bold text-lg text-[#1A1A1A]">
            <UserCheck className="w-5 h-5 text-accent" />
            <span className={isSidebarOpen ? "block" : "hidden"}>LuxAdmin</span>
          </Link>
          <button onClick={() => setIsSidebarOpen(false)} className="md:hidden p-1 text-[#6B6B6B]">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Menu items */}
        <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
          {menuItems.map((item) => {
            const isElActive = pathname === item.href;
            return (
              <Link
                key={item.label}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 text-xs font-semibold uppercase tracking-wider rounded-none transition-colors ${
                  isElActive
                    ? "bg-accent text-white"
                    : "text-[#6B6B6B] hover:bg-[#F5F5F0] hover:text-[#1A1A1A]"
                }`}
              >
                {item.icon}
                <span className={isSidebarOpen ? "block" : "hidden"}>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Footer info logout */}
        <div className="p-4 border-t border-black/5">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 text-xs font-semibold uppercase tracking-wider text-red-600 hover:bg-red-50 transition-colors text-left"
          >
            <LogOut className="w-4 h-4" />
            <span className={isSidebarOpen ? "block" : "hidden"}>Log Out</span>
          </button>
        </div>
      </aside>

      {/* Main Container */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Top Navbar */}
        <header className="h-16 bg-white border-b border-black/5 px-6 flex items-center justify-between sticky top-0 z-20">
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-2 -ml-2 text-[#6B6B6B] hover:text-[#1A1A1A] transition-colors"
            aria-label="Toggle navigation drawer"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-4 text-xs font-sans text-[#6B6B6B]">
            <Link href="/" className="hover:underline">View Storefront</Link>
            <div className="w-[1px] h-4 bg-black/10" />
            <span>Role: <strong>{profile?.role}</strong></span>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 p-6 md:p-8 overflow-y-auto">
          {children}
        </main>
      </div>

    </div>
  );
}
