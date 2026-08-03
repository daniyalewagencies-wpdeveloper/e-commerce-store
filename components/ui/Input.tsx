"use client";

import React, { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = "text", label, id, ...props }, ref) => {
    const uniqueId = id || React.useId();
    const [showPassword, setShowPassword] = useState(false);
    const isPassword = type === "password";

    return (
      <div className="relative w-full mb-6 font-sans">
        <input
          type={isPassword && showPassword ? "text" : type}
          id={uniqueId}
          ref={ref}
          placeholder=" "
          className={cn(
            "peer w-full h-12 px-3 pt-4 pb-1 text-sm bg-white border border-[#E5E5E0] text-[#1A1A1A] rounded-none focus:outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB] placeholder-transparent transition-colors duration-200",
            className
          )}
          {...props}
        />
        {isPassword && (
          <button type="button" onClick={() => setShowPassword((visible) => !visible)} className="absolute right-3 top-1/2 z-20 -translate-y-1/2 p-1 text-[#6B6B6B] hover:text-[#1A1A1A]" aria-label={showPassword ? "Hide password" : "Show password"}>
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
        <label
          htmlFor={uniqueId}
          className="absolute left-3 top-3.5 z-10 text-xs text-[#6B6B6B] pointer-events-none origin-[0] transform -translate-y-3.5 scale-90 transition-all duration-200 peer-placeholder-shown:scale-100 peer-placeholder-shown:translate-y-0 peer-placeholder-shown:text-sm peer-focus:scale-90 peer-focus:-translate-y-3.5 peer-focus:text-[#2563EB]"
        >
          {label}
        </label>
      </div>
    );
  }
);

Input.displayName = "Input";
export default Input;
