import * as React from "react";
import { cn } from "@/lib/utils";

export function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-[14px] bg-ivory-200 animate-pulse motion-reduce:animate-none",
        className
      )}
      {...props}
    />
  );
}
