import "server-only";
import { logError } from "@/lib/log";
import { getProfile } from "./profile";
import { fromContributionsHtml, fromGraphQL, isShippable } from "./github-parse";
import type { Commit, ContributionCalendar } from "./schemas";

export const GITHUB_REVALIDATE = 3600;
export const githubUser = async () => new URL((await getProfile()).socials.github).pathname.replace(/\//g, "");

export interface Repo {
  name: string;
  description: string | null;
  url: string;
  stars: number;
  language: string | null;
  pushedAt: string;
}

export interface GitHubActivity {
  commits: Commit[];
  repos: Repo[];
}

const COMMIT_LIMIT = 5;
const REPOS_TO_SCAN = 8;
const PER_REPO = 15;

function headers(withToken: boolean): Record<string, string> {
  const h: Record<string, string> = { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" };
  if (withToken && process.env.GITHUB_TOKEN) h.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  return h;
}

/** REST GET. A rejected token (401) retries anonymously so a stale token can't blank the site. */
async function gh<T>(path: string): Promise<T> {
  const url = `https://api.github.com${path}`;
  let res = await fetch(url, { headers: headers(true), next: { revalidate: GITHUB_REVALIDATE } });
  if (res.status === 401 && process.env.GITHUB_TOKEN) {
    res = await fetch(url, { headers: headers(false), next: { revalidate: GITHUB_REVALIDATE } });
  }
  if (!res.ok) throw new Error(`GitHub ${res.status} for ${path}`);
  return res.json() as Promise<T>;
}

interface ApiRepo {
  name: string;
  full_name: string;
  description: string | null;
  html_url: string;
  stargazers_count: number;
  language: string | null;
  pushed_at: string;
  fork: boolean;
  private: boolean;
}

interface ApiCommit {
  html_url: string;
  commit: { message: string; author: { date: string } | null; committer: { date: string } | null };
}

/**
 * Latest meaningful public commits across the most recently pushed repos (chore/format/
 * Prettier noise filtered out). Cached for an hour; null if GitHub is unreachable.
 */
export async function getGitHubActivity(): Promise<GitHubActivity | null> {
  const user = await githubUser();
  try {
    const apiRepos = await gh<ApiRepo[]>(`/users/${user}/repos?type=owner&sort=pushed&per_page=30`);
    const publicRepos = apiRepos.filter((r) => !r.fork && !r.private);

    const perRepo = await Promise.all(
      publicRepos.slice(0, REPOS_TO_SCAN).map(async (repo) => {
        try {
          const commits = await gh<ApiCommit[]>(`/repos/${repo.full_name}/commits?author=${user}&per_page=${PER_REPO}`);
          return commits.map((c) => ({
            repo: repo.name,
            message: c.commit.message.split("\n")[0].trim(),
            url: c.html_url,
            date: c.commit.author?.date ?? c.commit.committer?.date ?? repo.pushed_at,
          }));
        } catch (err) {
          // Empty repos return 409; one bad repo shouldn't hide the rest.
          logError("lib/data/github", "REPO_COMMITS", err);
          return [];
        }
      })
    );

    const commits = perRepo
      .flat()
      .filter((c) => isShippable(c.message))
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, COMMIT_LIMIT);

    const repos = [...publicRepos]
      .sort((a, b) => b.stargazers_count - a.stargazers_count || b.pushed_at.localeCompare(a.pushed_at))
      .slice(0, 6)
      .map((r) => ({
        name: r.name,
        description: r.description,
        url: r.html_url,
        stars: r.stargazers_count,
        language: r.language,
        pushedAt: r.pushed_at,
      }));

    return { commits, repos };
  } catch (err) {
    logError("lib/data/github", "FETCH", err);
    return null;
  }
}

const CALENDAR_QUERY = `query($login: String!) { user(login: $login) { contributionsCollection { contributionCalendar {
  totalContributions weeks { contributionDays { date contributionCount contributionLevel } } } } } }`;

async function viaGraphQL(user: string): Promise<ContributionCalendar | null> {
  if (!process.env.GITHUB_TOKEN) return null;
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { ...headers(true), "Content-Type": "application/json" },
    body: JSON.stringify({ query: CALENDAR_QUERY, variables: { login: user } }),
    next: { revalidate: GITHUB_REVALIDATE },
  });
  if (!res.ok) return null;
  const body = (await res.json()) as {
    data?: { user?: { contributionsCollection?: { contributionCalendar?: Parameters<typeof fromGraphQL>[0] } } };
  };
  const cal = body.data?.user?.contributionsCollection?.contributionCalendar;
  return cal ? fromGraphQL(cal) : null;
}

async function viaHtml(user: string): Promise<ContributionCalendar | null> {
  const res = await fetch(`https://github.com/users/${user}/contributions`, {
    headers: { Accept: "text/html" },
    next: { revalidate: GITHUB_REVALIDATE },
  });
  if (!res.ok) return null;
  return fromContributionsHtml(await res.text());
}

/** Last year of contributions: GraphQL with a token, else the public calendar. Null on any failure. */
export async function getContributions(): Promise<ContributionCalendar | null> {
  const user = await githubUser();
  try {
    return (await viaGraphQL(user)) ?? (await viaHtml(user));
  } catch (err) {
    logError("lib/data/github", "CONTRIBUTIONS", err);
    return null;
  }
}
