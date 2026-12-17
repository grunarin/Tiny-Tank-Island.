/**
 * Procedural Web Audio API sound effects & haptic feedback engine.
 * Zero external audio assets required — works reliably offline & on Railway!
 */

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  vibrate(pattern) {
    try {
      if (navigator.vibrate) {
        navigator.vibrate(pattern);
      }
    } catch (_) {}
  }

  _tone(freqStart, freqEnd, duration, type = "sine", gainPeak = 0.18, delay = 0) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  _noise(duration, gainPeak = 0.14, filterFreq = 800) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;

    const sampleRate = this.ctx.sampleRate;
    const len = Math.floor(sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, len, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = filterFreq;

    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;
    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
  }

  playClick() {
    this._tone(580, 740, 0.06, "triangle", 0.12);
  }

  playShoot(isLocal = true) {
    const vol = isLocal ? 0.24 : 0.09;
    this._tone(210, 58, 0.18, "triangle", vol);
    this._noise(0.14, isLocal ? 0.18 : 0.06, 900);
    if (isLocal) this.vibrate(22);
  }

  playEmptyClick() {
    this._tone(220, 180, 0.07, "square", 0.08);
  }

  playHit(isLocalVictim = false) {
    if (isLocalVictim) {
      // Punchy impact + tactile vibration when shot!
      this._tone(160, 48, 0.24, "sawtooth", 0.24);
      this._noise(0.22, 0.22, 650);
      this.vibrate([65, 30, 45]);
    } else {
      this._tone(290, 120, 0.12, "triangle", 0.12);
      this._noise(0.1, 0.08, 1200);
    }
  }

  playExplosion(isLocal = false) {
    this._tone(130, 32, 0.42, "sawtooth", isLocal ? 0.28 : 0.14);
    this._noise(0.45, isLocal ? 0.26 : 0.14, 520);
    if (isLocal) this.vibrate([100, 40, 120]);
  }

  playCratePickup() {
    this._tone(523.25, 659.25, 0.11, "sine", 0.16, 0);
    this._tone(659.25, 880, 0.14, "sine", 0.16, 0.08);
    this.vibrate(25);
  }

  playQuizCorrect() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this._tone(n, n, 0.16, "triangle", 0.17, i * 0.07);
    });
    this.vibrate([25, 25, 40]);
  }

  playQuizWrong() {
    this._tone(260, 195, 0.18, "sawtooth", 0.14, 0);
    this._tone(195, 145, 0.24, "sawtooth", 0.14, 0.14);
    this.vibrate([50, 30, 50]);
  }

  playVictory() {
    const melody = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const times = [0, 0.11, 0.22, 0.34, 0.5, 0.62];
    melody.forEach((n, i) => {
      this._tone(n, n, 0.22, "triangle", 0.2, times[i]);
    });
  }

  speakWord(word) {
    try {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(word);
        utter.lang = "en-US";
        utter.rate = 0.88;
        window.speechSynthesis.speak(utter);
      }
    } catch (_) {}
  }
}

export const sound = new SoundEngine();
