"use client"

import { useRef } from "react"
import { useFrame, useThree } from "@react-three/fiber"
import * as THREE from "three"

interface CameraRigProps {
  targetX: number
  isJumping: boolean
  isWalking: boolean
  isDesktop: boolean
  baseHeight?: number
  baseDistance?: number
}

const BASE_FOV = 50
const JUMP_FOV_PUNCH = -2.5

/** Drives the "viewpoint" — smooth follow, walk bob, jump dolly/FOV punch, and a subtle desktop parallax tilt. */
export function CameraRig({
  targetX,
  isJumping,
  isWalking,
  isDesktop,
  baseHeight = 3.4,
  baseDistance = 10.5,
}: CameraRigProps) {
  const { camera, pointer } = useThree()
  const lookAt = useRef(new THREE.Vector3(targetX, 1.1, 0))
  const jumpStart = useRef<number | null>(null)
  const wasJumping = useRef(false)

  useFrame((state) => {
    if (isJumping && !wasJumping.current) {
      jumpStart.current = performance.now()
    }
    wasJumping.current = isJumping

    const t = state.clock.elapsedTime
    const bob = isWalking ? Math.sin(t * 12) * 0.035 : 0

    let jumpPunch = 0
    if (jumpStart.current !== null) {
      const elapsed = performance.now() - jumpStart.current
      const jt = THREE.MathUtils.clamp(elapsed / 600, 0, 1)
      jumpPunch = Math.sin(jt * Math.PI)
      if (jt >= 1) jumpStart.current = null
    }

    const tiltX = isDesktop ? pointer.y * 0.15 : 0
    const tiltY = isDesktop ? pointer.x * 0.25 : 0

    camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetX + tiltY, 0.08)
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, baseHeight + bob + tiltX * 0.4, 0.1)
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, baseDistance - jumpPunch * 0.6, 0.12)

    lookAt.current.set(
      THREE.MathUtils.lerp(lookAt.current.x, targetX, 0.08),
      THREE.MathUtils.lerp(lookAt.current.y, 1.1 + tiltX * 0.6, 0.1),
      0
    )
    camera.lookAt(lookAt.current)

    if (camera instanceof THREE.PerspectiveCamera) {
      const targetFov = BASE_FOV + jumpPunch * JUMP_FOV_PUNCH
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 0.15)
      camera.updateProjectionMatrix()
    }
  })

  return null
}
