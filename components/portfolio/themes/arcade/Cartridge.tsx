import type { CSSProperties, Ref } from "react"
import type { ArcadeCartridge } from "./data"
import { PixelRects } from "./PixelArt"

const ART_PALETTE = { a: "#F4E6CF", b: "var(--h)", c: "#9b8f80" }
const CONTACT_PINS = [12, 20, 28, 36, 44, 52]

interface CartridgeProps {
  cart: ArcadeCartridge
  ref?: Ref<SVGSVGElement>
  className?: string
  style?: CSSProperties
  /** Hides the shelf copy while its twin flies to the slot. */
  flying?: boolean
}

/** A project drawn as a game cartridge: coloured label, pixel art, year and serial. */
export function Cartridge({ cart, ref, className, style, flying = false }: CartridgeProps) {
  const hue = { "--h": cart.hue ?? "var(--p-accent)" } as CSSProperties
  return (
    <svg ref={ref} className={className} viewBox="0 0 64 84" style={{ ...hue, ...style }} data-flying={flying} aria-hidden="true">
      <polygon points="6,0 58,0 64,6 64,84 0,84 0,6" fill="#2B2726" />
      <rect x="0" y="80" width="64" height="4" fill="#151212" />
      {[4, 7, 10].map((y) => (
        <rect key={y} x="10" y={y} width="44" height="1" fill="#4A4441" />
      ))}
      <rect x="7" y="14" width="50" height="60" fill="#0E0B0A" />
      <rect x="8" y="15" width="48" height="11" style={{ fill: "var(--h)" }} />
      <text className="arc-cart-code" x="32" y="23.6" textAnchor="middle" fill="#140A06">
        {cart.code}
      </text>
      <PixelRects rows={cart.art} palette={ART_PALETTE} scale={2} offsetX={16} offsetY={29} />
      <rect x="8" y="64" width="48" height="1" style={{ fill: "var(--h)" }} />
      <text className="arc-cart-info" x="10" y="71" fontWeight="700" fill="#BFA58A">
        {cart.category} {cart.year}
        {cart.solo ? " 1P" : ""}
      </text>
      <text className="arc-cart-info" x="54" y="71" textAnchor="end" fill="#7d7166">
        {cart.serial}
      </text>
      {CONTACT_PINS.map((x) => (
        <rect key={x} x={x - 2} y="77" width="4" height="3" fill="#8a7a3a" />
      ))}
    </svg>
  )
}
