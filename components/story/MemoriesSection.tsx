"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import type { SurpriseContent } from "@/content/surprise";

const EASE = [0.22, 1, 0.36, 1] as const;

interface MemoriesSectionProps {
  content: SurpriseContent["memories"];
}

export function MemoriesSection({ content }: MemoriesSectionProps) {
  if (!content.enabled || content.items.length === 0) return null;

  return (
    <section
      id="memories"
      aria-label="Memories"
      className="relative w-full bg-[var(--background)] px-6 py-24 sm:px-10 sm:py-32"
    >
      <div className="mx-auto w-full max-w-4xl">
        <div className="mx-auto max-w-lg text-center">
          <p className="text-[11px] font-medium uppercase tracking-[0.3em] text-[var(--muted-rose)]">
            {content.eyebrow}
          </p>
          <h2 className="mt-5 font-serif text-[clamp(2.1rem,6vw,3.1rem)] font-light text-[var(--warm-ivory)]">
            {content.title}
          </h2>
          {content.description ? (
            <p className="mt-3 text-sm font-light leading-relaxed text-[var(--muted-text)]">
              {content.description}
            </p>
          ) : null}
        </div>

        <div className="mt-16 grid gap-12 sm:grid-cols-2 sm:gap-10">
          {content.items.map((item, idx) => (
            <motion.figure
              key={item.src}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.85, delay: (idx % 2) * 0.1, ease: EASE }}
              className="flex flex-col"
            >
              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[2px] border border-[var(--border)] bg-[var(--background-soft)]">
                <Image
                  src={item.src}
                  alt={item.alt}
                  fill
                  sizes="(max-width: 640px) 92vw, 420px"
                  className="object-cover"
                  loading="lazy"
                />
              </div>
              {item.caption || item.date ? (
                <figcaption className="mt-4 flex flex-col gap-1 text-center sm:text-left">
                  {item.caption ? (
                    <span className="font-serif text-lg font-light italic text-[var(--warm-ivory)]/88">
                      {item.caption}
                    </span>
                  ) : null}
                  {item.date ? (
                    <span className="text-[11px] uppercase tracking-[0.22em] text-[var(--muted-text)]">
                      {item.date}
                    </span>
                  ) : null}
                </figcaption>
              ) : null}
            </motion.figure>
          ))}
        </div>
      </div>
    </section>
  );
}
