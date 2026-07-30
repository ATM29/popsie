"use client"

import { useRef } from "react"
import { useFrame, useThree } from "@react-three/fiber"
import { OrbitControls } from "@react-three/drei"
import { Vector3 } from "three"
import { getState } from "@/lib/game-store"

function damp(current: number, target: number, lambda: number, dt: number) {
  return target + (current - target) * Math.exp(-lambda * dt)
}

export function CameraRig() {
  const { camera } = useThree()
  const controls = useRef<any>(null)
  const look = useRef(new Vector3(0, 2.2, 0.3))
  const handedOff = useRef(false)

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    const phase = getState().phase

    if (phase === "playable") {
      if (controls.current && !handedOff.current) {
        handedOff.current = true
        controls.current.enabled = true
        controls.current.target.set(0, 2.1, 0.2)
      }
      return
    }

    // scripted camera targets per phase
    let p: [number, number, number]
    let l: [number, number, number]
    if (phase === "intro") {
      const a = state.clock.elapsedTime * 0.22
      p = [Math.sin(a) * 6.4, 3.5, Math.cos(a) * 6.4 + 0.4]
      l = [0, 2.1, 0.3]
    } else if (phase === "cinematic") {
      // 3/4 front view watching the claw work
      p = [3.6, 3.7, 5.6]
      l = [0, 2.6, 0]
    } else {
      // celebrate: swing low to the prize tray + players
      p = [-1.6, 2.4, 4.4]
      l = [-0.7, 1.3, 1.0]
    }

    const lambda = phase === "intro" ? 2.4 : 1.6
    camera.position.x = damp(camera.position.x, p[0], lambda, dt)
    camera.position.y = damp(camera.position.y, p[1], lambda, dt)
    camera.position.z = damp(camera.position.z, p[2], lambda, dt)
    look.current.x = damp(look.current.x, l[0], lambda, dt)
    look.current.y = damp(look.current.y, l[1], lambda, dt)
    look.current.z = damp(look.current.z, l[2], lambda, dt)
    camera.lookAt(look.current)
  })

  return (
    <OrbitControls
      ref={controls}
      enabled={false}
      makeDefault
      enablePan={false}
      minDistance={3.5}
      maxDistance={11}
      minPolarAngle={0.25}
      maxPolarAngle={Math.PI / 2.15}
      target={[0, 2.1, 0.2]}
    />
  )
}
