// The only door to content. Pages and components import from "@/lib/data"; nothing
// else may import data/* or read content/ directly (enforced by ESLint).
export {
  getProfile,
  getSnapshotProfile,
  getExperience,
  getEducation,
  getCertifications,
  getStack,
} from "./profile";
export { getProjects, getProject } from "./projects";
export { categoryLabel } from "./schemas";
export { getPosts, getPost, getBio, projectLinks } from "./static";
export { getNow, parseAvailability } from "./now";
export { getStats, getOneStats, isAskAvailable } from "./live";
export { getGitHubActivity, getContributions, GITHUB_REVALIDATE } from "./github";
export type * from "./schemas";
