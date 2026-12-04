"use client"

export interface MiniMapLocation {
  id: string
  type: "experience" | "education" | "finale"
  worldX: number
  title: string
}

interface JourneyMiniMapProps {
  worldWidth: number
  playerWorldX: number
  locations: MiniMapLocation[]
  visitedLocations: string[]
  isMobile: boolean
}

const DOT_COLORS: Record<MiniMapLocation["type"], string> = {
  experience: "#ef4444",
  education: "#22c55e",
  finale: "#38bdf8",
}

/** A compact "level map" overlay so it's obvious the timeline is a bounded line you can walk both ways along. */
export function JourneyMiniMap({ worldWidth, playerWorldX, locations, visitedLocations, isMobile }: JourneyMiniMapProps) {
  const toPercent = (worldX: number) => Math.min(100, Math.max(0, (worldX / worldWidth) * 100))
  const playerPct = toPercent(playerWorldX)

  return (
    <div
      className="absolute left-1/2 -translate-x-1/2 z-40 flex items-center gap-1.5 sm:gap-2"
      style={{ top: isMobile ? 84 : 104 }}
    >
      <span className="text-yellow-400 text-xs sm:text-sm leading-none select-none">◄</span>
      <div
        className="relative bg-black/70 border border-yellow-400/70 rounded-full"
        style={{ width: isMobile ? 150 : 260, height: isMobile ? 8 : 10 }}
      >
        {/* Traveled trail */}
        <div
          className="absolute left-0 top-0 h-full bg-yellow-400/40 rounded-full"
          style={{ width: `${playerPct}%`, transition: "width 0.15s linear" }}
        />

        {/* Timeline landmark dots */}
        {locations.map((location) => {
          const visited = visitedLocations.includes(location.id)
          return (
            <div
              key={location.id}
              title={location.title}
              className="absolute top-1/2 rounded-full border"
              style={{
                left: `${toPercent(location.worldX)}%`,
                width: isMobile ? 6 : 8,
                height: isMobile ? 6 : 8,
                transform: "translate(-50%, -50%)",
                backgroundColor: visited ? "#facc15" : DOT_COLORS[location.type],
                borderColor: visited ? "#fde047" : "rgba(255,255,255,0.6)",
              }}
            />
          )
        })}

        {/* Player marker */}
        <div
          className="absolute top-1/2 bg-white rounded-full border-2 border-yellow-400 shadow"
          style={{
            left: `${playerPct}%`,
            width: isMobile ? 10 : 12,
            height: isMobile ? 10 : 12,
            transform: "translate(-50%, -50%)",
            transition: "left 0.15s linear",
          }}
        />
      </div>
      <span className="text-yellow-400 text-xs sm:text-sm leading-none select-none">►</span>
    </div>
  )
}
