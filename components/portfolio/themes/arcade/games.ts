import { lazy, type ComponentType, type LazyExoticComponent } from "react"

export type GameId = "trail" | "grid" | "rally" | "wall" | "dash"

/** A game that opens in the dialog (every game except Byte Trail, which runs on the console). */
export type DialogGameId = Exclude<GameId, "trail">

export interface ArcadeGame {
  id: GameId
  name: string
  /** Colour of this game's NJ·POCKET console. */
  hue: string
  description: string
  /** 8x8 title-card art: "a" is ink, "b" is the accent, "." is empty. */
  art: readonly string[]
}

export const ARCADE_GAMES: readonly ArcadeGame[] = [
  {
    id: "trail",
    name: "BYTE TRAIL",
    hue: "#5AA9E6",
    description: "Steer the trail, eat the bits, do not hit the walls or yourself.",
    art: ["........", "..aaaa..", "..a.....", "..aaaa..", ".....a..", "..aaaa..", "......b.", "........"],
  },
  {
    id: "grid",
    name: "GRID DUEL",
    hue: "#F2B632",
    description: "Three in a row against the machine.",
    art: ["..a..a..", "..a..a..", "aaaaaaaa", "..a..a..", "..a.bb..", "aaaaaaaa", "..a..a..", "..a..a.."],
  },
  {
    id: "rally",
    name: "PADDLE RALLY",
    hue: "#4DB37A",
    description: "Two paddles, one ball. Keep the rally going and outscore the machine.",
    art: ["........", "a.......", "a......a", "a..b...a", ".......a", "........", "........", "........"],
  },
  {
    id: "wall",
    name: "WALL BREAK",
    hue: "#E8635A",
    description: "Clear the wall one brick at a time.",
    art: ["aaaaaaaa", "a.aa.aaa", "aaaaaaaa", "........", "....b...", "........", "..aaaa..", "........"],
  },
  {
    id: "dash",
    name: "LANE DASH",
    hue: "#9B8CE8",
    description: "Switch lanes and dodge the traffic.",
    art: ["a..a..a.", "a.....a.", "a..a..a.", "a.bb..a.", "a.bba.a.", "a.....a.", "a..a..a.", "a.....a."],
  },
]

export const gameById = (id: GameId): ArcadeGame => ARCADE_GAMES.find((game) => game.id === id) ?? ARCADE_GAMES[0]

/** Each dialog game is its own chunk, downloaded only when that game is opened. */
export const DIALOG_GAMES: Readonly<Record<DialogGameId, LazyExoticComponent<ComponentType>>> = {
  grid: lazy(() => import("../../games/TicTacToe")),
  rally: lazy(() => import("../../games/Pong")),
  wall: lazy(() => import("../../games/Breakout")),
  dash: lazy(() => import("../../games/RoadRush")),
}
