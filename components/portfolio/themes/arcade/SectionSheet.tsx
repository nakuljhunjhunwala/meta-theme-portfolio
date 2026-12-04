import { useRef, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { usePortfolioStore } from "@/stores/portfolioStore"
import { themes } from "../../ThemeSwitcher"
import { pad2 } from "./data"
import { SECTIONS } from "./sections"
import { useDialog, type ArcadeMode } from "./hooks"
import { Icon } from "./Icon"
import { ModeSwitch } from "./TopBar"
import { ASK_AI_ENABLED } from "@/lib/features"

/** The three things the sheet can show. */
export type SheetPanel = "sections" | "more" | "themes"

const ARCADE_THEME_ID = "arcade"

interface SheetRowProps {
  /** Two-character marker in the left column. */
  marker: string
  title: string
  hint: string
  current?: boolean
  onClick: () => void
}

function SheetRow({ marker, title, hint, current = false, onClick }: SheetRowProps) {
  return (
    <button type="button" className="arc-srow" aria-current={current} onClick={onClick}>
      <i>{marker}</i>
      <span>
        <b>{title}</b>
        <small>{hint}</small>
      </span>
    </button>
  )
}

interface SectionSheetProps {
  panel: SheetPanel
  mode: ArcadeMode | null
  /** Index of the section being shown, or -1 on the start screen. */
  currentSection: number
  soundOn: boolean
  onClose: () => void
  onSection: (index: number) => void
  onMode: (mode: ArcadeMode) => void
  onSound: () => void
  onThemes: () => void
  onAskAi: () => void
}

const TITLES: Record<SheetPanel, string> = { sections: "Sections", more: "More", themes: "Themes" }

/**
 * The pop-up sheet above the bottom bar: the section list, the phone "more"
 * menu, or the theme list. Render it with `key={panel}` so focus and the
 * entrance animation restart when one panel replaces another.
 */
export default function SectionSheet(props: SectionSheetProps) {
  const { panel, onClose } = props
  const sheetRef = useRef<HTMLDivElement>(null)
  useDialog(sheetRef, onClose)

  let body: ReactNode
  if (panel === "sections") body = <SectionsPanel {...props} />
  else if (panel === "more") body = <MorePanel {...props} />
  else body = <ThemesPanel />

  return (
    <>
      <div className="arc-scrim" onClick={onClose} />
      <div className="arc-sheet" ref={sheetRef} role="dialog" aria-modal="true" aria-labelledby="arc-sheet-title">
        <div className="arc-sheet-h">
          <b id="arc-sheet-title">{TITLES[panel]}</b>
          <button type="button" className="arc-x" onClick={onClose} aria-label="Close">
            <Icon name="close" />
          </button>
        </div>
        {body}
      </div>
    </>
  )
}

function SectionsPanel({ mode, currentSection, onSection, onMode }: SectionSheetProps) {
  return (
    <>
      {SECTIONS.map((section, index) => (
        <SheetRow
          key={section.id}
          marker={pad2(index + 1)}
          title={section.title}
          hint={section.summary}
          current={index === currentSection}
          onClick={() => onSection(index)}
        />
      ))}
      <div className="arc-opt">
        <span>View</span>
        <ModeSwitch current={mode} onChange={onMode} />
      </div>
    </>
  )
}

function MorePanel({ soundOn, onSound, onThemes, onAskAi }: SectionSheetProps) {
  return (
    <>
      <SheetRow marker="01" title={`Sound: ${soundOn ? "on" : "off"}`} hint="Short effects, silent until you turn them on" onClick={onSound} />
      <SheetRow marker="02" title="Themes" hint="Switch to another look for this portfolio" onClick={onThemes} />
      {ASK_AI_ENABLED && <SheetRow marker="03" title="Ask AI" hint="Ask a question about my work" onClick={onAskAi} />}
    </>
  )
}

/** Lists the site's themes. Like the shared switcher, it only navigates: the theme route sets the store itself. */
function ThemesPanel() {
  const router = useRouter()
  const resetToLanding = usePortfolioStore((state) => state.resetToLanding)

  const openLanding = () => {
    resetToLanding()
    router.push("/")
  }

  return (
    <>
      {themes.map((theme, index) => {
        const isCurrent = theme.id === ARCADE_THEME_ID
        return (
          <SheetRow
            key={theme.id}
            marker={pad2(index + 1)}
            title={theme.name}
            hint={isCurrent ? "You are here" : "Open this theme"}
            current={isCurrent}
            onClick={() => {
              if (!isCurrent) router.push(`/themes/${theme.id}`)
            }}
          />
        )
      })}
      <div className="arc-opt">
        <span>All themes at a glance</span>
        <button type="button" className="arc-btn arc-sm" onClick={openLanding}>
          Landing page
        </button>
      </div>
    </>
  )
}
