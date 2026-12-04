import type { Ref } from "react"
import { PixelRects } from "./PixelArt"

/** Bit, the theme's own mascot: a small walking monitor on a 16x16 grid. */
const BIT_ROWS = [
  "................",
  "..nnnnnnnnnnnn..",
  ".nwwwwwwwwwwwwn.",
  ".nwkkkkkkkkkkwn.",
  ".nwkkkkkkkkkkwn.",
  ".nwkeekkkkeekwn.",
  ".nwkeekkkkeekwn.",
  ".nwkkkkkkkkkkwn.",
  ".nwkkkrkkrkkkwn.",
  ".nwkkkkrrkkkkwn.",
  ".nwkkkkkkkkkkwn.",
  ".nwwwwwwwwwgwwn.",
  "..nnnnnnnnnnnn..",
  "....nn....nn....",
  "...nnn....nnn...",
  "................",
]
const BIT_PALETTE = { n: "#14213D", w: "#FFF4DC", k: "#1E2E55", e: "#fff", r: "#F2B632", g: "#2FA862" }
const SCREEN = "#1E2E55"
const PUPIL = "#14213D"

interface MascotProps {
  /** Gives the hero access to the pupils so the eyes can follow the pointer. */
  pupilsRef?: Ref<SVGGElement>
}

export function Mascot({ pupilsRef }: MascotProps) {
  return (
    <svg className="arc-mascot" viewBox="0 0 16 16" aria-hidden="true">
      <PixelRects rows={BIT_ROWS} palette={BIT_PALETTE} />
      <g ref={pupilsRef}>
        <rect x="4" y="6" width="1" height="1" fill={PUPIL} />
        <rect x="10" y="6" width="1" height="1" fill={PUPIL} />
      </g>
      {/* Eyelids: scaled to nothing except during a blink (hero only). */}
      <rect className="arc-lid" x="4" y="5" width="2" height="2" fill={SCREEN} />
      <rect className="arc-lid" x="10" y="5" width="2" height="2" fill={SCREEN} />
    </svg>
  )
}
