import type {
  AttackKind,
  BreakablePropKind,
  CombatEvent,
  ElementType,
  PowerUpType,
} from './types.ts';

export type MusicIntensity = 'off' | 'calm' | 'battle' | 'intense';

// D Hirajoshi / In-sen arcade duel scale frequencies
const NOTE = {
  D2: 73.42,
  Eb2: 77.78,
  G2: 98.0,
  A2: 110.0,
  Bb2: 116.54,
  D3: 146.83,
  Eb3: 155.56,
  G3: 196.0,
  A3: 220.0,
  Bb3: 233.08,
  D4: 293.66,
  Eb4: 311.13,
  G4: 392.0,
  A4: 440.0,
  Bb4: 466.16,
  D5: 587.33,
  Eb5: 622.25,
  G5: 783.99,
  A5: 880.0,
  Bb5: 932.33,
  D6: 1174.66,
};

const BASS_PATTERN = [
  NOTE.D2, 0, NOTE.D2, NOTE.A2,
  NOTE.D2, 0, NOTE.Eb2, 0,
  NOTE.G2, 0, NOTE.G2, NOTE.D2,
  NOTE.A2, 0, NOTE.Bb2, NOTE.A2,
];

const LEAD_BATTLE: (number | 0)[] = [
  NOTE.D4, 0, NOTE.Eb4, NOTE.G4, NOTE.A4, 0, NOTE.G4, 0,
  NOTE.Bb4, 0, NOTE.A4, NOTE.G4, NOTE.Eb4, 0, NOTE.D4, 0,
  NOTE.D5, 0, NOTE.A4, 0, NOTE.Bb4, 0, NOTE.A4, NOTE.G4,
  NOTE.A4, 0, NOTE.G4, NOTE.Eb4, NOTE.D4, 0, 0, 0,
];

const LEAD_CALM: (number | 0)[] = [
  NOTE.D4, 0, 0, 0, NOTE.A4, 0, 0, 0,
  NOTE.G4, 0, 0, 0, NOTE.Eb4, 0, NOTE.D4, 0,
  NOTE.Bb3, 0, 0, 0, NOTE.A3, 0, 0, 0,
  NOTE.D4, 0, 0, 0, 0, 0, 0, 0,
];

const ARP_PATTERN: (number | 0)[] = [
  NOTE.D4, NOTE.A4, NOTE.D5, NOTE.A4,
  NOTE.Eb4, NOTE.G4, NOTE.Bb4, NOTE.G4,
  NOTE.G3, NOTE.D4, NOTE.G4, NOTE.D4,
  NOTE.A3, NOTE.Eb4, NOTE.A4, NOTE.G4,
];

export class RetroAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private musicEnabled = true;
  private sfxEnabled = true;
  private memeEnabled = true;
  private lastMemeAt = 0;
  private intensity: MusicIntensity = 'calm';
  private idlePaused = false;
  private idleFadeOutUntil = 0;

  private stepIndex = 0;
  private nextNoteTime = 0;
  private schedulerId: number | null = null;

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.72;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = (this.musicEnabled && !this.idlePaused) ? 0.34 : 0;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxEnabled ? 0.85 : 0;
      this.sfxGain.connect(this.masterGain);

      this.noiseBuffer = this.createNoiseBuffer(this.ctx);
      this.nextNoteTime = this.ctx.currentTime + 0.05;
      this.startScheduler();
    } else if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    if (!enabled) {
      this.idlePaused = false;
      this.idleFadeOutUntil = 0;
    }
    if (this.musicGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setValueAtTime(this.musicGain.gain.value, now);
      this.musicGain.gain.linearRampToValueAtTime(enabled ? 0.34 : 0, now + 0.08);
    }
  }

  public setIdlePaused(paused: boolean): void {
    if (this.idlePaused === paused) return;
    this.idlePaused = paused;
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    if (paused) {
      this.idleFadeOutUntil = now + 0.85;
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setValueAtTime(this.musicGain.gain.value, now);
      this.musicGain.gain.linearRampToValueAtTime(0, now + 0.8);
    } else {
      this.idleFadeOutUntil = 0;
      if (this.musicEnabled) {
        this.nextNoteTime = now + 0.05;
        this.musicGain.gain.cancelScheduledValues(now);
        this.musicGain.gain.setValueAtTime(this.musicGain.gain.value, now);
        this.musicGain.gain.linearRampToValueAtTime(0.34, now + 0.6);
      }
    }
  }

  public isIdlePaused(): boolean {
    return this.idlePaused;
  }

  public isMusicPlaying(): boolean {
    return this.musicEnabled && !this.idlePaused && this.intensity !== 'off';
  }

  public setSfxEnabled(enabled: boolean): void {
    this.sfxEnabled = enabled;
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(enabled ? 0.85 : 0, this.ctx.currentTime, 0.02);
    }
  }

  public setMemeEnabled(enabled: boolean): void {
    this.memeEnabled = enabled;
  }

  public setMusicIntensity(intensity: MusicIntensity): void {
    this.intensity = intensity;
  }

  public isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  public isSfxEnabled(): boolean {
    return this.sfxEnabled;
  }

  public isMemeEnabled(): boolean {
    return this.memeEnabled;
  }

  public dispose(): void {
    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const len = sampleRate * 1.2;
    const buf = ctx.createBuffer(1, len, sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  private startScheduler(): void {
    if (this.schedulerId !== null) return;
    this.schedulerId = window.setInterval(() => {
      this.scheduleAhead();
    }, 35);
  }

  private scheduleAhead(): void {
    if (!this.ctx || !this.musicGain || this.ctx.state !== 'running') return;
    if (
      this.intensity === 'off' ||
      !this.musicEnabled ||
      (this.idlePaused && this.ctx.currentTime >= this.idleFadeOutUntil)
    ) {
      this.nextNoteTime = this.ctx.currentTime + 0.08;
      return;
    }

    const bpm = this.intensity === 'intense' ? 162 : this.intensity === 'battle' ? 146 : 98;
    const stepDur = 60 / bpm / 2; // eighth notes

    while (this.nextNoteTime < this.ctx.currentTime + 0.14) {
      this.playMusicStep(this.stepIndex, this.nextNoteTime, stepDur);
      this.nextNoteTime += stepDur;
      this.stepIndex = (this.stepIndex + 1) % 32;
    }
  }

  private playMusicStep(step: number, time: number, stepDur: number): void {
    if (!this.ctx || !this.musicGain) return;
    const ctx = this.ctx;

    if (this.intensity === 'calm') {
      // Gentle taiko & shamisen pulse on title screen
      if (step % 8 === 0 || step % 8 === 6) {
        this.synthTaiko(time, 0.24, 62);
      }
      const lead = LEAD_CALM[step % LEAD_CALM.length];
      if (lead > 0) {
        this.synthMusicTone(lead, time, stepDur * 1.9, 'triangle', 0.22);
      }
      if (step % 4 === 0) {
        const bass = BASS_PATTERN[step % BASS_PATTERN.length] || NOTE.D2;
        this.synthMusicTone(bass, time, stepDur * 3.1, 'triangle', 0.18);
      }
      return;
    }

    // Driving arcade battle theme
    const isIntense = this.intensity === 'intense';

    // Bassline
    const bassFreq = BASS_PATTERN[step % BASS_PATTERN.length];
    if (bassFreq > 0) {
      this.synthMusicTone(bassFreq, time, stepDur * 0.88, 'triangle', isIntense ? 0.36 : 0.3);
      if (isIntense) {
        this.synthMusicTone(bassFreq * 2, time, stepDur * 0.45, 'sawtooth', 0.08);
      }
    }

    // Lead melody
    const leadFreq = LEAD_BATTLE[step % LEAD_BATTLE.length];
    if (leadFreq > 0) {
      const mult = isIntense && step >= 16 ? 2 : 1;
      this.synthMusicTone(leadFreq * mult, time, stepDur * 0.92, 'square', isIntense ? 0.12 : 0.1);
    }

    // Crisp chip arpeggio
    if (step % 2 === 0 || isIntense) {
      const arp = ARP_PATTERN[step % ARP_PATTERN.length];
      if (arp > 0) {
        this.synthMusicTone(arp * (isIntense ? 1 : 1), time, stepDur * 0.42, 'square', 0.055);
      }
    }

    // Retro percussion
    if (step % 4 === 0 || (isIntense && step % 8 === 7)) {
      this.synthTaiko(time, isIntense ? 0.34 : 0.28, 86);
    }
    if (step % 4 === 2) {
      this.synthNoiseHit(time, 0.075, 1900, 'bandpass', isIntense ? 0.18 : 0.14);
    }
    if (step % 2 === 1 || isIntense) {
      this.synthNoiseHit(time, 0.028, 6500, 'highpass', isIntense ? 0.08 : 0.05);
    }
  }

  private synthMusicTone(
    freq: number,
    time: number,
    dur: number,
    type: OscillatorType,
    vol: number,
  ): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);

    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(g);
    g.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private synthTaiko(time: number, vol: number, startFreq: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, time);
    osc.frequency.exponentialRampToValueAtTime(36, time + 0.14);
    g.gain.setValueAtTime(vol, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.18);
    osc.connect(g);
    g.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + 0.2);
  }

  private synthNoiseHit(
    time: number,
    dur: number,
    freq: number,
    filterType: BiquadFilterType,
    vol: number,
  ): void {
    if (!this.ctx || !this.musicGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = filterType;
    filt.frequency.setValueAtTime(freq, time);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.musicGain);
    src.start(time);
    src.stop(time + dur + 0.02);
  }

  public handleEvent(evt: CombatEvent): void {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled || this.ctx.state !== 'running') return;
    switch (evt.kind) {
      case 'swing':
        this.playSwing(evt.attackKind ?? 'slash');
        break;
      case 'lunge':
        this.playLunge();
        break;
      case 'dash':
        this.playDash();
        break;
      case 'clash':
        this.playClash();
        if (this.canPlayMeme(0.95) && Math.random() < 0.45) {
          this.playVineBoom();
        }
        break;
      case 'parry':
        this.playParry();
        if (this.canPlayMeme(0.85) && Math.random() < 0.5) {
          this.playBonk();
        }
        break;
      case 'block':
        this.playBlock();
        break;
      case 'hit':
        this.playHit(false);
        if (this.canPlayMeme(0.85) && Math.random() < 0.34) {
          if (evt.defender === 0) this.playOof();
          else this.playBonk();
        }
        break;
      case 'heavyHit':
        this.playHit(true);
        if (this.canPlayMeme(0.65)) {
          const roll = Math.random();
          if (roll < 0.45) this.playBonk();
          else if (roll < 0.8) this.playVineBoom();
          else this.playOof();
        }
        break;
      case 'jump':
        this.playJump(false);
        break;
      case 'doubleJump':
        this.playJump(true);
        break;
      case 'land':
        this.playLand();
        break;
      case 'step':
        this.playStep();
        break;
      case 'roundStart':
        this.playGong();
        this.playUnsheathe();
        break;
      case 'ko':
        this.playKo();
        break;
      case 'koSlam':
        this.playKoSlam();
        if (this.memeEnabled) {
          if (evt.attacker === 0) {
            this.playVineBoom();
          } else {
            this.playSadTrombone();
          }
        }
        break;
      case 'matchWin':
        this.playVictory();
        if (this.memeEnabled) {
          if (evt.attacker === 0) {
            this.playAirhorn();
          } else {
            this.playSadTrombone();
          }
        }
        break;
      case 'birdBounce':
        this.playBirdBounce();
        if (this.canPlayMeme(0.55) && Math.random() < 0.55) {
          this.playBoing();
        }
        break;
      case 'powerSpawn':
        this.playPowerSpawn();
        break;
      case 'powerPickup':
        this.playPowerPickup(evt.powerType ?? 'power');
        break;
      case 'shieldBreak':
        this.playShieldBreak();
        if (this.canPlayMeme(0.7)) this.playBruh();
        break;
      case 'dinoRoar':
        this.playDinoRoar();
        if (this.memeEnabled) this.playVineBoom();
        break;
      case 'lowHpMeme':
        if (this.canPlayMeme(2.2)) this.playBruh();
        break;
      case 'memeBonk':
        if (this.canPlayMeme(0.5)) this.playBonk();
        break;
      case 'rageReady':
        this.playRageReady(evt.element);
        break;
      case 'rageArt':
        this.playRageArt();
        if (this.memeEnabled) this.playVineBoom();
        break;
      case 'waterArt':
        this.playWaterArt();
        if (this.memeEnabled) this.playVineBoom();
        break;
      case 'slimeSpawn':
        this.playSlimeSpawn();
        break;
      case 'slimeBounce':
        this.playSlimeBounce();
        if (this.canPlayMeme(0.55) && Math.random() < 0.7) {
          this.playBoing();
        }
        break;
      case 'moonbeamCharge':
        this.playMoonbeamCharge();
        break;
      case 'moonbeamFire':
        this.playMoonbeamFire();
        break;
      case 'rexEnrage':
        this.playDinoRoar();
        this.playRexThud(1.1);
        break;
      case 'rexStep':
        this.playRexThud(0.55);
        break;
      case 'propBreak':
        this.playPropBreak(evt.propKind ?? 'crate');
        break;
      case 'taikoBounce':
        this.playTaikoBounce();
        break;
    }
  }

  private canPlayMeme(cooldownSec: number): boolean {
    if (!this.memeEnabled || !this.ctx) return false;
    const now = this.ctx.currentTime;
    if (now - this.lastMemeAt < cooldownSec) return false;
    this.lastMemeAt = now;
    return true;
  }

  private playSwing(kind: AttackKind): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.Q.value = kind === 'heavy' ? 1.5 : 2.6;

    const dur = kind === 'heavy' ? 0.19 : kind === 'upSlash' ? 0.14 : 0.1;
    const startF = kind === 'heavy' ? 920 : kind === 'upSlash' ? 1200 : 1950;
    const endF = kind === 'heavy' ? 240 : kind === 'upSlash' ? 2800 : 520;
    filt.frequency.setValueAtTime(startF, now);
    filt.frequency.exponentialRampToValueAtTime(endF, now + dur);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(kind === 'heavy' ? 0.34 : 0.24, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(filt);
    filt.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  private playLunge(): void {
    if (!this.ctx || !this.sfxGain) return;
    this.playSwing('lunge');
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.14);
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  private playDash(): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.Q.value = 1.8;
    filt.frequency.setValueAtTime(1600, now);
    filt.frequency.exponentialRampToValueAtTime(520, now + 0.11);

    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.001, now);
    ng.gain.linearRampToValueAtTime(0.28, now + 0.015);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    src.connect(filt);
    filt.connect(ng);
    ng.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.13);

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(175, now + 0.09);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  private playClash(): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    // Layered sharp steel blade ring partials
    const partials = [1640, 2480, 3520, 4860];
    partials.forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : idx % 2 === 1 ? 'sine' : 'square';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.96, now + 0.44);
      g.gain.setValueAtTime((idx === 1 ? 0.14 : 0.11) / (idx * 0.35 + 1), now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.48 - idx * 0.04);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.52);
    });

    // Crisp metallic chime resonance ring
    const ring = this.ctx.createOscillator();
    const rg = this.ctx.createGain();
    ring.type = 'sine';
    ring.frequency.setValueAtTime(2960, now);
    ring.frequency.exponentialRampToValueAtTime(2780, now + 0.5);
    rg.gain.setValueAtTime(0.12, now);
    rg.gain.exponentialRampToValueAtTime(0.0001, now + 0.52);
    ring.connect(rg);
    rg.connect(this.sfxGain);
    ring.start(now);
    ring.stop(now + 0.54);

    // High steel spark scrape transient burst
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'highpass';
    filt.frequency.setValueAtTime(3800, now);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.36, now);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    src.connect(filt);
    filt.connect(ng);
    ng.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.16);

    // Impact sub thump
    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(175, now);
    sub.frequency.exponentialRampToValueAtTime(46, now + 0.14);
    sg.gain.setValueAtTime(0.34, now);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    sub.connect(sg);
    sg.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 0.18);
  }

  private playParry(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const freqs = [1174.66, 1760, 2637];
    freqs.forEach((f, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      g.gain.setValueAtTime(0.18 / (idx + 1), now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.48);
    });
    this.playBlock();
  }

  private playBlock(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(860, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.08);
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  private playHit(heavy: boolean): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = heavy ? 'sawtooth' : 'square';
    osc.frequency.setValueAtTime(heavy ? 185 : 220, now);
    osc.frequency.exponentialRampToValueAtTime(heavy ? 36 : 58, now + (heavy ? 0.2 : 0.11));
    g.gain.setValueAtTime(heavy ? 0.34 : 0.24, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + (heavy ? 0.22 : 0.12));
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + (heavy ? 0.24 : 0.14));

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(heavy ? 1800 : 2600, now);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(heavy ? 0.34 : 0.22, now);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + (heavy ? 0.14 : 0.08));
    src.connect(filt);
    filt.connect(ng);
    ng.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.16);
  }

  private playJump(isDouble: boolean): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = isDouble ? 'square' : 'triangle';
    osc.frequency.setValueAtTime(isDouble ? 290 : 185, now);
    osc.frequency.exponentialRampToValueAtTime(isDouble ? 620 : 390, now + 0.1);
    g.gain.setValueAtTime(isDouble ? 0.12 : 0.16, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  private playLand(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.06);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  private playStep(): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(850, now);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.045, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.04);
  }

  private playGong(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const freqs = [146.83, 220, 293.66, 415.3];
    freqs.forEach((f, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.985, now + 0.9);
      g.gain.setValueAtTime(0.16 / (idx * 0.6 + 1), now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 1.0);
    });
  }

  private playUnsheathe(): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime + 0.16;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.Q.value = 5.5;
    filt.frequency.setValueAtTime(1400, now);
    filt.frequency.exponentialRampToValueAtTime(4600, now + 0.24);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.16, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.3);

    const ring = this.ctx.createOscillator();
    const rg = this.ctx.createGain();
    ring.type = 'sine';
    ring.frequency.setValueAtTime(2200, now + 0.05);
    ring.frequency.exponentialRampToValueAtTime(1760, now + 0.36);
    rg.gain.setValueAtTime(0.06, now + 0.05);
    rg.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
    ring.connect(rg);
    rg.connect(this.sfxGain);
    ring.start(now + 0.05);
    ring.stop(now + 0.4);
  }

  public playFightGo(): void {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    // Punchy arcade taiko hit + bright brassy chord on FIGHT!
    const kick = this.ctx.createOscillator();
    const kg = this.ctx.createGain();
    kick.type = 'triangle';
    kick.frequency.setValueAtTime(190, now);
    kick.frequency.exponentialRampToValueAtTime(48, now + 0.22);
    kg.gain.setValueAtTime(0.32, now);
    kg.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    kick.connect(kg);
    kg.connect(this.sfxGain);
    kick.start(now);
    kick.stop(now + 0.26);

    const chord = [NOTE.D4, NOTE.A4, NOTE.D5];
    chord.forEach((f, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = idx === 2 ? 'square' : 'triangle';
      osc.frequency.setValueAtTime(f, now);
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.3);
    });
  }

  private playKo(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.65);
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.7);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.72);
    this.playGong();
  }

  private playKoSlam(): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(145, now);
    sub.frequency.exponentialRampToValueAtTime(38, now + 0.34);
    sg.gain.setValueAtTime(0.42, now);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
    sub.connect(sg);
    sg.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 0.4);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(2200, now);
    filt.frequency.exponentialRampToValueAtTime(360, now + 0.25);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.28, now);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    src.connect(filt);
    filt.connect(ng);
    ng.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.3);
  }

  private playVictory(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const notes = [NOTE.D4, NOTE.G4, NOTE.A4, NOTE.D5, NOTE.G5];
    notes.forEach((f, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + i * 0.095;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.12, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  private playBirdBounce(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    // Cheerful spring-chirp + soft feather puff
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(480, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(720, now + 0.16);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.2);

    const chirp = this.ctx.createOscillator();
    const cg = this.ctx.createGain();
    chirp.type = 'sine';
    chirp.frequency.setValueAtTime(1180, now + 0.04);
    chirp.frequency.exponentialRampToValueAtTime(1640, now + 0.1);
    cg.gain.setValueAtTime(0.08, now + 0.04);
    cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
    chirp.connect(cg);
    cg.connect(this.sfxGain);
    chirp.start(now + 0.04);
    chirp.stop(now + 0.14);
  }

  private playPowerSpawn(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const freqs = [NOTE.G4, NOTE.D5];
    freqs.forEach((f, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + idx * 0.06;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  private playPowerPickup(type: PowerUpType): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const notes =
      type === 'heal'
        ? [NOTE.D4, NOTE.G4, NOTE.A4, NOTE.D5]
        : type === 'power'
          ? [NOTE.D4, NOTE.Eb4, NOTE.A4, NOTE.D5]
          : type === 'speed'
            ? [NOTE.G4, NOTE.A4, NOTE.D5, NOTE.G5]
            : type === 'rage'
              ? [NOTE.A3, NOTE.D4, NOTE.G4, NOTE.Bb4, NOTE.D5]
              : type === 'water'
                ? [NOTE.G4, NOTE.A4, NOTE.Bb4, NOTE.D5, NOTE.G5]
                : [NOTE.A3, NOTE.D4, NOTE.G4, NOTE.A4];
    notes.forEach((f, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + i * 0.055;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.1, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.22);
    });
  }

  private playShieldBreak(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const freqs = [1560, 1180, 880, 520];
    freqs.forEach((f, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + i * 0.028;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.65, t + 0.14);
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  // --- Funny Meme Sound Effects (Procedural Web Audio API) ---
  private playBonk(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    // Iconic hollow cartoon wooden BONK!
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(165, now + 0.085);
    g.gain.setValueAtTime(0.38, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.15);

    const overtone = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(980, now);
    overtone.frequency.exponentialRampToValueAtTime(320, now + 0.06);
    og.gain.setValueAtTime(0.18, now);
    og.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    overtone.connect(og);
    og.connect(this.sfxGain);
    overtone.start(now);
    overtone.stop(now + 0.1);
  }

  private playOof(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    // Classic chunky retro "OOF!" downward formant grunt
    const osc = this.ctx.createOscillator();
    const filt = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(112, now + 0.18);
    filt.type = 'bandpass';
    filt.Q.value = 3.2;
    filt.frequency.setValueAtTime(680, now);
    filt.frequency.exponentialRampToValueAtTime(340, now + 0.18);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.42, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(filt);
    filt.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  private playVineBoom(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    // Dramatic booming bass meme drop!
    const sub = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(115, now);
    sub.frequency.exponentialRampToValueAtTime(32, now + 0.42);
    g.gain.setValueAtTime(0.55, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.56);
    sub.connect(g);
    g.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 0.58);

    const punch = this.ctx.createOscillator();
    const pg = this.ctx.createGain();
    punch.type = 'square';
    punch.frequency.setValueAtTime(92, now);
    punch.frequency.exponentialRampToValueAtTime(28, now + 0.18);
    pg.gain.setValueAtTime(0.18, now);
    pg.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
    punch.connect(pg);
    pg.connect(this.sfxGain);
    punch.start(now);
    punch.stop(now + 0.22);
  }

  private playBruh(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    // Comedic low-pitched descending "BRUH..." groan
    const osc = this.ctx.createOscillator();
    const filt = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(84, now + 0.46);
    filt.type = 'bandpass';
    filt.Q.value = 4.2;
    filt.frequency.setValueAtTime(520, now);
    filt.frequency.exponentialRampToValueAtTime(290, now + 0.42);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.36, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.52);
    osc.connect(filt);
    filt.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.55);
  }

  private playSadTrombone(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    // Classic wah-wah-wah-WAAAAH defeat gag!
    const notes = [
      { f0: 293.66, f1: 282, t: 0, d: 0.28 },
      { f0: 277.18, f1: 266, t: 0.31, d: 0.28 },
      { f0: 261.63, f1: 250, t: 0.62, d: 0.28 },
      { f0: 246.94, f1: 214, t: 0.94, d: 0.72 },
    ];
    for (const n of notes) {
      const osc = this.ctx.createOscillator();
      const filt = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(n.f0, now + n.t);
      osc.frequency.linearRampToValueAtTime(n.f1, now + n.t + n.d);
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(1150, now + n.t);
      filt.frequency.linearRampToValueAtTime(580, now + n.t + n.d);
      g.gain.setValueAtTime(0.001, now + n.t);
      g.gain.linearRampToValueAtTime(0.18, now + n.t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, now + n.t + n.d);
      osc.connect(filt);
      filt.connect(g);
      g.connect(this.sfxGain);
      osc.start(now + n.t);
      osc.stop(now + n.t + n.d + 0.04);
    }
  }

  private playAirhorn(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    // Rapid celebratory MLG brass airhorn stabs!
    const hits = [0, 0.14, 0.28];
    for (const off of hits) {
      for (const detune of [-12, 0, 12]) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(520, now + off);
        osc.detune.value = detune;
        g.gain.setValueAtTime(0.065, now + off);
        g.gain.exponentialRampToValueAtTime(0.0001, now + off + 0.12);
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(now + off);
        osc.stop(now + off + 0.14);
      }
    }
  }

  private playBoing(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoG = this.ctx.createGain();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.28);
    lfo.frequency.value = 18;
    lfoG.gain.value = 34;
    lfo.connect(lfoG);
    lfoG.connect(osc.frequency);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + 0.32);
    lfo.stop(now + 0.32);
  }

  private playDinoRoar(): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    // Deep Jurassic growl + noise breath sweep!
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.linearRampToValueAtTime(125, now + 0.16);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.65);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.28, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.74);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.Q.value = 2.0;
    filt.frequency.setValueAtTime(640, now);
    filt.frequency.exponentialRampToValueAtTime(220, now + 0.62);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.28, now);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.68);
    src.connect(filt);
    filt.connect(ng);
    ng.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.7);
  }

  private playRageReady(element?: ElementType): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const notes =
      element === 'water'
        ? [NOTE.G4, NOTE.Bb4, NOTE.D5, NOTE.G5]
        : [NOTE.D4, NOTE.A4, NOTE.D5, NOTE.G5];
    notes.forEach((f, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + idx * 0.055;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = element === 'water' ? 'sine' : idx >= 2 ? 'square' : 'triangle';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  private playRageArt(): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    // Charge-up rising siren into blazing inferno eruption!
    const charge = this.ctx.createOscillator();
    const cg = this.ctx.createGain();
    charge.type = 'sawtooth';
    charge.frequency.setValueAtTime(140, now);
    charge.frequency.exponentialRampToValueAtTime(760, now + 0.34);
    cg.gain.setValueAtTime(0.001, now);
    cg.gain.linearRampToValueAtTime(0.22, now + 0.26);
    cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
    charge.connect(cg);
    cg.connect(this.sfxGain);
    charge.start(now);
    charge.stop(now + 0.4);

    // Delayed fiery eruption roar matching the 0.36s windup!
    const burstAt = now + 0.34;
    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(160, burstAt);
    sub.frequency.exponentialRampToValueAtTime(34, burstAt + 0.44);
    sg.gain.setValueAtTime(0.32, burstAt);
    sg.gain.exponentialRampToValueAtTime(0.0001, burstAt + 0.46);
    sub.connect(sg);
    sg.connect(this.sfxGain);
    sub.start(burstAt);
    sub.stop(burstAt + 0.48);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.Q.value = 1.2;
    filt.frequency.setValueAtTime(1600, burstAt);
    filt.frequency.exponentialRampToValueAtTime(320, burstAt + 0.42);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.4, burstAt);
    ng.gain.exponentialRampToValueAtTime(0.0001, burstAt + 0.46);
    src.connect(filt);
    filt.connect(ng);
    ng.connect(this.sfxGain);
    src.start(burstAt);
    src.stop(burstAt + 0.48);
  }

  private playWaterArt(): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    // Swirling tidal charge-up sweep (0.36s windup)
    const chargeNoise = this.ctx.createBufferSource();
    chargeNoise.buffer = this.noiseBuffer;
    const chargeFilt = this.ctx.createBiquadFilter();
    chargeFilt.type = 'bandpass';
    chargeFilt.Q.value = 2.6;
    chargeFilt.frequency.setValueAtTime(280, now);
    chargeFilt.frequency.exponentialRampToValueAtTime(1450, now + 0.34);
    const cng = this.ctx.createGain();
    cng.gain.setValueAtTime(0.01, now);
    cng.gain.linearRampToValueAtTime(0.24, now + 0.28);
    cng.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
    chargeNoise.connect(chargeFilt);
    chargeFilt.connect(cng);
    cng.connect(this.sfxGain);
    chargeNoise.start(now);
    chargeNoise.stop(now + 0.4);

    // Bubbling rising tones during windup
    [320, 460, 640, 880].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + i * 0.075;
      const b = this.ctx.createOscillator();
      const bg = this.ctx.createGain();
      b.type = 'sine';
      b.frequency.setValueAtTime(freq, t);
      b.frequency.exponentialRampToValueAtTime(freq * 1.45, t + 0.09);
      bg.gain.setValueAtTime(0.08, t);
      bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
      b.connect(bg);
      bg.connect(this.sfxGain);
      b.start(t);
      b.stop(t + 0.12);
    });

    // Crashing tsunami wave roar matching the 0.36s windup!
    const burstAt = now + 0.34;
    const wave = this.ctx.createBufferSource();
    wave.buffer = this.noiseBuffer;
    const wFilt = this.ctx.createBiquadFilter();
    wFilt.type = 'lowpass';
    wFilt.frequency.setValueAtTime(2800, burstAt);
    wFilt.frequency.exponentialRampToValueAtTime(380, burstAt + 0.52);
    const wg = this.ctx.createGain();
    wg.gain.setValueAtTime(0.42, burstAt);
    wg.gain.exponentialRampToValueAtTime(0.0001, burstAt + 0.56);
    wave.connect(wFilt);
    wFilt.connect(wg);
    wg.connect(this.sfxGain);
    wave.start(burstAt);
    wave.stop(burstAt + 0.58);

    // Deep hydro bass surge
    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(140, burstAt);
    sub.frequency.exponentialRampToValueAtTime(42, burstAt + 0.44);
    sg.gain.setValueAtTime(0.28, burstAt);
    sg.gain.exponentialRampToValueAtTime(0.0001, burstAt + 0.48);
    sub.connect(sg);
    sg.connect(this.sfxGain);
    sub.start(burstAt);
    sub.stop(burstAt + 0.5);

    // Shimmering droplet sparkle over the splash
    [1040, 1320, 1680].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = burstAt + i * 0.045;
      const sp = this.ctx.createOscillator();
      const spg = this.ctx.createGain();
      sp.type = 'sine';
      sp.frequency.setValueAtTime(freq, t);
      sp.frequency.exponentialRampToValueAtTime(freq * 1.18, t + 0.16);
      spg.gain.setValueAtTime(0.07, t);
      spg.gain.exponentialRampToValueAtTime(0.0001, t + 0.19);
      sp.connect(spg);
      spg.connect(this.sfxGain);
      sp.start(t);
      sp.stop(t + 0.21);
    });
  }

  private playSlimeSpawn(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.14);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  private playSlimeBounce(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.18);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.28);
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.32);

    const sparkle = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sparkle.type = 'sine';
    sparkle.frequency.setValueAtTime(980, now + 0.05);
    sparkle.frequency.exponentialRampToValueAtTime(1720, now + 0.22);
    sg.gain.setValueAtTime(0.1, now + 0.05);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
    sparkle.connect(sg);
    sg.connect(this.sfxGain);
    sparkle.start(now + 0.05);
    sparkle.stop(now + 0.26);
  }

  private playMoonbeamCharge(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    // Rising crystalline moonlight harmonic pull (~1.4s)
    const freqs = [220, 330, 440, 660];
    freqs.forEach((base, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      const start = now + idx * 0.08;
      osc.frequency.setValueAtTime(base, start);
      osc.frequency.exponentialRampToValueAtTime(base * 1.95, start + 1.28);
      g.gain.setValueAtTime(0.005, start);
      g.gain.linearRampToValueAtTime(0.065 - idx * 0.009, start + 1.05);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 1.38);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(start);
      osc.stop(start + 1.42);
    });
  }

  private playMoonbeamFire(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    // High-energy resonant beam blast (~0.88s)
    const lead = this.ctx.createOscillator();
    const lg = this.ctx.createGain();
    lead.type = 'sawtooth';
    lead.frequency.setValueAtTime(620, now);
    lead.frequency.exponentialRampToValueAtTime(140, now + 0.85);
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.Q.value = 1.8;
    filt.frequency.setValueAtTime(1850, now);
    filt.frequency.exponentialRampToValueAtTime(420, now + 0.85);
    lg.gain.setValueAtTime(0.24, now);
    lg.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);
    lead.connect(filt);
    filt.connect(lg);
    lg.connect(this.sfxGain);
    lead.start(now);
    lead.stop(now + 0.92);

    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(160, now);
    sub.frequency.exponentialRampToValueAtTime(48, now + 0.72);
    sg.gain.setValueAtTime(0.32, now);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.76);
    sub.connect(sg);
    sg.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 0.78);

    if (this.noiseBuffer) {
      const n = this.ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const nf = this.ctx.createBiquadFilter();
      nf.type = 'highpass';
      nf.frequency.setValueAtTime(900, now);
      nf.frequency.exponentialRampToValueAtTime(300, now + 0.65);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.18, now);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.68);
      n.connect(nf);
      nf.connect(ng);
      ng.connect(this.sfxGain);
      n.start(now);
      n.stop(now + 0.7);
    }
  }

  private playRexThud(volScale = 0.7): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(112, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.16);
    g.gain.setValueAtTime(0.18 * volScale, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  private playPropBreak(kind: BreakablePropKind): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    if (kind === 'crate') {
      // Subtle short wood knock + crisp splinter snap
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.exponentialRampToValueAtTime(68, now + 0.085);
      g.gain.setValueAtTime(0.16, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.11);

      if (this.noiseBuffer) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filt = this.ctx.createBiquadFilter();
        filt.type = 'bandpass';
        filt.Q.value = 1.9;
        filt.frequency.setValueAtTime(1180, now);
        filt.frequency.exponentialRampToValueAtTime(420, now + 0.09);
        const ng = this.ctx.createGain();
        ng.gain.setValueAtTime(0.18, now);
        ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
        src.connect(filt);
        filt.connect(ng);
        ng.connect(this.sfxGain);
        src.start(now);
        src.stop(now + 0.11);
      }
    } else {
      // Subtle hollow paper-lantern pop + tiny warm sparkle ping
      const pop = this.ctx.createOscillator();
      const pg = this.ctx.createGain();
      pop.type = 'sine';
      pop.frequency.setValueAtTime(440, now);
      pop.frequency.exponentialRampToValueAtTime(135, now + 0.075);
      pg.gain.setValueAtTime(0.16, now);
      pg.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
      pop.connect(pg);
      pg.connect(this.sfxGain);
      pop.start(now);
      pop.stop(now + 0.095);

      const chime = this.ctx.createOscillator();
      const cg = this.ctx.createGain();
      chime.type = 'triangle';
      chime.frequency.setValueAtTime(760, now + 0.02);
      chime.frequency.exponentialRampToValueAtTime(520, now + 0.09);
      cg.gain.setValueAtTime(0.07, now + 0.02);
      cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
      chime.connect(cg);
      cg.connect(this.sfxGain);
      chime.start(now + 0.02);
      chime.stop(now + 0.11);
    }
  }

  private playTaikoBounce(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    // Deep resonant taiko drum boom (pitch drop 155 -> 48 Hz)
    const body = this.ctx.createOscillator();
    const bg = this.ctx.createGain();
    body.type = 'sine';
    body.frequency.setValueAtTime(155, now);
    body.frequency.exponentialRampToValueAtTime(48, now + 0.24);
    bg.gain.setValueAtTime(0.001, now);
    bg.gain.linearRampToValueAtTime(0.36, now + 0.01);
    bg.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    body.connect(bg);
    bg.connect(this.sfxGain);
    body.start(now);
    body.stop(now + 0.3);

    // Subtle wooden skin snap transient
    const snap = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    snap.type = 'triangle';
    snap.frequency.setValueAtTime(290, now);
    snap.frequency.exponentialRampToValueAtTime(92, now + 0.065);
    sg.gain.setValueAtTime(0.14, now);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
    snap.connect(sg);
    sg.connect(this.sfxGain);
    snap.start(now);
    snap.stop(now + 0.085);
  }
}
