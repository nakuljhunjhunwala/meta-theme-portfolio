import { memo, useEffect, useRef, type CSSProperties, type Ref } from "react"
import ByteTrail from "./ByteTrail"
import { Console, TitleCard, type PadKey } from "./Console"
import { ARCADE_GAMES, gameById, type ArcadeGame, type DialogGameId, type GameId } from "./games"
import type { SectionVariant } from "./SectionHeader"
import { playSfx } from "./useArcadeSound"

/** The consoles are fanned around the middle one; each step out tilts and drops a little more. */
const FAN_MIDDLE = (ARCADE_GAMES.length - 1) / 2
const fanPlace = (index: number): CSSProperties =>
  ({ "--i": index, "--y": `${Math.round((index - FAN_MIDDLE) ** 2 * 5)}px` }) as CSSProperties

const HOW_TO_PLAY: ReadonlyArray<{ action: string; button: string; keys: string }> = [
  { action: "Move", button: "D-pad, or", keys: "Arrow keys" },
  { action: "Start", button: "A button, or", keys: "Enter" },
  { action: "Pause", button: "B button, or", keys: "P" },
  { action: "Leave", button: "", keys: "Esc" },
]

interface ConsoleFanProps {
  onPick: (id: GameId) => void
}

function ConsoleFan({ onPick }: ConsoleFanProps) {
  return (
    <>
      <div className="arc-fan" role="group" aria-label={`${ARCADE_GAMES.length} handheld consoles`} style={{ "--mid": FAN_MIDDLE } as CSSProperties}>
        {ARCADE_GAMES.map((game, index) => (
          <button type="button" className="arc-con" key={game.id} style={fanPlace(index)} onClick={() => onPick(game.id)} aria-label={`Play ${game.name}`}>
            <Console game={game} screen={<TitleCard game={game} />} />
          </button>
        ))}
      </div>
      <p className="arc-note arc-center">Byte Trail (blue) plays right on its console. The other four open in a pop-up.</p>
    </>
  )
}

interface GamesSectionProps {
  variant: SectionVariant
  /** The console the visitor picked, or null while the fan is shown. */
  consoleId: GameId | null
  /** True while a sheet or dialog covers the page. */
  suspended: boolean
  onPick: (id: GameId) => void
  onBack: () => void
  /** Opens one of the pop-up games. */
  onPlay: (id: DialogGameId) => void
}

function GamesSection({ variant, consoleId, suspended, onPick, onBack, onPlay }: GamesSectionProps) {
  const bigConsoleRef = useRef<HTMLDivElement>(null)
  const aKeyRef = useRef<HTMLButtonElement>(null)
  const previousConsole = useRef(consoleId)

  /* When a console is picked, put the keyboard on its A key; on the long page, bring it into view. */
  useEffect(() => {
    if (consoleId === previousConsole.current) return
    previousConsole.current = consoleId
    if (!consoleId) return
    aKeyRef.current?.focus({ preventScroll: true })
    if (variant === "scroll") bigConsoleRef.current?.scrollIntoView({ block: "center" })
  }, [consoleId, variant])

  if (!consoleId) return <ConsoleFan onPick={onPick} />

  const game = gameById(consoleId)
  /** Set when this console's game opens in the dialog instead of running on the LCD. */
  const popUpId: DialogGameId | null = game.id === "trail" ? null : game.id
  return (
    <div className="arc-playbox">
      {/* Keyed so each console rises in and a new game starts clean. */}
      <div className="arc-bigcon" key={game.id} ref={bigConsoleRef}>
        {popUpId ? (
          <PopUpConsole game={game} onPlay={() => onPlay(popUpId)} aRef={aKeyRef} />
        ) : (
          <ByteTrail game={game} suspended={suspended} aRef={aKeyRef} />
        )}
      </div>

      <div className="arc-card">
        <div className="arc-job-h">
          <h3 className="arc-h3">{game.name}</h3>
          <span className="arc-badge arc-ok">Playable</span>
        </div>
        <p className="arc-text">{game.description}</p>

        {popUpId ? (
          <p className="arc-row arc-spaced">
            <button type="button" className="arc-btn arc-pri" onClick={() => onPlay(popUpId)}>
              Play {game.name}
            </button>
          </p>
        ) : (
          <div className="arc-blk arc-spaced">
            <span className="arc-label">How to play</span>
            <div className="arc-rows">
              {HOW_TO_PLAY.map((row) => (
                <div key={row.action}>
                  <small>{row.action}</small>
                  <b>
                    {row.button} <kbd className="arc-kbd">{row.keys}</kbd>
                  </b>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="arc-blk arc-spaced">
          <span className="arc-label">Switch console</span>
          <div className="arc-row">
            {ARCADE_GAMES.filter((other) => other.id !== game.id).map((other) => (
              <button type="button" className="arc-btn arc-sm" key={other.id} onClick={() => onPick(other.id)}>
                <i className="arc-swatch" style={{ "--h": other.hue } as CSSProperties} />
                {other.name}
              </button>
            ))}
          </div>
        </div>
        <p className="arc-row arc-spaced">
          <button type="button" className="arc-btn" onClick={onBack}>
            Back to all consoles
          </button>
        </p>
      </div>
    </div>
  )
}

interface PopUpConsoleProps {
  game: ArcadeGame
  onPlay: () => void
  aRef: Ref<HTMLButtonElement>
}

/** A console whose game opens in the dialog: A and START launch it, the other keys just click. */
function PopUpConsole({ game, onPlay, aRef }: PopUpConsoleProps) {
  const handlePad = (key: PadKey) => {
    if (key === "a") onPlay()
    else playSfx("move")
  }
  return <Console game={game} onPad={handlePad} aLabel={`A: play ${game.name}`} aRef={aRef} screen={<TitleCard game={game} hint="Press A to play" />} />
}

export default memo(GamesSection)
