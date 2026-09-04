"use client"

import { useMemo } from "react"
import * as THREE from "three"
import { createBrickTexture } from "./textures"

interface GroundProps {
  worldLengthScene: number
}

/** The brick-patterned ground plane, procedurally textured instead of stacked CSS bricks. */
export function Ground({ worldLengthScene }: GroundProps) {
  const texture = useMemo(() => {
    const tex = createBrickTexture()
    tex.repeat.set(worldLengthScene / 2, 60)
    return tex
  }, [worldLengthScene])

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[worldLengthScene / 2, 0, -60]} receiveShadow>
      <planeGeometry args={[worldLengthScene + 40, 200]} />
      <meshStandardMaterial map={texture} roughness={1} />
    </mesh>
  )
}
