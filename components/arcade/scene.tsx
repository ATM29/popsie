"use client"

import { Suspense, useMemo, useRef } from "react"
import { Canvas, useFrame } from "@react-three/fiber"
import { Environment, ContactShadows } from "@react-three/drei"
import type { Group } from "three"
import { ArcadeRoom } from "./arcade-room"
import { ClawMachine } from "./claw-machine"
import { Characters } from "./characters"
import { CameraRig } from "./camera-rig"
import { useGame } from "@/lib/game-store"

const CONFETTI_COLORS = ["#ff3d7f", "#4ec7ff", "#ffd23f", "#7be08a", "#ff8fb3"]

function Confetti() {
  const group = useRef<Group>(null)
  const pieces = useMemo(
    () =>
      Array.from({ length: 90 }, () => ({
        x: (Math.random() - 0.5) * 6,
        y: 5 + Math.random() * 3,
        z: (Math.random() - 0.5) * 4 + 0.5,
        speed: 1.2 + Math.random() * 1.8,
        spin: (Math.random() - 0.5) * 6,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        sway: Math.random() * Math.PI * 2,
      })),
    [],
  )

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    if (!group.current) return
    group.current.children.forEach((child, i) => {
      const p = pieces[i]
      child.position.y -= p.speed * dt
      child.position.x += Math.sin(state.clock.elapsedTime * 2 + p.sway) * dt * 0.5
      child.rotation.x += p.spin * dt
      child.rotation.z += p.spin * dt
      if (child.position.y < 0.2) child.position.y = 6 + Math.random() * 2
    })
  })

  return (
    <group ref={group}>
      {pieces.map((p, i) => (
        <mesh key={i} position={[p.x, p.y, p.z]}>
          <planeGeometry args={[0.09, 0.09]} />
          <meshStandardMaterial
            color={p.color}
            emissive={p.color}
            emissiveIntensity={0.4}
            side={2}
          />
        </mesh>
      ))}
    </group>
  )
}

function CelebrationFx() {
  const { won, cheer } = useGame()
  if (!won && !cheer) return null
  return <Confetti />
}

export function Scene() {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [6.4, 3.6, 6.4], fov: 42 }}
      gl={{ antialias: true }}
    >
      <color attach="background" args={["#140e33"]} />
      <fog attach="fog" args={["#140e33", 14, 30]} />

      <ambientLight intensity={0.5} />
      <hemisphereLight args={["#8f7bff", "#1b1440", 0.6]} />
      <directionalLight
        position={[4, 9, 6]}
        intensity={1.6}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
        shadow-bias={-0.0004}
      />
      <spotLight position={[0, 7.5, 2]} angle={0.5} penumbra={0.6} intensity={40} color="#ffffff" castShadow />

      <Suspense fallback={null}>
        <ArcadeRoom />
        <ClawMachine />
        <Characters />
        <ContactShadows position={[0, 0.02, 0.4]} opacity={0.5} scale={12} blur={2.4} far={6} />
        <CelebrationFx />
        <Environment preset="night" />
      </Suspense>

      <CameraRig />
    </Canvas>
  )
}
