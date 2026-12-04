"use client"

import { useState, type ComponentType, type ReactNode } from "react"
import { Download, ExternalLink, FileText, Mail, MapPin } from "lucide-react"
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
} from "../shared/content"
import { anchor, type FileId } from "./files"

/**
 * The content of each file, written the way VS Code shows a Markdown preview:
 * plain headings, lists, tables and `code` chips. It reads like a document, not like code.
 */

export interface PageProps {
  /** Opens another file, for links between pages. */
  onOpenFile: (file: FileId) => void
}

/* ---------- shared pieces ---------- */

interface HeadingProps {
  file: FileId
  children: string
}

/** A second-level heading the outline can jump to. */
function H2({ file, children }: HeadingProps) {
  return <h2 id={anchor(file, children)}>{children}</h2>
}

/** Small `code` chips, used for lists of tools. */
function CodeList({ items }: { items: readonly string[] }) {
  return (
    <p className="vs-codes">
      {items.map((item) => (
        <code key={item}>{item}</code>
      ))}
    </p>
  )
}

const NEW_TAB = { target: "_blank", rel: "noopener noreferrer" }
const resumeLink = { href: PROFILE.resumeUrl, download: PROFILE.resumeFileName }

/* ---------- README.md ---------- */

function AboutPage({ onOpenFile }: PageProps) {
  return (
    <>
      <header className="vs-hero">
        <img src={PROFILE.avatar} alt={PROFILE.name} width={96} height={96} />
        <div>
          <h1>{PROFILE.name}</h1>
          <p className="vs-lead">{PROFILE.roles.join(" · ")}</p>
        </div>
      </header>
      <p>{PROFILE.tagline}</p>

      <p className="vs-badges">
        {STATS.map(([value, label]) => (
          <span key={label} className="vs-badge">
            <span>{label}</span>
            <b>{value}</b>
          </span>
        ))}
      </p>
      <p className="vs-actions">
        <a className="vs-button" {...resumeLink}>
          <Download aria-hidden="true" />
          Download resume
        </a>
        <button type="button" className="vs-button vs-button-quiet" onClick={() => onOpenFile("projects")}>
          See projects
        </button>
        <button type="button" className="vs-button vs-button-quiet" onClick={() => onOpenFile("contact")}>
          Get in touch
        </button>
      </p>

      <H2 file="about">About me</H2>
      {PROFILE.bio.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}

      <H2 file="about">Quick facts</H2>
      <table>
        <tbody>
          {FACTS.map(([label, value]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td>{value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}

/* ---------- experience.md ---------- */

function ExperiencePage() {
  return (
    <>
      <h1>Experience</h1>
      <p>Where I have worked, newest first.</p>

      {JOBS.map((job) => (
        <section key={job.id}>
          <H2 file="experience">{job.company}</H2>
          <p className="vs-meta">
            <strong>{job.role}</strong>
            <span>
              {job.from} to {job.isCurrent ? "now" : job.to}
            </span>
            <span>{job.location}</span>
            {job.isCurrent && <span className="vs-tag">Current</span>}
          </p>
          <p>{job.description}</p>
          <ul>
            {job.highlights.map((highlight) => (
              <li key={highlight}>{highlight}</li>
            ))}
          </ul>
          <CodeList items={job.tech} />
        </section>
      ))}

      <H2 file="experience">Certifications</H2>
      <ul>
        {CERTIFICATIONS.map((cert) => (
          <li key={cert.id}>
            <strong>{cert.name}</strong>, {cert.detail}
            {cert.verifyUrl && (
              <>
                {" · "}
                <a href={cert.verifyUrl} {...NEW_TAB}>
                  Verify
                </a>
              </>
            )}
          </li>
        ))}
      </ul>

      <H2 file="experience">Education</H2>
      <ul>
        {EDUCATION.map((entry) => (
          <li key={entry.degree}>
            <strong>{entry.degree}</strong>, {entry.detail}
          </li>
        ))}
      </ul>
    </>
  )
}

/* ---------- skills.md ---------- */

function SkillsPage() {
  return (
    <>
      <h1>Skills</h1>
      <p>What I work with. Years are counted from when I first used each one at work.</p>

      {SKILL_GROUPS.map((group) => (
        <section key={group.category}>
          <H2 file="skills">{group.label}</H2>
          <p className="vs-codes">
            {group.skills.map((skill) => (
              <code key={skill.name}>
                {skill.name}
                <small>{skill.years}</small>
              </code>
            ))}
          </p>
        </section>
      ))}
    </>
  )
}

/* ---------- projects.md ---------- */

function ProjectsPage() {
  return (
    <>
      <h1>Projects</h1>
      <p>Things I have built. Open "More about this project" for the details.</p>

      {PROJECTS.map((project) => (
        <section key={project.id}>
          <H2 file="projects">{project.title}</H2>
          <p className="vs-meta">
            <span className="vs-tag">{project.kind}</span>
            <span>{project.subtitle}</span>
          </p>
          <p>{project.elevator}</p>
          {project.links.length > 0 && (
            <p className="vs-links">
              {project.links.map((link) => (
                <a key={link.url} href={link.url} {...NEW_TAB}>
                  {link.label}
                  <ExternalLink aria-hidden="true" />
                </a>
              ))}
            </p>
          )}
          <details>
            <summary>More about this project</summary>
            <p>{project.summary}</p>
            {project.metrics.length > 0 && (
              <table>
                <tbody>
                  {project.metrics.map((metric) => (
                    <tr key={metric.label}>
                      <th scope="row">{metric.label}</th>
                      <td>{metric.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <p>
              <strong>Main features</strong>
            </p>
            <ul>
              {project.features.map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
            <p>
              <strong>Built with</strong>
            </p>
            <CodeList items={project.tech} />
          </details>
        </section>
      ))}
    </>
  )
}

/* ---------- travel.md ---------- */

function TravelPage() {
  /* The map is another site in a frame, so it is only loaded when asked for. */
  const [mapOpen, setMapOpen] = useState(false)

  return (
    <>
      <h1>Travel</h1>
      <p>
        What I do when I am not coding. The full journal lives at{" "}
        <a href={TRAVEL.journalUrl} {...NEW_TAB}>
          {TRAVEL.journalUrl.replace("https://", "")}
        </a>
        .
      </p>
      <p className="vs-actions">
        <button type="button" className="vs-button vs-button-quiet" aria-expanded={mapOpen} onClick={() => setMapOpen((open) => !open)}>
          <MapPin aria-hidden="true" />
          {mapOpen ? "Hide the map" : "Open the map"}
        </button>
      </p>
      {mapOpen && <TravelEmbed view="map" height="420px" className="vs-map" showExploreButton={false} />}

      <H2 file="travel">Places visited</H2>
      <p>{TRAVEL.visited.length} so far.</p>
      <CodeList items={TRAVEL.visited} />

      <H2 file="travel">On the list</H2>
      <p>{TRAVEL.planned.length} places I want to see next.</p>
      <CodeList items={TRAVEL.planned} />

      <H2 file="travel">Bucket list</H2>
      <ul className="vs-tasks">
        {TRAVEL.goals.map((goal) => (
          <li key={goal.id}>
            <input type="checkbox" checked={goal.done} readOnly tabIndex={-1} aria-label={goal.done ? "Done" : "Not done yet"} />
            {goal.title}
          </li>
        ))}
      </ul>
    </>
  )
}

/* ---------- contact.md ---------- */

interface Reach {
  label: string
  note: string
  icon: BrandIcon
  link: { href: string; target?: string; rel?: string; download?: string }
}

const REACH: readonly Reach[] = [
  {
    label: "Email",
    note: "Best for detailed messages",
    icon: CONTACT.email.endsWith("@gmail.com") ? GmailIcon : Mail,
    link: { href: CONTACT.email },
  },
  { label: "WhatsApp", note: "Quickest reply", icon: WhatsAppIcon, link: { href: CONTACT.whatsapp, ...NEW_TAB } },
  { label: "LinkedIn", note: "Work history and posts", icon: LinkedInIcon, link: { href: CONTACT.linkedin, ...NEW_TAB } },
  { label: "Resume", note: "Download the PDF", icon: FileText, link: resumeLink },
]

function ContactPage() {
  return (
    <>
      <h1>Contact</h1>
      <blockquote>{PROFILE.availability}</blockquote>

      <H2 file="contact">Get in touch</H2>
      <div className="vs-reach">
        {REACH.map(({ label, note, icon: Icon, link }) => (
          <a key={label} {...link}>
            <Icon className="vs-reach-icon" />
            <span>
              <b>{label}</b>
              <small>{note}</small>
            </span>
          </a>
        ))}
      </div>
    </>
  )
}

/* ---------- lookup ---------- */

const PAGES: Record<FileId, ComponentType<PageProps>> = {
  about: AboutPage,
  experience: ExperiencePage,
  skills: SkillsPage,
  projects: ProjectsPage,
  travel: TravelPage,
  contact: ContactPage,
}

interface PageViewProps extends PageProps {
  file: FileId
  /** Shown under the page, such as the link to the next file. */
  footer?: ReactNode
}

export default function PageView({ file, footer, onOpenFile }: PageViewProps) {
  const Page = PAGES[file]
  return (
    <article className="vs-md">
      <Page onOpenFile={onOpenFile} />
      {footer}
    </article>
  )
}
