// Web Audio synthesizer: SFX, thunder, rain, intro metal riff and 6-track in-game soundtrack.
(() => {
  "use strict";
  const SA = (window.StackAttack = window.StackAttack || {});

  const effects = {
    jump: [[220, 525, 0.13, 0, 0.13, "triangle"]],
    push: [[122, 69, 0.075, 0, 0.12, "triangle"]],
    clank: [[360, 146, 0.08, 0, 0.095, "triangle"], [219, 128, 0.09, 0.025, 0.045]],
    windup: [[132, 314, 0.34, 0, 0.05, "sawtooth"], [66, 66, 0.34, 0, 0.08, "triangle"]],
    throw: [[640, 190, 0.24, 0, 0.055, "triangle"]],
    land: [[103, 48, 0.13, 0, 0.15, "triangle"]],
    clear: [[523, 523, 0.12], [659, 659, 0.12, 0.065], [784, 784, 0.13, 0.13], [1047, 1047, 0.26, 0.2]],
    hit: [[279, 96, 0.28, 0, 0.14, "sawtooth"], [108, 53, 0.2, 0.07, 0.13, "triangle"]],
    crane: [[587, 587, 0.1], [880, 880, 0.2, 0.11]],
    over: [[392, 392, 0.18, 0.12], [330, 330, 0.18, 0.29], [262, 262, 0.4, 0.46, 0.1, "triangle"]],
    start: [[330, 330, 0.115], [440, 440, 0.115, 0.08], [587, 587, 0.115, 0.16], [659, 659, 0.22, 0.24]],
    select: [[448, 588, 0.075, 0, 0.095, "triangle"]],
    pause: [[520, 392, 0.1, 0, 0.105, "triangle"], [330, 283, 0.11, 0.07, 0.08, "triangle"]],
    logo: [[58, 36, 1.1, 0, 0.34, "sine"], [82.4, 82.4, 0.9, 0, 0.1, "sawtooth"]],
  };

  const midi = (note) => 440 * Math.pow(2, (note - 69) / 12);

  const STEP = 60 / 152 / 4;
  const RIFF = [
    0, null, 0, 0, 0, null, 3, null, 0, null, 0, 0, 2, null, 0, null,
    0, null, 0, 0, 0, null, 3, null, 5, null, 6, null, 3, null, 2, null,
  ];
  const KICK = [1, 0, 1, 1, 0, 0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 0];
  const MASTER = 0.36;

  function toBuffer(ctx, data) {
    const buffer = ctx.createBuffer(1, data.length, ctx.sampleRate);
    buffer.getChannelData(0).set(data);
    return buffer;
  }

  function renderGuitar(ctx, seconds, muted) {
    const rate = ctx.sampleRate;
    const data = new Float32Array(Math.floor(rate * seconds));
    const f = 82.41;
    const dt = 1 / rate;
    let a = 0;
    let b = 0;
    let c = 0;
    const saw = (phase) => 2 * (phase - Math.floor(phase)) - 1;
    for (let i = 0; i < data.length; i++) {
      const t = i * dt;
      a += f * dt;
      b += f * 1.006 * dt;
      c += f * 0.5 * dt;
      const fuzz = Math.tanh((saw(a) * 0.5 + saw(b) * 0.45 + (c % 1 < 0.5 ? 0.3 : -0.3)) * 7);
      const decay = Math.exp(-t * (muted ? 11 : 3.2));
      data[i] = fuzz * decay * Math.min(1, t / 0.004) * Math.min(1, (seconds - t) / 0.03) * 0.9;
    }
    return toBuffer(ctx, data);
  }

  function renderDrum(ctx, seconds, voice) {
    const rate = ctx.sampleRate;
    const data = new Float32Array(Math.floor(rate * seconds));
    for (let i = 0; i < data.length; i++) {
      const t = i / rate;
      data[i] = voice(t) * Math.min(1, (seconds - t) / 0.01);
    }
    return toBuffer(ctx, data);
  }

  function kickVoice() {
    let phase = 0;
    return (t) => {
      phase += (Math.PI * 2 * (44 + 140 * Math.exp(-t * 40))) / 44100;
      return Math.sin(phase) * Math.exp(-t * 15) * 0.95 + (t < 0.005 ? (Math.random() * 2 - 1) * 0.7 : 0);
    };
  }

  function tomVoice() {
    let phase = 0;
    return (t) => {
      phase += (Math.PI * 2 * (84 + 110 * Math.exp(-t * 18))) / 44100;
      return Math.sin(phase) * Math.exp(-t * 9);
    };
  }

  function bright() {
    let prev = 0;
    return () => {
      const white = Math.random() * 2 - 1;
      const value = white - prev;
      prev = white;
      return value;
    };
  }

  function snareVoice() {
    const noise = bright();
    return (t) =>
      noise() * 0.6 * Math.exp(-t * 20) +
      Math.sin(Math.PI * 2 * 185 * t) * 0.5 * Math.exp(-t * 28) +
      Math.sin(Math.PI * 2 * 330 * t) * 0.25 * Math.exp(-t * 40);
  }

  function crashVoice() {
    const noise = bright();
    return (t) =>
      noise() * 0.55 * Math.exp(-t * 2.4) +
      (Math.sin(Math.PI * 2 * 3100 * t) + Math.sin(Math.PI * 2 * 4700 * t) + Math.sin(Math.PI * 2 * 6200 * t)) *
        0.06 *
        Math.exp(-t * 3);
  }

  function hatVoice(decay) {
    const noise = bright();
    return (t) => noise() * 0.5 * Math.exp(-t * decay);
  }

  function crackVoice() {
    const noise = bright();
    return (t) => noise() * 0.9 * Math.exp(-t * 14);
  }

  function renderThunder(ctx) {
    const seconds = 4;
    const data = new Float32Array(Math.floor(ctx.sampleRate * seconds));
    let last = 0;
    let peak = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / ctx.sampleRate;
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      data[i] = last * (0.6 + 0.4 * Math.sin(Math.PI * 2 * 1.3 * t + 1.7 * Math.sin(Math.PI * 2 * 0.47 * t)));
      peak = Math.max(peak, Math.abs(data[i]));
    }
    const fade = Math.floor(ctx.sampleRate * 0.01);
    for (let i = 0; i < data.length; i++) {
      const edge = Math.min(1, i / fade, (data.length - 1 - i) / fade);
      data[i] = (data[i] / (peak || 1)) * edge * 0.95;
    }
    return toBuffer(ctx, data);
  }

  function renderRain(ctx) {
    const seconds = 2.5;
    const data = new Float32Array(Math.floor(ctx.sampleRate * seconds));
    let soft = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      soft += (white - soft) * 0.5;
      data[i] = soft * 0.22 + (Math.random() < 0.0004 ? 0.5 : 0);
    }
    const blend = Math.floor(ctx.sampleRate * 0.02);
    for (let i = 0; i < blend; i++) {
      const k = i / blend;
      data[i] *= k;
      data[data.length - 1 - i] *= k;
    }
    return toBuffer(ctx, data);
  }

  class ArcadeSound {
    constructor(enabled) {
      this.enabled = enabled;
      this.ctx = null;
      this.master = null;
      this.sfx = null;
      this.gameMusic = null;
      this.introMusic = null;
      this.rainGain = null;
      this.noise = null;
      this.kit = null;
      this.playing = false;
      this.introOn = false;
      this.heavy = false;
      this.wet = false;
      this.beat = 0;
      this.track = 0;
      this.nextBeat = 0;
      this.step = 0;
      this.nextStep = 0;
    }

    unlock() {
      if (!this.enabled) return;
      if (!this.ctx) {
        try {
          this.build();
        } catch {
          this.ctx = null;
          return;
        }
      }
      if (this.ctx && this.ctx.state !== "running") {
        void this.ctx.resume().catch(() => undefined);
      }
    }

    build() {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return;
      const ctx = new AudioCtor();
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -14;
      limiter.knee.value = 10;
      limiter.ratio.value = 6;
      limiter.attack.value = 0.004;
      limiter.release.value = 0.18;
      const master = ctx.createGain();
      master.gain.value = this.enabled ? MASTER : 0;
      master.connect(limiter);
      limiter.connect(ctx.destination);
      const bus = (value) => {
        const gain = ctx.createGain();
        gain.gain.value = value;
        gain.connect(master);
        return gain;
      };

      const rain = ctx.createBufferSource();
      rain.buffer = renderRain(ctx);
      rain.loop = true;
      const rainFilter = ctx.createBiquadFilter();
      rainFilter.type = "lowpass";
      rainFilter.frequency.value = 5200;
      const rainGain = ctx.createGain();
      rainGain.gain.value = this.wet ? 0.085 : 0;
      rain.connect(rainFilter);
      rainFilter.connect(rainGain);
      rainGain.connect(master);
      rain.start();

      const noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.14), ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);

      this.kit = {
        chug: renderGuitar(ctx, 0.5, true),
        ring: renderGuitar(ctx, 1.1, false),
        kick: renderDrum(ctx, 0.3, kickVoice()),
        snare: renderDrum(ctx, 0.24, snareVoice()),
        crash: renderDrum(ctx, 1.9, crashVoice()),
        tom: renderDrum(ctx, 0.4, tomVoice()),
        crack: renderDrum(ctx, 0.5, crackVoice()),
        hat: renderDrum(ctx, 0.07, hatVoice(70)),
        open: renderDrum(ctx, 0.35, hatVoice(11)),
        thunder: renderThunder(ctx),
      };
      this.noise = noise;
      this.master = master;
      this.sfx = bus(1);
      this.gameMusic = bus(this.playing ? 1 : 0);
      this.introMusic = bus(this.introOn ? 0.62 : 0);
      this.rainGain = rainGain;
      this.ctx = ctx;
      this.nextBeat = ctx.currentTime + 0.38;
      this.nextStep = ctx.currentTime + 0.06;
    }

    setEnabled(enabled) {
      this.enabled = enabled;
      if (enabled) this.unlock();
      if (this.ctx && this.master) this.master.gain.setTargetAtTime(enabled ? MASTER : 0, this.ctx.currentTime, 0.03);
    }

    setPlaying(playing) {
      this.playing = playing;
      if (this.ctx && this.gameMusic) this.gameMusic.gain.setTargetAtTime(playing ? 1 : 0, this.ctx.currentTime, 0.06);
      if (playing && this.ctx) this.nextBeat = this.ctx.currentTime + 0.2;
    }

    setIntro(on, heavy) {
      const starts = on && !this.introOn;
      const drops = on && this.heavy && !heavy;
      this.introOn = on;
      this.heavy = heavy;
      if (!this.ctx || !this.introMusic) return;
      const now = this.ctx.currentTime;
      this.introMusic.gain.setTargetAtTime(on ? 0.62 : 0, now, 0.08);
      if (starts || drops) {
        this.step = 0;
        this.nextStep = now + 0.05;
      }
    }

    setRain(on) {
      this.wet = on;
      if (this.ctx && this.rainGain) this.rainGain.gain.setTargetAtTime(on ? 0.085 : 0, this.ctx.currentTime, 0.6);
    }

    ready() {
      if (!this.enabled || !this.ctx || !this.sfx || !this.kit || !this.gameMusic || !this.introMusic || this.ctx.state !== "running") {
        return null;
      }
      return { ctx: this.ctx, sfx: this.sfx, kit: this.kit, gameMusic: this.gameMusic, introMusic: this.introMusic };
    }

    note(destination, start, from, to, duration, gain, type) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(from, start);
      if (from !== to) osc.frequency.exponentialRampToValueAtTime(to, start + duration * 0.9);
      env.gain.setValueAtTime(0.0001, start);
      env.gain.exponentialRampToValueAtTime(gain, start + 0.009);
      env.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(env);
      env.connect(destination);
      osc.start(start);
      osc.stop(start + duration + 0.015);
    }

    hit(destination, buffer, when, rate, gain) {
      const ctx = this.ctx;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value = rate;
      const volume = ctx.createGain();
      volume.gain.value = gain;
      source.connect(volume);
      volume.connect(destination);
      source.start(when);
    }

    hiss(gain, cutoff, type) {
      if (!this.ctx || !this.sfx || !this.noise) return;
      const source = this.ctx.createBufferSource();
      source.buffer = this.noise;
      const filter = this.ctx.createBiquadFilter();
      filter.type = type;
      filter.frequency.value = cutoff;
      const volume = this.ctx.createGain();
      volume.gain.value = gain;
      source.connect(filter);
      filter.connect(volume);
      volume.connect(this.sfx);
      source.start();
    }

    play(effect) {
      if (!this.enabled || !this.ctx || !this.sfx) return;
      if (this.ctx.state !== "running" && !["start", "select", "logo"].includes(effect)) return;
      const now = this.ctx.currentTime + 0.008;
      for (const [from, to, duration, offset = 0, gain = 0.096, type = "square"] of effects[effect]) {
        this.note(this.sfx, now + offset, from, to, duration, gain, type);
      }
      if (effect === "land" || effect === "push") this.hiss(effect === "land" ? 0.17 : 0.1, effect === "land" ? 800 : 1500, "lowpass");
      if (effect === "hit" || effect === "clank") this.hiss(0.11, 2300, "lowpass");
      if (effect === "throw") this.hiss(0.07, 1400, "highpass");
      if (effect === "logo" && this.kit) {
        this.hit(this.sfx, this.kit.crash, now, 0.8, 0.3);
        this.hit(this.sfx, this.kit.chug, now, 0.5, 0.55);
      }
    }

    thunder(strength) {
      const live = this.ready();
      if (!live) return;
      const { ctx, sfx, kit } = live;
      const now = ctx.currentTime;
      const close = strength > 0.7;
      if (close) {
        this.hit(sfx, kit.crack, now + 0.09, 1, 0.55 * strength);
        this.note(sfx, now + 0.1, 62, 30, 0.7, 0.5 * strength, "sine");
      }
      const roll = ctx.createBufferSource();
      roll.buffer = kit.thunder;
      roll.playbackRate.value = 0.8 + Math.random() * 0.3;
      roll.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = close ? 420 : 240;
      const volume = ctx.createGain();
      const at = now + (close ? 0.14 : 0.4);
      volume.gain.setValueAtTime(0.0001, at);
      volume.gain.exponentialRampToValueAtTime(0.95 * strength, at + 0.22);
      volume.gain.exponentialRampToValueAtTime(0.0001, at + 2.6 + strength * 1.2);
      roll.connect(filter);
      filter.connect(volume);
      volume.connect(sfx);
      roll.start(at, Math.random() * 2);
      roll.stop(at + 4.2);
    }

    tickIntro() {
      const live = this.ready();
      if (!live || !this.introOn) return;
      const { ctx, introMusic, kit } = live;
      if (this.nextStep < ctx.currentTime - 0.05) this.nextStep = ctx.currentTime + 0.03;
      while (this.nextStep < ctx.currentTime + 0.18) {
        const i = this.step % 32;
        const bar = Math.floor(this.step / 32) % 4;
        const when = this.nextStep;
        if (!this.heavy) {
          if (i % 16 === 0) {
            this.hit(introMusic, kit.kick, when, 1, 0.55);
            this.hit(introMusic, kit.chug, when, 1, 0.4);
          }
          if (i % 16 === 6) this.hit(introMusic, kit.tom, when, 0.8, 0.35);
        } else {
          const note = RIFF[i];
          if (note !== null) {
            const rate = Math.pow(2, note / 12);
            this.hit(introMusic, kit.chug, when, rate, 0.42);
            this.hit(introMusic, kit.chug, when + 0.011, rate * 0.997, 0.24);
            if (note >= 3) this.hit(introMusic, kit.ring, when, rate * 2, 0.14);
          }
          if (KICK[i]) this.hit(introMusic, kit.kick, when, 1, 0.75);
          if (i === 4 || i === 12) this.hit(introMusic, kit.snare, when, 1, 0.42);
          if (bar === 3 && i >= 8 && i % 2 === 0) this.hit(introMusic, kit.tom, when, 1.3 - (i - 8) * 0.06, 0.4);
          if (i === 0 && bar % 2 === 0) this.hit(introMusic, kit.crash, when, 1, 0.3);
        }
        this.step += 1;
        this.nextStep += STEP;
      }
    }

    setTrack(index) {
      const count = SA.TRACKS.length;
      this.track = ((index % count) + count) % count;
      this.beat = 0;
      if (this.ctx) this.nextBeat = this.ctx.currentTime + 0.12;
    }

    voice(dest, when, note, dur, gain, part, cutoff) {
      const ctx = this.ctx;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, when);
      env.gain.exponentialRampToValueAtTime(gain, when + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, when + dur);
      let input = env;
      if (part.filter || cutoff) {
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        if (cutoff) {
          filter.Q.value = 12;
          filter.frequency.setValueAtTime(cutoff, when);
          filter.frequency.exponentialRampToValueAtTime(Math.max(120, cutoff * 0.3), when + dur);
        } else if (part.filter) {
          const [from, to, q] = part.filter;
          filter.Q.value = q;
          filter.frequency.setValueAtTime(from, when);
          filter.frequency.exponentialRampToValueAtTime(to, when + dur);
        }
        filter.connect(env);
        input = filter;
      }
      env.connect(dest);
      const voices = part.layer ? [0, part.layer] : [0];
      for (const detune of voices) {
        const osc = ctx.createOscillator();
        osc.type = part.wave;
        osc.frequency.setValueAtTime(midi(note), when);
        osc.detune.value = detune;
        osc.connect(input);
        osc.start(when);
        osc.stop(when + dur + 0.02);
      }
    }

    playStep(track, kit, dest, i, when, step) {
      for (const drum of track.drums) {
        const hit = drum.pattern[i % drum.pattern.length];
        if (hit === "x" || hit === "o") {
          this.hit(dest, kit[drum.voice], when, drum.rate == null ? 1 : drum.rate, drum.gain * (hit === "o" ? 0.45 : 1));
        }
      }
      if (track.riff) {
        const note = track.riff[i % track.riff.length];
        if (note !== null) {
          const rate = Math.pow(2, note / 12);
          this.hit(dest, kit.chug, when, rate, 0.36);
          this.hit(dest, kit.chug, when + 0.011, rate * 0.997, 0.2);
        }
      }
      for (const part of track.parts) {
        if (i % part.div) continue;
        const note = part.notes[Math.floor(i / part.div) % part.notes.length];
        if (!note) continue;
        const cutoff = part.acid ? 520 + 1900 * (0.5 + 0.5 * Math.sin(i / 9)) : undefined;
        this.voice(dest, when, note, part.len * step, part.gain, part, cutoff);
      }
    }

    tick(intensity) {
      const live = this.ready();
      if (!live || !this.playing) return;
      const { ctx, gameMusic, kit } = live;
      const track = SA.TRACKS[this.track];
      const step = 60 / (track.bpm * (1 + (intensity - 1) * 0.05)) / 4;
      if (this.nextBeat < ctx.currentTime - 0.05) this.nextBeat = ctx.currentTime + 0.03;
      while (this.nextBeat < ctx.currentTime + 0.15) {
        const swing = track.swing && this.beat % 4 === 2 ? track.swing * step * 2 : 0;
        this.playStep(track, kit, gameMusic, this.beat, this.nextBeat + swing, step);
        this.beat++;
        this.nextBeat += step;
      }
    }

    dispose() {
      if (this.ctx) void this.ctx.close().catch(() => undefined);
      this.ctx = null;
      this.master = null;
      this.sfx = null;
      this.gameMusic = null;
      this.introMusic = null;
      this.rainGain = null;
      this.noise = null;
      this.kit = null;
    }
  }

  SA.ArcadeSound = ArcadeSound;
})();
