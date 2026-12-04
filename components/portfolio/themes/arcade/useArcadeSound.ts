import { useEffect, useRef } from "react"

/**
 * The theme's sound effects: a tiny synth on the Web Audio API.
 *
 * It is silent until the visitor switches sound on, and the audio context is
 * only created the first time an effect actually plays (always after a click
 * or key press, so the browser allows it).
 *
 * lib/audio.ts is not used because these effects need pitch sweeps and noise
 * bursts, which its fixed-tone player cannot make.
 */
export type SfxName = "move" | "confirm" | "back" | "stage" | "seat"

interface Engine {
  context: AudioContext
  master: GainNode
  noise: AudioBuffer
}

let enabled = false
let engine: Engine | null = null

function getEngine(): Engine {
  if (!engine) {
    const context = new AudioContext()
    const master = context.createGain()
    master.gain.value = 0.22
    master.connect(context.destination)
    const noise = context.createBuffer(1, context.sampleRate * 0.2, context.sampleRate)
    const samples = noise.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    engine = { context, master, noise }
  }
  if (engine.context.state === "suspended") void engine.context.resume()
  return engine
}

/** A short tone, optionally sliding from `from` to `to` hertz. */
function tone({ context, master }: Engine, type: OscillatorType, from: number, to: number | null, at: number, length: number, volume: number): void {
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  oscillator.type = type
  oscillator.frequency.setValueAtTime(from, at)
  if (to) oscillator.frequency.exponentialRampToValueAtTime(to, at + length)
  gain.gain.setValueAtTime(volume, at)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
  oscillator.connect(gain)
  gain.connect(master)
  oscillator.start(at)
  oscillator.stop(at + length + 0.02)
}

/** A short burst of noise. */
function hiss({ context, master, noise }: Engine, at: number, length: number, volume: number): void {
  const source = context.createBufferSource()
  const gain = context.createGain()
  source.buffer = noise
  gain.gain.setValueAtTime(volume, at)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
  source.connect(gain)
  gain.connect(master)
  source.start(at)
  source.stop(at + length + 0.02)
}

const EFFECTS: Record<SfxName, (audio: Engine, at: number) => void> = {
  move: (audio, at) => tone(audio, "square", 880, null, at, 0.035, 0.25),
  confirm: (audio, at) => {
    tone(audio, "square", 660, null, at, 0.06, 0.3)
    tone(audio, "square", 990, null, at + 0.06, 0.09, 0.3)
  },
  back: (audio, at) => {
    tone(audio, "square", 440, null, at, 0.06, 0.3)
    tone(audio, "square", 330, null, at + 0.06, 0.09, 0.3)
  },
  stage: (audio, at) => {
    hiss(audio, at, 0.09, 0.25)
    tone(audio, "triangle", 220, 90, at, 0.16, 0.5)
  },
  seat: (audio, at) => {
    hiss(audio, at, 0.035, 0.6)
    tone(audio, "triangle", 150, 48, at, 0.2, 0.9)
    tone(audio, "square", 1320, null, at + 0.12, 0.05, 0.18)
  },
}

/** Plays an effect if sound is on. Safe to call from anywhere in the theme. */
export function playSfx(name: SfxName): void {
  if (!enabled) return
  try {
    const audio = getEngine()
    EFFECTS[name](audio, audio.context.currentTime)
  } catch {
    // Audio is a nicety; a browser that refuses it should not break anything.
  }
}

/** Keeps the synth in step with the visitor's sound setting and frees it when the theme unmounts. */
export function useArcadeSound(soundOn: boolean): void {
  const wasOn = useRef(soundOn)

  useEffect(() => {
    enabled = soundOn
    /* Confirm the switch with a sound, but stay quiet when a saved "on" is restored at load. */
    if (soundOn && !wasOn.current) playSfx("confirm")
    wasOn.current = soundOn
  }, [soundOn])

  useEffect(
    () => () => {
      enabled = false
      void engine?.context.close()
      engine = null
    },
    [],
  )
}
