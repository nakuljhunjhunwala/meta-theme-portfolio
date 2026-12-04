"use client"

import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { useChatbot } from "@/hooks/useChatbot"
import "./arcade.css"
import AboutSection from "./AboutSection"
import BottomBar from "./BottomBar"
import ContactSection from "./ContactSection"
import { cartridgeById, DEFAULT_CARTRIDGE_ID } from "./data"
import ExperienceSection from "./ExperienceSection"
import FlyingCartridge, { type CartridgeFlight } from "./FlyingCartridge"
import GameDialog from "./GameDialog"
import type { DialogGameId, GameId } from "./games"
import GamesSection from "./GamesSection"
import Hero from "./Hero"
import { useArcadeSettings, usePrefersReducedMotion, useWindowKeydown, type ArcadeMode } from "./hooks"
import ProjectsSection from "./ProjectsSection"
import { Backdrop } from "./Scenery"
import { SectionHeader, type SectionVariant } from "./SectionHeader"
import { GAMES_SECTION_INDEX, SECTIONS, sectionIndexFromHash } from "./sections"
import SectionSheet, { type SheetPanel } from "./SectionSheet"
import SkillsSection from "./SkillsSection"
import SpeedRunView, { scrollSpeedRunTo } from "./SpeedRunView"
import TopBar from "./TopBar"
import TravelSection from "./TravelSection"
import { playSfx, useArcadeSound } from "./useArcadeSound"
import { useSectionHash } from "./useSectionHash"

/** The chat is shared with the other themes and only downloaded when it is opened. */
const ChatOverlay = lazy(() => import("../../ChatOverlay"))

/** The start screen, or one of the two ways to read the sections. */
type ArcadeView = "title" | ArcadeMode

const LAST_SECTION = SECTIONS.length - 1
const hashSection = (): number => sectionIndexFromHash(window.location.hash)

export default function ArcadePortfolio() {
  const [settings, updateSettings] = useArcadeSettings()
  const reducedMotion = usePrefersReducedMotion()
  /** The mode a section link opens in: the visitor's last choice, else Play (Speed run when motion is reduced). */
  const preferredMode: ArcadeMode = settings.mode ?? (reducedMotion ? "speedrun" : "play")

  /* A link such as /themes/arcade#skills opens straight on that section. */
  const [view, setView] = useState<ArcadeView>(() => (hashSection() < 0 ? "title" : preferredMode))
  const [section, setSection] = useState(() => Math.max(0, hashSection()))
  const [seen, setSeen] = useState<ReadonlySet<number>>(() => new Set())
  const [cartId, setCartId] = useState(DEFAULT_CARTRIDGE_ID)
  const [flight, setFlight] = useState<CartridgeFlight | null>(null)
  const [consoleId, setConsoleId] = useState<GameId | null>(null)
  const [openGame, setOpenGame] = useState<DialogGameId | null>(null)
  const [panel, setPanel] = useState<SheetPanel | null>(null)
  const chat = useChatbot()

  const playViewRef = useRef<HTMLElement>(null)
  const speedRunRef = useRef<HTMLElement>(null)
  const bayRef = useRef<HTMLDivElement>(null)

  useArcadeSound(settings.sound)

  const onStart = view === "title"
  const currentSection = onStart ? -1 : section
  const overlayOpen = panel !== null || openGame !== null || chat.isOpen
  const gaming = view === "play" && section === GAMES_SECTION_INDEX && consoleId !== null

  /* ---------- moving around ---------- */

  const showMode = (mode: ArcadeMode) => {
    updateSettings({ mode })
    if (view === mode) return
    if (onStart) setSection(0)
    setView(mode)
    playSfx("confirm")
  }

  const goSection = (index: number) => {
    if (index < 0 || index > LAST_SECTION) return
    if (onStart) {
      setSection(index)
      setView(preferredMode)
      playSfx("confirm")
    } else if (view === "speedrun") {
      setSection(index)
      scrollSpeedRunTo(speedRunRef.current, index, !reducedMotion)
      playSfx("move")
    } else if (index !== section) {
      setConsoleId(null)
      setSection(index)
      playSfx("stage")
    }
  }

  const goHome = () => {
    if (onStart) return
    setView("title")
    setConsoleId(null)
    playSfx("back")
  }

  const openPanel = (next: SheetPanel) => {
    setPanel(next)
    playSfx("move")
  }

  const closePanel = () => {
    setPanel(null)
    playSfx("back")
  }

  const openChat = () => {
    setPanel(null)
    chat.toggleOpen()
  }

  /* Remember which sections have been opened, for the progress pips in the bottom bar. */
  useEffect(() => {
    if (!onStart) setSeen((current) => (current.has(section) ? current : new Set(current).add(section)))
  }, [onStart, section])

  /* Play shows one section at a time: start each one, and each console, from the top. */
  useLayoutEffect(() => {
    playViewRef.current?.scrollTo(0, 0)
  }, [section, consoleId])

  useSectionHash(onStart ? null : SECTIONS[section].id, view === "speedrun", (index) => {
    if (index < 0) {
      setView("title")
      setConsoleId(null)
      return
    }
    setSection(index)
    if (onStart) setView(preferredMode)
    scrollSpeedRunTo(speedRunRef.current, index, false)
  })

  useWindowKeydown((event) => {
    if (overlayOpen) return
    if (event.key === "Escape") {
      if (consoleId) leaveConsole()
      return
    }
    const target = event.target instanceof Element ? event.target : null
    if (event.metaKey || event.ctrlKey || event.altKey || target?.closest("input, textarea")) return
    /* While Byte Trail is on screen the arrow keys belong to the game. */
    if (consoleId === "trail" && event.key.startsWith("Arrow")) return
    if (event.key === "Enter" && onStart && !target?.closest("button, a")) showMode("play")
    else if (event.key === "ArrowRight") goSection(onStart ? 0 : section + 1)
    else if (event.key === "ArrowLeft" && !onStart) goSection(section - 1)
    else if (event.key === "m" || event.key === "M") openPanel("sections")
    else if (/^[1-7]$/.test(event.key)) goSection(Number(event.key) - 1)
  })

  /* ---------- cartridges and consoles (stable callbacks: the sections are memoised) ---------- */

  const loadCartridge = useCallback(
    (id: string, artwork: Element | null) => {
      if (flight || id === cartId) return
      const bay = bayRef.current
      /* No flight when motion is reduced or the slot is hidden (phones): just load it. */
      if (reducedMotion || !artwork || !bay?.offsetParent) {
        setCartId(id)
        playSfx("seat")
        return
      }
      setFlight({ cart: cartridgeById(id), from: artwork.getBoundingClientRect(), to: bay.getBoundingClientRect() })
      playSfx("move")
    },
    [cartId, flight, reducedMotion],
  )

  const landCartridge = () => {
    if (flight) setCartId(flight.cart.id)
    setFlight(null)
    playSfx("seat")
  }

  const playGame = useCallback((id: DialogGameId) => {
    setOpenGame(id)
    playSfx("confirm")
  }, [])

  const pickConsole = useCallback((id: GameId) => {
    setConsoleId(id)
    playSfx("confirm")
    if (id !== "trail") setOpenGame(id)
  }, [])

  const leaveConsole = useCallback(() => {
    setConsoleId(null)
    playSfx("back")
  }, [])

  /* ---------- sections ---------- */

  const sectionBody = (index: number, variant: SectionVariant): ReactNode => {
    switch (SECTIONS[index].id) {
      case "about":
        return <AboutSection />
      case "experience":
        return <ExperienceSection variant={variant} />
      case "skills":
        return <SkillsSection />
      case "projects":
        return <ProjectsSection cartId={cartId} flyingId={flight?.cart.id ?? null} onLoad={loadCartridge} />
      case "travel":
        return <TravelSection />
      case "games":
        return (
          <GamesSection
            variant={variant}
            consoleId={consoleId}
            suspended={overlayOpen}
            onPick={pickConsole}
            onBack={leaveConsole}
            onPlay={playGame}
          />
        )
      case "contact":
        return <ContactSection />
    }
  }

  const renderSection = (index: number, variant: SectionVariant): ReactNode => (
    <>
      <SectionHeader index={index} variant={variant} />
      {sectionBody(index, variant)}
    </>
  )

  return (
    <div className="arcade-root">
      <TopBar
        mode={onStart ? null : view}
        currentSection={currentSection}
        onHome={goHome}
        onSection={goSection}
        onMenu={() => openPanel("sections")}
        onMode={showMode}
      />

      <main className="arc-main">
        {!onStart && <Backdrop />}
        {onStart && <Hero onPlay={() => showMode("play")} onSpeedRun={() => showMode("speedrun")} />}
        {view === "play" && (
          <section className="arc-view" ref={playViewRef} aria-label={SECTIONS[section].title}>
            {/* Keyed so each section steps in when it replaces the last one. */}
            <div className={`arc-wrap arc-stage${gaming ? " arc-gaming" : ""}`} key={section}>
              {renderSection(section, "screen")}
            </div>
          </section>
        )}
        {view === "speedrun" && (
          <SpeedRunView
            viewRef={speedRunRef}
            startAt={section}
            onSectionVisible={setSection}
            renderSection={(index) => renderSection(index, "scroll")}
          />
        )}
      </main>

      <BottomBar
        currentSection={currentSection}
        seen={seen}
        cart={cartridgeById(cartId)}
        bayRef={bayRef}
        soundOn={settings.sound}
        onPrev={() => goSection(section - 1)}
        onNext={() => goSection(onStart ? 0 : section + 1)}
        onMenu={() => openPanel("sections")}
        onMore={() => openPanel("more")}
        onSound={() => updateSettings({ sound: !settings.sound })}
        onThemes={() => openPanel("themes")}
        onAskAi={openChat}
      />

      {panel && (
        <SectionSheet
          key={panel}
          panel={panel}
          mode={onStart ? null : view}
          currentSection={currentSection}
          soundOn={settings.sound}
          onClose={closePanel}
          onSection={(index) => {
            setPanel(null)
            goSection(index)
          }}
          onMode={(mode) => {
            setPanel(null)
            showMode(mode)
          }}
          onSound={() => updateSettings({ sound: !settings.sound })}
          onThemes={() => setPanel("themes")}
          onAskAi={openChat}
        />
      )}
      {flight && <FlyingCartridge flight={flight} onLand={landCartridge} />}
      {openGame && <GameDialog gameId={openGame} onClose={() => setOpenGame(null)} />}
      {chat.isOpen && (
        <Suspense fallback={null}>
          <ChatOverlay
            messages={chat.messages}
            isLoading={chat.isLoading}
            onSend={chat.sendMessage}
            onClear={chat.clearChat}
            onClose={chat.toggleOpen}
          />
        </Suspense>
      )}
    </div>
  )
}
