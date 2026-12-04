"use client"

import dynamic from "next/dynamic"
import { usePortfolioStore } from "@/stores/portfolioStore"
import RetroPortfolio from "./themes/RetroPortfolio"
import NeumorphismPortfolio from "./themes/NeumorphismPortfolio"
import NeoBrutalistPortfolio from "./themes/NeoBrutalistPortfolio"
import ThemeSwitcher from "./ThemeSwitcher"
import ChatBubble from "./ChatBubble"
import JourneyManager from "@/components/storytelling/JourneyManager"
import { useRouter } from "next/navigation"

/** Arcade is its own chunk: its code and CSS are only downloaded when that theme is opened. */
const ArcadePortfolio = dynamic(() => import("./themes/arcade/ArcadePortfolio"), {
  ssr: false,
  loading: () => <div className="min-h-screen bg-[#CFEBFA]" />,
})

/** Glass is its own chunk too. The dark screen while it loads matches its wallpaper. */
const GlassPortfolio = dynamic(() => import("./themes/glass/GlassPortfolio"), {
  ssr: false,
  loading: () => <div className="min-h-screen bg-[#02030a]" />,
})

/** VS Code is its own chunk as well, with a loading screen in the editor's colour. */
const CodePortfolio = dynamic(() => import("./themes/code/CodePortfolio"), {
  ssr: false,
  loading: () => <div className="min-h-screen bg-[#1f1f1f]" />,
})

const TerminalPortfolio = dynamic(() => import("./themes/terminal/TerminalPortfolio"), {
  ssr: false,
  loading: () => <div className="min-h-screen bg-[#0a0a0a]" />,
})

/** Themes that bring their own theme list and "Ask AI" buttons, so the shared floating ones are left out. */
const THEMES_WITH_OWN_CONTROLS: readonly string[] = ["arcade", "glass", "code", "terminal"]

type PortfolioTheme = "retro" | "code" | "glass" | "terminal" | "neuro" | "brutal" | "arcade"

interface ThemePortfolioProps {
  /**
   * The theme named in the URL. The route is the source of truth: rendering from
   * it directly means the previously saved theme is never mounted first and then
   * swapped out, which used to make every theme load twice.
   */
  theme?: PortfolioTheme
  onBackToLanding: () => void
}

export default function ThemePortfolio({ theme }: ThemePortfolioProps) {
  const storedTheme = usePortfolioStore((state) => state.currentTheme)
  const currentTheme = theme ?? storedTheme
  const router = useRouter()

  const renderTheme = () => {
    switch (currentTheme) {
      case "retro":
        return <RetroPortfolio />
      case "code":
        return <CodePortfolio />
      case "glass":
        return <GlassPortfolio />
      case "terminal":
        return <TerminalPortfolio />
      case "neuro":
        return <NeumorphismPortfolio />
      case "brutal":
        return <NeoBrutalistPortfolio />
      case "arcade":
        return <ArcadePortfolio />
      default:
        return (
          <div className="min-h-screen flex items-center justify-center bg-gray-900 text-white">
            <div className="text-center">
              <h2 className="text-2xl font-bold mb-4">Theme Not Found</h2>
              <p className="text-gray-400 mb-6">The selected theme could not be loaded.</p>
              <button
                onClick={() => router.push("/")}
                className="px-6 py-3 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
              >
                Back to Landing
              </button>
            </div>
          </div>
        )
    }
  }

  return (
    <div className="relative">
      {renderTheme()}
      {!THEMES_WITH_OWN_CONTROLS.includes(currentTheme) && (
        <>
          <ThemeSwitcher theme={currentTheme} />
          <ChatBubble />
        </>
      )}
      <JourneyManager />
    </div>
  )
}
