class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientStarted = false;
  private ambientGain: GainNode | null = null;
  public muted = false;
  public cutsceneMuted = false;
  public volume = 0.7;

  private ensureCtx(): AudioContext | null {
    if (this.muted || this.cutsceneMuted || this.volume <= 0.001) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.volume;
        this.masterGain.connect(this.ctx.destination);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.masterGain) {
      this.masterGain.gain.value = this.muted || this.cutsceneMuted ? 0 : this.volume;
    }
    if (!this.ambientStarted && this.ctx && this.masterGain) {
      this.startAmbientPad();
    }
    return this.ctx;
  }

  private getOutputNode(): AudioNode | null {
    return this.masterGain ?? this.ctx?.destination ?? null;
  }

  public setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted || this.cutsceneMuted ? 0 : this.volume,
        this.ctx.currentTime,
        0.03,
      );
    }
  }

  public setMuted(m: boolean): void {
    this.muted = m;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        m || this.cutsceneMuted ? 0 : this.volume,
        this.ctx.currentTime,
        0.03,
      );
    }
  }

  public setCutsceneMuted(m: boolean): void {
    this.cutsceneMuted = m;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        m || this.muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.025,
      );
    }
  }

  private startAmbientPad(): void {
    if (!this.ctx || !this.masterGain || this.ambientStarted) return;
    this.ambientStarted = true;
    try {
      // Soft procedural ocean adventure drone pad (low volume)
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc1.type = 'sine';
      osc1.frequency.value = 130.81; // C3
      osc2.type = 'triangle';
      osc2.frequency.value = 196.0; // G3

      filter.type = 'lowpass';
      filter.frequency.value = 380;

      gain.gain.value = 0.035;
      this.ambientGain = gain;

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      osc1.start();
      osc2.start();
    } catch {
      // Ignore audio init restrictions
    }
  }

  public playPunch(): void {
    const ctx = this.ensureCtx();
    const out = this.getOutputNode();
    if (!ctx || !out) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.11);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playSlash(pitch = 1): void {
    const ctx = this.ensureCtx();
    const out = this.getOutputNode();
    if (!ctx || !out) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(620 * pitch, now);
    osc.frequency.exponentialRampToValueAtTime(160 * pitch, now + 0.14);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playDragonClawSlash(hitStep: number): void {
    const ctx = this.ensureCtx();
    const out = this.getOutputNode();
    if (!ctx || !out) return;
    const now = ctx.currentTime;

    if (hitStep === 3) {
      // Hit 4 Finisher: heavy claw slam + fire burst boom
      const sub = ctx.createOscillator();
      const roar = ctx.createOscillator();
      const gain = ctx.createGain();
      sub.type = 'triangle';
      sub.frequency.setValueAtTime(160, now);
      sub.frequency.exponentialRampToValueAtTime(38, now + 0.34);
      roar.type = 'sawtooth';
      roar.frequency.setValueAtTime(290, now);
      roar.frequency.exponentialRampToValueAtTime(65, now + 0.28);
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      sub.connect(gain);
      roar.connect(gain);
      gain.connect(out);
      sub.start(now);
      roar.start(now);
      sub.stop(now + 0.37);
      roar.stop(now + 0.37);
      return;
    }

    // Hit 1, 2 (diagonal claw slash) or Hit 3 (wide spin arc)
    const isWide = hitStep === 2;
    const osc = ctx.createOscillator();
    const flame = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(isWide ? 480 : hitStep === 0 ? 580 : 640, now);
    osc.frequency.exponentialRampToValueAtTime(isWide ? 110 : 140, now + (isWide ? 0.24 : 0.16));
    flame.type = 'triangle';
    flame.frequency.setValueAtTime(isWide ? 240 : 280, now);
    flame.frequency.exponentialRampToValueAtTime(75, now + (isWide ? 0.24 : 0.16));
    gain.gain.setValueAtTime(isWide ? 0.22 : 0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isWide ? 0.26 : 0.18));
    osc.connect(gain);
    flame.connect(gain);
    gain.connect(out);
    osc.start(now);
    flame.start(now);
    osc.stop(now + 0.27);
    flame.stop(now + 0.27);
  }

  public playHit(): void {
    const ctx = this.ensureCtx();
    const out = this.getOutputNode();
    if (!ctx || !out) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(45, now + 0.08);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playElemental(kind: 'flame' | 'ice' | 'rumble' | 'light' | 'dough' | 'gomu'): void {
    const ctx = this.ensureCtx();
    const out = this.getOutputNode();
    if (!ctx || !out) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (kind === 'flame') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(70, now + 0.32);
    } else if (kind === 'ice') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1150, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.24);
    } else if (kind === 'rumble') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.25);
    } else if (kind === 'light') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1400, now);
      osc.frequency.exponentialRampToValueAtTime(780, now + 0.2);
    } else if (kind === 'gomu') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(460, now + 0.08);
      osc.frequency.exponentialRampToValueAtTime(90, now + 0.28);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(85, now + 0.24);
    }

    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.35);
  }

  public playRubberSnap(pitch = 1): void {
    const ctx = this.ensureCtx();
    const out = this.getOutputNode();
    if (!ctx || !out) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(175 * pitch, now);
    osc.frequency.exponentialRampToValueAtTime(540 * pitch, now + 0.055);
    osc.frequency.exponentialRampToValueAtTime(110 * pitch, now + 0.16);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playSteamBurst(): void {
    const ctx = this.ensureCtx();
    const out = this.getOutputNode();
    if (!ctx || !out) return;
    const now = ctx.currentTime;
    const bufferSize = Math.floor(ctx.sampleRate * 0.35);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.45));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1800, now);
    filter.frequency.exponentialRampToValueAtTime(520, now + 0.34);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.26, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    noise.start(now);
  }

  public playDrumsOfLiberation(): void {
    const ctx = this.ensureCtx();
    const out = this.getOutputNode();
    if (!ctx || !out) return;
    // Iconic rhythmic heartbeat: DUM - DUT - DA - DA!
    const offsets = [0, 0.24, 0.42, 0.68];
    const freqs = [96, 118, 134, 152];
    offsets.forEach((off, idx) => {
      const now = ctx.currentTime + off;
      const osc = ctx.createOscillator();
      const sub = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freqs[idx], now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.22);
      sub.type = 'sine';
      sub.frequency.setValueAtTime(freqs[idx] * 0.55, now);
      sub.frequency.exponentialRampToValueAtTime(32, now + 0.25);
      gain.gain.setValueAtTime(idx === 0 || idx === 3 ? 0.32 : 0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.connect(gain);
      sub.connect(gain);
      gain.connect(out);
      osc.start(now);
      sub.start(now);
      osc.stop(now + 0.27);
      sub.stop(now + 0.27);
    });
  }

  public playNikaLaugh(): void {
    const ctx = this.ensureCtx();
    const out = this.getOutputNode();
    if (!ctx || !out) return;
    const pulses = [0, 0.14, 0.28, 0.44, 0.6];
    const pitches = [410, 490, 440, 530, 580];
    pulses.forEach((off, i) => {
      const now = ctx.currentTime + off;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(pitches[i], now);
      osc.frequency.exponentialRampToValueAtTime(pitches[i] * 1.16, now + 0.08);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.13);
    });
  }

  public playThunderCrack(): void {
    const ctx = this.ensureCtx();
    const out = this.getOutputNode();
    if (!ctx || !out) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const sub = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(85, now + 0.34);
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(140, now);
    sub.frequency.exponentialRampToValueAtTime(36, now + 0.42);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    osc.connect(gain);
    sub.connect(gain);
    gain.connect(out);
    osc.start(now);
    sub.start(now);
    osc.stop(now + 0.45);
    sub.stop(now + 0.45);
  }

  public playBajrangSlam(): void {
    const ctx = this.ensureCtx();
    const out = this.getOutputNode();
    if (!ctx || !out) return;
    const now = ctx.currentTime;
    const sub = ctx.createOscillator();
    const saw = ctx.createOscillator();
    const gain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(135, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + 0.9);
    saw.type = 'sawtooth';
    saw.frequency.setValueAtTime(310, now);
    saw.frequency.exponentialRampToValueAtTime(48, now + 0.75);
    gain.gain.setValueAtTime(0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
    sub.connect(gain);
    saw.connect(gain);
    gain.connect(out);
    sub.start(now);
    saw.start(now);
    sub.stop(now + 0.96);
    saw.stop(now + 0.96);
  }

  public playDragonRoar(): void {
    const ctx = this.ensureCtx();
    const out = this.getOutputNode();
    if (!ctx || !out) return;
    const now = ctx.currentTime;

    // Deep resonant growl + roaring sweep
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(165, now);
    osc1.frequency.exponentialRampToValueAtTime(52, now + 0.85);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(84, now);
    osc2.frequency.exponentialRampToValueAtTime(34, now + 0.9);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(720, now);
    filter.frequency.exponentialRampToValueAtTime(220, now + 0.9);

    gain.gain.setValueAtTime(0.02, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(out);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.96);
    osc2.stop(now + 0.96);
  }

  public playLaserBeam(): void {
    const ctx = this.ensureCtx();
    const out = this.getOutputNode();
    if (!ctx || !out) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const sub = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.52);

    sub.type = 'sine';
    sub.frequency.setValueAtTime(130, now);
    sub.frequency.exponentialRampToValueAtTime(55, now + 0.52);

    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.54);

    osc.connect(gain);
    sub.connect(gain);
    gain.connect(out);
    osc.start(now);
    sub.start(now);
    osc.stop(now + 0.55);
    sub.stop(now + 0.55);
  }

  public playDash(): void {
    const ctx = this.ensureCtx();
    const out = this.getOutputNode();
    if (!ctx || !out) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.exponentialRampToValueAtTime(700, now + 0.14);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playHaki(): void {
    const ctx = this.ensureCtx();
    const out = this.getOutputNode();
    if (!ctx || !out) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.exponentialRampToValueAtTime(380, now + 0.22);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playDodge(): void {
    const ctx = this.ensureCtx();
    const out = this.getOutputNode();
    if (!ctx || !out) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(750, now);
    osc.frequency.exponentialRampToValueAtTime(1250, now + 0.14);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playLevelUp(): void {
    const ctx = this.ensureCtx();
    const out = this.getOutputNode();
    if (!ctx || !out) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const now = ctx.currentTime + idx * 0.08;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.23);
    });
  }

  public playSahurDrum(): void {
    const ctx = this.ensureCtx();
    const out = this.getOutputNode();
    if (!ctx || !out) return;
    const now = ctx.currentTime;
    // Deep wooden bedug / taiko "TUNG! TUNG!" double-hit resonance
    [0, 0.14].forEach((offset, idx) => {
      const t = now + offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(idx === 0 ? 150 : 125, t);
      osc.frequency.exponentialRampToValueAtTime(46, t + 0.32);
      gain.gain.setValueAtTime(0.32, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.35);
    });
  }

  public playSonicBoom(): void {
    const ctx = this.ensureCtx();
    const out = this.getOutputNode();
    if (!ctx || !out) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.24);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.27);
  }

  public playSeriousPunch(): void {
    const ctx = this.ensureCtx();
    const out = this.getOutputNode();
    if (!ctx || !out) return;
    const now = ctx.currentTime;
    // Sub-bass air-tearing shockwave boom
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(110, now);
    sub.frequency.exponentialRampToValueAtTime(24, now + 0.75);
    subGain.gain.setValueAtTime(0.42, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.78);
    sub.connect(subGain);
    subGain.connect(out);
    sub.start(now);
    sub.stop(now + 0.8);

    const crack = ctx.createOscillator();
    const crackGain = ctx.createGain();
    crack.type = 'sawtooth';
    crack.frequency.setValueAtTime(520, now);
    crack.frequency.exponentialRampToValueAtTime(42, now + 0.45);
    crackGain.gain.setValueAtTime(0.26, now);
    crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
    crack.connect(crackGain);
    crackGain.connect(out);
    crack.start(now);
    crack.stop(now + 0.48);
  }

  public playDeathPunchCutscene(): void {
    const ctx = this.ensureCtx();
    const out = this.getOutputNode();
    if (!ctx || !out) return;
    const now = ctx.currentTime;
    // Ominous slow-mo heartbeat + rising dread + colossal impact
    [0, 0.55].forEach((offset) => {
      const t = now + offset;
      const hb = ctx.createOscillator();
      const hbGain = ctx.createGain();
      hb.type = 'sine';
      hb.frequency.setValueAtTime(68, t);
      hb.frequency.exponentialRampToValueAtTime(28, t + 0.25);
      hbGain.gain.setValueAtTime(0.32, t);
      hbGain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      hb.connect(hbGain);
      hbGain.connect(out);
      hb.start(t);
      hb.stop(t + 0.3);
    });
    const rise = ctx.createOscillator();
    const riseGain = ctx.createGain();
    rise.type = 'sawtooth';
    rise.frequency.setValueAtTime(90, now + 0.8);
    rise.frequency.exponentialRampToValueAtTime(440, now + 1.85);
    riseGain.gain.setValueAtTime(0.001, now + 0.8);
    riseGain.gain.linearRampToValueAtTime(0.22, now + 1.82);
    riseGain.gain.exponentialRampToValueAtTime(0.001, now + 1.9);
    rise.connect(riseGain);
    riseGain.connect(out);
    rise.start(now + 0.8);
    rise.stop(now + 1.92);
  }

  public playGear6Heartbeat135(strong = true): void {
    const ctx = this.ensureCtx();
    const out = this.getOutputNode();
    if (!ctx || !out) return;
    const now = ctx.currentTime;
    const gainScale = strong ? 1.0 : 0.72;
    const pitchScale = strong ? 1.0 : 1.08;
    // 135 BPM (~0.444s/beat) iconic "DUM-DUT-DA-DA!" Drums of Liberation rhythm
    const hits = [
      { t: 0.0, freq: 92, endFreq: 34, gain: 0.44, dur: 0.19 },
      { t: 0.13, freq: 118, endFreq: 42, gain: 0.34, dur: 0.14 },
      { t: 0.25, freq: 132, endFreq: 48, gain: 0.28, dur: 0.11 },
      { t: 0.35, freq: 148, endFreq: 52, gain: 0.36, dur: 0.14 },
    ];
    for (const h of hits) {
      const start = now + h.t;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(h.freq * pitchScale, start);
      osc.frequency.exponentialRampToValueAtTime(h.endFreq * pitchScale, start + h.dur);
      g.gain.setValueAtTime(h.gain * gainScale, start);
      g.gain.exponentialRampToValueAtTime(0.001, start + h.dur + 0.02);
      osc.connect(g);
      g.connect(out);
      osc.start(start);
      osc.stop(start + h.dur + 0.03);
    }
  }

  public playGear6ImpactBoom(): void {
    const ctx = this.ensureCtx();
    const out = this.getOutputNode();
    if (!ctx || !out) return;
    const now = ctx.currentTime;
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(145, now);
    sub.frequency.exponentialRampToValueAtTime(22, now + 0.52);
    subGain.gain.setValueAtTime(0.46, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    sub.connect(subGain);
    subGain.connect(out);
    sub.start(now);
    sub.stop(now + 0.57);

    const crack = ctx.createOscillator();
    const crackGain = ctx.createGain();
    crack.type = 'square';
    crack.frequency.setValueAtTime(760, now);
    crack.frequency.exponentialRampToValueAtTime(85, now + 0.18);
    crackGain.gain.setValueAtTime(0.24, now);
    crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    crack.connect(crackGain);
    crackGain.connect(out);
    crack.start(now);
    crack.stop(now + 0.22);
  }

  public playGlitchSurge(): void {
    const ctx = this.ensureCtx();
    const out = this.getOutputNode();
    if (!ctx || !out) return;
    const now = ctx.currentTime;
    const freqs = [880, 320, 1460, 220, 1840];
    freqs.forEach((f, idx) => {
      const t = now + idx * 0.045;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.setValueAtTime(f * 0.55, t + 0.02);
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      osc.connect(g);
      g.connect(out);
      osc.start(t);
      osc.stop(t + 0.055);
    });
  }

  public playNuclearBoom(): void {
    const ctx = this.ensureCtx();
    const out = this.getOutputNode();
    if (!ctx || !out) return;
    const now = ctx.currentTime;

    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(118, now);
    sub.frequency.exponentialRampToValueAtTime(20, now + 1.45);
    subGain.gain.setValueAtTime(0.48, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
    sub.connect(subGain);
    subGain.connect(out);
    sub.start(now);
    sub.stop(now + 1.55);

    const roar = ctx.createOscillator();
    const roarGain = ctx.createGain();
    roar.type = 'sawtooth';
    roar.frequency.setValueAtTime(280, now);
    roar.frequency.exponentialRampToValueAtTime(38, now + 1.2);
    roarGain.gain.setValueAtTime(0.28, now);
    roarGain.gain.exponentialRampToValueAtTime(0.001, now + 1.25);
    roar.connect(roarGain);
    roarGain.connect(out);
    roar.start(now);
    roar.stop(now + 1.28);
  }

  public playErrorChainLock(): void {
    const ctx = this.ensureCtx();
    const out = this.getOutputNode();
    if (!ctx || !out) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1180, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.28);
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(g);
    g.connect(out);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  public playHackerConfirm(): void {
    const ctx = this.ensureCtx();
    const out = this.getOutputNode();
    if (!ctx || !out) return;
    const now = ctx.currentTime;
    [520, 780, 1180].forEach((f, idx) => {
      const t = now + idx * 0.055;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.2, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(g);
      g.connect(out);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  }

  public playKrakenRoar(): void {
    const ctx = this.ensureCtx();
    const out = this.getOutputNode();
    if (!ctx || !out) return;
    const now = ctx.currentTime;
    const sub = ctx.createOscillator();
    const growl = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(92, now);
    sub.frequency.exponentialRampToValueAtTime(26, now + 1.25);
    growl.type = 'sawtooth';
    growl.frequency.setValueAtTime(135, now);
    growl.frequency.exponentialRampToValueAtTime(42, now + 1.15);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(480, now);
    filter.frequency.exponentialRampToValueAtTime(140, now + 1.2);
    g.gain.setValueAtTime(0.02, now);
    g.gain.linearRampToValueAtTime(0.38, now + 0.16);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.3);
    sub.connect(filter);
    growl.connect(filter);
    filter.connect(g);
    g.connect(out);
    sub.start(now);
    growl.start(now);
    sub.stop(now + 1.32);
    growl.stop(now + 1.32);
  }

  public dispose(): void {
    if (this.ambientGain) {
      this.ambientGain.disconnect();
      this.ambientGain = null;
    }
  }
}

export const soundFX = new SoundEngine();
