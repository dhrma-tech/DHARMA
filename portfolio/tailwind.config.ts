import type { Config } from "tailwindcss";

// Colours map to the neutral --c-* layer that each display mode (Ink / Sakura) fills.
// color-mix keeps Tailwind's /<alpha> modifiers working with hex and translucent tokens.
const c = (name: string) => `color-mix(in srgb, var(--c-${name}) calc(<alpha-value> * 100%), transparent)`;

const config: Config = {
  darkMode: "class",
  content: ["./components/**/*.{js,ts,jsx,tsx,mdx}", "./app/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        bg: c("bg"),
        fg: c("fg"),
        muted: c("muted"),
        subtle: c("subtle"),
        surface: c("surface"),
        accent: c("accent"),
      },
      fontFamily: {
        sans: ["var(--face-body)"],
        display: ["var(--face-display)"],
        mono: ["var(--face-mono)"],
        serif: ["var(--font-serif)", "Georgia", "serif"],
      },
      animation: {
        type: "one-type-x 2.4s cubic-bezier(0.2, 0.8, 0.2, 1) infinite both",
        blink: "one-blink 1s steps(1, end) infinite",
      },
      keyframes: {
        "one-type-x": {
          "0%": { transform: "scaleX(0)" },
          "60%, 100%": { transform: "scaleX(1)" },
        },
      },
    },
  },
  plugins: [],
};
export default config;
