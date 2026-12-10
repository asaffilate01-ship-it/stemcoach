import { isLaunchCurriculum, isLaunchSubject } from "@/lib/launchDiscovery";
import { masteryPracticePath } from "@/lib/masteryRevision";

export const EDUCATION_SOURCES = [
  { id: "standalone", name: "STEMCoach", description: "Independent learning, revision and exam preparation." },
  { id: "skillfinch", name: "Skillfinch", description: "Optional subject support alongside your vocational or professional programme." },
  { id: "unipathway", name: "UniPathway", description: "Optional revision and subject coaching alongside your academic tuition." },
  { id: "traindirekt", name: "TrainDirekt", description: "Supplementary learning for eligible training programmes." },
  { id: "ilmvero", name: "Ilmvero / SchoolDash", description: "Subject practice and revision alongside your school programme." },
] as const;
export type EducationSource = typeof EDUCATION_SOURCES[number]["id"];

export function readEducationSource(value: unknown): EducationSource {
  return EDUCATION_SOURCES.find(source => source.id === value)?.id ?? "standalone";
}
export function educationEntryPath(source: EducationSource) {
  return "/education-partners?source=" + source;
}
export function educationConnectionsPath(source: EducationSource) {
  return "/education-connections?source=" + source;
}
/** Only a canonical, public same-app entry can be restored after sign-in.
 * No user identity, membership or entitlements are derived from this hint. */
export function safeEducationReturn(value: unknown): string | null {
  return EDUCATION_SOURCES.some(source => educationEntryPath(source.id) === value) ? value as string : null;
}

type PartnerProduct = "skillfinch" | "unipathways" | "traindirekt" | "ilmvero";
export interface PartnerCourse {
  source_product: PartnerProduct;
  institution_name: string;
  curriculum: string;
  subject: string;
  valid_until: string;
}
const products: readonly string[] = ["skillfinch", "unipathways", "traindirekt", "ilmvero"];
const text = (value: unknown, max: number): value is string => typeof value === "string" && value.trim().length > 0 && value.length <= max && ![...value].some(character => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127);
export function parsePartnerCourses(raw: unknown, now = Date.now()): PartnerCourse[] {
  if (!Array.isArray(raw) || raw.length > 100 || !Number.isFinite(now)) throw new Error("Invalid partner course response");
  const courses: PartnerCourse[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (!item || typeof item !== "object" || !products.includes(item.source_product) ||
        !text(item.institution_name, 250) || !text(item.curriculum, 80) ||
        !text(item.subject, 80) || typeof item.valid_until !== "string" ||
        !Number.isFinite(Date.parse(item.valid_until))) throw new Error("Invalid partner course mapping");
    if (Date.parse(item.valid_until) <= now) continue;
    const key = JSON.stringify([item.source_product, item.institution_name, item.curriculum, item.subject, item.valid_until]);
    if (seen.has(key)) continue;
    seen.add(key);
    courses.push({ source_product: item.source_product, institution_name: item.institution_name,
      curriculum: item.curriculum, subject: item.subject, valid_until: item.valid_until });
  }
  return courses;
}

export function courseMatchesSource(course: PartnerCourse, source: EducationSource): boolean {
  return source === "standalone" || course.source_product === (source === "unipathway" ? "unipathways" : source);
}
export function partnerProductName(product: PartnerProduct): string {
  return ({ skillfinch: "Skillfinch", unipathways: "UniPathway", traindirekt: "TrainDirekt", ilmvero: "Ilmvero" })[product];
}
/** A route is a discovery shortcut only; Practice checks account, quota and curriculum. */
export function partnerPracticePath(course: PartnerCourse, now = Date.now()): string | null {
  if (Date.parse(course.valid_until) <= now || !Number.isFinite(Date.parse(course.valid_until)) ||
      !isLaunchCurriculum(course.curriculum) || !isLaunchSubject(course.subject)) return null;
  return masteryPracticePath(course.subject, course.curriculum);
}
