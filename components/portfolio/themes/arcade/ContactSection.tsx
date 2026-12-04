import { memo, useState } from "react"
import { contactLinks, PROFILE } from "./data"
import { Mascot } from "./Mascot"

const MAX_INITIALS = 3

function ContactSection() {
  const [initials, setInitials] = useState("")
  const links = contactLinks(initials)

  return (
    <div className="arc-grid arc-g2">
      <div className="arc-card">
        <span className="arc-label">Leave your initials</span>
        <p className="arc-text arc-flush">Like signing a high-score table. Type up to three letters and the message is written for you.</p>
        <div className="arc-initials">
          <input
            value={initials}
            onChange={(event) => setInitials(event.target.value.replace(/[^a-z]/gi, "").toUpperCase().slice(0, MAX_INITIALS))}
            maxLength={MAX_INITIALS}
            aria-label="Your initials, up to three letters"
            placeholder="AAA"
            autoComplete="off"
          />
        </div>
        <p className="arc-preview">
          Hi {PROFILE.firstName}, this is <b>{initials || "___"}</b>. I saw your portfolio and would like to talk.
        </p>
        <div className="arc-row arc-spaced">
          <a className="arc-btn arc-pri" href={links.email}>
            Send by email
          </a>
          <a className="arc-btn" href={links.whatsapp} target="_blank" rel="noopener noreferrer">
            Send on WhatsApp
          </a>
        </div>
      </div>

      <div className="arc-card">
        <div className="arc-who">
          <div className="arc-avatar" aria-hidden="true">
            <Mascot />
          </div>
          <div>
            <h3 className="arc-h3">Find me here</h3>
            <p className="arc-meta">Public profiles and the resume</p>
          </div>
        </div>
        <div className="arc-row arc-spaced">
          <a className="arc-btn arc-pri" href={links.linkedin} target="_blank" rel="noopener noreferrer">
            LinkedIn
          </a>
          <a className="arc-btn" href={links.github} target="_blank" rel="noopener noreferrer">
            GitHub
          </a>
          <a className="arc-btn" href={PROFILE.resumeUrl} download={PROFILE.resumeFileName}>
            Resume (PDF)
          </a>
        </div>
        {PROFILE.openToWork && (
          <p className="arc-badge-line arc-spaced">
            <span className="arc-badge arc-ok">{PROFILE.openLabel}</span>
          </p>
        )}
      </div>
    </div>
  )
}

export default memo(ContactSection)
