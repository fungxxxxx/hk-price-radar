"use client";

import { useEffect, useState } from "react";
import { useMotionValue, useSpring } from "motion/react";
import { cn } from "@/lib/utils";

interface NumberTickerProps {
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  className?: string;
}

/**
 * Magic UI-style spring animated number ticker powered by Motion.
 */
export function NumberTicker({
  value,
  prefix = "",
  suffix = "",
  decimals = 0,
  className,
}: NumberTickerProps) {
  const motionValue = useMotionValue(0);
  const springValue = useSpring(motionValue, {
    damping: 32,
    stiffness: 180,
  });
  const [display, setDisplay] = useState(
    `${prefix}${(0).toFixed(decimals)}${suffix}`
  );

  useEffect(() => {
    motionValue.set(value);
  }, [motionValue, value]);

  useEffect(() => {
    return springValue.on("change", (latest) => {
      const formatted =
        decimals > 0 ? latest.toFixed(decimals) : Math.round(latest).toString();
      setDisplay(`${prefix}${formatted}${suffix}`);
    });
  }, [springValue, prefix, suffix, decimals]);

  return (
    <span className={cn("font-mono tabular-nums", className)}>{display}</span>
  );
}
