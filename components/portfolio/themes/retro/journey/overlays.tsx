"use client"

import type { PointerEvent as ReactPointerEvent } from "react"
import { motion } from "framer-motion"
import type { TimelineLocation } from "./world"

/**
 * The DOM layers that sit on top of the game canvas: HUD bar, instructions,
 * the info card for the nearby stop, and the touch buttons. They only render
 * on discrete events, never per frame.
 */

const truncate = (text: string, max: number) => (text.length > max ? `${text.substring(0, max - 3)}...` : text)

interface JourneyHudProps {
  score: number
  coins: number
  visitedCount: number
  totalCount: number
}

export function JourneyHud({ score, coins, visitedCount, totalCount }: JourneyHudProps) {
  const cell = "flex-1 min-w-0 text-center overflow-hidden whitespace-nowrap"
  return (
    <div
      className="absolute top-0 left-0 w-full h-8 sm:h-12 lg:h-16 bg-black text-white z-50 flex items-center px-1 sm:px-2 lg:px-4 font-mono overflow-hidden text-[8px] sm:text-[11px] lg:text-sm"
      style={{ imageRendering: "pixelated" }}
    >
      <div className={cell}>
        <div className="text-white font-bold">NAKUL</div>
        <div className="text-white">{String(score).padStart(6, "0")}</div>
      </div>
      <div className={cell}>
        <div className="text-yellow-400">🪙×{String(coins).padStart(2, "0")}</div>
        <div className="text-white text-xs hidden sm:block">COINS</div>
      </div>
      <div className={cell}>
        <div className="text-white font-bold">STAGE</div>
        <div className="text-white">JOURNEY</div>
      </div>
      <div className={cell}>
        <div className="text-white font-bold">
          <span className="sm:hidden">PROG</span>
          <span className="hidden sm:inline">PROGRESS</span>
        </div>
        <div className="text-white">
          {visitedCount}/{totalCount}
        </div>
      </div>
      <div className={`${cell} hidden sm:block`}>
        <div className="text-white font-bold">TIME</div>
        <div className="text-white">∞</div>
      </div>
    </div>
  )
}

interface JourneyInstructionsProps {
  onStart: () => void
}

/**
 * Centered via a flex wrapper rather than a top/left + translate-transform hack, since Framer Motion's own
 * `scale` animation sets an inline `transform` style that would otherwise clobber the Tailwind translate classes.
 */
export function JourneyInstructions({ onStart }: JourneyInstructionsProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-2">
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-black/95 border-2 sm:border-4 border-yellow-400 rounded-lg p-3 sm:p-6 text-center max-w-xs sm:max-w-md text-xs sm:text-base"
      >
        <h3 className="text-yellow-400 font-bold text-lg sm:text-2xl mb-3 sm:mb-4">🎮 THE JOURNEY</h3>
        <div className="text-white text-xs sm:text-sm space-y-1 sm:space-y-3 mb-3 sm:mb-6">
          <p>
            <strong>Desktop:</strong> hold ←→ or A/D to run, ↑ / W / Space to jump (hold for a higher jump)
          </p>
          <p>
            <strong>Mobile:</strong> hold ◄ ► to run, tap JUMP to jump
          </p>
          <p>
            <strong>Explore:</strong> Walk right through the years. Reach each building to light it up and reveal that
            chapter. Grab coins, and land on the pink springs to bounce higher!
          </p>
          <div className="text-yellow-400 text-xs mt-2 animate-pulse">🎵 Press START to enable sound! 🎵</div>
        </div>
        <button
          onClick={onStart}
          autoFocus
          className="bg-yellow-400 text-black px-3 sm:px-6 py-2 sm:py-3 min-h-[44px] rounded-lg font-bold hover:bg-yellow-300 active:bg-yellow-500 transition-colors text-xs sm:text-lg shadow-lg"
        >
          START ADVENTURE!
        </button>
      </motion.div>
    </div>
  )
}

const MOBILE_TECH_COUNT = 3
const DESKTOP_TECH_COUNT = 4

interface LocationCardProps {
  location: TimelineLocation
  isMobile: boolean
}

/**
 * Details of the stop the player is standing at. Docked to the right on desktop and to the top on mobile,
 * so it never covers the character. Positioned via a flex wrapper (not translate classes) because
 * Framer Motion's x/y animation sets an inline `transform` that would clobber them.
 */
export function LocationCard({ location, isMobile }: LocationCardProps) {
  const hidden = isMobile ? { opacity: 0, y: -40 } : { opacity: 0, x: 40 }
  const techCount = isMobile ? MOBILE_TECH_COUNT : DESKTOP_TECH_COUNT
  const hiddenTechCount = location.technologies.length - techCount

  return (
    <div className="absolute inset-0 z-40 pointer-events-none flex items-start justify-center px-2 pt-[100px] sm:items-center sm:justify-end sm:p-3">
      <motion.div
        initial={hidden}
        animate={{ opacity: 1, y: 0, x: 0 }}
        exit={hidden}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        className="pointer-events-auto w-full sm:max-w-sm lg:max-w-md max-h-[32dvh] sm:max-h-[70dvh]"
      >
        <div
          className="bg-black/90 backdrop-blur-md border-2 border-yellow-400 rounded-lg p-2 sm:p-4 shadow-2xl shadow-yellow-500/20 font-mono overflow-y-auto text-[10px] sm:text-[13px]"
          style={{ imageRendering: "pixelated", maxHeight: "inherit", WebkitOverflowScrolling: "touch" }}
        >
          <div className="text-center mb-1 sm:mb-3">
            <div
              className={`inline-block px-2 py-1 rounded text-xs font-bold ${
                location.type === "experience" ? "bg-red-600 text-white" : "bg-blue-600 text-white"
              }`}
            >
              {location.type === "experience" ? "🏢 CAREER" : "🎓 EDUCATION"}
            </div>
          </div>

          <div className="space-y-1 sm:space-y-2">
            <div className="text-center">
              <h3 className="text-yellow-400 font-bold text-xs sm:text-sm leading-tight">
                {isMobile ? truncate(location.title, 20) : location.title.toUpperCase()}
              </h3>
              <div className="text-white text-xs">{location.subtitle}</div>
            </div>

            <div className="bg-gray-800 border border-gray-600 rounded p-1 sm:p-2">
              <div className="text-green-400 text-xs">
                📅 {location.startDate} - {location.endDate}
              </div>
              {!isMobile && <div className="text-blue-400 text-xs">📍 {location.location}</div>}
            </div>

            <div className="bg-white text-black p-1 sm:p-2 rounded text-xs leading-tight">
              {isMobile ? truncate(location.description, 100) : location.description}
            </div>

            {location.achievements.length > 0 && (
              <div className="bg-yellow-200 text-black p-1 sm:p-2 rounded text-xs">
                <div className="font-bold">⭐ Achievement:</div>
                <div>{isMobile ? truncate(location.achievements[0], 60) : location.achievements[0]}</div>
              </div>
            )}

            {location.technologies.length > 0 && (
              <div className="pt-1 border-t border-gray-600">
                <div className="text-white text-xs font-bold mb-1 text-center">🔧 TECH:</div>
                <div className="flex flex-wrap gap-1 justify-center">
                  {location.technologies.slice(0, techCount).map((tech) => (
                    <span key={tech} className="px-1 py-0.5 bg-orange-500 rounded text-xs text-white font-bold">
                      {tech}
                    </span>
                  ))}
                  {hiddenTechCount > 0 && (
                    <span className="px-1 py-0.5 bg-purple-500 rounded text-xs text-white font-bold">
                      +{hiddenTechCount}
                    </span>
                  )}
                </div>
              </div>
            )}

            <div className="text-center pt-1 border-t border-gray-600">
              <div className="text-yellow-400 text-xs font-bold animate-pulse">
                {isMobile ? "🎮 HOLD ► TO CONTINUE" : "🎮 PRESS → TO CONTINUE!"}
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  )
}

export type TouchControl = "left" | "right" | "jump"

interface HoldButtonProps {
  label: string
  ariaLabel: string
  className?: string
  onHoldChange: (held: boolean) => void
}

/** A button that reports press and release, rather than a click, so it can be held like a key. */
function HoldButton({ label, ariaLabel, className = "", onHoldChange }: HoldButtonProps) {
  const press = (event: ReactPointerEvent<HTMLButtonElement>) => {
    event.preventDefault()
    // Capture keeps the release coming to this button even if the finger slides off it.
    event.currentTarget.setPointerCapture(event.pointerId)
    onHoldChange(true)
  }
  const release = () => onHoldChange(false)

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      onPointerDown={press}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onContextMenu={(event) => event.preventDefault()}
      className={`pixel-text min-w-[56px] min-h-[56px] px-3 bg-black/80 border-2 border-yellow-400 rounded-lg text-yellow-400 text-sm active:bg-yellow-400 active:text-black select-none ${className}`}
      style={{ touchAction: "none", WebkitTouchCallout: "none" }}
    >
      {label}
    </button>
  )
}

interface TouchControlsProps {
  onControlChange: (control: TouchControl, held: boolean) => void
}

/** On-screen buttons, shown only on devices without hover (phones and tablets). */
export function TouchControls({ onControlChange }: TouchControlsProps) {
  // Placed clear of the shell's bottom navigation (phones) and the site's floating theme button (bottom right).
  const row = "absolute z-40 hidden [@media(hover:none)]:flex gap-3 bottom-[150px] sm:bottom-6"
  return (
    <>
      <div className={`${row} left-3`}>
        <HoldButton label="◄" ariaLabel="Move left" onHoldChange={(held) => onControlChange("left", held)} />
        <HoldButton label="►" ariaLabel="Move right" onHoldChange={(held) => onControlChange("right", held)} />
      </div>
      <div className={`${row} right-3 sm:right-24`}>
        <HoldButton label="JUMP" ariaLabel="Jump" className="px-4" onHoldChange={(held) => onControlChange("jump", held)} />
      </div>
    </>
  )
}
