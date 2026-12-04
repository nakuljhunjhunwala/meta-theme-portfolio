export interface GameState {
  score: number
  level: number
  lives: number
  coins: number
  achievements: string[]
  currentGame: string | null
}

/** Props shared by every Retro section that can award score, coins and achievements. */
export interface RetroSectionProps {
  addScore: (points: number, playSound_?: boolean) => void
  addCoins: (coins: number) => void
  unlockAchievement: (achievement: string) => void
}
