/**
 * Pure selectors that shape the site's shared data (constants/portfolio.ts and
 * constants/personal.ts) for the Arcade theme. Every number the theme shows is
 * derived here from those constants; nothing is hard-coded.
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
import { bucketList, getBucketListStats, getDreamDestinations, getVisitedPlaces } from "@/constants/personal"
import { CARTRIDGE_LOOKS, FALLBACK_CARTRIDGE_LOOK } from "./cartridgeArt"

/* ---------- small helpers ---------- */

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
const COUNT_WORDS = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"]

/** Accepts "YYYY-MM" or "YYYY-MM-DD" and returns the first day of that month. */
function toMonth(value: string): Date {
  const [year, month] = value.split("-").map(Number)
  return new Date(year, (month || 1) - 1, 1)
}

const monthsBetween = (from: Date, to: Date): number =>
  (to.getFullYear() - from.getFullYear()) * 12 + (to.getMonth() - from.getMonth())

const yearOf = (value: string): number => toMonth(value).getFullYear()
const cityOf = (location: string): string => location.split(",")[0]
/** "Four" for 4; falls back to digits for large counts. */
export const countWord = (count: number): string => COUNT_WORDS[count] ?? String(count)

export const pad2 = (value: number): string => String(value).padStart(2, "0")

export function formatMonth(value: string): string {
  const date = toMonth(value)
  return `${MONTH_NAMES[date.getMonth()]} ${date.getFullYear()}`
}

/* ---------- experience ---------- */

const MAX_ACHIEVEMENTS = 5
const MAX_JOB_TOOLS = 12

export interface ArcadeLink {
  label: string
  url: string
}

export interface ArcadeJob {
  id: string
  company: string
  /** Company name without any "(formerly ...)" suffix. */
  shortName: string
  role: string
  start: string
  end: string | null
  months: number
  location: string
  description: string
  achievements: string[]
  tools: string[]
  /** Client products named in the job's responsibilities, e.g. "Brain (school management): ...". */
  products: string[]
  certifications: ArcadeLink[]
  certificationYear: string | null
}

const SORTED_EXPERIENCES = [...experiences].sort((a, b) => a.duration.start.localeCompare(b.duration.start))

/** Certifications earned during a job: each one belongs to the latest job that had started by its year. */
function certificationsDuring(jobId: string): typeof certifications {
  return certifications.filter((cert) => {
    const year = Number(cert.date.slice(0, 4))
    const held = SORTED_EXPERIENCES.filter((job) => yearOf(job.duration.start) <= year)
    return held[held.length - 1]?.id === jobId
  })
}

/** Jobs oldest first, the order the timeline is drawn in. */
export const JOBS: readonly ArcadeJob[] = SORTED_EXPERIENCES.map((job) => {
    const end = job.duration.end ?? null
    const earned = certificationsDuring(job.id)
    return {
      id: job.id,
      company: job.company,
      shortName: job.company.split(" (")[0],
      role: job.role,
      start: job.duration.start,
      end,
      months: monthsBetween(toMonth(job.duration.start), end ? toMonth(end) : new Date()),
      location: job.location,
      description: job.description,
      achievements: job.achievements.slice(0, MAX_ACHIEVEMENTS),
      tools: job.technologies.slice(0, MAX_JOB_TOOLS),
      products: job.responsibilities.flatMap((line) => /^([^:(]+) \([^)]*\):/.exec(line)?.[1] ?? []),
      certifications: earned.flatMap((cert) =>
        cert.verifyUrl ? [{ label: cert.name.replace(`${cert.issuer} `, ""), url: cert.verifyUrl }] : [],
      ),
      certificationYear: earned[0]?.date.slice(0, 4) ?? null,
    }
  })

const FIRST_JOB = JOBS[0]
const CURRENT_JOB = JOBS[JOBS.length - 1]
export const CURRENT_JOB_INDEX = JOBS.length - 1

const [SCHOOL] = personalInfo.education
export const EDUCATION = {
  label: `Before work, ${SCHOOL.year.replace("-", " to ")}`,
  text: `${SCHOOL.degree}, ${SCHOOL.institution}, ${cityOf(SCHOOL.location)}.`,
}

/* ---------- skills ---------- */

/** Squares in a skill's meter; one is filled per year of use. */
export const PIP_COUNT = 6
const SKILL_GROUP_ORDER: ReadonlyArray<[TechnicalSkill["category"], string]> = [
  ["frontend", "Frontend"],
  ["mobile", "Mobile"],
  ["backend", "Backend"],
  ["database", "Database"],
  ["cloud", "Cloud"],
  ["devops", "DevOps"],
  ["ai", "AI"],
  ["other", "Ways of working"],
]

export interface ArcadeSkill {
  name: string
  /** Whole years of real use, at least one. */
  years: number
  /** Filled squares shown, capped at PIP_COUNT. */
  pips: number
}

export interface ArcadeSkillGroup {
  label: string
  skills: ArcadeSkill[]
}

export const SKILL_GROUPS: readonly ArcadeSkillGroup[] = SKILL_GROUP_ORDER.map(([category, label]) => ({
  label,
  skills: technicalSkills
    .filter((skill) => skill.category === category)
    .sort((a, b) => a.startedUsing.localeCompare(b.startedUsing))
    .map((skill) => {
      const years = Math.max(1, Math.floor(monthsBetween(toMonth(skill.startedUsing), new Date()) / 12))
      return { name: skill.name, years, pips: Math.min(PIP_COUNT, years) }
    }),
})).filter((group) => group.skills.length > 0)

/* ---------- projects (cartridges) ---------- */

const MAX_FEATURES = 6
const MAX_PROJECT_TOOLS = 12
const CATEGORY_CODES: Record<Project["category"], string> = {
  "ai-platform": "AI",
  "web-app": "WEB",
  "mobile-app": "APP",
  api: "API",
  library: "LIB",
  ml: "ML",
  devops: "OPS",
}
const LINK_LABELS: ReadonlyArray<[keyof Project["links"], string]> = [
  ["live", "Live site"],
  ["github", "Source"],
  ["npm", "npm"],
]

export interface ArcadeCartridge {
  id: string
  title: string
  shortTitle: string
  subtitle: string
  pitch: string
  /** Short category code printed on the label, e.g. "AI". */
  category: string
  start: string
  year: number
  /** Printed on the label, e.g. "NJ-2410". */
  serial: string
  solo: boolean
  metrics: Array<{ label: string; value: string }>
  features: string[]
  tools: string[]
  links: ArcadeLink[]
  quote: { text: string; source: string } | null
  /** Label look: short code, colour (null uses the theme accent) and 16x16 art. */
  code: string
  hue: string | null
  art: readonly string[]
}

export const CARTRIDGES: readonly ArcadeCartridge[] = projects.map((project) => {
  const look = CARTRIDGE_LOOKS[project.id] ?? FALLBACK_CARTRIDGE_LOOK
  const start = toMonth(project.timeline.start)
  return {
    id: project.id,
    title: project.title,
    shortTitle: project.title.split(" - ")[0],
    subtitle: project.subtitle,
    pitch: project.description.elevator,
    category: CATEGORY_CODES[project.category],
    start: project.timeline.start,
    year: start.getFullYear(),
    serial: `NJ-${String(start.getFullYear()).slice(2)}${pad2(start.getMonth() + 1)}`,
    solo: project.team?.size === 1,
    metrics: project.metrics.map(({ label, value }) => ({ label, value })),
    features: project.features.slice(0, MAX_FEATURES).map((feature) => feature.title),
    tools: project.techStack.slice(0, MAX_PROJECT_TOOLS),
    links: LINK_LABELS.flatMap(([key, label]) => {
      const url = project.links[key]
      return url ? [{ label, url }] : []
    }),
    quote: project.testimonial
      ? { text: project.testimonial.text, source: `${project.testimonial.author}, ${project.testimonial.role}` }
      : null,
    code: look.code ?? project.title.slice(0, 3).toUpperCase(),
    hue: look.hue,
    art: look.art,
  }
})

/** The cartridge in the slot when the theme opens: this very site, if it is listed. */
export const DEFAULT_CARTRIDGE_ID = (CARTRIDGES.find((cart) => cart.id === "meta-portfolio-website") ?? CARTRIDGES[0]).id

export const cartridgeById = (id: string): ArcadeCartridge => CARTRIDGES.find((cart) => cart.id === id) ?? CARTRIDGES[0]

/* ---------- travel and goals ---------- */

const GOALS_SHOWN = 7
export const GOAL_STATS = getBucketListStats()

export const TRAVEL = {
  visited: getVisitedPlaces().map((place) => place.location),
  wishlist: getDreamDestinations().map((place) => place.location),
  goals: bucketList.slice(0, GOALS_SHOWN).map((goal) => ({ id: goal.id, title: goal.title, done: goal.completed })),
  goalsLabel: `Goals · ${GOAL_STATS.completed} of ${GOAL_STATS.total} done, ${Math.min(GOALS_SHOWN, GOAL_STATS.total)} shown`,
  mapUrl: "https://travel.nakuljhunjhunwala.in",
}

/* ---------- profile ---------- */

/** Years of professional experience, to one decimal place. */
export const EXPERIENCE_YEARS = totalExperience().toFixed(1)
export const SKILL_COUNT = technicalSkills.length
const CERT_ISSUER = certifications[0]?.issuer ?? ""

export const PROFILE = {
  name: personalInfo.name,
  firstName: personalInfo.name.split(" ")[0],
  initials: personalInfo.name
    .split(" ")
    .map((word) => word[0])
    .join(""),
  headline: personalInfo.title.replace(" | ", ", "),
  heroLine: "Senior Full-Stack Engineer building custom AI workflows.",
  bio: personalInfo.bio.short,
  openToWork: personalInfo.availability.status === "available",
  openLabel: "Open to AI and full-stack roles",
  resumeUrl: personalInfo.resumeUrl,
  resumeFileName: `${personalInfo.name.replace(/ /g, "_")}_Resume.pdf`,
  heroFacts: [
    { label: "Experience", value: `${EXPERIENCE_YEARS} years` },
    { label: "Based in", value: personalInfo.location },
    { label: "Certified", value: `${CERT_ISSUER} ×${certifications.length}` },
    { label: "Status", value: personalInfo.availability.status === "available" ? "Open to roles" : personalInfo.availability.status },
  ],
  aboutRows: [
    { label: "Experience", value: `${EXPERIENCE_YEARS} years, since ${formatMonth(FIRST_JOB.start)}` },
    { label: "Based in", value: personalInfo.location },
    { label: "Languages", value: personalInfo.languages.map((entry) => entry.language).join(", ") },
    { label: "Certified", value: `${CERT_ISSUER}, ${certifications.length} certifications` },
    { label: "Current job", value: `${CURRENT_JOB.role} at ${CURRENT_JOB.company}` },
  ],
  stats: [
    { value: EXPERIENCE_YEARS, label: "years shipping production software" },
    { value: String(JOBS.length), label: `companies, ${cityOf(FIRST_JOB.location)} to ${cityOf(CURRENT_JOB.location)}` },
    { value: String(CARTRIDGES.length), label: "projects you can load as cartridges" },
    { value: String(SKILL_COUNT), label: `skills across ${SKILL_GROUPS.length} groups` },
  ],
}

/* ---------- contact ---------- */

const socialUrl = (platform: string): string =>
  personalInfo.socialLinks.find((link) => link.platform === platform)?.url ?? personalInfo.website

/** The note that is pre-filled into email and WhatsApp. */
export function contactMessage(initials: string): string {
  const intro = initials ? `Hi ${PROFILE.firstName}, this is ${initials}.` : `Hi ${PROFILE.firstName}.`
  return `${intro} I saw your portfolio and would like to talk.`
}

export interface ContactLinks {
  email: string
  whatsapp: string
  linkedin: string
  github: string
}

export function contactLinks(initials: string): ContactLinks {
  const message = encodeURIComponent(contactMessage(initials))
  const subject = encodeURIComponent(`Hi ${PROFILE.firstName}, let's talk`)
  return {
    email: `mailto:${personalInfo.email}?subject=${subject}&body=${message}`,
    whatsapp: `https://wa.me/91${personalInfo.whatsappNumber}?text=${message}`,
    linkedin: socialUrl("LinkedIn"),
    github: socialUrl("GitHub"),
  }
}
