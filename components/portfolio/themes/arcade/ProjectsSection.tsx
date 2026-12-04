import { memo } from "react"
import { Cartridge } from "./Cartridge"
import { cartridgeById, CARTRIDGES, formatMonth, type ArcadeCartridge } from "./data"
import { Chips } from "./SectionHeader"

interface ProjectDetailProps {
  cart: ArcadeCartridge
}

function ProjectDetail({ cart }: ProjectDetailProps) {
  return (
    <>
      <div className="arc-job-h">
        <h3 className="arc-h3">{cart.title}</h3>
        <span className="arc-badge">
          {cart.category} &middot; {formatMonth(cart.start)}
          {cart.solo ? " · solo build" : ""}
        </span>
      </div>
      <p className="arc-meta">{cart.subtitle}</p>
      <p className="arc-text">{cart.pitch}</p>

      <div className="arc-blk arc-spaced">
        <span className="arc-label">Numbers</span>
        <div className="arc-scores">
          {cart.metrics.map((metric) => (
            <div key={metric.label}>
              <b>{metric.value}</b>
              <span>{metric.label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="arc-cols">
        <div>
          <span className="arc-label">What it does</span>
          <ul className="arc-ticks">
            {cart.features.map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>
        </div>
        <div>
          <div className="arc-blk">
            <span className="arc-label">Built with</span>
            <Chips items={cart.tools} />
          </div>
          <div className="arc-blk">
            <span className="arc-label">Links</span>
            <div className="arc-row">
              {cart.links.map((link, index) => (
                <a
                  key={link.url}
                  className={index === 0 ? "arc-btn arc-pri" : "arc-btn"}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {link.label}
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>

      {cart.quote && (
        <blockquote className="arc-quote">
          {cart.quote.text}
          <cite>{cart.quote.source}</cite>
        </blockquote>
      )}
    </>
  )
}

interface ProjectsSectionProps {
  /** The cartridge whose details are shown. */
  cartId: string
  /** A cartridge that is in the air on its way to the slot, if any. */
  flyingId: string | null
  /** Called with the shelf artwork so the flight can start from where it sits. */
  onLoad: (id: string, artwork: Element | null) => void
}

function ProjectsSection({ cartId, flyingId, onLoad }: ProjectsSectionProps) {
  return (
    <>
      <div className="arc-shelf" role="group" aria-label="Projects">
        {CARTRIDGES.map((cart) => {
          const loaded = cart.id === cartId
          return (
            <button
              type="button"
              className="arc-cartbtn"
              key={cart.id}
              aria-pressed={loaded}
              onClick={(event) => onLoad(cart.id, event.currentTarget.querySelector("svg"))}
            >
              <Cartridge cart={cart} flying={cart.id === flyingId} />
              <b>{cart.shortTitle}</b>
              <small>{loaded ? "LOADED" : `${cart.category} · ${cart.year}`}</small>
            </button>
          )
        })}
      </div>
      <div className="arc-card" aria-live="polite">
        {/* Keyed so each newly loaded cartridge fades its details in. */}
        <div className="arc-detail-in" key={cartId}>
          <ProjectDetail cart={cartridgeById(cartId)} />
        </div>
      </div>
    </>
  )
}

export default memo(ProjectsSection)
