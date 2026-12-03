import { getProfile, isAskAvailable } from "@/lib/data";
import Section from "@/components/ui/Section";
import AskDharma from "@/components/ask/AskDharma";

/** Renders nothing unless Gemini + the shared Supabase DB are reachable. */
export default async function Ask({ index }: { index?: number }) {
  if (!(await isAskAvailable())) return null;
  return (
    <Section id="ask" label="ask" index={index}>
      <AskDharma email={getProfile().email} />
    </Section>
  );
}
