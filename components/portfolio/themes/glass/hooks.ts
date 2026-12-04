import { useEffect, useState, type RefObject } from "react"
import { canRefract, lensFilter } from "./refraction"

const RESIZE_SETTLE_MS = 150

/**
 * Which section the reader is in: the last one whose top has passed 40% of the screen,
 * or the final one once the page is scrolled to the bottom. Checked once per frame while scrolling.
 */
export function useActiveSection(sectionIds: readonly string[]): number {
  const [active, setActive] = useState(0)

  useEffect(() => {
    let queued = false

    const measure = () => {
      queued = false
      const mark = window.innerHeight * 0.4
      let current = 0
      sectionIds.forEach((id, index) => {
        const section = document.getElementById(id)
        if (section && section.getBoundingClientRect().top <= mark) current = index
      })
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4
      setActive(atBottom ? sectionIds.length - 1 : current)
    }
    const onScroll = () => {
      if (queued) return
      queued = true
      requestAnimationFrame(measure)
    }

    measure()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll)
    return () => {
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
    }
  }, [sectionIds])

  return active
}

/**
 * The soft highlight that follows the mouse across glass. It writes the pointer position to
 * two CSS variables once per frame and never re-renders React. Touch screens skip it.
 */
export function usePointerGlow(rootRef: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const root = rootRef.current
    if (!root || !window.matchMedia("(hover: hover)").matches) return
    let x = 0
    let y = 0
    let queued = false

    const onMove = (event: PointerEvent) => {
      x = event.clientX
      y = event.clientY
      if (queued) return
      queued = true
      requestAnimationFrame(() => {
        queued = false
        root.style.setProperty("--mx", `${x}px`)
        root.style.setProperty("--my", `${y}px`)
      })
    }
    window.addEventListener("pointermove", onMove, { passive: true })
    return () => window.removeEventListener("pointermove", onMove)
  }, [rootRef])
}

/**
 * Gives every `[data-lens]` control inside the root a refracting edge, where the browser can.
 * Each control gets its own filter sized to it, rebuilt after the window is resized.
 */
export function useEdgeRefraction(rootRef: RefObject<HTMLElement | null>, defsRef: RefObject<SVGDefsElement | null>): void {
  useEffect(() => {
    const root = rootRef.current
    const defs = defsRef.current
    if (!root || !defs || !canRefract()) return
    const controls = Array.from(root.querySelectorAll<HTMLElement>("[data-lens]"))

    const apply = () => {
      const filters = controls.map((control, index) => {
        const box = control.getBoundingClientRect()
        const width = Math.round(box.width)
        const height = Math.round(box.height)
        if (!width || !height) return ""
        const id = `gl-lens-${index}`
        control.style.backdropFilter = `url(#${id}) saturate(180%)`
        return lensFilter({ id, width, height, rim: 0.13, strength: 0.6, blur: 6 })
      })
      defs.innerHTML = filters.join("")
    }

    let timer = 0
    const onResize = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(apply, RESIZE_SETTLE_MS)
    }
    apply()
    window.addEventListener("resize", onResize)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener("resize", onResize)
      controls.forEach((control) => control.style.removeProperty("backdrop-filter"))
      defs.innerHTML = ""
    }
  }, [rootRef, defsRef])
}
