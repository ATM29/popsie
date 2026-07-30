"use client"

import { useRef } from "react"
import { useFrame } from "@react-three/fiber"
import type { Group } from "three"
import { sim, getState } from "@/lib/game-store"

type Palette = {
  skin: string
  top: string
  bottom: string
  hair: string
  shoe: string
}

const MAN: Palette = { skin: "#e8b48c", top: "#2f7bff", bottom: "#2a2f45", hair: "#3a2a1e", shoe: "#1c2233" }
const WOMAN: Palette = { skin: "#f0c3a0", top: "#ff5d8f", bottom: "#ff5d8f", hair: "#5a3320", shoe: "#e2e8f0" }

/**
 * A stylized low-poly person. `side` decides which arm reaches for the
 * controls; reacts to sim.busy (playing) and the global cheer state.
 */
function Person({
  palette,
  side,
  dress = false,
  ponytail = false,
}: {
  palette: Palette
  side: "left" | "right"
  dress?: boolean
  ponytail?: boolean
}) {
  const root = useRef<Group>(null)
  const innerArm = useRef<Group>(null)
  const outerArm = useRef<Group>(null)
  // the "reaching" arm is the one closest to the console (inner)
  const reachSign = side === "left" ? 1 : -1

  useFrame((state) => {
    const t = state.clock.elapsedTime + (side === "left" ? 0 : 1.3)
    const cheering = getState().cheer
    if (!root.current) return

    if (cheering) {
      // jump + throw both arms up
      root.current.position.y = Math.abs(Math.sin(t * 7)) * 0.28
      root.current.rotation.z = Math.sin(t * 7) * 0.05
      if (innerArm.current) innerArm.current.rotation.z = reachSign * (-2.4 + Math.sin(t * 12) * 0.2)
      if (outerArm.current) outerArm.current.rotation.z = -reachSign * (-2.4 + Math.cos(t * 12) * 0.2)
    } else {
      // idle sway
      root.current.position.y = Math.sin(t * 1.6) * 0.02
      root.current.rotation.z = Math.sin(t * 1.2) * 0.02
      // reach toward controls while the claw is busy
      const reach = sim.busy ? -0.9 : -0.15 + Math.sin(t * 1.6) * 0.05
      if (innerArm.current) innerArm.current.rotation.z = reachSign * reach
      if (outerArm.current) outerArm.current.rotation.z = -reachSign * (0.12 + Math.sin(t * 1.5) * 0.04)
    }
  })

  return (
    <group ref={root}>
      {/* legs */}
      <mesh position={[-0.09, 0.24, 0]} castShadow>
        <boxGeometry args={[0.13, 0.48, 0.15]} />
        <meshStandardMaterial color={palette.bottom} roughness={0.8} />
      </mesh>
      <mesh position={[0.09, 0.24, 0]} castShadow>
        <boxGeometry args={[0.13, 0.48, 0.15]} />
        <meshStandardMaterial color={palette.bottom} roughness={0.8} />
      </mesh>
      {/* shoes */}
      <mesh position={[-0.09, 0.03, 0.03]} castShadow>
        <boxGeometry args={[0.14, 0.08, 0.22]} />
        <meshStandardMaterial color={palette.shoe} roughness={0.6} />
      </mesh>
      <mesh position={[0.09, 0.03, 0.03]} castShadow>
        <boxGeometry args={[0.14, 0.08, 0.22]} />
        <meshStandardMaterial color={palette.shoe} roughness={0.6} />
      </mesh>

      {/* torso / dress */}
      {dress ? (
        <mesh position={[0, 0.62, 0]} castShadow>
          <coneGeometry args={[0.28, 0.62, 20]} />
          <meshStandardMaterial color={palette.top} roughness={0.7} />
        </mesh>
      ) : (
        <mesh position={[0, 0.66, 0]} castShadow>
          <boxGeometry args={[0.34, 0.5, 0.22]} />
          <meshStandardMaterial color={palette.top} roughness={0.75} />
        </mesh>
      )}

      {/* arms (shoulder-pivoted groups) */}
      <group ref={innerArm} position={[reachSign * 0.2, 0.86, 0]}>
        <mesh position={[reachSign * 0.02, -0.2, 0.02]} rotation={[0.2, 0, reachSign * 0.1]} castShadow>
          <capsuleGeometry args={[0.055, 0.34, 6, 12]} />
          <meshStandardMaterial color={palette.top} roughness={0.75} />
        </mesh>
        <mesh position={[reachSign * 0.04, -0.4, 0.05]} castShadow>
          <sphereGeometry args={[0.06, 14, 14]} />
          <meshStandardMaterial color={palette.skin} roughness={0.7} />
        </mesh>
      </group>
      <group ref={outerArm} position={[-reachSign * 0.2, 0.86, 0]}>
        <mesh position={[-reachSign * 0.02, -0.2, 0.02]} rotation={[0.1, 0, -reachSign * 0.1]} castShadow>
          <capsuleGeometry args={[0.055, 0.34, 6, 12]} />
          <meshStandardMaterial color={palette.top} roughness={0.75} />
        </mesh>
        <mesh position={[-reachSign * 0.04, -0.4, 0.05]} castShadow>
          <sphereGeometry args={[0.06, 14, 14]} />
          <meshStandardMaterial color={palette.skin} roughness={0.7} />
        </mesh>
      </group>

      {/* neck */}
      <mesh position={[0, 0.98, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 0.08, 10]} />
        <meshStandardMaterial color={palette.skin} roughness={0.7} />
      </mesh>
      {/* head */}
      <mesh position={[0, 1.12, 0]} castShadow>
        <sphereGeometry args={[0.15, 24, 24]} />
        <meshStandardMaterial color={palette.skin} roughness={0.7} />
      </mesh>
      {/* hair cap */}
      <mesh position={[0, 1.18, -0.01]} scale={[1.08, 0.9, 1.08]}>
        <sphereGeometry args={[0.15, 20, 20, 0, Math.PI * 2, 0, Math.PI / 1.7]} />
        <meshStandardMaterial color={palette.hair} roughness={0.85} />
      </mesh>
      {ponytail && (
        <mesh position={[0, 1.12, -0.16]} rotation={[0.5, 0, 0]} castShadow>
          <capsuleGeometry args={[0.05, 0.2, 6, 12]} />
          <meshStandardMaterial color={palette.hair} roughness={0.85} />
        </mesh>
      )}
      {/* eyes */}
      <mesh position={[-0.05, 1.13, 0.13]}>
        <sphereGeometry args={[0.018, 10, 10]} />
        <meshStandardMaterial color="#232028" />
      </mesh>
      <mesh position={[0.05, 1.13, 0.13]}>
        <sphereGeometry args={[0.018, 10, 10]} />
        <meshStandardMaterial color="#232028" />
      </mesh>
    </group>
  )
}

export function Characters() {
  return (
    <group>
      {/* Man — stands front-left of the console, facing the machine */}
      <group position={[-0.55, 0, 2.05]} rotation={[0, Math.PI, 0]}>
        <Person palette={MAN} side="left" />
      </group>
      {/* Woman — front-right */}
      <group position={[0.6, 0, 2.05]} rotation={[0, Math.PI, 0]}>
        <Person palette={WOMAN} side="right" dress ponytail />
      </group>
    </group>
  )
}
