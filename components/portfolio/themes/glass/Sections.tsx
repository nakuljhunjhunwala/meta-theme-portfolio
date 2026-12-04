"use client"

import { memo, useState, type ReactNode } from "react"
import { ArrowRight, ExternalLink, FileText, Mail, MapPin } from "lucide-react"
import TravelEmbed from "../../TravelEmbed"
import { GmailIcon, LinkedInIcon, WhatsAppIcon, type BrandIcon } from "../shared/BrandIcons"
import {
  CERTIFICATIONS,
  CONTACT,
  EDUCATION,
  FACTS,
  JOBS,
  PROFILE,
  PROJECTS,
  SKILL_GROUPS,
  STATS,
  TRAVEL,
  type ProjectView,
} from "../shared/content"

/* ---------- shared pieces ---------- */

interface SectionProps {
  /** Present on sections the dock links to. */
  id?: string
  /** Used to build the heading's id, so the section is announced by its title. */
  name: string
  eyebrow: string
  title: string
  note?: string
  children: ReactNode
}

function Section({ id, name, eyebrow, title, note, children }: SectionProps) {
  const headingId = `gl-h-${name}`
  return (
    <section id={id} className="gl-section" aria-labelledby={headingId}>
      <div className="gl-head">
        <p className="gl-eyebrow">{eyebrow}</p>
        <h2 id={headingId}>{title}</h2>
        {note && <p>{note}</p>}
      </div>
      {children}
    </section>
  )
}

function Chips({ items }: { items: readonly string[] }) {
  return (
    <ul className="gl-chips">
      {items.map((item) => (
        <li key={item} className="gl-chip">
          {item}
        </li>
      ))}
    </ul>
  )
}

const resumeLink = { href: PROFILE.resumeUrl, download: PROFILE.resumeFileName }

/* ---------- hero ---------- */

export const Hero = memo(function Hero() {
  return (
    <section id="about" className="gl-section gl-hero">
      <div className="gl-photo gl-drop">
        <img src={PROFILE.avatar} alt={PROFILE.name} width={136} height={136} />
      </div>
      <h1>{PROFILE.name}</h1>
      <p className="gl-role">
        {PROFILE.roles.map((role) => (
          <span key={role}>{role}</span>
        ))}
      </p>
      <p className="gl-tagline">{PROFILE.tagline}</p>
      <div className="gl-cta">
        <a className="gl-pill gl-pill-solid" {...resumeLink}>
          <FileText className="gl-ico" aria-hidden="true" />
          Resume
        </a>
        <a className="gl-pill gl-pill-link" href="#projects">
          See projects
          <ArrowRight className="gl-ico" aria-hidden="true" />
        </a>
        <a className="gl-pill gl-pill-link" href="#contact">
          Get in touch
          <ArrowRight className="gl-ico" aria-hidden="true" />
        </a>
      </div>
      <ul className="gl-stats">
        {STATS.map(([value, label]) => (
          <li key={label} className="gl-stat gl-drop">
            <b>{value}</b>
            <span>{label}</span>
          </li>
        ))}
      </ul>
    </section>
  )
})

/* ---------- about ---------- */

export const About = memo(function About() {
  return (
    <Section name="about" eyebrow="About" title="Engineer first, builder always">
      <div className="gl-about">
        <div className="gl-card gl-glass gl-bio">
          {PROFILE.bio.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
        <div className="gl-card gl-glass">
          <ul className="gl-facts">
            {FACTS.map(([label, value]) => (
              <li key={label}>
                <span>{label}</span>
                <b>{value}</b>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Section>
  )
})

/* ---------- experience ---------- */

export const Experience = memo(function Experience() {
  return (
    <Section id="experience" name="experience" eyebrow="Experience" title="Where I have worked">
      <ol className="gl-line">
        {JOBS.map((job) => (
          <li key={job.id} className={`gl-job gl-card gl-glass ${job.isCurrent ? "gl-now" : ""}`}>
            <div className="gl-job-top">
              <h3>
                {job.role} <span>at {job.company}</span>
              </h3>
              <span className="gl-when">
                {job.from} to {job.isCurrent ? <em>now</em> : job.to} · {job.location}
              </span>
            </div>
            <p>{job.description}</p>
            <ul className="gl-points">
              {job.highlights.map((highlight) => (
                <li key={highlight}>{highlight}</li>
              ))}
            </ul>
            <Chips items={job.tech} />
          </li>
        ))}
      </ol>

      <div className="gl-duo">
        <div className="gl-card gl-glass gl-mini">
          <h3>Certifications</h3>
          <ul className="gl-mini">
            {CERTIFICATIONS.map((cert) => (
              <li key={cert.id}>
                <b>{cert.name}</b>
                <span>{cert.detail}</span>
                {cert.verifyUrl && (
                  <a href={cert.verifyUrl} target="_blank" rel="noopener noreferrer">
                    Verify
                    <ExternalLink className="gl-ico" aria-hidden="true" />
                  </a>
                )}
              </li>
            ))}
          </ul>
        </div>
        <div className="gl-card gl-glass gl-mini">
          <h3>Education</h3>
          <ul className="gl-mini">
            {EDUCATION.map((entry) => (
              <li key={entry.degree}>
                <b>{entry.degree}</b>
                <span>{entry.detail}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Section>
  )
})

/* ---------- skills ---------- */

export const Skills = memo(function Skills() {
  return (
    <Section
      id="skills"
      name="skills"
      eyebrow="Skills"
      title="What I work with"
      note="Years are counted from when I first used each one at work."
    >
      <div className="gl-skills">
        {SKILL_GROUPS.map((group) => (
          <div key={group.category} className={`gl-card gl-glass ${group.wide ? "gl-wide" : ""}`}>
            <h3>{group.label}</h3>
            <ul className="gl-chips">
              {group.skills.map((skill) => (
                <li key={skill.name} className="gl-chip">
                  <b>{skill.name}</b>
                  <small>{skill.years}</small>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Section>
  )
})

/* ---------- projects ---------- */

interface ProjectsProps {
  onOpen: (project: ProjectView) => void
}

export const Projects = memo(function Projects({ onOpen }: ProjectsProps) {
  return (
    <Section id="projects" name="projects" eyebrow="Projects" title="Things I have built" note="Open a card for the details.">
      <div className="gl-projects">
        {PROJECTS.map((project) => (
          <button key={project.id} type="button" className="gl-proj gl-glass" onClick={() => onOpen(project)}>
            <span className="gl-kind">{project.kind}</span>
            <h3>{project.title}</h3>
            <p>{project.elevator}</p>
            <span className="gl-more">
              Details
              <ArrowRight className="gl-ico" aria-hidden="true" />
            </span>
          </button>
        ))}
      </div>
    </Section>
  )
})

/* ---------- travel ---------- */

export const Travel = memo(function Travel() {
  /* The map is another site in a frame, so it is only loaded when asked for. */
  const [mapOpen, setMapOpen] = useState(false)

  return (
    <Section id="travel" name="travel" eyebrow="Travel" title="When I am not coding">
      <div className="gl-travel">
        <div className="gl-card gl-glass">
          <p className="gl-count">
            <b>{TRAVEL.visited.length}</b>
            <span>places visited</span>
          </p>
          <ul className="gl-places">
            {TRAVEL.visited.map((place) => (
              <li key={place} className="gl-place gl-done">
                {place}
              </li>
            ))}
          </ul>
        </div>
        <div className="gl-card gl-glass">
          <p className="gl-count">
            <b>{TRAVEL.planned.length}</b>
            <span>on the list</span>
          </p>
          <ul className="gl-places">
            {TRAVEL.planned.map((place) => (
              <li key={place} className="gl-place">
                {place}
              </li>
            ))}
          </ul>
        </div>
        <div className="gl-card gl-glass gl-span2">
          <div className="gl-card-row">
            <h3>Bucket list</h3>
            <button type="button" className="gl-pill gl-glass" aria-expanded={mapOpen} onClick={() => setMapOpen((open) => !open)}>
              <MapPin className="gl-ico" aria-hidden="true" />
              {mapOpen ? "Hide map" : "Open map"}
            </button>
          </div>
          {mapOpen && (
            <TravelEmbed
              view="map"
              height="420px"
              className="gl-map"
              exploreButtonText="Open the full travel journal"
              exploreButtonClassName="gl-pill gl-pill-link"
            />
          )}
          <ul className="gl-goals">
            {TRAVEL.goals.map((goal) => (
              <li key={goal.id} className={goal.done ? "gl-done" : undefined}>
                {goal.title}
                {goal.done && " (done)"}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Section>
  )
})

/* ---------- contact ---------- */

interface Reach {
  label: string
  note: string
  /** The service's own logo where it has one. */
  icon: BrandIcon
  /** Spread onto the link: where it goes and how it opens. */
  link: { href: string; target?: string; rel?: string; download?: string }
}

const NEW_TAB = { target: "_blank", rel: "noopener noreferrer" }

const REACH: readonly Reach[] = [
  { label: "Email", note: "Best for detailed messages", icon: CONTACT.email.endsWith("@gmail.com") ? GmailIcon : Mail, link: { href: CONTACT.email } },
  { label: "WhatsApp", note: "Quickest reply", icon: WhatsAppIcon, link: { href: CONTACT.whatsapp, ...NEW_TAB } },
  { label: "LinkedIn", note: "Work history and posts", icon: LinkedInIcon, link: { href: CONTACT.linkedin, ...NEW_TAB } },
  { label: "Resume", note: "Download the PDF", icon: FileText, link: resumeLink },
]

export const Contact = memo(function Contact() {
  return (
    <Section id="contact" name="contact" eyebrow="Contact" title="Say hello" note={PROFILE.availability}>
      <div className="gl-contact">
        {REACH.map(({ label, note, icon: Icon, link }) => (
          <a key={label} className="gl-reach gl-glass" {...link}>
            <span className="gl-bead gl-drop">
              <Icon className="gl-ico" aria-hidden="true" />
            </span>
            <b>{label}</b>
            <span>{note}</span>
          </a>
        ))}
      </div>
    </Section>
  )
})
