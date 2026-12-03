// Profile-type data from data/*.ts, validated with zod. No fs, so it is safe in the
// Edge runtime (OG images) and in plain Node scripts.
import { z } from "zod";
import { site } from "@/data/site";
import { experience } from "@/data/experience";
import { education } from "@/data/education";
import { certifications } from "@/data/certifications";
import { stack } from "@/data/stack";
import { now as fallbackNow } from "@/data/now";
import {
  CertificationSchema,
  EducationSchema,
  ExperienceSchema,
  NowSchema,
  ProfileSchema,
  SiteSchema,
  StackGroupSchema,
  type Certification,
  type Education,
  type Experience,
  type Now,
  type Profile,
  type StackGroup,
} from "./schemas";

export function parseOrThrow<T>(schema: z.ZodType<T>, value: unknown, where: string): T {
  const res = schema.safeParse(value);
  if (!res.success) {
    const issues = res.error.issues.map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`).join("; ");
    throw new Error(`Invalid content in ${where}: ${issues}`);
  }
  return res.data;
}

/** One display name everywhere; the legal name only goes into JSON-LD. */
export function getProfile(): Profile {
  const s = parseOrThrow(SiteSchema, site, "data/site.ts");
  const { name, shortName, ...rest } = s;
  return parseOrThrow(ProfileSchema, { ...rest, name: shortName, legalName: name }, "data/site.ts");
}

export function getExperience(): Experience[] {
  return parseOrThrow(z.array(ExperienceSchema), experience, "data/experience.ts");
}

export function getEducation(): Education[] {
  return parseOrThrow(z.array(EducationSchema), education, "data/education.ts");
}

export function getCertifications(): Certification[] {
  return parseOrThrow(z.array(CertificationSchema), certifications, "data/certifications.ts");
}

export function getStack(): StackGroup[] {
  return parseOrThrow(z.array(StackGroupSchema), stack, "data/stack.ts");
}

/** Static fallback for Now (live copy comes from Supabase via getNow()). */
export function getStaticNow(): Now {
  return parseOrThrow(NowSchema, fallbackNow, "data/now.ts");
}
