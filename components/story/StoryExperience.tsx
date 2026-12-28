"use client";

import { useCallback, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import type { SurpriseContent } from "@/content/surprise";
import { AmbientGrain } from "@/components/ui/AmbientGrain";
import { PassphraseGate } from "@/components/experience/PassphraseGate";
import { ScrollHero } from "@/components/hero/ScrollHero";
import { LetterSection } from "./LetterSection";
import { MemoriesSection } from "./MemoriesSection";
import { FinalSection } from "./FinalSection";

const EASE = [0.22, 1, 0.36, 1] as const;

interface StoryExperienceProps {
  content: SurpriseContent;
}

export function StoryExperience({ content }: StoryExperienceProps) {
  const gateEnabled =
    content.passphrase.enabled && content.passphrase.code.trim().length > 0;
  const [unlocked, setUnlocked] = useState(!gateEnabled);
  const [heroCompleted, setHeroCompleted] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);

  const handleHeroComplete = useCallback(() => {
    setHeroCompleted(true);
  }, []);

  function handleReplay() {
    window.scrollTo({ top: 0, behavior: "smooth" });
    window.setTimeout(() => {
      setHeroCompleted(false);
      setResetSignal((n) => n + 1);
    }, 650);
  }

  return (
    <MotionConfig reducedMotion="user">
      <main className="relative min-h-[100svh] w-full bg-[#05070e]">
        <AmbientGrain opacity={0.04} />

        {!unlocked ? (
          <PassphraseGate
            config={content.passphrase}
            onUnlock={() => {
              setUnlocked(true);
              window.scrollTo({ top: 0, behavior: "instant" });
            }}
          />
        ) : (
          <>
            <ScrollHero
              recipientName={content.recipientName}
              content={content.hero}
              isUnlocked={heroCompleted}
              onComplete={handleHeroComplete}
              resetSignal={resetSignal}
            />

            {/* Story sections mount and reveal ONLY after the hero animation completes */}
            <AnimatePresence>
              {heroCompleted ? (
                <motion.div
                  key="story-after-hero"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.9, ease: EASE }}
                >
                  <LetterSection content={content.letter} />
                  <MemoriesSection content={content.memories} />
                  <FinalSection content={content.final} onReplay={handleReplay} />
                </motion.div>
              ) : null}
            </AnimatePresence>
          </>
        )}
      </main>
    </MotionConfig>
  );
}
