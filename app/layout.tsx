import React from "react";
import type { Metadata } from "next";
import "./globals.css";
import { ToastProvider } from "@/components/ui/Toast";
import { AuthProvider } from "@/hooks/useAuth";
import { CartProvider } from "@/hooks/useCart";
import PageTransition from "@/components/storefront/PageTransition";

export const metadata: Metadata = {
  title: "LuxStore | Premium Living Redefined",
  description: "Curated premium lifestyle objects, crafted with precision and minimalism.",
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
      </head>
      <body>
        <ToastProvider>
          <AuthProvider>
            <CartProvider>
              <PageTransition>
                {children}
              </PageTransition>
            </CartProvider>
          </AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
