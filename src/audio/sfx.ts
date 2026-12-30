class PixelSfxEngine {
  private ctx: AudioContext | null = null
  private lastPlayed: Record<string, number> = {}
  public enabled = true

  private ensureContext(): AudioContext | null {
    if (!this.enabled) return null
    if (typeof window === 'undefined') return null
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!AC) return null
      this.ctx = new AC()
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {})
    }
    return this.ctx
  }

  private throttle(key: string, minMs: number): boolean {
    const now = performance.now()
    if (now - (this.lastPlayed[key] ?? 0) < minMs) return false
    this.lastPlayed[key] = now
    return true
  }

  private tone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    gainVal: number,
    delay = 0
  ) {
    const ctx = this.ensureContext()
    if (!ctx) return
    const t0 = ctx.currentTime + delay
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, t0)
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), t0 + duration)
    gain.gain.setValueAtTime(gainVal, t0)
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(t0)
    osc.stop(t0 + duration + 0.01)
  }

  playHit() {
    if (!this.throttle('hit', 130)) return
    this.tone(240, 95, 0.07, 'square', 0.035)
  }

  playCrit() {
    if (!this.throttle('crit', 160)) return
    this.tone(520, 920, 0.09, 'triangle', 0.06)
    this.tone(760, 420, 0.08, 'square', 0.04, 0.04)
  }

  playKill() {
    if (!this.throttle('kill', 180)) return
    this.tone(330, 660, 0.1, 'square', 0.04)
  }

  playCoin() {
    if (!this.throttle('coin', 210)) return
    this.tone(988, 1319, 0.08, 'square', 0.04)
    this.tone(1319, 1568, 0.1, 'square', 0.035, 0.06)
  }

  playAnvil(success: boolean) {
    if (!this.throttle('anvil', 120)) return
    if (success) {
      this.tone(523, 784, 0.11, 'triangle', 0.07)
      this.tone(784, 1046, 0.16, 'square', 0.055, 0.09)
    } else {
      this.tone(220, 110, 0.18, 'sawtooth', 0.06)
    }
  }

  playLevelUp() {
    if (!this.throttle('lvl', 260)) return
    const notes = [523, 659, 784, 1046]
    notes.forEach((n, i) => this.tone(n, n * 1.02, 0.12, 'square', 0.05, i * 0.07))
  }

  playBossSpawn() {
    if (!this.throttle('boss', 400)) return
    this.tone(140, 65, 0.45, 'sawtooth', 0.09)
    this.tone(110, 55, 0.5, 'square', 0.07, 0.15)
  }

  playBossWin() {
    const notes = [523, 659, 784, 1046, 1318]
    notes.forEach((n, i) => this.tone(n, n, 0.16, 'triangle', 0.07, i * 0.085))
  }

  playSummon() {
    const notes = [440, 554, 659, 880, 1108]
    notes.forEach((n, i) => this.tone(n, n * 1.05, 0.1, 'triangle', 0.055, i * 0.055))
  }
}

export const sfx = new PixelSfxEngine()
