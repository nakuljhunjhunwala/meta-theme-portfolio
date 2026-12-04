"use client"

import { useEffect, useRef, useState, type CSSProperties } from "react"
import Link from "next/link"
import { Briefcase, Home, Layers, LayoutGrid, Mail, MapPin, Palette, Sparkles, type LucideIcon } from "lucide-react"
import { themes } from "../../ThemeSwitcher"
import { SECTIONS, type SectionId } from "./nav"

interface DockProps {
  /** Index in SECTIONS of the section the reader is in. */
  activeIndex: number
  /** Opens the chat. Left out while Ask AI is switched off, which hides the button. */
  onAskAi?: () => void
}

const SECTION_ICONS: Record<SectionId, LucideIcon> = {
  about: Home,
  experience: Briefcase,
  skills: Layers,
  projects: LayoutGrid,
  travel: MapPin,
  contact: Mail,
}

const CURRENT_THEME = "glass"

/** The floating bar at the bottom: section links with a bead that slides to the current one, and the theme list. */
export default function Dock({ activeIndex, onAskAi }: DockProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const boxRef = useRef<HTMLDivElement>(null)

  /* The theme list closes on Escape or a press anywhere outside it. */
  useEffect(() => {
    if (!menuOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false)
    }
    const onPointerDown = (event: PointerEvent) => {
      if (!boxRef.current?.contains(event.target as Node)) setMenuOpen(false)
    }
    document.addEventListener("keydown", onKeyDown)
    document.addEventListener("pointerdown", onPointerDown)
    return () => {
      document.removeEventListener("keydown", onKeyDown)
      document.removeEventListener("pointerdown", onPointerDown)
    }
  }, [menuOpen])

  return (
    <div className="gl-dock-wrap">
      <div ref={boxRef} className="gl-dock-box">
        {/* A sibling of the dock, not a child: glass inside glass cannot blur the page. */}
        {menuOpen && (
          <div id="gl-theme-menu" className="gl-menu gl-glass gl-glass-live">
            <p className="gl-eyebrow">Switch theme</p>
            <ul>
              {themes.map((theme) => (
                <li key={theme.id}>
                  <Link
                    href={`/themes/${theme.id}`}
                    aria-current={theme.id === CURRENT_THEME ? "true" : undefined}
                    onClick={() => setMenuOpen(false)}
                  >
                    <span aria-hidden="true">{theme.icon}</span>
                    {theme.name}
                    {theme.id === CURRENT_THEME && <small>You are here</small>}
                  </Link>
                </li>
              ))}
            </ul>
            <Link href="/" className="gl-menu-home">
              Back to the start page
            </Link>
          </div>
        )}

        <div className="gl-dock gl-glass gl-glass-live" data-lens>
          <nav aria-label="Sections" style={{ "--i": activeIndex } as CSSProperties}>
            <span className="gl-bead" aria-hidden="true" />
            {SECTIONS.map((section, index) => {
              const Icon = SECTION_ICONS[section.id]
              return (
                <a key={section.id} href={`#${section.id}`} aria-current={index === activeIndex ? "true" : undefined}>
                  <Icon className="gl-ico" aria-hidden="true" />
                  {section.label}
                </a>
              )
            })}
          </nav>
          <span className="gl-sep" aria-hidden="true" />
          {onAskAi && (
            <button type="button" className="gl-tool" onClick={onAskAi}>
              <Sparkles className="gl-ico" aria-hidden="true" />
              Ask AI
            </button>
          )}
          <button
            type="button"
            className="gl-tool"
            aria-expanded={menuOpen}
            aria-controls="gl-theme-menu"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <Palette className="gl-ico" aria-hidden="true" />
            Themes
          </button>
        </div>
      </div>
    </div>
  )
}
