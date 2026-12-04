import { useLayoutEffect, useRef } from "react"
import { Cartridge } from "./Cartridge"
import type { ArcadeCartridge } from "./data"

/** A cartridge in the air: where its shelf copy sits and the slot it is heading for. */
export interface CartridgeFlight {
  cart: ArcadeCartridge
  from: DOMRect
  to: DOMRect
}

interface FlyingCartridgeProps {
  flight: CartridgeFlight
  /** Called once the cartridge has seated in the slot. */
  onLand: () => void
}

const FLIGHT_MS = 520
/** Width of the cartridge once it sits in the slot. */
const SEATED_WIDTH = 28
/** How far below the top of the slot the cartridge comes to rest. */
const SEATED_OFFSET = 6

/**
 * A copy of the chosen cartridge that lifts off the shelf, shrinks into the
 * slot in the bottom bar and settles with a small bounce. One short
 * transform-only animation, removed as soon as it lands.
 */
export default function FlyingCartridge({ flight, onLand }: FlyingCartridgeProps) {
  const ref = useRef<SVGSVGElement>(null)
  const land = useRef(onLand)
  land.current = onLand
  const { cart, from, to } = flight

  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    const scale = SEATED_WIDTH / from.width
    const dx = to.left + to.width / 2 - (from.left + from.width / 2)
    const dy = to.top + SEATED_OFFSET - from.top
    const seated = `translate(${dx}px,${dy}px) scale(${scale})`
    const animation = element.animate(
      [
        { transform: "none" },
        { transform: "translate(0,-16px) scale(1.06)", offset: 0.22 },
        { transform: seated, offset: 0.86 },
        { transform: `translate(${dx}px,${dy + 5}px) scale(${scale})`, offset: 0.93 },
        { transform: seated },
      ],
      { duration: FLIGHT_MS, easing: "cubic-bezier(.2,.8,.2,1)", fill: "forwards" },
    )
    animation.onfinish = () => land.current()
    return () => animation.cancel()
  }, [from, to])

  return (
    <Cartridge
      ref={ref}
      cart={cart}
      className="arc-flying"
      style={{ left: from.left, top: from.top, width: from.width, height: from.height }}
    />
  )
}
