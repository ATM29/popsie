"use client"

import { useMemo } from "react"
import { Text } from "@react-three/drei"

function ArcadeCabinet({
  position,
  rotation = [0, 0, 0],
  screen,
  accent,
}: {
  position: [number, number, number]
  rotation?: [number, number, number]
  screen: string
  accent: string
}) {
  return (
    <group position={position} rotation={rotation}>
      {/* body */}
      <mesh position={[0, 1.1, 0]} castShadow>
        <boxGeometry args={[1.1, 2.2, 0.9]} />
        <meshStandardMaterial color="#2a1e5c" roughness={0.7} />
      </mesh>
      {/* screen */}
      <mesh position={[0, 1.5, 0.46]}>
        <planeGeometry args={[0.8, 0.6]} />
        <meshStandardMaterial color={screen} emissive={screen} emissiveIntensity={0.8} />
      </mesh>
      {/* control deck */}
      <mesh position={[0, 1.0, 0.5]} rotation={[-0.5, 0, 0]}>
        <boxGeometry args={[0.9, 0.5, 0.1]} />
        <meshStandardMaterial color="#161232" roughness={0.6} />
      </mesh>
      {/* marquee */}
      <mesh position={[0, 2.2, 0.35]}>
        <boxGeometry args={[1.05, 0.3, 0.25]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.7} />
      </mesh>
    </group>
  )
}

function BowlingPins({ origin }: { origin: [number, number, number] }) {
  // standard 4-row triangle
  const pins = useMemo(() => {
    const arr: [number, number][] = []
    const gap = 0.26
    for (let row = 0; row < 4; row++) {
      for (let c = 0; c <= row; c++) {
        const x = (c - row / 2) * gap
        const z = -row * gap * 0.9
        arr.push([x, z])
      }
    }
    return arr
  }, [])
  return (
    <group position={origin}>
      {pins.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 0.22, 0]} castShadow>
            <capsuleGeometry args={[0.07, 0.26, 8, 16]} />
            <meshStandardMaterial color="#f7f4ef" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.3, 0]}>
            <torusGeometry args={[0.06, 0.02, 10, 20]} />
            <meshStandardMaterial color="#ff3d7f" roughness={0.5} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function BowlingLane({ x }: { x: number }) {
  return (
    <group position={[x, 0, -1.5]}>
      {/* lane surface */}
      <mesh position={[0, 0.02, 0]} receiveShadow>
        <boxGeometry args={[1.5, 0.04, 9]} />
        <meshStandardMaterial color="#e9c893" roughness={0.35} metalness={0.1} />
      </mesh>
      {/* gutters */}
      <mesh position={[-0.85, 0.0, 0]}>
        <boxGeometry args={[0.2, 0.06, 9]} />
        <meshStandardMaterial color="#161232" roughness={0.6} />
      </mesh>
      <mesh position={[0.85, 0.0, 0]}>
        <boxGeometry args={[0.2, 0.06, 9]} />
        <meshStandardMaterial color="#161232" roughness={0.6} />
      </mesh>
      {/* pin deck */}
      <BowlingPins origin={[0, 0.04, -4.0]} />
      {/* bowling ball rolling down */}
      <mesh position={[0.1, 0.18, 1.5]} castShadow>
        <sphereGeometry args={[0.2, 24, 24]} />
        <meshStandardMaterial color="#4ec7ff" roughness={0.2} metalness={0.3} />
      </mesh>
      {/* back pin wall */}
      <mesh position={[0, 1.0, -4.8]}>
        <boxGeometry args={[1.6, 2, 0.2]} />
        <meshStandardMaterial color="#7a2bff" emissive="#4a13b0" emissiveIntensity={0.4} />
      </mesh>
    </group>
  )
}

export function ArcadeRoom() {
  return (
    <group>
      {/* floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#1b1440" roughness={0.9} />
      </mesh>
      {/* neon floor accent under the machine */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0.4]}>
        <ringGeometry args={[2.4, 2.7, 48]} />
        <meshStandardMaterial color="#4ec7ff" emissive="#4ec7ff" emissiveIntensity={0.8} />
      </mesh>

      {/* back wall */}
      <mesh position={[0, 4, -9]} receiveShadow>
        <planeGeometry args={[40, 12]} />
        <meshStandardMaterial color="#241a4a" roughness={0.95} />
      </mesh>
      {/* left & right walls */}
      <mesh position={[-11, 4, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[40, 12]} />
        <meshStandardMaterial color="#201646" roughness={0.95} />
      </mesh>
      <mesh position={[11, 4, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[40, 12]} />
        <meshStandardMaterial color="#201646" roughness={0.95} />
      </mesh>
      {/* ceiling */}
      <mesh position={[0, 8, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#140e33" roughness={1} />
      </mesh>
      {/* glowing ceiling panels */}
      {[-6, -2, 2, 6].map((x) => (
        <mesh key={x} position={[x, 7.85, -1]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.2, 10]} />
          <meshStandardMaterial color="#5a4bd6" emissive="#6c5cf0" emissiveIntensity={0.5} />
        </mesh>
      ))}

      {/* neon signage on the back wall */}
      <Text
        position={[-4.5, 6.2, -8.85]}
        fontSize={0.9}
        color="#4ec7ff"
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.03}
        outlineColor="#0a3d5c"
      >
        STRIKE ZONE
      </Text>
      <Text
        position={[5, 6.2, -8.85]}
        fontSize={0.9}
        color="#ff3d7f"
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.03}
        outlineColor="#5c0a2c"
      >
        ARCADE
      </Text>
      <Text
        position={[0, 2.1, -8.85]}
        fontSize={0.5}
        color="#ffd23f"
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.02}
        outlineColor="#5c3a00"
      >
        ★ PLAY · WIN · REPEAT ★
      </Text>

      {/* bowling lanes on the right */}
      <BowlingLane x={5.5} />
      <BowlingLane x={8.0} />

      {/* arcade cabinets on the left, facing into the room */}
      <ArcadeCabinet position={[-6.5, 0, -3]} rotation={[0, Math.PI / 2, 0]} screen="#4ec7ff" accent="#ff3d7f" />
      <ArcadeCabinet position={[-6.5, 0, -1.2]} rotation={[0, Math.PI / 2, 0]} screen="#ff8fb3" accent="#ffd23f" />
      <ArcadeCabinet position={[-6.5, 0, 0.6]} rotation={[0, Math.PI / 2, 0]} screen="#7be08a" accent="#4ec7ff" />
      <ArcadeCabinet position={[-6.5, 0, 2.4]} rotation={[0, Math.PI / 2, 0]} screen="#ffd23f" accent="#ff3d7f" />

      {/* a couple of accent point lights for neon vibrancy */}
      <pointLight position={[-4, 3, -6]} color="#ff3d7f" intensity={30} distance={18} />
      <pointLight position={[5, 3, -6]} color="#4ec7ff" intensity={30} distance={18} />
      <pointLight position={[0, 2, 3]} color="#ffd23f" intensity={12} distance={12} />
    </group>
  )
}
