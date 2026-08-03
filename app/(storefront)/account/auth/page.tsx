"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Mail, Lock, User as UserIcon, LogIn, ArrowRight } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import useToast from "@/components/ui/Toast";

export default function AuthPage() {
  const router = useRouter();
  const toast = useToast();
  const { user, loading } = useAuth();

  const [activeTab, setActiveTab] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [canResendConfirmation, setCanResendConfirmation] = useState(false);

  // Redirect if already logged in
  useEffect(() => {
    if (!loading && user) {
      router.replace("/account");
    }
  }, [user, loading, router]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;

    const normalizedEmail = email.trim().toLowerCase();
    setIsSubmitting(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: normalizedEmail, password });
      if (error) {
        setCanResendConfirmation(error.message.toLowerCase().includes("email not confirmed"));
        toast.error(error.message || "Invalid credentials");
      } else {
        toast.success("Welcome back!");
        router.push("/account");
      }
    } catch (err: any) {
      toast.error(err?.message || "Sign in failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  const resendConfirmation = async () => {
    if (!email) return toast.error("Enter your email address first.");
    setIsSubmitting(true);
    const { error } = await supabase.auth.resend({ type: "signup", email: email.trim().toLowerCase(), options: { emailRedirectTo: `${window.location.origin}/account` } });
    setIsSubmitting(false);
    if (error) toast.error(error.message); else toast.success("Confirmation email sent. Please check inbox and spam folder.");
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || !fullName) return;

    const normalizedEmail = email.trim().toLowerCase();
    setIsSubmitting(true);

    try {
      // Use the browser Supabase client. It avoids a server-side network hop
      // that can fail in local development even when Supabase itself is
      // reachable from the storefront.
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          data: { full_name: fullName.trim() },
          emailRedirectTo: `${window.location.origin}/account`,
        },
      });

      if (signUpError) throw signUpError;

      // Supabase intentionally returns a user without a session when email
      // confirmation is enabled. The user must confirm before signing in.
      if (!data.session) {
        toast.success("Account created. Please check your email to confirm your account.");
        return;
      }

      toast.success("Account created successfully. Welcome!");
      router.push("/account");
    } catch (err: any) {
      toast.error(err?.message || "Signup failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/account`,
        },
      });
      if (error) throw error;
      if (!data.url) throw new Error("Google sign-in could not start. Enable the Google provider and add this site's redirect URL in Supabase Authentication settings.");
    } catch (err: any) {
      const message = String(err?.message || "OAuth initiation failed");
      const isSetupIssue = /provider|oauth|redirect|google/i.test(message);
      toast.error(isSetupIssue ? "Google sign-in needs to be enabled in Supabase Authentication → Providers, with this site's redirect URL allowed." : message);
    }
  };

  if (loading) {
    return (
      <div className="max-w-md mx-auto px-6 py-24 flex flex-col items-center justify-center space-y-6">
        <div className="shimmer w-16 h-16 rounded-full" />
        <div className="shimmer h-10 w-full" />
        <div className="shimmer h-12 w-full" />
      </div>
    );
  }

  return (
    <div className="font-sans max-w-md mx-auto px-6 py-16 md:py-24">
      {/* Brand logo header */}
      <div className="text-center mb-8">
        <h2 className="text-3xl font-serif text-[#1A1A1A] mb-2">My Account</h2>
        <p className="text-xs text-[#6B6B6B] uppercase tracking-widest font-light">
          Sign in to track orders, manage addresses, and update profile settings.
        </p>
      </div>

      {/* Tabs Selector */}
      <div className="flex border-b border-black/5 mb-8">
        <button
          onClick={() => setActiveTab("signin")}
          className={`flex-1 py-3 text-xs uppercase tracking-widest font-bold border-b-2 transition-colors ${
            activeTab === "signin" ? "border-accent text-accent" : "border-transparent text-[#6B6B6B] hover:text-[#1A1A1A]"
          }`}
        >
          Sign In
        </button>
        <button
          onClick={() => setActiveTab("signup")}
          className={`flex-1 py-3 text-xs uppercase tracking-widest font-bold border-b-2 transition-colors ${
            activeTab === "signup" ? "border-accent text-accent" : "border-transparent text-[#6B6B6B] hover:text-[#1A1A1A]"
          }`}
        >
          Create Account
        </button>
      </div>

      {/* Forms Area */}
      <div>
        <AnimatePresence mode="wait">
          {activeTab === "signin" ? (
            <motion.form
              key="signin"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              onSubmit={handleSignIn}
              className="space-y-4"
            >
              <Input label="EMAIL ADDRESS" required type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              <Input label="PASSWORD" required type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
              {canResendConfirmation && <button type="button" onClick={resendConfirmation} disabled={isSubmitting} className="-mt-2 text-xs font-semibold text-accent underline">Resend confirmation email</button>}
              
              <Button type="submit" variant="primary" disabled={isSubmitting} className="w-full uppercase h-12">
                {isSubmitting ? "Signing In..." : (
                  <span className="flex items-center justify-center gap-1.5">
                    Sign In <LogIn className="w-4 h-4" />
                  </span>
                )}
              </Button>
            </motion.form>
          ) : (
            <motion.form
              key="signup"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              onSubmit={handleSignUp}
              className="space-y-4"
            >
              <Input label="FULL NAME" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
              <Input label="EMAIL ADDRESS" required type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              <Input label="PASSWORD" required type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
              
              <Button type="submit" variant="primary" disabled={isSubmitting} className="w-full uppercase h-12">
                {isSubmitting ? "Creating Account..." : (
                  <span className="flex items-center justify-center gap-1.5">
                    Register <ArrowRight className="w-4 h-4" />
                  </span>
                )}
              </Button>
            </motion.form>
          )}
        </AnimatePresence>

        {/* Separator */}
        <div className="relative my-8 flex items-center justify-center">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-black/5" />
          </div>
          <span className="relative bg-[#FAFAFA] px-4 text-[10px] uppercase font-bold tracking-widest text-[#6B6B6B]">Or Connect With</span>
        </div>

        {/* Social Authentication */}
        <Button
          variant="outline"
          onClick={handleGoogleLogin}
          className="w-full flex items-center justify-center gap-2 uppercase text-xs h-11"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05" />
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335" />
          </svg>
          Google Account
        </Button>
      </div>
    </div>
  );
}
