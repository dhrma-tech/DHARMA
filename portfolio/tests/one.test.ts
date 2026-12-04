import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  formatRange,
  getOneProfileResponse,
  getOneProjectsResponse,
  readSnapshot,
  type OneProject,
} from "@/lib/data/one";
import { getLocalProfile, mapCertifications, mapExperience, mergeProfile } from "@/lib/data/profile";
import { localCover, mergeProjects, type ProjectEntry } from "@/lib/data/projects";
import { getLocalProjects } from "@/lib/data/static";

const API = "https://one.example.test";

const project = (over: Partial<OneProject> = {}): OneProject => ({
  slug: "rocky",
  name: "Rocky",
  one_liner: "Local-first AI work memory",
  description: "Remembers your work.",
  stack: ["TypeScript"],
  category: "AI",
  public_status: "In progress",
  live_url: null,
  screenshot_url: null,
  featured: true,
  featured_order: 2,
  dates: "Oct 2026 – Present",
  facts: [],
  progress: 40,
  repo: "https://github.com/dhrma-tech/Rocky",
  stats: { stars: 3, last_push: "2026-12-04T03:07:07+00:00", commits_30d: 19 },
  ...over,
});

const projectsBody = (v: number, projects = [project()]) => ({ v, updated_at: "2026-12-04T00:00:00Z", projects });
const profileBody = (v: number) => ({
  v,
  updated_at: "2026-12-04T00:00:00Z",
  profile: { name: "Dharmaraj Aparadh", role: "Live Role" },
  experience: [],
  education: [],
  certifications: [],
});

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

describe("ONE API with snapshot fallback", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    process.env.ONE_API_URL = `${API}/`;
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    delete process.env.ONE_API_URL;
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("serves the live response and tags the fetch for revalidation", async () => {
    fetchMock.mockResolvedValueOnce(json(projectsBody(1)));
    const res = await getOneProjectsResponse();
    expect(res?.projects.map((p) => p.slug)).toEqual(["rocky"]);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${API}/api/public/projects`);
    expect(init.next).toEqual({ revalidate: 300, tags: ["projects"] });

    fetchMock.mockResolvedValueOnce(json(profileBody(1)));
    expect((await getOneProfileResponse())?.profile?.role).toBe("Live Role");
    expect(fetchMock.mock.calls[1][1].next.tags).toEqual(["profile"]);
  });

  it.each([
    ["the API is down", () => fetchMock.mockRejectedValue(new TypeError("fetch failed"))],
    ["ONE returns 503", () => fetchMock.mockResolvedValue(json({ error: "unavailable" }, 503))],
    ["the version is not 1", () => fetchMock.mockImplementation(async (url: string) => json(url.endsWith("projects") ? projectsBody(2) : profileBody(2)))],
    ["the body is not JSON", () => fetchMock.mockResolvedValue(new Response("<html>oops</html>", { status: 200 }))],
  ])("serves data/snapshot.json when %s", async (_label, arrange) => {
    arrange();
    const snapshot = readSnapshot();
    expect(await getOneProjectsResponse()).toEqual(snapshot.projects);
    expect(await getOneProfileResponse()).toEqual(snapshot.profile);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("doesn't call ONE at all when ONE_API_URL is unset", async () => {
    delete process.env.ONE_API_URL;
    expect(await getOneProjectsResponse()).toEqual(readSnapshot().projects);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("treats an invalid snapshot as empty instead of throwing", () => {
    expect(readSnapshot({ profile: { v: 2 }, projects: "nope" })).toEqual({ profile: null, projects: null });
    expect(readSnapshot({ profile: null, projects: projectsBody(1) }).projects?.projects).toHaveLength(1);
  });

  it("the committed snapshot is valid (or empty)", () => {
    const snap = readSnapshot();
    if (snap.projects) expect(snap.projects.v).toBe(1);
    if (snap.profile) expect(snap.profile.v).toBe(1);
  });
});

describe("merging ONE with the MDX", () => {
  const local = (slug: string): ProjectEntry => getLocalProjects().find((e) => e.project.slug === slug)!;
  const hosts = ["dharma-phi.vercel.app"];

  it("ONE's facts win; the MDX keeps the case study, cover and alt text", () => {
    const [rocky] = mergeProjects([project({ name: "Rocky (renamed in ONE)", featured_order: 9 })], [local("rocky")], hosts);
    expect(rocky.project.title).toBe("Rocky (renamed in ONE)");
    expect(rocky.project.order).toBe(9);
    expect(rocky.project.cover).toBe(local("rocky").project.cover);
    expect(rocky.project.coverAlt).toBe(local("rocky").project.coverAlt);
    expect(rocky.body).toBe(local("rocky").body);
    expect(rocky.project.stats).toEqual({ stars: 3, lastPush: "2026-12-04T03:07:07+00:00", commits30d: 19 });
    expect(rocky.project.links.map((l) => l.label)).toEqual(["Code: dhrma-tech/Rocky"]);
  });

  it("only ONE's projects are listed, in ONE's order; a ONE-only project has no case study", () => {
    const merged = mergeProjects(
      [project({ slug: "one", name: "ONE", featured_order: 1, category: "Hardware" }), project({ featured_order: 2 })],
      [local("rocky"), local("dstack")],
      hosts
    );
    expect(merged.map((e) => e.project.slug)).toEqual(["one", "rocky"]);
    expect(merged[0].body).toBe("");
    expect(merged[0].project.category).toBe("Hardware");
    expect(merged[0].project.year).toBe(2026);
  });

  it("falls back to the MDX list when there is no ONE data at all", () => {
    const all = getLocalProjects();
    expect(mergeProjects(null, all, hosts)).toBe(all);
  });

  it("fills the gaps of a sparse ONE row instead of failing the page", () => {
    const [ghost] = mergeProjects(
      [project({ slug: "ghost", name: "Ghost", one_liner: null, description: null, dates: "", stack: [], category: "Robotics", public_status: null, repo: null })],
      [],
      hosts
    );
    expect(ghost.project).toMatchObject({ title: "Ghost", summary: "Ghost", description: "Ghost", stack: [], category: "Other", status: "In progress" });
    expect(ghost.project.dates).toBe(String(new Date().getFullYear()));
    expect(ghost.project.links).toEqual([]);
  });

  it("uses ONE's screenshot only when it is this site's own file", () => {
    expect(localCover("https://dharma-phi.vercel.app/projects/one/cover.webp", hosts)).toBe("/projects/one/cover.webp");
    expect(localCover("https://evil.example/projects/one/cover.webp", hosts)).toBeUndefined();
    expect(localCover("not a url", hosts)).toBeUndefined();
  });

  it("profile: ONE's public fields over data/site.ts, local-only fields kept", () => {
    const localProfile = getLocalProfile();
    const p = mergeProfile(localProfile, {
      name: "Dharmaraj Aparadh",
      role: "Live Role",
      headline: "Ships AI products.",
      socials: { github: "https://github.com/dhrma-tech", x: "not-a-url" },
      now_building: [{ slug: "one", name: "ONE", note: null }],
    });
    expect(p.role).toBe("Live Role");
    expect(p.tagline).toBe("Ships AI products");
    expect(p.socials.x).toBe(localProfile.socials.x);
    expect(p.nowBuilding).toEqual([{ slug: "one", name: "ONE", note: "" }]);
    expect(p.bio).toBe(localProfile.bio);
    expect(mergeProfile(localProfile, null)).toBe(localProfile);
  });

  it("experience rows group by organisation with readable dates", () => {
    const out = mapExperience([
      { org: "ISC", title: "Head", start_date: "2026-05-01", end_date: null, bullets: ["Built the site.", "Led the team."] },
      { org: "Crabwalk", title: "Lead", start_date: "2026-10-01", end_date: null, bullets: [] },
      { org: "ISC", title: "Member", start_date: "2025-11-01", end_date: "2026-05-01", bullets: null },
    ]);
    expect(out.map((e) => e.org)).toEqual(["ISC", "Crabwalk"]);
    expect(out[0].roles).toEqual([
      { title: "Head", dates: "May 2026 – Present", description: "Built the site.", highlights: ["Led the team."] },
      { title: "Member", dates: "Nov 2025 – May 2026", description: "" },
    ]);
  });

  it("certifications keep local logos and drop invalid URLs", () => {
    const [c] = mapCertifications(
      [{ name: "Claude Code 101", issuer: "Anthropic", issued_on: "2026-05-01", credential_id: "x1", url: "javascript:alert(1)" }],
      [{ name: "Claude Code 101", issuer: "Anthropic", date: "May 2026", logo: "/logos/anthropic.png" }]
    );
    expect(c).toEqual({ name: "Claude Code 101", issuer: "Anthropic", date: "May 2026", credentialId: "x1", logo: "/logos/anthropic.png" });
  });

  it("formats date ranges", () => {
    expect(formatRange("2025-09-01", "2025-09-01")).toBe("Sep 2025");
    expect(formatRange(null, null)).toBe("Present");
  });
});
