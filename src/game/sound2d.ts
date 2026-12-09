class SoundEngine2D {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureCtx(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AC) {
        this.ctx = new AC();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainVal = 0.08,
  ): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, freqEnd), now + duration);
      gain.gain.setValueAtTime(gainVal, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    } catch {
      // Ignore audio errors
    }
  }

  public playSlash(): void {
    this.tone(520, 140, 0.11, 'sawtooth', 0.055);
  }

  public playDash(): void {
    this.tone(320, 90, 0.14, 'triangle', 0.06);
  }

  public playGun(kind: 'soul_guitar' | 'kabucha' | 'acidum_rifle'): void {
    if (kind === 'soul_guitar') {
      this.tone(440, 660, 0.16, 'triangle', 0.07);
      this.tone(660, 880, 0.18, 'sine', 0.05);
    } else if (kind === 'kabucha') {
      this.tone(360, 120, 0.12, 'sawtooth', 0.06);
    } else {
      this.tone(240, 95, 0.12, 'square', 0.045);
    }
  }

  public playSkill(colorHint: 'fire' | 'cyan' | 'gold' | 'mochi' | 'thunder'): void {
    if (colorHint === 'thunder') {
      this.tone(860, 180, 0.24, 'sawtooth', 0.08);
    } else if (colorHint === 'gold') {
      this.tone(320, 520, 0.28, 'sine', 0.08);
      this.tone(160, 80, 0.3, 'triangle', 0.08);
    } else if (colorHint === 'cyan') {
      this.tone(540, 260, 0.22, 'triangle', 0.075);
    } else if (colorHint === 'mochi') {
      this.tone(210, 75, 0.24, 'sawtooth', 0.08);
    } else {
      this.tone(410, 110, 0.22, 'sawtooth', 0.08);
    }
  }

  public playRoar(): void {
    this.tone(145, 42, 0.65, 'sawtooth', 0.12);
    this.tone(95, 36, 0.65, 'triangle', 0.1);
  }

  public playLevelUp(): void {
    this.tone(523, 659, 0.14, 'triangle', 0.08);
    setTimeout(() => this.tone(659, 784, 0.16, 'triangle', 0.08), 80);
    setTimeout(() => this.tone(784, 1046, 0.25, 'sine', 0.09), 170);
  }

  public playRaceV3(): void {
    this.tone(360, 720, 0.25, 'sine', 0.09);
    this.tone(540, 1080, 0.32, 'triangle', 0.07);
  }
}

export const sound2D = new SoundEngine2D();
