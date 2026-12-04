"use client"

import { useEffect, useMemo, useRef, useState } from "react"

export interface Command {
  id: string
  label: string
  /** Shown on the right, such as "Go to file" or "Theme". */
  group: string
  run: () => void
}

interface CommandPaletteProps {
  commands: readonly Command[]
  onClose: () => void
}

/**
 * The search box that drops from the title bar, like VS Code's Quick Open.
 * Type to filter, use the arrow keys to move, Enter to run, Escape to close.
 */
export default function CommandPalette({ commands, onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState("")
  const [selected, setSelected] = useState(0)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const listRef = useRef<HTMLUListElement>(null)

  const matches = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean)
    return commands.filter((command) => {
      const text = `${command.label} ${command.group}`.toLowerCase()
      return words.every((word) => text.includes(word))
    })
  }, [commands, query])

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  /* Keeps the highlighted row in view while moving with the arrow keys. */
  useEffect(() => {
    listRef.current?.children[selected]?.scrollIntoView({ block: "nearest" })
  }, [selected])

  const run = (command: Command | undefined) => {
    if (!command) return
    onClose()
    command.run()
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowDown") {
      event.preventDefault()
      setSelected((index) => (matches.length ? (index + 1) % matches.length : 0))
    } else if (event.key === "ArrowUp") {
      event.preventDefault()
      setSelected((index) => (matches.length ? (index - 1 + matches.length) % matches.length : 0))
    } else if (event.key === "Enter") {
      event.preventDefault()
      run(matches[selected])
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="vs-palette"
      aria-label="Go to a file or run a command"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="vs-palette-box" onKeyDown={onKeyDown}>
        <input
          type="text"
          value={query}
          placeholder="Search files, themes and actions"
          aria-label="Search files, themes and actions"
          aria-controls="vs-palette-list"
          autoComplete="off"
          spellCheck={false}
          onChange={(event) => {
            setQuery(event.target.value)
            setSelected(0)
          }}
        />
        <ul id="vs-palette-list" ref={listRef} role="listbox" aria-label="Results">
          {matches.map((command, index) => (
            <li
              key={command.id}
              role="option"
              aria-selected={index === selected}
              onPointerMove={() => setSelected(index)}
              onClick={() => run(command)}
            >
              <span>{command.label}</span>
              <small>{command.group}</small>
            </li>
          ))}
          {matches.length === 0 && <li className="vs-palette-empty">Nothing matches "{query}"</li>}
        </ul>
      </div>
    </dialog>
  )
}
