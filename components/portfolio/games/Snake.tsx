"use client"

import type React from "react"
import { useState, useEffect, useRef, useCallback } from "react"
import { playTone } from "@/lib/audio"
import { motion } from "framer-motion"
import { isNotGameKey, isSpaceOnButton } from "./keyboard"

interface Point {
  x: number
  y: number
}

const BOARD_SIZE = 20
const INITIAL_SNAKE: Point[] = [{ x: 10, y: 10 }]
const INITIAL_FOOD: Point = { x: 5, y: 5 }
const INITIAL_DIRECTION: Point = { x: 0, y: -1 }
const INITIAL_SPEED = 150 // ms per step
const FASTEST_SPEED = 80
const SPEED_STEP = 10
const POINTS_PER_FOOD = 10
const POINTS_PER_SPEED_UP = 50
const MAX_QUEUED_TURNS = 2

const KEY_DIRECTIONS: Record<string, Point> = {
  arrowup: { x: 0, y: -1 },
  w: { x: 0, y: -1 },
  arrowdown: { x: 0, y: 1 },
  s: { x: 0, y: 1 },
  arrowleft: { x: -1, y: 0 },
  a: { x: -1, y: 0 },
  arrowright: { x: 1, y: 0 },
  d: { x: 1, y: 0 },
}

const samePoint = (a: Point, b: Point) => a.x === b.x && a.y === b.y

/** Picks a random free cell, or null when the snake fills the whole board. */
const randomFreeCell = (snake: Point[]): Point | null => {
  const free: Point[] = []
  for (let x = 0; x < BOARD_SIZE; x++) {
    for (let y = 0; y < BOARD_SIZE; y++) {
      if (!snake.some((segment) => segment.x === x && segment.y === y)) free.push({ x, y })
    }
  }
  return free.length ? free[Math.floor(Math.random() * free.length)] : null
}

const Snake = () => {
  const [isClient, setIsClient] = useState(false)
  const [snake, setSnake] = useState(INITIAL_SNAKE)
  const [food, setFood] = useState(INITIAL_FOOD)
  const [gameOver, setGameOver] = useState(false)
  const [score, setScore] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [speed, setSpeed] = useState(INITIAL_SPEED)

  // The live game is kept in refs so one step never works from stale values.
  const snakeRef = useRef<Point[]>(INITIAL_SNAKE)
  const foodRef = useRef<Point>(INITIAL_FOOD)
  const scoreRef = useRef(0)
  const directionRef = useRef<Point>(INITIAL_DIRECTION)
  // Turns wait here and are applied one per step, so two quick key presses
  // can never fold the snake back onto itself.
  const turnQueueRef = useRef<Point[]>([])

  useEffect(() => {
    setIsClient(true)
  }, [])

  const resetGame = useCallback(() => {
    snakeRef.current = INITIAL_SNAKE
    foodRef.current = INITIAL_FOOD
    scoreRef.current = 0
    directionRef.current = INITIAL_DIRECTION
    turnQueueRef.current = []
    setSnake(INITIAL_SNAKE)
    setFood(INITIAL_FOOD)
    setGameOver(false)
    setScore(0)
    setIsPaused(false)
    setIsPlaying(false)
    setSpeed(INITIAL_SPEED)
  }, [])

  const startGame = useCallback(() => {
    if (isPlaying) return
    resetGame()
    setIsPlaying(true)
    playTone(420, 120, 0.045, 'sine')
  }, [isPlaying, resetGame])

  const togglePause = useCallback(() => {
    if (!isPlaying || gameOver) return
    playTone(isPaused ? 360 : 280, 80, 0.035, 'sine')
    setIsPaused(!isPaused)
  }, [isPlaying, gameOver, isPaused])

  const endGame = useCallback(() => {
    setGameOver(true)
    setIsPlaying(false)
    playTone(240, 200, 0.055, 'sine')
  }, [])

  const moveSnake = useCallback(() => {
    const nextTurn = turnQueueRef.current.shift()
    if (nextTurn) directionRef.current = nextTurn

    const body = snakeRef.current
    const head = { x: body[0].x + directionRef.current.x, y: body[0].y + directionRef.current.y }

    if (head.x < 0 || head.x >= BOARD_SIZE || head.y < 0 || head.y >= BOARD_SIZE) {
      endGame()
      return
    }

    const ateFood = samePoint(head, foodRef.current)
    // The tail moves out of the way this step unless the snake is growing.
    const solidBody = ateFood ? body : body.slice(0, -1)
    if (solidBody.some((segment) => samePoint(segment, head))) {
      endGame()
      return
    }

    const nextSnake = [head, ...solidBody]
    snakeRef.current = nextSnake
    setSnake(nextSnake)
    if (!ateFood) return

    scoreRef.current += POINTS_PER_FOOD
    setScore(scoreRef.current)
    playTone(480, 80, 0.04, 'sine')
    if (scoreRef.current % POINTS_PER_SPEED_UP === 0) {
      setSpeed((current) => Math.max(FASTEST_SPEED, current - SPEED_STEP))
      playTone(540, 90, 0.04, 'sine')
    }

    const nextFood = randomFreeCell(nextSnake)
    if (!nextFood) {
      endGame() // board is full: nothing left to eat
      return
    }
    foodRef.current = nextFood
    setFood(nextFood)
  }, [endGame])

  useEffect(() => {
    if (!isPlaying || gameOver || isPaused) return
    const timer = setInterval(moveSnake, speed)
    return () => clearInterval(timer)
  }, [moveSnake, speed, isPlaying, gameOver, isPaused])

  const queueTurn = useCallback((turn: Point) => {
    const queue = turnQueueRef.current
    if (queue.length >= MAX_QUEUED_TURNS) return
    // Compare with the last turn already planned, not the last one drawn.
    const heading = queue[queue.length - 1] ?? directionRef.current
    const sameAxis = heading.x === turn.x || heading.y === turn.y
    const isHorizontal = heading.x !== 0
    if (sameAxis && (isHorizontal ? turn.x !== 0 : turn.y !== 0)) return // same way or straight back
    queue.push(turn)
  }, [])

  const handleKeyPress = useCallback((e: KeyboardEvent) => {
    if (isNotGameKey(e) || isSpaceOnButton(e)) return
    if (e.key === ' ') {
      e.preventDefault()
      if (e.repeat) return
      // Space starts a new game, and pauses or resumes one in progress
      if (isPlaying) togglePause()
      else startGame()
      return
    }

    const turn = KEY_DIRECTIONS[e.key.toLowerCase()]
    if (!turn || !isPlaying || isPaused || gameOver) return
    e.preventDefault() // stop the arrow keys from scrolling the page
    queueTurn(turn)
  }, [isPlaying, isPaused, gameOver, togglePause, startGame, queueTurn])

  useEffect(() => {
    window.addEventListener('keydown', handleKeyPress)
    return () => window.removeEventListener('keydown', handleKeyPress)
  }, [handleKeyPress])

  // Mobile touch controls
  const handleTouchDirection = (newDirection: Point) => {
    if (!isPlaying || isPaused || gameOver) return
    queueTurn(newDirection)
  }

  if (!isClient) return null

  return (
    <div className="flex flex-col items-center justify-center p-2 sm:p-4 text-center">
      <div className="mb-2 sm:mb-4">
        <h2 className="text-2xl sm:text-4xl font-bold text-green-400 pixel-text animate-pulse mb-2">
          🐍 SNAKE GAME 🐍
        </h2>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-6 mb-2">
          <div className="text-lg sm:text-xl font-bold text-yellow-400">
            SCORE: <span className="text-white">{score}</span>
          </div>
          <div className="text-lg sm:text-xl font-bold text-cyan-400">
            SPEED: <span className="text-white">{Math.floor((200 - speed) / 10)}</span>
          </div>
        </div>
      </div>

      <div 
        className="relative bg-black border-4 border-green-500 rounded-lg shadow-2xl mb-4"
        style={{
          width: Math.min(400, window.innerWidth - 40),
          height: Math.min(400, window.innerWidth - 40),
          boxSizing: 'content-box', // the border sits outside the grid, so the last row and column fit
          backgroundImage: `
            linear-gradient(90deg, rgba(0, 255, 0, 0.05) 1px, transparent 1px),
            linear-gradient(rgba(0, 255, 0, 0.05) 1px, transparent 1px)
          `,
          backgroundSize: `${Math.min(400, window.innerWidth - 40) / BOARD_SIZE}px ${Math.min(400, window.innerWidth - 40) / BOARD_SIZE}px`
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-green-900/20 to-black/50"></div>
        
        {/* Snake */}
        {snake.map((segment, index) => (
          <div
            key={index}
            className={`absolute transition-all duration-75 ${
              index === 0 
                ? 'bg-yellow-400 border-2 border-yellow-200 shadow-lg shadow-yellow-400/50' 
                : 'bg-green-400 border border-green-200'
            }`}
            style={{
              left: `${(segment.x * (Math.min(400, window.innerWidth - 40) / BOARD_SIZE))}px`,
              top: `${(segment.y * (Math.min(400, window.innerWidth - 40) / BOARD_SIZE))}px`,
              width: `${Math.min(400, window.innerWidth - 40) / BOARD_SIZE - 1}px`,
              height: `${Math.min(400, window.innerWidth - 40) / BOARD_SIZE - 1}px`,
              borderRadius: index === 0 ? '50%' : '2px',
              boxShadow: index === 0 ? '0 0 15px rgba(255, 255, 0, 0.6)' : '0 0 5px rgba(0, 255, 0, 0.4)'
            }}
          >
            {index === 0 && (
              <div className="absolute inset-1 bg-yellow-300 rounded-full flex items-center justify-center text-xs">
                🐍
              </div>
            )}
          </div>
        ))}

        {/* Food */}
        <motion.div
          key={`${food.x}-${food.y}`}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="absolute bg-red-500 border-2 border-red-300 rounded-full shadow-lg shadow-red-500/50"
          style={{
            left: `${(food.x * (Math.min(400, window.innerWidth - 40) / BOARD_SIZE))}px`,
            top: `${(food.y * (Math.min(400, window.innerWidth - 40) / BOARD_SIZE))}px`,
            width: `${Math.min(400, window.innerWidth - 40) / BOARD_SIZE - 1}px`,
            height: `${Math.min(400, window.innerWidth - 40) / BOARD_SIZE - 1}px`,
            boxShadow: '0 0 15px rgba(255, 0, 0, 0.6)'
          }}
        >
          <div className="absolute inset-1 bg-red-400 rounded-full flex items-center justify-center text-xs">
            🍎
          </div>
        </motion.div>

        {/* Game Over/Pause Overlay */}
        {(gameOver || (!isPlaying && score > 0) || isPaused) && (
          <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center rounded">
            <div className="text-center p-4">
              {gameOver && (
                <div>
                  <div className="text-3xl sm:text-4xl font-bold text-red-500 mb-2 pixel-text animate-pulse">
                    GAME OVER! 💀
                  </div>
                  <div className="text-xl sm:text-2xl font-bold text-yellow-400 mb-4">
                    FINAL SCORE: {score}
                  </div>
                </div>
              )}
              {isPaused && !gameOver && (
                <div className="text-3xl sm:text-4xl font-bold text-yellow-400 mb-4 pixel-text animate-pulse">
                  ⏸️ PAUSED ⏸️
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Control Buttons */}
      <div className="flex flex-col items-center gap-4">
        <div className="flex gap-2">
          {!isPlaying ? (
            <motion.button
              onClick={startGame}
              className="px-4 sm:px-6 py-2 sm:py-3 bg-green-600 hover:bg-green-700 text-white font-bold rounded-lg border-2 border-green-400 pixel-text text-sm sm:text-base shadow-lg"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              🎮 START GAME
            </motion.button>
          ) : (
            <motion.button
              onClick={togglePause}
              className="px-4 sm:px-6 py-2 sm:py-3 bg-yellow-600 hover:bg-yellow-700 text-white font-bold rounded-lg border-2 border-yellow-400 pixel-text text-sm sm:text-base shadow-lg"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              {isPaused ? "▶️ RESUME" : "⏸️ PAUSE"}
            </motion.button>
          )}
          
          {(gameOver || score > 0) && (
            <motion.button
              onClick={resetGame}
              className="px-4 sm:px-6 py-2 sm:py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg border-2 border-red-400 pixel-text text-sm sm:text-base shadow-lg"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              🔄 RESET
            </motion.button>
          )}
        </div>

        {/* Mobile Controls */}
        <div className="block sm:hidden">
          <div className="text-xs text-gray-400 mb-2 text-center">Touch controls:</div>
          <div className="grid grid-cols-3 gap-1 w-32">
            <div></div>
            <motion.button
              onTouchStart={() => handleTouchDirection({ x: 0, y: -1 })}
              className="bg-purple-600 hover:bg-purple-700 text-white font-bold p-2 min-h-[44px] rounded border border-purple-400 text-lg active:brightness-90"
              whileTap={{ scale: 0.95 }}
            >
              ⬆️
            </motion.button>
            <div></div>

            <motion.button
              onTouchStart={() => handleTouchDirection({ x: -1, y: 0 })}
              className="bg-purple-600 hover:bg-purple-700 text-white font-bold p-2 min-h-[44px] rounded border border-purple-400 text-lg active:brightness-90"
              whileTap={{ scale: 0.95 }}
            >
              ⬅️
            </motion.button>
            <motion.button
              onClick={togglePause}
              className="bg-yellow-600 hover:bg-yellow-700 text-white font-bold p-2 min-h-[44px] rounded border border-yellow-400 text-xs active:brightness-90"
              whileTap={{ scale: 0.95 }}
            >
              ⏸️
            </motion.button>
            <motion.button
              onTouchStart={() => handleTouchDirection({ x: 1, y: 0 })}
              className="bg-purple-600 hover:bg-purple-700 text-white font-bold p-2 min-h-[44px] rounded border border-purple-400 text-lg active:brightness-90"
              whileTap={{ scale: 0.95 }}
            >
              ➡️
            </motion.button>

            <div></div>
            <motion.button
              onTouchStart={() => handleTouchDirection({ x: 0, y: 1 })}
              className="bg-purple-600 hover:bg-purple-700 text-white font-bold p-2 min-h-[44px] rounded border border-purple-400 text-lg active:brightness-90"
              whileTap={{ scale: 0.95 }}
            >
              ⬇️
            </motion.button>
            <div></div>
          </div>
        </div>

        {/* Desktop Instructions */}
        <div className="hidden sm:block text-xs text-gray-400 text-center max-w-md">
          <div className="mb-1">🎮 Use arrow keys to move • Space to pause</div>
          <div>🍎 Eat apples to grow • Avoid walls and yourself!</div>
        </div>
      </div>
    </div>
  )
}

export default Snake