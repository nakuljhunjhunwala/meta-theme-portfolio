"use client"

import type { CSSProperties, ReactNode } from "react"
import { motion, useReducedMotion } from "framer-motion"
import { X } from "lucide-react"
import { RETRO_GAMES } from "./retro/gameRegistry"
import { useGameKeyGuard } from "./retro/console/useGameKeyGuard"
import {
  ActionButtons,
  ConsoleBezel,
  ConsoleLabel,
  DPad,
  NEUTRAL_SHELL,
  StartKey,
  consoleShellStyle,
} from "./retro/console/ConsoleParts"

interface GameModalProps {
  isOpen: boolean
  onClose: () => void
  children: ReactNode
  /** The id of the game being played, as listed in the game registry. */
  title: string
}

/** The dark, faintly patterned screen the games are drawn on. */
const SCREEN_STYLE: CSSProperties = {
  backgroundImage: `
    radial-gradient(circle at 25% 25%, rgba(0, 255, 200, 0.06) 0%, transparent 50%),
    radial-gradient(circle at 75% 75%, rgba(0, 120, 255, 0.06) 0%, transparent 50%),
    linear-gradient(45deg, rgba(255,255,255,0.03) 25%, transparent 25%),
    linear-gradient(-45deg, rgba(255,255,255,0.03) 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, rgba(255,255,255,0.03) 75%),
    linear-gradient(-45deg, transparent 75%, rgba(255,255,255,0.03) 75%)
  `,
  backgroundSize: "400px 400px, 400px 400px, 20px 20px, 20px 20px, 20px 20px, 20px 20px",
  backgroundPosition: "0 0, 100% 100%, 0 0, 0 10px, 10px -10px, -10px 0px",
}

const SHELL_TOUCH_STYLE: CSSProperties = {
  touchAction: "manipulation",
  WebkitUserSelect: "none",
  WebkitTouchCallout: "none",
}

/**
 * The big NJ·POCKET console a game is played on. The game renders inside the
 * screen; the D-pad, A, B and START send the same keys as a keyboard.
 *
 * Layout: on upright screens (phones, tablets held tall) the screen sits on top
 * with one row of controls under it. On landscape screens from the `sm` width
 * the console turns sideways: D-pad on the left, the screen in the middle,
 * A / B / START on the right.
 *
 * Escape is deliberately not bound to close, because several games use it to pause.
 */
export default function GameModal({ isOpen, onClose, children, title }: GameModalProps) {
  const reduceMotion = useReducedMotion()
  useGameKeyGuard(isOpen)

  if (!isOpen) return null

  const game = RETRO_GAMES.find((g) => g.id === title)
  const gameName = (game?.name ?? title).toUpperCase()

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/90 p-2 sm:p-4"
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={`${gameName} on the NJ·POCKET console`}
        initial={reduceMotion ? false : { scale: 0.94, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 400, damping: 30 }}
        className="relative flex h-full max-h-[95vh] w-full max-w-6xl select-none flex-col gap-2 rounded-[26px] border-4 border-black p-2 sm:max-h-[90vh] sm:p-3 md:rounded-[36px] lg:gap-3 lg:p-4"
        style={{ ...consoleShellStyle(game?.shell ?? NEUTRAL_SHELL), ...SHELL_TOUCH_STYLE }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 sm:gap-3">
          <ConsoleLabel className="flex-1 text-[9px] sm:text-[11px]" />
          <h2 className="pixel-text truncate rounded bg-black/80 px-2 py-1.5 text-[10px] text-white sm:text-sm">
            {gameName}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close game"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border-2 border-black bg-black/80 text-white transition-colors hover:bg-black hover:text-yellow-300 active:text-white/60"
          >
            <X size={22} strokeWidth={3} aria-hidden="true" />
          </button>
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-[auto_1fr_auto] grid-rows-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 sm:landscape:grid-rows-2 lg:gap-x-4">
          <ConsoleBezel className="col-span-3 row-start-1 flex h-full min-h-0 self-stretch rounded-[12px_12px_28px_12px] p-1.5 sm:p-2 sm:landscape:col-span-1 sm:landscape:col-start-2 sm:landscape:row-span-2 sm:landscape:p-3">
            <div
              className="crt-overlay game-screen flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg bg-[#0d0f14]"
              style={SCREEN_STYLE}
            >
              <div
                className="relative flex-grow overflow-y-auto p-1 pb-[env(safe-area-inset-bottom,4px)] sm:p-2"
                style={{ WebkitOverflowScrolling: "touch" }}
              >
                <div className="pointer-events-none absolute inset-0 bg-black/10" />
                <div className="relative z-10 h-full">{children}</div>
                <div className="crt-scanline hidden sm:block" />
              </div>
            </div>
          </ConsoleBezel>

          <DPad
            interactive
            className="col-start-1 row-start-2 w-28 sm:landscape:row-span-2 sm:landscape:row-start-1 lg:w-32"
          />
          <StartKey
            interactive
            className="col-start-2 row-start-2 h-8 w-20 justify-self-center text-[8px] sm:landscape:col-start-3 sm:landscape:mt-3 sm:landscape:w-full sm:landscape:self-start"
          />
          <ActionButtons
            interactive
            className="col-start-3 row-start-2 w-24 text-xs sm:landscape:row-start-1 sm:landscape:mb-1 sm:landscape:self-end lg:w-32 lg:text-sm"
          />
        </div>
      </motion.div>
    </motion.div>
  )
}
