import type { CSSProperties } from "react"

const PATHS = {
  menu: "M2 4h12M2 8h12M2 12h12",
  prev: "M10 3L5 8l5 5",
  next: "M6 3l5 5-5 5",
  sound: "M2 6h3l4-3v10l-4-3H2zM12 6v4M14 4v8",
  themes: "M2 2h5v5H2zM9 2h5v5H9zM2 9h5v5H2zM9 9h5v5H9z",
  chat: "M2 3h12v8H8l-3 3v-3H2z",
  more: "M3 8h.01M8 8h.01M13 8h.01",
  close: "M3 3l10 10M13 3L3 13",
  chevronUp: "M4 10l4-4 4 4",
} as const

export type IconName = keyof typeof PATHS

interface IconProps {
  name: IconName
  style?: CSSProperties
}

/** The theme's square-capped line icons, 16x16. Always decorative. */
export function Icon({ name, style }: IconProps) {
  return (
    <svg className="arc-i" viewBox="0 0 16 16" aria-hidden="true" style={style}>
      <path d={PATHS[name]} />
    </svg>
  )
}
