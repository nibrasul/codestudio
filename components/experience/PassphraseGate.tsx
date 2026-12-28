"use client";

import { useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import type { SurpriseContent } from "@/content/surprise";

const EASE = [0.22, 1, 0.36, 1] as const;

interface PassphraseGateProps {
  config: SurpriseContent["passphrase"];
  onUnlock: () => void;
}

/**
 * Optional casual reveal barrier.
 * NOTE: Client-side comparison only — do not rely on this for strong security.
 */
export function PassphraseGate({ config, onUnlock }: PassphraseGateProps) {
  const [value, setValue] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const expected = config.code.trim().toLowerCase();
    const entered = value.trim().toLowerCase();

    if (entered && entered === expected) {
      setError("");
      onUnlock();
      return;
    }

    setError(config.error);
  }

  return (
    <section
      aria-label="Private reveal prompt"
      className="relative flex min-h-[100svh] w-full items-center justify-center overflow-hidden bg-[var(--background)] safe-pad"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 42%, rgba(89,29,44,0.22) 0%, rgba(11,9,10,0) 58%)",
        }}
      />

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.85, ease: EASE }}
        className="relative z-20 w-full max-w-sm text-center"
      >
        <p className="mb-5 text-[11px] font-medium uppercase tracking-[0.28em] text-[var(--muted-rose)]">
          {config.eyebrow}
        </p>
        <h1 className="font-serif text-4xl font-light tracking-[-0.015em] text-[var(--warm-ivory)] sm:text-5xl">
          {config.title}
        </h1>
        {config.hint ? (
          <p className="mt-4 text-sm font-light leading-relaxed text-[var(--muted-text)]">
            {config.hint}
          </p>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-10 space-y-5">
          <div>
            <label htmlFor="surprise-passphrase" className="sr-only">
              {config.placeholder}
            </label>
            <input
              id="surprise-passphrase"
              type="password"
              autoComplete="off"
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                if (error) setError("");
              }}
              placeholder={config.placeholder}
              className="w-full border-b border-[var(--border-strong)] bg-transparent px-1 py-3 text-center text-base font-light tracking-wide text-[var(--warm-ivory)] placeholder:text-[var(--muted-text)]/60 focus:border-[var(--muted-rose)] focus:outline-none"
            />
          </div>

          {error ? (
            <p role="alert" className="text-xs font-light text-[var(--muted-rose)]">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            className="group inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-full border border-[var(--border-strong)] bg-[rgba(245,238,232,0.03)] px-8 text-xs font-medium uppercase tracking-[0.22em] text-[var(--warm-ivory)] transition-all duration-200 hover:border-[var(--muted-rose)] hover:bg-[rgba(89,29,44,0.22)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--muted-rose)]"
          >
            <span>{config.button}</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
          </button>
        </form>
      </motion.div>
    </section>
  );
}
