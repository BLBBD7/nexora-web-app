/**
 * 2027 Pro Procedural Web Audio API Engine for NEXORA.
 * Features a master compressor/limiter, pre-baked noise buffer, multi-layered
 * weapon synthesis (AR / Shotgun / Rail-Sniper), RPM/gear-scaled dual-oscillator
 * sports car engine with tire screech & nitro whoosh, glass/crate shatter,
 * hitmarkers, shared loot chimes, and a toggleable futuristic synth-bass groove.
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private muted = false;
  private musicEnabled = true;
  private musicMode: 'lobby' | 'action' = 'lobby';
  private musicTimer: number | null = null;
  private musicStep = 0;

  // Vehicle engine rig
  private engineOscA: OscillatorNode | null = null;
  private engineOscB: OscillatorNode | null = null;
  private engineSub: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;
  private screechSrc: AudioBufferSourceNode | null = null;
  private screechFilter: BiquadFilterNode | null = null;
  private screechGain: GainNode | null = null;
  private lastGear = 0;
  private lastSirenTime = 0;

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        const saved = window.localStorage.getItem('block_city_royale_music');
        if (saved === 'off') this.musicEnabled = false;
      } catch {
        // ignore
      }
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(mute ? 0 : 0.85, this.ctx.currentTime, 0.04);
    }
    if (mute) {
      this.stopMusicLoop();
    } else if (this.musicEnabled && this.ctx?.state === 'running') {
      this.startMusicLoop();
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem('block_city_royale_music', enabled ? 'on' : 'off');
      } catch {
        // ignore
      }
    }
    if (!enabled || this.muted) {
      this.stopMusicLoop();
    } else if (this.ctx?.state === 'running') {
      this.startMusicLoop();
    }
  }

  public setMusicMode(mode: 'lobby' | 'action'): void {
    this.musicMode = mode;
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.setupMasterBus(this.ctx);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx
        .resume()
        .then(() => {
          if (this.musicEnabled && !this.muted) this.startMusicLoop();
        })
        .catch(() => {});
    } else if (this.ctx?.state === 'running' && this.musicEnabled && !this.muted) {
      this.startMusicLoop();
    }
  }

  private setupMasterBus(ctx: AudioContext): void {
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 18;
    comp.ratio.value = 6;
    comp.attack.value = 0.004;
    comp.release.value = 0.18;

    const master = ctx.createGain();
    master.gain.value = this.muted ? 0 : 0.85;

    comp.connect(master);
    master.connect(ctx.destination);
    this.compressor = comp;
    this.masterGain = master;

    // Pre-generate 2 seconds of white noise
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      ch[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
  }

  private ready(): { ctx: AudioContext; out: AudioNode } | null {
    if (this.muted) return null;
    if (!this.ctx) this.unlock();
    if (!this.ctx || !this.compressor || this.ctx.state !== 'running') return null;
    return { ctx: this.ctx, out: this.compressor };
  }

  private startMusicLoop(): void {
    if (this.musicTimer !== null || !this.musicEnabled || this.muted) return;
    // 116 BPM eighth-note grid (~258ms per 8th)
    this.musicTimer = window.setInterval(() => {
      if (!this.musicEnabled || this.muted) return;
      const r = this.ready();
      if (!r) return;
      this.triggerGrooveStep(r.ctx, r.out, this.musicStep);
      this.musicStep = (this.musicStep + 1) % 16;
    }, 258);
  }

  private stopMusicLoop(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private triggerGrooveStep(ctx: AudioContext, out: AudioNode, step: number): void {
    const t = ctx.currentTime;
    const isAction = this.musicMode === 'action';
    const gainScale = isAction ? 1.0 : 0.62;

    // Soft futuristic kick on 0, 4, 8, 12 (+ syncopation in action mode)
    if (step % 4 === 0 || (isAction && step === 14)) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(isAction ? 112 : 95, t);
      osc.frequency.exponentialRampToValueAtTime(38, t + 0.14);
      g.gain.setValueAtTime(0.11 * gainScale, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(g).connect(out);
      osc.start(t);
      osc.stop(t + 0.2);
    }

    // Tight offbeat synth hi-hat
    if (this.noiseBuffer && (step % 2 === 1 || (isAction && step % 4 === 2))) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = isAction ? 7400 : 8400;
      const g = ctx.createGain();
      g.gain.setValueAtTime((step % 2 === 1 ? 0.022 : 0.012) * gainScale, t);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.045);
      src.connect(hp).connect(g).connect(out);
      src.start(t, Math.random() * 1.2, 0.05);
    }

    // Warm 2027 synth-bass progression (C minor / Ab / Bb / G)
    const bassNotes = [65.41, 65.41, 77.78, 65.41, 51.91, 51.91, 58.27, 51.91, 58.27, 58.27, 65.41, 58.27, 49.0, 49.0, 58.27, 65.41];
    const shouldPlayBass = isAction ? step % 2 === 0 || step === 7 || step === 15 : step % 4 === 0 || step % 4 === 2;
    if (shouldPlayBass) {
      const freq = bassNotes[step];
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      lp.type = 'lowpass';
      lp.Q.value = 3.2;
      lp.frequency.setValueAtTime(isAction ? 460 : 280, t);
      lp.frequency.exponentialRampToValueAtTime(110, t + 0.22);
      g.gain.setValueAtTime(0.052 * gainScale, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(lp).connect(g).connect(out);
      osc.start(t);
      osc.stop(t + 0.25);
    }

    // Atmospheric shimmer pad chord hit on downbeat
    if (step === 0 || step === 8) {
      const chord = step === 0 ? [261.63, 311.13, 392.0] : [233.08, 293.66, 349.23];
      chord.forEach((f) => {
        const osc = ctx.createOscillator();
        const lp = ctx.createBiquadFilter();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t);
        lp.type = 'lowpass';
        lp.frequency.value = isAction ? 1050 : 720;
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.015 * gainScale, t + 0.12);
        g.gain.exponentialRampToValueAtTime(0.0008, t + 1.85);
        osc.connect(lp).connect(g).connect(out);
        osc.start(t);
        osc.stop(t + 1.9);
      });
    }
  }

  public playClick(): void {
    const r = this.ready();
    if (!r) return;
    const { ctx, out } = r;
    const t = ctx.currentTime;
    // Tactile dual-transient UI click
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(920, t);
    osc.frequency.exponentialRampToValueAtTime(340, t + 0.032);
    g.gain.setValueAtTime(0.09, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.038);
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(t + 0.042);

    const tick = ctx.createOscillator();
    const tg = ctx.createGain();
    tick.type = 'sine';
    tick.frequency.setValueAtTime(2100, t);
    tg.gain.setValueAtTime(0.04, t);
    tg.gain.exponentialRampToValueAtTime(0.001, t + 0.014);
    tick.connect(tg).connect(out);
    tick.start(t);
    tick.stop(t + 0.018);
  }

  public playWeaponShot(weapon: 'rifle' | 'shotgun' | 'sniper', suppressed = false): void {
    const r = this.ready();
    if (!r) return;
    const { ctx, out } = r;
    const t = ctx.currentTime;
    const volScale = suppressed ? 0.58 : 1.0;

    if (weapon === 'rifle') {
      // Layer 1: Punchy sub-bass kick
      const sub = ctx.createOscillator();
      const subG = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(165, t);
      sub.frequency.exponentialRampToValueAtTime(42, t + 0.09);
      subG.gain.setValueAtTime(0.32 * volScale, t);
      subG.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      sub.connect(subG).connect(out);
      sub.start(t);
      sub.stop(t + 0.11);

      // Layer 2: Filtered noise transient crack
      if (this.noiseBuffer) {
        const noise = ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.value = suppressed ? 1.8 : 0.9;
        bp.frequency.setValueAtTime(suppressed ? 1400 : 2550, t);
        bp.frequency.exponentialRampToValueAtTime(520, t + 0.075);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime((suppressed ? 0.14 : 0.28) * volScale, t);
        ng.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
        noise.connect(bp).connect(ng).connect(out);
        noise.start(t, Math.random() * 0.9, 0.095);
      }

      // Layer 3: Metallic bolt snap click
      const bolt = ctx.createOscillator();
      const boltG = ctx.createGain();
      bolt.type = 'triangle';
      bolt.frequency.setValueAtTime(1850, t + 0.012);
      bolt.frequency.exponentialRampToValueAtTime(3400, t + 0.032);
      boltG.gain.setValueAtTime(0.08 * volScale, t + 0.012);
      boltG.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
      bolt.connect(boltG).connect(out);
      bolt.start(t + 0.012);
      bolt.stop(t + 0.05);
    } else if (weapon === 'shotgun') {
      // Heavy bass boom
      const boom = ctx.createOscillator();
      const boomG = ctx.createGain();
      boom.type = 'sine';
      boom.frequency.setValueAtTime(132, t);
      boom.frequency.exponentialRampToValueAtTime(28, t + 0.26);
      boomG.gain.setValueAtTime(0.46 * volScale, t);
      boomG.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      boom.connect(boomG).connect(out);
      boom.start(t);
      boom.stop(t + 0.3);

      // Wide scatter crackle burst
      if (this.noiseBuffer) {
        const blast = ctx.createBufferSource();
        blast.buffer = this.noiseBuffer;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(suppressed ? 1800 : 3800, t);
        lp.frequency.exponentialRampToValueAtTime(240, t + 0.24);
        const bg = ctx.createGain();
        bg.gain.setValueAtTime(0.42 * volScale, t);
        bg.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
        blast.connect(lp).connect(bg).connect(out);
        blast.start(t, Math.random() * 0.7, 0.28);

        // Secondary metallic pellet rattle
        const tail = ctx.createBufferSource();
        tail.buffer = this.noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1600, t + 0.03);
        bp.Q.value = 1.6;
        const tg = ctx.createGain();
        tg.gain.setValueAtTime(0.16 * volScale, t + 0.03);
        tg.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        tail.connect(bp).connect(tg).connect(out);
        tail.start(t + 0.03, Math.random() * 0.7, 0.2);
      }
    } else {
      // Rail-Sniper: high-voltage capacitor discharge + supersonic crack + sub tail
      const charge = ctx.createOscillator();
      const chG = ctx.createGain();
      charge.type = 'sawtooth';
      charge.frequency.setValueAtTime(320, t);
      charge.frequency.exponentialRampToValueAtTime(2800, t + 0.045);
      charge.frequency.exponentialRampToValueAtTime(190, t + 0.24);
      const chLp = ctx.createBiquadFilter();
      chLp.type = 'bandpass';
      chLp.Q.value = 2.4;
      chLp.frequency.setValueAtTime(1900, t);
      chLp.frequency.exponentialRampToValueAtTime(420, t + 0.26);
      chG.gain.setValueAtTime(0.24 * volScale, t);
      chG.gain.exponentialRampToValueAtTime(0.001, t + 0.29);
      charge.connect(chLp).connect(chG).connect(out);
      charge.start(t);
      charge.stop(t + 0.3);

      const sub = ctx.createOscillator();
      const subG = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(150, t + 0.01);
      sub.frequency.exponentialRampToValueAtTime(30, t + 0.34);
      subG.gain.setValueAtTime(0.42 * volScale, t + 0.01);
      subG.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      sub.connect(subG).connect(out);
      sub.start(t + 0.01);
      sub.stop(t + 0.38);

      if (this.noiseBuffer) {
        const crack = ctx.createBufferSource();
        crack.buffer = this.noiseBuffer;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(1800, t + 0.008);
        const cg = ctx.createGain();
        cg.gain.setValueAtTime(0.32 * volScale, t + 0.008);
        cg.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
        crack.connect(hp).connect(cg).connect(out);
        crack.start(t + 0.008, Math.random() * 0.8, 0.15);
      }
    }
  }

  public playBlaster(tier: 1 | 2 | 3 = 1): void {
    this.playWeaponShot(tier === 3 ? 'sniper' : tier === 2 ? 'shotgun' : 'rifle', false);
  }

  public playHitMarker(crit = false): void {
    const r = this.ready();
    if (!r) return;
    const { ctx, out } = r;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = crit ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(crit ? 2250 : 1480, t);
    osc.frequency.exponentialRampToValueAtTime(crit ? 3100 : 1120, t + 0.036);
    g.gain.setValueAtTime(crit ? 0.11 : 0.075, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(t + 0.05);
  }

  public playSharedLoot(): void {
    const r = this.ready();
    if (!r) return;
    const { ctx, out } = r;
    const t = ctx.currentTime;
    [587.33, 880, 1174.66].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t + i * 0.055);
      g.gain.setValueAtTime(0.065, t + i * 0.055);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.055 + 0.18);
      osc.connect(g).connect(out);
      osc.start(t + i * 0.055);
      osc.stop(t + i * 0.055 + 0.2);
    });
  }

  public playBuild(): void {
    const r = this.ready();
    if (!r) return;
    const { ctx, out } = r;
    const t = ctx.currentTime;
    [260, 390, 585, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t + idx * 0.025);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.12, t + idx * 0.025 + 0.07);
      lp.type = 'lowpass';
      lp.frequency.value = 1800;
      g.gain.setValueAtTime(0.075, t + idx * 0.025);
      g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.025 + 0.095);
      osc.connect(lp).connect(g).connect(out);
      osc.start(t + idx * 0.025);
      osc.stop(t + idx * 0.025 + 0.11);
    });
  }

  public playCrateBreak(): void {
    const r = this.ready();
    if (!r) return;
    const { ctx, out } = r;
    const t = ctx.currentTime;
    if (this.noiseBuffer) {
      // Wood/crate punch crunch
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1400, t);
      lp.frequency.exponentialRampToValueAtTime(180, t + 0.18);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.28, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      n.connect(lp).connect(g).connect(out);
      n.start(t, Math.random() * 0.5, 0.22);
    }
    // Crisp glass/energy shard tinkles
    [2100, 2950, 3600].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f + Math.random() * 350, t + i * 0.022);
      g.gain.setValueAtTime(0.045, t + i * 0.022);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.022 + 0.11);
      osc.connect(g).connect(out);
      osc.start(t + i * 0.022);
      osc.stop(t + i * 0.022 + 0.12);
    });
  }

  public playExplosion(): void {
    const r = this.ready();
    if (!r) return;
    const { ctx, out } = r;
    const t = ctx.currentTime;
    // Deep sub-drop shockwave
    const sub = ctx.createOscillator();
    const subG = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(110, t);
    sub.frequency.exponentialRampToValueAtTime(24, t + 0.48);
    subG.gain.setValueAtTime(0.5, t);
    subG.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    sub.connect(subG).connect(out);
    sub.start(t);
    sub.stop(t + 0.52);

    if (this.noiseBuffer) {
      const roar = ctx.createBufferSource();
      roar.buffer = this.noiseBuffer;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(950, t);
      lp.frequency.exponentialRampToValueAtTime(65, t + 0.52);
      const rg = ctx.createGain();
      rg.gain.setValueAtTime(0.38, t);
      rg.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      roar.connect(lp).connect(rg).connect(out);
      roar.start(t, Math.random() * 0.4, 0.56);
    }
  }

  public playNitro(): void {
    const r = this.ready();
    if (!r || !this.noiseBuffer) return;
    const { ctx, out } = r;
    const t = ctx.currentTime;
    const n = ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.1;
    bp.frequency.setValueAtTime(260, t);
    bp.frequency.exponentialRampToValueAtTime(1450, t + 0.14);
    bp.frequency.exponentialRampToValueAtTime(320, t + 0.42);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.01, t);
    g.gain.linearRampToValueAtTime(0.24, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.44);
    n.connect(bp).connect(g).connect(out);
    n.start(t, Math.random() * 0.5, 0.46);
  }

  public playGearShift(): void {
    const r = this.ready();
    if (!r || !this.noiseBuffer) return;
    const { ctx, out } = r;
    const t = ctx.currentTime;
    const n = ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 700;
    bp.Q.value = 2.0;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.14, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
    n.connect(bp).connect(g).connect(out);
    n.start(t, Math.random() * 0.8, 0.08);
  }

  public playCoin(): void {
    const r = this.ready();
    if (!r) return;
    const { ctx, out } = r;
    const t = ctx.currentTime;
    [987.77, 1318.51].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t + i * 0.05);
      g.gain.setValueAtTime(0.085, t + i * 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.05 + 0.16);
      osc.connect(g).connect(out);
      osc.start(t + i * 0.05);
      osc.stop(t + i * 0.05 + 0.18);
    });
  }

  public playChestOpen(): void {
    const r = this.ready();
    if (!r) return;
    const { ctx, out } = r;
    const t = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t + i * 0.055);
      g.gain.setValueAtTime(0.1, t + i * 0.055);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.055 + 0.28);
      osc.connect(g).connect(out);
      osc.start(t + i * 0.055);
      osc.stop(t + i * 0.055 + 0.3);
    });
  }

  public playPortal(): void {
    const r = this.ready();
    if (!r) return;
    const { ctx, out } = r;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(180, t);
    osc.frequency.exponentialRampToValueAtTime(1320, t + 0.38);
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(t + 0.42);
  }

  public playVictory(): void {
    const r = this.ready();
    if (!r) return;
    const { ctx, out } = r;
    const t = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t + i * 0.07);
      g.gain.setValueAtTime(0.11, t + i * 0.07);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.07 + 0.55);
      osc.connect(g).connect(out);
      osc.start(t + i * 0.07);
      osc.stop(t + i * 0.07 + 0.58);
    });
  }

  public playHit(): void {
    const r = this.ready();
    if (!r) return;
    const { ctx, out } = r;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(195, t);
    osc.frequency.exponentialRampToValueAtTime(52, t + 0.12);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 540;
    g.gain.setValueAtTime(0.16, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    osc.connect(lp).connect(g).connect(out);
    osc.start(t);
    osc.stop(t + 0.15);
  }

  public playEmote(): void {
    const r = this.ready();
    if (!r) return;
    const { ctx, out } = r;
    const t = ctx.currentTime;
    [440, 554.37, 659.25].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t + i * 0.05);
      g.gain.setValueAtTime(0.08, t + i * 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.05 + 0.14);
      osc.connect(g).connect(out);
      osc.start(t + i * 0.05);
      osc.stop(t + i * 0.05 + 0.16);
    });
  }

  public updateEngine(
    inVehicle: boolean,
    speedRatio: number,
    boosting: boolean,
    drifting = false,
    gear = 1,
  ): void {
    const r = this.ready();
    if (!r || !inVehicle) {
      if (this.engineGain && this.ctx) {
        this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.09);
      }
      if (this.screechGain && this.ctx) {
        this.screechGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.06);
      }
      this.lastGear = 0;
      return;
    }

    const { ctx, out } = r;
    if (!this.engineOscA || !this.engineGain || !this.engineFilter) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.value = 3.2;
      filter.frequency.value = 320;

      const gain = ctx.createGain();
      gain.gain.value = 0;

      const oscA = ctx.createOscillator();
      oscA.type = 'sawtooth';
      oscA.frequency.value = 60;

      const oscB = ctx.createOscillator();
      oscB.type = 'sawtooth';
      oscB.frequency.value = 90;

      const sub = ctx.createOscillator();
      sub.type = 'sine';
      sub.frequency.value = 30;

      const gB = ctx.createGain();
      gB.gain.value = 0.55;
      const gSub = ctx.createGain();
      gSub.gain.value = 0.7;

      oscA.connect(filter);
      oscB.connect(gB).connect(filter);
      sub.connect(gSub).connect(filter);
      filter.connect(gain).connect(out);

      oscA.start();
      oscB.start();
      sub.start();

      this.engineOscA = oscA;
      this.engineOscB = oscB;
      this.engineSub = sub;
      this.engineFilter = filter;
      this.engineGain = gain;

      if (this.noiseBuffer) {
        const screech = ctx.createBufferSource();
        screech.buffer = this.noiseBuffer;
        screech.loop = true;
        const sf = ctx.createBiquadFilter();
        sf.type = 'bandpass';
        sf.frequency.value = 1950;
        sf.Q.value = 5.5;
        const sg = ctx.createGain();
        sg.gain.value = 0;
        screech.connect(sf).connect(sg).connect(out);
        screech.start();
        this.screechSrc = screech;
        this.screechFilter = sf;
        this.screechGain = sg;
      }
    }

    if (this.lastGear > 0 && gear !== this.lastGear && Math.abs(speedRatio) > 0.15) {
      this.playGearShift();
    }
    this.lastGear = gear;

    // Gear-scaled RPM curve for authentic sports car growl
    const absSpd = Math.min(1.5, Math.abs(speedRatio));
    const gearNorm = Math.max(1, Math.abs(gear));
    const rpmBase = 48 + ((absSpd * 3.8) % 1.0) * 62 + gearNorm * 14 + (boosting ? 36 : 0);

    this.engineOscA.frequency.setTargetAtTime(rpmBase, ctx.currentTime, 0.045);
    this.engineOscB?.frequency.setTargetAtTime(rpmBase * 1.498, ctx.currentTime, 0.045);
    this.engineSub?.frequency.setTargetAtTime(rpmBase * 0.5, ctx.currentTime, 0.045);
    this.engineFilter.frequency.setTargetAtTime(
      240 + absSpd * 560 + (boosting ? 380 : 0),
      ctx.currentTime,
      0.06,
    );
    this.engineGain.gain.setTargetAtTime(
      boosting ? 0.125 : 0.048 + absSpd * 0.042,
      ctx.currentTime,
      0.06,
    );

    if (this.screechGain && this.screechFilter) {
      const screechLevel = drifting && absSpd > 0.25 ? Math.min(0.085, absSpd * 0.07) : 0;
      this.screechGain.gain.setTargetAtTime(screechLevel, ctx.currentTime, 0.04);
      this.screechFilter.frequency.setTargetAtTime(1750 + absSpd * 550, ctx.currentTime, 0.05);
    }
  }

  public maybePlaySiren(wantedStars: number): void {
    if (wantedStars < 2) return;
    const r = this.ready();
    if (!r) return;
    const { ctx, out } = r;
    const now = performance.now();
    const interval = wantedStars >= 4 ? 1350 : 2300;
    if (now - this.lastSirenTime < interval) return;
    this.lastSirenTime = now;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(640, t);
    osc.frequency.linearRampToValueAtTime(860, t + 0.24);
    osc.frequency.linearRampToValueAtTime(640, t + 0.48);
    g.gain.setValueAtTime(0.032, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.52);
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(t + 0.54);
  }

  public playNeonBlaster(): void {
    const r = this.ready();
    if (!r) return;
    const { ctx, out } = r;
    const t = ctx.currentTime;
    // Playful bouncy futuristic laser-pop
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    const base = 520 + Math.random() * 140;
    osc.frequency.setValueAtTime(base * 1.65, t);
    osc.frequency.exponentialRampToValueAtTime(base * 0.48, t + 0.11);
    g.gain.setValueAtTime(0.11, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(t + 0.14);

    // Bright harmonic bubble overtone
    const hi = ctx.createOscillator();
    const hg = ctx.createGain();
    hi.type = 'triangle';
    hi.frequency.setValueAtTime(base * 2.4, t);
    hi.frequency.exponentialRampToValueAtTime(base * 1.15, t + 0.08);
    hg.gain.setValueAtTime(0.045, t);
    hg.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    hi.connect(hg).connect(out);
    hi.start(t);
    hi.stop(t + 0.1);
  }

  public playNeonSplash(): void {
    const r = this.ready();
    if (!r) return;
    const { ctx, out } = r;
    const t = ctx.currentTime;
    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1600 + Math.random() * 900, t);
      bp.frequency.exponentialRampToValueAtTime(620, t + 0.09);
      bp.Q.value = 2.4;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.07, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      src.connect(bp).connect(g).connect(out);
      src.start(t, Math.random() * 1.2, 0.11);
    }
    const pop = ctx.createOscillator();
    const pg = ctx.createGain();
    pop.type = 'sine';
    pop.frequency.setValueAtTime(380 + Math.random() * 140, t);
    pop.frequency.exponentialRampToValueAtTime(160, t + 0.065);
    pg.gain.setValueAtTime(0.06, t);
    pg.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    pop.connect(pg).connect(out);
    pop.start(t);
    pop.stop(t + 0.075);
  }

  public playSparklePop(): void {
    const r = this.ready();
    if (!r) return;
    const { ctx, out } = r;
    const t = ctx.currentTime;
    const notes = [880, 1174.66, 1567.98, 1760];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const st = t + idx * 0.03;
      osc.frequency.setValueAtTime(f, st);
      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(0.055, st + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0008, st + 0.18);
      osc.connect(g).connect(out);
      osc.start(st);
      osc.stop(st + 0.2);
    });
  }

  public playTargetPop(): void {
    const r = this.ready();
    if (!r) return;
    const { ctx, out } = r;
    const t = ctx.currentTime;
    const notes = [523.25, 659.25, 1046.5];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const st = t + idx * 0.04;
      osc.frequency.setValueAtTime(f, st);
      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(0.085, st + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.22);
      osc.connect(g).connect(out);
      osc.start(st);
      osc.stop(st + 0.24);
    });
  }

  public playGrappleZip(): void {
    const r = this.ready();
    if (!r) return;
    const { ctx, out } = r;
    const t = ctx.currentTime;

    // 1. Crisp mechanical hook latch click
    const latch = ctx.createOscillator();
    const lg = ctx.createGain();
    latch.type = 'square';
    latch.frequency.setValueAtTime(1600, t);
    latch.frequency.exponentialRampToValueAtTime(420, t + 0.032);
    lg.gain.setValueAtTime(0.11, t);
    lg.gain.exponentialRampToValueAtTime(0.001, t + 0.038);
    latch.connect(lg).connect(out);
    latch.start(t);
    latch.stop(t + 0.042);

    // 2. Electric reel zip rise
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(480, t + 0.02);
    bp.frequency.exponentialRampToValueAtTime(2900, t + 0.34);
    bp.Q.value = 3.2;
    osc.frequency.setValueAtTime(190, t + 0.02);
    osc.frequency.exponentialRampToValueAtTime(1040, t + 0.34);
    g.gain.setValueAtTime(0.095, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
    osc.connect(bp).connect(g).connect(out);
    osc.start(t + 0.02);
    osc.stop(t + 0.44);

    // 3. Air-whoosh noise rush
    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const nbp = ctx.createBiquadFilter();
      nbp.type = 'bandpass';
      nbp.frequency.setValueAtTime(650, t + 0.02);
      nbp.frequency.exponentialRampToValueAtTime(2200, t + 0.25);
      nbp.frequency.exponentialRampToValueAtTime(750, t + 0.45);
      nbp.Q.value = 1.4;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.01, t + 0.02);
      ng.gain.linearRampToValueAtTime(0.095, t + 0.09);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.46);
      noise.connect(nbp).connect(ng).connect(out);
      noise.start(t + 0.02, Math.random() * 0.6, 0.48);
    }
  }

  public playSecretShard(): void {
    const r = this.ready();
    if (!r) return;
    const { ctx, out } = r;
    const t = ctx.currentTime;
    const notes = [659.25, 880, 1174.66, 1567.98];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const st = t + idx * 0.045;
      osc.frequency.setValueAtTime(f, st);
      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(0.095, st + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, st + 0.28);
      osc.connect(g).connect(out);
      osc.start(st);
      osc.stop(st + 0.3);
    });
  }

  public playExplorerBonus(): void {
    const r = this.ready();
    if (!r) return;
    const { ctx, out } = r;
    const t = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      const st = t + idx * 0.065;
      osc.frequency.setValueAtTime(f, st);
      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(0.11, st + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0008, st + 0.48);
      osc.connect(g).connect(out);
      osc.start(st);
      osc.stop(st + 0.5);
    });
  }

  public dispose(): void {
    this.stopMusicLoop();
    try {
      this.engineOscA?.stop();
      this.engineOscB?.stop();
      this.engineSub?.stop();
      this.screechSrc?.stop();
      this.ctx?.close();
    } catch {
      // ignore
    }
    this.engineOscA = null;
    this.engineOscB = null;
    this.engineSub = null;
    this.engineFilter = null;
    this.engineGain = null;
    this.screechSrc = null;
    this.screechFilter = null;
    this.screechGain = null;
    this.masterGain = null;
    this.compressor = null;
    this.ctx = null;
  }
}
