import * as React from "react";
import { cn } from "@/lib/utils";

interface BorderBeamCardProps {
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
}

/**
 * Magic UI-inspired animated gradient border container for spotlighting top deals.
 */
export function BorderBeamCard({
  children,
  className,
  innerClassName,
}: BorderBeamCardProps) {
  return (
    <div className={cn("magic-border-beam rounded-xl p-[1.5px]", className)}>
      <div
        className={cn(
          "h-full w-full rounded-[10.5px] bg-card text-card-foreground",
          innerClassName
        )}
      >
        {children}
      </div>
    </div>
  );
}
