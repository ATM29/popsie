"use client"

import { useSyncExternalStore } from "react"

export type Phase = "intro" | "cinematic" | "celebrate" | "playable"

export type ReactiveState = {
  phase: Phase
  attempt: number // current cinematic attempt (1..3)
  message: string
  won: boolean // Popsie has been won (cinematic finished successfully)
  cheer: boolean // characters are celebrating right now
  playResult: "idle" | "grabbing" | "win" | "miss"
}

// Non-reactive, per-frame simulation values. Mutated inside useFrame,
// read by multiple components without triggering React re-renders.
export const sim = {
  // claw trolley target + current (machine-local space)
  clawX: 0,
  clawZ: 0,
  clawY: 3.05, // top rail height (local)
  targetX: 0,
  targetZ: 0,
  targetY: 3.05,
  grip: 0, // 0 = open, 1 = closed
  targetGrip: 0,
  holding: false, // holding Popsie
  busy: false, // claw is actively working (for character reactions)
  // playable controls
  moveX: 0,
  moveZ: 0,
  dropRequested: false,
}

const defaultState: ReactiveState = {
  phase: "intro",
  attempt: 0,
  message: "",
  won: false,
  cheer: false,
  playResult: "idle",
}

let state: ReactiveState = { ...defaultState }
const listeners = new Set<() => void>()

function emit() {
  for (const l of listeners) l()
}

export function setState(patch: Partial<ReactiveState>) {
  state = { ...state, ...patch }
  emit()
}

export function getState() {
  return state
}

export function resetSim() {
  sim.clawX = 0
  sim.clawZ = 0
  sim.clawY = 3.05
  sim.targetX = 0
  sim.targetZ = 0
  sim.targetY = 3.05
  sim.grip = 0
  sim.targetGrip = 0
  sim.holding = false
  sim.busy = false
  sim.moveX = 0
  sim.moveZ = 0
  sim.dropRequested = false
}

function subscribe(cb: () => void) {
  listeners.add(cb)
  return () => {
    listeners.delete(cb)
  }
}

export function useGame(): ReactiveState {
  return useSyncExternalStore(subscribe, getState, getState)
}
