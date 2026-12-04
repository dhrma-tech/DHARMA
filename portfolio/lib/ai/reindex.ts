import type { GoogleGenAI } from "@google/genai";
import type { Sql } from "postgres";
import { chunkText } from "@/lib/ai/chunk";
import { embedTexts } from "@/lib/ai/embed";
import { vectorLiteral } from "@/lib/ai/retrieve";
import { buildSourceDocs } from "@/lib/ai/sources";

export interface ReindexResult {
  sources: number;
  chunks: number;
  removedSources: string[];
}

/**
 * Rebuilds portfolio.knowledge_chunks from ONE's profile/projects plus data/ and content/.
 * Everything is embedded before any row is touched, and the rows are replaced in one
 * transaction, so a Gemini or DB failure leaves the old index intact. Sources that no
 * longer exist are deleted.
 */
export async function reindex(ai: GoogleGenAI, db: Sql): Promise<ReindexResult> {
  const docs = await buildSourceDocs();
  const rows = docs.flatMap((doc) =>
    chunkText(doc.text).map((content) => ({ source: doc.source, title: doc.title, content }))
  );

  // Prefix the title so chunks from the middle of a case study still say what they're about.
  const embeddings = await embedTexts(ai, rows.map((r) => `${r.title}\n\n${r.content}`), "RETRIEVAL_DOCUMENT");
  const current = new Set(docs.map((d) => d.source));

  // The vector travels as its text literal; Postgres casts it to the column's vector type.
  const payload = rows.map((r, i) => ({ ...r, embedding: vectorLiteral(embeddings[i]) }));

  const removedSources = await db.begin(async (tx) => {
    for (const doc of docs) {
      await tx`delete from portfolio.knowledge_chunks where source = ${doc.source}`;
      const docRows = payload.filter((r) => r.source === doc.source);
      if (docRows.length === 0) continue;
      await tx`insert into portfolio.knowledge_chunks ${tx(docRows, "source", "title", "content", "embedding")}`;
    }
    const existing = await tx<{ source: string }[]>`select distinct source from portfolio.knowledge_chunks`;
    const stale = existing.map((r) => r.source).filter((s) => !current.has(s));
    for (const source of stale) await tx`delete from portfolio.knowledge_chunks where source = ${source}`;
    return stale;
  });

  return { sources: docs.length, chunks: rows.length, removedSources };
}
