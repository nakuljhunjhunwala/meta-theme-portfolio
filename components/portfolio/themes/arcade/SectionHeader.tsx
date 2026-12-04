import { pad2 } from "./data"
import { SECTIONS } from "./sections"

/** "screen" is one section filling the view (Play); "scroll" is the long page (Speed run). */
export type SectionVariant = "screen" | "scroll"

interface SectionHeaderProps {
  index: number
  variant: SectionVariant
}

export function sectionHeadingId(index: number): string {
  return `arc-heading-${SECTIONS[index].id}`
}

export function SectionHeader({ index, variant }: SectionHeaderProps) {
  const section = SECTIONS[index]
  return (
    <header className="arc-sh">
      <p className="arc-tag">
        <b>{pad2(index + 1)}</b>
        {section.tag}
      </p>
      <h2 id={sectionHeadingId(index)}>{section.title}</h2>
      <p className="arc-lede">{(variant === "scroll" && section.speedRunLede) || section.lede}</p>
    </header>
  )
}

interface ChipsProps {
  items: readonly string[]
  /** Filled navy chips instead of outlined ones. */
  solid?: boolean
}

export function Chips({ items, solid = false }: ChipsProps) {
  return (
    <div className="arc-chips">
      {items.map((item) => (
        <span key={item} className={solid ? "arc-chip arc-on" : "arc-chip"}>
          {item}
        </span>
      ))}
    </div>
  )
}
