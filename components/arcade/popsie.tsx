"use client"

import { useRef } from "react"
import { useFrame } from "@react-three/fiber"
import type { Group } from "three"

type PopsieProps = {
  scale?: number
  celebrate?: boolean
  /** gentle idle animation when true */
  idle?: boolean
}

const WHITE = "#f7f4ef"
const BLACK = "#232028"
const COLLAR = "#ff3d7f"
const TAG = "#ffd23f"
const TONGUE = "#ff6b8a"

/**
 * Popsie — a soft Snoopy-style plushie pup, built entirely from rounded
 * low-poly primitives so it reads as a stitched toy.
 */
export function Popsie({ scale = 1, celebrate = false, idle = true }: PopsieProps) {
  const root = useRef<Group>(null)
  const head = useRef<Group>(null)

  useFrame((state) => {
    if (!root.current) return
    const t = state.clock.elapsedTime
    if (celebrate) {
      // happy wiggle + little hops
      root.current.rotation.z = Math.sin(t * 8) * 0.12
      root.current.position.y = Math.abs(Math.sin(t * 6)) * 0.12
      if (head.current) head.current.rotation.z = Math.sin(t * 8) * 0.15
    } else if (idle) {
      // soft breathing bob
      root.current.rotation.z = Math.sin(t * 1.4) * 0.03
      root.current.position.y = Math.sin(t * 1.8) * 0.02
      if (head.current) head.current.rotation.y = Math.sin(t * 0.8) * 0.12
    }
  })

  return (
    <group ref={root} scale={scale}>
      {/* body */}
      <mesh position={[0, 0.34, 0]} castShadow>
        <sphereGeometry args={[0.3, 32, 32]} />
        <meshStandardMaterial color={WHITE} roughness={0.85} />
      </mesh>
      {/* belly highlight */}
      <mesh position={[0, 0.3, 0.16]} castShadow>
        <sphereGeometry args={[0.22, 24, 24]} />
        <meshStandardMaterial color="#ffffff" roughness={0.9} />
      </mesh>

      {/* back patch (Snoopy-esque) */}
      <mesh position={[0, 0.5, -0.16]} rotation={[0.5, 0, 0]}>
        <sphereGeometry args={[0.2, 24, 24]} />
        <meshStandardMaterial color={BLACK} roughness={0.9} />
      </mesh>

      {/* front paws */}
      <mesh position={[-0.13, 0.08, 0.22]} castShadow>
        <sphereGeometry args={[0.09, 20, 20]} />
        <meshStandardMaterial color={WHITE} roughness={0.85} />
      </mesh>
      <mesh position={[0.13, 0.08, 0.22]} castShadow>
        <sphereGeometry args={[0.09, 20, 20]} />
        <meshStandardMaterial color={WHITE} roughness={0.85} />
      </mesh>
      {/* haunches */}
      <mesh position={[-0.24, 0.16, -0.02]} castShadow>
        <sphereGeometry args={[0.12, 20, 20]} />
        <meshStandardMaterial color={WHITE} roughness={0.85} />
      </mesh>
      <mesh position={[0.24, 0.16, -0.02]} castShadow>
        <sphereGeometry args={[0.12, 20, 20]} />
        <meshStandardMaterial color={WHITE} roughness={0.85} />
      </mesh>

      {/* tail */}
      <mesh position={[0, 0.4, -0.3]} rotation={[0.8, 0, 0]}>
        <capsuleGeometry args={[0.045, 0.14, 8, 16]} />
        <meshStandardMaterial color={WHITE} roughness={0.85} />
      </mesh>

      {/* collar */}
      <mesh position={[0, 0.56, 0.02]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.24, 0.045, 16, 32]} />
        <meshStandardMaterial color={COLLAR} roughness={0.5} metalness={0.1} />
      </mesh>
      {/* tag */}
      <mesh position={[0, 0.42, 0.24]} castShadow>
        <cylinderGeometry args={[0.055, 0.055, 0.02, 6]} />
        <meshStandardMaterial color={TAG} roughness={0.35} metalness={0.4} />
      </mesh>

      {/* head group */}
      <group ref={head} position={[0, 0.74, 0.06]}>
        <mesh castShadow>
          <sphereGeometry args={[0.28, 32, 32]} />
          <meshStandardMaterial color={WHITE} roughness={0.85} />
        </mesh>

        {/* ears — long floppy black */}
        <mesh position={[-0.26, 0.02, 0]} rotation={[0, 0, 0.5]} scale={[0.7, 1.5, 0.7]} castShadow>
          <sphereGeometry args={[0.12, 20, 20]} />
          <meshStandardMaterial color={BLACK} roughness={0.9} />
        </mesh>
        <mesh position={[0.26, 0.02, 0]} rotation={[0, 0, -0.5]} scale={[0.7, 1.5, 0.7]} castShadow>
          <sphereGeometry args={[0.12, 20, 20]} />
          <meshStandardMaterial color={BLACK} roughness={0.9} />
        </mesh>

        {/* snout */}
        <mesh position={[0, -0.05, 0.24]} scale={[1, 0.8, 1]} castShadow>
          <sphereGeometry args={[0.17, 24, 24]} />
          <meshStandardMaterial color={WHITE} roughness={0.85} />
        </mesh>
        {/* nose */}
        <mesh position={[0, -0.02, 0.4]} castShadow>
          <sphereGeometry args={[0.06, 20, 20]} />
          <meshStandardMaterial color={BLACK} roughness={0.4} />
        </mesh>
        {/* tongue */}
        <mesh position={[0, -0.14, 0.36]} rotation={[0.4, 0, 0]}>
          <boxGeometry args={[0.06, 0.02, 0.09]} />
          <meshStandardMaterial color={TONGUE} roughness={0.6} />
        </mesh>

        {/* eyes */}
        <mesh position={[-0.11, 0.08, 0.22]}>
          <sphereGeometry args={[0.045, 16, 16]} />
          <meshStandardMaterial color={BLACK} roughness={0.3} />
        </mesh>
        <mesh position={[0.11, 0.08, 0.22]}>
          <sphereGeometry args={[0.045, 16, 16]} />
          <meshStandardMaterial color={BLACK} roughness={0.3} />
        </mesh>
        {/* eye glints */}
        <mesh position={[-0.095, 0.1, 0.255]}>
          <sphereGeometry args={[0.014, 10, 10]} />
          <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.4} />
        </mesh>
        <mesh position={[0.125, 0.1, 0.255]}>
          <sphereGeometry args={[0.014, 10, 10]} />
          <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.4} />
        </mesh>
      </group>
    </group>
  )
}
