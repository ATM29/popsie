"use client"

import { useEffect, useMemo, useRef } from "react"
import { useFrame } from "@react-three/fiber"
import { Text } from "@react-three/drei"
import type { Group, Mesh } from "three"
import { Popsie } from "./popsie"
import { sim, setState, getState, resetSim } from "@/lib/game-store"

// ---- machine-local geometry constants ----
const RAIL_Y = 3.18
const CLAW_HIGH = 3.02
const CLAW_LOW = 1.82
const FLOOR_Y = 1.45
const REACH_X = 0.85
const REACH_Z = 0.62
const TRAY = { x: -0.78, y: 0.66, z: 1.02 } // won-prize tray, front-left
const POPSIE_REST = { x: 0.18, z: -0.05 } // where Popsie sits inside

type Step = { dur: number; enter?: () => void }

function damp(current: number, target: number, lambda: number, dt: number) {
  return target + (current - target) * Math.exp(-lambda * dt)
}

export function ClawMachine() {
  const trolley = useRef<Group>(null)
  const cable = useRef<Mesh>(null)
  const clawHead = useRef<Group>(null)
  const prong0 = useRef<Group>(null)
  const prong1 = useRef<Group>(null)
  const prong2 = useRef<Group>(null)
  const carrier = useRef<Group>(null) // moves Popsie around

  // Popsie transport state (non-reactive)
  const popsie = useRef<{
    phase: "rest" | "held" | "dropping" | "tray"
    x: number
    y: number
    z: number
    s: number
    restZ: number
  }>({ phase: "rest", x: POPSIE_REST.x, y: FLOOR_Y, z: POPSIE_REST.z, s: 0.72, restZ: POPSIE_REST.z })

  const seq = useRef<{ steps: Step[]; i: number; t: number; active: boolean; onDone?: () => void }>({
    steps: [],
    i: 0,
    t: 0,
    active: false,
  })

  function play(steps: Step[], onDone?: () => void) {
    seq.current = { steps, i: 0, t: 0, active: true, onDone }
    steps[0]?.enter?.()
  }

  const prongs = useMemo(() => [prong0, prong1, prong2], [])

  // ---------- CINEMATIC ----------
  useEffect(() => {
    resetSim()
    popsie.current = { phase: "rest", x: POPSIE_REST.x, y: FLOOR_Y, z: POPSIE_REST.z, s: 0.72, restZ: POPSIE_REST.z }

    const moveTo = (x: number, z: number, dur: number, enter?: () => void): Step => ({
      dur,
      enter: () => {
        sim.targetX = x
        sim.targetZ = z
        enter?.()
      },
    })
    const lower = (dur: number): Step => ({ dur, enter: () => (sim.targetY = CLAW_LOW) })
    const raise = (dur: number): Step => ({ dur, enter: () => (sim.targetY = CLAW_HIGH) })
    // 🔧 FIX: grip now accepts an optional callback (previously ignored!)
    const grip = (close: boolean, dur: number, enter?: () => void): Step => ({
      dur,
      enter: () => {
        sim.targetGrip = close ? 1 : 0
        enter?.()
      },
    })
    const wait = (dur: number, enter?: () => void): Step => ({ dur, enter })

    const failAttempt = (n: number, x: number, z: number, startMsg: string, endMsg: string): Step[] => [
      wait(0.4, () => {
        setState({ attempt: n, message: startMsg })
        sim.busy = true
      }),
      moveTo(x, z, 1.1),
      lower(1.0),
      grip(true, 0.5),
      wait(0.25),
      raise(1.0),
      grip(false, 0.4),
      moveTo(0, 0, 0.9, () => {
        setState({ message: endMsg })
        sim.busy = false
      }),
      wait(0.5),
    ]

    const winAttempt: Step[] = [
      wait(0.4, () => {
        setState({ attempt: 3, message: "Third time's the charm — locking onto Popsie!" })
        sim.busy = true
      }),
      moveTo(POPSIE_REST.x, POPSIE_REST.z, 1.2),
      lower(1.05),
      grip(true, 0.55),
      wait(0.3, () => {
        popsie.current.phase = "held"
        sim.holding = true
      }),
      raise(1.1),
      moveTo(TRAY.x, 0.42, 1.3, () => setState({ message: "Bringing Popsie home..." })),
      wait(0.3),
      lower(0.6),
      // 🔧 FIX: this callback now actually runs — Popsie will release from the claw
      grip(false, 0.45, () => {
        popsie.current.phase = "dropping"
        sim.holding = false
      }),
      wait(0.9, () => {
        setState({ won: true, cheer: true, message: "WINNER! Popsie is ours!" })
      }),
      raise(0.9),
      // 🔧 FIX: move claw back to center so it's out of the way of Popsie
      moveTo(0, 0, 0.8),
      wait(0.4, () => {
        sim.busy = false
        setState({ phase: "celebrate" })
      }),
    ]

    const timer = setTimeout(() => {
      setState({ phase: "cinematic" })
      play([
        ...failAttempt(1, -0.62, 0.34, "Player 1 pulls the lever — go go go!", "Aww, empty. So close!"),
        ...failAttempt(2, 0.6, -0.4, "Player 2's turn — steady... drop!", "Nooo, it slipped away!"),
        ...winAttempt,
      ])
    }, 2600)

    return () => clearTimeout(timer)
  }, [])

  // ---------- PLAYABLE: react to drop requests ----------
  function runPlayerDrop() {
    if (seq.current.active) return
    const px = popsie.current.x
    const pz = popsie.current.restZ
    const dist = Math.hypot(sim.clawX - px, sim.clawZ - pz)
    const win = dist < 0.3
    setState({ playResult: "grabbing", message: "" })
    sim.busy = true

    const grabStep: Step = {
      dur: 0.3,
      enter: () => {
        if (win) {
          popsie.current.phase = "held"
          sim.holding = true
        }
      },
    }

    if (win) {
      play(
        [
          { dur: 0.9, enter: () => (sim.targetY = CLAW_LOW) },
          { dur: 0.5, enter: () => (sim.targetGrip = 1) },
          grabStep,
          { dur: 0.9, enter: () => (sim.targetY = CLAW_HIGH) },
          {
            dur: 1.1,
            enter: () => {
              sim.targetX = TRAY.x
              sim.targetZ = 0.42
            },
          },
          { dur: 0.5, enter: () => (sim.targetY = CLAW_LOW) },
          {
            dur: 0.4,
            enter: () => {
              sim.targetGrip = 0
              popsie.current.phase = "dropping"
              sim.holding = false
            },
          },
          {
            dur: 0.8,
            enter: () => setState({ playResult: "win", cheer: true, message: "YOU WON Popsie! Nice grab!" }),
          },
          { dur: 0.8, enter: () => (sim.targetY = CLAW_HIGH) },
          // 🔧 FIX: also move claw away in playable win so Popsie isn't hidden by it
          {
            dur: 0.8,
            enter: () => {
              sim.targetX = 0
              sim.targetZ = 0
            },
          },
        ],
        () => {
          sim.busy = false
        },
      )
    } else {
      play(
        [
          { dur: 0.9, enter: () => (sim.targetY = CLAW_LOW) },
          { dur: 0.5, enter: () => (sim.targetGrip = 1) },
          { dur: 0.3 },
          { dur: 0.9, enter: () => (sim.targetY = CLAW_HIGH) },
          {
            dur: 0.4,
            enter: () => {
              sim.targetGrip = 0
              setState({ playResult: "miss", message: "Just missed! Line it up and try again." })
            },
          },
        ],
        () => {
          sim.busy = false
        },
      )
    }
  }

  // reset Popsie back inside when entering playable the first time
  const enteredPlay = useRef(false)

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    const st = getState()

    // enter playable: reset prize inside machine
    if (st.phase === "playable" && !enteredPlay.current) {
      enteredPlay.current = true
      popsie.current = { phase: "rest", x: 0.05, y: FLOOR_Y, z: 0.02, s: 0.72, restZ: 0.02 }
      sim.holding = false
    }

    // player intent -> claw target (only when idle & playable)
    if (st.phase === "playable" && !seq.current.active) {
      sim.targetX = Math.max(-REACH_X, Math.min(REACH_X, sim.targetX + sim.moveX * dt * 1.3))
      sim.targetZ = Math.max(-REACH_Z, Math.min(REACH_Z, sim.targetZ + sim.moveZ * dt * 1.3))
      if (sim.dropRequested) {
        sim.dropRequested = false
        runPlayerDrop()
      }
    }

    // advance sequencer
    if (seq.current.active) {
      seq.current.t += dt
      const cur = seq.current.steps[seq.current.i]
      if (cur && seq.current.t >= cur.dur) {
        seq.current.i += 1
        seq.current.t = 0
        const next = seq.current.steps[seq.current.i]
        if (next) next.enter?.()
        else {
          seq.current.active = false
          seq.current.onDone?.()
        }
      }
    }

    // smooth claw motion toward targets
    sim.clawX = damp(sim.clawX, sim.targetX, 6, dt)
    sim.clawZ = damp(sim.clawZ, sim.targetZ, 6, dt)
    sim.clawY = damp(sim.clawY, sim.targetY, 7, dt)
    sim.grip = damp(sim.grip, sim.targetGrip, 10, dt)

    // apply to claw rig
    if (trolley.current) trolley.current.position.set(sim.clawX, 0, sim.clawZ)
    if (clawHead.current) clawHead.current.position.y = sim.clawY
    if (cable.current) {
      const len = RAIL_Y - sim.clawY
      cable.current.position.y = (RAIL_Y + sim.clawY) / 2
      cable.current.scale.y = Math.max(0.01, len)
    }
    const lean = -0.6 + sim.grip * 0.62
    for (const p of prongs) if (p.current) p.current.rotation.x = lean

    // Popsie transport
    const pc = popsie.current
    if (pc.phase === "held") {
      pc.x = sim.clawX
      pc.z = sim.clawZ
      pc.y = sim.clawY - 0.5
      pc.s = damp(pc.s, 0.6, 6, dt)
    } else if (pc.phase === "dropping") {
      pc.x = damp(pc.x, TRAY.x, 8, dt)
      pc.z = damp(pc.z, TRAY.z, 6, dt)
      pc.y = damp(pc.y, TRAY.y, 7, dt)
      pc.s = damp(pc.s, 0.72, 6, dt)
      if (Math.abs(pc.y - TRAY.y) < 0.05) pc.phase = "tray"
    } else if (pc.phase === "tray") {
      pc.x = TRAY.x
      pc.y = TRAY.y
      pc.z = TRAY.z
    } else {
      // rest inside machine
      pc.y = FLOOR_Y
      pc.z = pc.restZ
    }
    if (carrier.current) {
      carrier.current.position.set(pc.x, pc.y, pc.z)
      carrier.current.scale.setScalar(pc.s)
    }
  })

  const onTray = popsie.current.phase === "tray"

  return (
    <group position={[0, 0, 0]}>
      <MachineCabinet />

      {/* Popsie carrier (single prize instance) */}
      <group ref={carrier}>
        <Popsie celebrate={onTray} />
      </group>

      {/* other prizes scattered on the floor */}
      <PrizeBlob position={[-0.55, FLOOR_Y, -0.35]} color="#4ec7ff" />
      <PrizeBlob position={[0.62, FLOOR_Y, 0.3]} color="#ffd23f" />
      <PrizeBlob position={[-0.15, FLOOR_Y, 0.45]} color="#7be08a" />
      <PrizeBlob position={[0.4, FLOOR_Y, -0.5]} color="#ff8fb3" />

      {/* claw rig */}
      <group ref={trolley}>
        {/* trolley block on the rail */}
        <mesh position={[0, RAIL_Y + 0.05, 0]} castShadow>
          <boxGeometry args={[0.28, 0.16, 0.28]} />
          <meshStandardMaterial color="#ffd23f" metalness={0.4} roughness={0.4} />
        </mesh>
        {/* cable */}
        <mesh ref={cable} position={[0, 2.4, 0]}>
          <cylinderGeometry args={[0.02, 0.02, 1, 8]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.6} roughness={0.4} />
        </mesh>
        {/* claw head */}
        <group ref={clawHead} position={[0, CLAW_HIGH, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.13, 0.16, 0.16, 12]} />
            <meshStandardMaterial color="#ff3d7f" metalness={0.5} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.11, 0]}>
            <sphereGeometry args={[0.08, 16, 16]} />
            <meshStandardMaterial color="#ffd23f" metalness={0.6} roughness={0.3} />
          </mesh>
          {[0, 1, 2].map((i) => (
            <group key={i} rotation={[0, (i * Math.PI * 2) / 3, 0]}>
              <group ref={prongs[i]} position={[0, -0.02, 0]}>
                <mesh position={[0, -0.2, 0.12]} rotation={[0.3, 0, 0]} castShadow>
                  <capsuleGeometry args={[0.035, 0.34, 6, 12]} />
                  <meshStandardMaterial color="#e2e8f0" metalness={0.7} roughness={0.3} />
                </mesh>
                <mesh position={[0, -0.4, 0.19]} rotation={[0.9, 0, 0]} castShadow>
                  <capsuleGeometry args={[0.032, 0.14, 6, 12]} />
                  <meshStandardMaterial color="#94a3b8" metalness={0.7} roughness={0.3} />
                </mesh>
              </group>
            </group>
          ))}
        </group>
      </group>
    </group>
  )
}

function PrizeBlob({ position, color }: { position: [number, number, number]; color: string }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.16, 0]} castShadow>
        <sphereGeometry args={[0.16, 20, 20]} />
        <meshStandardMaterial color={color} roughness={0.7} />
      </mesh>
      <mesh position={[-0.1, 0.28, 0]} castShadow>
        <sphereGeometry args={[0.06, 16, 16]} />
        <meshStandardMaterial color={color} roughness={0.7} />
      </mesh>
      <mesh position={[0.1, 0.28, 0]} castShadow>
        <sphereGeometry args={[0.06, 16, 16]} />
        <meshStandardMaterial color={color} roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.16, 0.14]}>
        <sphereGeometry args={[0.03, 12, 12]} />
        <meshStandardMaterial color="#232028" />
      </mesh>
    </group>
  )
}

function MachineCabinet() {
  const glass = { color: "#8fe3ff", transparent: true, opacity: 0.14, roughness: 0.05 }
  return (
    <group>
      {/* base cabinet */}
      <mesh position={[0, 0.7, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.5, 1.4, 2.0]} />
        <meshStandardMaterial color="#ff3d7f" roughness={0.55} />
      </mesh>
      {/* base trim */}
      <mesh position={[0, 1.42, 0]}>
        <boxGeometry args={[2.55, 0.1, 2.05]} />
        <meshStandardMaterial color="#ffd23f" metalness={0.4} roughness={0.4} />
      </mesh>
      {/* inner play floor */}
      <mesh position={[0, 1.46, 0]} receiveShadow>
        <boxGeometry args={[2.3, 0.05, 1.8]} />
        <meshStandardMaterial color="#2a1e5c" roughness={0.8} />
      </mesh>

      {/* corner posts */}
      {[
        [-1.2, -0.95],
        [1.2, -0.95],
        [-1.2, 0.95],
        [1.2, 0.95],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 2.35, z]}>
          <boxGeometry args={[0.1, 1.9, 0.1]} />
          <meshStandardMaterial color="#ffd23f" metalness={0.5} roughness={0.35} />
        </mesh>
      ))}

      {/* glass walls */}
      <mesh position={[0, 2.35, -1.0]}>
        <boxGeometry args={[2.4, 1.85, 0.04]} />
        <meshStandardMaterial {...glass} />
      </mesh>
      <mesh position={[0, 2.35, 1.0]}>
        <boxGeometry args={[2.4, 1.85, 0.04]} />
        <meshStandardMaterial {...glass} />
      </mesh>
      <mesh position={[-1.2, 2.35, 0]}>
        <boxGeometry args={[0.04, 1.85, 1.95]} />
        <meshStandardMaterial {...glass} />
      </mesh>
      <mesh position={[1.2, 2.35, 0]}>
        <boxGeometry args={[0.04, 1.85, 1.95]} />
        <meshStandardMaterial {...glass} />
      </mesh>

      {/* top rail bar */}
      <mesh position={[0, RAIL_Y, 0]}>
        <boxGeometry args={[2.0, 0.06, 0.1]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.7} roughness={0.3} />
      </mesh>

      {/* marquee */}
      <mesh position={[0, 3.45, 0]} castShadow>
        <boxGeometry args={[2.6, 0.55, 2.1]} />
        <meshStandardMaterial color="#7a2bff" emissive="#4a13b0" emissiveIntensity={0.4} roughness={0.5} />
      </mesh>
      <mesh position={[0, 3.7, 0]}>
        <boxGeometry args={[2.65, 0.12, 2.15]} />
        <meshStandardMaterial color="#ffd23f" emissive="#ffb703" emissiveIntensity={0.5} />
      </mesh>
      <Text
        position={[0, 3.46, 1.07]}
        fontSize={0.32}
        color="#fff6c9"
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.012}
        outlineColor="#ff3d7f"
      >
        POPSIE PRIZES
      </Text>
      <Text
        position={[0, 3.46, -1.07]}
        rotation={[0, Math.PI, 0]}
        fontSize={0.32}
        color="#fff6c9"
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.012}
        outlineColor="#ff3d7f"
      >
        POPSIE PRIZES
      </Text>

      {/* control console (front) */}
      <mesh position={[0, 1.15, 1.02]} rotation={[-0.35, 0, 0]}>
        <boxGeometry args={[1.0, 0.4, 0.35]} />
        <meshStandardMaterial color="#2a1e5c" roughness={0.6} />
      </mesh>
      {/* joystick */}
      <mesh position={[-0.22, 1.28, 1.12]} rotation={[-0.35, 0, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 0.22, 10]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[-0.22, 1.4, 1.16]}>
        <sphereGeometry args={[0.06, 16, 16]} />
        <meshStandardMaterial color="#ff3d7f" roughness={0.4} />
      </mesh>
      {/* big button */}
      <mesh position={[0.22, 1.28, 1.14]} rotation={[-0.35, 0, 0]}>
        <cylinderGeometry args={[0.08, 0.08, 0.06, 20]} />
        <meshStandardMaterial color="#4ec7ff" emissive="#4ec7ff" emissiveIntensity={0.6} roughness={0.4} />
      </mesh>

      {/* prize tray (front-left) */}
      <mesh position={[-0.78, 0.5, 1.02]}>
        <boxGeometry args={[0.7, 0.5, 0.4]} />
        <meshStandardMaterial color="#2a1e5c" roughness={0.6} />
      </mesh>
      <mesh position={[-0.78, 0.62, 1.23]}>
        <boxGeometry args={[0.6, 0.36, 0.02]} />
        <meshStandardMaterial color="#8fe3ff" transparent opacity={0.25} roughness={0.1} />
      </mesh>
    </group>
  )
}