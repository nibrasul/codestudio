"use client";

export function AmbientGrain({ opacity = 0.045 }: { opacity?: number }) {
  return (
    <div
      aria-hidden="true"
      className="film-grain pointer-events-none fixed inset-0 z-10 mix-blend-overlay"
      style={{ opacity }}
    />
  );
}
