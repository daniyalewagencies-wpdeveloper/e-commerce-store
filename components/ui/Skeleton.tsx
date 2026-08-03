import React from "react";
import { cn } from "@/lib/utils";

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {}

export function Skeleton({ className, ...props }: SkeletonProps) {
  return (
    <div
      className={cn(
        "shimmer rounded-none bg-[#F5F5F0]",
        className
      )}
      {...props}
    />
  );
}

export default Skeleton;
