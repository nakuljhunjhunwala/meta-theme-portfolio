/**
 * The portfolio's content in the shape the page-style themes (Glass, VS Code) show it,
 * worked out once from the data in constants/. Nothing here is typed in by hand:
 * change constants/ and the themes follow.
 */
import {
  certifications,
  experiences,
  personalInfo,
  projects,
  technicalSkills,
  totalExperience,
  type Project,
  type TechnicalSkill,
} from "@/constants/portfolio"
import { bucketList, getDreamDestinations, getVisitedPlaces } from "@/constants/personal"

/** 5.83 becomes "5.8", 4.0 becomes "4". */
const oneDecimal = (value: number): string => String(Math.round(value * 10) / 10)

/* ---------- profile ---------- */

const socialUrl = (platform: string): string => personalInfo.socialLinks.find((link) => link.platform === platform)?.url ?? ""

export const PROFILE = {
  name: personalInfo.name,
  firstName: personalInfo.name.split(" ")[0],
  /** "Senior Full-Stack Engineer | Custom AI Workflows" split into its parts. */
  roles: personalInfo.title.split("|").map((part) => part.trim()),
  tagline: `${personalInfo.tagline}.`,
  avatar: personalInfo.avatar,
  resumeUrl: personalInfo.resumeUrl,
  resumeFileName: `${personalInfo.name.replace(/\s+/g, "_")}_Resume.pdf`,
  isAvailable: personalInfo.availability.status === "available",
  availability: `${personalInfo.availability.message}.`,
  /** The bio as short paragraphs of two sentences each. */
  bio: personalInfo.bio.medium
    .split(/(?<=\.)\s+(?=[A-Z])/)
    .reduce<string[]>((paragraphs, sentence, index) => {
      if (index % 2 === 0) return [...paragraphs, sentence]
      return [...paragraphs.slice(0, -1), `${paragraphs[paragraphs.length - 1]} ${sentence}`]
    }, []),
} as const

export const FACTS: ReadonlyArray<readonly [label: string, value: string]> = [
  ["Based in", personalInfo.location],
  ["Status", personalInfo.availability.message],
  ...(personalInfo.availability.nextAvailable ? [["Can start", personalInfo.availability.nextAvailable] as const] : []),
  ["Languages", personalInfo.languages.map((entry) => entry.language).join(", ")],
  ["Degree", personalInfo.education[0]?.degree ?? ""],
]

export const STATS: ReadonlyArray<readonly [value: string, label: string]> = [
  [`${oneDecimal(totalExperience())}+`, "years building software"],
  [String(projects.length), "projects shown here"],
  [String(technicalSkills.length), "tools and skills"],
  [String(certifications.length), "cloud certifications"],
]

export const CONTACT = {
  email: `mailto:${personalInfo.email}`,
  whatsapp: socialUrl("WhatsApp"),
  linkedin: socialUrl("LinkedIn"),
  github: socialUrl("GitHub"),
} as const

/* ---------- experience ---------- */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

/** "2024-07" becomes "Jul 2024". */
function monthYear(value: string): string {
  const [year, month] = value.split("-")
  return `${MONTHS[Number(month) - 1]} ${year}`
}

export interface JobView {
  id: string
  role: string
  company: string
  from: string
  /** Empty for the current job. */
  to: string
  isCurrent: boolean
  location: string
  description: string
  highlights: string[]
  tech: string[]
}

const HIGHLIGHTS_SHOWN = 3
const TECH_SHOWN = 8

/** Newest job first. */
export const JOBS: readonly JobView[] = [...experiences]
  .sort((a, b) => b.duration.start.localeCompare(a.duration.start))
  .map((job) => ({
    id: job.id,
    role: job.role,
    company: job.company,
    from: monthYear(job.duration.start),
    to: job.duration.end ? monthYear(job.duration.end) : "",
    isCurrent: job.duration.current,
    location: job.location,
    description: job.description,
    highlights: (job.highlights ?? []).slice(0, HIGHLIGHTS_SHOWN),
    tech: job.technologies.slice(0, TECH_SHOWN),
  }))

export const CERTIFICATIONS = certifications.map((cert) => ({
  id: cert.id,
  name: cert.name,
  detail: `${cert.issuer}, ${cert.date}`,
  verifyUrl: cert.verifyUrl,
}))

export const EDUCATION = personalInfo.education.map((entry) => ({
  degree: entry.degree,
  detail: `${entry.institution}, ${entry.location} · ${entry.year.replace("-", " to ")}`,
}))

/* ---------- skills ---------- */

/** Every skill category in the data, in the order shown. `wide` cards span two columns. */
const SKILL_GROUP_ORDER: ReadonlyArray<readonly [TechnicalSkill["category"], label: string, wide: boolean]> = [
  ["backend", "Backend", true],
  ["frontend", "Frontend", false],
  ["database", "Databases", true],
  ["cloud", "Cloud", false],
  ["devops", "DevOps", false],
  ["ai", "AI", false],
  ["mobile", "Mobile", false],
  ["other", "Ways of working", false],
]

const yearsLabel = (years: number): string => (years >= 1 ? `${oneDecimal(years)} yrs` : "under 1 yr")

export const SKILL_GROUPS = SKILL_GROUP_ORDER.map(([category, label, wide]) => ({
  category,
  label,
  wide,
  skills: technicalSkills
    .filter((skill) => skill.category === category)
    .sort((a, b) => b.yearsExperience - a.yearsExperience)
    .map((skill) => ({ name: skill.name, years: yearsLabel(skill.yearsExperience) })),
})).filter((group) => group.skills.length > 0)

/* ---------- projects ---------- */

const PROJECT_KINDS: Record<Project["category"], string> = {
  "ai-platform": "AI product",
  "web-app": "Web app",
  "mobile-app": "Mobile app",
  api: "API",
  ml: "Chatbot",
  library: "Library",
  devops: "DevOps",
}

const LINK_LABELS: ReadonlyArray<readonly [key: keyof Project["links"], label: string]> = [
  ["live", "Open the site"],
  ["github", "Source on GitHub"],
  ["caseStudy", "Read the write-up"],
  ["npm", "npm package"],
]

export interface ProjectView {
  id: string
  kind: string
  title: string
  subtitle: string
  elevator: string
  summary: string
  metrics: Array<{ label: string; value: string }>
  features: string[]
  tech: string[]
  links: Array<{ label: string; url: string; primary: boolean }>
}

const METRICS_SHOWN = 4
const FEATURES_SHOWN = 3
const PROJECT_TECH_SHOWN = 7

export const PROJECTS: readonly ProjectView[] = projects.map((project) => ({
  id: project.id,
  kind: PROJECT_KINDS[project.category],
  title: project.title,
  subtitle: project.subtitle,
  elevator: `${project.description.elevator}.`,
  summary: project.description.summary,
  metrics: project.metrics.slice(0, METRICS_SHOWN).map((metric) => ({ label: metric.label, value: metric.value })),
  features: project.features.slice(0, FEATURES_SHOWN).map((feature) => feature.title),
  tech: project.techStack.slice(0, PROJECT_TECH_SHOWN),
  links: LINK_LABELS.flatMap(([key, label]) => {
    const url = project.links[key]
    return url ? [{ label, url, primary: key === "live" }] : []
  }),
}))

/* ---------- travel ---------- */

export const TRAVEL = {
  visited: getVisitedPlaces().map((place) => place.location),
  planned: getDreamDestinations().map((place) => place.location),
  goals: bucketList.map((goal) => ({ id: goal.id, title: goal.title, done: goal.completed })),
  journalUrl: "https://travel.nakuljhunjhunwala.in",
} as const
