"use client"

import dynamic from "next/dynamic"
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Gamepad2, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { sim, setState, useGame } from "@/lib/game-store"

const Scene = dynamic(() => import("./scene").then((m) => m.Scene), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center">
      <p className="animate-pulse font-display text-xl text-arcade-cyan">Loading the arcade…</p>
    </div>
  ),
})

function hold(setter: () => void, clear: () => void) {
  return {
    onPointerDown: setter,
    onPointerUp: clear,
    onPointerLeave: clear,
    onPointerCancel: clear,
  }
}

function DirButton({
  label,
  icon,
  axis,
  value,
}: {
  label: string
  icon: React.ReactNode
  axis: "x" | "z"
  value: number
}) {
  const set = () => {
    if (axis === "x") sim.moveX = value
    else sim.moveZ = value
  }
  const clear = () => {
    if (axis === "x") sim.moveX = 0
    else sim.moveZ = 0
  }
  return (
    <button
      aria-label={label}
      {...hold(set, clear)}
      className="flex size-14 items-center justify-center rounded-2xl border-2 border-arcade-cyan/60 bg-arcade-navy/80 text-arcade-cyan shadow-lg backdrop-blur transition active:scale-95 active:bg-arcade-cyan active:text-arcade-navy"
    >
      {icon}
    </button>
  )
}

export function Experience() {
  const { phase, message, won, playResult } = useGame()

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-arcade-navy">
      <div className="absolute inset-0">
        <Scene />
      </div>

      {/* Title */}
      <header className="pointer-events-none absolute left-0 top-0 z-10 p-5 md:p-8">
        <h1 className="font-display text-4xl font-bold leading-none tracking-tight text-arcade-ink drop-shadow-[0_2px_10px_rgba(255,61,127,0.5)] md:text-6xl">
          <span className="text-arcade-pink">Pop</span>
          <span className="text-arcade-cyan">sie</span>
        </h1>
        <p className="mt-2 max-w-xs font-sans text-sm text-arcade-ink/70 md:text-base">
          The claw-machine pup everyone wants to win.
        </p>
      </header>

      {/* Skip to play (intro / cinematic) */}
      {(phase === "intro" || phase === "cinematic") && (
        <div className="absolute right-5 top-5 z-10 md:right-8 md:top-8">
          <Button
            variant="outline"
            onClick={() =>
              setState({
                phase: "playable",
                cheer: false,
                message: "Line up the claw with the pad, then hit DROP!",
                playResult: "idle",
              })
            }
            className="rounded-full border-arcade-cyan/60 bg-arcade-navy/70 font-display text-arcade-cyan backdrop-blur hover:bg-arcade-cyan hover:text-arcade-navy"
          >
            <Gamepad2 className="size-4" />
            Skip to play
          </Button>
        </div>
      )}

      {/* Message toast */}
      {message && (
        <div className="pointer-events-none absolute left-1/2 top-6 z-10 -translate-x-1/2 md:top-10">
          <div
            className={`rounded-full border px-5 py-2 text-center font-display text-sm font-medium backdrop-blur md:text-lg ${
              won || playResult === "win"
                ? "border-arcade-yellow/70 bg-arcade-yellow/15 text-arcade-yellow"
                : "border-arcade-cyan/50 bg-arcade-navy/70 text-arcade-ink"
            }`}
          >
            {message}
          </div>
        </div>
      )}

      {/* Celebration CTA */}
      {phase === "celebrate" && (
        <div className="absolute bottom-10 left-1/2 z-10 -translate-x-1/2 text-center">
          <p className="mb-3 font-display text-lg text-arcade-ink/80">They did it — Popsie is won!</p>
          <Button
            size="lg"
            onClick={() =>
              setState({
                phase: "playable",
                cheer: false,
                message: "Your turn! Move the claw and hit DROP to grab Popsie.",
                playResult: "idle",
              })
            }
            className="rounded-full bg-arcade-pink px-8 font-display text-lg font-semibold text-arcade-ink shadow-[0_6px_24px_rgba(255,61,127,0.55)] hover:bg-arcade-pink/90"
          >
            <Sparkles className="size-5" />
            Play the claw yourself
          </Button>
        </div>
      )}

      {/* Playable controls */}
      {phase === "playable" && (
        <div className="absolute inset-x-0 bottom-0 z-10 flex items-end justify-between gap-4 p-5 md:p-8">
          {/* D-pad */}
          <div className="grid grid-cols-3 grid-rows-3 gap-2">
            <span />
            <DirButton label="Move back" axis="z" value={-1} icon={<ChevronUp className="size-6" />} />
            <span />
            <DirButton label="Move left" axis="x" value={-1} icon={<ChevronLeft className="size-6" />} />
            <span />
            <DirButton label="Move right" axis="x" value={1} icon={<ChevronRight className="size-6" />} />
            <span />
            <DirButton label="Move forward" axis="z" value={1} icon={<ChevronDown className="size-6" />} />
            <span />
          </div>

          {/* Drop button */}
          <button
            onClick={() => {
              sim.dropRequested = true
            }}
            className="flex size-28 flex-col items-center justify-center rounded-full border-4 border-arcade-yellow bg-arcade-pink font-display text-xl font-bold text-arcade-ink shadow-[0_8px_28px_rgba(255,61,127,0.6)] transition active:scale-95 md:size-32"
          >
            DROP
            <span className="mt-1 text-xs font-normal text-arcade-ink/70">grab it!</span>
          </button>
        </div>
      )}

      {/* hint */}
      {phase === "playable" && (
        <p className="pointer-events-none absolute left-1/2 top-24 z-10 -translate-x-1/2 text-center font-sans text-xs text-arcade-ink/50">
          Drag anywhere to orbit the machine
        </p>
      )}
    </main>
  )
}
