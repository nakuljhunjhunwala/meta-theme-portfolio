"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { experiences, personalInfo } from "@/constants/portfolio"
import { useIsMobile } from "../hooks"
import type { GameState, RetroSectionProps } from "../types"
import { JourneyMiniMap } from "./JourneyMiniMap"
import type { MiniMapLocation } from "./JourneyMiniMap"
import { JourneyHud, JourneyInstructions, LocationCard, TouchControls } from "./overlays"
import type { TouchControl } from "./overlays"
import { renderFrame } from "./render"
import type { View } from "./render"
import { createJourneyState, EDUCATION_POINTS, EXPERIENCE_POINTS, FINALE_POINTS, stepJourney } from "./simulation"
import type { Controls, JourneyEvent, JourneyState } from "./simulation"
import { buildLevel, buildTimeline, GROUND_Y_DESKTOP, GROUND_Y_MOBILE, VIEW_HEIGHT } from "./world"
import type { Level } from "./world"

export interface RetroJourneyProps extends RetroSectionProps {
  gameState: GameState
  playSound: (type: string) => void
  onBack: () => void
}

/** Longest step the simulation will take, so returning to a hidden tab cannot teleport the player. */
const MAX_FRAME_SECONDS = 1 / 30
/** Sharper than 2x costs a lot of fill rate for no visible gain on pixel art. */
const MAX_DEVICE_PIXEL_RATIO = 2
const MINI_MAP_UPDATE_MS = 150
const FALLBACK_FONT = "monospace"

/** Id of the closing "what's next" stop, which is not part of the resume timeline. */
const FINALE_ID = "finale"

const EXPERIENCE_COINS = 15
const EDUCATION_COINS = 10

type HeldKey = "left" | "right" | "jump"

const KEY_BINDINGS: Record<string, HeldKey> = {
  arrowleft: "left",
  a: "left",
  arrowright: "right",
  d: "right",
  arrowup: "jump",
  w: "jump",
  " ": "jump",
}

/** What the keyboard and the touch buttons are holding down right now. Lives in a ref, read once per frame. */
interface InputState {
  keys: Record<HeldKey, boolean>
  touch: Record<HeldKey, boolean>
  /** Set when jump goes down, cleared after the next simulation step has seen it. */
  jumpQueued: boolean
}

const createInputState = (): InputState => ({
  keys: { left: false, right: false, jump: false },
  touch: { left: false, right: false, jump: false },
  jumpQueued: false,
})

function releaseAll(input: InputState): void {
  input.keys = { left: false, right: false, jump: false }
  input.touch = { left: false, right: false, jump: false }
  input.jumpQueued = false
}

function readControls(input: InputState, into: Controls): Controls {
  into.left = input.keys.left || input.touch.left
  into.right = input.keys.right || input.touch.right
  into.jumpHeld = input.keys.jump || input.touch.jump
  into.jumpPressed = input.jumpQueued
  return into
}

type PositionListener = (worldX: number) => void

interface LiveMiniMapProps {
  level: Level
  visitedLocations: string[]
  isMobile: boolean
  /** Registers for position updates; returns the unsubscribe function. */
  subscribe: (listener: PositionListener) => () => void
}

/**
 * Owns the player's map position as its own state, fed a few times per second by the game loop.
 * That way only this small component re-renders as the player moves, never the whole journey.
 */
function LiveMiniMap({ level, visitedLocations, isMobile, subscribe }: LiveMiniMapProps) {
  const [playerWorldX, setPlayerWorldX] = useState(0)
  useEffect(() => subscribe(setPlayerWorldX), [subscribe])

  const locations = useMemo<MiniMapLocation[]>(
    () => [
      ...level.locations.map(({ id, type, worldX, title }) => ({ id, type, worldX, title })),
      { id: FINALE_ID, type: "finale", worldX: level.finaleX, title: "What's next" },
    ],
    [level]
  )

  return (
    <JourneyMiniMap
      worldWidth={level.width}
      playerWorldX={playerWorldX}
      locations={locations}
      visitedLocations={visitedLocations}
      isMobile={isMobile}
    />
  )
}

/** The props and settings the game loop needs, kept in a ref so the loop never has to restart. */
interface LoopInputs {
  props: RetroJourneyProps
  started: boolean
  isMobile: boolean
  reducedMotion: boolean
}

/**
 * The Retro theme's journey: a side-scrolling walk through the resume timeline.
 *
 * One requestAnimationFrame loop steps the simulation and paints the canvas.
 * All per-frame data lives in refs; React state only changes on discrete
 * events (start, a stop comes into range, a stop is visited).
 */
export default function RetroJourney(props: RetroJourneyProps) {
  const { gameState, playSound, onBack, unlockAchievement } = props
  const isMobile = useIsMobile()
  const reducedMotion = useReducedMotion() ?? false

  const level = useMemo(() => buildLevel(buildTimeline(experiences, personalInfo.education)), [])

  const [started, setStarted] = useState(false)
  const [nearbyId, setNearbyId] = useState<string | null>(null)
  const [visitedIds, setVisitedIds] = useState<string[]>([])

  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const journeyRef = useRef<JourneyState | null>(null)
  const inputRef = useRef<InputState>(createInputState())
  const positionListenerRef = useRef<PositionListener | null>(null)
  const loopInputsRef = useRef<LoopInputs>({ props, started, isMobile, reducedMotion })

  useEffect(() => {
    loopInputsRef.current = { props, started, isMobile, reducedMotion }
  })

  useEffect(() => {
    unlockAchievement("Journey Explorer")
  }, [unlockAchievement])

  const subscribeToPosition = useCallback((listener: PositionListener) => {
    positionListenerRef.current = listener
    return () => {
      positionListenerRef.current = null
    }
  }, [])

  // Keyboard: track which keys are held. Ignored until the instructions are dismissed,
  // which also leaves Space and Enter free to press the START button.
  useEffect(() => {
    if (!started) return
    const input = inputRef.current

    const onKeyDown = (event: KeyboardEvent) => {
      const key = KEY_BINDINGS[event.key.toLowerCase()]
      if (!key || event.metaKey || event.ctrlKey || event.altKey) return
      // Stops the page scrolling, and Space from re-clicking a focused button.
      event.preventDefault()
      if (key === "jump" && !event.repeat) input.jumpQueued = true
      input.keys[key] = true
    }
    const onKeyUp = (event: KeyboardEvent) => {
      const key = KEY_BINDINGS[event.key.toLowerCase()]
      if (key) input.keys[key] = false
    }
    // A key released while the window is unfocused never sends keyup, which would leave the player running.
    const onBlur = () => releaseAll(input)

    window.addEventListener("keydown", onKeyDown)
    window.addEventListener("keyup", onKeyUp)
    window.addEventListener("blur", onBlur)
    return () => {
      window.removeEventListener("keydown", onKeyDown)
      window.removeEventListener("keyup", onKeyUp)
      window.removeEventListener("blur", onBlur)
      releaseAll(input)
    }
  }, [started])

  const handleTouchControl = useCallback((control: TouchControl, held: boolean) => {
    const input = inputRef.current
    if (control === "jump" && held && !input.touch.jump) input.jumpQueued = true
    input.touch[control] = held
  }, [])

  // The game loop: created once, torn down on unmount.
  useEffect(() => {
    const container = containerRef.current
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d", { alpha: false })
    if (!container || !canvas || !ctx) return

    const journey = journeyRef.current ?? createJourneyState(level)
    journeyRef.current = journey

    const view: View = { width: 960, height: VIEW_HEIGHT, groundY: GROUND_Y_DESKTOP, pixelScale: 1 }
    const controls: Controls = { left: false, right: false, jumpHeld: false, jumpPressed: false }
    const idleControls: Controls = { left: false, right: false, jumpHeld: false, jumpPressed: false }
    const events: JourneyEvent[] = []

    // The pixel font is loaded by next/font under a generated name, so read it from the page.
    const fontFamily = getComputedStyle(canvas).fontFamily || FALLBACK_FONT
    void document.fonts?.load(`8px ${fontFamily}`)

    const resize = () => {
      const { width, height } = container.getBoundingClientRect()
      if (width === 0 || height === 0) return
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DEVICE_PIXEL_RATIO)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      // The view is always VIEW_HEIGHT logical pixels tall; only its width follows the screen shape.
      view.pixelScale = canvas.height / VIEW_HEIGHT
      view.width = canvas.width / view.pixelScale
      // Resizing a canvas resets its context state.
      ctx.imageSmoothingEnabled = false
    }
    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(container)
    resize()

    const handleEvent = (event: JourneyEvent, callbacks: RetroJourneyProps) => {
      switch (event.type) {
        case "jump":
        case "spring":
          callbacks.playSound("jump")
          break
        case "coins":
          callbacks.addCoins(event.count)
          break
        case "visit": {
          const isJob = event.location.type === "experience"
          callbacks.addScore(isJob ? EXPERIENCE_POINTS : EDUCATION_POINTS, false)
          callbacks.addCoins(isJob ? EXPERIENCE_COINS : EDUCATION_COINS)
          callbacks.unlockAchievement(`Discovered ${event.location.title}`)
          callbacks.playSound("achievement")
          setVisitedIds((ids) => [...ids, event.location.id])
          break
        }
        case "finale":
          callbacks.addScore(FINALE_POINTS, false)
          callbacks.unlockAchievement("Journey Complete")
          callbacks.playSound("achievement")
          setVisitedIds((ids) => [...ids, FINALE_ID])
          break
      }
    }

    let frameId = 0
    let lastFrameAt = performance.now()
    let lastNearbyId: string | null = null
    let lastMapUpdateAt = 0
    let lastMapX = -1

    const frame = (now: number) => {
      frameId = requestAnimationFrame(frame)
      const dt = Math.min((now - lastFrameAt) / 1000, MAX_FRAME_SECONDS)
      lastFrameAt = now

      const inputs = loopInputsRef.current
      const input = inputRef.current
      view.groundY = inputs.isMobile ? GROUND_Y_MOBILE : GROUND_Y_DESKTOP

      events.length = 0
      stepJourney(
        journey,
        level,
        inputs.started ? readControls(input, controls) : idleControls,
        dt,
        { viewWidth: view.width, reducedMotion: inputs.reducedMotion },
        events
      )
      input.jumpQueued = false
      for (const event of events) handleEvent(event, inputs.props)

      if (journey.nearbyId !== lastNearbyId) {
        lastNearbyId = journey.nearbyId
        setNearbyId(lastNearbyId)
      }

      const playerX = Math.round(journey.player.x)
      if (now - lastMapUpdateAt > MINI_MAP_UPDATE_MS && playerX !== lastMapX) {
        lastMapUpdateAt = now
        lastMapX = playerX
        positionListenerRef.current?.(playerX)
      }

      ctx.setTransform(view.pixelScale, 0, 0, view.pixelScale, 0, 0)
      renderFrame(ctx, level, journey, view, { fontFamily, reducedMotion: inputs.reducedMotion })
    }
    frameId = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(frameId)
      resizeObserver.disconnect()
    }
  }, [level])

  const start = useCallback(() => {
    setStarted(true)
    playSound("select")
  }, [playSound])

  const nearbyLocation = useMemo(
    () => level.locations.find((location) => location.id === nearbyId) ?? null,
    [level, nearbyId]
  )
  const visitedStopCount = visitedIds.filter((id) => id !== FINALE_ID).length

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 bg-blue-400 overflow-hidden select-none"
      style={{ height: "100dvh", touchAction: "none" }}
    >
      <canvas
        ref={canvasRef}
        className="pixel-text absolute inset-0 w-full h-full z-10 block"
        style={{ imageRendering: "pixelated" }}
        aria-label="Side-scrolling game: walk right to visit each stop on the career timeline"
        role="img"
      />

      <JourneyHud
        score={gameState.score}
        coins={gameState.coins}
        visitedCount={visitedStopCount}
        totalCount={level.locations.length}
      />

      {/* Back button - ensures users aren't trapped in Journey with touchAction: none */}
      <motion.button
        onClick={onBack}
        className="absolute top-10 sm:top-14 left-2 z-50 bg-black/80 border-2 border-yellow-400 rounded-lg px-3 py-2 min-h-[44px] min-w-[44px] flex items-center"
        whileTap={{ scale: 0.9 }}
      >
        <span className="text-yellow-400 text-xs font-bold">← BACK</span>
      </motion.button>

      <LiveMiniMap level={level} visitedLocations={visitedIds} isMobile={isMobile} subscribe={subscribeToPosition} />

      {!started && <JourneyInstructions onStart={start} />}

      <AnimatePresence>
        {nearbyLocation && <LocationCard key={nearbyLocation.id} location={nearbyLocation} isMobile={isMobile} />}
      </AnimatePresence>

      {started && <TouchControls onControlChange={handleTouchControl} />}
    </div>
  )
}
