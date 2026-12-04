import { FLOATING_TEXT_SECONDS, rocketAltitude } from "./simulation"
import type { JourneyState, Player } from "./simulation"
import { COIN_SIZE, PLATFORM_THICKNESS, SPRING_HEIGHT, SPRING_WIDTH } from "./world"
import type { Level, Prop, TimelineLocation } from "./world"

/**
 * All canvas drawing for the journey. Nothing here changes game state.
 *
 * Everything is built from filled rectangles so it reads as pixel art at any
 * size. `renderFrame` expects the context to be scaled so that one unit is one
 * logical pixel, and it only draws what is inside the view.
 */

/** The visible area, in logical pixels. */
export interface View {
  width: number
  height: number
  /** Screen y of the top of the ground. */
  groundY: number
  /** Device pixels per logical pixel. */
  pixelScale: number
}

export interface RenderOptions {
  /** CSS font-family of the pixel font, read from the page. */
  fontFamily: string
  reducedMotion: boolean
}

type Ctx = CanvasRenderingContext2D
type Rgb = readonly [number, number, number]

function rect(ctx: Ctx, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color
  ctx.fillRect(x, y, w, h)
}

const clamp01 = (value: number) => Math.min(1, Math.max(0, value))
const mod = (value: number, period: number) => ((value % period) + period) % period

function mix(a: Rgb, b: Rgb, t: number): Rgb {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
}

const css = (color: Rgb, alpha = 1) =>
  `rgba(${Math.round(color[0])},${Math.round(color[1])},${Math.round(color[2])},${alpha})`

/** A filled circle made of horizontal slabs, so it keeps hard pixel edges. */
function disc(ctx: Ctx, cx: number, cy: number, radius: number, step: number, color: string): void {
  ctx.fillStyle = color
  for (let dy = -radius; dy < radius; dy += step) {
    const mid = dy + step / 2
    const half = Math.round(Math.sqrt(radius * radius - mid * mid) / step) * step
    ctx.fillRect(cx - half, cy + dy, half * 2, step)
  }
}

function label(ctx: Ctx, text: string, x: number, y: number, size: number, color: string, font: string, maxWidth?: number): void {
  ctx.font = `${size}px ${font}`
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  ctx.fillStyle = color
  ctx.fillText(text, x, y, maxWidth)
}

// ---------------------------------------------------------------------------
// Time of day: the sky shifts from dawn to day to a golden evening as the
// player travels from the first stop to the last.
// ---------------------------------------------------------------------------

interface DayPalette {
  skyTop: Rgb
  skyBottom: Rgb
  sun: Rgb
  mountain: Rgb
  hill: Rgb
  /** Colour washed over the whole scene, with its strength in `tintAlpha`. */
  tint: Rgb
  tintAlpha: number
}

const DAWN: DayPalette = {
  skyTop: [58, 56, 138],
  skyBottom: [255, 184, 150],
  sun: [255, 214, 165],
  mountain: [128, 116, 178],
  hill: [86, 150, 122],
  tint: [255, 120, 150],
  tintAlpha: 0.1,
}

const DAY: DayPalette = {
  skyTop: [44, 132, 226],
  skyBottom: [198, 236, 255],
  sun: [255, 246, 196],
  mountain: [122, 160, 208],
  hill: [92, 178, 104],
  tint: [255, 255, 255],
  tintAlpha: 0,
}

const EVENING: DayPalette = {
  skyTop: [70, 50, 118],
  skyBottom: [255, 176, 88],
  sun: [255, 150, 64],
  mountain: [150, 104, 150],
  hill: [112, 142, 84],
  tint: [255, 140, 50],
  tintAlpha: 0.12,
}

function mixPalette(a: DayPalette, b: DayPalette, t: number): DayPalette {
  return {
    skyTop: mix(a.skyTop, b.skyTop, t),
    skyBottom: mix(a.skyBottom, b.skyBottom, t),
    sun: mix(a.sun, b.sun, t),
    mountain: mix(a.mountain, b.mountain, t),
    hill: mix(a.hill, b.hill, t),
    tint: mix(a.tint, b.tint, t),
    tintAlpha: a.tintAlpha + (b.tintAlpha - a.tintAlpha) * t,
  }
}

/** `progress` is 0 at the start of the world and 1 at the end. Full daylight holds through the middle. */
function paletteAt(progress: number): DayPalette {
  if (progress < 0.35) return mixPalette(DAWN, DAY, progress / 0.35)
  if (progress < 0.62) return DAY
  return mixPalette(DAY, EVENING, (progress - 0.62) / 0.38)
}

// ---------------------------------------------------------------------------
// Background layers. Each repeats every `period` pixels and scrolls at a
// fraction of the camera speed, which is what creates the sense of depth.
// ---------------------------------------------------------------------------

/** Calls `draw` with the screen x of every on-screen copy of an item in a repeating layer. */
function forEachRepeat(itemX: number, itemWidth: number, scroll: number, period: number, viewWidth: number, draw: (screenX: number) => void): void {
  for (let x = mod(itemX - scroll, period) - period; x < viewWidth; x += period) {
    if (x + itemWidth > 0) draw(x)
  }
}

function drawSky(ctx: Ctx, view: View, palette: DayPalette, progress: number): void {
  const gradient = ctx.createLinearGradient(0, 0, 0, view.groundY)
  gradient.addColorStop(0, css(palette.skyTop))
  gradient.addColorStop(1, css(palette.skyBottom))
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, view.width, view.height)

  // The sun rises on the left, peaks mid-journey and sinks on the right.
  const sunX = Math.round(view.width * (0.14 + 0.72 * progress))
  const sunY = Math.round(view.groundY - 70 - Math.sin(progress * Math.PI) * (view.groundY - 190))
  disc(ctx, sunX, sunY, 52, 4, css(palette.sun, 0.16))
  disc(ctx, sunX, sunY, 40, 4, css(palette.sun, 0.28))
  disc(ctx, sunX, sunY, 28, 4, css(palette.sun))
}

interface Cloud {
  x: number
  y: number
  width: number
}

const CLOUD_PERIOD = 1100
const CLOUD_PARALLAX = 0.1
const CLOUD_DRIFT_SPEED = 7
const CLOUDS: readonly Cloud[] = [
  { x: 60, y: 96, width: 96 },
  { x: 300, y: 150, width: 64 },
  { x: 520, y: 84, width: 120 },
  { x: 790, y: 172, width: 72 },
  { x: 960, y: 118, width: 88 },
]

function drawCloud(ctx: Ctx, x: number, y: number, width: number): void {
  const unit = width / 8
  rect(ctx, x, y + unit * 2, width, unit * 2, "rgba(214,232,255,0.85)")
  rect(ctx, x, y + unit, width, unit * 2, "rgba(255,255,255,0.92)")
  rect(ctx, x + unit, y, unit * 3, unit, "rgba(255,255,255,0.92)")
  rect(ctx, x + unit * 5, y + unit * 0.4, unit * 2, unit * 0.6, "rgba(255,255,255,0.92)")
  rect(ctx, x + unit, y + unit * 4, width - unit * 2, unit * 0.6, "rgba(214,232,255,0.85)")
}

function drawClouds(ctx: Ctx, view: View, cameraX: number, time: number, reducedMotion: boolean): void {
  const scroll = cameraX * CLOUD_PARALLAX + (reducedMotion ? 0 : time * CLOUD_DRIFT_SPEED)
  // On short (mobile) views the clouds squeeze up so they stay in the sky.
  const squeeze = view.groundY / 430
  for (const cloud of CLOUDS) {
    forEachRepeat(cloud.x, cloud.width, scroll, CLOUD_PERIOD, view.width, (x) =>
      drawCloud(ctx, Math.round(x), Math.round(cloud.y * squeeze), cloud.width)
    )
  }
}

interface Peak {
  x: number
  width: number
  height: number
}

const MOUNTAIN_PERIOD = 860
const MOUNTAIN_PARALLAX = 0.06
const MOUNTAIN_STEP = 8
const MOUNTAINS: readonly Peak[] = [
  { x: 0, width: 300, height: 170 },
  { x: 210, width: 240, height: 120 },
  { x: 420, width: 340, height: 210 },
  { x: 690, width: 250, height: 140 },
]

function drawMountain(ctx: Ctx, x: number, baseY: number, peak: Peak, color: Rgb): void {
  const snowLine = peak.height * 0.72
  for (let rise = 0; rise < peak.height; rise += MOUNTAIN_STEP) {
    const half = Math.round(((peak.width / 2) * (1 - rise / peak.height)) / MOUNTAIN_STEP) * MOUNTAIN_STEP
    const y = baseY - rise - MOUNTAIN_STEP
    const centerX = x + peak.width / 2
    rect(ctx, centerX - half, y, half * 2, MOUNTAIN_STEP, css(color))
    // The right-hand face is in shade, which gives the flat triangle some shape.
    rect(ctx, centerX + half * 0.25, y, half * 0.75, MOUNTAIN_STEP, "rgba(20,20,60,0.12)")
    if (rise >= snowLine) rect(ctx, centerX - half, y, half * 1.25, MOUNTAIN_STEP, "rgba(255,255,255,0.8)")
  }
}

function drawMountains(ctx: Ctx, view: View, cameraX: number, color: Rgb): void {
  const scroll = cameraX * MOUNTAIN_PARALLAX
  for (const peak of MOUNTAINS) {
    forEachRepeat(peak.x, peak.width, scroll, MOUNTAIN_PERIOD, view.width, (x) =>
      drawMountain(ctx, Math.round(x), view.groundY, peak, color)
    )
  }
}

const HILL_PERIOD = 700
const HILL_PARALLAX = 0.28
const HILL_STEP = 6
const HILLS: readonly Peak[] = [
  { x: 0, width: 280, height: 66 },
  { x: 230, width: 200, height: 42 },
  { x: 400, width: 320, height: 84 },
  { x: 610, width: 180, height: 48 },
]

function drawHill(ctx: Ctx, x: number, baseY: number, hill: Peak, color: Rgb): void {
  const centerX = x + hill.width / 2
  for (let rise = 0; rise < hill.height; rise += HILL_STEP) {
    const t = (rise + HILL_STEP / 2) / hill.height
    const half = Math.round(((hill.width / 2) * Math.sqrt(1 - t * t)) / HILL_STEP) * HILL_STEP
    rect(ctx, centerX - half, baseY - rise - HILL_STEP, half * 2, HILL_STEP, css(color))
  }
  // A lighter cap suggests sunlight on the crest.
  rect(ctx, centerX - hill.width * 0.2, baseY - hill.height, hill.width * 0.3, HILL_STEP, "rgba(255,255,255,0.18)")
}

function drawHills(ctx: Ctx, view: View, cameraX: number, color: Rgb): void {
  const scroll = cameraX * HILL_PARALLAX
  for (const hill of HILLS) {
    forEachRepeat(hill.x, hill.width, scroll, HILL_PERIOD, view.width, (x) =>
      drawHill(ctx, Math.round(x), view.groundY, hill, color)
    )
  }
}

// ---------------------------------------------------------------------------
// World layer. From here on the context is translated so (0, 0) is world x = 0
// on the ground line, and `left`/`right` are the visible world x range.
// ---------------------------------------------------------------------------

const TILE = 32
const GRASS_DEPTH = 10

function drawGround(ctx: Ctx, left: number, right: number, depth: number): void {
  rect(ctx, left, 0, right - left, GRASS_DEPTH, "#4fb85a")
  rect(ctx, left, 0, right - left, 3, "#7fdc7a")
  rect(ctx, left, GRASS_DEPTH, right - left, 4, "#2f7d3c")
  rect(ctx, left, GRASS_DEPTH + 4, right - left, depth, "#8b5a3c")

  const firstTile = Math.floor(left / TILE)
  const lastTile = Math.ceil(right / TILE)
  for (let tile = firstTile; tile <= lastTile; tile++) {
    const x = tile * TILE
    // Grass blades hanging over the soil edge.
    rect(ctx, x + 4, GRASS_DEPTH, 6, 7, "#4fb85a")
    rect(ctx, x + 20, GRASS_DEPTH, 4, 5, "#4fb85a")

    for (let y = GRASS_DEPTH + 16, row = 0; y < depth; y += 26, row++) {
      // Offsetting alternate rows stops the pebbles lining up into columns.
      const shift = (row + tile) % 2 === 0 ? 0 : 14
      rect(ctx, x + 5 + shift, y, 7, 4, "#74472e")
      rect(ctx, x + 20 - shift * 0.5, y + 12, 4, 4, "#a06c48")
    }
  }
}

function drawTree(ctx: Ctx, prop: Prop): void {
  const height = 46 + Math.round(prop.variant * 5) * 6
  const leaf = prop.variant > 0.5 ? "#3f9b54" : "#4aa85e"
  rect(ctx, prop.x - 4, -height + 20, 8, height - 20, "#7a4a2b")
  rect(ctx, prop.x + 1, -height + 20, 3, height - 20, "#5f3820")
  rect(ctx, prop.x - 22, -height - 4, 44, 26, leaf)
  rect(ctx, prop.x - 16, -height - 16, 32, 12, leaf)
  rect(ctx, prop.x - 28, -height + 4, 56, 12, leaf)
  rect(ctx, prop.x - 14, -height - 12, 12, 6, "#7fd08a")
  rect(ctx, prop.x + 6, -height + 12, 16, 8, "#2f7d45")
}

function drawPine(ctx: Ctx, prop: Prop): void {
  const tiers = 3 + Math.round(prop.variant)
  rect(ctx, prop.x - 3, -14, 6, 14, "#6b4226")
  for (let tier = 0; tier < tiers; tier++) {
    const half = 24 - tier * 5
    const y = -14 - (tier + 1) * 16
    rect(ctx, prop.x - half, y + 8, half * 2, 8, "#2f8056")
    rect(ctx, prop.x - half + 6, y, half * 2 - 12, 8, "#2f8056")
    rect(ctx, prop.x - half + 6, y, 6, 4, "#59b383")
  }
}

function drawBush(ctx: Ctx, prop: Prop): void {
  const width = 30 + Math.round(prop.variant * 3) * 8
  rect(ctx, prop.x - width / 2, -12, width, 12, "#3f9b54")
  rect(ctx, prop.x - width / 2 + 6, -20, width - 12, 8, "#3f9b54")
  rect(ctx, prop.x - width / 2 + 8, -18, 8, 4, "#7fd08a")
  if (prop.variant > 0.4) {
    rect(ctx, prop.x - 4, -10, 4, 4, "#ff6b9d")
    rect(ctx, prop.x + 8, -15, 4, 4, "#ff6b9d")
  }
}

/** `glow` is 0 by day and rises to 1 in the evening, when the lamps come on. */
function drawLamp(ctx: Ctx, prop: Prop, glow: number): void {
  rect(ctx, prop.x - 2, -78, 4, 78, "#39405a")
  rect(ctx, prop.x - 5, -6, 10, 6, "#2a3046")
  rect(ctx, prop.x - 9, -84, 18, 4, "#2a3046")
  rect(ctx, prop.x - 6, -80, 12, 9, glow > 0.05 ? "#ffe9a8" : "#c9d2e4")
  if (glow > 0.05) {
    rect(ctx, prop.x - 18, -92, 36, 34, `rgba(255,224,130,${0.16 * glow})`)
    rect(ctx, prop.x - 30, -104, 60, 58, `rgba(255,224,130,${0.1 * glow})`)
  }
}

function drawProps(ctx: Ctx, props: readonly Prop[], left: number, right: number, lampGlow: number): void {
  for (const prop of props) {
    if (prop.x < left - 40 || prop.x > right + 40) continue
    if (prop.kind === "tree") drawTree(ctx, prop)
    else if (prop.kind === "pine") drawPine(ctx, prop)
    else if (prop.kind === "bush") drawBush(ctx, prop)
    else drawLamp(ctx, prop, lampGlow)
  }
}

// ---------------------------------------------------------------------------
// Timeline stops
// ---------------------------------------------------------------------------

const WINDOW_DARK = "#1b2238"
const WINDOW_LIT = "#ffe28a"
const WINDOW_SCREEN = "#9fe3ff"
const FLAG_RAISE_SECONDS = 0.9
const FLAG_POLE_HEIGHT = 46

/** A pole whose flag climbs to the top once the stop has been visited (`age` >= 0). */
function drawFlagPole(ctx: Ctx, x: number, baseY: number, age: number, time: number, color: string): void {
  rect(ctx, x - 1, baseY - FLAG_POLE_HEIGHT, 3, FLAG_POLE_HEIGHT, "#d7dcea")
  rect(ctx, x - 2, baseY - FLAG_POLE_HEIGHT - 3, 5, 3, "#ffd43b")
  if (age < 0) return

  const raised = clamp01(age / FLAG_RAISE_SECONDS)
  const flagY = baseY - 16 - raised * (FLAG_POLE_HEIGHT - 18)
  for (let strip = 0; strip < 4; strip++) {
    const wave = Math.round(Math.sin(time * 7 + strip * 0.9) * 1.5)
    rect(ctx, x + 2 + strip * 5, flagY + wave, 5, 12, strip % 2 === 0 ? color : "#ffffff")
  }
}

function drawSign(ctx: Ctx, centerX: number, top: number, location: TimelineLocation, font: string): void {
  rect(ctx, centerX - 70, top, 140, 32, "#ffd43b")
  rect(ctx, centerX - 67, top + 3, 134, 26, "#161625")
  label(ctx, location.shortName, centerX, top + 12, 9, "#ffd43b", font, 124)
  label(ctx, location.year, centerX, top + 23, 7, "#ffffff", font, 124)
}

/** One window. `litAge` is how long ago the building lit up; negative means still dark. */
function drawWindow(ctx: Ctx, x: number, y: number, w: number, h: number, litAge: number, delay: number, isScreen: boolean): void {
  const lit = litAge >= delay
  rect(ctx, x - 2, y - 2, w + 4, h + 4, "rgba(0,0,0,0.25)")
  rect(ctx, x, y, w, h, lit ? (isScreen ? WINDOW_SCREEN : WINDOW_LIT) : WINDOW_DARK)
  rect(ctx, x, y, w, 3, lit ? "rgba(255,255,255,0.45)" : "rgba(255,255,255,0.08)")
  rect(ctx, x + w / 2 - 1, y, 2, h, "rgba(0,0,0,0.25)")
}

interface OfficeColors {
  wall: string
  shade: string
  trim: string
}

const OFFICE_COLORS: readonly OfficeColors[] = [
  { wall: "#5b6ee1", shade: "#4958c4", trim: "#333d91" },
  { wall: "#2fa394", shade: "#24877a", trim: "#17594f" },
  { wall: "#d97a52", shade: "#bf6540", trim: "#8a4426" },
  { wall: "#9160ba", shade: "#7a4da1", trim: "#55316f" },
]

const OFFICE_WIDTH = 172
const OFFICE_BASE_HEIGHT = 172
const OFFICE_FLOOR_HEIGHT = 30

/** An office block. `tier` grows with each job, so later offices are taller. */
function drawOffice(ctx: Ctx, location: TimelineLocation, tier: number, litAge: number, time: number, font: string): void {
  const x = location.worldX
  const height = OFFICE_BASE_HEIGHT + tier * OFFICE_FLOOR_HEIGHT
  const half = OFFICE_WIDTH / 2
  const colors = OFFICE_COLORS[tier % OFFICE_COLORS.length]

  rect(ctx, x - half, -height, OFFICE_WIDTH, height, colors.wall)
  rect(ctx, x + half - 14, -height, 14, height, colors.shade)
  rect(ctx, x - half - 5, -height - 8, OFFICE_WIDTH + 10, 8, colors.trim)
  rect(ctx, x - half, -6, OFFICE_WIDTH, 6, colors.trim)

  // Roof clutter: an air-conditioning unit and an antenna with a blinking light.
  rect(ctx, x - half + 14, -height - 22, 30, 14, "#aab2c8")
  rect(ctx, x - half + 18, -height - 18, 22, 3, "#5d6680")
  rect(ctx, x - 12, -height - 40, 3, 32, "#5d6680")
  rect(ctx, x - 14, -height - 44, 7, 5, Math.floor(time * 1.5) % 2 === 0 ? "#ff5a5a" : "#7a2c2c")
  drawFlagPole(ctx, x + half - 30, -height - 8, litAge, time, "#ff6b9d")

  const firstRowY = -height + 18
  for (let row = 0, y = firstRowY; y + 20 <= -80; row++, y += 30) {
    for (let col = 0; col < 4; col++) {
      const isScreen = (col * 7 + row * 3 + tier) % 5 === 0
      drawWindow(ctx, x - 65 + col * 36, y, 22, 20, litAge, (row * 4 + col) * 0.05, isScreen)
    }
  }

  drawSign(ctx, x, -74, location, font)

  rect(ctx, x - 16, -38, 32, 38, colors.trim)
  rect(ctx, x - 13, -35, 12, 35, litAge >= 0 ? "#bfeaff" : "#2a3350")
  rect(ctx, x + 1, -35, 12, 35, litAge >= 0 ? "#bfeaff" : "#2a3350")
  rect(ctx, x - 3, -20, 2, 5, "#ffd43b")
  rect(ctx, x + 1, -20, 2, 5, "#ffd43b")
  rect(ctx, x - 24, -3, 48, 3, "#cfd5e3")
}

const SCHOOL_WIDTH = 236
const SCHOOL_HEIGHT = 104

/** A school house: low and wide with a pitched roof and a clock tower, so it never reads as an office. */
function drawSchool(ctx: Ctx, location: TimelineLocation, litAge: number, time: number, font: string): void {
  const x = location.worldX
  const half = SCHOOL_WIDTH / 2

  rect(ctx, x - half, -SCHOOL_HEIGHT, SCHOOL_WIDTH, SCHOOL_HEIGHT, "#f4e3c1")
  rect(ctx, x + half - 14, -SCHOOL_HEIGHT, 14, SCHOOL_HEIGHT, "#e0cba3")
  rect(ctx, x - half, -8, SCHOOL_WIDTH, 8, "#b98a5e")

  // Pitched roof built from slabs that step inward.
  for (let step = 0; step < 4; step++) {
    const inset = step * 14
    rect(ctx, x - half - 8 + inset, -SCHOOL_HEIGHT - (step + 1) * 8, SCHOOL_WIDTH + 16 - inset * 2, 8, step % 2 === 0 ? "#3d8fb5" : "#347da0")
  }

  // Clock tower.
  const towerTop = -SCHOOL_HEIGHT - 70
  rect(ctx, x - 24, towerTop, 48, 70, "#f4e3c1")
  rect(ctx, x + 14, towerTop, 10, 70, "#e0cba3")
  rect(ctx, x - 30, towerTop - 8, 60, 8, "#3d8fb5")
  rect(ctx, x - 20, towerTop - 16, 40, 8, "#347da0")
  rect(ctx, x - 10, towerTop - 24, 20, 8, "#3d8fb5")
  disc(ctx, x, towerTop + 24, 14, 2, "#3b3350")
  disc(ctx, x, towerTop + 24, 11, 2, litAge >= 0 ? "#fff6d6" : "#c9c4b4")
  rect(ctx, x - 1, towerTop + 16, 2, 9, "#3b3350")
  rect(ctx, x - 1, towerTop + 23, 7, 2, "#3b3350")
  drawFlagPole(ctx, x, towerTop - 24, litAge, time, "#4dd4ff")

  drawSign(ctx, x, -96, location, font)

  for (let i = 0; i < 3; i++) {
    const offset = 30 + i * 30
    drawWindow(ctx, x - offset - 18, -54, 18, 28, litAge, i * 0.08, false)
    drawWindow(ctx, x + offset, -54, 18, 28, litAge, i * 0.08 + 0.04, false)
  }

  rect(ctx, x - 17, -44, 34, 44, "#b98a5e")
  rect(ctx, x - 14, -41, 13, 41, "#7a4a2b")
  rect(ctx, x + 1, -41, 13, 41, "#7a4a2b")
  rect(ctx, x - 4, -22, 2, 4, "#ffd43b")
  rect(ctx, x + 2, -22, 2, 4, "#ffd43b")
  rect(ctx, x - 26, -3, 52, 3, "#cfd5e3")
}

function drawStops(ctx: Ctx, level: Level, state: JourneyState, left: number, right: number, font: string): void {
  let officeTier = 0
  for (const location of level.locations) {
    const tier = location.type === "experience" ? officeTier++ : 0
    if (location.worldX < left - 140 || location.worldX > right + 140) continue

    const visitedAt = state.visitedAt.get(location.id)
    const litAge = visitedAt === undefined ? -1 : state.time - visitedAt
    if (location.type === "experience") drawOffice(ctx, location, tier, litAge, state.time, font)
    else drawSchool(ctx, location, litAge, state.time, font)
  }
}

/** The "what's next" stop: a small rocket that lifts off when the player arrives. */
function drawFinale(ctx: Ctx, x: number, launchAge: number, time: number, font: string): void {
  // Launch pad with a warning stripe, and a service tower.
  rect(ctx, x - 58, -10, 116, 10, "#5a6072")
  for (let i = 0; i < 9; i++) {
    rect(ctx, x - 58 + i * 13, -10, 13, 4, i % 2 === 0 ? "#ffd43b" : "#2a2d3a")
  }
  rect(ctx, x - 46, -124, 6, 114, "#7c8499")
  rect(ctx, x - 34, -124, 4, 114, "#7c8499")
  for (let y = -116; y < -14; y += 18) rect(ctx, x - 46, y, 16, 3, "#5a6072")
  rect(ctx, x - 30, -92, 16, 4, "#5a6072")

  // Sign.
  const signX = x + 118
  rect(ctx, signX - 44, -46, 4, 46, "#7a4a2b")
  rect(ctx, signX + 40, -46, 4, 46, "#7a4a2b")
  rect(ctx, signX - 60, -72, 120, 32, "#ffd43b")
  rect(ctx, signX - 57, -69, 114, 26, "#161625")
  label(ctx, launchAge >= 0 ? "LIFT-OFF!" : "WHAT'S NEXT?", signX, -60, 8, "#ffd43b", font, 106)
  label(ctx, launchAge >= 0 ? "TO BE CONTINUED" : "COME CLOSER", signX, -49, 6, "#ffffff", font, 106)

  const altitude = rocketAltitude(launchAge)
  if (altitude > 900) return
  const base = -14 - altitude

  if (launchAge >= 0) {
    const flicker = Math.floor(time * 20) % 2
    rect(ctx, x - 7, base + 4, 14, 16 + flicker * 6, "#ff8a3d")
    rect(ctx, x - 4, base + 4, 8, 10 + flicker * 4, "#ffe28a")
  }
  rect(ctx, x - 18, base - 16, 8, 16, "#e94f64")
  rect(ctx, x + 10, base - 16, 8, 16, "#e94f64")
  rect(ctx, x - 11, base - 52, 22, 52, "#f4f6fb")
  rect(ctx, x + 5, base - 52, 6, 52, "#cfd5e3")
  rect(ctx, x - 11, base - 14, 22, 5, "#e94f64")
  rect(ctx, x - 9, base - 58, 18, 6, "#e94f64")
  rect(ctx, x - 6, base - 64, 12, 6, "#e94f64")
  rect(ctx, x - 3, base - 70, 6, 6, "#e94f64")
  disc(ctx, x, base - 36, 6, 2, "#2a3350")
  disc(ctx, x, base - 36, 4, 2, "#7fe0ff")
  rect(ctx, x - 7, base, 14, 4, "#3a3f52")
}

// ---------------------------------------------------------------------------
// Things to play with
// ---------------------------------------------------------------------------

function drawPlatforms(ctx: Ctx, level: Level, left: number, right: number): void {
  for (const platform of level.platforms) {
    if (platform.x + platform.width < left || platform.x > right) continue
    const { x, y, width } = platform
    rect(ctx, x + 6, y + PLATFORM_THICKNESS, width - 12, 4, "rgba(0,0,0,0.18)")
    rect(ctx, x, y, width, PLATFORM_THICKNESS, "#2b3157")
    rect(ctx, x, y, width, 4, "#4dd4ff")
    rect(ctx, x, y, width, 1, "#c9f4ff")
    rect(ctx, x + 4, y + 7, 3, 3, "#8d96c4")
    rect(ctx, x + width - 7, y + 7, 3, 3, "#8d96c4")
  }
}

const SPRING_ANIMATION_SECONDS = 0.3

function drawSprings(ctx: Ctx, level: Level, state: JourneyState, left: number, right: number): void {
  level.springs.forEach((spring, index) => {
    if (spring.x < left - 40 || spring.x > right + 40) return
    const sinceBounce = state.time - state.springBouncedAt[index]
    // Right after a bounce the pad overshoots upward, then settles.
    const kick = sinceBounce < SPRING_ANIMATION_SECONDS
      ? Math.round(Math.sin((sinceBounce / SPRING_ANIMATION_SECONDS) * Math.PI) * 8)
      : 0
    const half = SPRING_WIDTH / 2
    const top = -SPRING_HEIGHT - kick

    rect(ctx, spring.x - half, -4, SPRING_WIDTH, 4, "#3a3f52")
    for (let y = -6, i = 0; y > top + 4; y -= 3, i++) {
      rect(ctx, spring.x - 8 + (i % 2) * 4, y, 12, 2, "#c9d2e4")
    }
    rect(ctx, spring.x - half, top, SPRING_WIDTH, 5, "#ff6b9d")
    rect(ctx, spring.x - half, top, SPRING_WIDTH, 2, "#ffb3cc")

    // A bobbing arrow says "this sends you up" without any text.
    const bob = Math.round(Math.sin(state.time * 4) * 3)
    const arrowTop = top - 26 + bob
    rect(ctx, spring.x - 2, arrowTop, 4, 4, "#ffd43b")
    rect(ctx, spring.x - 6, arrowTop + 4, 12, 4, "#ffd43b")
    rect(ctx, spring.x - 10, arrowTop + 8, 20, 4, "#ffd43b")
  })
}

function drawCoins(ctx: Ctx, level: Level, state: JourneyState, left: number, right: number): void {
  for (let i = 0; i < level.coins.length; i++) {
    const coin = level.coins[i]
    if (state.coinTaken[i] || coin.x < left - COIN_SIZE || coin.x > right + COIN_SIZE) continue

    // Changing the width fakes a coin spinning on its vertical axis.
    const spin = Math.abs(Math.cos(state.time * 4 + coin.x * 0.02))
    const width = Math.max(4, Math.round((spin * COIN_SIZE) / 2) * 2)
    const x = Math.round(coin.x - width / 2)
    const y = Math.round(coin.y - COIN_SIZE / 2 + Math.sin(state.time * 3 + coin.x * 0.05) * 2)

    rect(ctx, x, y, width, COIN_SIZE, "#b7791f")
    rect(ctx, x + 1, y + 2, width - 2, COIN_SIZE - 4, "#ffd43b")
    if (width > 8) {
      rect(ctx, x + 3, y + 3, 2, COIN_SIZE - 7, "#fff3b0")
      rect(ctx, x + width - 5, y + 4, 2, COIN_SIZE - 8, "#e0a82e")
    }
  }
}

// ---------------------------------------------------------------------------
// The player: a developer in a hoodie with headphones and a backpack.
// Drawn on a grid of SPRITE_PIXEL-sized cells, facing right, feet at (0, 0);
// facing left is the same drawing mirrored.
// ---------------------------------------------------------------------------

const SPRITE_PIXEL = 3
const BLINK_EVERY_SECONDS = 3.4
const BLINK_SECONDS = 0.12

const SKIN = "#f1c27d"
const HAIR = "#2b1d14"
const HOODIE = "#6c5ce7"
const HOODIE_DARK = "#4b3fb5"
const BACKPACK = "#ff8a3d"
const BACKPACK_DARK = "#c9621f"
const JEANS = "#2d3a5e"
const JEANS_DARK = "#222c49"
const SHOE = "#f4f6fb"
const HEADPHONES = "#20c9b0"

interface Leg {
  /** Offset forward (+) or back (-), in sprite cells. */
  forward: number
  /** How far the foot is off the ground, in sprite cells. */
  lift: number
}

interface Pose {
  nearLeg: Leg
  farLeg: Leg
  armForward: number
  armRaise: number
  /** Whole upper body shift, in sprite cells (negative = up). */
  bodyRise: number
}

function poseFor(player: Player, time: number): Pose {
  if (!player.onGround) {
    return player.vy < 0
      ? { nearLeg: { forward: 1, lift: 2 }, farLeg: { forward: -2, lift: 1 }, armForward: 2, armRaise: 3, bodyRise: 0 }
      : { nearLeg: { forward: 2, lift: 0 }, farLeg: { forward: -2, lift: 1 }, armForward: -1, armRaise: 2, bodyRise: 0 }
  }

  if (Math.abs(player.vx) > 20) {
    const angle = player.runPhase * Math.PI * 2
    const legAt = (a: number): Leg => ({
      forward: Math.round(Math.sin(a) * 2),
      lift: Math.max(0, Math.round(-Math.cos(a) * 1.4)),
    })
    return {
      nearLeg: legAt(angle),
      farLeg: legAt(angle + Math.PI),
      armForward: Math.round(-Math.sin(angle) * 2),
      armRaise: 0,
      // The body dips slightly twice per stride, when a foot lands.
      bodyRise: Math.abs(Math.sin(angle)) > 0.7 ? 0 : -1 / SPRITE_PIXEL,
    }
  }

  // Idle: breathe by one screen pixel, slowly.
  const breath = Math.sin(time * 2.2) > 0.3 ? -1 / SPRITE_PIXEL : 0
  return { nearLeg: { forward: 0, lift: 0 }, farLeg: { forward: 0, lift: 0 }, armForward: 0, armRaise: 0, bodyRise: breath }
}

function drawLeg(ctx: Ctx, cellX: number, leg: Leg, color: string): void {
  const x = cellX + leg.forward
  rect(ctx, x, -5 - leg.lift, 2, 4, color)
  rect(ctx, x, -1 - leg.lift, 3, 1, SHOE)
}

function drawPlayer(ctx: Ctx, player: Player, time: number): void {
  const pose = poseFor(player, time)
  const blinking = player.onGround && time % BLINK_EVERY_SECONDS < BLINK_SECONDS

  // Shadow on the ground gives a height cue while jumping.
  const shadowHalf = Math.max(4, 13 + player.y * 0.06)
  rect(ctx, Math.round(player.x - shadowHalf), player.onGround ? Math.round(player.y) : 0, shadowHalf * 2, 3, "rgba(0,0,0,0.18)")

  ctx.save()
  ctx.translate(Math.round(player.x), Math.round(player.y))
  // Squash and stretch keeps volume: taller means thinner.
  ctx.scale(player.facing * SPRITE_PIXEL * (2 - player.stretch), SPRITE_PIXEL * player.stretch)

  drawLeg(ctx, -3, pose.farLeg, JEANS_DARK)
  drawLeg(ctx, 0, pose.nearLeg, JEANS)

  ctx.translate(0, pose.bodyRise)
  // Backpack and hood sit behind the body.
  rect(ctx, -6, -11, 3, 5, BACKPACK)
  rect(ctx, -6, -8, 3, 1, BACKPACK_DARK)
  rect(ctx, -5, -12, 3, 1, HOODIE_DARK)
  // Torso.
  rect(ctx, -4, -11, 8, 6, HOODIE)
  rect(ctx, -4, -6, 8, 1, HOODIE_DARK)
  rect(ctx, 0, -8, 3, 2, HOODIE_DARK)
  rect(ctx, 2, -11, 1, 2, "#ffffff")
  // Head.
  rect(ctx, -3, -17, 7, 6, SKIN)
  rect(ctx, -4, -19, 8, 2, HAIR)
  rect(ctx, -4, -17, 2, 3, HAIR)
  rect(ctx, 3, -17, 1, 1, HAIR)
  rect(ctx, 2, blinking ? -14 : -15, 1, blinking ? 1 : 2, "#1a1a2e")
  rect(ctx, -3, -20, 6, 1, HEADPHONES)
  rect(ctx, -2, -16, 2, 3, HEADPHONES)
  rect(ctx, -2, -15, 1, 1, "#12806f")
  // Near arm, drawn last so it swings in front of the torso.
  const armX = -2 + pose.armForward
  rect(ctx, armX, -10 - pose.armRaise, 2, 4, HOODIE_DARK)
  rect(ctx, armX, -6 - pose.armRaise, 2, 1, SKIN)

  ctx.restore()
}

// ---------------------------------------------------------------------------
// Effects
// ---------------------------------------------------------------------------

function drawParticles(ctx: Ctx, state: JourneyState): void {
  for (const particle of state.particles) {
    ctx.globalAlpha = 1 - particle.age / particle.life
    rect(ctx, Math.round(particle.x), Math.round(particle.y), particle.size, particle.size, particle.color)
  }
  ctx.globalAlpha = 1
}

function drawFloatingTexts(ctx: Ctx, state: JourneyState, left: number, right: number, font: string): void {
  const maxWidth = right - left - 16
  for (const text of state.texts) {
    // Keep the text on screen even if the stop is near the edge of a narrow view.
    const half = Math.min(maxWidth, text.text.length * 10) / 2
    const x = Math.min(Math.max(text.x, left + 8 + half), right - 8 - half)
    ctx.globalAlpha = clamp01((FLOATING_TEXT_SECONDS - text.age) / 0.5)
    label(ctx, text.text, x + 1, text.y + 2, 10, "#161625", font, maxWidth)
    label(ctx, text.text, x, text.y, 10, text.color, font, maxWidth)
  }
  ctx.globalAlpha = 1
}

/** Draws one complete frame. The context must already be scaled to logical pixels. */
export function renderFrame(ctx: Ctx, level: Level, state: JourneyState, view: View, options: RenderOptions): void {
  const { fontFamily, reducedMotion } = options
  const progress = clamp01(state.player.x / level.width)
  const palette = paletteAt(progress)
  // Snapping the camera to whole device pixels stops the scenery shimmering as it scrolls.
  const cameraX = Math.round(state.cameraX * view.pixelScale) / view.pixelScale

  drawSky(ctx, view, palette, progress)
  drawClouds(ctx, view, cameraX, state.time, reducedMotion)
  drawMountains(ctx, view, cameraX, palette.mountain)
  drawHills(ctx, view, cameraX, palette.hill)

  const left = cameraX
  const right = cameraX + view.width
  const lampGlow = clamp01((progress - 0.66) / 0.2)

  ctx.save()
  ctx.translate(-cameraX, view.groundY)
  drawGround(ctx, left, right, view.height - view.groundY)
  drawProps(ctx, level.props, left, right, lampGlow)
  drawStops(ctx, level, state, left, right, fontFamily)
  if (level.finaleX > left - 200 && level.finaleX < right + 100) {
    drawFinale(ctx, level.finaleX, state.finaleAt === null ? -1 : state.time - state.finaleAt, state.time, fontFamily)
  }
  drawPlatforms(ctx, level, left, right)
  drawSprings(ctx, level, state, left, right)
  drawCoins(ctx, level, state, left, right)
  drawPlayer(ctx, state.player, state.time)
  drawParticles(ctx, state)
  drawFloatingTexts(ctx, state, left, right, fontFamily)
  ctx.restore()

  if (palette.tintAlpha > 0.005) {
    rect(ctx, 0, 0, view.width, view.height, css(palette.tint, palette.tintAlpha))
  }
}
