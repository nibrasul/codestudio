"use client";

import { forwardRef } from "react";

interface ScrollIndicatorProps {
  label: string;
}

export const ScrollIndicator = forwardRef<HTMLDivElement, ScrollIndicatorProps>(
  function ScrollIndicator({ label }, ref) {
    return (
      <div
        ref={ref}
        className="pointer-events-none fixed bottom-[max(1.5rem,env(safe-area-inset-bottom))] left-1/2 z-30 flex -translate-x-1/2 flex-col items-center gap-3 transition-opacity duration-300"
        style={{ opacity: 1 }}
      >
        <span className="text-[10px] font-medium uppercase tracking-[0.28em] text-[var(--warm-ivory)]/75">
          {label}
        </span>
        <span
          aria-hidden="true"
          className="relative h-8 w-px overflow-hidden bg-white/15"
        >
          <span className="scroll-line-pulse absolute inset-x-0 top-0 h-4 bg-gradient-to-b from-transparent via-[var(--warm-ivory)]/90 to-transparent" />
        </span>
      </div>
    );
  },
);
