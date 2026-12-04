"use client"

import type React from "react"
import { useState, useEffect, useRef, useCallback } from "react"
import { playTone } from "@/lib/audio"
import { motion } from "framer-motion"
import { isNotGameKey } from "./keyboard"

const WIN_SCORE = 5
const PADDLE_INSET = 15 // distance of each paddle from its wall, in px
const FRAME_MS = 1000 / 60 // speeds below are "px per frame at 60 fps"
const SERVE_SPEED = 4.5
const MAX_BALL_SPEED = 11
const SPEED_UP_PER_HIT = 1.06
const MAX_BOUNCE_ANGLE = Math.PI / 3.5
const AI_SPEED = 3.7
const AI_DEAD_ZONE = 8
const KEYBOARD_SPEED = 7
const SERVE_PAUSE_MS = 600

interface PongState {
  ballX: number
  ballY: number
  ballSpeedX: number
  ballSpeedY: number
  playerY: number
  aiY: number
  playerScore: number
  aiScore: number
  gameOver: boolean
}

interface CourtSize {
  width: number
  height: number
  paddleWidth: number
  paddleHeight: number
  ballSize: number
}

const DEFAULT_COURT: CourtSize = { width: 600, height: 450, paddleWidth: 16, paddleHeight: 96, ballSize: 20 }

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max))

const serve = (court: CourtSize, direction: 1 | -1) => ({
  ballX: court.width / 2 - court.ballSize / 2,
  ballY: court.height / 2 - court.ballSize / 2,
  ballSpeedX: SERVE_SPEED * direction,
  ballSpeedY: (Math.random() < 0.5 ? -1 : 1) * (1.5 + Math.random() * 1.5),
})

const createInitialState = (court: CourtSize): PongState => ({
  ...serve(court, 1),
  playerY: court.height / 2 - court.paddleHeight / 2,
  aiY: court.height / 2 - court.paddleHeight / 2,
  playerScore: 0,
  aiScore: 0,
  gameOver: false,
})

const Pong = () => {
  const [isClient, setIsClient] = useState(false)
  const gameAreaRef = useRef<HTMLDivElement>(null)
  const ballRef = useRef<HTMLDivElement>(null)
  const playerPaddleRef = useRef<HTMLDivElement>(null)

  // The simulation lives in refs and is copied into React state once per frame,
  // so the physics never depends on render timing.
  const courtRef = useRef<CourtSize>(DEFAULT_COURT)
  const simRef = useRef<PongState>(createInitialState(DEFAULT_COURT))
  const servePauseRef = useRef(SERVE_PAUSE_MS)
  const keysRef = useRef({ up: false, down: false })
  const [gameState, setGameState] = useState<PongState>(simRef.current)

  useEffect(() => {
    setIsClient(true)
  }, [])

  // Read the real sizes of the court, paddles and ball (they change with screen size).
  const measureCourt = useCallback(() => {
    const area = gameAreaRef.current
    if (!area) return
    const court: CourtSize = {
      width: area.clientWidth,
      height: area.clientHeight,
      paddleWidth: playerPaddleRef.current?.offsetWidth ?? DEFAULT_COURT.paddleWidth,
      paddleHeight: playerPaddleRef.current?.offsetHeight ?? DEFAULT_COURT.paddleHeight,
      ballSize: ballRef.current?.offsetWidth ?? DEFAULT_COURT.ballSize,
    }
    courtRef.current = court
    const sim = simRef.current
    sim.playerY = clamp(sim.playerY, 0, court.height - court.paddleHeight)
    sim.aiY = clamp(sim.aiY, 0, court.height - court.paddleHeight)
    // Keep the ball inside a court that just got smaller, so a resize cannot award a point.
    sim.ballX = clamp(sim.ballX, 0, Math.max(0, court.width - court.ballSize))
    sim.ballY = clamp(sim.ballY, 0, Math.max(0, court.height - court.ballSize))
  }, [])

  useEffect(() => {
    if (!isClient || !gameAreaRef.current) return
    measureCourt()
    simRef.current = createInitialState(courtRef.current)
    servePauseRef.current = SERVE_PAUSE_MS
    setGameState({ ...simRef.current })

    const observer = new ResizeObserver(measureCourt)
    observer.observe(gameAreaRef.current)
    return () => observer.disconnect()
  }, [isClient, measureCourt])

  useEffect(() => {
    if (!isClient || gameState.gameOver) return

    const step = (frames: number, elapsedMs: number) => {
      const sim = simRef.current
      const { width, height, paddleWidth, paddleHeight, ballSize } = courtRef.current
      if (width === 0 || height === 0) return // court is hidden: nothing to play on
      const maxPaddleY = height - paddleHeight

      // Keyboard control for the player paddle
      if (keysRef.current.up) sim.playerY -= KEYBOARD_SPEED * frames
      if (keysRef.current.down) sim.playerY += KEYBOARD_SPEED * frames
      sim.playerY = clamp(sim.playerY, 0, maxPaddleY)

      // AI follows the ball when it is coming, otherwise drifts back to the middle.
      // Its speed is capped, so sharp angles can beat it.
      const aiTarget = sim.ballSpeedX > 0 ? sim.ballY + ballSize / 2 - paddleHeight / 2 : maxPaddleY / 2
      const aiGap = aiTarget - sim.aiY
      if (Math.abs(aiGap) > AI_DEAD_ZONE) {
        sim.aiY += Math.sign(aiGap) * Math.min(Math.abs(aiGap), AI_SPEED * frames)
      }
      sim.aiY = clamp(sim.aiY, 0, maxPaddleY)

      // Short pause before each serve
      if (servePauseRef.current > 0) {
        servePauseRef.current -= elapsedMs
        return
      }

      sim.ballX += sim.ballSpeedX * frames
      sim.ballY += sim.ballSpeedY * frames

      // Top and bottom walls
      if (sim.ballY <= 0) {
        sim.ballY = 0
        sim.ballSpeedY = Math.abs(sim.ballSpeedY)
        playTone(360, 45, 0.03, "sine")
      } else if (sim.ballY >= height - ballSize) {
        sim.ballY = height - ballSize
        sim.ballSpeedY = -Math.abs(sim.ballSpeedY)
        playTone(360, 45, 0.03, "sine")
      }

      // Where the ball hits a paddle decides the angle it leaves at.
      const bounceOff = (paddleY: number, direction: 1 | -1) => {
        const offset = (sim.ballY + ballSize / 2 - (paddleY + paddleHeight / 2)) / (paddleHeight / 2)
        const angle = clamp(offset, -1, 1) * MAX_BOUNCE_ANGLE
        const speed = Math.min(MAX_BALL_SPEED, Math.hypot(sim.ballSpeedX, sim.ballSpeedY) * SPEED_UP_PER_HIT)
        sim.ballSpeedX = Math.cos(angle) * speed * direction
        sim.ballSpeedY = Math.sin(angle) * speed
        playTone(420, 55, 0.04, "sine")
      }
      const overlapsPaddle = (paddleY: number) => sim.ballY + ballSize > paddleY && sim.ballY < paddleY + paddleHeight

      const playerFace = PADDLE_INSET + paddleWidth
      const aiFace = width - PADDLE_INSET - paddleWidth
      if (sim.ballSpeedX < 0 && sim.ballX <= playerFace && sim.ballX + ballSize >= PADDLE_INSET && overlapsPaddle(sim.playerY)) {
        sim.ballX = playerFace
        bounceOff(sim.playerY, 1)
      } else if (sim.ballSpeedX > 0 && sim.ballX + ballSize >= aiFace && sim.ballX <= width - PADDLE_INSET && overlapsPaddle(sim.aiY)) {
        sim.ballX = aiFace - ballSize
        bounceOff(sim.aiY, -1)
      }

      // A point is scored once the ball has fully left the court
      const aiScored = sim.ballX + ballSize < 0
      const playerScored = sim.ballX > width
      if (aiScored || playerScored) {
        if (aiScored) sim.aiScore++
        else sim.playerScore++
        playTone(aiScored ? 300 : 540, 130, aiScored ? 0.045 : 0.05, "sine")
        Object.assign(sim, serve(courtRef.current, aiScored ? -1 : 1))
        servePauseRef.current = SERVE_PAUSE_MS

        if (sim.playerScore >= WIN_SCORE || sim.aiScore >= WIN_SCORE) {
          sim.gameOver = true
          playTone(240, 220, 0.055, "sine")
        }
      }
    }

    let lastTime = performance.now()
    const gameLoop = (now: number) => {
      // Cap the step so a background tab or a slow frame cannot teleport the ball.
      const elapsedMs = Math.max(0, Math.min(now - lastTime, FRAME_MS * 2))
      lastTime = now
      step(elapsedMs / FRAME_MS, elapsedMs)
      setGameState({ ...simRef.current })
      if (!simRef.current.gameOver) animationFrameId = requestAnimationFrame(gameLoop)
    }

    let animationFrameId = requestAnimationFrame(gameLoop)
    return () => cancelAnimationFrame(animationFrameId)
  }, [isClient, gameState.gameOver])

  // Arrow keys / W and S move the paddle
  useEffect(() => {
    const setKey = (e: KeyboardEvent, pressed: boolean) => {
      if (isNotGameKey(e)) return
      const key = e.key.toLowerCase()
      if (key === "arrowup" || key === "w") keysRef.current.up = pressed
      else if (key === "arrowdown" || key === "s") keysRef.current.down = pressed
      else return
      e.preventDefault()
    }
    const onKeyDown = (e: KeyboardEvent) => setKey(e, true)
    const onKeyUp = (e: KeyboardEvent) => setKey(e, false)
    // If the window loses focus the key-up never arrives, so let go of everything.
    const releaseKeys = () => {
      keysRef.current = { up: false, down: false }
    }
    window.addEventListener("keydown", onKeyDown)
    window.addEventListener("keyup", onKeyUp)
    window.addEventListener("blur", releaseKeys)
    return () => {
      window.removeEventListener("keydown", onKeyDown)
      window.removeEventListener("keyup", onKeyUp)
      window.removeEventListener("blur", releaseKeys)
    }
  }, [])

  const movePlayerTo = useCallback((clientY: number) => {
    const area = gameAreaRef.current
    if (!area) return
    const { height, paddleHeight } = courtRef.current
    const y = clientY - area.getBoundingClientRect().top - area.clientTop - paddleHeight / 2
    simRef.current.playerY = clamp(y, 0, height - paddleHeight)
  }, [])

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => movePlayerTo(e.clientY),
    [movePlayerTo]
  )

  const handleTouchMove = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => movePlayerTo(e.touches[0].clientY),
    [movePlayerTo]
  )

  const handleRestart = () => {
    measureCourt()
    simRef.current = createInitialState(courtRef.current)
    servePauseRef.current = SERVE_PAUSE_MS
    setGameState({ ...simRef.current })
  }

  if (!isClient) return null

  return (
    <div className="flex flex-col h-full max-h-full overflow-hidden p-2">
      <div className="flex-shrink-0 text-center mb-2">
        <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-cyan-400 pixel-text animate-pulse mb-1 drop-shadow-lg">
          🏓 PONG CLASSIC 🏓
        </h2>
        <div className="text-xs sm:text-sm text-white/80 mb-2">
          The original arcade legend - First to 5 wins!
        </div>
        <div className="flex justify-center gap-2 sm:gap-4 text-sm sm:text-lg font-bold">
          <div className="flex items-center gap-1 sm:gap-2">
            <span className="text-cyan-400">YOU</span>
            <div className="bg-cyan-400 text-black px-2 py-1 rounded font-mono text-sm sm:text-lg">
              {gameState.playerScore}
            </div>
          </div>
          <div className="text-white/50">VS</div>
          <div className="flex items-center gap-1 sm:gap-2">
            <div className="bg-red-500 text-white px-2 py-1 rounded font-mono text-sm sm:text-lg">
              {gameState.aiScore}
            </div>
            <span className="text-red-400">AI</span>
          </div>
        </div>
      </div>
      <div className="flex-1 flex items-center justify-center min-h-0">
        <div
          ref={gameAreaRef}
          className="relative w-full h-full max-w-2xl max-h-full bg-black border-2 sm:border-4 border-cyan-500 overflow-hidden cursor-none rounded-lg shadow-2xl"
          style={{
            aspectRatio: '4/3',
            touchAction: 'none',
            backgroundImage: `
              linear-gradient(90deg, rgba(0, 255, 255, 0.1) 1px, transparent 1px),
              linear-gradient(rgba(0, 255, 255, 0.1) 1px, transparent 1px),
              radial-gradient(circle at 50% 50%, rgba(0, 255, 255, 0.1) 0%, transparent 70%)
            `,
            backgroundSize: '40px 40px, 40px 40px, 100% 100%'
          }}
        onMouseMove={handleMouseMove}
        onTouchMove={handleTouchMove}
      >
        {/* Center Line */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-full border-l-4 border-dashed border-cyan-400/40"></div>
        
        {/* Score Display (In-game) */}
        <div className="absolute top-4 left-1/4 text-3xl sm:text-4xl md:text-5xl font-bold text-cyan-400/60 pixel-text">
          {gameState.playerScore}
        </div>
        <div className="absolute top-4 right-1/4 text-3xl sm:text-4xl md:text-5xl font-bold text-red-400/60 pixel-text">
          {gameState.aiScore}
        </div>
        
        {/* Power indicators */}
        <div className="absolute top-4 left-4 text-xs text-cyan-400/80 font-bold">
          PLAYER
        </div>
        <div className="absolute top-4 right-4 text-xs text-red-400/80 font-bold">
          AI
        </div>
        {/* Ball */}
        <motion.div
          ref={ballRef}
          className="absolute w-4 h-4 sm:w-5 sm:h-5 bg-yellow-400 rounded-full"
          style={{
            left: gameState.ballX,
            top: gameState.ballY,
            boxShadow: '0 0 15px rgba(255, 255, 0, 0.8), 0 0 30px rgba(255, 255, 0, 0.4)',
            backgroundImage: 'radial-gradient(circle at 30% 30%, rgba(255, 255, 255, 0.8) 0%, rgba(255, 255, 0, 1) 100%)'
          }}
          animate={{ 
            scale: [1, 1.1, 1],
            boxShadow: [
              '0 0 15px rgba(255, 255, 0, 0.8), 0 0 30px rgba(255, 255, 0, 0.4)',
              '0 0 20px rgba(255, 255, 0, 1), 0 0 40px rgba(255, 255, 0, 0.6)',
              '0 0 15px rgba(255, 255, 0, 0.8), 0 0 30px rgba(255, 255, 0, 0.4)'
            ]
          }}
          transition={{ duration: 0.5, repeat: Infinity }}
        />

        {/* Player Paddle */}
        <div
          ref={playerPaddleRef}
          className="absolute w-3 sm:w-4 md:w-5 h-20 sm:h-24 bg-cyan-400 rounded-sm"
          style={{
            left: 15,
            top: gameState.playerY,
            boxShadow: '0 0 15px rgba(0, 255, 255, 0.6), 0 0 30px rgba(0, 255, 255, 0.3)',
            backgroundImage: 'linear-gradient(90deg, rgba(255, 255, 255, 0.3) 0%, rgba(0, 255, 255, 1) 50%, rgba(255, 255, 255, 0.3) 100%)'
          }}
        />

        {/* AI Paddle */}
        <div
          className="absolute w-3 sm:w-4 md:w-5 h-20 sm:h-24 bg-red-500 rounded-sm"
          style={{
            right: 15,
            top: gameState.aiY,
            boxShadow: '0 0 15px rgba(255, 0, 0, 0.6), 0 0 30px rgba(255, 0, 0, 0.3)',
            backgroundImage: 'linear-gradient(90deg, rgba(255, 255, 255, 0.3) 0%, rgba(255, 0, 0, 1) 50%, rgba(255, 255, 255, 0.3) 100%)'
          }}
        />
        {gameState.gameOver && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center rounded-lg"
            style={{
              backgroundImage: `
                radial-gradient(circle at 50% 50%, rgba(138, 43, 226, 0.3) 0%, transparent 70%)
              `
            }}
          >
            <div className="text-center bg-black/60 border-2 border-cyan-500 rounded-lg p-4 sm:p-6 shadow-2xl">
              <div className="text-5xl sm:text-6xl mb-4">
                {gameState.playerScore > gameState.aiScore ? "🏆" : "💀"}
              </div>
              <p className="text-2xl sm:text-3xl md:text-4xl font-bold text-white mb-2 pixel-text drop-shadow-lg">
                {gameState.playerScore > gameState.aiScore ? "🎉 VICTORY! 🎉" : "💀 GAME OVER 💀"}
              </p>
              <div className="text-lg sm:text-xl text-cyan-400 mb-4">
                Final Score: {gameState.playerScore} - {gameState.aiScore}
              </div>
              <motion.button
                onClick={handleRestart}
                className="px-4 sm:px-6 py-2 sm:py-3 bg-gradient-to-r from-cyan-600 to-purple-600 hover:from-cyan-700 hover:to-purple-700 text-white font-bold rounded-lg text-base sm:text-xl pixel-text border-2 border-cyan-400 shadow-lg"
                whileHover={{ scale: 1.05, boxShadow: "0 0 20px rgba(0, 255, 255, 0.6)" }}
                whileTap={{ scale: 0.95 }}
              >
                🎮 PLAY AGAIN
              </motion.button>
            </div>
          </motion.div>
        )}
        
          {/* Mobile Instructions */}
          {!gameState.gameOver && (
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 text-xs text-white/60 text-center block sm:hidden">
              Touch and drag to move paddle
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Pong
