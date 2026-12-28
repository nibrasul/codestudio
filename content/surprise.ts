export interface MemoryItem {
  src: string;
  alt: string;
  caption?: string;
  date?: string;
}

export interface SurpriseContent {
  /** Optional first name or nickname; leave empty to keep copy universal. */
  recipientName: string;

  /**
   * Optional casual reveal barrier (CLIENT-SIDE ONLY — NOT strong security).
   * Keep enabled: false unless you want a simple reveal prompt before the hero.
   */
  passphrase: {
    enabled: boolean;
    code: string;
    eyebrow: string;
    title: string;
    placeholder: string;
    button: string;
    hint: string;
    error: string;
  };

  hero: {
    eyebrow: string;
    title: string;
    subtitle: string;
    phaseTwo: string;
    phaseThree: string;
    scrollLabel: string;
    reducedMotionPlayLabel: string;
    fallbackPlayLabel: string;
  };

  letter: {
    eyebrow: string;
    title: string;
    paragraphs: string[];
    signature: string;
  };

  /**
   * Optional curated gallery. Automatically skipped when `enabled` is false
   * or `items` is empty. Put optimized images in `public/memories/`.
   */
  memories: {
    enabled: boolean;
    eyebrow: string;
    title: string;
    description: string;
    items: MemoryItem[];
  };

  final: {
    eyebrow: string;
    title: string;
    description: string;
    signature: string;
    button: string;
  };
}

export const surpriseContent: SurpriseContent = {
  recipientName: "",

  passphrase: {
    enabled: false,
    code: "",
    eyebrow: "Private",
    title: "Before we begin",
    placeholder: "Enter the passphrase",
    button: "Unlock",
    hint: "A small key to open what's inside.",
    error: "That didn't quite match. Try again.",
  },

  hero: {
    eyebrow: "A little something",
    title: "Hey…",
    subtitle: "I made something for you.",
    phaseTwo: "Something a little different.",
    phaseThree: "Something I wanted you to see.",
    scrollLabel: "Scroll to discover",
    reducedMotionPlayLabel: "Play the film",
    fallbackPlayLabel: "Play preview",
  },

  letter: {
    eyebrow: "A little note",
    title: "Some things are better felt.",
    paragraphs: [
      "Replace this with your personal message — take your time and write something that sounds unmistakably like you.",
      "Keep it simple, honest, and unhurried. A few genuine lines carry far more weight than anything elaborate.",
      "Every word on this page lives in content/surprise.ts so you can edit it whenever you're ready to share.",
    ],
    signature: "",
  },

  memories: {
    enabled: false,
    eyebrow: "Kept close",
    title: "Little moments.",
    description: "Some things deserve to be remembered.",
    items: [],
  },

  final: {
    eyebrow: "One last thing",
    title: "You matter.",
    description:
      "Replace this with your closing words — whatever you want them to carry after the screen goes quiet.",
    signature: "",
    button: "Replay the experience",
  },
};
