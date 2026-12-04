import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react"
import { PROFILE } from "./data"
import { Mascot } from "./Mascot"
import { Clouds, HERO_CLOUDS, Hills, Trees } from "./Scenery"

interface HeroProps {
  onPlay: () => void
  onSpeedRun: () => void
}

/**
 * Drifting clouds and eyes that follow the pointer are extras for capable
 * desktops: a mouse, plenty of cores and memory, and no data-saver.
 */
function isCapableDesktop(): boolean {
  const device = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }
  if (device.connection?.saveData) return false
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return false
  return (device.hardwareConcurrency || 4) >= 8 && (device.deviceMemory === undefined || device.deviceMemory >= 8)
}

/** How far (in pixels) the pointer must be from the mascot before its eyes shift. */
const LOOK_DISTANCE = 60

export default function Hero({ onPlay, onSpeedRun }: HeroProps) {
  const [lively] = useState(isCapableDesktop)
  const buddyRef = useRef<HTMLDivElement>(null)
  const pupilsRef = useRef<SVGGElement>(null)
  const frame = useRef(0)

  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  /* At most one cheap update per frame, and only while the pointer is moving. */
  const followPointer = (event: ReactPointerEvent<HTMLElement>) => {
    if (frame.current) return
    const { clientX, clientY } = event
    frame.current = requestAnimationFrame(() => {
      frame.current = 0
      const buddy = buddyRef.current?.getBoundingClientRect()
      if (!buddy) return
      const lookRight = clientX - (buddy.left + buddy.width / 2) > LOOK_DISTANCE
      const lookUp = clientY - (buddy.top + buddy.height / 2.6) < -LOOK_DISTANCE
      pupilsRef.current?.setAttribute("transform", `translate(${lookRight ? 1 : 0},${lookUp ? -1 : 0})`)
    })
  }

  return (
    <section
      className={`arc-view arc-title${lively ? " arc-lively" : ""}`}
      aria-label="Start"
      onPointerMove={lively ? followPointer : undefined}
    >
      <div className="arc-scene" aria-hidden="true">
        <Clouds className="arc-clouds" clouds={HERO_CLOUDS} />
        <Hills className="arc-hills" farColor="#B9E2CC" nearColor="#9AD4B2" />
        <div className="arc-sun" />
        <Trees />
        <div className="arc-ground" />
      </div>

      <div className="arc-hero">
        <p className="arc-kicker">PORTFOLIO &middot; ARCADE EDITION</p>
        <div className="arc-logo-box">
          <h1 className="arc-logo" data-text={PROFILE.name.toUpperCase()}>
            {PROFILE.name.toUpperCase()}
          </h1>
        </div>
        <p className="arc-role">{PROFILE.heroLine}</p>
        <div className="arc-cta">
          <button type="button" className="arc-big arc-pri" onClick={onPlay}>
            <b>Play</b>
            <span>Explore section by section</span>
          </button>
          <button type="button" className="arc-big" onClick={onSpeedRun}>
            <b>Speed run</b>
            <span>Everything on one page</span>
          </button>
          <a className="arc-resume" href={PROFILE.resumeUrl} download={PROFILE.resumeFileName}>
            Resume (PDF)
          </a>
        </div>
        <div className="arc-facts">
          {PROFILE.heroFacts.map((fact) => (
            <div className="arc-fact" key={fact.label}>
              <small>{fact.label}</small>
              <b>{fact.value}</b>
            </div>
          ))}
        </div>
        <p className="arc-press" aria-hidden="true">
          &#9654; PRESS ENTER TO PLAY
        </p>
      </div>

      <div className="arc-buddy" ref={buddyRef} aria-hidden="true">
        <div className="arc-bubble">
          HI! I AM BIT.
          <br />
          PICK A MODE.
        </div>
        <Mascot pupilsRef={pupilsRef} />
      </div>
    </section>
  )
}
