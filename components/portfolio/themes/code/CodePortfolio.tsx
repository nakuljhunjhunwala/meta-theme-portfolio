"use client"

import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  ArrowRight,
  Bell,
  ChevronDown,
  ChevronRight,
  ChevronsLeftRight,
  CircleX,
  Files,
  GitBranch,
  Info,
  PanelLeft,
  Palette,
  Search,
  Sparkles,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react"
import { useChatbot } from "@/hooks/useChatbot"
import { ASK_AI_ENABLED } from "@/lib/features"
import { themes } from "../../ThemeSwitcher"
import { CONTACT, PROFILE } from "../shared/content"
import CommandPalette, { type Command } from "./CommandPalette"
import PageView from "./Pages"
import { DEFAULT_FILE, FILES, OUTLINES, anchor, isFileId, type FileId, type PortfolioFile } from "./files"
import "./code.css"

const ChatOverlay = lazy(() => import("../../ChatOverlay"))

const CURRENT_THEME = "code"
const WORKSPACE = "nakul-portfolio"
/** Below this width the side bar opens over the page instead of beside it. */
const NARROW_SCREEN = 760

type SideView = "explorer" | "themes"

const SIDE_VIEWS: ReadonlyArray<{ id: SideView; label: string; icon: LucideIcon }> = [
  { id: "explorer", label: "Explorer", icon: Files },
  { id: "themes", label: "Themes", icon: Palette },
]

const isNarrow = (): boolean => window.innerWidth < NARROW_SCREEN

/* ---------- small pieces ---------- */

/** The Markdown mark VS Code shows next to .md files; README gets the info mark, as in VS Code. */
function FileIcon({ file }: { file: PortfolioFile }) {
  if (file.id === DEFAULT_FILE) return <Info className="vs-file-icon" aria-hidden="true" />
  return (
    <svg className="vs-file-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M22.27 19.385H1.73A1.73 1.73 0 010 17.655V6.345a1.73 1.73 0 011.73-1.73h20.54A1.73 1.73 0 0124 6.345v11.308a1.73 1.73 0 01-1.73 1.731zM5.769 15.923v-4.5l2.308 2.885 2.307-2.885v4.5h2.308V8.078h-2.308l-2.307 2.885-2.308-2.885H3.46v7.847zM21.232 12h-2.309V8.077h-2.307V12h-2.308l3.461 4.039z" />
    </svg>
  )
}

/**
 * The open file, kept in the address bar as "#experience" so links and the back button work.
 */
function useOpenFile(): [FileId, (file: FileId) => void] {
  const read = (): FileId => {
    const hash = window.location.hash.slice(1)
    return isFileId(hash) ? hash : DEFAULT_FILE
  }
  const [file, setFile] = useState<FileId>(read)

  useEffect(() => {
    const onHashChange = () => setFile(read())
    window.addEventListener("hashchange", onHashChange)
    return () => window.removeEventListener("hashchange", onHashChange)
  }, [])

  const open = useCallback((next: FileId) => {
    window.location.hash = next
  }, [])
  return [file, open]
}

/* ---------- the window ---------- */

/**
 * The VS Code theme: the editor's window, with the portfolio shown as Markdown previews.
 *
 * It looks like VS Code but reads like a normal site. Every section is one click away in the
 * side bar and the tabs, and the search box in the title bar finds files, themes and actions.
 */
export default function CodePortfolio() {
  const router = useRouter()
  const chat = useChatbot()
  const [file, openFile] = useOpenFile()
  const [sideView, setSideView] = useState<SideView | null>(() => (isNarrow() ? null : "explorer"))
  const [outlineOpen, setOutlineOpen] = useState(true)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const editorRef = useRef<HTMLDivElement>(null)

  const fileIndex = FILES.findIndex((entry) => entry.id === file)
  const current = FILES[fileIndex]
  const next = FILES[fileIndex + 1]

  /* A newly opened file starts at its top. */
  useEffect(() => {
    editorRef.current?.scrollTo({ top: 0 })
  }, [file])

  /** Opens a file. On a phone the side bar is covering the page, so it is put away. */
  const goToFile = useCallback(
    (target: FileId) => {
      openFile(target)
      if (isNarrow()) setSideView(null)
    },
    [openFile],
  )

  const goToHeading = (heading: string) => {
    document.getElementById(anchor(file, heading))?.scrollIntoView({ behavior: "smooth", block: "start" })
    if (isNarrow()) setSideView(null)
  }

  /** Pressing the open view's icon closes the side bar, as in VS Code. */
  const toggleSideView = (view: SideView) => setSideView((open) => (open === view ? null : view))

  /* Ctrl or Cmd with K or P opens the search box; with B it shows or hides the side bar. */
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey)) return
      const key = event.key.toLowerCase()
      if (key === "k" || key === "p") {
        event.preventDefault()
        setPaletteOpen(true)
      } else if (key === "b") {
        event.preventDefault()
        setSideView((open) => (open ? null : "explorer"))
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  const commands = useMemo<Command[]>(() => {
    const openLink = (url: string) => () => window.open(url, "_blank", "noopener,noreferrer")
    return [
      ...FILES.map((entry) => ({
        id: `file-${entry.id}`,
        label: `${entry.label}  (${entry.name})`,
        group: "Go to file",
        run: () => goToFile(entry.id),
      })),
      { id: "resume", label: "Download resume", group: "Action", run: openLink(PROFILE.resumeUrl) },
      { id: "email", label: "Send an email", group: "Action", run: () => window.location.assign(CONTACT.email) },
      { id: "linkedin", label: "Open LinkedIn", group: "Action", run: openLink(CONTACT.linkedin) },
      { id: "github", label: "Open GitHub", group: "Action", run: openLink(CONTACT.github) },
      ...themes
        .filter((theme) => theme.id !== CURRENT_THEME)
        .map((theme) => ({
          id: `theme-${theme.id}`,
          label: `${theme.name} theme`,
          group: "Switch theme",
          run: () => router.push(`/themes/${theme.id}`),
        })),
      { id: "home", label: "Back to the start page", group: "Action", run: () => router.push("/") },
    ]
  }, [goToFile, router])

  return (
    <div className="code-root">
      {/* ----- title bar ----- */}
      <header className="vs-title">
        <span className="vs-lights" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <button type="button" className="vs-search" onClick={() => setPaletteOpen(true)}>
          <Search aria-hidden="true" />
          <span>{WORKSPACE}</span>
          <kbd>Ctrl K</kbd>
        </button>
        <button
          type="button"
          className="vs-icon-button"
          aria-label={sideView ? "Hide the side bar" : "Show the side bar"}
          aria-pressed={sideView !== null}
          onClick={() => setSideView((open) => (open ? null : "explorer"))}
        >
          <PanelLeft aria-hidden="true" />
        </button>
      </header>

      <div className="vs-body">
        {/* ----- activity bar ----- */}
        <nav className="vs-activity" aria-label="Views">
          {SIDE_VIEWS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              title={label}
              aria-label={label}
              aria-pressed={sideView === id}
              onClick={() => toggleSideView(id)}
            >
              <Icon aria-hidden="true" />
            </button>
          ))}
          <button type="button" title="Search" aria-label="Search" onClick={() => setPaletteOpen(true)}>
            <Search aria-hidden="true" />
          </button>
        </nav>

        {/* ----- side bar ----- */}
        {sideView && (
          <aside className="vs-side" aria-label={sideView === "explorer" ? "Explorer" : "Themes"}>
            {sideView === "explorer" ? (
              <>
                <h2 className="vs-side-title">Explorer</h2>
                <h3 className="vs-side-head">
                  <ChevronDown aria-hidden="true" />
                  {WORKSPACE}
                </h3>
                <ul className="vs-list">
                  {FILES.map((entry) => (
                    <li key={entry.id}>
                      <a
                        href={`#${entry.id}`}
                        aria-current={entry.id === file ? "page" : undefined}
                        onClick={(event) => {
                          event.preventDefault()
                          goToFile(entry.id)
                        }}
                      >
                        <FileIcon file={entry} />
                        {entry.name}
                        <small>{entry.label}</small>
                      </a>
                    </li>
                  ))}
                </ul>

                <h3 className="vs-side-head">
                  <button type="button" aria-expanded={outlineOpen} onClick={() => setOutlineOpen((open) => !open)}>
                    {outlineOpen ? <ChevronDown aria-hidden="true" /> : <ChevronRight aria-hidden="true" />}
                    Outline
                  </button>
                </h3>
                {outlineOpen && (
                  <ul className="vs-list vs-outline">
                    {OUTLINES[file].map((heading) => (
                      <li key={heading}>
                        <button type="button" onClick={() => goToHeading(heading)}>
                          <span aria-hidden="true">#</span>
                          {heading}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            ) : (
              <>
                <h2 className="vs-side-title">Themes</h2>
                <h3 className="vs-side-head">
                  <ChevronDown aria-hidden="true" />
                  Installed
                </h3>
                <ul className="vs-list vs-themes">
                  {themes.map((theme) => (
                    <li key={theme.id}>
                      <Link href={`/themes/${theme.id}`} aria-current={theme.id === CURRENT_THEME ? "true" : undefined}>
                        <span className="vs-theme-icon" aria-hidden="true">
                          {theme.icon}
                        </span>
                        {theme.name}
                        {theme.id === CURRENT_THEME && <small>Active</small>}
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link href="/" className="vs-side-link">
                  Back to the start page
                </Link>
              </>
            )}
          </aside>
        )}

        {/* ----- editor ----- */}
        <main className="vs-editor">
          <div className="vs-tabs" role="tablist" aria-label="Open files">
            {FILES.map((entry) => (
              <button
                key={entry.id}
                type="button"
                role="tab"
                aria-selected={entry.id === file}
                className="vs-tab"
                onClick={() => goToFile(entry.id)}
              >
                <FileIcon file={entry} />
                {entry.name}
              </button>
            ))}
          </div>
          <p className="vs-crumbs" aria-hidden="true">
            {WORKSPACE}
            <ChevronRight />
            {current.name}
            <ChevronRight />
            Preview
          </p>
          <div ref={editorRef} className="vs-scroll" role="tabpanel" aria-label={current.label} tabIndex={0}>
            <PageView
              file={file}
              onOpenFile={goToFile}
              footer={
                next && (
                  <p className="vs-next">
                    <button type="button" onClick={() => goToFile(next.id)}>
                      Next: {next.label}
                      <ArrowRight aria-hidden="true" />
                    </button>
                  </p>
                )
              }
            />
          </div>
        </main>
      </div>

      {/* ----- status bar ----- */}
      <footer className="vs-status">
        <Link href="/" className="vs-status-remote" title="Back to the start page">
          <ChevronsLeftRight aria-hidden="true" />
          <span>Start page</span>
        </Link>
        <a href={CONTACT.github} target="_blank" rel="noopener noreferrer" title="Open GitHub">
          <GitBranch aria-hidden="true" />
          main
        </a>
        <span className="vs-wide" aria-hidden="true">
          <CircleX />0
          <TriangleAlert />0
        </span>
        <span className="vs-status-gap" />
        {ASK_AI_ENABLED && (
          <button type="button" onClick={chat.toggleOpen}>
            <Sparkles aria-hidden="true" />
            Ask AI
          </button>
        )}
        {PROFILE.isAvailable && (
          <button type="button" onClick={() => goToFile("contact")}>
            <i className="vs-dot" aria-hidden="true" />
            Available for work
          </button>
        )}
        <span className="vs-wide" aria-hidden="true">
          UTF-8
        </span>
        <span className="vs-wide" aria-hidden="true">
          Markdown
        </span>
        <span className="vs-wide" aria-hidden="true">
          <Bell />
        </span>
      </footer>

      {paletteOpen && <CommandPalette commands={commands} onClose={() => setPaletteOpen(false)} />}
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
