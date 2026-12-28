"use client";

import { motion } from "framer-motion";
import type { SurpriseContent } from "@/content/surprise";

const EASE = [0.22, 1, 0.36, 1] as const;

interface LetterSectionProps {
  content: SurpriseContent["letter"];
}

export function LetterSection({ content }: LetterSectionProps) {
  return (
    <section
      id="letter"
      aria-label="Personal letter"
      className="paper-surface relative w-full text-[var(--letter-ink)]"
    >
      {/* Smooth poetic transition bridge from dark hero into warm ivory stationery */}
      <div
        aria-hidden="true"
        className="pointer-events-none h-32 w-full sm:h-44"
        style={{
          background:
            "linear-gradient(180deg, #05070e 0%, #100c0d 24%, #5d514b 66%, #e7ddd2 90%, var(--letter-paper) 100%)",
        }}
      />

      <div className="mx-auto flex min-h-[88svh] w-full max-w-[38rem] flex-col justify-center px-6 py-24 sm:px-8 sm:py-32">
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.75, ease: EASE }}
          className="text-[11px] font-medium uppercase tracking-[0.3em] text-[var(--letter-muted)]"
        >
          {content.eyebrow}
        </motion.p>

        <motion.div
          aria-hidden="true"
          initial={{ scaleX: 0, opacity: 0 }}
          whileInView={{ scaleX: 1, opacity: 1 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.85, delay: 0.08, ease: EASE }}
          className="my-7 h-px w-12 origin-left bg-[var(--burgundy)]/45"
        />

        <motion.h2
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.85, delay: 0.14, ease: EASE }}
          className="font-serif text-[clamp(2.3rem,7vw,3.5rem)] font-light leading-[1.08] tracking-[-0.015em] text-[var(--letter-ink)]"
        >
          {content.title}
        </motion.h2>

        <div className="mt-10 space-y-6">
          {content.paragraphs.map((paragraph, index) => (
            <motion.p
              key={`${index}-${paragraph.slice(0, 16)}`}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.8, delay: 0.1 + index * 0.08, ease: EASE }}
              className="font-serif text-[clamp(1.2rem,3.6vw,1.38rem)] font-normal leading-[1.85] text-[var(--letter-ink)]/88"
            >
              {paragraph}
            </motion.p>
          ))}
        </div>

        {content.signature.trim() ? (
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.75, delay: 0.2, ease: EASE }}
            className="mt-12 font-serif text-2xl font-light italic text-[var(--burgundy)]"
          >
            {content.signature}
          </motion.p>
        ) : null}
      </div>

      {/* Smooth return transition from warm ivory back to dark obsidian ending */}
      <div
        aria-hidden="true"
        className="pointer-events-none h-32 w-full sm:h-44"
        style={{
          background:
            "linear-gradient(180deg, var(--letter-paper) 0%, #cfc2b8 22%, #3a302f 68%, #0b090a 100%)",
        }}
      />
    </section>
  );
}
