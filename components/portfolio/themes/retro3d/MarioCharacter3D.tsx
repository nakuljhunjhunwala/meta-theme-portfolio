"use client"

import { useRef, useEffect } from "react"
import { useFrame } from "@react-three/fiber"
import * as THREE from "three"

interface MarioCharacter3DProps {
  x: number
  isWalking: boolean
  isJumping: boolean
  facingRight: boolean
  scale?: number
}

const CAP_RED = "#dc2626"
const SKIN = "#fed7aa"
const HAIR = "#92400e"
const SHIRT_RED = "#dc2626"
const OVERALLS_BLUE = "#2563eb"
const SHOE_BROWN = "#92400e"
const BUTTON_YELLOW = "#facc15"

const JUMP_DURATION_MS = 600
const JUMP_HEIGHT = 0.9

/** Blocky voxel-style Mario, animated with real depth instead of stacked pixel divs. */
export function MarioCharacter3D({ x, isWalking, isJumping, facingRight, scale = 1 }: MarioCharacter3DProps) {
  const group = useRef<THREE.Group>(null)
  const leftLeg = useRef<THREE.Mesh>(null)
  const rightLeg = useRef<THREE.Mesh>(null)
  const leftArm = useRef<THREE.Mesh>(null)
  const rightArm = useRef<THREE.Mesh>(null)
  const jumpStart = useRef<number | null>(null)

  useEffect(() => {
    if (isJumping) {
      jumpStart.current = performance.now()
    } else {
      jumpStart.current = null
    }
  }, [isJumping])

  useFrame((state) => {
    if (!group.current) return

    const t = state.clock.elapsedTime

    // Horizontal position + facing direction — the model's front faces +Z (the camera) by
    // default, so turn it to face along the walk direction (+X / -X) instead of always facing us.
    group.current.position.x = x
    const targetRotY = facingRight ? Math.PI / 2 : -Math.PI / 2
    group.current.rotation.y = THREE.MathUtils.lerp(group.current.rotation.y, targetRotY, 0.35)

    // Jump arc (parabolic-ish via sine) + squash/stretch
    let jumpY = 0
    let squash = 1
    if (jumpStart.current !== null) {
      const elapsed = performance.now() - jumpStart.current
      const jt = THREE.MathUtils.clamp(elapsed / JUMP_DURATION_MS, 0, 1)
      jumpY = Math.sin(jt * Math.PI) * JUMP_HEIGHT
      squash = 1 + Math.sin(jt * Math.PI) * 0.12
    }
    const idleBob = isWalking || jumpStart.current !== null ? 0 : Math.sin(t * 2) * 0.03
    group.current.position.y = jumpY + idleBob
    group.current.scale.set(scale / squash, scale * squash, scale / squash)

    // Walk cycle — continuous limb swing while walking, still on jump
    const walkSwing = isWalking ? Math.sin(t * 12) * 0.6 : 0
    if (leftLeg.current) leftLeg.current.rotation.x = walkSwing
    if (rightLeg.current) rightLeg.current.rotation.x = -walkSwing
    if (leftArm.current) leftArm.current.rotation.x = -walkSwing * 0.8
    if (rightArm.current) rightArm.current.rotation.x = walkSwing * 0.8
  })

  return (
    <group ref={group}>
      {/* Legs — depth matches width so the stance reads as chunky/voxel from any angle, not just front-on */}
      <mesh ref={leftLeg} position={[-0.13, 0.22, 0]}>
        <boxGeometry args={[0.18, 0.44, 0.22]} />
        <meshStandardMaterial color={OVERALLS_BLUE} />
      </mesh>
      <mesh ref={rightLeg} position={[0.13, 0.22, 0]}>
        <boxGeometry args={[0.18, 0.44, 0.22]} />
        <meshStandardMaterial color={OVERALLS_BLUE} />
      </mesh>
      {/* Shoes */}
      <mesh position={[-0.13, 0.02, 0.02]}>
        <boxGeometry args={[0.22, 0.12, 0.28]} />
        <meshStandardMaterial color={SHOE_BROWN} />
      </mesh>
      <mesh position={[0.13, 0.02, 0.02]}>
        <boxGeometry args={[0.22, 0.12, 0.28]} />
        <meshStandardMaterial color={SHOE_BROWN} />
      </mesh>

      {/* Torso / overalls */}
      <mesh position={[0, 0.66, 0]}>
        <boxGeometry args={[0.42, 0.34, 0.32]} />
        <meshStandardMaterial color={OVERALLS_BLUE} />
      </mesh>
      {/* Shirt sleeves peeking above overalls */}
      <mesh position={[0, 0.82, 0]}>
        <boxGeometry args={[0.46, 0.1, 0.34]} />
        <meshStandardMaterial color={SHIRT_RED} />
      </mesh>
      {/* Overall buttons */}
      <mesh position={[-0.1, 0.72, 0.17]}>
        <boxGeometry args={[0.05, 0.05, 0.02]} />
        <meshStandardMaterial color={BUTTON_YELLOW} emissive={BUTTON_YELLOW} emissiveIntensity={0.4} />
      </mesh>
      <mesh position={[0.1, 0.72, 0.17]}>
        <boxGeometry args={[0.05, 0.05, 0.02]} />
        <meshStandardMaterial color={BUTTON_YELLOW} emissive={BUTTON_YELLOW} emissiveIntensity={0.4} />
      </mesh>

      {/* Arms */}
      <mesh ref={leftArm} position={[-0.3, 0.7, 0]}>
        <boxGeometry args={[0.16, 0.32, 0.2]} />
        <meshStandardMaterial color={SKIN} />
      </mesh>
      <mesh ref={rightArm} position={[0.3, 0.7, 0]}>
        <boxGeometry args={[0.16, 0.32, 0.2]} />
        <meshStandardMaterial color={SKIN} />
      </mesh>

      {/* Head group — near-cube proportions so the silhouette holds up from the side/back too */}
      <group position={[0, 1.02, 0]}>
        {/* Face */}
        <mesh>
          <boxGeometry args={[0.34, 0.32, 0.32]} />
          <meshStandardMaterial color={SKIN} />
        </mesh>
        {/* Mustache */}
        <mesh position={[0, -0.06, 0.17]}>
          <boxGeometry args={[0.24, 0.06, 0.04]} />
          <meshStandardMaterial color={HAIR} />
        </mesh>
        {/* Sideburns — read as hair from the side/back where the mustache isn't visible */}
        <mesh position={[-0.18, -0.02, 0]}>
          <boxGeometry args={[0.02, 0.1, 0.14]} />
          <meshStandardMaterial color={HAIR} />
        </mesh>
        <mesh position={[0.18, -0.02, 0]}>
          <boxGeometry args={[0.02, 0.1, 0.14]} />
          <meshStandardMaterial color={HAIR} />
        </mesh>
        {/* Cap brim */}
        <mesh position={[0, 0.1, 0.21]}>
          <boxGeometry args={[0.3, 0.05, 0.16]} />
          <meshStandardMaterial color={CAP_RED} />
        </mesh>
        {/* Cap top */}
        <mesh position={[0, 0.19, 0]}>
          <boxGeometry args={[0.38, 0.18, 0.38]} />
          <meshStandardMaterial color={CAP_RED} />
        </mesh>
        {/* Cap emblem */}
        <mesh position={[0, 0.19, 0.19]}>
          <boxGeometry args={[0.12, 0.12, 0.02]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>
      </group>

      {/* Contact shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0.02]}>
        <circleGeometry args={[0.28, 16]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.25} />
      </mesh>
    </group>
  )
}
