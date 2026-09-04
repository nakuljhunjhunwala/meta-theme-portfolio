"use client"

import { Canvas } from "@react-three/fiber"
import { MarioCharacter3D } from "./MarioCharacter3D"
import { CameraRig } from "./CameraRig"
import { SceneryElements } from "./SceneryElements"
import { TimelineMarker3D } from "./TimelineMarker3D"
import { Ground } from "./Ground"
import { LAYER_Z, worldXToScene } from "./worldLayout"

export interface TimelineLocationLite {
  id: string
  type: "experience" | "education"
  worldX: number
}

interface RetroScene3DProps {
  worldWidth: number
  marioWorldX: number
  isWalking: boolean
  isJumping: boolean
  facingRight: boolean
  timelineLocations: TimelineLocationLite[]
  visitedLocations: string[]
  currentLocationId?: string | null
  isDesktop: boolean
}

/** The Three.js "world" for the Retro theme's Mario's Journey scene — sky, ground, parallax scenery, timeline landmarks and the character. Rendered behind the existing DOM HUD/nav/modals. The camera follows Mario directly (rather than replicating the old CSS pixel-offset math) so it always stays centered on him regardless of viewport size. */
export function RetroScene3D({
  worldWidth,
  marioWorldX,
  isWalking,
  isJumping,
  facingRight,
  timelineLocations,
  visitedLocations,
  currentLocationId,
  isDesktop,
}: RetroScene3DProps) {
  const marioX = worldXToScene(marioWorldX)
  const worldLengthScene = worldXToScene(worldWidth)

  return (
    <Canvas
      dpr={[1, isDesktop ? 2 : 1.4]}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      camera={{ position: [marioX, 3.4, 10.5], fov: 50, near: 0.1, far: 400 }}
      style={{ width: "100%", height: "100%" }}
    >
      <color attach="background" args={["#5fa8f0"]} />
      <fog attach="fog" args={["#5fa8f0", 22, 55]} />
      <ambientLight intensity={0.7} />
      <hemisphereLight args={["#bfe3fb", "#2f6b2f", 0.55]} />
      <directionalLight position={[10, 15, 8]} intensity={1.1} color="#fff4e0" />

      <Ground worldLengthScene={worldLengthScene} />
      <SceneryElements />

      {timelineLocations.map((location) => (
        <TimelineMarker3D
          key={location.id}
          x={worldXToScene(location.worldX)}
          type={location.type}
          visited={visitedLocations.includes(location.id)}
          isCurrent={currentLocationId === location.id}
        />
      ))}

      <group position={[0, 0, LAYER_Z.character]}>
        <MarioCharacter3D x={marioX} isWalking={isWalking} isJumping={isJumping} facingRight={facingRight} />
      </group>

      <CameraRig targetX={marioX} isJumping={isJumping} isWalking={isWalking} isDesktop={isDesktop} />
    </Canvas>
  )
}

export default RetroScene3D
