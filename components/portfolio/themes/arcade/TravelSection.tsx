import { memo } from "react"
import { TRAVEL } from "./data"
import { Chips } from "./SectionHeader"

function TravelSection() {
  return (
    <div className="arc-grid arc-g2">
      <div className="arc-stack">
        <div className="arc-card">
          <span className="arc-label">Visited &middot; {TRAVEL.visited.length}</span>
          <Chips items={TRAVEL.visited} solid />
        </div>
        <div className="arc-card">
          <span className="arc-label">Still to visit &middot; {TRAVEL.wishlist.length}</span>
          <Chips items={TRAVEL.wishlist} />
          <p className="arc-row arc-spaced">
            <a className="arc-btn arc-sm" href={TRAVEL.mapUrl} target="_blank" rel="noopener noreferrer">
              Open the travel map
            </a>
          </p>
        </div>
      </div>

      <div className="arc-card">
        <span className="arc-label">{TRAVEL.goalsLabel}</span>
        <ul className="arc-todo">
          {TRAVEL.goals.map((goal) => (
            <li key={goal.id} data-done={goal.done}>
              <span>{goal.title}</span>
              {goal.done && <span className="arc-badge arc-ok">Done</span>}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

export default memo(TravelSection)
