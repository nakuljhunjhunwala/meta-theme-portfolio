"use client"

import React, { useState, useEffect, useMemo, useCallback, useRef, Suspense } from "react"
import dynamic from "next/dynamic"
import { motion, AnimatePresence, useReducedMotion } from "framer-motion"
import { usePortfolioStore } from "@/stores/portfolioStore"
import { personalInfo } from "@/constants/portfolio"
import { Trophy, Heart, Coins } from "lucide-react"
import GameModal from "./GameModal"
import RetroAdventures from "./RetroAdventures"
import RetroAbout from "./retro/RetroAbout"
import RetroSkills from "./retro/RetroSkills"
import RetroProjects from "./retro/RetroProjects"
import RetroGames from "./retro/RetroGames"
import RetroContact from "./retro/RetroContact"
import { RETRO_GAME_COMPONENTS } from "./retro/gameRegistry"
import { useIsMobile, useRetroSound } from "./retro/hooks"
import type { GameState } from "./retro/types"
import "./retro/retro.css"

// The journey is a canvas game, so it is client-only and ships as its own chunk.
const RetroJourney = dynamic(() => import("./retro/journey/RetroJourney"), { ssr: false })

const SECTIONS = [
  { id: "about", label: "ABOUT", icon: "👤", color: "bg-blue-500" },
  { id: "journey", label: "JOURNEY", icon: "🎮", color: "bg-red-500" },
  { id: "skills", label: "SKILLS", icon: "⚡", color: "bg-yellow-500" },
  { id: "projects", label: "QUESTS", icon: "🎯", color: "bg-green-500" },
  { id: "adventures", label: "ADVENTURES", mobileLabel: "TRAVEL", icon: "🌟", color: "bg-pink-500" },
  { id: "games", label: "GAMES", icon: "🎮", color: "bg-purple-500" },
  { id: "contact", label: "CONTACT", icon: "📞", color: "bg-orange-500" },
] as const

const ACHIEVEMENT_TOAST_MS = 3000
const CLOUD_COUNT = { mobile: 3, desktop: 8 }
const COIN_COUNT = 10

const INITIAL_GAME_STATE: GameState = {
  score: 0,
  level: 1,
  lives: 3,
  coins: 0,
  achievements: [],
  currentGame: null,
}

export default function RetroPortfolio() {
  const [currentSection, setCurrentSection] = useState<string>("about")
  const [gameState, setGameState] = useState<GameState>(INITIAL_GAME_STATE)
  const [showAchievement, setShowAchievement] = useState<string | null>(null)
  const [activeGame, setActiveGame] = useState<string | null>(null)
  const prefersReducedMotion = useReducedMotion()
  const isMobile = useIsMobile()
  const playSound = useRetroSound()

  const unlockAchievement = usePortfolioStore((state) => state.unlockAchievement)

  // Achievements already earned this visit. A ref, so the unlock callback stays
  // stable and sections do not re-run their effects every time the score changes.
  const earnedAchievements = useRef<Set<string>>(new Set())
  const toastTimer = useRef<number | null>(null)

  useEffect(() => {
    unlockAchievement("retro-explorer")
    playSound("start")
  }, [unlockAchievement, playSound])

  useEffect(() => {
    return () => {
      if (toastTimer.current !== null) window.clearTimeout(toastTimer.current)
    }
  }, [])

  const addScore = useCallback(
    (points: number, playSound_: boolean = false) => {
      setGameState((prev) => ({ ...prev, score: prev.score + points }))
      if (playSound_) playSound("coin")
    },
    [playSound]
  )

  const addCoins = useCallback(
    (amount: number) => {
      setGameState((prev) => ({ ...prev, coins: prev.coins + amount }))
      playSound("coin")
    },
    [playSound]
  )

  const unlockRetroAchievement = useCallback(
    (achievement: string) => {
      if (earnedAchievements.current.has(achievement)) return
      earnedAchievements.current.add(achievement)

      setGameState((prev) => ({ ...prev, achievements: [...prev.achievements, achievement] }))
      setShowAchievement(achievement)
      unlockAchievement(achievement)
      playSound("achievement")

      if (toastTimer.current !== null) window.clearTimeout(toastTimer.current)
      toastTimer.current = window.setTimeout(() => {
        toastTimer.current = null
        setShowAchievement(null)
      }, ACHIEVEMENT_TOAST_MS)
    },
    [unlockAchievement, playSound]
  )

  const selectSection = useCallback(
    (sectionId: string) => {
      setCurrentSection(sectionId)
      addScore(10)
      addCoins(1)
    },
    [addScore, addCoins]
  )

  const closeGame = useCallback(() => setActiveGame(null), [])
  const backToAbout = useCallback(() => setCurrentSection("about"), [])

  // Random positions are picked once, not on every render, so the coins do not
  // jump each time the score changes. Phones get no coins: they covered the text.
  const floatingCoins = useMemo(
    () =>
      Array.from({ length: COIN_COUNT }, () => ({
        left: Math.random() * 100,
        top: 80 + Math.random() * 18,
        delay: Math.random() * 2,
      })),
    []
  )

  const inJourney = currentSection === "journey"

  const ActiveGame = activeGame ? RETRO_GAME_COMPONENTS[activeGame] : null

  return (
    <div
      className={`retro-root isolate min-h-screen bg-gradient-to-b from-blue-400 via-blue-500 to-blue-600 text-white font-mono relative overflow-hidden ${
        inJourney ? "retro-in-journey" : ""
      }`}
    >
      {/* Pixel clouds drifting behind everything (pure CSS, see retro.css) */}
      <div className="fixed inset-0 opacity-30 pointer-events-none -z-10" aria-hidden="true">
        {Array.from({ length: isMobile ? CLOUD_COUNT.mobile : CLOUD_COUNT.desktop }, (_, i) => {
          const duration = 40 + i * 9
          return (
            <div
              key={i}
              className="retro-cloud"
              style={
                {
                  top: `${8 + i * 10}%`,
                  "--retro-cloud-duration": `${duration}s`,
                  "--retro-cloud-delay": `${-(duration * ((i * 37) % 100)) / 100}s`,
                } as React.CSSProperties
              }
            />
          )
        })}
      </div>

      {/* Pixel grid overlay */}
      <div className="fixed inset-0 opacity-10 pointer-events-none -z-10">
        <div
          className="w-full h-full"
          style={{
            backgroundImage: `
              linear-gradient(rgba(255, 255, 255, 0.1) 1px, transparent 1px),
              linear-gradient(90deg, rgba(255, 255, 255, 0.1) 1px, transparent 1px)
            `,
            backgroundSize: "20px 20px",
          }}
        />
      </div>

      {/* HUD - Mario style - Mobile Optimized. Hidden in Journey mode, which renders its own full-screen
          HUD — otherwise this app-wide bar stacks visually on top of it. */}
      {!inJourney && (
      <div className="fixed top-0 left-0 right-0 z-50 bg-black border-b-4 border-yellow-400">
        {/* Mobile Header */}
        <div className="block sm:hidden p-2">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center space-x-2">
              <span className="text-yellow-400 font-bold">MARIO</span>
              <span className="text-white font-bold">{gameState.score.toString().padStart(6, "0")}</span>
            </div>
            <div className="text-center">
              <div className="text-yellow-400 text-sm font-bold">{personalInfo.name.toUpperCase()}</div>
            </div>
            <div className="flex items-center space-x-1">
              <Trophy className="w-3 h-3 text-yellow-400" />
              <span className="text-white text-xs">{gameState.achievements.length}</span>
            </div>
          </div>
        </div>

        {/* Desktop Header */}
        <div className="hidden sm:block p-4">
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center space-x-6 text-white">
              <div className="flex items-center space-x-2">
                <span className="text-yellow-400 font-bold">MARIO</span>
                <span className="text-white font-bold">{gameState.score.toString().padStart(6, "0")}</span>
              </div>
              <div className="flex items-center space-x-2">
                <Coins className="w-4 h-4 text-yellow-400" />
                <span className="text-white font-bold">×{gameState.coins.toString().padStart(2, "0")}</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-red-400">WORLD</span>
                <span className="text-white font-bold">{gameState.level}-1</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-green-400">TIME</span>
                <span className="text-white font-bold">999</span>
              </div>
            </div>

            <div className="text-center">
              <div className="text-yellow-400 text-lg font-bold">{personalInfo.name.toUpperCase()}</div>
              <div className="text-xs text-green-400">
                LEVEL {gameState.level} - {personalInfo.title.toUpperCase()}
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <div className="flex space-x-1">
                {[...Array(3)].map((_, i) => (
                  <Heart
                    key={i}
                    className={`w-4 h-4 ${i < gameState.lives ? "text-red-400 fill-current" : "text-gray-600"}`}
                  />
                ))}
              </div>
              <div className="flex items-center space-x-1">
                <Trophy className="w-4 h-4 text-yellow-400" />
                <span className="text-white">{gameState.achievements.length}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      )}

      {/* Mobile Navigation - Bottom bar. Seven equal tabs that always fit the screen.
          Hidden in the journey, which is full screen and has its own controls. */}
      {!inJourney && (
        <nav
          aria-label="Sections"
          className="fixed bottom-0 left-0 right-0 z-40 sm:hidden bg-green-600 border-t-4 border-green-800 px-1 pt-1 retro-safe-bottom"
        >
          <div className="flex items-stretch gap-0.5">
            {SECTIONS.map((section) => {
              const isActive = currentSection === section.id
              return (
                <button
                  key={section.id}
                  onClick={() => selectSection(section.id)}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex-1 min-w-0 flex flex-col items-center justify-center py-1.5 min-h-[48px] font-bold border-2 border-black active:translate-y-px ${
                    isActive ? "bg-yellow-400 text-black" : `${section.color} text-white`
                  }`}
                >
                  <span className="text-base leading-none mb-1">{section.icon}</span>
                  <span className="text-[9px] leading-none tracking-tight">
                    {"mobileLabel" in section ? section.mobileLabel : section.label}
                  </span>
                </button>
              )
            })}
          </div>
        </nav>
      )}

      {/* Desktop Navigation - Side pipe style */}
      <div className="hidden sm:block fixed left-4 top-1/2 transform -translate-y-1/2 z-40">
        <div className="retro-panel bg-green-600 border-4 border-green-800 p-2">
          <div className="space-y-2">
            {SECTIONS.map((section) => (
              <motion.button
                key={section.id}
                animate={{ scale: currentSection === section.id ? 1.1 : 1 }}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => selectSection(section.id)}
                className={`retro-panel w-full flex items-center space-x-2 px-3 py-2 font-bold text-sm ${currentSection === section.id
                    ? "bg-yellow-400 text-black"
                    : `${section.color} text-white hover:brightness-110 active:brightness-90`
                  }`}
              >
                <span className="text-lg">{section.icon}</span>
                <span className="hidden lg:inline">{section.label}</span>
              </motion.button>
            ))}
          </div>
        </div>
      </div>

      {/* Main content area */}
      <main className="relative z-10 pt-14 sm:pt-24 pb-24 sm:pb-8 px-3 sm:pl-24 sm:pr-4 lg:pl-4 ml-0 lg:ml-48">
        <div className="max-w-4xl mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentSection}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.16, ease: "easeOut" }}
            >
              {currentSection === "about" && (
                <RetroAbout addScore={addScore} addCoins={addCoins} unlockAchievement={unlockRetroAchievement} />
              )}
              {currentSection === "journey" && (
                <RetroJourney
                  addScore={addScore}
                  addCoins={addCoins}
                  unlockAchievement={unlockRetroAchievement}
                  gameState={gameState}
                  playSound={playSound}
                  onBack={backToAbout}
                />
              )}
              {currentSection === "skills" && (
                <RetroSkills addScore={addScore} addCoins={addCoins} unlockAchievement={unlockRetroAchievement} />
              )}
              {currentSection === "projects" && (
                <RetroProjects addScore={addScore} addCoins={addCoins} unlockAchievement={unlockRetroAchievement} />
              )}
              {currentSection === "adventures" && (
                <RetroAdventures addScore={addScore} addCoins={addCoins} unlockAchievement={unlockRetroAchievement} />
              )}

              {currentSection === "games" && (
                <div className="relative z-30">
                  <RetroGames onPlay={setActiveGame} />
                </div>
              )}
              {currentSection === "contact" && (
                <RetroContact addScore={addScore} addCoins={addCoins} unlockAchievement={unlockRetroAchievement} />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* Achievement Notification - Mario style */}
      <AnimatePresence>
        {showAchievement && (
          <motion.div
            initial={{ opacity: 0, y: -100 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -100 }}
            className="fixed bottom-20 left-2 right-20 sm:bottom-auto sm:left-auto sm:top-24 sm:right-4 z-[60] bg-yellow-400 text-black text-xs sm:text-base p-2 sm:p-4 rounded-lg border-4 border-yellow-600 shadow-lg"
          >
            <div className="flex items-center space-x-2">
              <Trophy className="w-6 h-6" />
              <div>
                <div className="font-bold">ACHIEVEMENT UNLOCKED!</div>
                <div className="text-sm">{showAchievement}</div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <GameModal
        isOpen={!!activeGame}
        onClose={closeGame}
        title={activeGame || ""}
      >
        <Suspense fallback={
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <div className="pixel-text text-purple-400">LOADING GAME...</div>
            </div>
          </div>
        }>
          {ActiveGame && <ActiveGame />}
        </Suspense>
      </GameModal>

      {/* Floating pixel coins: tablet and desktop only, and not over the journey game */}
      {!isMobile && !inJourney && (
        <div className="fixed inset-0 pointer-events-none" aria-hidden="true">
          {floatingCoins.map((coin, i) => (
            <div
              key={i}
              className="retro-coin"
              style={
                {
                  left: `${coin.left}%`,
                  top: `${coin.top}%`,
                  "--retro-coin-delay": `${coin.delay}s`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}
    </div>
  )
}
