/** The seven sections of the Arcade theme, in order, with their copy. Counts come from data.ts. */
import { personalInfo } from "@/constants/portfolio"
import { CARTRIDGES, countWord, EXPERIENCE_YEARS, GOAL_STATS, JOBS, SKILL_COUNT, SKILL_GROUPS, TRAVEL } from "./data"
import { ARCADE_GAMES } from "./games"

export const SECTION_IDS = ["about", "experience", "skills", "projects", "travel", "games", "contact"] as const
export type SectionId = (typeof SECTION_IDS)[number]

export interface ArcadeSection {
  id: SectionId
  /** Arcade-flavoured tag above the heading. */
  tag: string
  title: string
  /** Shorter title for the top bar. */
  navLabel: string
  /** One line for the section list. */
  summary: string
  lede: string
  /** Replaces `lede` in Speed run, where the layout differs. */
  speedRunLede?: string
}

const FIRST_YEAR = JOBS[0].start.slice(0, 4)
const JOBS_SINCE = `${countWord(JOBS.length)} jobs since ${FIRST_YEAR}`

export const SECTIONS: readonly ArcadeSection[] = [
  {
    id: "about",
    tag: "Player 1",
    title: "About",
    navLabel: "About",
    summary: `${EXPERIENCE_YEARS} years, based in ${personalInfo.location.split(",")[0]}`,
    lede: "Who I am and what I do, on one card.",
  },
  {
    id: "experience",
    tag: "Campaign",
    title: "Experience",
    navLabel: "Experience",
    summary: `${JOBS.length} jobs, ${FIRST_YEAR} to now`,
    lede: `${JOBS_SINCE}. Pick one to see what I did there.`,
    speedRunLede: `${JOBS_SINCE}, newest first.`,
  },
  {
    id: "skills",
    tag: "Abilities",
    title: "Skills",
    navLabel: "Skills",
    summary: `${SKILL_COUNT} skills in ${SKILL_GROUPS.length} categories`,
    lede: `${SKILL_COUNT} skills in ${SKILL_GROUPS.length} groups. Each filled square is one year of real use.`,
  },
  {
    id: "projects",
    tag: "Cartridges",
    title: "Projects",
    navLabel: "Projects",
    summary: `${CARTRIDGES.length} projects`,
    lede: `${countWord(CARTRIDGES.length)} projects. Pick a cartridge to load its details.`,
  },
  {
    id: "travel",
    tag: "Side quests",
    title: "Travel and goals",
    navLabel: "Travel",
    summary: `${TRAVEL.visited.length} places visited, ${GOAL_STATS.total} goals`,
    lede: "Life outside work: places I have been and goals still open.",
  },
  {
    id: "games",
    tag: "Bonus room",
    title: "Games",
    navLabel: "Games",
    summary: `${ARCADE_GAMES.length} games`,
    lede: "Take a break. Pick a console and play.",
  },
  {
    id: "contact",
    tag: "Enter your initials",
    title: "Contact",
    navLabel: "Contact",
    summary: "Email, WhatsApp, LinkedIn, resume",
    lede: "The quickest ways to reach me.",
  },
]

export const GAMES_SECTION_INDEX = SECTION_IDS.indexOf("games")

/** Index of the section named in a URL hash such as "#skills", or -1. */
export const sectionIndexFromHash = (hash: string): number => SECTION_IDS.indexOf(hash.replace("#", "") as SectionId)
