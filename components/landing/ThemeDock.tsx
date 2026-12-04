"use client"

import { useState, type CSSProperties, type ReactNode } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"

interface LandingTheme {
    id: string
    name: string
    description: string
    accent: string
    isNew?: boolean
    preview: ReactNode
}

const DEFAULT_DESCRIPTION = "Same story, told seven ways. Pick one to step inside."

/** One coloured bar inside a preview drawing; all values are percentages. */
const bar = (top: number, left: number, width: number, background?: string, opacity?: number) => (
    <i key={`${top}-${left}`} style={{ top: `${top}%`, left: `${left}%`, width: `${width}%`, background, opacity }} />
)

const THEMES: LandingTheme[] = [
    {
        id: "retro",
        name: "Retro Gaming",
        description: "8-bit arcade experience with achievements and mini-games",
        accent: "#4ade80",
        preview: (
            <>
                <span className="t">PRESS START</span>
                <span className="s">SCORE 008800</span>
                <span className="g" />
            </>
        ),
    },
    {
        id: "code",
        name: "VS Code",
        description: "Professional IDE interface with syntax highlighting",
        accent: "#3b9eff",
        preview: (
            <>
                <span className="bar" />
                <span className="tab" />
                <span className="a" />
                <span className="sb" />
                {bar(12, 12, 14, "#6b6b6b")}
                {bar(22, 14, 12, "#525252")}
                {bar(32, 14, 15, "#525252")}
                {bar(42, 14, 9, "#525252")}
                {bar(22, 37, 12, "#c586c0")}
                {bar(22, 51, 22, "#9cdcfe")}
                {bar(33, 41, 30, "#ce9178")}
                {bar(44, 41, 18, "#dcdcaa")}
                {bar(44, 61, 20, "#4ec9b0")}
                {bar(55, 41, 36, "#9cdcfe")}
                {bar(66, 37, 8, "#c586c0")}
                {bar(77, 37, 26, "#6a9955")}
                <span className="st" />
            </>
        ),
    },
    {
        id: "glass",
        name: "Glass Morphism",
        description: "Modern frosted glass design with smooth animations",
        accent: "#e879f9",
        preview: (
            <>
                <span className="b1" />
                <span className="b2" />
                <span className="c">
                    {bar(20, 10, 46)}
                    {bar(42, 10, 78, undefined, 0.55)}
                    {bar(62, 10, 60, undefined, 0.55)}
                </span>
            </>
        ),
    },
    {
        id: "terminal",
        name: "Terminal",
        description: "Command-line interface for the tech-savvy",
        accent: "#9ca3af",
        preview: (
            <pre>
                <b>$</b> whoami{"\n"}nakul{"\n"}
                <b>$</b> ls projects/{"\n"}
                <b>$</b> <u />
            </pre>
        ),
    },
    {
        id: "neuro",
        name: "Neumorphism",
        description: "Soft UI design with subtle shadows and elegant depth",
        accent: "#a5b4fc",
        preview: (
            <>
                <span className="c">
                    {bar(22, 16, 44)}
                    {bar(44, 16, 66, undefined, 0.6)}
                    {bar(62, 16, 54, undefined, 0.6)}
                </span>
                <span className="o" />
                <span className="p" />
            </>
        ),
    },
    {
        id: "brutal",
        name: "Neo-Brutalism",
        description: "Bold design with thick borders and high contrast aesthetics",
        accent: "#fde047",
        preview: (
            <>
                <span className="c">HELLO.</span>
                <span className="r" />
                <span className="k" />
                <span className="l" />
            </>
        ),
    },
    {
        id: "arcade",
        name: "Arcade",
        description: "Pastel pixel world with project cartridges and a pocket console",
        accent: "#f2b632",
        isNew: true,
        preview: (
            <>
                <span className="cl" style={{ left: "8%", top: "20%" }} />
                <span className="cl" style={{ right: "16%", top: "14%" }} />
                <span className="gb" />
                <span className="gr" />
                <span className="d">
                    <span className="sc">
                        <i />
                    </span>
                    <span className="dp" />
                    <span className="ab" />
                </span>
            </>
        ),
    },
]

/** The theme picker on the first screen: seven preview tiles and one line that describes the tile pointed at. */
export default function ThemeDock() {
    const router = useRouter()
    const [activeId, setActiveId] = useState<string | null>(null)
    const active = THEMES.find((theme) => theme.id === activeId)

    const openRandomTheme = () => {
        const pick = THEMES[Math.floor(Math.random() * THEMES.length)]
        router.push(`/themes/${pick.id}`)
    }

    return (
        <div className="lp-dock">
            <div className="lp-dock-head">
                <h2 className="lp-dock-title">One portfolio, seven worlds</h2>
                <button type="button" className="lp-dock-link" onClick={openRandomTheme}>
                    Surprise me
                </button>
            </div>

            <div className="lp-dock-row" onPointerLeave={() => setActiveId(null)} onBlur={() => setActiveId(null)}>
                {THEMES.map((theme) => (
                    <Link
                        key={theme.id}
                        href={`/themes/${theme.id}`}
                        className="lp-tile"
                        style={{ "--lp-accent": theme.accent } as CSSProperties}
                        onPointerEnter={() => setActiveId(theme.id)}
                        onFocus={() => setActiveId(theme.id)}
                    >
                        <span className={`lp-pv lp-pv-${theme.id}`} aria-hidden="true">
                            {theme.preview}
                        </span>
                        <span className="lp-tile-name">
                            {theme.name}
                            {theme.isNew && <span className="lp-new">New</span>}
                        </span>
                    </Link>
                ))}
            </div>

            <p className={`lp-dock-desc ${active ? "is-live" : ""}`} aria-live="polite">
                {active ? `${active.name}: ${active.description}.` : DEFAULT_DESCRIPTION}
            </p>
        </div>
    )
}
