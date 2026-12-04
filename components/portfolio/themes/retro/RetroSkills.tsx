"use client"

import { memo, useEffect } from "react"
import { motion } from "framer-motion"
import { Star, Zap } from "lucide-react"
import { technicalSkills } from "@/constants/portfolio"
import type { RetroSectionProps } from "./types"

function RetroSkillsSection({ addScore, addCoins, unlockAchievement }: RetroSectionProps) {
  useEffect(() => {
    unlockAchievement("Skills Master")
  }, [unlockAchievement])

  const skillCategories = ["frontend", "backend", "database", "cloud", "devops"] as const
  const categoryColors = {
    frontend: "bg-blue-500",
    backend: "bg-red-500",
    database: "bg-green-500",
    cloud: "bg-purple-500",
    devops: "bg-orange-500",
  }

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="retro-heading text-base sm:text-2xl text-yellow-400 mb-4">🌟 SKILL TREE</h2>
        <div className="text-white text-sm sm:text-base">Select a skill category to power up!</div>
      </div>

      <div className="space-y-6">
        {skillCategories.map((category, categoryIndex) => {
          const categorySkills = technicalSkills.filter((skill) => skill.category === category)
          return (
            <motion.div
              key={categoryIndex}
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: categoryIndex * 0.2 }}
              className="bg-black/80 border-4 border-yellow-400 rounded-lg p-3 sm:p-6 shadow-lg"
            >
              <h3 className="text-lg sm:text-2xl font-bold text-yellow-400 mb-4 flex items-center capitalize">
                <Zap className="w-4 h-4 sm:w-6 sm:h-6 mr-2" />
                {category.toUpperCase()} POWERS
              </h3>

              <div className="grid grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-4">
                {categorySkills.map((skill, skillIndex) => (
                  <motion.button
                    key={skillIndex}
                    initial={{ opacity: 0, scale: 0 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.5 + skillIndex * 0.1 }}
                    onClick={() => {
                      addScore(20, true) // Sound for skill category click
                      addCoins(2)
                    }}
                    className={`${categoryColors[category]} border-4 border-black rounded-lg p-2 sm:p-3 hover:brightness-110 active:brightness-90 transition-all transform hover:scale-105 active:scale-95 shadow-lg`}
                  >
                    <div className="text-white font-bold mb-1 sm:mb-2 text-xs sm:text-base break-words">{skill.name}</div>
                    <div className="flex justify-center space-x-0.5 sm:space-x-1 mb-1 sm:mb-2">
                      {[...Array(5)].map((_, starIndex) => (
                        <Star
                          key={starIndex}
                          className={`w-3 h-3 sm:w-4 sm:h-4 ${starIndex < Math.floor(skill.proficiency / 20)
                              ? "text-yellow-400 fill-current"
                              : "text-gray-600"
                            }`}
                        />
                      ))}
                    </div>
                    <div className="text-[10px] sm:text-xs text-yellow-400 font-bold">
                      LEVEL {Math.floor(skill.proficiency / 20)}/5
                    </div>
                    <div className="text-[10px] sm:text-xs text-white mt-0.5 sm:mt-1">{skill.yearsExperience} YRS EXP</div>
                  </motion.button>
                ))}
              </div>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}

export default memo(RetroSkillsSection)
