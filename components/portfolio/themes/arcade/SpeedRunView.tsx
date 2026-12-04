import { useEffect, useLayoutEffect, useRef, type ReactNode, type RefObject } from "react"
import { SECTIONS } from "./sections"
import { sectionHeadingId } from "./SectionHeader"

/** Scrolls the Speed run page so the given section starts at the top. */
export function scrollSpeedRunTo(view: HTMLElement | null, index: number, smooth: boolean): void {
  const section = view?.children[index]
  if (view && section instanceof HTMLElement) view.scrollTo({ top: section.offsetTop, behavior: smooth ? "smooth" : "auto" })
}

interface SpeedRunViewProps {
  /** The scrolling element, owned by the theme root so it can scroll to a section. */
  viewRef: RefObject<HTMLElement | null>
  /** The section to open on. */
  startAt: number
  /** Called as scrolling brings another section to the reading line. */
  onSectionVisible: (index: number) => void
  renderSection: (index: number) => ReactNode
}

/** Speed run: all seven sections on one scrolling page. */
export default function SpeedRunView({ viewRef, startAt, onSectionVisible, renderSection }: SpeedRunViewProps) {
  const openAt = useRef(startAt)
  const notify = useRef(onSectionVisible)
  useEffect(() => {
    notify.current = onSectionVisible
  })

  /* Open on the section the visitor was already looking at. */
  useLayoutEffect(() => scrollSpeedRunTo(viewRef.current, openAt.current, false), [viewRef])

  /* The current section is whichever one crosses a thin band about a third of the way down. */
  useEffect(() => {
    const view = viewRef.current
    if (!view) return
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) notify.current(Array.prototype.indexOf.call(view.children, entry.target))
        }
      },
      { root: view, rootMargin: "-35% 0px -60% 0px" },
    )
    for (const section of view.children) observer.observe(section)
    return () => observer.disconnect()
  }, [viewRef])

  return (
    <section className="arc-view" ref={viewRef} aria-label="All sections">
      {SECTIONS.map((section, index) => (
        <section className="arc-sec" key={section.id} aria-labelledby={sectionHeadingId(index)}>
          <div className="arc-wrap">{renderSection(index)}</div>
        </section>
      ))}
    </section>
  )
}
