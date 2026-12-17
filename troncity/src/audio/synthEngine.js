/**
 * Procedural dual-era synthesizer soundscape (starts muted until user toggles Sound).
 * - 1980s era: bright analog arpeggios & punchy square/saw Moog bass
 * - Modern era: deep sub-bass drone, warm detuned cinematic pads & pulsing dark arps
 */
export class TronSynthEngine {
  constructor(initialEra = '1980s') {
    this.era = initialEra;
    this.isPlaying = false;
    this.ctx = null;
    this.masterGain = null;
    this.droneNodes = [];
    this.stepTimer = null;
    this.stepIndex = 0;
  }

  #ensureContext() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.0001;
    this.masterGain.connect(this.ctx.destination);
  }

  start() {
    this.#ensureContext();
    if (!this.ctx) return false;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    this.isPlaying = true;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(0.22, now, 0.25);

    this.#rebuildDrone();
    this.#startSequencer();
    return true;
  }

  stop() {
    this.isPlaying = false;
    if (this.stepTimer) {
      clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(0.0001, now, 0.12);
    setTimeout(() => {
      if (!this.isPlaying) {
        this.#stopDrone();
      }
    }, 350);
  }

  toggle() {
    if (this.isPlaying) {
      this.stop();
      return false;
    }
    return this.start();
  }

  setEra(era) {
    this.era = era === 'modern' ? 'modern' : '1980s';
    if (this.isPlaying) {
      this.#rebuildDrone();
      this.#startSequencer();
    }
  }

  #stopDrone() {
    for (const node of this.droneNodes) {
      try {
        node.stop?.();
        node.disconnect?.();
      } catch {
        // Ignore already-stopped oscillator cleanup
      }
    }
    this.droneNodes = [];
  }

  #rebuildDrone() {
    this.#stopDrone();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';

    const droneGain = this.ctx.createGain();

    if (this.era === 'modern') {
      // Deep brooding Legacy sub-bass + fifth dark cinematic pad (D1 + A1 + D2)
      filter.frequency.setValueAtTime(340, now);
      filter.Q.setValueAtTime(3.2, now);
      droneGain.gain.setValueAtTime(0.45, now);

      const freqs = [36.71, 73.42, 110.0, 146.83];
      freqs.forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        osc.type = idx === 0 ? 'sine' : 'sawtooth';
        osc.frequency.setValueAtTime(f, now);
        osc.detune.setValueAtTime((idx - 1.5) * 6.5, now);
        osc.connect(filter);
        osc.start(now);
        this.droneNodes.push(osc);
      });
    } else {
      // Warm 1982 analog synth pad (C2 + G2)
      filter.frequency.setValueAtTime(520, now);
      filter.Q.setValueAtTime(1.5, now);
      droneGain.gain.setValueAtTime(0.28, now);

      const freqs = [65.41, 130.81, 196.0];
      freqs.forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        osc.type = idx === 0 ? 'triangle' : 'sawtooth';
        osc.frequency.setValueAtTime(f, now);
        osc.detune.setValueAtTime((idx - 1) * 4, now);
        osc.connect(filter);
        osc.start(now);
        this.droneNodes.push(osc);
      });
    }

    filter.connect(droneGain);
    droneGain.connect(this.masterGain);
    this.droneNodes.push(filter, droneGain);
  }

  #startSequencer() {
    if (this.stepTimer) {
      clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
    if (!this.isPlaying || !this.ctx) return;

    const tempoMs = this.era === 'modern' ? 140 : 165;
    this.stepTimer = setInterval(() => {
      if (!this.isPlaying || !this.ctx) return;
      this.#playStep(this.stepIndex++);
    }, tempoMs);
  }

  #playStep(step) {
    const now = this.ctx.currentTime;

    if (this.era === '1980s') {
      // Classic bright 1982 C-minor analog arpeggio
      const arpNotes = [261.63, 311.13, 392.0, 466.16, 523.25, 466.16, 392.0, 311.13];
      const freq = arpNotes[step % arpNotes.length];

      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2200, now);
      filter.frequency.exponentialRampToValueAtTime(480, now + 0.14);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now);
      osc.stop(now + 0.16);
    } else {
      // Modern pulsing D-minor Legacy driving bass arpeggio + occasional glassy high chime
      const bassNotes = [73.42, 73.42, 87.31, 73.42, 110.0, 73.42, 98.0, 87.31];
      const freq = bassNotes[step % bassNotes.length];

      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(920, now);
      filter.frequency.exponentialRampToValueAtTime(160, now + 0.12);
      filter.Q.setValueAtTime(4.5, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now);
      osc.stop(now + 0.14);

      // Crystalline high accent every 8th pulse
      if (step % 8 === 0) {
        const chime = this.ctx.createOscillator();
        const cGain = this.ctx.createGain();
        chime.type = 'triangle';
        chime.frequency.setValueAtTime(step % 16 === 0 ? 587.33 : 440.0, now);
        cGain.gain.setValueAtTime(0.001, now);
        cGain.gain.linearRampToValueAtTime(0.09, now + 0.02);
        cGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.55);
        chime.connect(cGain);
        cGain.connect(this.masterGain);
        chime.start(now);
        chime.stop(now + 0.56);
      }
    }
  }
}
