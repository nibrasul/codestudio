"use client";

import type { RefObject } from "react";
import type { SurpriseContent } from "@/content/surprise";

interface HeroOverlayProps {
  recipientName: string;
  content: SurpriseContent["hero"];
  phase1Ref: RefObject<HTMLDivElement | null>;
  phase2Ref: RefObject<HTMLDivElement | null>;
  phase3Ref: RefObject<HTMLDivElement | null>;
  staticMode?: boolean;
}

export function HeroOverlay({
  recipientName,
  content,
  phase1Ref,
  phase2Ref,
  phase3Ref,
  staticMode = false,
}: HeroOverlayProps) {
  const heading = recipientName.trim()
    ? `${content.title.replace(/…$/, "")} ${recipientName.trim()}…`
    : content.title;

  return (
    <>
      {/* Subtle feathered scrim for high legibility without hiding faces */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 hidden md:block"
        style={{
          background:
            "linear-gradient(90deg, rgba(5,7,14,0.82) 0%, rgba(5,7,14,0.48) 30%, rgba(5,7,14,0.08) 54%, rgba(5,7,14,0) 75%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 md:hidden"
        style={{
          background:
            "linear-gradient(180deg, rgba(5,7,14,0.78) 0%, rgba(5,7,14,0.18) 28%, rgba(5,7,14,0) 50%, rgba(5,7,14,0.22) 78%, rgba(5,7,14,0.84) 100%)",
        }}
      />

      {/* Editorial typography layer — desktop left editorial center, mobile upper/lower safe zone */}
      <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between px-6 pt-[max(3.75rem,env(safe-area-inset-top))] pb-[max(5.5rem,env(safe-area-inset-bottom))] md:justify-center md:px-14 md:py-0 lg:px-20">
        {/* Phase 1 (0%–28%): Opening headline */}
        <div
          ref={phase1Ref}
          className="max-w-md text-center md:max-w-lg md:text-left"
          style={{
            opacity: 1,
            transform: "translate3d(0, 0px, 0)",
            willChange: staticMode ? undefined : "opacity, transform",
          }}
        >
          <p className="mb-4 text-[11px] font-medium uppercase tracking-[0.32em] text-[var(--muted-rose)] md:mb-6">
            {content.eyebrow}
          </p>
          <h1 className="font-serif text-[clamp(3.1rem,11vw,5.75rem)] font-light leading-[0.98] tracking-[-0.02em] text-[var(--warm-ivory)] drop-shadow-[0_2px_20px_rgba(0,0,0,0.45)]">
            {heading}
          </h1>
          <p className="mt-4 font-serif text-[clamp(1.3rem,4vw,1.95rem)] font-light italic tracking-[-0.005em] text-[var(--warm-ivory)]/88 drop-shadow-[0_2px_16px_rgba(0,0,0,0.45)] md:mt-6">
            {content.subtitle}
          </p>
        </div>

        {/* Phase 2 (26%–58%): Quiet secondary thought */}
        {!staticMode ? (
          <div
            ref={phase2Ref}
            aria-hidden="true"
            className="absolute inset-x-6 top-[max(5.2rem,env(safe-area-inset-top))] text-center md:inset-x-auto md:top-1/2 md:left-14 md:max-w-md md:-translate-y-1/2 md:text-left lg:left-20"
            style={{
              opacity: 0,
              transform: "translate3d(0, 18px, 0)",
              willChange: "opacity, transform",
            }}
          >
            <span className="mb-5 inline-block h-px w-10 bg-[var(--muted-rose)]/55" />
            <p className="font-serif text-[clamp(2rem,6vw,3.5rem)] font-light italic leading-[1.12] tracking-[-0.015em] text-[var(--warm-ivory)] drop-shadow-[0_2px_22px_rgba(0,0,0,0.55)]">
              {content.phaseTwo}
            </p>
          </div>
        ) : null}

        {/* Phase 3 (56%–86%): Emotional focal message */}
        {!staticMode ? (
          <div
            ref={phase3Ref}
            aria-hidden="true"
            className="absolute inset-x-6 bottom-[max(6.2rem,env(safe-area-inset-bottom))] text-center md:inset-x-auto md:top-1/2 md:bottom-auto md:left-14 md:max-w-md md:-translate-y-1/2 md:text-left lg:left-20"
            style={{
              opacity: 0,
              transform: "translate3d(0, 18px, 0)",
              willChange: "opacity, transform",
            }}
          >
            <span className="mb-5 inline-block h-px w-10 bg-[var(--muted-rose)]/55" />
            <p className="font-serif text-[clamp(2rem,6vw,3.5rem)] font-light leading-[1.12] tracking-[-0.015em] text-[var(--warm-ivory)] drop-shadow-[0_2px_22px_rgba(0,0,0,0.55)]">
              {content.phaseThree}
            </p>
          </div>
        ) : null}
      </div>
    </>
  );
}
