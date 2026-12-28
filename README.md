# LoveCodeStudio — Fullscreen Scroll-Driven Cinematic Website

A private, Apple-style editorial surprise website powered by freshly re-rendered desktop (`16:9`) and mobile (`9:16`) LoveCodeStudio kinetic text-portrait animations.

The hero fills the viewport (`100svh`) and unfolds smoothly in **both directions** as you scroll — transitioning seamlessly from deep midnight obsidian into a warm ivory personal letter, an optional curated memories gallery, and a quiet dark ending with replay.

---

## Run locally

### Website development

```bash
npm install
npm run dev
```

### Production build & preview

```bash
npm run typecheck
npm run lint
npm run build
npx next start -p 3010
```

Open `http://localhost:3010` (or `http://localhost:3000` if port 3000 is free).

### Re-render both fullscreen animations

```bash
source .venv/bin/activate
python run.py
```

This renders directly from `input/her.jpg` into:
- `output/love_hero_master.mp4` (`1920×1080`, CRF 17 H.264 desktop master)
- `output/love_hero_desktop.mp4` → `public/media/love-hero-desktop.mp4` (`1920×1080`, short GOP `-g 10`, zero B-frames, `+faststart`, silent)
- `output/love_hero_mobile.mp4` → `public/media/love-hero-mobile.mp4` (`1080×1920`, short GOP `-g 10`, zero B-frames, `+faststart`, silent)
- `public/media/love-hero-desktop-poster.webp` & `public/media/love-hero-mobile-poster.webp`

> **Source resolution note:** `input/her.jpg` is `1440×960`. Native `1920×1080` desktop and `1080×1920` mobile preserve natural sharpness without fake 4K (`3840×2160`) upscaling.

---

## Personalize everything

Edit **`content/surprise.ts`**:
- `recipientName` — optional name/nickname (leave empty to keep copy universal)
- `hero` — eyebrow, title, subtitle, scroll-phased lines (`phaseTwo`, `phaseThree`), scroll cue label
- `letter` — warm ivory personal letter title, paragraphs, and optional signature
- `memories` — optional curated gallery (`enabled: true` + images in `public/memories/`; automatically hidden when disabled or empty)
- `final` — closing message, optional signature, replay button
- `passphrase` — optional casual client-side reveal prompt (not real security; use Vercel Deployment Protection for genuine access control)

---

## Privacy & deployment (Vercel)

- Neutral metadata (`"A note for you" / "Something private."`) prevents link previews from spoiling the surprise.
- `X-Robots-Tag: noindex, nofollow, noarchive`, `Referrer-Policy: no-referrer`, and `app/robots.ts` (`Disallow: /`) discourage indexing.
- Self-hosted fonts (`@fontsource/cormorant-garamond`, `@fontsource/manrope`) avoid third-party font requests.
- No analytics, tracking, accounts, or database.
- `.gitignore` excludes `.venv/`, `input/`, `output/`, and `assets/audio/`.
- Ready for Vercel (`npx vercel --prod` or connecting a private Git repo when you approve deployment).
