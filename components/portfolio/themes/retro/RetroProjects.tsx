"use client"

import { memo, useEffect } from "react"
import { motion } from "framer-motion"
import { Coins, Star } from "lucide-react"
import { projects } from "@/constants/portfolio"
import type { RetroSectionProps } from "./types"

function RetroProjectsSection({ addScore, addCoins, unlockAchievement }: RetroSectionProps) {
  useEffect(() => {
    unlockAchievement("Quest Master")
  }, [unlockAchievement])

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="retro-heading text-base sm:text-2xl text-yellow-400 mb-4">🏆 COMPLETED QUESTS</h2>
        <div className="text-white text-sm sm:text-base">Click on any quest to view details and earn rewards!</div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-6">
        {projects
          .filter((p) => p.featured)
          .map((project, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.2 }}
              className="bg-black/80 border-4 border-green-400 rounded-lg p-3 sm:p-6 hover:border-yellow-400 transition-all cursor-pointer transform hover:scale-105 active:scale-95 shadow-lg"
              onClick={() => {
                addScore(50, true) // Sound for project click
                addCoins(10)
                unlockAchievement(`${project.title} Explorer`)
              }}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base sm:text-xl font-bold text-yellow-400">{project.title.toUpperCase()}</h3>
                <div className="text-xl sm:text-2xl">🏆</div>
              </div>

              <p className="text-white text-xs sm:text-sm mb-4 leading-relaxed">{project.description.summary}</p>

              <div className="space-y-2 mb-4">
                <div className="text-yellow-400 text-xs sm:text-sm font-bold">TECHNOLOGIES USED:</div>
                <div className="flex flex-wrap gap-1 sm:gap-2">
                  {project.techStack.slice(0, 4).map((tech, techIndex) => (
                    <span
                      key={techIndex}
                      className="px-1 sm:px-2 py-1 bg-blue-500 border-2 border-black rounded text-xs text-white font-bold"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-2 mb-4">
                <div className="text-yellow-400 text-xs sm:text-sm font-bold">QUEST REWARDS:</div>
                <div className="flex items-center space-x-2 sm:space-x-4">
                  <div className="flex items-center space-x-1">
                    <Coins className="w-3 h-3 sm:w-4 sm:h-4 text-yellow-400" />
                    <span className="text-white text-xs sm:text-sm">+50 COINS</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <Star className="w-3 h-3 sm:w-4 sm:h-4 text-yellow-400 fill-current" />
                    <span className="text-white text-xs sm:text-sm">+100 XP</span>
                  </div>
                </div>
              </div>

              <div className="flex space-x-2">
                {project.links.live && (
                  <a
                    href={project.links.live}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 bg-yellow-400 text-black px-3 py-2 min-h-[44px] rounded font-bold hover:bg-yellow-300 active:bg-yellow-500 transition-colors text-center border-2 border-black"
                    onClick={(e) => e.stopPropagation()}
                  >
                    🎮 PLAY DEMO
                  </a>
                )}
                {project.links.github && (
                  <a
                    href={project.links.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 bg-green-500 text-white px-3 py-2 min-h-[44px] rounded font-bold hover:bg-green-400 active:bg-green-600 transition-colors text-center border-2 border-black"
                    onClick={(e) => e.stopPropagation()}
                  >
                    📝 VIEW CODE
                  </a>
                )}
              </div>
            </motion.div>
          ))}
      </div>
    </div>
  )
}

export default memo(RetroProjectsSection)
