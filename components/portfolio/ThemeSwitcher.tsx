"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Home, Palette, X } from "lucide-react"
import { usePortfolioStore } from "@/stores/portfolioStore"
import "./theme-switcher.css"

/** Every theme of the site, in menu order. Also used by the themes that draw their own theme list. */
export const themes = [
    { id: "retro", name: "Retro Gaming", icon: "🎮", color: "from-green-400 to-green-600" },
    { id: "code", name: "VS Code", icon: "💻", color: "from-blue-400 to-blue-600" },
    { id: "glass", name: "Glass Morphism", icon: "✨", color: "from-purple-400 to-pink-600" },
    { id: "terminal", name: "Terminal", icon: "⚡", color: "from-gray-400 to-gray-600" },
    { id: "neuro", name: "Neumorphism", icon: "🎨", color: "from-indigo-400 to-purple-600" },
    { id: "brutal", name: "Neo-Brutalism", icon: "⬛", color: "from-yellow-400 to-red-600" },
    { id: "arcade", name: "Arcade", icon: "🕹️", color: "from-sky-400 to-red-500" },
]

/** Themes the switch has its own look for. Everywhere else it uses the default look. */
const SKINS: readonly string[] = ["retro", "neuro", "brutal"]
const GUIDE_SEEN_KEY = "themeSwitcherGuideSeen"

interface ThemeSwitcherProps {
    /** The theme on screen. It is marked as active in the list and decides the look of the switch. */
    theme?: string
}

/** The floating button that opens the list of themes. */
export default function ThemeSwitcher({ theme }: ThemeSwitcherProps) {
    const router = useRouter()
    const resetToLanding = usePortfolioStore((state) => state.resetToLanding)
    const [isOpen, setIsOpen] = useState(false)
    /** A short hint shown once per visit, until the button is first used. */
    const [showGuide, setShowGuide] = useState(false)

    useEffect(() => {
        if (!sessionStorage.getItem(GUIDE_SEEN_KEY)) setShowGuide(true)
    }, [])

    useEffect(() => {
        if (!isOpen) return
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") setIsOpen(false)
        }
        window.addEventListener("keydown", onKeyDown)
        return () => window.removeEventListener("keydown", onKeyDown)
    }, [isOpen])

    const dismissGuide = () => {
        setShowGuide(false)
        sessionStorage.setItem(GUIDE_SEEN_KEY, "true")
    }

    const toggle = () => {
        dismissGuide()
        setIsOpen((open) => !open)
    }

    const openTheme = (themeId: string) => {
        setIsOpen(false)
        // Only navigate: the theme route sets the store itself.
        if (themeId !== theme) router.push(`/themes/${themeId}`)
    }

    const backToLanding = () => {
        setIsOpen(false)
        resetToLanding()
        router.push("/")
    }

    return (
        <div className="ts-root" data-skin={theme && SKINS.includes(theme) ? theme : undefined}>
            {isOpen && <div className="ts-backdrop" onClick={() => setIsOpen(false)} aria-hidden="true" />}

            {isOpen && (
                <div className="ts-panel" id="ts-panel" role="dialog" aria-label="Switch theme">
                    <div className="ts-head">
                        <h3 className="ts-title">Switch Theme</h3>
                        <button type="button" className="ts-home" onClick={backToLanding}>
                            <Home aria-hidden="true" />
                            Home
                        </button>
                        {/* On phones the list covers the round button, so it gets its own way to close. */}
                        <button type="button" className="ts-close" aria-label="Close" onClick={() => setIsOpen(false)}>
                            <X aria-hidden="true" />
                        </button>
                    </div>
                    <ul className="ts-list">
                        {themes.map((item) => (
                            <li key={item.id}>
                                <button
                                    type="button"
                                    className="ts-item"
                                    aria-current={item.id === theme ? "true" : undefined}
                                    onClick={() => openTheme(item.id)}
                                >
                                    <span className="ts-icon" aria-hidden="true">
                                        {item.icon}
                                    </span>
                                    <span className="ts-name">{item.name}</span>
                                    {item.id === theme && <span className="ts-active">Active</span>}
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            {showGuide && !isOpen && (
                <div className="ts-guide" role="status">
                    <h3>Change Your View</h3>
                    <p>Use this button to explore different portfolio themes.</p>
                    <button type="button" onClick={dismissGuide}>
                        Got it!
                    </button>
                </div>
            )}

            <button
                type="button"
                className="ts-toggle"
                aria-label="Switch Theme"
                aria-expanded={isOpen}
                aria-controls="ts-panel"
                onClick={toggle}
            >
                {isOpen ? <X aria-hidden="true" /> : <Palette aria-hidden="true" />}
            </button>
        </div>
    )
}
