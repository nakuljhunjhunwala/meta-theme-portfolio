"use client"

import { useRef } from "react"
import { useFrame } from "@react-three/fiber"
import * as THREE from "three"
import { LAYER_Z } from "./worldLayout"

interface TimelineMarker3DProps {
  x: number
  type: "experience" | "education"
  visited: boolean
  isCurrent: boolean
}

function Castle({ visited, isCurrent }: { visited: boolean; isCurrent: boolean }) {
  const flag = useRef<THREE.Mesh>(null)
  const star = useRef<THREE.Group>(null)

  useFrame((state) => {
    if (flag.current) {
      flag.current.rotation.y = Math.sin(state.clock.elapsedTime * 3) * 0.3
    }
    if (star.current) {
      star.current.rotation.y = state.clock.elapsedTime * 1.5
      star.current.position.y = 2.9 + Math.sin(state.clock.elapsedTime * 2) * 0.08
    }
  })

  const wallColor = isCurrent ? "#9ca3af" : "#6b7280"
  const glow = isCurrent ? 0.35 : 0

  return (
    <group>
      {/* Base */}
      <mesh position={[0, 0.9, 0]}>
        <boxGeometry args={[1.6, 1.8, 1.2]} />
        <meshStandardMaterial color={wallColor} emissive={wallColor} emissiveIntensity={glow} />
      </mesh>
      {/* Towers */}
      {[-0.65, 0, 0.65].map((tx, i) => (
        <mesh key={i} position={[tx, 1.9, 0]}>
          <boxGeometry args={[0.32, 0.5, 0.32]} />
          <meshStandardMaterial color="#4b5563" />
        </mesh>
      ))}
      {/* Gate */}
      <mesh position={[0, 0.5, 0.61]}>
        <boxGeometry args={[0.55, 0.9, 0.05]} />
        <meshStandardMaterial color="#111827" />
      </mesh>
      {/* Windows */}
      <mesh position={[-0.5, 1.1, 0.61]}>
        <boxGeometry args={[0.16, 0.16, 0.04]} />
        <meshStandardMaterial color="#facc15" emissive="#facc15" emissiveIntensity={0.6} />
      </mesh>
      <mesh position={[0.5, 1.1, 0.61]}>
        <boxGeometry args={[0.16, 0.16, 0.04]} />
        <meshStandardMaterial color="#facc15" emissive="#facc15" emissiveIntensity={0.6} />
      </mesh>
      {/* Flagpole + flag */}
      <mesh position={[0, 2.5, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 0.6, 6]} />
        <meshStandardMaterial color="#a16207" />
      </mesh>
      <mesh ref={flag} position={[0.22, 2.7, 0]}>
        <boxGeometry args={[0.4, 0.28, 0.02]} />
        <meshStandardMaterial color="#ef4444" side={THREE.DoubleSide} />
      </mesh>
      {visited && (
        <group ref={star} position={[0.9, 2.9, 0]}>
          <mesh>
            <octahedronGeometry args={[0.18, 0]} />
            <meshStandardMaterial color="#fde047" emissive="#facc15" emissiveIntensity={0.8} />
          </mesh>
        </group>
      )}
    </group>
  )
}

function WarpPipe({ visited, isCurrent }: { visited: boolean; isCurrent: boolean }) {
  const group = useRef<THREE.Group>(null)
  const star = useRef<THREE.Group>(null)

  useFrame((state) => {
    if (group.current) {
      group.current.position.y = Math.sin(state.clock.elapsedTime * 2) * 0.05
    }
    if (star.current) {
      star.current.rotation.y = state.clock.elapsedTime * 1.5
      star.current.position.y = 2.2 + Math.sin(state.clock.elapsedTime * 2) * 0.08
    }
  })

  const pipeColor = isCurrent ? "#22c55e" : "#16a34a"

  return (
    <group ref={group}>
      <mesh position={[0, 1, 0]}>
        <cylinderGeometry args={[0.55, 0.55, 2, 14]} />
        <meshStandardMaterial color={pipeColor} />
      </mesh>
      <mesh position={[0, 1.95, 0]}>
        <cylinderGeometry args={[0.68, 0.68, 0.3, 14]} />
        <meshStandardMaterial color="#15803d" />
      </mesh>
      <mesh position={[0, 1.95, 0]}>
        <cylinderGeometry args={[0.5, 0.5, 0.32, 14]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      {visited && (
        <group ref={star} position={[0.75, 2.2, 0]}>
          <mesh>
            <octahedronGeometry args={[0.18, 0]} />
            <meshStandardMaterial color="#fde047" emissive="#facc15" emissiveIntensity={0.8} />
          </mesh>
        </group>
      )}
    </group>
  )
}

/** A single career/education timeline landmark — a castle for experience, a warp pipe for education. */
export function TimelineMarker3D({ x, type, visited, isCurrent }: TimelineMarker3DProps) {
  return (
    <group position={[x, 0, LAYER_Z.interactive]}>
      {type === "experience" ? (
        <Castle visited={visited} isCurrent={isCurrent} />
      ) : (
        <WarpPipe visited={visited} isCurrent={isCurrent} />
      )}
    </group>
  )
}
