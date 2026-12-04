import { useEffect, useMemo, useRef, type MouseEvent, type PointerEvent, type SyntheticEvent } from "react"

/** A held key waits this long before it starts repeating, like a real keyboard, so a tap is one move. */
const REPEAT_DELAY_MS = 260
/** Gap between repeated `keydown`s while the key stays held. */
const REPEAT_INTERVAL_MS = 90

interface VirtualKeyOptions {
  /** Keep sending `keydown` while held (D-pad). Off for one-shot keys such as A, B and START. */
  repeat?: boolean
}

export interface VirtualKeyHandlers {
  onPointerDown: (e: PointerEvent<HTMLElement>) => void
  onPointerUp: (e: PointerEvent<HTMLElement>) => void
  onPointerCancel: (e: PointerEvent<HTMLElement>) => void
  onPointerLeave: (e: PointerEvent<HTMLElement>) => void
  onLostPointerCapture: (e: PointerEvent<HTMLElement>) => void
  onContextMenu: (e: SyntheticEvent) => void
  onMouseDown: (e: MouseEvent<HTMLElement>) => void
}

function sendKey(type: "keydown" | "keyup", key: string, repeat = false): void {
  const code = key === " " ? "Space" : key
  window.dispatchEvent(new KeyboardEvent(type, { key, code, repeat, bubbles: true, cancelable: true }))
}

/**
 * Turns an on-screen button into a keyboard key. The games already listen on
 * `window` for keys, so pressing the button sends the same events a real
 * keyboard would: `keydown` on press, `keyup` on release.
 *
 * The pressed look is driven by a `data-pressed` attribute set straight on the
 * element, so holding a button never re-renders React.
 */
export function useVirtualKey(key: string, { repeat = false }: VirtualKeyOptions = {}): VirtualKeyHandlers {
  const isDown = useRef(false)
  const timer = useRef<number | undefined>(undefined)
  // Removes the window-level "finger lifted" listeners added on press
  const stopWatchingWindow = useRef<() => void>(() => {})

  const handlers = useMemo<VirtualKeyHandlers>(() => {
    const stopRepeating = () => {
      // The same id slot holds the first-delay timeout and then the interval; clear both kinds.
      window.clearTimeout(timer.current)
      window.clearInterval(timer.current)
      timer.current = undefined
    }

    const letGo = (button: HTMLElement) => {
      if (!isDown.current) return
      isDown.current = false
      stopRepeating()
      stopWatchingWindow.current()
      delete button.dataset.pressed
      sendKey("keyup", key)
    }

    const press = (e: PointerEvent<HTMLElement>) => {
      const button = e.currentTarget
      // A release that never reached us must not leave the button dead: start clean.
      letGo(button)
      isDown.current = true
      try {
        button.setPointerCapture(e.pointerId) // keep getting events if the finger slides off
      } catch {
        // Capture can be refused; the window listeners below still catch the release.
      }

      // Belt and braces: whatever happens to this button, lifting the finger
      // anywhere (or leaving the window) always releases the key.
      const releaseFromWindow = () => letGo(button)
      window.addEventListener("pointerup", releaseFromWindow)
      window.addEventListener("pointercancel", releaseFromWindow)
      window.addEventListener("blur", releaseFromWindow)
      stopWatchingWindow.current = () => {
        window.removeEventListener("pointerup", releaseFromWindow)
        window.removeEventListener("pointercancel", releaseFromWindow)
        window.removeEventListener("blur", releaseFromWindow)
        stopWatchingWindow.current = () => {}
      }

      button.dataset.pressed = "true"
      sendKey("keydown", key)
      if (!repeat) return
      timer.current = window.setTimeout(() => {
        sendKey("keydown", key, true)
        timer.current = window.setInterval(() => sendKey("keydown", key, true), REPEAT_INTERVAL_MS)
      }, REPEAT_DELAY_MS)
    }

    const release = (e: PointerEvent<HTMLElement>) => letGo(e.currentTarget)

    return {
      onPointerDown: press,
      onPointerUp: release,
      onPointerCancel: release,
      onPointerLeave: release,
      onLostPointerCapture: release,
      onContextMenu: (e) => e.preventDefault(), // no long-press menu on touch screens
      // Keep keyboard focus off the console buttons, so a real Space or Enter
      // afterwards goes to the game instead of "clicking" the last button touched.
      onMouseDown: (e) => e.preventDefault(),
    }
  }, [key, repeat])

  // If the console closes while a button is held, stop repeating and let the key go.
  useEffect(() => {
    return () => {
      window.clearTimeout(timer.current)
      window.clearInterval(timer.current)
      stopWatchingWindow.current()
      if (isDown.current) sendKey("keyup", key)
      isDown.current = false
    }
  }, [key])

  return handlers
}
