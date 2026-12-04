"use client"

import type React from "react"
import { useCallback, useEffect, useRef, useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { playTone } from "@/lib/audio"
import { isNotGameKey, isSpaceOnButton } from "./keyboard"

// Mobile-first, pixel-styled top-down lane runner.
// One requestAnimationFrame loop that only runs while the game is being played.

const GAME_WIDTH = 360
const GAME_HEIGHT = 640
const LANE_COUNT = 3

const CAR_WIDTH = 72
const CAR_HEIGHT = 110
const COIN_SIZE = 36
const PLAYER_Y = GAME_HEIGHT - CAR_HEIGHT - 26

const START_SPEED = 3.6
const MAX_SPEED = 6.5
const PX_PER_MS = 0.06 // obstacle speed × this = pixels moved per millisecond
const START_SPAWN_MS = 900
const MIN_SPAWN_MS = 520
const SPAWN_RETRY_MS = 150
const BOOST_SCALE = 1.65
const BOOST_MS = 900
const CAR_GAP = 24 // minimum space between two cars in the same lane
const HITBOX_INSET = 6 // forgiving collisions: bumpers may touch
const DODGE_MARGIN_MS = 220 // time the player needs to slip between two cars
const ESCAPE_CHECK_STEP_MS = 50
const POINTS_PER_PASS = 5
const POINTS_PER_COIN = 10
const HIGH_SCORE_KEY = "roadrush-high"

type ObstacleType = "car" | "coin"

interface Obstacle {
  id: number
  lane: number
  y: number // in px, 0 at top
  type: ObstacleType
  speed: number
  collected?: boolean
  passed?: boolean
}

const laneToX = (lane: number) => {
  const laneWidth = GAME_WIDTH / LANE_COUNT
  const x = lane * laneWidth + laneWidth / 2 - CAR_WIDTH / 2
  return Math.max(0, Math.min(x, GAME_WIDTH - CAR_WIDTH))
}

const rectsOverlap = (ax: number, ay: number, aw: number, ah: number, bx: number, by: number, bw: number, bh: number): boolean =>
  ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by

/** The time window (ms from now) during which a car overlaps the player's row. */
const dangerWindow = (y: number, speed: number): [number, number] => {
  const pxPerMs = speed * PX_PER_MS
  return [(PLAYER_Y - CAR_HEIGHT - y) / pxPerMs - DODGE_MARGIN_MS, (PLAYER_Y + CAR_HEIGHT - y) / pxPerMs + DODGE_MARGIN_MS]
}

const RoadRush: React.FC = () => {
  const [isClient, setIsClient] = useState(false)
  const [gameStarted, setGameStarted] = useState(false)
  const [gameOver, setGameOver] = useState(false)
  const [isPaused, setIsPaused] = useState(false)

  const [score, setScore] = useState(0)
  const [highScore, setHighScore] = useState(0)
  const [playerLane, setPlayerLane] = useState(1)
  const [boosting, setBoosting] = useState(false)
  const [obstacles, setObstacles] = useState<Obstacle[]>([])

  // Live game values. The loop reads these, so it never works from a stale render.
  const obstaclesRef = useRef<Obstacle[]>([])
  const scoreRef = useRef(0)
  const highScoreRef = useRef(0)
  const playerLaneRef = useRef(1)
  const spawnTimerRef = useRef(0)
  const spawnIntervalRef = useRef(START_SPAWN_MS)
  const nextIdRef = useRef(1)
  const speedBaseRef = useRef(START_SPEED)
  const speedScaleRef = useRef(1)
  const stripeOffsetRef = useRef(0)
  const boostTimerRef = useRef<number | null>(null)
  const lastTouchRef = useRef(0)

  // Kept under their old names for the markup below
  const carWidth = CAR_WIDTH
  const carHeight = CAR_HEIGHT
  const coinSize = COIN_SIZE
  const playerY = PLAYER_Y

  const isRunning = gameStarted && !isPaused && !gameOver

  const sStart = useCallback(() => playTone(420, 110, 0.05, "sine"), [])

  const endBoost = useCallback(() => {
    if (boostTimerRef.current !== null) window.clearTimeout(boostTimerRef.current)
    boostTimerRef.current = null
    speedScaleRef.current = 1
    setBoosting(false)
  }, [])

  const resetGame = useCallback(() => {
    endBoost()
    setGameStarted(false)
    setGameOver(false)
    setIsPaused(false)
    setScore(0)
    setPlayerLane(1)
    setObstacles([])
    obstaclesRef.current = []
    scoreRef.current = 0
    playerLaneRef.current = 1
    spawnTimerRef.current = 0
    spawnIntervalRef.current = START_SPAWN_MS
    speedBaseRef.current = START_SPEED
    stripeOffsetRef.current = 0
    nextIdRef.current = 1
  }, [endBoost])

  useEffect(() => {
    setIsClient(true)
    try {
      const saved = Number.parseInt(localStorage.getItem(HIGH_SCORE_KEY) ?? "", 10)
      if (Number.isFinite(saved)) {
        highScoreRef.current = saved
        setHighScore(saved)
      }
    } catch {
      // Storage can be blocked (private mode); the game works without a saved high score.
    }
    return endBoost // clears a running boost timer when the game is closed
  }, [endBoost])

  const startGame = useCallback(() => {
    if (gameStarted || gameOver) return
    setGameStarted(true)
    sStart()
  }, [gameStarted, gameOver, sStart])

  /** Fresh run, used by the START button on the start and crash screens. */
  const restartGame = useCallback(() => {
    resetGame()
    setGameStarted(true)
    sStart()
  }, [resetGame, sStart])

  const togglePause = useCallback(() => {
    if (!gameStarted || gameOver) return
    playTone(isPaused ? 360 : 280, 80, 0.04, "sine")
    setIsPaused(!isPaused)
  }, [gameStarted, gameOver, isPaused])

  const doBoost = useCallback(() => {
    if (!isRunning || boostTimerRef.current !== null) return
    setBoosting(true)
    playTone(520, 100, 0.05, "square")
    speedScaleRef.current = BOOST_SCALE
    boostTimerRef.current = window.setTimeout(endBoost, BOOST_MS)
  }, [isRunning, endBoost])

  const changeLane = useCallback((step: -1 | 1) => {
    if (!gameStarted && !gameOver) return startGame()
    if (!isRunning) return
    const lane = Math.max(0, Math.min(LANE_COUNT - 1, playerLaneRef.current + step))
    if (lane === playerLaneRef.current) return
    playerLaneRef.current = lane
    setPlayerLane(lane)
    playTone(360, 70, 0.04, "sine")
  }, [gameStarted, gameOver, isRunning, startGame])

  const moveLeft = useCallback(() => changeLane(-1), [changeLane])
  const moveRight = useCallback(() => changeLane(1), [changeLane])

  useEffect(() => {
    if (!isRunning) return

    /**
     * Plays the traffic forward and checks the player always has somewhere to be.
     * The player starts in their current lane and may only step to a neighbouring
     * lane that is clear at that moment, so a car is refused if it would box them in.
     */
    const playerCanSurvive = (traffic: Pick<Obstacle, "lane" | "y" | "speed">[]): boolean => {
      const windows = traffic.map((car) => ({ lane: car.lane, window: dangerWindow(car.y, car.speed) }))
      const lastDanger = Math.max(...windows.map((w) => w.window[1]))
      const isBlocked = (lane: number, t: number) =>
        windows.some((w) => w.lane === lane && t >= w.window[0] && t <= w.window[1])

      let reachable = new Set([playerLaneRef.current])
      for (let t = ESCAPE_CHECK_STEP_MS; t <= lastDanger; t += ESCAPE_CHECK_STEP_MS) {
        const next = new Set<number>()
        for (let lane = 0; lane < LANE_COUNT; lane++) {
          const withinOneStep = reachable.has(lane) || reachable.has(lane - 1) || reachable.has(lane + 1)
          if (withinOneStep && !isBlocked(lane, t)) next.add(lane)
        }
        if (next.size === 0) return false
        reachable = next
      }
      return true
    }

    /** Adds one car or coin. Returns false when no lane is currently fair to use. */
    const spawnObstacle = (): boolean => {
      const isCoin = Math.random() < 0.2 // 80% cars, 20% coins
      const size = isCoin ? COIN_SIZE : CAR_HEIGHT
      const speed = speedBaseRef.current * (isCoin ? 0.9 : 1) * (Math.random() * 0.4 + 0.8)
      const startY = -size - 8
      const cars = obstaclesRef.current.filter((o) => o.type === "car")

      const lanes = Array.from({ length: LANE_COUNT }, (_, lane) => lane).sort(() => Math.random() - 0.5)
      const lane = lanes.find((candidate) => {
        // Needs clear room at the top of this lane
        const crowded = obstaclesRef.current.some((o) => o.lane === candidate && o.y < startY + size + CAR_HEIGHT + CAR_GAP)
        if (crowded) return false
        if (isCoin) return true

        return playerCanSurvive([...cars, { lane: candidate, y: startY, speed }])
      })
      if (lane === undefined) return false

      obstaclesRef.current = [
        ...obstaclesRef.current,
        { id: nextIdRef.current++, lane, y: startY, type: isCoin ? "coin" : "car", speed, collected: false, passed: false },
      ]
      return true
    }

    const crash = () => {
      endBoost()
      setGameOver(true)
      setGameStarted(false)
      if (scoreRef.current > highScoreRef.current) {
        highScoreRef.current = scoreRef.current
        setHighScore(scoreRef.current)
        try {
          localStorage.setItem(HIGH_SCORE_KEY, String(scoreRef.current))
        } catch {
          // Storage can be blocked; the high score still shows for this visit.
        }
      }
      playTone(240, 240, 0.06, "sine")
    }

    let crashed = false
    let lastTime = performance.now()
    let frameId = requestAnimationFrame(function gameLoop(now: number) {
      const dt = Math.max(0, Math.min(32, now - lastTime)) // ms; capped so a slow frame cannot skip cars past the player
      lastTime = now

      // Move stripes for road illusion
      stripeOffsetRef.current = (stripeOffsetRef.current + speedBaseRef.current * speedScaleRef.current * dt * 0.6) % 26

      // Increase difficulty gradually
      speedBaseRef.current = Math.min(MAX_SPEED, speedBaseRef.current + dt * 0.00003)
      spawnIntervalRef.current = Math.max(MIN_SPAWN_MS, spawnIntervalRef.current - dt * 0.005)

      spawnTimerRef.current += dt
      if (spawnTimerRef.current >= spawnIntervalRef.current) {
        // If no lane is fair right now, try again shortly instead of forcing one.
        spawnTimerRef.current = spawnObstacle() ? 0 : spawnIntervalRef.current - SPAWN_RETRY_MS
      }

      const next = obstaclesRef.current
        .map((o) => ({ ...o, y: o.y + o.speed * speedScaleRef.current * dt * PX_PER_MS }))
        .filter((o) => o.y < GAME_HEIGHT + 80)

      // A faster car slows down behind the car ahead instead of driving through it.
      for (let lane = 0; lane < LANE_COUNT; lane++) {
        const laneCars = next.filter((o) => o.type === "car" && o.lane === lane).sort((a, b) => b.y - a.y)
        for (let i = 1; i < laneCars.length; i++) {
          const limit = laneCars[i - 1].y - CAR_HEIGHT - CAR_GAP
          if (laneCars[i].y > limit) {
            laneCars[i].y = limit
            laneCars[i].speed = laneCars[i - 1].speed
          }
        }
      }

      const playerX = laneToX(playerLaneRef.current)
      let gained = 0
      for (const o of next) {
        if (o.type === "car") {
          if (!o.passed && o.y > PLAYER_Y + CAR_HEIGHT) {
            o.passed = true
            gained += POINTS_PER_PASS
          }
          const hit = rectsOverlap(
            playerX + HITBOX_INSET, PLAYER_Y + HITBOX_INSET, CAR_WIDTH - HITBOX_INSET * 2, CAR_HEIGHT - HITBOX_INSET * 2,
            laneToX(o.lane) + HITBOX_INSET, o.y + HITBOX_INSET, CAR_WIDTH - HITBOX_INSET * 2, CAR_HEIGHT - HITBOX_INSET * 2
          )
          if (hit) {
            crashed = true
            break
          }
        } else if (!o.collected) {
          const coinX = laneToX(o.lane) + CAR_WIDTH / 2 - COIN_SIZE / 2
          if (rectsOverlap(playerX, PLAYER_Y, CAR_WIDTH, CAR_HEIGHT, coinX, o.y, COIN_SIZE, COIN_SIZE)) {
            o.collected = true
            gained += POINTS_PER_COIN
            playTone(560, 90, 0.05, "sine")
          }
        }
      }

      if (gained > 0) {
        scoreRef.current += gained
        setScore(scoreRef.current)
      }

      obstaclesRef.current = next.filter((o) => !o.collected)
      setObstacles(obstaclesRef.current)

      if (crashed) crash()
      else frameId = requestAnimationFrame(gameLoop)
    })

    return () => cancelAnimationFrame(frameId)
  }, [isRunning, endBoost])

  // Keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isNotGameKey(e) || isSpaceOnButton(e)) return
      switch (e.key) {
        case "ArrowLeft":
          e.preventDefault()
          moveLeft()
          break
        case "ArrowRight":
          e.preventDefault()
          moveRight()
          break
        case "ArrowUp":
        case "Shift":
          e.preventDefault()
          if (!e.repeat) doBoost() // holding the key must not chain boosts
          break
        case " ":
        case "Escape":
          e.preventDefault()
          if (e.repeat) break
          if (gameOver && e.key === " ") restartGame()
          else if (!gameStarted && e.key === " ") startGame()
          else togglePause()
          break
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [moveLeft, moveRight, doBoost, togglePause, gameOver, gameStarted, restartGame, startGame])

  if (!isClient) return null

  const laneWidthPct = (100 / LANE_COUNT)
  const carWidthPct = (carWidth / GAME_WIDTH) * 100
  const carHeightPct = (carHeight / GAME_HEIGHT) * 100
  const coinSizePct = (coinSize / GAME_WIDTH) * 100 * (GAME_WIDTH / GAME_HEIGHT)
  const playerXPct = (laneToX(playerLane) / GAME_WIDTH) * 100
  const playerYPct = (playerY / GAME_HEIGHT) * 100

  return (
    <div className="flex flex-col h-full max-h-full overflow-hidden p-2">
      {/* Title & HUD */}
      <div className="flex-shrink-0 mb-2 text-center">
        <h2 className="text-lg sm:text-xl font-bold text-red-400 pixel-text drop-shadow-lg">
          🏁 ROAD RUSH 🏁
        </h2>
        <div className="flex justify-center gap-2 sm:gap-4 text-xs sm:text-sm font-bold mt-1">
          <div className="flex items-center gap-1 sm:gap-2">
            <span className="text-yellow-400">SCORE</span>
            <div className="bg-yellow-400 text-black px-2 py-1 rounded font-mono text-sm sm:text-base">
              {score.toString().padStart(5, "0")}
            </div>
          </div>
          <div className="flex items-center gap-1 sm:gap-2">
            <span className="text-green-400">HIGH</span>
            <div className="bg-green-400 text-black px-2 py-1 rounded font-mono text-sm sm:text-base">
              {highScore.toString().padStart(5, "0")}
            </div>
          </div>
        </div>
      </div>

      {/* Game Area Container */}
      <div className="flex-1 flex flex-col items-center justify-center min-h-0 pb-12 sm:pb-4">
        <div
          className="relative w-full max-w-md bg-black border-2 sm:border-4 border-yellow-400 overflow-hidden rounded-md shadow-2xl game-screen select-none"
          style={{ 
            aspectRatio: `${GAME_WIDTH}/${GAME_HEIGHT}`, 
            maxHeight: "100%",
            touchAction: 'manipulation',
            userSelect: 'none',
            WebkitUserSelect: 'none',
            WebkitTouchCallout: 'none'
          }}
        onClick={() => {
          // A tap already ran through the touch handlers; ignore the click that follows it.
          if (performance.now() - lastTouchRef.current < 600) return
          if (!gameStarted) startGame()
          else doBoost()
        }}
        onTouchStart={(e) => {
          e.stopPropagation()
          const touch = e.touches[0]
          const rect = e.currentTarget.getBoundingClientRect()
          const touchX = touch.clientX - rect.left
          const touchY = touch.clientY - rect.top
          
          // Store touch start position for swipe detection
          e.currentTarget.dataset.touchStartX = touchX.toString()
          e.currentTarget.dataset.touchStartY = touchY.toString()
        }}
        onTouchEnd={(e) => {
          e.stopPropagation()
          lastTouchRef.current = performance.now()
          if (!gameStarted) {
            startGame()
            return
          }
          
          const touchStartX = parseFloat(e.currentTarget.dataset.touchStartX || '0')
          const touchStartY = parseFloat(e.currentTarget.dataset.touchStartY || '0')
          
          const touch = e.changedTouches[0]
          const rect = e.currentTarget.getBoundingClientRect()
          const touchEndX = touch.clientX - rect.left
          const touchEndY = touch.clientY - rect.top
          
          const deltaX = touchEndX - touchStartX
          const deltaY = touchEndY - touchStartY
          const minSwipeDistance = 30
          
          // Check for horizontal swipe
          if (Math.abs(deltaX) > minSwipeDistance && Math.abs(deltaX) > Math.abs(deltaY)) {
            if (deltaX > 0) {
              moveRight()
            } else {
              moveLeft()
            }
          } else if (Math.abs(deltaX) < 20 && Math.abs(deltaY) < 20) {
            // Tap for boost (small movement means tap, not swipe)
            doBoost()
          }
        }}
      >
        {/* Road background: plain black with white markings */}
        <div className="absolute inset-0 bg-black" />
        {/* Solid edge lines */}
        <div className="absolute top-0 bottom-0 w-[3px] bg-white/90 left-2" />
        <div className="absolute top-0 bottom-0 w-[3px] bg-white/90 right-2" />
        {/* Lane separators (dashed white) */}
        {[1, 2].map((i) => (
          <div
            key={i}
            className="absolute top-0 bottom-0 w-[2px] opacity-90"
            style={{
              left: `${(i * 100) / 3}%`,
              transform: "translateX(-1px)",
              backgroundImage: `repeating-linear-gradient(to bottom, white 0 10px, transparent 10px 26px)`,
              backgroundPositionY: `${stripeOffsetRef.current}px`,
            }}
          />
        ))}

        {/* Player car (enhanced design) */}
        <motion.div
          className="absolute border-4 border-black rounded-md"
          animate={{ left: `${playerXPct}%` }}
          transition={{ type: "spring", stiffness: 420, damping: 24 }}
          style={{
            bottom: `${100 - playerYPct - carHeightPct}%`,
            width: `${carWidthPct}%`,
            height: `${carHeightPct}%`,
            background: "linear-gradient(#ef4444, #b91c1c)",
            boxShadow: "0 0 10px rgba(255, 59, 48, 0.35)",
          }}
        >
          {/* Bumpers */}
          <div className="absolute top-0 inset-x-2 h-2 bg-white/70" />
          <div className="absolute bottom-0 inset-x-2 h-2 bg-gray-900/90" />
          {/* Windshield */}
          <div className="absolute left-2 right-2 top-3 h-6 bg-white/85 border border-white/90" />
          {/* Center stripe */}
          <div className="absolute left-1/2 -translate-x-1/2 top-10 bottom-6 w-[3px] bg-white/20" />
          {/* Headlights */}
          <div className="absolute top-1 left-2 w-4 h-2 bg-yellow-300 border border-yellow-600" />
          <div className="absolute top-1 right-2 w-4 h-2 bg-yellow-300 border border-yellow-600" />
          {/* Wheels */}
          <div className="absolute bottom-1 left-1 w-5 h-8 bg-black" />
          <div className="absolute bottom-1 right-1 w-5 h-8 bg-black" />
        </motion.div>

        {/* Obstacles */}
        {obstacles.map((o) => {
          const xPx = o.type === "coin"
            ? laneToX(o.lane) + carWidth / 2 - coinSize / 2
            : laneToX(o.lane)
          const xPct = (xPx / GAME_WIDTH) * 100
          const yPct = (o.y / GAME_HEIGHT) * 100
          if (o.type === "coin") {
            return (
              <div
                key={o.id}
                className="absolute rounded-full border-4 border-black"
                style={{
                  left: `${xPct}%`,
                  top: `${yPct}%`,
                  width: `${(coinSize / GAME_WIDTH) * 100}%`,
                  height: `${coinSizePct}%`,
                  background: "radial-gradient(circle at 30% 30%, #fde047, #f59e0b)",
                  boxShadow: "0 0 18px rgba(234,179,8,0.7)",
                }}
              >
                <div className="absolute inset-1 border-2 border-white/60 rounded-full" />
              </div>
            )
          }
          return (
            <div
              key={o.id}
              className="absolute border-4 border-black rounded-md"
              style={{
                left: `${xPct}%`,
                top: `${yPct}%`,
                width: `${carWidthPct}%`,
                height: `${carHeightPct}%`,
                background: "linear-gradient(#60a5fa, #2563eb)",
                boxShadow: "0 0 8px rgba(59,130,246,0.4)",
              }}
            >
              {/* Opponent car details */}
              <div className="absolute top-0 inset-x-2 h-1.5 bg-white/60" />
              <div className="absolute bottom-0 inset-x-2 h-1.5 bg-gray-900/90" />
              <div className="absolute left-1 right-1 top-2 h-5 bg-white/75 border border-white/85" />
              <div className="absolute left-1/2 -translate-x-1/2 top-8 bottom-5 w-[3px] bg-white/15" />
              <div className="absolute bottom-1 left-1 w-3 h-2 bg-red-600 border border-red-800" />
              <div className="absolute bottom-1 right-1 w-3 h-2 bg-red-600 border border-red-800" />
              <div className="absolute bottom-1 left-1 w-4 h-7 bg-black" />
              <div className="absolute bottom-1 right-1 w-4 h-7 bg-black" />
            </div>
          )
        })}

        {/* Overlays */}
        <AnimatePresence>
          {(gameOver || isPaused || !gameStarted) && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/70 flex items-center justify-center"
            >
              <div className="text-center px-4">
                {gameOver ? (
                  <>
                    <div className="text-3xl sm:text-4xl font-bold text-red-400 pixel-text mb-2">CRASH! 💥</div>
                    <div className="text-xl sm:text-2xl font-bold text-yellow-400 mb-4">FINAL SCORE: {score}</div>
                  </>
                ) : !gameStarted ? (
                  <>
                    <div className="text-3xl sm:text-4xl font-bold text-yellow-400 pixel-text mb-2">ROAD RUSH</div>
                    <div className="text-sm sm:text-base text-white/80 mb-4">Tap anywhere to start. Dodge traffic and collect coins!</div>
                  </>
                ) : (
                  <div className="text-3xl sm:text-4xl font-bold text-yellow-400 pixel-text mb-2">⏸️ PAUSED</div>
                )}
                <div className="flex items-center justify-center gap-2">
                  {!gameStarted || gameOver ? (
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        restartGame()
                      }}
                      className="px-4 sm:px-6 py-2 sm:py-3 bg-green-600 hover:bg-green-700 text-white font-bold rounded-lg border-2 border-green-400 pixel-text text-sm sm:text-base shadow-lg"
                    >
                      🎮 START
                    </button>
                  ) : (
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        togglePause()
                      }}
                      className="px-4 sm:px-6 py-2 sm:py-3 bg-yellow-600 hover:bg-yellow-700 text-white font-bold rounded-lg border-2 border-yellow-400 pixel-text text-sm sm:text-base shadow-lg"
                    >
                      ▶️ RESUME
                    </button>
                  )}
                  {(gameOver || score > 0) && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        resetGame()
                      }}
                      className="px-4 sm:px-6 py-2 sm:py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg border-2 border-red-400 pixel-text text-sm sm:text-base shadow-lg"
                    >
                      🔄 RESET
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

          {/* Touch Instructions for Mobile */}
          {gameStarted && !isPaused && !gameOver && (
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 text-xs text-white/80 text-center block sm:hidden bg-black/40 px-3 py-1 rounded">
              Swipe ← → to steer • Tap to boost
            </div>
          )}
        </div>

        {/* Desktop instructions */}
        <div className="hidden sm:block text-xs text-gray-300 text-center mt-2 flex-shrink-0">
          ← → to switch lanes • ↑/Shift to boost • Space/Esc to pause
        </div>
      </div>
    </div>
  )
}

export default RoadRush

