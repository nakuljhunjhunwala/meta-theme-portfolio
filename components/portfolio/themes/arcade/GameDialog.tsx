import { Suspense, useRef } from "react"
import { DIALOG_GAMES, gameById, type DialogGameId } from "./games"
import { useDialog } from "./hooks"
import { Icon } from "./Icon"

interface GameDialogProps {
  gameId: DialogGameId
  onClose: () => void
}

/** Hosts one of the site's existing games. The game's code is downloaded only when this opens. */
export default function GameDialog({ gameId, onClose }: GameDialogProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  useDialog(panelRef, onClose)

  const game = gameById(gameId)
  const Game = DIALOG_GAMES[gameId]

  return (
    <div className="arc-dialog" onClick={onClose}>
      <div
        className="arc-dialog-panel"
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={`${game.name} on the NJ·POCKET`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="arc-dialog-h">
          <b>NJ&middot;POCKET &middot; {game.name}</b>
          <button type="button" className="arc-x" onClick={onClose} aria-label="Close game">
            <Icon name="close" />
          </button>
        </div>
        <div className="arc-dialog-body">
          <Suspense fallback={<p className="arc-dialog-wait">LOADING...</p>}>
            <Game />
          </Suspense>
        </div>
      </div>
    </div>
  )
}
