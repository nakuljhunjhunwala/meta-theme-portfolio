"use client"

import { useEffect, useRef } from "react"
import { canRefract, lensFilter } from "./refraction"

interface WaterDropletProps {
  /** Selector of the wallpaper element to copy into the droplet. */
  wallSelector: string
  /** Selector of the page content to copy into the droplet. */
  pageSelector: string
}

/** How much larger things look through the droplet. */
const ZOOM = 1.42
const RESIZE_SETTLE_MS = 150
const NARROW_SCREEN = 700

/* Movement, per frame. */
const SPRING = 0.16
const SPRING_DAMPING = 0.72
const SLIDE_FRICTION = 0.965
const BOUNCE = 0.55
const REST_SPEED = 0.06
const STRETCH_PER_SPEED = 0.011
const MAX_STRETCH = 0.24

/**
 * A draggable drop of water that magnifies whatever is under it.
 *
 * Inside the circle is an enlarged copy of the wallpaper and the page. Moving the droplet only
 * changes transforms, so nothing is re-laid out. It trails the finger like water while held,
 * slides and bounces softly off the screen edges when flicked, and runs no frame loop at rest.
 */
export default function WaterDroplet({ wallSelector, pageSelector }: WaterDropletProps) {
  const lensRef = useRef<HTMLDivElement>(null)
  const bendRef = useRef<HTMLDivElement>(null)
  const wallRef = useRef<HTMLDivElement>(null)
  const pageRef = useRef<HTMLDivElement>(null)
  const defsRef = useRef<SVGDefsElement>(null)

  useEffect(() => {
    const lens = lensRef.current
    const bend = bendRef.current
    const wallCopy = wallRef.current
    const pageCopy = pageRef.current
    const defs = defsRef.current
    if (!lens || !bend || !wallCopy || !pageCopy || !defs) return

    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const drop = { x: 0, y: 0, vx: 0, vy: 0, targetX: 0, targetY: 0, radius: 0, held: false }
    let frame = 0
    let scrollQueued = false

    /** Copies the live wallpaper and page into the droplet. The copy is for looking only. */
    const fill = () => {
      const wall = document.querySelector(wallSelector)
      const page = document.querySelector(pageSelector)
      if (!wall || !page) return
      const pageClone = page.cloneNode(true) as HTMLElement
      pageClone.removeAttribute("id")
      pageClone.querySelectorAll("[id]").forEach((element) => element.removeAttribute("id"))
      pageClone.querySelectorAll("iframe").forEach((element) => element.remove())
      pageClone.querySelectorAll("a, button").forEach((element) => element.setAttribute("tabindex", "-1"))
      wallCopy.replaceChildren(wall.cloneNode(true))
      pageCopy.replaceChildren(pageClone)
    }

    const paint = () => {
      const { x, y, radius } = drop
      const stretch = calm ? 0 : Math.min(Math.hypot(drop.vx, drop.vy) * STRETCH_PER_SPEED, MAX_STRETCH)
      const angle = Math.atan2(drop.vy, drop.vx)
      lens.style.transform = `translate(${x - radius}px,${y - radius}px) rotate(${angle}rad) scale(${1 + stretch},${1 - stretch * 0.6}) rotate(${-angle}rad)`
      wallCopy.style.transform = `translate(${radius - x * ZOOM}px,${radius - y * ZOOM}px) scale(${ZOOM})`
      pageCopy.style.transform = `translate(${radius - x * ZOOM}px,${radius - (y + window.scrollY) * ZOOM}px) scale(${ZOOM})`
    }

    /** Matches the copies to the window and keeps the droplet on screen. */
    const measure = () => {
      const width = document.documentElement.clientWidth
      const height = window.innerHeight
      drop.radius = lens.offsetWidth / 2
      wallCopy.style.width = `${width}px`
      wallCopy.style.height = `${height}px`
      pageCopy.style.width = `${width}px`
      drop.x = Math.min(Math.max(drop.x, drop.radius), width - drop.radius)
      drop.y = Math.min(Math.max(drop.y, drop.radius), height - drop.radius)
    }

    /** Chromium only: bends the picture near the rim, like a real drop. */
    const bendRim = () => {
      if (!canRefract()) return
      const diameter = lens.offsetWidth
      defs.innerHTML = lensFilter({ id: "gl-lens-drop", width: diameter, height: diameter, rim: 0.3, strength: 0.34, blur: 0.5 })
      bend.style.filter = "url(#gl-lens-drop)"
    }

    const step = () => {
      const width = document.documentElement.clientWidth
      const height = window.innerHeight
      const { radius } = drop
      if (drop.held) {
        drop.vx = (drop.vx + (drop.targetX - drop.x) * SPRING) * SPRING_DAMPING
        drop.vy = (drop.vy + (drop.targetY - drop.y) * SPRING) * SPRING_DAMPING
      } else {
        drop.vx *= SLIDE_FRICTION
        drop.vy *= SLIDE_FRICTION
      }
      drop.x += drop.vx
      drop.y += drop.vy
      if (drop.x < radius) { drop.x = radius; drop.vx = Math.abs(drop.vx) * BOUNCE }
      if (drop.x > width - radius) { drop.x = width - radius; drop.vx = -Math.abs(drop.vx) * BOUNCE }
      if (drop.y < radius) { drop.y = radius; drop.vy = Math.abs(drop.vy) * BOUNCE }
      if (drop.y > height - radius) { drop.y = height - radius; drop.vy = -Math.abs(drop.vy) * BOUNCE }

      const catchingUp = drop.held && Math.hypot(drop.targetX - drop.x, drop.targetY - drop.y) > 0.5
      const moving = Math.hypot(drop.vx, drop.vy) > REST_SPEED || catchingUp
      if (!moving) {
        drop.vx = 0
        drop.vy = 0
      }
      paint()
      frame = moving || drop.held ? requestAnimationFrame(step) : 0
    }
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(step)
    }

    const onPointerDown = (event: PointerEvent) => {
      lens.setPointerCapture?.(event.pointerId)
      fill()
      drop.held = true
      drop.targetX = event.clientX
      drop.targetY = event.clientY
      lens.classList.add("gl-is-held", "gl-was-moved")
      wake()
      event.preventDefault()
    }
    const onPointerMove = (event: PointerEvent) => {
      if (!drop.held) return
      drop.targetX = event.clientX
      drop.targetY = event.clientY
    }
    const onRelease = () => {
      drop.held = false
      lens.classList.remove("gl-is-held")
      if (calm) {
        drop.vx = 0
        drop.vy = 0
      }
    }
    const onScroll = () => {
      if (scrollQueued || frame) return
      scrollQueued = true
      requestAnimationFrame(() => {
        scrollQueued = false
        paint()
      })
    }
    let resizeTimer = 0
    const onResize = () => {
      window.clearTimeout(resizeTimer)
      resizeTimer = window.setTimeout(() => {
        measure()
        bendRim()
        paint()
      }, RESIZE_SETTLE_MS)
    }

    /* Start beside the name on wide screens, at the top right on phones. */
    const screenWidth = document.documentElement.clientWidth
    const isNarrow = screenWidth < NARROW_SCREEN
    drop.radius = lens.offsetWidth / 2
    drop.x = isNarrow ? screenWidth - drop.radius - 14 : screenWidth / 2 + Math.min(300, screenWidth * 0.24)
    drop.y = isNarrow ? 190 : 214
    fill()
    measure()
    bendRim()
    paint()

    lens.addEventListener("pointerdown", onPointerDown)
    lens.addEventListener("pointermove", onPointerMove)
    lens.addEventListener("pointerup", onRelease)
    lens.addEventListener("pointercancel", onRelease)
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onResize)
    return () => {
      cancelAnimationFrame(frame)
      window.clearTimeout(resizeTimer)
      lens.removeEventListener("pointerdown", onPointerDown)
      lens.removeEventListener("pointermove", onPointerMove)
      lens.removeEventListener("pointerup", onRelease)
      lens.removeEventListener("pointercancel", onRelease)
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onResize)
    }
  }, [wallSelector, pageSelector])

  return (
    <div ref={lensRef} className="gl-lens" aria-hidden="true">
      <svg width="0" height="0" style={{ position: "absolute" }}>
        <defs ref={defsRef} />
      </svg>
      <div className="gl-lens-view">
        <div ref={bendRef} className="gl-lens-bend">
          <div ref={wallRef} className="gl-lens-wall" />
          <div ref={pageRef} className="gl-lens-page" />
        </div>
      </div>
      <span className="gl-lens-hint">Drag me</span>
    </div>
  )
}
