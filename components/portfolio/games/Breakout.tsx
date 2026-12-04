"use client"

import type React from "react"
import { useState, useEffect, useRef, useCallback } from "react"
import { motion } from "framer-motion"
import { playTone } from "@/lib/audio"
import { isNotGameKey, isSpaceOnButton } from "./keyboard"

const BRICK_ROW_COUNT = 6
const BRICK_COLUMN_COUNT = 8
const BRICK_WIDTH = 64
const BRICK_HEIGHT = 25
const BRICK_PADDING = 8
const PADDLE_HEIGHT = 15
const PADDLE_WIDTH = 100
const BALL_RADIUS = 8
const GAME_WIDTH = 600
const GAME_HEIGHT = 450

// Centre the wall of bricks so no column hangs over the edge
const BRICK_LEFT = (GAME_WIDTH - (BRICK_COLUMN_COUNT * BRICK_WIDTH + (BRICK_COLUMN_COUNT - 1) * BRICK_PADDING)) / 2
const PADDLE_BOTTOM_GAP = 10 // matches the paddle's `bottom` offset in the markup
const PADDLE_TOP = GAME_HEIGHT - PADDLE_BOTTOM_GAP - PADDLE_HEIGHT
const FRAME_MS = 1000 / 60 // speeds are "px per frame at 60 fps"
const MAX_PADDLE_ANGLE = Math.PI / 3 // ball leaves the paddle within ±60°
const KEYBOARD_PADDLE_SPEED = 8
const BRICK_COLORS = ["#ff1744", "#ff9800", "#ffc107", "#4caf50", "#2196f3", "#9c27b0"]
const BRICK_POINTS = [60, 50, 40, 30, 20, 10]

interface Brick {
  x: number
  y: number
  status: number
  color: string
  points: number
}

interface BreakoutState {
  paddleX: number
  ballX: number
  ballY: number
  ballSpeedX: number
  ballSpeedY: number
  score: number
  lives: number
  level: number
  gameOver: boolean
  gameWon: boolean
  gameStarted: boolean
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max))

/** Ball waiting to be launched. The paddle is left where the player has it. */
const RESTING_BALL = {
  ballX: GAME_WIDTH / 2,
  ballY: GAME_HEIGHT - 100,
  ballSpeedX: 0,
  ballSpeedY: 0,
  gameStarted: false,
}

const createInitialState = (): BreakoutState => ({
  ...RESTING_BALL,
  paddleX: GAME_WIDTH / 2 - PADDLE_WIDTH / 2,
  score: 0,
  lives: 3,
  level: 1,
  gameOver: false,
  gameWon: false,
})

const createBricks = (): Brick[][] =>
  Array.from({ length: BRICK_COLUMN_COUNT }, (_, c) =>
    Array.from({ length: BRICK_ROW_COUNT }, (_, r) => ({
      x: BRICK_LEFT + c * (BRICK_WIDTH + BRICK_PADDING),
      y: r * (BRICK_HEIGHT + BRICK_PADDING) + BRICK_PADDING + 50,
      status: 1,
      color: BRICK_COLORS[r],
      points: BRICK_POINTS[r],
    }))
  )

const Breakout = () => {
  const [isClient, setIsClient] = useState(false)
  const gameAreaRef = useRef<HTMLDivElement>(null)
  const [isPaused, setIsPaused] = useState(false)

  // The simulation lives in refs and is copied into React state once per frame.
  const simRef = useRef<BreakoutState>(createInitialState())
  const bricksRef = useRef<Brick[][]>([])
  const bricksLeftRef = useRef(BRICK_ROW_COUNT * BRICK_COLUMN_COUNT)
  const keysRef = useRef({ left: false, right: false })

  const [gameState, setGameState] = useState<BreakoutState>(simRef.current)
  const [bricks, setBricks] = useState<Brick[][]>([])

  const resetGame = useCallback(() => {
    simRef.current = createInitialState()
    bricksRef.current = createBricks()
    bricksLeftRef.current = BRICK_ROW_COUNT * BRICK_COLUMN_COUNT
    setGameState({ ...simRef.current })
    setBricks(bricksRef.current)
    setIsPaused(false)
  }, [])

  const startGame = useCallback(() => {
    const sim = simRef.current
    if (sim.gameStarted || sim.gameOver || sim.gameWon) return
    sim.ballSpeedX = (Math.random() > 0.5 ? 1 : -1) * (3 + sim.level * 0.5)
    sim.ballSpeedY = -4 - sim.level * 0.3
    sim.gameStarted = true
    setGameState({ ...sim })
    playTone(540, 120, 0.05, 'square')
  }, [])

  useEffect(() => {
    setIsClient(true)
    resetGame()
  }, [resetGame])

  const isRunning = gameState.gameStarted && !isPaused && !gameState.gameOver && !gameState.gameWon

  useEffect(() => {
    if (!isClient || !isRunning) return

    /** Removes the first brick the ball overlaps and bounces off its nearest side. */
    const hitBrick = (): boolean => {
      const sim = simRef.current
      for (let c = 0; c < bricksRef.current.length; c++) {
        const column = bricksRef.current[c]
        for (let r = 0; r < column.length; r++) {
          const brick = column[r]
          if (brick.status !== 1) continue

          const overlapX = BRICK_WIDTH / 2 + BALL_RADIUS - Math.abs(sim.ballX - (brick.x + BRICK_WIDTH / 2))
          const overlapY = BRICK_HEIGHT / 2 + BALL_RADIUS - Math.abs(sim.ballY - (brick.y + BRICK_HEIGHT / 2))
          if (overlapX <= 0 || overlapY <= 0) continue

          // The shallower overlap tells us which side was hit.
          if (overlapX < overlapY) {
            const fromLeft = sim.ballX < brick.x + BRICK_WIDTH / 2
            sim.ballSpeedX = Math.abs(sim.ballSpeedX) * (fromLeft ? -1 : 1)
            sim.ballX += overlapX * (fromLeft ? -1 : 1)
          } else {
            const fromTop = sim.ballY < brick.y + BRICK_HEIGHT / 2
            sim.ballSpeedY = Math.abs(sim.ballSpeedY) * (fromTop ? -1 : 1)
            sim.ballY += overlapY * (fromTop ? -1 : 1)
          }

          bricksRef.current = bricksRef.current.map((col, ci) =>
            ci === c ? col.map((b, ri) => (ri === r ? { ...b, status: 0 } : b)) : col
          )
          bricksLeftRef.current--
          sim.score += brick.points
          playTone(460, 70, 0.04, 'sine')
          return true
        }
      }
      return false
    }

    /** Advances the ball a short distance. Returns true when bricks changed. */
    const moveBall = (frames: number): boolean => {
      const sim = simRef.current
      sim.ballX += sim.ballSpeedX * frames
      sim.ballY += sim.ballSpeedY * frames

      // Side walls
      if (sim.ballX <= BALL_RADIUS) {
        sim.ballX = BALL_RADIUS
        sim.ballSpeedX = Math.abs(sim.ballSpeedX)
        playTone(360, 48, 0.03, 'sine')
      } else if (sim.ballX >= GAME_WIDTH - BALL_RADIUS) {
        sim.ballX = GAME_WIDTH - BALL_RADIUS
        sim.ballSpeedX = -Math.abs(sim.ballSpeedX)
        playTone(360, 48, 0.03, 'sine')
      }

      // Top wall
      if (sim.ballY <= BALL_RADIUS) {
        sim.ballY = BALL_RADIUS
        sim.ballSpeedY = Math.abs(sim.ballSpeedY)
        playTone(340, 40, 0.03, 'sine')
      }

      // Paddle: where the ball lands on it decides the angle it leaves at
      const overPaddle = sim.ballX >= sim.paddleX - BALL_RADIUS && sim.ballX <= sim.paddleX + PADDLE_WIDTH + BALL_RADIUS
      const atPaddleHeight = sim.ballY + BALL_RADIUS >= PADDLE_TOP && sim.ballY - BALL_RADIUS <= PADDLE_TOP + PADDLE_HEIGHT
      if (sim.ballSpeedY > 0 && overPaddle && atPaddleHeight) {
        const hitPos = clamp((sim.ballX - sim.paddleX) / PADDLE_WIDTH, 0, 1)
        const angle = (hitPos - 0.5) * 2 * MAX_PADDLE_ANGLE
        const speed = Math.hypot(sim.ballSpeedX, sim.ballSpeedY)
        sim.ballSpeedX = speed * Math.sin(angle)
        sim.ballSpeedY = -speed * Math.cos(angle)
        sim.ballY = PADDLE_TOP - BALL_RADIUS
        playTone(420, 55, 0.04, 'sine')
      }

      // Ball fell past the paddle
      if (sim.ballY - BALL_RADIUS > GAME_HEIGHT) {
        sim.lives--
        if (sim.lives <= 0) {
          sim.lives = 0
          sim.gameOver = true
          playTone(240, 220, 0.05, 'sine')
        } else {
          Object.assign(sim, RESTING_BALL)
        }
        return false
      }

      const brickChanged = hitBrick()
      if (brickChanged && bricksLeftRef.current === 0) {
        sim.gameWon = true
        playTone(640, 150, 0.045, 'sine')
      }
      return brickChanged
    }

    let lastTime = performance.now()
    let animationFrameId = requestAnimationFrame(function gameLoop(now: number) {
      const sim = simRef.current
      // Cap the step so a slow frame cannot throw the ball across the screen.
      const frames = Math.max(0, Math.min(now - lastTime, FRAME_MS * 2)) / FRAME_MS
      lastTime = now

      if (keysRef.current.left) sim.paddleX -= KEYBOARD_PADDLE_SPEED * frames
      if (keysRef.current.right) sim.paddleX += KEYBOARD_PADDLE_SPEED * frames
      sim.paddleX = clamp(sim.paddleX, 0, GAME_WIDTH - PADDLE_WIDTH)

      // Move in small slices so a fast ball cannot pass through a brick or the paddle.
      const distance = Math.hypot(sim.ballSpeedX, sim.ballSpeedY) * frames
      const slices = Math.max(1, Math.ceil(distance / BALL_RADIUS))
      let bricksChanged = false
      for (let i = 0; i < slices && sim.gameStarted && !sim.gameOver && !sim.gameWon; i++) {
        if (moveBall(frames / slices)) bricksChanged = true
      }

      if (bricksChanged) setBricks(bricksRef.current)
      setGameState({ ...sim })
      if (sim.gameStarted && !sim.gameOver && !sim.gameWon) {
        animationFrameId = requestAnimationFrame(gameLoop)
      }
    })

    return () => cancelAnimationFrame(animationFrameId)
  }, [isClient, isRunning])

  const movePaddleTo = useCallback((clientX: number) => {
    const area = gameAreaRef.current
    if (!area) return
    const rect = area.getBoundingClientRect()
    const x = (clientX - rect.left) * (GAME_WIDTH / rect.width) - PADDLE_WIDTH / 2
    const paddleX = clamp(x, 0, GAME_WIDTH - PADDLE_WIDTH)
    simRef.current.paddleX = paddleX
    setGameState(prev => ({ ...prev, paddleX }))
  }, [])

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => movePaddleTo(e.clientX),
    [movePaddleTo]
  )

  const handleTouchMove = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => movePaddleTo(e.touches[0].clientX),
    [movePaddleTo]
  )

  const togglePause = useCallback(() => {
    const sim = simRef.current
    if (sim.gameStarted && !sim.gameOver && !sim.gameWon) {
      setIsPaused(paused => !paused)
    }
  }, [])

  // Space starts / pauses, arrow keys (or A and D) move the paddle
  useEffect(() => {
    const setKey = (e: KeyboardEvent, pressed: boolean) => {
      const key = e.key.toLowerCase()
      if (key === 'arrowleft' || key === 'a') keysRef.current.left = pressed
      else if (key === 'arrowright' || key === 'd') keysRef.current.right = pressed
      else return
      e.preventDefault()
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (isNotGameKey(e) || isSpaceOnButton(e)) return
      if (e.key === ' ') {
        e.preventDefault()
        if (e.repeat) return
        if (simRef.current.gameStarted) togglePause()
        else startGame()
        return
      }
      setKey(e, true)
    }
    const onKeyUp = (e: KeyboardEvent) => setKey(e, false)
    // If the window loses focus the key-up never arrives, so let go of everything.
    const releaseKeys = () => {
      keysRef.current = { left: false, right: false }
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', releaseKeys)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', releaseKeys)
    }
  }, [startGame, togglePause])

  if (!isClient) return null

  return (
    <div className="flex flex-col items-center justify-center p-2 sm:p-4">
      <div className="mb-4 text-center">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-red-400 pixel-text animate-pulse mb-2 drop-shadow-lg">
          🧱 BREAKOUT ARCADE 🧱
        </h2>
        <div className="text-sm sm:text-base text-white/80 mb-2">
          Break all the bricks to win! Don't let the ball fall!
        </div>
        <div className="flex justify-center gap-4 sm:gap-8 text-base sm:text-xl font-bold">
          <div className="flex items-center gap-2">
            <span className="text-yellow-400">SCORE</span>
            <div className="bg-yellow-400 text-black px-2 py-1 rounded font-mono">
              {gameState.score.toString().padStart(6, '0')}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-red-400">LIVES</span>
            <div className="flex gap-1">
              {Array.from({ length: 3 }, (_, i) => (
                <div key={i} className={`w-4 h-4 rounded-full ${
                  i < gameState.lives ? 'bg-red-400' : 'bg-gray-600'
                }`} />
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-purple-400">LEVEL</span>
            <div className="bg-purple-400 text-black px-2 py-1 rounded font-mono">
              {gameState.level}
            </div>
          </div>
        </div>
      </div>
      
      <div
        ref={gameAreaRef}
        className="relative w-full max-w-2xl bg-black border-4 border-red-500 overflow-hidden rounded-lg shadow-2xl"
        style={{
          aspectRatio: `${GAME_WIDTH}/${GAME_HEIGHT}`,
          touchAction: 'none',
          backgroundImage: `
            linear-gradient(90deg, rgba(255, 0, 0, 0.1) 1px, transparent 1px),
            linear-gradient(rgba(255, 0, 0, 0.1) 1px, transparent 1px),
            radial-gradient(circle at 50% 50%, rgba(255, 0, 0, 0.1) 0%, transparent 70%)
          `,
          backgroundSize: '30px 30px, 30px 30px, 100% 100%'
        }}
        onMouseMove={handleMouseMove}
        onTouchMove={handleTouchMove}
        onClick={!gameState.gameStarted ? startGame : undefined}
      >
        {/* Bricks */}
        {bricks.map((column, c) =>
          column.map((brick, r) =>
            brick.status === 1 ? (
              <motion.div
                key={`${c}-${r}`}
                className="absolute border-2 border-white/20"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: (c + r) * 0.05 }}
                style={{
                  left: `${(brick.x / GAME_WIDTH) * 100}%`,
                  top: `${(brick.y / GAME_HEIGHT) * 100}%`,
                  width: `${(BRICK_WIDTH / GAME_WIDTH) * 100}%`,
                  height: `${(BRICK_HEIGHT / GAME_HEIGHT) * 100}%`,
                  backgroundColor: brick.color,
                  boxShadow: `0 0 10px ${brick.color}, inset 0 0 10px rgba(255,255,255,0.3)`,
                  backgroundImage: `
                    linear-gradient(45deg, rgba(255,255,255,0.2) 25%, transparent 25%),
                    linear-gradient(-45deg, rgba(255,255,255,0.2) 25%, transparent 25%),
                    linear-gradient(45deg, transparent 75%, rgba(255,255,255,0.2) 75%),
                    linear-gradient(-45deg, transparent 75%, rgba(255,255,255,0.2) 75%)
                  `,
                  backgroundSize: '8px 8px',
                  backgroundPosition: '0 0, 0 4px, 4px -4px, -4px 0px'
                }}
              />
            ) : null
          )
        )}
        
        {/* Paddle */}
        <div 
          className="absolute bg-cyan-400 border-2 border-cyan-200 rounded"
          style={{
            left: `${(gameState.paddleX / GAME_WIDTH) * 100}%`,
            bottom: `${(10 / GAME_HEIGHT) * 100}%`,
            width: `${(PADDLE_WIDTH / GAME_WIDTH) * 100}%`,
            height: `${(PADDLE_HEIGHT / GAME_HEIGHT) * 100}%`,
            boxShadow: '0 0 15px rgba(0, 255, 255, 0.8), inset 0 0 10px rgba(255,255,255,0.5)',
            backgroundImage: 'linear-gradient(90deg, rgba(255,255,255,0.5) 0%, rgba(0,255,255,1) 50%, rgba(255,255,255,0.5) 100%)'
          }}
        />

        {/* Ball */}
        <motion.div 
          className="absolute bg-yellow-400 rounded-full border-2 border-yellow-200"
          animate={{ 
            scale: [1, 1.1, 1],
            boxShadow: [
              '0 0 15px rgba(255, 255, 0, 0.8)',
              '0 0 25px rgba(255, 255, 0, 1)',
              '0 0 15px rgba(255, 255, 0, 0.8)'
            ]
          }}
          transition={{ duration: 0.3, repeat: Infinity }}
          style={{
            left: `${((gameState.ballX - BALL_RADIUS) / GAME_WIDTH) * 100}%`,
            top: `${((gameState.ballY - BALL_RADIUS) / GAME_HEIGHT) * 100}%`,
            width: `${(BALL_RADIUS * 2 / GAME_WIDTH) * 100}%`,
            height: `${(BALL_RADIUS * 2 / GAME_HEIGHT) * 100}%`,
            backgroundImage: 'radial-gradient(circle at 30% 30%, rgba(255, 255, 255, 0.8) 0%, rgba(255, 255, 0, 1) 100%)'
          }}
        />
        
        {/* Game Instructions */}
        {!gameState.gameStarted && !gameState.gameOver && !gameState.gameWon && (
          <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center rounded-lg">
            <motion.div 
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-center bg-black/60 border-2 border-cyan-400 rounded-lg p-4 sm:p-6"
            >
              <div className="text-4xl mb-4">🎮</div>
              <h3 className="text-xl sm:text-2xl font-bold text-cyan-400 pixel-text mb-4">
                READY TO PLAY?
              </h3>
              <div className="text-sm sm:text-base text-white/80 mb-6 space-y-2">
                <p>• Move paddle with mouse or touch</p>
                <p>• Break all bricks to win!</p>
                <p>• Don't let the ball fall!</p>
                <p className="text-yellow-400">• Press SPACE to pause</p>
              </div>
              <motion.button
                onClick={startGame}
                className="px-4 sm:px-6 py-2 sm:py-3 bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-700 hover:to-orange-700 text-white font-bold rounded-lg text-base sm:text-xl pixel-text border-2 border-red-400 shadow-lg"
                whileHover={{ scale: 1.05, boxShadow: "0 0 20px rgba(255, 0, 0, 0.6)" }}
                whileTap={{ scale: 0.95 }}
              >
                🚀 START GAME
              </motion.button>
            </motion.div>
          </div>
        )}

        {/* Pause Overlay */}
        {isPaused && gameState.gameStarted && (
          <div className="absolute inset-0 bg-black/80 flex items-center justify-center rounded-lg">
            <motion.div 
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-center bg-black/60 border-2 border-yellow-400 rounded-lg p-4 sm:p-6"
            >
              <div className="text-4xl mb-4">⏸️</div>
              <h3 className="text-xl sm:text-2xl font-bold text-yellow-400 pixel-text mb-4">
                PAUSED
              </h3>
              <motion.button
                onClick={togglePause}
                className="px-4 sm:px-6 py-2 sm:py-3 bg-gradient-to-r from-yellow-600 to-orange-600 hover:from-yellow-700 hover:to-orange-700 text-white font-bold rounded-lg text-base sm:text-xl pixel-text border-2 border-yellow-400 shadow-lg"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                ▶️ RESUME
              </motion.button>
            </motion.div>
          </div>
        )}

        {/* Game Over/Win Overlay */}
        {(gameState.gameOver || gameState.gameWon) && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center rounded-lg"
          >
            <div className="text-center bg-black/60 border-2 border-red-400 rounded-lg p-4 sm:p-6 shadow-2xl">
              <div className="text-5xl sm:text-6xl mb-4">
                {gameState.gameWon ? "🏆" : "💀"}
              </div>
              <p className="text-2xl sm:text-3xl md:text-4xl font-bold text-white mb-2 pixel-text drop-shadow-lg">
                {gameState.gameWon ? "🎉 LEVEL COMPLETE! 🎉" : "💀 GAME OVER 💀"}
              </p>
              <p className="text-lg sm:text-xl text-yellow-400 mb-6 font-bold">
                FINAL SCORE: {gameState.score.toString().padStart(6, '0')}
              </p>
              <motion.button
                onClick={resetGame}
                className="px-4 sm:px-6 py-2 sm:py-3 bg-gradient-to-r from-red-600 to-purple-600 hover:from-red-700 hover:to-purple-700 text-white font-bold rounded-lg text-base sm:text-xl pixel-text border-2 border-red-400 shadow-lg"
                whileHover={{ scale: 1.05, boxShadow: "0 0 20px rgba(255, 0, 0, 0.6)" }}
                whileTap={{ scale: 0.95 }}
              >
                🎮 PLAY AGAIN
              </motion.button>
            </div>
          </motion.div>
        )}
        
        {/* Mobile Instructions */}
        {gameState.gameStarted && !isPaused && !gameState.gameOver && !gameState.gameWon && (
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 text-xs text-white/60 text-center block sm:hidden">
            Touch and drag to move paddle
          </div>
        )}
      </div>
    </div>
  )
}

export default Breakout
