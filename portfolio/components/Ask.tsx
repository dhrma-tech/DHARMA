import { getProfile, isAskAvailable } from "@/lib/data";
import Section from "@/components/ui/Section";
import AskDharma from "@/components/ask/AskDharma";

/** Renders nothing unless Gemini and the portfolio database (with a built index) are reachable. */
export default async function Ask({ index }: { index?: number }) {
  if (!(await isAskAvailable())) return null;
  return (
    <Section id="ask" label="ask" index={index}>
      <AskDharma email={(await getProfile()).email} />
    </Section>
  );
}
