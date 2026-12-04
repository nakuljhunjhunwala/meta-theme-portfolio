import { useEffect } from "react"

/** Keys a browser uses to scroll. Games use the same keys to move and fire. */
const GAME_KEYS = [" ", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]

/**
 * Keeps the page still while a game is open.
 *
 * - Arrow keys and Space no longer scroll the page or the game screen.
 * - The page behind the console cannot scroll.
 * - If the window loses focus while a key is held, the key-up never arrives and
 *   the game would keep moving that way forever, so every game key is released.
 */
export function useGameKeyGuard(active: boolean): void {
  useEffect(() => {
    if (!active) return

    const stopScrolling = (e: KeyboardEvent) => {
      if (!GAME_KEYS.includes(e.key) || e.metaKey || e.ctrlKey || e.altKey) return
      const target = e.target
      if (target instanceof HTMLElement) {
        const tag = target.tagName
        if (target.isContentEditable || tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return
        if (tag === "BUTTON" && e.key === " ") return // Space still presses a focused button
      }
      e.preventDefault()
    }

    const releaseGameKeys = () => {
      for (const key of GAME_KEYS) {
        window.dispatchEvent(new KeyboardEvent("keyup", { key, code: key === " " ? "Space" : key, bubbles: true }))
      }
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    window.addEventListener("keydown", stopScrolling)
    window.addEventListener("blur", releaseGameKeys)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener("keydown", stopScrolling)
      window.removeEventListener("blur", releaseGameKeys)
    }
  }, [active])
}
