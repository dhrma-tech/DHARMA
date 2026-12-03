import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const config = [
  ...nextVitals,
  ...nextTs,
  { ignores: [".next/**", "node_modules/**", "next-env.d.ts", "docs/**", "playwright-report/**", "test-results/**"] },
  {
    // All content reads go through lib/data (later backed by ONE's public API).
    files: ["**/*.{ts,tsx}"],
    ignores: ["lib/data/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["@/data/*", "../data/*", "../../data/*"], message: "Read content through @/lib/data (getProfile, getProjects, …)." },
            { group: ["@/lib/content", "@/lib/now", "@/lib/github"], message: "Moved to @/lib/data." },
          ],
        },
      ],
    },
  },
];

export default config;
