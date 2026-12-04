import { getProfile } from "@/lib/data";
import Section from "@/components/ui/Section";
import CopyEmail from "@/components/ui/CopyEmail";

/** No form: mailto, copy-to-clipboard, socials and the resume. Works without JS. */
export default async function Contact({ index }: { index?: number }) {
  const p = await getProfile();
  const socials = [
    { label: "GitHub", href: p.socials.github },
    { label: "LinkedIn", href: p.socials.linkedin },
    { label: "X", href: p.socials.x },
  ];
  return (
    <Section id="contact" label="contact" index={index}>
      <p className="contact-lead">Let&apos;s build something.</p>
      <p className="contact-email">
        <a href={`mailto:${p.email}`}>{p.email}</a>
      </p>
      <div className="contact-actions">
        <CopyEmail email={p.email} className="btn" />
        <a href={p.resumeUrl} className="btn btn-ghost">
          Resume (PDF)
        </a>
      </div>
      <ul className="contact-socials" aria-label="Elsewhere">
        {socials.map((s) => (
          <li key={s.label}>
            <a href={s.href} target="_blank" rel="noopener noreferrer" className="text-link">
              {s.label}
              <span className="sr-only"> (opens in new tab)</span>
            </a>
          </li>
        ))}
      </ul>
    </Section>
  );
}
