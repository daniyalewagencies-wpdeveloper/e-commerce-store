"use client";

import { useEffect } from "react";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("Page runtime error:", error);
  }, [error]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#FAFAFA] px-6 text-center">
      <div className="max-w-md">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#6B6B6B]">Something went wrong</p>
        <h1 className="mt-3 font-serif text-3xl text-[#1A1A1A]">This page could not load.</h1>
        <p className="mt-3 text-sm text-[#6B6B6B]">Please try again. Your cart and account data are safe.</p>
        <button onClick={reset} className="mt-6 border border-[#1A1A1A] px-5 py-3 text-xs font-bold uppercase tracking-wider text-[#1A1A1A] hover:bg-[#1A1A1A] hover:text-white">Try again</button>
      </div>
    </main>
  );
}
