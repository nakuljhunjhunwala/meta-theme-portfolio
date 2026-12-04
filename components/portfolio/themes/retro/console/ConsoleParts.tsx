import type { CSSProperties, ReactNode } from "react"
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, type LucideIcon } from "lucide-react"
import { useVirtualKey } from "./useVirtualKey"

/**
 * The pieces of the NJ·POCKET handheld, shared by the small consoles in the
 * games list and the big console a game is played on. Each piece takes its
 * size from the `className` its parent gives it, so the shapes live here once.
 *
 * Controls are decoration by default. Pass `interactive` to get real buttons
 * that send keyboard keys to the game.
 */

/** Shell colour used when a game is not in the registry. */
export const NEUTRAL_SHELL = "#64748b"

/** Paint for the console body: the game's colour, a diagonal highlight and a darker bottom lip. */
export function consoleShellStyle(shell: string): CSSProperties {
  return {
    backgroundColor: shell,
    backgroundImage: "linear-gradient(128deg, rgba(255,255,255,0.3) 0 16%, rgba(255,255,255,0) 16.5%)",
    boxShadow: "inset 0 -6px 0 rgba(0,0,0,0.22)",
  }
}

const SPEAKER_LINES: CSSProperties = {
  backgroundImage: "repeating-linear-gradient(90deg, rgba(0,0,0,0.75) 0 2px, transparent 2px 5px)",
}

interface ConsoleLabelProps {
  className?: string
}

/** Top strip: the device name on the left, speaker lines on the right. */
export function ConsoleLabel({ className = "" }: ConsoleLabelProps) {
  return (
    <span className={`flex items-center justify-between gap-2 ${className}`} aria-hidden="true">
      <span className="pixel-text rounded bg-black/80 px-[0.6em] py-[0.35em] leading-none text-yellow-300">
        NJ·POCKET
      </span>
      <span className="h-[0.6em] w-[18%] min-w-[1.5em]" style={SPEAKER_LINES} />
    </span>
  )
}

interface ConsoleBezelProps {
  children: ReactNode
  className?: string
}

/** Black frame around the screen, with one bigger corner. */
export function ConsoleBezel({ children, className = "" }: ConsoleBezelProps) {
  return <span className={`block bg-black ${className}`}>{children}</span>
}

interface ConsoleKeyProps {
  /** Spoken name of the button, e.g. "Up". */
  label: string
  /** `KeyboardEvent.key` this button sends when interactive. */
  keyValue: string
  interactive: boolean
  repeat?: boolean
  className: string
  children?: ReactNode
}

const PRESSED_LOOK =
  "cursor-pointer touch-none transition-transform duration-75 data-[pressed=true]:translate-y-0.5 data-[pressed=true]:brightness-150"

function ConsoleKey({ interactive, className, children, ...keyProps }: ConsoleKeyProps) {
  if (!interactive) return <span className={className}>{children}</span>
  return (
    <VirtualKeyButton {...keyProps} className={`${className} ${PRESSED_LOOK}`}>
      {children}
    </VirtualKeyButton>
  )
}

type VirtualKeyButtonProps = Omit<ConsoleKeyProps, "interactive">

function VirtualKeyButton({ label, keyValue, repeat, className, children }: VirtualKeyButtonProps) {
  const handlers = useVirtualKey(keyValue, { repeat })
  // Not a tab stop: anyone using a keyboard already has the real keys.
  return (
    <button type="button" tabIndex={-1} aria-label={label} className={className} {...handlers}>
      {children}
    </button>
  )
}

interface ControlProps {
  /** Real buttons that send keys (big console) instead of decoration (small console). */
  interactive?: boolean
  className?: string
}

interface DPadKey {
  label: string
  keyValue: string
  Icon: LucideIcon
  /** Where the key sits in the 3x3 cross. */
  cell: string
}

const DPAD_KEYS: readonly DPadKey[] = [
  { label: "Up", keyValue: "ArrowUp", Icon: ChevronUp, cell: "col-start-2 row-start-1" },
  { label: "Left", keyValue: "ArrowLeft", Icon: ChevronLeft, cell: "col-start-1 row-start-2" },
  { label: "Right", keyValue: "ArrowRight", Icon: ChevronRight, cell: "col-start-3 row-start-2" },
  { label: "Down", keyValue: "ArrowDown", Icon: ChevronDown, cell: "col-start-2 row-start-3" },
]

/** Four separate direction keys laid out as a cross. Set the width with `className`. */
export function DPad({ interactive = false, className = "" }: ControlProps) {
  return (
    <span className={`grid aspect-square grid-cols-3 grid-rows-3 gap-[6%] ${className}`}>
      {DPAD_KEYS.map(({ label, keyValue, Icon, cell }) => (
        <ConsoleKey
          key={keyValue}
          label={label}
          keyValue={keyValue}
          interactive={interactive}
          repeat
          className={`${cell} flex items-center justify-center rounded-[26%] border-2 border-black bg-[#1c1f2b] text-white`}
        >
          <Icon className="h-[70%] w-[70%]" strokeWidth={3} aria-hidden="true" />
        </ConsoleKey>
      ))}
    </span>
  )
}

const PILL = "pixel-text flex items-center justify-center rounded-full border-2 border-black leading-none text-white"

/** Pill-shaped A (wider, red) over B (dark). Set the width and text size with `className`. */
export function ActionButtons({ interactive = false, className = "" }: ControlProps) {
  return (
    <span className={`flex flex-col items-end gap-[0.6em] ${className}`}>
      <ConsoleKey
        label="A: start, pause, jump or fire"
        keyValue=" "
        interactive={interactive}
        className={`${PILL} aspect-[2.3] w-full bg-red-500`}
      >
        A
      </ConsoleKey>
      <ConsoleKey
        label="B: confirm"
        keyValue="Enter"
        interactive={interactive}
        className={`${PILL} aspect-[2.3] w-[82%] bg-[#1c1f2b]`}
      >
        B
      </ConsoleKey>
    </span>
  )
}

/** Small START pill. Set its size and text size with `className`. */
export function StartKey({ interactive = false, className = "" }: ControlProps) {
  return (
    <ConsoleKey
      label="Start or pause"
      keyValue=" "
      interactive={interactive}
      className={`${PILL} bg-black/75 ${className}`}
    >
      START
    </ConsoleKey>
  )
}
