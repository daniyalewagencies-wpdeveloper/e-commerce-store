"use client";

import React from "react";
import { motion, HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";

interface ButtonProps extends Omit<HTMLMotionProps<"button">, "ref"> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger" | "success";
  size?: "sm" | "md" | "lg";
  shimmer?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", shimmer = false, children, ...props }, ref) => {
    
    const baseStyles = "relative overflow-hidden inline-flex items-center justify-center font-sans text-sm font-medium tracking-wide uppercase transition-colors duration-200 cursor-pointer rounded-none focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none select-none";

    const variants = {
      primary: "bg-[#1A1A1A] text-white hover:bg-[#333333]",
      secondary: "bg-[#F5F5F0] text-[#1A1A1A] hover:bg-[#EAEAE0]",
      outline: "border border-[#1A1A1A] text-[#1A1A1A] hover:bg-[#1A1A1A] hover:text-white bg-transparent",
      ghost: "text-[#1A1A1A] hover:bg-[#F5F5F0] bg-transparent",
      danger: "bg-[#DC2626] text-white hover:bg-[#B91C1C]",
      success: "bg-[#16A34A] text-white hover:bg-[#15803D]",
    };

    const sizes = {
      sm: "h-9 px-4 text-xs tracking-wider",
      md: "h-11 px-6 text-xs tracking-wider",
      lg: "h-13 px-8 text-sm tracking-widest",
    };

    return (
      <motion.button
        ref={ref}
        whileTap={{ scale: 0.97 }}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        {...props}
      >
        {/* Shimmer Effect */}
        {shimmer && variant === "primary" && (
          <span className="absolute inset-0 block w-full h-full pointer-events-none">
            <span 
              className="absolute inset-0 block w-[200%] h-full bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full animate-[shimmer-sweep_3s_infinite_linear]"
              style={{
                backgroundSize: '50% 100%',
              }}
            />
          </span>
        )}
        <span className="relative z-10 flex items-center justify-center gap-2">
          {children as React.ReactNode}
        </span>
      </motion.button>
    );
  }
);

Button.displayName = "Button";
export default Button;
