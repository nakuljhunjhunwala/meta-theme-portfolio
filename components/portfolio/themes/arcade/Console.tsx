import type { CSSProperties, ReactNode, Ref } from "react"
import type { ArcadeGame } from "./games"
import { Icon } from "./Icon"
import { PixelRects } from "./PixelArt"

export type PadKey = "up" | "down" | "left" | "right" | "a" | "b"

const TITLE_ART_PALETTE = { a: "#14213D", b: "#D8342B" }

/** D-pad keys in DOM order (the CSS places them by position) with the arrow's rotation. */
const DPAD_KEYS: ReadonlyArray<{ key: PadKey; label: string; turn: number }> = [
  { key: "up", label: "Up", turn: 0 },
  { key: "left", label: "Left", turn: -90 },
  { key: "right", label: "Right", turn: 90 },
  { key: "down", label: "Down", turn: 180 },
]

interface TitleCardProps {
  game: ArcadeGame
  /** A line under the name, shown on the big console only. */
  hint?: string
}

/** The idle screen of a console: the game's pixel icon and name. */
export function TitleCard({ game, hint }: TitleCardProps) {
  return (
    <span className="arc-card-t">
      <svg viewBox="0 0 8 8" aria-hidden="true">
        <PixelRects rows={game.art} palette={TITLE_ART_PALETTE} />
      </svg>
      <b>{game.name}</b>
      {hint && <span>{hint}</span>}
    </span>
  )
}

interface ConsoleKeyProps {
  className?: string
  /** Without a handler the key is a plain decoration (the small consoles in the fan). */
  onPress?: () => void
  label?: string
  ref?: Ref<HTMLButtonElement>
  children?: ReactNode
}

function ConsoleKey({ className, onPress, label, ref, children }: ConsoleKeyProps) {
  if (!onPress) return <span className={className}>{children}</span>
  return (
    <button
      type="button"
      ref={ref}
      className={className}
      aria-label={label}
      /* Pointer presses act on the way down, as a real button does; a click with no pointer is the keyboard. */
      onPointerDown={(event) => {
        event.preventDefault()
        onPress()
      }}
      onClick={(event) => {
        if (event.detail === 0) onPress()
      }}
    >
      {children}
    </button>
  )
}

interface ConsoleProps {
  game: ArcadeGame
  /** What the LCD shows. */
  screen: ReactNode
  /** Makes the keys real buttons. Leave out for the small, decorative consoles. */
  onPad?: (key: PadKey) => void
  /** Accessible names for the A and B keys. */
  aLabel?: string
  bLabel?: string
  /** The A key, so the caller can focus it. */
  aRef?: Ref<HTMLButtonElement>
}

/** An NJ·POCKET handheld: the theme's own console, in the colour of its game. */
export function Console({ game, screen, onPad, aLabel = "A", bLabel = "B", aRef }: ConsoleProps) {
  const press = (key: PadKey) => (onPad ? () => onPad(key) : undefined)
  return (
    <span className="arc-shell" style={{ "--h": game.hue } as CSSProperties}>
      <span className="arc-c-top">
        <span>NJ&middot;POCKET</span>
        <i />
      </span>
      <span className="arc-bezel">
        <span className="arc-lcd">{screen}</span>
      </span>
      <span className="arc-ctl">
        <span className="arc-dpad">
          {DPAD_KEYS.map(({ key, label, turn }) => (
            <ConsoleKey key={key} onPress={press(key)} label={label}>
              {onPad && <Icon name="chevronUp" style={{ transform: `rotate(${turn}deg)` }} />}
            </ConsoleKey>
          ))}
        </span>
        <span className="arc-ab">
          <ConsoleKey onPress={press("a")} label={aLabel} ref={aRef}>
            A
          </ConsoleKey>
          <ConsoleKey onPress={press("b")} label={bLabel}>
            B
          </ConsoleKey>
        </span>
      </span>
      <ConsoleKey className="arc-startkey" onPress={press("a")} label={`Start: ${aLabel}`}>
        START
      </ConsoleKey>
    </span>
  )
}
