import { memo } from "react"
import { PROFILE } from "./data"
import { Mascot } from "./Mascot"

function AboutSection() {
  return (
    <>
      <div className="arc-grid arc-g2">
        <div className="arc-card">
          <div className="arc-who">
            <div className="arc-avatar" aria-hidden="true">
              <Mascot />
            </div>
            <div>
              <h3 className="arc-h3">{PROFILE.name}</h3>
              <p className="arc-meta">{PROFILE.headline}</p>
            </div>
          </div>
          <p className="arc-text">{PROFILE.bio}</p>
          {PROFILE.openToWork && (
            <p className="arc-badge-line">
              <span className="arc-badge arc-ok">{PROFILE.openLabel}</span>
            </p>
          )}
        </div>
        <div className="arc-card arc-rows">
          {PROFILE.aboutRows.map((row) => (
            <div key={row.label}>
              <small>{row.label}</small>
              <b>{row.value}</b>
            </div>
          ))}
        </div>
      </div>

      <div className="arc-grid arc-g4 arc-gap-top">
        {PROFILE.stats.map((stat) => (
          <div className="arc-card arc-stat" key={stat.label}>
            <b>{stat.value}</b>
            <span>{stat.label}</span>
          </div>
        ))}
      </div>
    </>
  )
}

export default memo(AboutSection)
