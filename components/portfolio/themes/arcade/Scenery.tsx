import { PixelRects } from "./PixelArt"

/* Pixel scenery shared by the hero and the quieter backdrop behind the sections. All of it is static SVG. */

const SCENE_WIDTH = 400
const SCENE_HEIGHT = 60

/** One cloud is four stacked blocks: [x, y, width, height]. */
const CLOUD_BLOCKS = [
  [8, 0, 22, 6],
  [2, 6, 36, 6],
  [0, 12, 42, 6],
  [26, -4, 10, 4],
] as const

export interface CloudSpec {
  x: number
  y: number
  scale: number
}

export const HERO_CLOUDS: readonly CloudSpec[] = [
  { x: 262, y: 4, scale: 0.9 },
  { x: 346, y: 30, scale: 0.6 },
  { x: 214, y: 34, scale: 0.45 },
]

export const BACKDROP_CLOUDS: readonly CloudSpec[] = [
  { x: 6, y: 10, scale: 0.8 },
  { x: 352, y: 4, scale: 0.9 },
  { x: 300, y: 44, scale: 0.45 },
  { x: 70, y: 46, scale: 0.4 },
]

interface CloudsProps {
  className: string
  clouds: readonly CloudSpec[]
}

export function Clouds({ className, clouds }: CloudsProps) {
  return (
    <svg className={className} viewBox={`0 0 ${SCENE_WIDTH} ${SCENE_HEIGHT}`} preserveAspectRatio="xMidYMin slice">
      {clouds.flatMap((cloud, index) =>
        CLOUD_BLOCKS.map(([x, y, width, height], block) => (
          <rect
            key={`${index}-${block}`}
            x={cloud.x + x * cloud.scale}
            y={cloud.y + y * cloud.scale}
            width={width * cloud.scale}
            height={height * cloud.scale}
            fill="#fff"
          />
        )),
      )}
    </svg>
  )
}

/** Two rolling ridges built from 4-unit columns whose heights snap to 3 units, so they read as pixels. */
const COLUMN_WIDTH = 4
const snap = (height: number): number => Math.round(height / 3) * 3
const HILL_COLUMNS = Array.from({ length: SCENE_WIDTH / COLUMN_WIDTH }, (_, index) => {
  const x = index * COLUMN_WIDTH
  return {
    x,
    far: snap(24 + 13 * Math.sin(x / 41) + 7 * Math.sin(x / 15 + 1)),
    near: snap(13 + 8 * Math.sin(x / 29 + 2) + 4 * Math.sin(x / 11)),
  }
})

interface HillsProps {
  className: string
  farColor: string
  nearColor: string
}

export function Hills({ className, farColor, nearColor }: HillsProps) {
  return (
    <svg className={className} viewBox={`0 0 ${SCENE_WIDTH} ${SCENE_HEIGHT}`} preserveAspectRatio="none">
      {HILL_COLUMNS.map(({ x, far }) => (
        <rect key={`far-${x}`} x={x} y={SCENE_HEIGHT - far} width={COLUMN_WIDTH + 0.2} height={far} fill={farColor} />
      ))}
      {HILL_COLUMNS.map(({ x, near }) => (
        <rect key={`near-${x}`} x={x} y={SCENE_HEIGHT - near} width={COLUMN_WIDTH + 0.2} height={near} fill={nearColor} />
      ))}
    </svg>
  )
}

const TREE_ROWS = ["...a...", "..aaa..", "..aba..", ".aaaaa.", ".abaaa.", "aaaaaaa", "aabaaba", "...t...", "...t..."]
const TREE_PALETTE = { a: "#3E9566", b: "#63BA85", t: "#7A5A3A" }
/** Where each tree stands (percent from the left) and how tall it is in pixels. */
const TREES = [
  { left: 4, height: 72 },
  { left: 10, height: 45 },
  { left: 58, height: 54 },
  { left: 64, height: 81 },
  { left: 70, height: 45 },
]

export function Trees() {
  return (
    <div className="arc-trees">
      {TREES.map((tree) => (
        <svg key={tree.left} viewBox="0 0 7 9" style={{ left: `${tree.left}%`, height: tree.height }}>
          <PixelRects rows={TREE_ROWS} palette={TREE_PALETTE} />
        </svg>
      ))}
    </div>
  )
}

/** The faint, never-animated scene behind the sections. */
export function Backdrop() {
  return (
    <div className="arc-bg" aria-hidden="true">
      <Clouds className="arc-bg-clouds" clouds={BACKDROP_CLOUDS} />
      <Hills className="arc-bg-hills" farColor="#D2ECDC" nearColor="#C3E5D0" />
      <i className="arc-bg-edge" />
    </div>
  )
}
