"use client";

import React from "react";

export function PageTransition({ children }: { children: React.ReactNode }) {
  // Keep the application mounted during navigation. The former AnimatePresence
  // wrapper unmounted the entire layout and showed a white screen while a new
  // route was compiling/loading in development mode.
  return (
    <div className="w-full flex min-h-screen flex-col">
      {children}
    </div>
  );
}

export default PageTransition;
