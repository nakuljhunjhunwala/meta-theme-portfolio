"use client"

import { Suspense, lazy, useCallback, useRef, useState } from "react"
import { useChatbot } from "@/hooks/useChatbot"
import { ASK_AI_ENABLED } from "@/lib/features"
import Dock from "./Dock"
import ProjectSheet from "./ProjectSheet"
import WaterDroplet from "./WaterDroplet"
import { About, Contact, Experience, Hero, Projects, Skills, Travel } from "./Sections"
import { PROFILE, type ProjectView } from "../shared/content"
import { SECTIONS } from "./nav"
import { useActiveSection, useEdgeRefraction, usePointerGlow } from "./hooks"
import "./glass.css"

const ChatOverlay = lazy(() => import("../../ChatOverlay"))

const SECTION_IDS = SECTIONS.map((section) => section.id)

/**
 * The Glass theme: one scrolling page of clear glass cards over a still, dark wallpaper.
 *
 * Only the name pill, the dock, the theme list and an open project sheet blur the page behind
 * them. The cards are drawn without live blur, which is what keeps scrolling smooth on phones.
 */
export default function GlassPortfolio() {
  const rootRef = useRef<HTMLDivElement>(null)
  const filterDefsRef = useRef<SVGDefsElement>(null)
  const [openProject, setOpenProject] = useState<ProjectView | null>(null)
  const closeProject = useCallback(() => setOpenProject(null), [])
  const activeIndex = useActiveSection(SECTION_IDS)
  const chat = useChatbot()

  usePointerGlow(rootRef)
  useEdgeRefraction(rootRef, filterDefsRef)

  return (
    <div ref={rootRef} className="glass-root">
      {/* Filters for the refracting edges are written here by useEdgeRefraction. */}
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
        <defs ref={filterDefsRef} />
      </svg>

      <div className="gl-wall" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
        <i />
      </div>

      <header className="gl-top">
        <a className="gl-me gl-glass gl-glass-live" href="#about" data-lens>
          <img src={PROFILE.avatar} alt="" width={34} height={34} />
          <span>{PROFILE.firstName}</span>
          {PROFILE.isAvailable && (
            <>
              <span className="gl-dot" aria-hidden="true" />
              <span className="gl-av">Available</span>
            </>
          )}
        </a>
      </header>

      <main className="gl-page">
        <Hero />
        <About />
        <Experience />
        <Skills />
        <Projects onOpen={setOpenProject} />
        <Travel />
        <Contact />
      </main>

      <WaterDroplet wallSelector=".glass-root > .gl-wall" pageSelector=".glass-root > .gl-page" />
      <Dock activeIndex={activeIndex} onAskAi={ASK_AI_ENABLED ? chat.toggleOpen : undefined} />

      {openProject && <ProjectSheet project={openProject} onClose={closeProject} />}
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
