"use client"

import { memo, useEffect, useState } from "react"
import { motion } from "framer-motion"
import { personalInfo } from "@/constants/portfolio"
import type { RetroSectionProps } from "./types"

const SKILL_METERS = [
  { title: "FRONTEND MASTERY", level: 95, color: "bg-blue-500" },
  { title: "BACKEND POWER", level: 90, color: "bg-red-500" },
  { title: "CLOUD SKILLS", level: 85, color: "bg-purple-500" },
] as const

function RetroAboutSection({ addScore, addCoins, unlockAchievement }: RetroSectionProps) {
  // The full bio is a wall of text on a phone, so it starts folded there.
  const [bioOpen, setBioOpen] = useState(false)

  useEffect(() => {
    unlockAchievement("About Explorer")
  }, [unlockAchievement])

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="retro-heading text-base sm:text-2xl text-yellow-400 mb-4">🏰 PLAYER PROFILE</h2>
        <div className="text-white text-sm sm:text-base">Loading character data...</div>
      </div>

      <motion.div
        initial={{ opacity: 0, x: -50 }}
        animate={{ opacity: 1, x: 0 }}
        className="bg-black/80 border-4 border-green-400 rounded-lg p-3 sm:p-6 shadow-lg"
      >
        <h3 className="retro-heading text-xs sm:text-sm text-yellow-400 mb-4">📜 CHARACTER BIO</h3>
        <p
          id="retro-bio"
          className={`text-white leading-relaxed text-sm sm:text-base sm:mb-4 ${bioOpen ? "" : "line-clamp-5 sm:line-clamp-none"}`}
        >
          {personalInfo.bio.detailed}
        </p>
        <button
          type="button"
          onClick={() => setBioOpen((open) => !open)}
          aria-expanded={bioOpen}
          aria-controls="retro-bio"
          className="sm:hidden mt-2 mb-4 text-yellow-400 text-xs font-bold underline underline-offset-4"
        >
          {bioOpen ? "▲ SHOW LESS" : "▼ READ MORE"}
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="flex justify-between gap-4 text-sm sm:text-base">
              <span className="text-yellow-400">LOCATION:</span>
              <span className="text-white text-right">{personalInfo.location}</span>
            </div>
            <div className="flex justify-between gap-4 text-sm sm:text-base">
              <span className="text-yellow-400">STATUS:</span>
              <span className="text-green-400">{personalInfo.availability.status.toUpperCase()}</span>
            </div>
            <div className="flex justify-between gap-4 text-sm sm:text-base">
              <span className="text-yellow-400">CLASS:</span>
              <span className="text-white">FULL STACK DEVELOPER</span>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between gap-4 text-sm sm:text-base">
              <span className="text-yellow-400">LEVEL:</span>
              <span className="text-white">SENIOR</span>
            </div>
            <div className="flex justify-between gap-4 text-sm sm:text-base">
              <span className="text-yellow-400">SPECIALTY:</span>
              <span className="text-white">WEB APPLICATIONS</span>
            </div>
            <div className="flex justify-between gap-4 text-sm sm:text-base">
              <span className="text-yellow-400">LANGUAGES:</span>
              <span className="text-white">{personalInfo.languages.length}</span>
            </div>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {SKILL_METERS.map((skill, index) => (
          <motion.button
            key={skill.title}
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.2 }}
            onClick={() => {
              addScore(15, true) // Sound for skill click
              addCoins(3)
            }}
            className={`${skill.color} border-4 border-black rounded-lg p-3 sm:p-4 hover:brightness-110 active:brightness-90 transition-all transform hover:scale-105 active:scale-95 shadow-lg`}
          >
            <div className="text-sm sm:text-lg font-bold text-yellow-400 mb-2">{skill.title}</div>
            <div className="retro-meter w-full mb-2">
              {/* Revealed with clip-path, so the bar fills without any layout work */}
              <motion.div
                initial={{ clipPath: "inset(0 100% 0 0)" }}
                animate={{ clipPath: `inset(0 ${100 - skill.level}% 0 0)` }}
                transition={{ delay: 0.5 + index * 0.2, duration: 1, ease: "linear" }}
                className="retro-meter-fill"
              />
            </div>
            <div className="text-white text-xs sm:text-sm font-bold">{skill.level}%</div>
          </motion.button>
        ))}
      </div>
    </div>
  )
}

export default memo(RetroAboutSection)
