import { PROFILE } from "./data"
import { SECTIONS } from "./sections"
import type { ArcadeMode } from "./hooks"
import { Icon } from "./Icon"

interface ModeSwitchProps {
  /** The mode being shown, or null on the start screen. */
  current: ArcadeMode | null
  onChange: (mode: ArcadeMode) => void
}

/** The PLAY / SPEED RUN switch, used in the top bar and in the section sheet. */
export function ModeSwitch({ current, onChange }: ModeSwitchProps) {
  return (
    <div className="arc-seg" role="group" aria-label="How to view">
      <button type="button" aria-pressed={current === "play"} onClick={() => onChange("play")}>
        Play
      </button>
      <button type="button" aria-pressed={current === "speedrun"} onClick={() => onChange("speedrun")}>
        Speed run
      </button>
    </div>
  )
}

interface TopBarProps {
  mode: ArcadeMode | null
  /** Index of the section being shown, or -1 on the start screen. */
  currentSection: number
  onHome: () => void
  onSection: (index: number) => void
  onMenu: () => void
  onMode: (mode: ArcadeMode) => void
}

export default function TopBar({ mode, currentSection, onHome, onSection, onMenu, onMode }: TopBarProps) {
  return (
    <header className="arc-bar arc-top">
      <button type="button" className="arc-brand" onClick={onHome} aria-label={`${PROFILE.name}, back to start`}>
        <span className="arc-emblem" aria-hidden="true">
          {PROFILE.initials}
        </span>
        <span>{PROFILE.name}</span>
      </button>

      <nav className="arc-nav" aria-label="Sections">
        {SECTIONS.map((section, index) => (
          <button type="button" key={section.id} aria-current={index === currentSection} onClick={() => onSection(index)}>
            {section.navLabel}
          </button>
        ))}
      </nav>

      <button type="button" className="arc-menu-btn" onClick={onMenu}>
        <Icon name="menu" />
        Menu
      </button>
      <ModeSwitch current={mode} onChange={onMode} />
    </header>
  )
}
