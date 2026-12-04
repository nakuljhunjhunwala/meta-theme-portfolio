import { lazy, type ComponentType, type LazyExoticComponent } from "react"

export interface RetroGameInfo {
  id: string
  name: string
  description: string
  icon: string
  color: string
  /** Hex of `color`, used to paint this game's handheld console. */
  shell: string
}

/** Cards shown in the games section, in display order. */
export const RETRO_GAMES: readonly RetroGameInfo[] = [
  { id: "Tic-Tac-Toe", name: "Tic-Tac-Toe", description: "The classic game of X's and O's.", icon: "❌⭕", color: "bg-green-500", shell: "#22c55e" },
  { id: "Pong", name: "Pong", description: "The original arcade classic.", icon: "🏓", color: "bg-blue-500", shell: "#3b82f6" },
  { id: "Breakout", name: "Breakout", description: "Break the bricks to win.", icon: "🧱", color: "bg-red-500", shell: "#ef4444" },
  { id: "Snake", name: "Snake", description: "Eat apples and grow longer!", icon: "🐍", color: "bg-purple-500", shell: "#a855f7" },
  { id: "Tetris", name: "Tetris", description: "Clear lines with falling blocks.", icon: "🔷", color: "bg-indigo-500", shell: "#6366f1" },
  { id: "Space-Invaders", name: "Space Invaders", description: "Defend Earth from aliens!", icon: "🛸", color: "bg-cyan-500", shell: "#06b6d4" },
  { id: "Flappy-Bird", name: "Flappy Bird", description: "Fly through the pipes!", icon: "🐦", color: "bg-yellow-500", shell: "#eab308" },
  { id: "Dino-Game", name: "Dino Runner", description: "Jump over obstacles!", icon: "🦕", color: "bg-orange-500", shell: "#f97316" },
  { id: "Road-Rush", name: "Road Rush", description: "Dodge traffic, collect coins!", icon: "🚗", color: "bg-rose-600", shell: "#e11d48" },
]

/** Each game is its own chunk, downloaded only when that game is opened. */
export const RETRO_GAME_COMPONENTS: Readonly<Record<string, LazyExoticComponent<ComponentType>>> = {
  "Tic-Tac-Toe": lazy(() => import("../../games/TicTacToe")),
  Pong: lazy(() => import("../../games/Pong")),
  Breakout: lazy(() => import("../../games/Breakout")),
  Snake: lazy(() => import("../../games/Snake")),
  Tetris: lazy(() => import("../../games/Tetris")),
  "Space-Invaders": lazy(() => import("../../games/SpaceInvaders")),
  "Flappy-Bird": lazy(() => import("../../games/FlappyBird")),
  "Dino-Game": lazy(() => import("../../games/DinoGame")),
  "Road-Rush": lazy(() => import("../../games/RoadRush")),
}
