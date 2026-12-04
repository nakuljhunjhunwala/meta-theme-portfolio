import { useCallback, useEffect, useRef, useState, type Ref } from "react"
import { Console, type PadKey } from "./Console"
import type { ArcadeGame } from "./games"
import { playSfx } from "./useArcadeSound"

/*
 * Byte Trail: steer a growing trail around the LCD, eat the bits, avoid the
 * walls and yourself.
 *
 * The game state lives in a ref and is painted straight to a canvas; the score
 * is written to the DOM through refs. React state changes only when the phase
 * changes (start, pause, game over), never per tick. The tick timer runs only
 * while the game is being played and is cleared on pause and on unmount.
 */

type Cell = readonly [x: number, y: number]
type Phase = "idle" | "running" | "paused" | "over"

const CELL = 10
const COLUMNS = 16
/** Row 0 is kept clear for the score line. */
const FIRST_ROW = 1
const LAST_ROW = 13
const WIDTH = COLUMNS * CELL
const HEIGHT = (LAST_ROW + 1) * CELL
const TICK_MS = 130
const COLORS = { lcd: "#E6F1D8", trail: "#14213D", bit: "#D8342B" }

const DIRECTIONS: Partial<Record<PadKey, Cell>> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }
const KEYBOARD: Readonly<Record<string, PadKey>> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  p: "b",
  P: "b",
}

interface TrailState {
  body: Cell[]
  heading: Cell
  /** The turn queued for the next tick. */
  nextHeading: Cell
  bit: Cell
  score: number
}

const freshState = (): TrailState => ({ body: [], heading: [1, 0], nextHeading: [1, 0], bit: [8, 7], score: 0 })
const sameCell = (a: Cell, b: Cell): boolean => a[0] === b[0] && a[1] === b[1]
const scoreText = (score: number): string => String(score).padStart(3, "0")

/** Best score of this visit; it survives switching consoles. */
let bestScore = 0

function placeBit(state: TrailState): void {
  do {
    state.bit = [Math.floor(Math.random() * COLUMNS), FIRST_ROW + Math.floor(Math.random() * (LAST_ROW - FIRST_ROW + 1))]
  } while (state.body.some((cell) => sameCell(cell, state.bit)))
}

const MESSAGES: Record<Exclude<Phase, "running">, { title: string; hint: (score: number) => string }> = {
  idle: { title: "BYTE TRAIL", hint: () => "Press A to start." },
  paused: { title: "PAUSED", hint: () => "Press A to go on." },
  over: { title: "GAME OVER", hint: (score) => `Score ${score}. Press A to retry.` },
}

interface ByteTrailProps {
  game: ArcadeGame
  /** True while something covers the console (a sheet or dialog): the game pauses and ignores the keyboard. */
  suspended: boolean
  /** The console's A key, so the caller can focus it. */
  aRef?: Ref<HTMLButtonElement>
}

export default function ByteTrail({ game, suspended, aRef }: ByteTrailProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const scoreRef = useRef<HTMLSpanElement>(null)
  const bestRef = useRef<HTMLSpanElement>(null)
  const state = useRef<TrailState>(freshState())
  const timer = useRef<number | null>(null)
  const phaseRef = useRef<Phase>("idle")
  const [phase, setPhaseState] = useState<Phase>("idle")
  const [finalScore, setFinalScore] = useState(0)

  const setPhase = useCallback((next: Phase) => {
    phaseRef.current = next
    setPhaseState(next)
  }, [])

  const draw = useCallback(() => {
    const context = canvasRef.current?.getContext("2d")
    if (!context) return
    const { body, bit, score } = state.current
    context.fillStyle = COLORS.lcd
    context.fillRect(0, 0, WIDTH, HEIGHT)
    if (body.length > 0) {
      context.fillStyle = COLORS.bit
      context.fillRect(bit[0] * CELL + 2, bit[1] * CELL + 2, CELL - 4, CELL - 4)
      context.fillStyle = COLORS.trail
      for (const [x, y] of body) context.fillRect(x * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2)
    }
    if (scoreRef.current) scoreRef.current.textContent = scoreText(score)
    if (bestRef.current) bestRef.current.textContent = `HI ${scoreText(bestScore)}`
  }, [])

  const stopTimer = useCallback(() => {
    if (timer.current !== null) window.clearInterval(timer.current)
    timer.current = null
  }, [])

  const tick = useCallback(() => {
    const current = state.current
    current.heading = current.nextHeading
    const head: Cell = [current.body[0][0] + current.heading[0], current.body[0][1] + current.heading[1]]
    const hitWall = head[0] < 0 || head[0] >= COLUMNS || head[1] < FIRST_ROW || head[1] > LAST_ROW
    if (hitWall || current.body.some((cell) => sameCell(cell, head))) {
      bestScore = Math.max(bestScore, current.score)
      stopTimer()
      setFinalScore(current.score)
      setPhase("over")
      playSfx("back")
      draw()
      return
    }
    current.body.unshift(head)
    if (sameCell(head, current.bit)) {
      current.score++
      playSfx("move")
      placeBit(current)
    } else {
      current.body.pop()
    }
    draw()
  }, [draw, setPhase, stopTimer])

  const start = useCallback(() => {
    if (phaseRef.current === "over" || state.current.body.length === 0) {
      state.current = { ...freshState(), body: [[5, 7], [4, 7], [3, 7]] }
      placeBit(state.current)
    }
    stopTimer()
    timer.current = window.setInterval(tick, TICK_MS)
    setPhase("running")
    playSfx("confirm")
    draw()
  }, [draw, setPhase, stopTimer, tick])

  const pause = useCallback(() => {
    if (phaseRef.current !== "running") return
    stopTimer()
    setPhase("paused")
  }, [setPhase, stopTimer])

  const handlePad = useCallback(
    (key: PadKey) => {
      if (key === "a") {
        if (phaseRef.current !== "running") start()
        return
      }
      if (key === "b") {
        pause()
        return
      }
      const turn = DIRECTIONS[key]
      if (!turn || phaseRef.current === "over") return
      if (phaseRef.current !== "running") start()
      const { heading } = state.current
      const isReverse = turn[0] === -heading[0] && turn[1] === -heading[1]
      if (!isReverse) state.current.nextHeading = turn
    },
    [pause, start],
  )

  /* First paint, and stop the timer when the console goes away. */
  useEffect(() => {
    draw()
    return stopTimer
  }, [draw, stopTimer])

  useEffect(() => {
    if (suspended) pause()
  }, [suspended, pause])

  /* Keyboard: arrows steer, P pauses, Enter starts. Also pause when the tab is hidden. */
  useEffect(() => {
    if (suspended) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target instanceof Element ? event.target : null
      if (target?.closest("input, textarea")) return
      const key = KEYBOARD[event.key] ?? (event.key === "Enter" && !target?.closest("button, a") ? "a" : null)
      if (!key) return
      event.preventDefault()
      handlePad(key)
    }
    const onVisibility = () => {
      if (document.hidden) pause()
    }
    window.addEventListener("keydown", onKeyDown)
    document.addEventListener("visibilitychange", onVisibility)
    return () => {
      window.removeEventListener("keydown", onKeyDown)
      document.removeEventListener("visibilitychange", onVisibility)
    }
  }, [suspended, handlePad, pause])

  const message = phase === "running" ? null : MESSAGES[phase]

  return (
    <Console
      game={game}
      onPad={handlePad}
      aLabel="A: start or restart"
      bLabel="B: pause"
      aRef={aRef}
      screen={
        <>
          <span className="arc-hud">
            <span ref={scoreRef}>{scoreText(0)}</span>
            <span ref={bestRef}>HI {scoreText(bestScore)}</span>
          </span>
          <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} aria-label="Byte Trail game screen" />
          {message && (
            <span className="arc-msg">
              <b>{message.title}</b>
              <span>{message.hint(finalScore)}</span>
            </span>
          )}
        </>
      }
    />
  )
}
