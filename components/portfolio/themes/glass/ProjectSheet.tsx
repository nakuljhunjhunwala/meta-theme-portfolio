"use client"

import { useEffect, useRef } from "react"
import { ExternalLink, X } from "lucide-react"
import type { ProjectView } from "../shared/content"

interface ProjectSheetProps {
  project: ProjectView
  onClose: () => void
}

/**
 * One project's details in a frosted sheet over the page.
 * It is a native dialog, so the browser handles Escape, focus trapping and returning focus.
 */
export default function ProjectSheet({ project, onClose }: ProjectSheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  return (
    <dialog
      ref={dialogRef}
      className="gl-dialog"
      aria-labelledby="gl-sheet-title"
      onClose={onClose}
      /* A press on the dimmed area around the sheet lands on the dialog itself. */
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="gl-sheet gl-glass">
        <button type="button" className="gl-x" aria-label="Close" onClick={onClose}>
          <X className="gl-ico" aria-hidden="true" />
        </button>
        <h3 id="gl-sheet-title">{project.title}</h3>
        <p className="gl-sub">{project.subtitle}</p>

        <ul className="gl-metrics">
          {project.metrics.map((metric) => (
            <li key={metric.label}>
              <b>{metric.value}</b>
              <span>{metric.label}</span>
            </li>
          ))}
        </ul>
        <p>{project.summary}</p>

        <h4>Main features</h4>
        <ul className="gl-chips">
          {project.features.map((feature) => (
            <li key={feature} className="gl-chip">
              {feature}
            </li>
          ))}
        </ul>
        <h4>Built with</h4>
        <ul className="gl-chips">
          {project.tech.map((tech) => (
            <li key={tech} className="gl-chip">
              {tech}
            </li>
          ))}
        </ul>

        {project.links.length > 0 && (
          <div className="gl-links">
            {project.links.map((link) => (
              <a
                key={link.url}
                className={`gl-pill ${link.primary ? "gl-pill-solid" : "gl-glass"}`}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {link.label}
                <ExternalLink className="gl-ico" aria-hidden="true" />
              </a>
            ))}
          </div>
        )}
      </div>
    </dialog>
  )
}
