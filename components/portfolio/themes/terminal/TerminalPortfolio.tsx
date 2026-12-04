"use client"

import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { useChatbot } from "@/hooks/useChatbot"
import { ASK_AI_ENABLED } from "@/lib/features"
import { usePortfolioStore } from "@/stores/portfolioStore"
import {
  BOOT_LINES,
  COMMAND_NAMES,
  QUICK_COMMANDS,
  RunCommandContext,
  USER,
  UnknownCommand,
  findCommand,
  type Session,
} from "./commands"
import "./terminal.css"

const ChatOverlay = lazy(() => import("../../ChatOverlay"))

/** One command that was run, and what it printed. */
interface Entry {
  id: number
  input: string
  output: ReactNode
}

const FIRST_COMMAND = "welcome"
/** How fast a pressed command is typed into the prompt before it runs. */
const TYPING_MS_PER_LETTER = 22
/** How long the start-up lines get before the first command is typed. */
const BOOT_MS = 900

/** The clock at the right of the status line, such as "18:20 04-Dec". */
function clockText(): string {
  const now = new Date()
  const time = now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
  const day = now.toLocaleDateString("en-GB", { day: "2-digit", month: "short" }).replace(" ", "-")
  return `${time} ${day}`
}

function Prompt() {
  return (
    <span className="tm-prompt">
      <span className="tm-ok">{USER}@portfolio</span> <span className="tm-path">~</span> <span className="tm-dim">%</span>
    </span>
  )
}

/**
 * The Terminal theme: a shell you can type in, with a tmux-style status line at the bottom.
 *
 * Typing is optional. Pressing a window in the status line, or a command name in the output,
 * types that command into the prompt and runs it, which is what makes it usable on a phone.
 */
export default function TerminalPortfolio() {
  const router = useRouter()
  const chat = useChatbot()
  const unlockAchievement = usePortfolioStore((state) => state.unlockAchievement)
  const [entries, setEntries] = useState<Entry[]>([])
  const [value, setValue] = useState("")
  /** Where the up and down arrows are in the list of past commands; null means a fresh line. */
  const [recallIndex, setRecallIndex] = useState<number | null>(null)
  /** The last command run, marked with a star in the status line. */
  const [lastCommand, setLastCommand] = useState("")
  const [clock, setClock] = useState(clockText)
  /** The start-up lines stay at the top of the scrollback until the screen is cleared. */
  const [bootShown, setBootShown] = useState(true)
  const typingTimer = useRef(0)
  const nextId = useRef(0)
  const pastInputs = useRef<string[]>([])
  const inputRef = useRef<HTMLInputElement>(null)
  const screenRef = useRef<HTMLDivElement>(null)

  const session = useMemo<Session>(
    () => ({
      clear: () => {
        setEntries([])
        setBootShown(false)
      },
      goTo: (path) => router.push(path),
      askAi: ASK_AI_ENABLED ? chat.toggleOpen : undefined,
    }),
    [router, chat.toggleOpen],
  )

  const run = useCallback(
    (rawInput: string) => {
      const input = rawInput.trim()
      if (!input) return
      const [name, ...args] = input.split(/\s+/)
      const command = findCommand(name.toLowerCase())
      const output = command ? command.run(args, session) : <UnknownCommand name={name} />
      if (input !== FIRST_COMMAND) pastInputs.current.push(input)
      setLastCommand(command?.name ?? "")
      setClock(clockText())
      if (command?.name === "clear") return
      setEntries((current) => [...current, { id: nextId.current++, input, output }])
    },
    [session],
  )

  /** Types a pressed command into the prompt letter by letter, then runs it, as if it were typed. */
  const typeAndRun = useCallback(
    (command: string) => {
      window.clearInterval(typingTimer.current)
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        run(command)
        return
      }
      let letters = 0
      typingTimer.current = window.setInterval(() => {
        letters += 1
        setValue(command.slice(0, letters))
        if (letters < command.length) return
        window.clearInterval(typingTimer.current)
        run(command)
        setValue("")
      }, TYPING_MS_PER_LETTER)
    },
    [run],
  )
  useEffect(() => () => window.clearInterval(typingTimer.current), [])

  /* Start-up: the boot lines print, then the first command types itself. */
  useEffect(() => {
    unlockAchievement("terminal-master")
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const timer = window.setTimeout(() => typeAndRun(FIRST_COMMAND), calm ? 0 : BOOT_MS)
    return () => window.clearTimeout(timer)
  }, [typeAndRun, unlockAchievement])

  /* After a command: short output keeps the prompt in view, long output is shown from its first line. */
  useEffect(() => {
    const screen = screenRef.current
    const newest = screen?.querySelector<HTMLElement>(".tm-entry:last-of-type")
    if (!screen || !newest) return
    if (newest.offsetHeight > screen.clientHeight - 80) newest.scrollIntoView({ block: "start" })
    else screen.scrollTop = screen.scrollHeight
  }, [entries])

  /* Typing always happens with the prompt in view. */
  useEffect(() => {
    const screen = screenRef.current
    if (screen && value) screen.scrollTop = screen.scrollHeight
  }, [value])

  /** The command the typed letters are the start of, if there is exactly one way to finish them. */
  const completion = useMemo(() => {
    const typed = value.toLowerCase()
    if (!typed || typed.includes(" ")) return ""
    const matches = COMMAND_NAMES.filter((name) => name.startsWith(typed))
    return matches.length > 0 && matches[0] !== typed ? matches[0] : ""
  }, [value])

  const recall = (step: number) => {
    const past = pastInputs.current
    if (past.length === 0) return
    const from = recallIndex ?? past.length
    const index = Math.min(Math.max(from + step, 0), past.length)
    setRecallIndex(index === past.length ? null : index)
    setValue(past[index] ?? "")
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Tab" && completion) {
      event.preventDefault()
      setValue(completion)
    } else if (event.key === "ArrowRight" && completion && event.currentTarget.selectionStart === value.length) {
      event.preventDefault()
      setValue(completion)
    } else if (event.key === "ArrowUp") {
      event.preventDefault()
      recall(-1)
    } else if (event.key === "ArrowDown") {
      event.preventDefault()
      recall(1)
    } else if (event.key.toLowerCase() === "l" && event.ctrlKey) {
      event.preventDefault()
      session.clear()
    }
  }

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    run(value)
    setValue("")
    setRecallIndex(null)
  }

  /** A press on empty terminal space puts the cursor in the prompt, unless text is being selected. */
  const focusPrompt = (event: React.MouseEvent) => {
    if ((event.target as HTMLElement).closest("a, button, input, iframe")) return
    if (window.getSelection()?.toString()) return
    inputRef.current?.focus()
  }

  return (
    <div className="terminal-root">
      <div className="tm-window" onClick={focusPrompt}>
        <header className="tm-bar">
          <span className="tm-lights" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className="tm-bar-title">{USER}@portfolio: ~</span>
        </header>

        <RunCommandContext.Provider value={typeAndRun}>
          <div ref={screenRef} className="tm-screen" role="log" aria-live="polite" aria-label="Terminal output">
            {bootShown && (
              <p className="tm-boot" aria-hidden="true">
                {BOOT_LINES.map((line) => (
                  <span key={line}>
                    [<span className="tm-ok">  OK  </span>] {line}
                  </span>
                ))}
              </p>
            )}
            {entries.map((entry) => (
              <section key={entry.id} className="tm-entry">
                <p className="tm-line">
                  <Prompt /> {entry.input}
                </p>
                <div className="tm-output">{entry.output}</div>
              </section>
            ))}
            <form className="tm-form" onSubmit={submit}>
              <label htmlFor="tm-input">
                <Prompt />
              </label>
              <span className="tm-field">
                {/* Drawn behind the input: the block cursor, holding the next suggested letter, then the rest of the suggestion. */}
                <span className="tm-ghost" aria-hidden="true">
                  <span>{value}</span>
                  <i className="tm-cursor">{completion.charAt(value.length)}</i>
                  {completion.slice(value.length + 1)}
                </span>
                <input
                  id="tm-input"
                  ref={inputRef}
                  type="text"
                  value={value}
                  aria-label="Command"
                  autoComplete="off"
                  autoCapitalize="off"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="go"
                  onChange={(event) => {
                    setValue(event.target.value)
                    setRecallIndex(null)
                  }}
                  onKeyDown={onKeyDown}
                />
              </span>
            </form>
          </div>
        </RunCommandContext.Provider>


        {/* A tmux-style status line: each window runs its command. */}
        <nav className="tm-status" aria-label="Commands">
          <span className="tm-status-name">[portfolio]</span>
          {QUICK_COMMANDS.map((command, index) => (
            <button
              key={command}
              type="button"
              aria-current={command === lastCommand ? "true" : undefined}
              onClick={() => typeAndRun(command)}
            >
              {index}:{command}
              {command === lastCommand ? "*" : ""}
            </button>
          ))}
          <span className="tm-status-clock">
            "{USER}" {clock}
          </span>
        </nav>
      </div>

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
