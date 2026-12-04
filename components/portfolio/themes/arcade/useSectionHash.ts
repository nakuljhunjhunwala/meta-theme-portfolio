import { useEffect, useRef } from "react"
import { sectionIndexFromHash, type SectionId } from "./sections"

/**
 * Keeps the URL hash in step with the section on screen, so sections can be
 * linked to (/themes/arcade#skills) and the browser's Back button works.
 *
 * @param sectionId  The section being shown, or null on the start screen.
 * @param rewrite    True while the section changes by scrolling (Speed run):
 *                   the current history entry is rewritten instead of adding one.
 * @param onNavigate Called when Back or Forward lands on another entry, with
 *                   that section's index, or -1 for the start screen.
 */
export function useSectionHash(sectionId: SectionId | null, rewrite: boolean, onNavigate: (index: number) => void): void {
  const navigate = useRef(onNavigate)
  useEffect(() => {
    navigate.current = onNavigate
  })

  useEffect(() => {
    const hash = sectionId ? `#${sectionId}` : ""
    if (window.location.hash === hash) return
    const url = hash || window.location.pathname + window.location.search
    if (rewrite && window.location.hash) window.history.replaceState(null, "", url)
    else window.history.pushState(null, "", url)
  }, [sectionId, rewrite])

  useEffect(() => {
    const onPopState = () => navigate.current(sectionIndexFromHash(window.location.hash))
    window.addEventListener("popstate", onPopState)
    return () => window.removeEventListener("popstate", onPopState)
  }, [])
}
