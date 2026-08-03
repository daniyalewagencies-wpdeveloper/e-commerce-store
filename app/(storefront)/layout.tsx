import React from "react";
import Header from "@/components/storefront/Header";
import Footer from "@/components/storefront/Footer";
import CartDrawer from "@/components/storefront/CartDrawer";
import SpinWheel from "@/components/storefront/SpinWheel";

export default function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col min-h-screen bg-[#FAFAFA]">
      <Header />
      <main className="flex-grow">
        {children}
      </main>
      <CartDrawer />
      <SpinWheel />
      <Footer />
    </div>
  );
}
