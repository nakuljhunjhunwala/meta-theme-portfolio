import { COIN_SIZE, PLAYER_START_X, SPRING_HEIGHT, SPRING_WIDTH } from "./world"
import type { Level, Platform, TimelineLocation } from "./world"

/**
 * The game rules: movement, collisions, pickups, camera and particles.
 * Pure TypeScript with no DOM access. `stepJourney` advances the state by `dt`
 * seconds and reports what happened as events, so React only hears about
 * discrete moments (a coin, a visit) and never about individual frames.
 */

// Movement tuning, in logical pixels and seconds.
const RUN_SPEED = 235
const GROUND_ACCEL = 1900
const GROUND_FRICTION = 2300
const AIR_ACCEL = 1250
const AIR_FRICTION = 500
const GRAVITY = 1950
const MAX_FALL_SPEED = 900
const JUMP_SPEED = 650
/** Releasing jump early caps the upward speed to this, which shortens the jump. */
const JUMP_CUT_SPEED = 230
const SPRING_SPEED = 990
/** Grace period after walking off a ledge during which a jump still works. */
const COYOTE_TIME = 0.1
/** A jump pressed this long before landing still fires on touchdown. */
const JUMP_BUFFER_TIME = 0.12

export const PLAYER_HALF_WIDTH = 10
export const PLAYER_HEIGHT = 54
const WORLD_EDGE_MARGIN = 24

const NEARBY_DISTANCE = 150
const VISIT_DISTANCE = 80
const COIN_REACH = 8

const CAMERA_LOOK_AHEAD = 70
const CAMERA_FOLLOW_RATE = 6
const LOOK_AHEAD_RATE = 2.5

const MAX_PARTICLES = 160
export const FLOATING_TEXT_SECONDS = 2.2
const HARD_LANDING_SPEED = 320
const SKID_SPEED = 130

export const EXPERIENCE_POINTS = 500
export const EDUCATION_POINTS = 300
export const FINALE_POINTS = 1000

export interface Controls {
  left: boolean
  right: boolean
  /** True while jump is held: keeps a jump rising. */
  jumpHeld: boolean
  /** True only on the frame jump was pressed. */
  jumpPressed: boolean
}

export interface Player {
  x: number
  /** y of the feet. 0 = standing on the ground. */
  y: number
  vx: number
  vy: number
  facing: 1 | -1
  onGround: boolean
  coyote: number
  jumpBuffer: number
  /** Spring launches ignore the early-release cut, or tapping jump would waste the bounce. */
  launched: boolean
  /** Vertical squash/stretch factor, eases back to 1. */
  stretch: number
  /** Advances with distance run; one unit is a full stride cycle. */
  runPhase: number
}

export interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  gravity: number
  age: number
  life: number
  size: number
  color: string
}

export interface FloatingText {
  x: number
  y: number
  text: string
  color: string
  age: number
}

export interface JourneyState {
  time: number
  player: Player
  cameraX: number
  lookAhead: number
  /** Parallel to `level.coins`. */
  coinTaken: boolean[]
  /** Parallel to `level.springs`: when each was last bounced on (seconds), for its animation. */
  springBouncedAt: number[]
  /** Location id -> time of the visit, which drives the "lights on" animation. */
  visitedAt: Map<string, number>
  finaleAt: number | null
  nearbyId: string | null
  particles: Particle[]
  texts: FloatingText[]
}

export type JourneyEvent =
  | { type: "jump" }
  | { type: "spring" }
  | { type: "coins"; count: number }
  | { type: "visit"; location: TimelineLocation }
  | { type: "finale" }

export function createJourneyState(level: Level): JourneyState {
  return {
    time: 0,
    player: {
      x: PLAYER_START_X,
      y: 0,
      vx: 0,
      vy: 0,
      facing: 1,
      onGround: true,
      coyote: 0,
      jumpBuffer: 0,
      launched: false,
      stretch: 1,
      runPhase: 0,
    },
    cameraX: 0,
    lookAhead: 0,
    coinTaken: level.coins.map(() => false),
    springBouncedAt: level.springs.map(() => -Infinity),
    visitedAt: new Map(),
    finaleAt: null,
    nearbyId: null,
    particles: [],
    texts: [],
  }
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/** Moves `value` toward `target` by at most `maxStep`, without overshooting. */
function approach(value: number, target: number, maxStep: number): number {
  return value < target ? Math.min(value + maxStep, target) : Math.max(value - maxStep, target)
}

/** Frame-rate independent easing factor for "move a fraction of the way each second". */
const easing = (rate: number, dt: number) => 1 - Math.exp(-rate * dt)

interface Effects {
  /** False when the visitor prefers reduced motion: no particles are spawned at all. */
  enabled: boolean
  state: JourneyState
}

function spawn(fx: Effects, particle: Omit<Particle, "age">): void {
  if (!fx.enabled || fx.state.particles.length >= MAX_PARTICLES) return
  fx.state.particles.push({ ...particle, age: 0 })
}

function spawnDust(fx: Effects, x: number, y: number, count: number, direction: number): void {
  for (let i = 0; i < count; i++) {
    const side = direction === 0 ? (i % 2 === 0 ? 1 : -1) : direction
    spawn(fx, {
      x: x + side * (2 + Math.random() * 8),
      y: y - 2,
      vx: side * (30 + Math.random() * 60),
      vy: -(20 + Math.random() * 50),
      gravity: 120,
      life: 0.3 + Math.random() * 0.2,
      size: 3 + Math.random() * 3,
      color: "#efe6d2",
    })
  }
}

const BURST_COLORS = ["#ffd43b", "#ff6b9d", "#4dd4ff", "#7ef0a0", "#ffffff"]

function spawnBurst(fx: Effects, x: number, y: number, count: number): void {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2
    const speed = 120 + Math.random() * 220
    spawn(fx, {
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 140,
      gravity: 520,
      life: 0.7 + Math.random() * 0.6,
      size: 3 + Math.random() * 3,
      color: BURST_COLORS[i % BURST_COLORS.length],
    })
  }
}

function spawnSparkle(fx: Effects, x: number, y: number): void {
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2
    spawn(fx, {
      x,
      y,
      vx: Math.cos(angle) * 80,
      vy: Math.sin(angle) * 80,
      gravity: 0,
      life: 0.28,
      size: 3,
      color: "#fff3b0",
    })
  }
}

function spawnRocketExhaust(fx: Effects, x: number, y: number): void {
  spawn(fx, {
    x: x + (Math.random() - 0.5) * 14,
    y,
    vx: (Math.random() - 0.5) * 90,
    vy: 120 + Math.random() * 120,
    gravity: -60,
    life: 0.5 + Math.random() * 0.4,
    size: 4 + Math.random() * 4,
    color: Math.random() < 0.5 ? "#ffb347" : "#e8e8f0",
  })
}

function overlapsX(player: Player, left: number, width: number): boolean {
  return player.x + PLAYER_HALF_WIDTH > left && player.x - PLAYER_HALF_WIDTH < left + width
}

/** True when the feet passed down through `surfaceY` this frame. That is what makes platforms one-way. */
function crossedDown(previousY: number, currentY: number, surfaceY: number): boolean {
  return previousY <= surfaceY && currentY >= surfaceY
}

function moveHorizontally(player: Player, controls: Controls, dt: number, fx: Effects): void {
  const direction = (controls.right ? 1 : 0) - (controls.left ? 1 : 0)

  if (direction === 0) {
    player.vx = approach(player.vx, 0, (player.onGround ? GROUND_FRICTION : AIR_FRICTION) * dt)
    return
  }

  const reversing = player.vx * direction < 0
  if (reversing && player.onGround && Math.abs(player.vx) > SKID_SPEED && player.facing !== direction) {
    spawnDust(fx, player.x, player.y, 3, -direction)
  }
  player.facing = direction > 0 ? 1 : -1

  // Braking adds to acceleration when reversing, so turning around feels snappy rather than icy.
  const accel = (player.onGround ? GROUND_ACCEL : AIR_ACCEL) + (reversing ? GROUND_FRICTION : 0)
  player.vx = approach(player.vx, direction * RUN_SPEED, accel * dt)
}

function tryJump(player: Player, controls: Controls, dt: number, events: JourneyEvent[]): void {
  player.coyote = player.onGround ? COYOTE_TIME : Math.max(0, player.coyote - dt)
  player.jumpBuffer = controls.jumpPressed ? JUMP_BUFFER_TIME : Math.max(0, player.jumpBuffer - dt)

  if (player.jumpBuffer > 0 && player.coyote > 0) {
    player.vy = -JUMP_SPEED
    player.onGround = false
    player.launched = false
    player.coyote = 0
    player.jumpBuffer = 0
    player.stretch = 1.25
    events.push({ type: "jump" })
  }

  if (!controls.jumpHeld && !player.launched && player.vy < -JUMP_CUT_SPEED) {
    player.vy = -JUMP_CUT_SPEED
  }
}

/** The highest platform the player's feet dropped onto this frame, if any. */
function findLandingPlatform(player: Player, previousY: number, platforms: readonly Platform[]): Platform | null {
  let landing: Platform | null = null
  for (const platform of platforms) {
    if (!overlapsX(player, platform.x, platform.width)) continue
    if (!crossedDown(previousY, player.y, platform.y)) continue
    if (!landing || platform.y < landing.y) landing = platform
  }
  return landing
}

function bounceOnSpring(
  player: Player,
  previousY: number,
  level: Level,
  state: JourneyState,
  events: JourneyEvent[]
): boolean {
  for (let i = 0; i < level.springs.length; i++) {
    const left = level.springs[i].x - SPRING_WIDTH / 2
    if (!overlapsX(player, left, SPRING_WIDTH) || !crossedDown(previousY, player.y, -SPRING_HEIGHT)) continue

    player.y = -SPRING_HEIGHT
    player.vy = -SPRING_SPEED
    player.launched = true
    player.stretch = 1.35
    state.springBouncedAt[i] = state.time
    events.push({ type: "spring" })
    return true
  }
  return false
}

function moveVertically(
  player: Player,
  level: Level,
  state: JourneyState,
  dt: number,
  events: JourneyEvent[],
  fx: Effects
): void {
  const wasOnGround = player.onGround
  const previousY = player.y
  const impactSpeed = player.vy

  player.vy = Math.min(player.vy + GRAVITY * dt, MAX_FALL_SPEED)
  player.y += player.vy * dt
  player.onGround = false

  if (player.vy < 0) return
  if (bounceOnSpring(player, previousY, level, state, events)) return

  const platform = findLandingPlatform(player, previousY, level.platforms)
  // The ground spans the whole world, so there is always something to land on.
  const surfaceY = platform ? platform.y : 0
  if (player.y < surfaceY) return

  player.y = surfaceY
  player.vy = 0
  player.onGround = true
  player.launched = false

  if (!wasOnGround) {
    player.stretch = 0.72
    if (impactSpeed > HARD_LANDING_SPEED) spawnDust(fx, player.x, player.y, 6, 0)
  }
}

function stepPlayer(
  state: JourneyState,
  level: Level,
  controls: Controls,
  dt: number,
  events: JourneyEvent[],
  fx: Effects
): void {
  const player = state.player

  moveHorizontally(player, controls, dt, fx)
  tryJump(player, controls, dt, events)

  const nextX = player.x + player.vx * dt
  player.x = clamp(nextX, WORLD_EDGE_MARGIN, level.width - WORLD_EDGE_MARGIN)
  if (player.x !== nextX) player.vx = 0

  moveVertically(player, level, state, dt, events, fx)

  player.stretch += (1 - player.stretch) * easing(12, dt)
  if (player.onGround) player.runPhase += (Math.abs(player.vx) * dt) / 62
}

function collectCoins(state: JourneyState, level: Level, events: JourneyEvent[], fx: Effects): void {
  const { player, coinTaken } = state
  const reachX = PLAYER_HALF_WIDTH + COIN_SIZE / 2 + COIN_REACH
  const centerY = player.y - PLAYER_HEIGHT / 2
  const reachY = PLAYER_HEIGHT / 2 + COIN_SIZE / 2 + COIN_REACH
  let collected = 0

  for (let i = 0; i < level.coins.length; i++) {
    if (coinTaken[i]) continue
    const coin = level.coins[i]
    if (Math.abs(coin.x - player.x) > reachX || Math.abs(coin.y - centerY) > reachY) continue
    coinTaken[i] = true
    collected++
    spawnSparkle(fx, coin.x, coin.y)
  }

  // One event per frame however many coins were touched: one React update, one sound.
  if (collected > 0) events.push({ type: "coins", count: collected })
}

function addFloatingText(state: JourneyState, x: number, y: number, text: string, color: string): void {
  state.texts.push({ x, y, text, color, age: 0 })
}

function visitStops(state: JourneyState, level: Level, events: JourneyEvent[], fx: Effects): void {
  const { player } = state
  let nearbyId: string | null = null

  for (const location of level.locations) {
    const distance = Math.abs(player.x - location.worldX)
    if (distance >= NEARBY_DISTANCE) continue
    nearbyId = location.id

    if (distance < VISIT_DISTANCE && !state.visitedAt.has(location.id)) {
      state.visitedAt.set(location.id, state.time)
      const isJob = location.type === "experience"
      const label = isJob ? `+${EXPERIENCE_POINTS} CAREER MILESTONE!` : `+${EDUCATION_POINTS} EDUCATION QUEST!`
      addFloatingText(state, location.worldX, -PLAYER_HEIGHT - 60, label, "#ffd43b")
      spawnBurst(fx, location.worldX, -150, 36)
      events.push({ type: "visit", location })
    }
    break
  }
  state.nearbyId = nearbyId

  if (state.finaleAt === null && Math.abs(player.x - level.finaleX) < VISIT_DISTANCE) {
    state.finaleAt = state.time
    addFloatingText(state, level.finaleX, -PLAYER_HEIGHT - 80, `+${FINALE_POINTS} JOURNEY COMPLETE!`, "#7ef0a0")
    spawnBurst(fx, level.finaleX, -120, 48)
    events.push({ type: "finale" })
  }
}

/** Height of the rocket above its pad, `age` seconds after lift-off. */
export function rocketAltitude(age: number): number {
  return age <= 0 ? 0 : 260 * age * age
}

function stepRocket(state: JourneyState, level: Level, fx: Effects): void {
  if (state.finaleAt === null) return
  const altitude = rocketAltitude(state.time - state.finaleAt)
  if (altitude > 700) return
  spawnRocketExhaust(fx, level.finaleX, -22 - altitude)
  spawnRocketExhaust(fx, level.finaleX, -22 - altitude)
}

function stepCamera(state: JourneyState, level: Level, viewWidth: number, dt: number, snap: boolean): void {
  const { player } = state
  const maxCameraX = Math.max(0, level.width - viewWidth)

  if (snap) {
    state.cameraX = clamp(player.x - viewWidth / 2, 0, maxCameraX)
    return
  }

  // Look-ahead eases separately so a quick turn does not whip the whole view around.
  const lookAheadTarget = player.facing * Math.min(CAMERA_LOOK_AHEAD, viewWidth * 0.12)
  state.lookAhead += (lookAheadTarget - state.lookAhead) * easing(LOOK_AHEAD_RATE, dt)

  const target = clamp(player.x + state.lookAhead - viewWidth / 2, 0, maxCameraX)
  state.cameraX += (target - state.cameraX) * easing(CAMERA_FOLLOW_RATE, dt)
}

function stepParticles(state: JourneyState, dt: number): void {
  const { particles, texts } = state

  // Compact in place instead of filtering, to avoid allocating a new array every frame.
  let kept = 0
  for (const particle of particles) {
    particle.age += dt
    if (particle.age >= particle.life) continue
    particle.vy += particle.gravity * dt
    particle.x += particle.vx * dt
    particle.y += particle.vy * dt
    // Nothing sinks into the soil: confetti and exhaust settle on the ground line.
    if (particle.y > -particle.size) {
      particle.y = -particle.size
      particle.vy = 0
    }
    particles[kept++] = particle
  }
  particles.length = kept

  kept = 0
  for (const text of texts) {
    text.age += dt
    if (text.age >= FLOATING_TEXT_SECONDS) continue
    text.y -= 34 * dt
    texts[kept++] = text
  }
  texts.length = kept
}

export interface StepOptions {
  viewWidth: number
  reducedMotion: boolean
}

/** Advances the whole game by `dt` seconds and appends what happened to `events`. */
export function stepJourney(
  state: JourneyState,
  level: Level,
  controls: Controls,
  dt: number,
  options: StepOptions,
  events: JourneyEvent[]
): void {
  const fx: Effects = { enabled: !options.reducedMotion, state }

  state.time += dt
  stepPlayer(state, level, controls, dt, events, fx)
  collectCoins(state, level, events, fx)
  visitStops(state, level, events, fx)
  stepRocket(state, level, fx)
  stepCamera(state, level, options.viewWidth, dt, options.reducedMotion)
  stepParticles(state, dt)
}
