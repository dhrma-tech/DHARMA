import type { GoogleGenAI } from "@google/genai";
import type { Sql } from "postgres";
import { embedQuery } from "@/lib/ai/embed";
import type { ContextChunk } from "@/lib/ai/prompt";

export const MATCH_COUNT = 5;

export interface MatchedChunk extends ContextChunk {
  similarity: number;
}

/** pgvector text literal, e.g. "[0.1,0.2]". */
export function vectorLiteral(values: number[]): string {
  return `[${values.join(",")}]`;
}

/** Embeds the question and returns the top-k chunks by cosine similarity. */
export async function retrieve(ai: GoogleGenAI, db: Sql, question: string, k = MATCH_COUNT): Promise<MatchedChunk[]> {
  const embedding = await embedQuery(ai, question);
  const rows = await db<MatchedChunk[]>`
    select source, title, content, similarity
    from portfolio.match_chunks(${vectorLiteral(embedding)}::extensions.vector, ${k})
  `;
  return rows.map((r) => ({ source: r.source, title: r.title, content: r.content, similarity: Number(r.similarity) }));
}
