// Simple synthesized web audio effects (zero external files required, zero latency)

import { readJson, writeJson } from '../services/storage'

const MUTE_KEY = 'hungrybuseng:muted'

class SoundFX {
  private ctx: AudioContext | null = null
  muted = readJson(MUTE_KEY) === true

  setMuted(muted: boolean): void {
    this.muted = muted
    writeJson(MUTE_KEY, muted)
  }

  private getContext(): AudioContext | null {
    // Browsers block audio before the first tap, such as on a reloaded receipt
    if (typeof window === 'undefined' || this.muted || navigator.userActivation?.hasBeenActive === false) return null
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext
      if (AudioCtx) {
        this.ctx = new AudioCtx()
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume()
    }
    return this.ctx
  }

  playPop(): void {
    const ctx = this.getContext()
    if (!ctx) return
    try {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(440, ctx.currentTime)
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.08)

      gain.gain.setValueAtTime(0.15, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08)

      osc.connect(gain)
      gain.connect(ctx.destination)

      osc.start()
      osc.stop(ctx.currentTime + 0.08)
    } catch {
      // ignore
    }
  }

  playTick(): void {
    const ctx = this.getContext()
    if (!ctx) return
    try {
      const now = ctx.currentTime
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(600, now)
      osc.frequency.exponentialRampToValueAtTime(900, now + 0.03)

      gain.gain.setValueAtTime(0.08, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03)

      osc.connect(gain)
      gain.connect(ctx.destination)

      osc.start(now)
      osc.stop(now + 0.03)
    } catch {
      // ignore
    }
  }

  playWinner(): void {
    const ctx = this.getContext()
    if (!ctx) return
    try {
      const notes = [523.25, 659.25, 783.99, 1046.5] // C5, E5, G5, C6
      const start = ctx.currentTime
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'triangle'
        osc.frequency.setValueAtTime(freq, start + idx * 0.1)

        gain.gain.setValueAtTime(0.18, start + idx * 0.1)
        gain.gain.exponentialRampToValueAtTime(0.001, start + idx * 0.1 + 0.35)

        osc.connect(gain)
        gain.connect(ctx.destination)

        osc.start(start + idx * 0.1)
        osc.stop(start + idx * 0.1 + 0.35)
      })
    } catch {
      // ignore
    }
  }
}

export const soundFX = new SoundFX()
