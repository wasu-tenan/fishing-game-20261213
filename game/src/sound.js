// sound.js — WebAudio synth only: cast whoosh, splash, nibble blips,
// the true-bite ding, reel clicks, catch arpeggio, coin chime and the
// dreaded line snap. No audio files; everything is oscillators + noise.

let audioContext = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

// ensureAudio must be called from a user gesture at least once.
export function ensureAudio() {
  if (!audioContext) {
    const Factory = window.AudioContext || window.webkitAudioContext;
    if (Factory) audioContext = new Factory();
  }
  if (audioContext && audioContext.state === "suspended") {
    audioContext.resume();
  }
  return audioContext;
}

function tone(freqFrom, freqTo, seconds, type, volume, delay = 0) {
  if (muted || !audioContext) return;
  const start = audioContext.currentTime + delay;
  const osc = audioContext.createOscillator();
  const gain = audioContext.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, start);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), start + seconds);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
  osc.connect(gain).connect(audioContext.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.02);
}

function noiseBurst(seconds, filterFreq, volume, delay = 0) {
  if (muted || !audioContext) return;
  const start = audioContext.currentTime + delay;
  const frames = Math.max(1, Math.floor(audioContext.sampleRate * seconds));
  const buffer = audioContext.createBuffer(1, frames, audioContext.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  const source = audioContext.createBufferSource();
  source.buffer = buffer;
  const filter = audioContext.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = filterFreq;
  const gain = audioContext.createGain();
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(audioContext.destination);
  source.start(start);
}

export const sounds = {
  castWhoosh() { noiseBurst(0.34, 1400, 0.16); },
  splash() { noiseBurst(0.28, 700, 0.22); tone(320, 120, 0.22, "sine", 0.1); },
  nibble() { tone(660, 520, 0.09, "sine", 0.07); },
  trueBite() { tone(880, 1320, 0.16, "triangle", 0.16); tone(1320, 1760, 0.2, "triangle", 0.12, 0.09); },
  strike() { noiseBurst(0.16, 2000, 0.14); },
  reelClick() { tone(1900, 1500, 0.03, "square", 0.025); },
  surgeWarning() { tone(220, 185, 0.24, "sawtooth", 0.06); },
  lineSnap() { tone(1400, 90, 0.4, "sawtooth", 0.18); noiseBurst(0.2, 2600, 0.16); },
  escape() { tone(520, 240, 0.4, "triangle", 0.12); },
  catchFanfare() {
    [523, 659, 784, 1047].forEach((freq, i) => tone(freq, freq, 0.24, "triangle", 0.15, i * 0.11));
  },
  coin() { tone(1568, 1568, 0.1, "square", 0.07); tone(2093, 2093, 0.22, "square", 0.07, 0.08); },
  orderDone() {
    [659, 784, 988, 1319].forEach((freq, i) => tone(freq, freq, 0.26, "triangle", 0.14, i * 0.1));
  },
  uiClick() { tone(740, 620, 0.06, "sine", 0.06); },
  denied() { tone(196, 147, 0.2, "square", 0.07); },
};
