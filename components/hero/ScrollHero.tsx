"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";
import type { SurpriseContent } from "@/content/surprise";
import { HeroOverlay } from "./HeroOverlay";
import { ScrollIndicator } from "./ScrollIndicator";

interface ScrollHeroProps {
  recipientName: string;
  content: SurpriseContent["hero"];
  isUnlocked: boolean;
  onComplete: () => void;
  resetSignal: number;
}

type MediaVariant = "desktop" | "mobile";

const DESKTOP_MEDIA = {
  src: "/media/love-hero-desktop.mp4?v=2",
  poster: "/media/love-hero-desktop-poster.webp?v=2",
};

const MOBILE_MEDIA = {
  src: "/media/love-hero-mobile.mp4?v=2",
  poster: "/media/love-hero-mobile-poster.webp?v=2",
};

// Virtual scroll distance needed to scrub the full 15s film while the page stays locked
const WHEEL_SCRUB_DISTANCE = 2600;
const TOUCH_SCRUB_DISTANCE = 1100;

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function bandOpacity(
  progress: number,
  fadeInStart: number,
  fadeInEnd: number,
  fadeOutStart: number,
  fadeOutEnd: number,
): number {
  if (progress <= fadeInStart || progress >= fadeOutEnd) return 0;
  if (progress < fadeInEnd) return (progress - fadeInStart) / (fadeInEnd - fadeInStart);
  if (progress > fadeOutStart) return 1 - (progress - fadeOutStart) / (fadeOutEnd - fadeOutStart);
  return 1;
}

export function ScrollHero({
  recipientName,
  content,
  isUnlocked,
  onComplete,
  resetSignal,
}: ScrollHeroProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const indicatorRef = useRef<HTMLDivElement | null>(null);
  const phase1Ref = useRef<HTMLDivElement | null>(null);
  const phase2Ref = useRef<HTMLDivElement | null>(null);
  const phase3Ref = useRef<HTMLDivElement | null>(null);

  // High-frequency virtual scrub refs (zero React re-renders per frame)
  const targetProgressRef = useRef(0);
  const smoothProgressRef = useRef(0);
  const pendingSeekTimeRef = useRef<number | null>(null);
  const isSeekingRef = useRef(false);
  const rafIdRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const completedSentRef = useRef(false);
  const unlockTimerRef = useRef<number | null>(null);

  const [variant, setVariant] = useState<MediaVariant | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [manualPlaying, setManualPlaying] = useState(false);

  // Pick exactly ONE media source after mount (never downloads both desktop + mobile)
  useEffect(() => {
    const mobileQuery = window.matchMedia(
      "(max-width: 767px), (orientation: portrait) and (max-width: 1024px)",
    );
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    const syncVariant = () => setVariant(mobileQuery.matches ? "mobile" : "desktop");
    const syncMotion = () => setPrefersReducedMotion(motionQuery.matches);

    syncVariant();
    syncMotion();

    mobileQuery.addEventListener("change", syncVariant);
    motionQuery.addEventListener("change", syncMotion);
    return () => {
      mobileQuery.removeEventListener("change", syncVariant);
      motionQuery.removeEventListener("change", syncMotion);
    };
  }, []);

  const applyOverlayProgress = useCallback((p: number) => {
    if (progressBarRef.current) {
      progressBarRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
    }

    if (indicatorRef.current) {
      const indOp = clamp01(1 - p / 0.1);
      indicatorRef.current.style.opacity = indOp.toFixed(3);
    }

    // Phase 1: visible immediately at landing (0.0 -> 0.28)
    if (phase1Ref.current) {
      const op1 = p < 0.18 ? 1 : clamp01(1 - (p - 0.18) / 0.1);
      const ty1 = p < 0.18 ? 0 : -18 * clamp01((p - 0.18) / 0.1);
      phase1Ref.current.style.opacity = op1.toFixed(3);
      phase1Ref.current.style.transform = `translate3d(0, ${ty1.toFixed(1)}px, 0)`;
    }

    // Phase 2: secondary line (0.26 -> 0.57)
    if (phase2Ref.current) {
      const op2 = bandOpacity(p, 0.26, 0.34, 0.49, 0.57);
      const ty2 = 18 * (1 - op2);
      phase2Ref.current.style.opacity = op2.toFixed(3);
      phase2Ref.current.style.transform = `translate3d(0, ${ty2.toFixed(1)}px, 0)`;
    }

    // Phase 3: emotional focal line (0.56 -> 0.88)
    if (phase3Ref.current) {
      const op3 = bandOpacity(p, 0.56, 0.64, 0.79, 0.88);
      const ty3 = 18 * (1 - op3);
      phase3Ref.current.style.opacity = op3.toFixed(3);
      phase3Ref.current.style.transform = `translate3d(0, ${ty3.toFixed(1)}px, 0)`;
    }
  }, []);

  const seekVideoTo = useCallback((video: HTMLVideoElement, time: number) => {
    if (!Number.isFinite(time) || !Number.isFinite(video.duration) || video.duration <= 0) {
      return;
    }
    const clamped = Math.max(0, Math.min(video.duration - 0.04, time));
    if (Math.abs(video.currentTime - clamped) < 0.015) return;

    if (isSeekingRef.current) {
      pendingSeekTimeRef.current = clamped;
      return;
    }

    isSeekingRef.current = true;
    pendingSeekTimeRef.current = null;
    try {
      video.currentTime = clamped;
    } catch {
      isSeekingRef.current = false;
    }
  }, []);

  // Lock page scrolling completely until the hero animation reaches 100%
  useEffect(() => {
    if (isUnlocked || prefersReducedMotion || videoError) {
      document.documentElement.style.overflow = "";
      document.body.style.overflow = "";
      return;
    }

    window.scrollTo({ top: 0, behavior: "instant" });
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";

    return () => {
      document.documentElement.style.overflow = "";
      document.body.style.overflow = "";
    };
  }, [isUnlocked, prefersReducedMotion, videoError]);

  // Reset scrub state when user replays the experience
  useEffect(() => {
    if (resetSignal === 0) return;
    if (unlockTimerRef.current !== null) {
      window.clearTimeout(unlockTimerRef.current);
      unlockTimerRef.current = null;
    }
    completedSentRef.current = false;
    targetProgressRef.current = 0;
    smoothProgressRef.current = 0;
    applyOverlayProgress(0);
    setManualPlaying(false);

    const video = videoRef.current;
    if (video) {
      try {
        video.pause();
        video.currentTime = 0;
      } catch {
        // ignore seek reset errors
      }
    }
  }, [resetSignal, applyOverlayProgress]);

  // Virtual wheel / touch / keyboard scroll-scrub loop while page scroll is locked
  useEffect(() => {
    if (isUnlocked || prefersReducedMotion || manualPlaying || videoError) return;

    const tick = () => {
      rafIdRef.current = null;
      const target = targetProgressRef.current;
      const current = smoothProgressRef.current;
      const diff = target - current;

      const next = Math.abs(diff) < 0.0008 ? target : current + diff * 0.22;
      smoothProgressRef.current = next;

      applyOverlayProgress(next);

      const video = videoRef.current;
      if (video && video.readyState >= 1 && Number.isFinite(video.duration) && video.duration > 0) {
        seekVideoTo(video, next * video.duration);
      }

      // Unlock page scroll ONLY after the animation truly reaches completion (100%)
      if (next >= 0.992 && !completedSentRef.current) {
        completedSentRef.current = true;
        applyOverlayProgress(1);
        unlockTimerRef.current = window.setTimeout(() => {
          onComplete();
        }, 260);
      }

      if (Math.abs(target - next) >= 0.0008) {
        rafIdRef.current = window.requestAnimationFrame(tick);
      }
    };

    const scheduleTick = () => {
      if (rafIdRef.current === null) {
        rafIdRef.current = window.requestAnimationFrame(tick);
      }
    };

    const nudgeProgress = (deltaNormalized: number) => {
      if (completedSentRef.current && deltaNormalized > 0) return;
      targetProgressRef.current = clamp01(targetProgressRef.current + deltaNormalized);
      scheduleTick();
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      // Normalize mouse wheel line/page units into pixels
      const unit = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? window.innerHeight : 1;
      nudgeProgress((e.deltaY * unit) / WHEEL_SCRUB_DISTANCE);
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        touchStartYRef.current = e.touches[0].clientY;
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 1 || touchStartYRef.current === null) return;
      e.preventDefault();
      const y = e.touches[0].clientY;
      const deltaY = touchStartYRef.current - y;
      touchStartYRef.current = y;
      nudgeProgress(deltaY / TOUCH_SCRUB_DISTANCE);
    };

    const onTouchEnd = () => {
      touchStartYRef.current = null;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === "ArrowDown" || e.key === "PageDown" || e.key === " ") {
        e.preventDefault();
        nudgeProgress(e.key === "PageDown" ? 0.16 : 0.08);
      } else if (e.key === "ArrowUp" || e.key === "PageUp") {
        e.preventDefault();
        nudgeProgress(e.key === "PageUp" ? -0.16 : -0.08);
      }
    };

    const video = videoRef.current;
    const onSeeked = () => {
      isSeekingRef.current = false;
      const pending = pendingSeekTimeRef.current;
      if (pending !== null && videoRef.current) {
        pendingSeekTimeRef.current = null;
        seekVideoTo(videoRef.current, pending);
      }
    };

    const onLoadedMetadata = () => {
      setVideoReady(true);
      scheduleTick();
    };

    if (video) {
      video.addEventListener("seeked", onSeeked);
      video.addEventListener("loadedmetadata", onLoadedMetadata);
      if (video.readyState >= 1) onLoadedMetadata();
    }

    scheduleTick();
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("keydown", onKeyDown);
      if (video) {
        video.removeEventListener("seeked", onSeeked);
        video.removeEventListener("loadedmetadata", onLoadedMetadata);
      }
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, [variant, isUnlocked, prefersReducedMotion, manualPlaying, videoError, applyOverlayProgress, seekVideoTo, onComplete]);

  // Keep video frame parked cleanly at the final frame after unlock
  useEffect(() => {
    if (!isUnlocked || prefersReducedMotion || videoError) return;
    applyOverlayProgress(1);
    const video = videoRef.current;
    if (video && Number.isFinite(video.duration) && video.duration > 0) {
      seekVideoTo(video, video.duration - 0.04);
    }
  }, [isUnlocked, prefersReducedMotion, videoError, applyOverlayProgress, seekVideoTo]);

  // Ensure story remains reachable if reduced-motion or video load failure occurs
  useEffect(() => {
    if ((videoError || prefersReducedMotion) && !completedSentRef.current) {
      completedSentRef.current = true;
      onComplete();
    }
  }, [videoError, prefersReducedMotion, onComplete]);

  useEffect(() => {
    return () => {
      if (unlockTimerRef.current !== null) {
        window.clearTimeout(unlockTimerRef.current);
      }
    };
  }, []);

  function handleManualPlay() {
    const video = videoRef.current;
    if (!video) return;
    setManualPlaying(true);
    video.currentTime = 0;
    video.play().catch(() => {
      setManualPlaying(false);
    });
  }

  const media = variant === "mobile" ? MOBILE_MEDIA : DESKTOP_MEDIA;
  const staticMode = prefersReducedMotion;

  return (
    <section
      id="hero"
      aria-label="Opening cinematic story"
      className="relative h-[100svh] w-full overflow-hidden bg-[#05070e]"
    >
      {/* Full-bleed poster backing ensures instant visual beauty before first video frame */}
      {variant ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={media.poster}
          alt="Glowing icy-blue kinetic portrait"
          className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700 ${
            videoReady && !videoError && !staticMode ? "opacity-0" : "opacity-100"
          }`}
        />
      ) : null}

      {/* Full-bleed scroll-driven video */}
      {variant && !videoError && (!staticMode || manualPlaying) ? (
        <video
          ref={videoRef}
          key={media.src}
          src={media.src}
          poster={media.poster}
          muted
          playsInline
          preload="auto"
          disableRemotePlayback
          aria-label="Scroll-driven kinetic text-portrait film"
          onCanPlay={() => setVideoReady(true)}
          onError={() => setVideoError(true)}
          onEnded={() => {
            setManualPlaying(false);
            if (!completedSentRef.current) {
              completedSentRef.current = true;
              onComplete();
            }
          }}
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
      ) : null}

      {/* Editable HTML editorial typography overlay */}
      <HeroOverlay
        recipientName={recipientName}
        content={content}
        phase1Ref={phase1Ref}
        phase2Ref={phase2Ref}
        phase3Ref={phase3Ref}
        staticMode={staticMode}
      />

      {/* Reduced-motion explicit play option */}
      {staticMode && !manualPlaying && !videoError ? (
        <div className="absolute bottom-[max(3.5rem,env(safe-area-inset-bottom))] left-1/2 z-30 -translate-x-1/2 md:left-14 md:translate-x-0 lg:left-20">
          <button
            type="button"
            onClick={handleManualPlay}
            className="inline-flex min-h-[46px] items-center gap-2.5 rounded-full border border-[var(--border-strong)] bg-black/40 px-6 text-[11px] font-medium uppercase tracking-[0.22em] text-[var(--warm-ivory)] backdrop-blur-sm transition-colors hover:border-[var(--muted-rose)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--muted-rose)]"
          >
            <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
            <span>{content.reducedMotionPlayLabel}</span>
          </button>
        </div>
      ) : null}

      {/* Hairline bottom film progress (0% -> 100%) */}
      {!staticMode ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-30 h-[2px] bg-white/[0.08]"
        >
          <div
            ref={progressBarRef}
            className="h-full w-full origin-left bg-[#b9d9f7]/85"
            style={{ transform: "scaleX(0)" }}
          />
        </div>
      ) : null}

      {/* Whisper-quiet scroll cue while scrubbing */}
      {!staticMode && !isUnlocked ? (
        <ScrollIndicator ref={indicatorRef} label={content.scrollLabel} />
      ) : null}

      {/* Gentle Continue cue once the animation hits 100% and page scroll unlocks */}
      {isUnlocked && !staticMode ? (
        <a
          href="#letter"
          className="absolute bottom-[max(2rem,env(safe-area-inset-bottom))] left-1/2 z-30 -translate-x-1/2 rounded-full border border-[var(--border-strong)] bg-black/50 px-6 py-2.5 text-[10px] font-medium uppercase tracking-[0.26em] text-[var(--warm-ivory)] backdrop-blur-sm transition-colors hover:border-[var(--muted-rose)] hover:bg-[rgba(89,29,44,0.35)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--muted-rose)]"
        >
          Continue ↓
        </a>
      ) : null}
    </section>
  );
}
