import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react"

/* ---------- settings kept between visits ---------- */

/** "play" shows one section at a time; "speedrun" shows everything on one page. */
export type ArcadeMode = "play" | "speedrun"

export interface ArcadeSettings {
  /** Null until the visitor has picked a mode. */
  mode: ArcadeMode | null
  sound: boolean
}

const STORAGE_KEY = "arcade-theme:v1"
const DEFAULT_SETTINGS: ArcadeSettings = { mode: null, sound: false }

function readSettings(): ArcadeSettings {
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null")
    if (typeof saved !== "object" || saved === null) return DEFAULT_SETTINGS
    const { mode, sound } = saved as Record<string, unknown>
    return { mode: mode === "play" || mode === "speedrun" ? mode : null, sound: sound === true }
  } catch {
    return DEFAULT_SETTINGS
  }
}

/** Mode and sound, saved in localStorage under one key. */
export function useArcadeSettings(): [ArcadeSettings, (patch: Partial<ArcadeSettings>) => void] {
  const [settings, setSettings] = useState<ArcadeSettings>(readSettings)

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
    } catch {
      // Private browsing or a full disk: the settings simply last for this visit.
    }
  }, [settings])

  const update = useCallback((patch: Partial<ArcadeSettings>) => setSettings((current) => ({ ...current, ...patch })), [])
  return [settings, update]
}

/* ---------- media queries ---------- */

function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const media = window.matchMedia(query)
      media.addEventListener("change", onChange)
      return () => media.removeEventListener("change", onChange)
    },
    [query],
  )
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  )
}

export const usePrefersReducedMotion = (): boolean => useMediaQuery("(prefers-reduced-motion: reduce)")

/* ---------- keyboard ---------- */

/** Listens for key presses on the window. The handler may change every render without re-subscribing. */
export function useWindowKeydown(handler: (event: KeyboardEvent) => void): void {
  const latest = useRef(handler)
  useEffect(() => {
    latest.current = handler
  })
  useEffect(() => {
    const listener = (event: KeyboardEvent) => latest.current(event)
    window.addEventListener("keydown", listener)
    return () => window.removeEventListener("keydown", listener)
  }, [])
}

/* ---------- dialogs ---------- */

const FOCUSABLE = 'button:not([disabled]), a[href], input, [tabindex]:not([tabindex="-1"])'

/**
 * Behaviour shared by the sheet and the game dialog: focus moves in when it
 * opens, Tab stays inside, Escape closes it, and focus returns to where it
 * was when it closes.
 */
export function useDialog(ref: RefObject<HTMLElement | null>, onClose: () => void): void {
  const close = useRef(onClose)
  useEffect(() => {
    close.current = onClose
  })

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    const opener = document.activeElement
    const first = dialog.querySelector<HTMLElement>('[aria-current="true"]') ?? dialog.querySelector<HTMLElement>(FOCUSABLE)
    first?.focus()

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        /* Stop here so the page behind does not also act on the same key press. */
        event.stopPropagation()
        close.current()
        return
      }
      if (event.key !== "Tab") return
      const items = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE))
      if (items.length === 0) return
      const firstItem = items[0]
      const lastItem = items[items.length - 1]
      if (event.shiftKey && document.activeElement === firstItem) {
        event.preventDefault()
        lastItem.focus()
      } else if (!event.shiftKey && document.activeElement === lastItem) {
        event.preventDefault()
        firstItem.focus()
      }
    }
    document.addEventListener("keydown", onKeyDown)
    return () => {
      document.removeEventListener("keydown", onKeyDown)
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus()
    }
  }, [ref])
}
