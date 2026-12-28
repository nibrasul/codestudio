"use client";

import { motion } from "framer-motion";
import { RotateCcw } from "lucide-react";
import type { SurpriseContent } from "@/content/surprise";

const EASE = [0.22, 1, 0.36, 1] as const;

interface FinalSectionProps {
  content: SurpriseContent["final"];
  onReplay: () => void;
}

export function FinalSection({ content, onReplay }: FinalSectionProps) {
  return (
    <section
      id="ending"
      aria-label="Final message"
      className="relative flex min-h-[100svh] w-full flex-col items-center justify-center overflow-hidden bg-[var(--background)] safe-pad"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 62% 52% at 50% 48%, rgba(89,29,44,0.32) 0%, rgba(196,154,159,0.06) 38%, rgba(11,9,10,0) 76%)",
        }}
      />

      <div className="relative z-20 flex w-full max-w-lg flex-col items-center text-center">
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.75, ease: EASE }}
          className="mb-8 text-[11px] font-medium uppercase tracking-[0.32em] text-[var(--muted-rose)]"
        >
          {content.eyebrow}
        </motion.p>

        <motion.h2
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.9, delay: 0.1, ease: EASE }}
          className="font-serif text-[clamp(3rem,10vw,5.25rem)] font-light leading-[1.02] tracking-[-0.02em] text-[var(--warm-ivory)]"
        >
          {content.title}
        </motion.h2>

        <motion.div
          aria-hidden="true"
          initial={{ scaleX: 0, opacity: 0 }}
          whileInView={{ scaleX: 1, opacity: 1 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.85, delay: 0.22, ease: EASE }}
          className="my-8 h-px w-10 bg-[var(--muted-rose)]/45"
        />

        <motion.p
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.85, delay: 0.3, ease: EASE }}
          className="max-w-md font-serif text-[clamp(1.18rem,3.6vw,1.42rem)] font-light italic leading-[1.72] text-[var(--warm-ivory)]/84"
        >
          {content.description}
        </motion.p>

        {content.signature.trim() ? (
          <motion.p
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, amount: 0.35 }}
            transition={{ duration: 0.8, delay: 0.44, ease: EASE }}
            className="mt-8 text-xs font-medium uppercase tracking-[0.26em] text-[var(--muted-rose)]"
          >
            {content.signature}
          </motion.p>
        ) : null}

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.8, delay: 0.56, ease: EASE }}
          className="mt-14"
        >
          <button
            type="button"
            onClick={onReplay}
            className="group inline-flex min-h-[50px] items-center justify-center gap-3 rounded-full border border-[var(--border-strong)] bg-[rgba(245,238,232,0.03)] px-8 text-[11px] font-medium uppercase tracking-[0.24em] text-[var(--warm-ivory)] transition-all duration-200 hover:border-[var(--muted-rose)] hover:bg-[rgba(89,29,44,0.28)] active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--muted-rose)]"
          >
            <RotateCcw className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-rotate-45" />
            <span>{content.button}</span>
          </button>
        </motion.div>
      </div>
    </section>
  );
}
