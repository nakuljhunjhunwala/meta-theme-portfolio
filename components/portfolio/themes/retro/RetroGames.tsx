"use client"

import { memo } from "react"
import { motion, useReducedMotion } from "framer-motion"
import { RETRO_GAMES, type RetroGameInfo } from "./gameRegistry"
import { ActionButtons, ConsoleBezel, ConsoleLabel, DPad, StartKey, consoleShellStyle } from "./console/ConsoleParts"

interface RetroGamesProps {
  onPlay: (gameId: string) => void
}

interface MiniConsoleProps {
  game: RetroGameInfo
  /** Odd and even consoles lean opposite ways. */
  tiltRight: boolean
  onPlay: (gameId: string) => void
}

const LCD_SCANLINES = {
  backgroundImage: "repeating-linear-gradient(rgba(255,255,255,0.06) 0 1px, transparent 1px 3px)",
}

/** One game as a small handheld: the whole console is the button that opens the game. */
function MiniConsole({ game, tiltRight, onPlay }: MiniConsoleProps) {
  return (
    <button
      type="button"
      onClick={() => onPlay(game.id)}
      aria-label={`Play ${game.name}. ${game.description}`}
      className={`group relative flex aspect-[3/5] w-full cursor-pointer select-none flex-col rounded-[22px] border-4 border-black px-[8%] pb-[6%] pt-[8%] text-left shadow-[5px_5px_0_#000] transition-transform duration-200 ease-out hover:-translate-y-2 hover:rotate-0 focus-visible:-translate-y-2 focus-visible:rotate-0 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-yellow-300 active:translate-y-0 motion-reduce:transform-none motion-reduce:transition-none ${
        tiltRight ? "rotate-2" : "-rotate-2"
      }`}
      style={consoleShellStyle(game.shell)}
    >
      <ConsoleLabel className="mb-[6%] text-[6px] sm:text-[7px]" />

      <ConsoleBezel className="rounded-[9px_9px_18px_9px] p-[6%]">
        <span
          className="relative flex aspect-[8/7] flex-col items-center justify-center gap-[10%] overflow-hidden rounded-[3px] bg-[#0d0f14] px-1 text-center"
          style={LCD_SCANLINES}
        >
          <span className="text-2xl leading-none sm:text-3xl" aria-hidden="true">
            {game.icon}
          </span>
          <span className="pixel-text text-[7px] leading-[1.5] text-yellow-300 group-hover:text-white sm:text-[8px]">
            {game.name.toUpperCase()}
          </span>
        </span>
      </ConsoleBezel>

      <span className="flex flex-1 items-center justify-between" aria-hidden="true">
        <DPad className="w-[42%]" />
        <ActionButtons className="w-[36%] text-[6px] sm:text-[7px]" />
      </span>

      <span className="flex justify-center" aria-hidden="true">
        <StartKey className="h-[14px] w-[40%] text-[5px] sm:text-[6px]" />
      </span>
    </button>
  )
}

function RetroGamesSection({ onPlay }: RetroGamesProps) {
  const reduceMotion = useReducedMotion()

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="retro-heading text-base sm:text-2xl text-yellow-400 mb-4">
          🎮 MINI GAMES
        </h2>
        <div className="text-white text-sm sm:text-base">
          Play games to earn extra coins and achievements!
        </div>
      </div>

      {/* 2 per row on phones, 3 on tablets and laptops, 5 on wide screens (5 + 4). */}
      <div className="mx-auto flex max-w-[600px] flex-wrap justify-center gap-x-5 gap-y-7 px-1 pb-2 sm:gap-x-6 sm:gap-y-9 xl:max-w-none">
        {RETRO_GAMES.map((game, index) => (
          <motion.div
            key={game.id}
            initial={reduceMotion ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05, duration: 0.25 }}
            className="relative z-10 w-[138px] sm:w-[156px]"
          >
            <MiniConsole game={game} tiltRight={index % 2 === 1} onPlay={onPlay} />
          </motion.div>
        ))}
      </div>
    </div>
  )
}

export default memo(RetroGamesSection)
