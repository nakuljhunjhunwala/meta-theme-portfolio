import type { Experience } from "@/constants/portfolio"

/**
 * The journey level: types, layout constants and the pure functions that turn
 * resume data into a side-scrolling world.
 *
 * World coordinates: x grows to the right, y = 0 is the top of the ground and
 * negative y is up. Everything is in "logical pixels" (see VIEW_HEIGHT).
 */

/** The canvas always shows this many logical pixels vertically, on every screen. */
export const VIEW_HEIGHT = 540
/** Screen y of the ground line. Higher on mobile, where the bottom nav and touch buttons sit. */
export const GROUND_Y_DESKTOP = 430
export const GROUND_Y_MOBILE = 350

export const PLAYER_START_X = 140
export const FIRST_STOP_X = 560
export const STOP_SPACING = 760
/** Room after the final stop so the camera can centre on it. */
export const WORLD_END_PADDING = 460

export const PLATFORM_THICKNESS = 12
export const SPRING_WIDTH = 30
export const SPRING_HEIGHT = 14
export const COIN_SIZE = 14

/** Half-width of the area around a stop that is kept clear of scenery. */
const STOP_CLEARANCE = 150

export type StopKind = "experience" | "education"

export interface EducationEntry {
  degree: string
  institution: string
  year: string
  location: string
  honors?: string
}

/** One stop on the timeline: a job or a school, with everything the info card shows. */
export interface TimelineLocation {
  id: string
  type: StopKind
  title: string
  subtitle: string
  description: string
  startDate: string
  endDate: string
  location: string
  achievements: string[]
  technologies: string[]
  isCurrent: boolean
  /** Short label painted on the building's sign. */
  shortName: string
  year: string
  worldX: number
}

/** A one-way platform: solid from above, passable from below and the sides. */
export interface Platform {
  x: number
  y: number
  width: number
}

export interface Coin {
  x: number
  y: number
}

export interface Spring {
  x: number
}

export type PropKind = "tree" | "pine" | "bush" | "lamp"

export interface Prop {
  kind: PropKind
  x: number
  /** 0..1, used to vary size and colour so repeated props do not look copy-pasted. */
  variant: number
}

export interface Level {
  width: number
  locations: TimelineLocation[]
  finaleX: number
  platforms: Platform[]
  coins: Coin[]
  springs: Spring[]
  props: Prop[]
}

type UnplacedLocation = Omit<TimelineLocation, "worldX">

const SIGN_MAX_CHARS = 13

/** "Bachelor of Computer Applications" -> "BCA", "HSC - Commerce" -> "HSC", "Litera (formerly X)" -> "LITERA". */
function toShortName(name: string): string {
  const main = name.split(/\s+[-(]/)[0].trim()
  if (main.length <= SIGN_MAX_CHARS) return main.toUpperCase()
  const initials = main
    .split(/\s+/)
    .filter((word) => /^[A-Z]/.test(word))
    .map((word) => word[0])
    .join("")
  return initials.length >= 2 ? initials : main.slice(0, SIGN_MAX_CHARS).toUpperCase()
}

/** Months since year 0, so "2021-02" and "2018" sort on the same scale. */
function toMonthIndex(date: string): number {
  const [year, month = "1"] = date.split("-")
  return Number(year) * 12 + (Number(month) - 1)
}

function describeEducation(degree: string): string {
  if (degree.includes("Computer")) {
    return "Focused on software development, programming fundamentals, and computer science principles."
  }
  if (degree.includes("Commerce")) {
    return "Studied business fundamentals, commerce principles, and analytical thinking."
  }
  return "Built strong foundational knowledge and critical thinking skills."
}

function experienceToLocation(exp: Experience): UnplacedLocation {
  return {
    id: exp.id,
    type: "experience",
    title: exp.role,
    subtitle: exp.company,
    description: exp.description,
    startDate: exp.duration.start,
    endDate: exp.duration.current ? "Present" : (exp.duration.end ?? ""),
    location: exp.location,
    achievements: exp.achievements,
    technologies: exp.technologies,
    isCurrent: exp.duration.current,
    shortName: toShortName(exp.company),
    year: exp.duration.start.split("-")[0],
  }
}

function educationToLocation(edu: EducationEntry, index: number): UnplacedLocation {
  const [startYear, endYear = startYear] = edu.year.split("-")
  return {
    id: `edu-${index}`,
    type: "education",
    title: edu.degree,
    subtitle: edu.institution,
    description: describeEducation(edu.degree),
    startDate: startYear,
    endDate: endYear,
    location: edu.location,
    achievements: edu.honors ? [edu.honors] : [],
    technologies: [],
    isCurrent: false,
    shortName: toShortName(edu.degree),
    year: startYear,
  }
}

/**
 * Builds the timeline in true chronological order. Positions are assigned
 * after sorting, so walking right always means moving forward in time.
 */
export function buildTimeline(
  experiences: readonly Experience[],
  education: readonly EducationEntry[]
): TimelineLocation[] {
  const unplaced = [...experiences.map(experienceToLocation), ...education.map(educationToLocation)]
  return unplaced
    .sort((a, b) => toMonthIndex(a.startDate) - toMonthIndex(b.startDate))
    .map((location, index) => ({ ...location, worldX: FIRST_STOP_X + index * STOP_SPACING }))
}

/** Small deterministic random generator, so the scenery is identical on every visit. */
function createRandom(seed: number): () => number {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Coins in an arch whose ends sit at `baseY` and whose middle is `rise` higher. */
function coinArc(centerX: number, baseY: number, count: number, spread: number, rise: number): Coin[] {
  return Array.from({ length: count }, (_, i) => {
    const t = count === 1 ? 0.5 : i / (count - 1)
    return { x: centerX + (t - 0.5) * spread, y: baseY - Math.sin(t * Math.PI) * rise }
  })
}

interface Segment {
  platforms: Platform[]
  coins: Coin[]
  springs: Spring[]
}

/** One platform to hop on, with an arc of coins over it. */
function arcSegment(midX: number): Segment {
  return {
    platforms: [{ x: midX - 56, y: -74, width: 112 }],
    coins: [...coinArc(midX, -104, 5, 150, 44), ...coinArc(midX - 190, -26, 3, 64, 0)],
    springs: [],
  }
}

/** Two steps up, each within a normal jump of the previous one. */
function stairsSegment(midX: number): Segment {
  return {
    platforms: [
      { x: midX - 150, y: -70, width: 96 },
      { x: midX + 10, y: -138, width: 110 },
    ],
    coins: [...coinArc(midX - 102, -100, 3, 56, 10), ...coinArc(midX + 65, -170, 4, 78, 14)],
    springs: [],
  }
}

/** A spring pad that launches the player to coins a normal jump cannot reach. */
function springSegment(midX: number): Segment {
  return {
    platforms: [{ x: midX + 70, y: -176, width: 100 }],
    coins: [...coinArc(midX, -150, 5, 70, 110), ...coinArc(midX + 120, -206, 3, 56, 8)],
    springs: [{ x: midX }],
  }
}

const SEGMENT_BUILDERS = [arcSegment, springSegment, stairsSegment]

/** Margin kept between scenery and anything the player interacts with. */
const PROP_MARGIN = 26

function buildProps(level: Level, stopXs: readonly number[]): Prop[] {
  const random = createRandom(2021)
  const props: Prop[] = []
  const isNearStop = (x: number) => stopXs.some((stopX) => Math.abs(x - stopX) < STOP_CLEARANCE)
  // Tall scenery would poke through a platform above it, and anything on a spring would hide it.
  const isUnderPlatform = (x: number) =>
    level.platforms.some((p) => x > p.x - PROP_MARGIN && x < p.x + p.width + PROP_MARGIN)
  const isOnSpring = (x: number) => level.springs.some((spring) => Math.abs(x - spring.x) < SPRING_WIDTH + PROP_MARGIN)

  for (let x = 40; x < level.width; x += 70 + random() * 110) {
    const roll = random()
    const variant = random()
    const kind: PropKind = roll < 0.3 ? "tree" : roll < 0.5 ? "pine" : roll < 0.85 ? "bush" : "lamp"
    if (isNearStop(x) || isOnSpring(x)) continue
    if (kind !== "bush" && isUnderPlatform(x)) continue
    props.push({ kind, x: Math.round(x), variant })
  }
  return props
}

/** Lays out stops, platforms, coins, springs and scenery. The world width follows the number of stops. */
export function buildLevel(locations: TimelineLocation[]): Level {
  const finaleX = FIRST_STOP_X + locations.length * STOP_SPACING
  const stopXs = [...locations.map((location) => location.worldX), finaleX]

  // A few easy coins right at the start teach "walk into the shiny things".
  const level: Level = {
    width: finaleX + WORLD_END_PADDING,
    locations,
    finaleX,
    platforms: [],
    coins: coinArc((PLAYER_START_X + FIRST_STOP_X) / 2 + 20, -26, 4, 110, 0),
    springs: [],
    props: [],
  }

  for (let i = 0; i < stopXs.length - 1; i++) {
    const segment = SEGMENT_BUILDERS[i % SEGMENT_BUILDERS.length]((stopXs[i] + stopXs[i + 1]) / 2)
    level.platforms.push(...segment.platforms)
    level.coins.push(...segment.coins)
    level.springs.push(...segment.springs)
  }

  level.props = buildProps(level, stopXs)
  return level
}
