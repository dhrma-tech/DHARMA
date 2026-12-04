// Rebuilds the Ask Dharma knowledge base: `npm run index-content`.
// Reads .env.local for GEMINI_API_KEY, PORTFOLIO_DATABASE_URL and (optional) ONE_API_URL.
import { config } from "dotenv";
import postgres from "postgres";
import { GoogleGenAI } from "@google/genai";
import { reindex } from "@/lib/ai/reindex";

config({ path: ".env.local" });

const { GEMINI_API_KEY, PORTFOLIO_DATABASE_URL } = process.env;
if (!GEMINI_API_KEY || !PORTFOLIO_DATABASE_URL) {
  console.error("Missing GEMINI_API_KEY or PORTFOLIO_DATABASE_URL in .env.local");
  process.exit(1);
}

const db = postgres(PORTFOLIO_DATABASE_URL, { prepare: false, max: 1 });
const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });

reindex(ai, db)
  .then((r) => {
    console.log(`Indexed ${r.chunks} chunks from ${r.sources} sources.`);
    if (r.removedSources.length) console.log(`Removed stale sources: ${r.removedSources.join(", ")}`);
  })
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => db.end());
