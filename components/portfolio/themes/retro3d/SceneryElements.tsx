"use client"

import { useRef } from "react"
import { useFrame } from "@react-three/fiber"
import * as THREE from "three"
import { CLOUD_X, DECOR_PIPE_X, HILL_FAR_X, HILL_NEAR_X, LAYER_Z, QUESTION_BLOCK_X, worldXToScene } from "./worldLayout"

function Cloud({ x, index }: { x: number; index: number }) {
  const group = useRef<THREE.Group>(null)
  const baseY = 6 + (index % 3) * 2.2

  useFrame((state) => {
    if (!group.current) return
    group.current.position.y = baseY + Math.sin(state.clock.elapsedTime * 0.4 + index) * 0.15
  })

  return (
    <group ref={group} position={[x, baseY, LAYER_Z.clouds]}>
      {[
        [0, 0, 0, 1.1],
        [-0.9, 0.1, 0.1, 0.75],
        [0.9, 0.1, -0.1, 0.75],
        [-0.4, 0.55, 0, 0.65],
        [0.5, 0.5, 0.1, 0.6],
      ].map(([px, py, pz, r], i) => (
        <mesh key={i} position={[px, py, pz]}>
          <sphereGeometry args={[r, 10, 8]} />
          <meshStandardMaterial color="#ffffff" roughness={1} />
        </mesh>
      ))}
    </group>
  )
}

function Hill({ x, near }: { x: number; near: boolean }) {
  const radius = near ? 3.2 : 2.4
  const color = near ? "#22a83f" : "#7cc99a"
  return (
    <mesh position={[x, 0, near ? LAYER_Z.hillsNear : LAYER_Z.hillsFar]} scale={[1, 0.55, 1]}>
      <sphereGeometry args={[radius, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <meshStandardMaterial color={color} roughness={0.9} />
    </mesh>
  )
}

function QuestionBlock({ x, index }: { x: number; index: number }) {
  const mesh = useRef<THREE.Mesh>(null)
  useFrame((state) => {
    if (!mesh.current) return
    mesh.current.position.y = 3 + Math.sin(state.clock.elapsedTime * 1.6 + index) * 0.12
    mesh.current.rotation.y += 0.006
  })
  return (
    <mesh ref={mesh} position={[x, 3, LAYER_Z.interactive]}>
      <boxGeometry args={[0.5, 0.5, 0.5]} />
      <meshStandardMaterial color="#eab308" emissive="#ca8a04" emissiveIntensity={0.25} />
    </mesh>
  )
}

function DecorPipe({ x }: { x: number }) {
  return (
    <group position={[x, 0, LAYER_Z.decorPipes]}>
      <mesh position={[0, 0.55, 0]}>
        <cylinderGeometry args={[0.42, 0.42, 1.1, 12]} />
        <meshStandardMaterial color="#16a34a" />
      </mesh>
      <mesh position={[0, 1.05, 0]}>
        <cylinderGeometry args={[0.52, 0.52, 0.22, 12]} />
        <meshStandardMaterial color="#15803d" />
      </mesh>
    </group>
  )
}

/** Parallax-layered background scenery: sky-borne clouds, near/far hills, decorative pipes and question blocks. */
export function SceneryElements() {
  return (
    <>
      {CLOUD_X.map((x, i) => (
        <Cloud key={`cloud-${i}`} x={worldXToScene(x)} index={i} />
      ))}
      {HILL_FAR_X.map((x, i) => (
        <Hill key={`hill-far-${i}`} x={worldXToScene(x)} near={false} />
      ))}
      {HILL_NEAR_X.map((x, i) => (
        <Hill key={`hill-near-${i}`} x={worldXToScene(x)} near />
      ))}
      {DECOR_PIPE_X.map((x, i) => (
        <DecorPipe key={`decor-pipe-${i}`} x={worldXToScene(x)} />
      ))}
      {QUESTION_BLOCK_X.map((x, i) => (
        <QuestionBlock key={`question-${i}`} x={worldXToScene(x)} index={i} />
      ))}
    </>
  )
}
