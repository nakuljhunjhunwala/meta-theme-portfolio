"use client"

import { createContext, useContext, type ReactNode } from "react"
import TravelEmbed from "../../TravelEmbed"
import { themes } from "../../ThemeSwitcher"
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

/**
 * Every command the terminal understands. A command returns what to print; the things it
 * cannot print (clearing the screen, changing page) go through the session it is given.
 */

export const CURRENT_THEME = "terminal"
export const USER = PROFILE.firstName.toLowerCase()

/* ---------- running commands from printed output ---------- */

/** Lets printed output run a command when a name in it is pressed. */
export const RunCommandContext = createContext<(input: string) => void>(() => {})

/** A command name inside the output that runs when pressed, so nobody has to type. */
function Run({ command, children }: { command: string; children?: ReactNode }) {
  const run = useContext(RunCommandContext)
  return (
    <button type="button" className="tm-run" onClick={() => run(command)}>
      {children ?? command}
    </button>
  )
}

function Link({ href, children }: { href: string; children: ReactNode }) {
  const external = href.startsWith("http")
  return (
    <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
      {children}
    </a>
  )
}

/** Rows of "label   value", lined up in two columns. */
function Table({ rows }: { rows: ReadonlyArray<readonly [label: ReactNode, value: ReactNode]> }) {
  return (
    <dl className="tm-table">
      {rows.map(([label, value], index) => (
        <div key={index}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}

const Title = ({ children }: { children: ReactNode }) => <p className="tm-title">{children}</p>
const Dim = ({ children }: { children: ReactNode }) => <span className="tm-dim">{children}</span>
const Hint = ({ children }: { children: ReactNode }) => <p className="tm-hint">{children}</p>

/* ---------- what a command can do besides printing ---------- */

export interface Session {
  clear: () => void
  /** Goes to another page of the site, such as "/themes/glass". */
  goTo: (path: string) => void
  /** Opens the chat. Missing while Ask AI is switched off. */
  askAi?: () => void
}

export interface CommandSpec {
  name: string
  summary: string
  /** Shown in help when the command takes something after its name. */
  usage?: string
  /** Left out of help and of the quick buttons: small extras for people who try them. */
  hidden?: boolean
  run: (args: string[], session: Session) => ReactNode
}

/* ---------- output of the main commands ---------- */

/** The first name in large letters. Plain ASCII only, so every font lines it up. */
const BANNER = [
  " _   _       _          _",
  "| \\ | | __ _| | ___   _| |",
  "|  \\| |/ _` | |/ / | | | |",
  "| |\\  | (_| |   <| |_| | |",
  "|_| \\_|\\__,_|_|\\_\\\\__,_|_|",
].join("\n")

function Welcome() {
  return (
    <>
      <Neofetch />
      <p>
        Type a command, or press one: <Run command="about" /> <Run command="experience" /> <Run command="skills" />{" "}
        <Run command="projects" /> <Run command="travel" /> <Run command="contact" />
      </p>
      <Hint>
        'help' lists everything. Tab completes a command, the up arrow brings back the last one.
      </Hint>
    </>
  )
}

function About() {
  return (
    <>
      <Title>{PROFILE.name}</Title>
      {PROFILE.bio.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
      <Table rows={FACTS} />
      <Table rows={STATS.map(([value, label]) => [label, value] as const)} />
      <Hint>
        Next: <Run command="experience" /> or <Run command="projects" />
      </Hint>
    </>
  )
}

function Experience() {
  return (
    <>
      <Title>Experience</Title>
      {JOBS.map((job) => (
        <div key={job.id} className="tm-block">
          <p>
            <b>{job.role}</b> at <b>{job.company}</b>
            {job.isCurrent && <span className="tm-ok"> (current)</span>}
            <br />
            <Dim>
              {job.from} to {job.isCurrent ? "now" : job.to} · {job.location}
            </Dim>
          </p>
          <ul>
            {job.highlights.map((highlight) => (
              <li key={highlight}>{highlight}</li>
            ))}
          </ul>
          <p>
            <Dim>{job.tech.join(", ")}</Dim>
          </p>
        </div>
      ))}
      <Hint>
        See also: <Run command="education" /> for the degree and certifications
      </Hint>
    </>
  )
}

function Education() {
  return (
    <>
      <Title>Certifications</Title>
      <ul>
        {CERTIFICATIONS.map((cert) => (
          <li key={cert.id}>
            <b>{cert.name}</b> <Dim>{cert.detail}</Dim>
            {cert.verifyUrl && (
              <>
                {" "}
                <Link href={cert.verifyUrl}>verify</Link>
              </>
            )}
          </li>
        ))}
      </ul>
      <Title>Education</Title>
      <ul>
        {EDUCATION.map((entry) => (
          <li key={entry.degree}>
            <b>{entry.degree}</b> <Dim>{entry.detail}</Dim>
          </li>
        ))}
      </ul>
    </>
  )
}

function Skills({ filter }: { filter?: string }) {
  const groups = filter
    ? SKILL_GROUPS.filter((group) => group.category === filter || group.label.toLowerCase() === filter)
    : SKILL_GROUPS
  if (groups.length === 0) {
    return (
      <p>
        No skill group called "{filter}". Try one of: {SKILL_GROUPS.map((group) => group.category).join(", ")}.
      </p>
    )
  }
  return (
    <>
      <Title>Skills</Title>
      <Table
        rows={groups.map((group) => [
          group.label,
          group.skills.map((skill, index) => (
            <span key={skill.name}>
              {index > 0 && ", "}
              {skill.name} <Dim>{skill.years}</Dim>
            </span>
          )),
        ])}
      />
      <Hint>Years are counted from when I first used each one at work.</Hint>
    </>
  )
}

function ProjectList() {
  return (
    <>
      <Title>Projects</Title>
      <ol className="tm-numbered">
        {PROJECTS.map((project, index) => (
          <li key={project.id}>
            <Run command={`projects ${index + 1}`}>{project.title}</Run> <Dim>{project.kind}</Dim>
            <br />
            {project.elevator}
          </li>
        ))}
      </ol>
      <Hint>
        Press a title, or type <code>projects 2</code>, for the details.
      </Hint>
    </>
  )
}

/** One project, laid out like a manual page. */
function ProjectDetail({ index }: { index: number }) {
  const project = PROJECTS[index]
  return (
    <>
      <Title>Name</Title>
      <p>
        <b>{project.title}</b> - {project.subtitle} <Dim>({project.kind})</Dim>
      </p>
      <Title>Description</Title>
      <p>{project.summary}</p>
      {project.metrics.length > 0 && (
        <>
          <Title>Numbers</Title>
          <Table rows={project.metrics.map((metric) => [metric.label, metric.value] as const)} />
        </>
      )}
      <Title>Features</Title>
      <ul>
        {project.features.map((feature) => (
          <li key={feature}>{feature}</li>
        ))}
      </ul>
      <Title>Built with</Title>
      <p>{project.tech.join(", ")}</p>
      {project.links.length > 0 && (
        <>
          <Title>See also</Title>
          <Table rows={project.links.map((link) => [link.label, <Link key={link.url} href={link.url}>{link.url}</Link>] as const)} />
        </>
      )}
      <Hint>
        Back to the list: <Run command="projects" />
      </Hint>
    </>
  )
}

function Travel() {
  return (
    <>
      <Title>Travel</Title>
      <Table
        rows={[
          [`Visited (${TRAVEL.visited.length})`, TRAVEL.visited.join(", ")],
          [`On the list (${TRAVEL.planned.length})`, TRAVEL.planned.join(", ")],
          ["Journal", <Link key="journal" href={TRAVEL.journalUrl}>{TRAVEL.journalUrl}</Link>],
        ]}
      />
      <Title>Bucket list</Title>
      <ul className="tm-checks">
        {TRAVEL.goals.map((goal) => (
          <li key={goal.id}>
            <span className={goal.done ? "tm-ok" : "tm-dim"}>{goal.done ? "[x]" : "[ ]"}</span> {goal.title}
          </li>
        ))}
      </ul>
      <Hint>
        Show the map here: <Run command="travel map" />
      </Hint>
    </>
  )
}

function TravelMap() {
  return (
    <div className="tm-map">
      <TravelEmbed view="map" height="360px" showExploreButton={false} />
    </div>
  )
}

function Contact() {
  return (
    <>
      <Title>Contact</Title>
      <p>{PROFILE.availability}</p>
      <Table
        rows={[
          ["Email", <Link key="email" href={CONTACT.email}>{CONTACT.email.replace("mailto:", "")}</Link>],
          ["WhatsApp", <Link key="whatsapp" href={CONTACT.whatsapp}>Open a chat</Link>],
          ["LinkedIn", <Link key="linkedin" href={CONTACT.linkedin}>{CONTACT.linkedin.replace("https://", "")}</Link>],
          ["GitHub", <Link key="github" href={CONTACT.github}>{CONTACT.github.replace("https://", "")}</Link>],
          ["Resume", <Run key="resume" command="resume">Download the PDF</Run>],
        ]}
      />
    </>
  )
}

function ThemeList() {
  return (
    <>
      <Title>Themes</Title>
      <ul className="tm-plain">
        {themes.map((theme) => (
          <li key={theme.id}>
            <span aria-hidden="true">{theme.icon}</span>{" "}
            {theme.id === CURRENT_THEME ? (
              <>
                {theme.name} <span className="tm-ok">(you are here)</span>
              </>
            ) : (
              <Run command={`theme ${theme.id}`}>{theme.name}</Run>
            )}
          </li>
        ))}
      </ul>
      <Hint>
        Press a name, or type <code>theme glass</code>. <Run command="exit" /> goes back to the start page.
      </Hint>
    </>
  )
}

/** The summary card, laid out like neofetch: big name on the left, facts on the right. */
function Neofetch() {
  return (
    <div className="tm-fetch">
      <pre className="tm-banner" aria-label={PROFILE.name}>{BANNER}</pre>
      <Table
        rows={[
          [<span key="user" className="tm-ok">{USER}@portfolio</span>, ""],
          ["Name", PROFILE.name],
          ["Role", PROFILE.roles.join(" · ")],
          ...FACTS.slice(0, 2),
          ...STATS.map(([value, label]) => [label, value] as const),
          ["Shell", "portfolio-sh"],
        ]}
      />
    </div>
  )
}

/* ---------- the files that ls and cat show ---------- */

/** Each file is another way to run a command: `cat projects.md` prints the projects. */
const FILES: Record<string, string> = {
  "about.md": "about",
  "experience.md": "experience",
  "skills.md": "skills",
  "projects.md": "projects",
  "travel.md": "travel",
  "contact.md": "contact",
}

function downloadResume(): void {
  const link = document.createElement("a")
  link.href = PROFILE.resumeUrl
  link.download = PROFILE.resumeFileName
  link.click()
}

/* ---------- the commands ---------- */

export const COMMANDS: readonly CommandSpec[] = [
  { name: "about", summary: "Who I am, in short", run: () => <About /> },
  { name: "experience", summary: "Where I have worked", run: () => <Experience /> },
  {
    name: "skills",
    summary: "What I work with",
    usage: "skills [group]",
    run: ([filter]) => <Skills filter={filter?.toLowerCase()} />,
  },
  {
    name: "projects",
    summary: "Things I have built",
    usage: "projects [number]",
    run: ([which]) => {
      if (!which) return <ProjectList />
      const index = PROJECTS.findIndex((project, position) => String(position + 1) === which || project.id === which)
      if (index === -1) {
        return (
          <p>
            There is no project "{which}". Pick a number from 1 to {PROJECTS.length}, or see the list with{" "}
            <Run command="projects" />.
          </p>
        )
      }
      return <ProjectDetail index={index} />
    },
  },
  { name: "education", summary: "Degree and certifications", run: () => <Education /> },
  {
    name: "travel",
    summary: "Places and the bucket list",
    usage: "travel [map]",
    run: ([option]) => (option === "map" ? <TravelMap /> : <Travel />),
  },
  { name: "contact", summary: "How to reach me", run: () => <Contact /> },
  {
    name: "resume",
    summary: "Download my resume",
    run: () => {
      downloadResume()
      return <p>Downloading {PROFILE.resumeFileName}.</p>
    },
  },
  { name: "themes", summary: "See the other themes", run: () => <ThemeList /> },
  {
    name: "theme",
    summary: "Switch to another theme",
    usage: "theme <name>",
    run: ([id], session) => {
      const theme = themes.find((entry) => entry.id === id?.toLowerCase())
      if (!theme) return <ThemeList />
      if (theme.id === CURRENT_THEME) return <p>You are already in the Terminal theme.</p>
      session.goTo(`/themes/${theme.id}`)
      return <p>Opening {theme.name}.</p>
    },
  },
  {
    name: "ask",
    summary: "Ask the AI about me",
    hidden: true,
    run: (_args, session) => {
      if (!session.askAi) return <p>Ask AI is switched off for now.</p>
      session.askAi()
      return <p>Opening the chat.</p>
    },
  },
  { name: "help", summary: "List every command", run: () => <Help /> },
  {
    name: "clear",
    summary: "Clear the screen",
    run: (_args, session) => {
      session.clear()
      return null
    },
  },
  {
    name: "exit",
    summary: "Back to the start page",
    run: (_args, session) => {
      session.goTo("/")
      return <p>Goodbye.</p>
    },
  },

  /* Extras for people who try real shell commands. */
  { name: "welcome", summary: "Show the first screen again", hidden: true, run: () => <Welcome /> },
  { name: "neofetch", summary: "A summary card", hidden: true, run: () => <Neofetch /> },
  { name: "whoami", summary: "The current user", hidden: true, run: () => <p>{USER}</p> },
  { name: "pwd", summary: "The current folder", hidden: true, run: () => <p>/home/{USER}/portfolio</p> },
  { name: "date", summary: "The date and time", hidden: true, run: () => <p>{new Date().toString()}</p> },
  {
    name: "ls",
    summary: "List the files",
    hidden: true,
    run: () => (
      <p className="tm-files">
        {Object.keys(FILES).map((file) => (
          <Run key={file} command={`cat ${file}`}>
            {file}
          </Run>
        ))}
      </p>
    ),
  },
  {
    name: "cat",
    summary: "Print a file",
    usage: "cat <file>",
    hidden: true,
    run: ([file], session) => {
      const command = file ? FILES[file] : undefined
      if (!command) return <p>cat: {file ?? ""}: No such file. Try <Run command="ls" />.</p>
      return findCommand(command)?.run([], session)
    },
  },
  { name: "sudo", summary: "Nice try", hidden: true, run: () => <p>Nice try. You are not in the sudoers file.</p> },
]

function Help() {
  return (
    <>
      <Title>Commands</Title>
      <Table
        rows={COMMANDS.filter((command) => !command.hidden).map((command) => [
          <Run key={command.name} command={command.name}>
            {command.usage ?? command.name}
          </Run>,
          command.summary,
        ])}
      />
      <Hint>
        Also here: {COMMANDS.filter((command) => command.hidden && command.name !== "ask").map((command) => command.name).join(", ")}.
      </Hint>
    </>
  )
}

export const findCommand = (name: string): CommandSpec | undefined => COMMANDS.find((command) => command.name === name)

/** Lines printed while the terminal "starts up", before the first command is typed. */
export const BOOT_LINES: readonly string[] = [
  "Started portfolio.service",
  `Mounted /home/${USER}/projects (${PROJECTS.length} projects)`,
  `Loaded ${SKILL_GROUPS.reduce((total, group) => total + group.skills.length, 0)} skills`,
  "Reached target Interactive Shell",
]

export const COMMAND_NAMES: readonly string[] = COMMANDS.map((command) => command.name)

/** The commands shown as windows in the status line at the bottom. */
export const QUICK_COMMANDS: readonly string[] = ["about", "experience", "skills", "projects", "travel", "contact", "themes", "help"]

/* ---------- unknown commands ---------- */

/** How many single-letter edits turn one word into the other. */
function editDistance(a: string, b: string): number {
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index)
  for (let i = 1; i <= a.length; i++) {
    const current = [i]
    for (let j = 1; j <= b.length; j++) {
      const swap = previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, swap)
    }
    previous = current
  }
  return previous[b.length]
}

const TYPO_LIMIT = 2

export function UnknownCommand({ name }: { name: string }) {
  const closest = COMMAND_NAMES.map((command) => ({ command, distance: editDistance(name, command) }))
    .filter((entry) => entry.distance <= TYPO_LIMIT)
    .sort((a, b) => a.distance - b.distance)[0]
  return (
    <p>
      <span className="tm-err">command not found: {name}</span>
      <br />
      {closest ? (
        <>
          Did you mean <Run command={closest.command} />?
        </>
      ) : (
        <>
          See what is available with <Run command="help" />.
        </>
      )}
    </p>
  )
}
