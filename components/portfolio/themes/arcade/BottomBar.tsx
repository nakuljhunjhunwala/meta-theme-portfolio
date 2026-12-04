import type { Ref } from "react"
import { Cartridge } from "./Cartridge"
import { pad2, type ArcadeCartridge } from "./data"
import { SECTIONS } from "./sections"
import { Icon } from "./Icon"
import { ASK_AI_ENABLED } from "@/lib/features"

interface BottomBarProps {
  /** Index of the section being shown, or -1 on the start screen. */
  currentSection: number
  /** Sections the visitor has already opened. */
  seen: ReadonlySet<number>
  cart: ArcadeCartridge
  /** The slot a chosen cartridge flies into. */
  bayRef: Ref<HTMLDivElement>
  soundOn: boolean
  onPrev: () => void
  onNext: () => void
  onMenu: () => void
  onMore: () => void
  onSound: () => void
  onThemes: () => void
  onAskAi: () => void
}

export default function BottomBar(props: BottomBarProps) {
  const { currentSection, seen, cart, bayRef, soundOn } = props
  const onStart = currentSection < 0
  const pipState = (index: number) => (index === currentSection ? "current" : seen.has(index) ? "seen" : "new")

  return (
    <footer className="arc-bar arc-deck">
      <div className="arc-slot" aria-live="polite">
        <div className="arc-bay" ref={bayRef} aria-hidden="true">
          <Cartridge cart={cart} />
        </div>
        <div>
          <small>CARTRIDGE LOADED</small>
          <b>{cart.shortTitle}</b>
        </div>
      </div>

      <div className="arc-steps">
        <button type="button" className="arc-sq" onClick={props.onPrev} disabled={currentSection <= 0} aria-label="Previous section">
          <Icon name="prev" />
        </button>
        <button type="button" className="arc-pill" onClick={props.onMenu} aria-label="Open section list">
          {onStart ? (
            <span>All sections</span>
          ) : (
            <>
              <span className="arc-pips" aria-hidden="true">
                {SECTIONS.map((section, index) => (
                  <b key={section.id} data-state={pipState(index)} />
                ))}
              </span>
              <span className="arc-pill-count">
                {pad2(currentSection + 1)}/{pad2(SECTIONS.length)}
              </span>
              <span>{SECTIONS[currentSection].title}</span>
            </>
          )}
        </button>
        <button
          type="button"
          className="arc-sq"
          onClick={props.onNext}
          disabled={currentSection === SECTIONS.length - 1}
          aria-label="Next section"
        >
          <Icon name="next" />
        </button>
      </div>

      <div className="arc-tools">
        <button type="button" className="arc-tool" onClick={props.onSound} aria-pressed={soundOn}>
          <Icon name="sound" />
          <span>{soundOn ? "Sound on" : "Sound off"}</span>
        </button>
        <button type="button" className="arc-tool" onClick={props.onThemes}>
          <Icon name="themes" />
          Themes
        </button>
        {ASK_AI_ENABLED && (
          <button type="button" className="arc-tool" onClick={props.onAskAi}>
            <Icon name="chat" />
            Ask AI
          </button>
        )}
        <button type="button" className="arc-sq arc-more" onClick={props.onMore} aria-label={ASK_AI_ENABLED ? "More: sound, themes, ask AI" : "More: sound, themes"}>
          <Icon name="more" />
        </button>
      </div>
    </footer>
  )
}
