import { useCallback, useEffect, useRef, useState } from "react"
import { playTone, unlockAudio } from "@/lib/audio"

/** Two reward calls in the same click should sound like one coin, not two overlapping ones. */
const COIN_SOUND_GAP_MS = 60

/** True below Tailwind's `sm` breakpoint. Updates only when the breakpoint is crossed. */
export function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    const query = window.matchMedia("(max-width: 639px)")
    const update = () => setIsMobile(query.matches)
    update()
    query.addEventListener("change", update)
    return () => query.removeEventListener("change", update)
  }, [])

  return isMobile
}

/**
 * Sound effects for the Retro theme. The returned function is stable, and any
 * notes still queued when the theme unmounts are cancelled.
 */
export function useRetroSound(): (type: string) => void {
  const timers = useRef<Set<number>>(new Set())
  const lastCoinAt = useRef(0)
  const audioUnlocked = useRef(false)

  useEffect(() => {
    const pending = timers.current
    return () => {
      pending.forEach((id) => window.clearTimeout(id))
      pending.clear()
    }
  }, [])

  return useCallback((type: string) => {
    const later = (play: () => void, delayMs: number) => {
      const id = window.setTimeout(() => {
        timers.current.delete(id)
        play()
      }, delayMs)
      timers.current.add(id)
    }

    if (!audioUnlocked.current) {
      audioUnlocked.current = true
      unlockAudio()
    }

    switch (type) {
      case "jump":
        playTone(660, 150, 0.06, "square")
        break
      case "coin": {
        const now = performance.now()
        if (now - lastCoinAt.current < COIN_SOUND_GAP_MS) break
        lastCoinAt.current = now
        playTone(988, 80, 0.05, "square")
        later(() => playTone(1319, 120, 0.05, "square"), 80)
        break
      }
      case "achievement":
        playTone(1047, 120, 0.06, "square")
        later(() => playTone(1319, 120, 0.06, "square"), 120)
        later(() => playTone(1568, 200, 0.06, "square"), 240)
        break
      case "start":
      case "select":
        playTone(440, 80, 0.03, "square")
        break
    }
  }, [])
}
