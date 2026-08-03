"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Gift, X } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { SpinPrize } from "@/types";
import { useAuth } from "@/hooks/useAuth";
import Button from "@/components/ui/Button";

const WHEEL_SIZE = 5;
const SPIN_DURATION = 3800;

export default function SpinWheel() {
  const { user, loading } = useAuth();
  const [prizes, setPrizes] = useState<SpinPrize[]>([]);
  const [open, setOpen] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [reward, setReward] = useState<SpinPrize | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (loading) return;
    let cancelled = false;

    const load = async () => {
      const { data, error: prizesError } = await supabase
        .from("spin_prizes")
        .select("*")
        .eq("is_active", true)
        .order("sort_order");

      if (cancelled || prizesError || !data || data.length !== WHEEL_SIZE) return;

      if (user) {
        const { data: attempt, error: attemptError } = await supabase
          .from("spin_attempts")
          .select("id")
          .eq("user_id", user.id)
          .maybeSingle();
        if (cancelled || attemptError || attempt) return;
      }

      setPrizes(data as SpinPrize[]);
      // Show on every fresh storefront page load. Closing only affects this mount.
      window.setTimeout(() => !cancelled && setOpen(true), 650);
    };

    void load();
    return () => { cancelled = true; };
  }, [loading, user]);

  const dismiss = () => setOpen(false);

  const spin = async () => {
    if (!user || spinning) return;

    setError(null);
    setSpinning(true);
    const { data, error: spinError } = await supabase.rpc("spin_wheel_once");
    const selected = (data?.[0] ?? null) as SpinPrize | null;

    if (spinError || !selected) {
      setSpinning(false);
      setError(spinError?.message || "Your spin could not be completed. Please try again.");
      return;
    }

    const index = prizes.findIndex((prize) => prize.id === selected.id);
    const prizeIndex = index >= 0 ? index : 0;
    // Align the centre of the selected segment with the pointer at 12 o'clock.
    setRotation((current) => current + 1800 - (prizeIndex * 72 + 36));

    window.setTimeout(() => {
      localStorage.setItem("lux_wheel_reward", JSON.stringify(selected));
      setReward(selected);
      setSpinning(false);
    }, SPIN_DURATION);
  };

  if (!open || prizes.length !== WHEEL_SIZE) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Spin wheel reward">
      <div className="absolute inset-0 bg-[#170f0d]/75 backdrop-blur-sm" onClick={dismiss} />
      <div className="relative max-h-[calc(100vh-2rem)] w-full max-w-lg overflow-y-auto bg-[#fffaf4] p-5 text-center shadow-2xl md:p-7">
        <button type="button" aria-label="Close spin wheel" onClick={dismiss} className="absolute right-4 top-4 text-[#6f2d3c]"><X className="h-5 w-5" /></button>
        {reward ? (
          <div className="py-10">
            <Gift className="mx-auto mb-4 h-10 w-10 text-[#b28b45]" />
            <p className="text-[10px] font-bold tracking-[.25em] text-[#6f2d3c]">YOUR EXCLUSIVE REWARD</p>
            <h2 className="mt-3 font-serif text-4xl">{reward.discount_type === "percentage" ? `${reward.discount_value}% OFF` : `Rs. ${reward.discount_value} OFF`}</h2>
            <p className="mt-3 text-sm text-[#6B6B6B]">on {reward.label}</p>
            <p className="mt-5 text-xs text-[#6B6B6B]">Your reward has been saved to this browser for checkout.</p>
            <Button className="mt-7" onClick={dismiss}>Continue shopping</Button>
          </div>
        ) : (
          <>
            <p className="text-[10px] font-bold tracking-[.25em] text-[#6f2d3c]">A GIFT FROM SOLVÉRA</p>
            <h2 className="mt-2 font-serif text-3xl">Spin &amp; reveal your reward</h2>
            <p className="mx-auto mt-2 max-w-xs text-xs text-[#6B6B6B]">{user ? "Your one chance is waiting. Every segment has a special offer." : "Sign in to unlock your one chance."}</p>
            <div className="relative mx-auto mt-5 h-[19rem] w-[19rem]">
              <div className="absolute left-1/2 top-0 z-30 h-0 w-0 -translate-x-1/2 border-x-[16px] border-t-[31px] border-x-transparent border-t-[#7d3142] drop-shadow-md" />
              <div className="absolute inset-2 rounded-full bg-[#211d1c] shadow-[0_12px_24px_rgba(53,31,19,.34)]" />
              {Array.from({ length: 15 }).map((_, index) => <span key={index} style={{ transform: `rotate(${index * 24}deg) translateY(-137px)` }} className="absolute left-1/2 top-1/2 z-20 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#f7ddb0] bg-[#fff5cc] shadow-sm" />)}
              <div style={{ transform: `rotate(${rotation}deg)`, background: "conic-gradient(#783245 0deg 72deg,#dcb962 72deg 144deg,#232020 144deg 216deg,#bd8070 216deg 288deg,#976039 288deg 360deg)" }} className="absolute inset-5 overflow-hidden rounded-full border-[5px] border-[#eed18f] shadow-inner transition-transform duration-[3800ms] cubic-bezier(.12,.7,.14,1)">
                <div className="absolute inset-0 rounded-full opacity-60" style={{ background: "repeating-conic-gradient(transparent 0deg 71deg, rgba(255,248,222,.9) 72deg 73deg)" }} />
                {prizes.map((prize, index) => (
                  <span key={prize.id} title={`${prize.target_type}: ${prize.label} — ${prize.discount_value}${prize.discount_type === "percentage" ? "% off" : " Rs off"}`} style={{ transform: `translate(-50%, -50%) rotate(${index * 72 + 36}deg) translateY(-88px) rotate(${-index * 72 - 36}deg)` }} className="absolute left-1/2 top-1/2 z-10 w-[82px] text-center leading-tight text-white">
                    <span className="block text-[11px] font-black tracking-tight">{prize.discount_value}{prize.discount_type === "percentage" ? "% OFF" : " Rs OFF"}</span>
                    <span className="mt-1 block line-clamp-2 text-[8px] font-semibold normal-case">{prize.label}</span>
                  </span>
                ))}
                <div className="absolute inset-[37%] z-20 rounded-full border-[5px] border-[#f6dfaa] bg-[radial-gradient(circle_at_35%_30%,#fff5c7,#b9862e)] shadow-[0_2px_8px_rgba(0,0,0,.35)]" />
              </div>
              <div className="absolute bottom-0 left-1/2 z-10 h-7 w-44 -translate-x-1/2 rounded-b-[50%] border-b-4 border-[#8e6129] bg-[linear-gradient(#d7ad53,#775029)] shadow-lg" />
            </div>
            <div className="mx-auto mb-5 mt-3 grid max-w-sm grid-cols-1 gap-1 rounded-sm border border-[#7d3142]/10 bg-white/60 p-3 text-left">
              <p className="text-center text-[9px] font-bold uppercase tracking-[.16em] text-[#6f2d3c]">Wheel rewards</p>
              {prizes.map((prize) => (
                <div key={prize.id} className="flex items-center justify-between border-b border-[#6f2d3c]/10 px-1 py-1 text-[10px] text-[#4d4140]">
                  <span className="pr-3 leading-tight">{prize.target_type === "collection" ? "Collection" : "Product"}: <strong>{prize.label}</strong></span>
                  <span className="shrink-0 font-bold text-[#6f2d3c]">{prize.discount_value}{prize.discount_type === "percentage" ? "% OFF" : " Rs OFF"}</span>
                </div>
              ))}
            </div>
            {user ? <Button onClick={spin} disabled={spinning} className="w-full bg-[#6f2d3c] hover:bg-[#54212e]">{spinning ? "Spinning..." : "Spin the wheel"}</Button> : <Link href="/account/auth" className="inline-flex w-full items-center justify-center bg-[#6f2d3c] px-4 py-3 text-sm font-medium text-white hover:bg-[#54212e]">Sign in to spin</Link>}
            <button type="button" onClick={dismiss} className="mt-3 text-xs font-medium text-[#775d60] underline underline-offset-4 hover:text-[#6f2d3c]">Maybe next time</button>
            {error && <p className="mt-3 text-xs text-red-600">{error}</p>}
          </>
        )}
      </div>
    </div>
  );
}
