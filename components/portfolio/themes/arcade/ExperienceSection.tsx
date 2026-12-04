import { memo, useState } from "react"
import { CURRENT_JOB_INDEX, EDUCATION, formatMonth, JOBS, type ArcadeJob } from "./data"
import { Chips, type SectionVariant } from "./SectionHeader"
import { playSfx } from "./useArcadeSound"

interface JobCardProps {
  job: ArcadeJob
}

function JobCard({ job }: JobCardProps) {
  const dates = `${formatMonth(job.start)} to ${job.end ? formatMonth(job.end) : "now"}`
  return (
    <article className="arc-card arc-job">
      <div className="arc-job-h">
        <h3 className="arc-h3">{job.company}</h3>
        {job.end ? (
          <span className="arc-badge">{job.months} months</span>
        ) : (
          <span className="arc-badge arc-ok">Current &middot; {job.months} months</span>
        )}
      </div>
      <p className="arc-meta">
        {job.role} &middot; {dates} &middot; {job.location}
      </p>
      <p className="arc-text">{job.description}</p>

      <div className="arc-cols">
        <div>
          <span className="arc-label">What I achieved</span>
          <ul className="arc-ticks">
            {job.achievements.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
        <div>
          {job.products.length > 0 && (
            <div className="arc-blk">
              <span className="arc-label">Products worked on</span>
              <Chips items={job.products} solid />
            </div>
          )}
          <div className="arc-blk">
            <span className="arc-label">Tools used</span>
            <Chips items={job.tools} />
          </div>
          {job.certifications.length > 0 && (
            <div className="arc-blk">
              <span className="arc-label">Certifications earned, {job.certificationYear}</span>
              <div className="arc-row">
                {job.certifications.map((cert) => (
                  <a key={cert.url} className="arc-btn" href={cert.url} target="_blank" rel="noopener noreferrer">
                    {cert.label}
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </article>
  )
}

function Education() {
  return (
    <p className="arc-edu">
      <b>{EDUCATION.label}</b>
      <span>{EDUCATION.text}</span>
    </p>
  )
}

/** Timeline columns are as wide as the job was long, with a floor so short jobs stay readable. */
const ROUTE_COLUMNS = JOBS.map((job) => `minmax(0,${Math.max(job.months, 12)}fr)`).join(" ")

interface ExperienceSectionProps {
  variant: SectionVariant
}

function ExperienceSection({ variant }: ExperienceSectionProps) {
  const [selected, setSelected] = useState(CURRENT_JOB_INDEX)

  if (variant === "scroll") {
    return (
      <>
        {[...JOBS].reverse().map((job) => (
          <JobCard key={job.id} job={job} />
        ))}
        <div className="arc-gap-top">
          <Education />
        </div>
      </>
    )
  }

  return (
    <>
      <Education />
      <div className="arc-route" role="group" aria-label="Jobs, oldest to newest" style={{ gridTemplateColumns: ROUTE_COLUMNS }}>
        {JOBS.map((job, index) => (
          <button
            type="button"
            key={job.id}
            aria-pressed={index === selected}
            onClick={() => {
              setSelected(index)
              playSfx("move")
            }}
          >
            <small>
              {job.start.slice(0, 4)}
              {job.end ? "" : " to now"}
            </small>
            <b>{job.shortName}</b>
          </button>
        ))}
      </div>
      <JobCard job={JOBS[selected]} />
    </>
  )
}

export default memo(ExperienceSection)
