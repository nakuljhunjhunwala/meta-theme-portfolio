/**
 * The "files" of the VS Code theme. Each one is a section of the portfolio, shown as a
 * readable Markdown preview. The list is flat on purpose: nothing is hidden in folders.
 */
import { JOBS, PROJECTS, SKILL_GROUPS } from "../shared/content"

export const FILES = [
  { id: "about", name: "README.md", label: "About" },
  { id: "experience", name: "experience.md", label: "Experience" },
  { id: "skills", name: "skills.md", label: "Skills" },
  { id: "projects", name: "projects.md", label: "Projects" },
  { id: "travel", name: "travel.md", label: "Travel" },
  { id: "contact", name: "contact.md", label: "Contact" },
] as const

export type FileId = (typeof FILES)[number]["id"]
export type PortfolioFile = (typeof FILES)[number]

export const DEFAULT_FILE: FileId = "about"

export const isFileId = (value: string): value is FileId => FILES.some((file) => file.id === value)

/** The id of a heading inside a file, so the outline can scroll to it: "experience-comet-chat". */
export function anchor(file: FileId, heading: string): string {
  const slug = heading
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
  return `${file}-${slug}`
}

/** The headings of each file, in order. Shown under "Outline" in the side bar. */
export const OUTLINES: Record<FileId, readonly string[]> = {
  about: ["About me", "Quick facts"],
  experience: [...JOBS.map((job) => job.company), "Certifications", "Education"],
  skills: SKILL_GROUPS.map((group) => group.label),
  projects: PROJECTS.map((project) => project.title),
  travel: ["Places visited", "On the list", "Bucket list"],
  contact: ["Get in touch"],
}
