// WebAudio sound effects, synthesized live: no audio files, no network.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function audio() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, slideTo) {
  if (muted) return;
  const ac = audio();
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  amp.gain.setValueAtTime(gain, ac.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}

function noise(dur, gain, filterFreq) {
  if (muted) return;
  const ac = audio();
  const buffer = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const amp = ac.createGain();
  amp.gain.setValueAtTime(gain, ac.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start();
}

export const sfx = {
  cast() { noise(0.35, 0.12, 1800); },
  plop() { tone(320, 0.18, 'sine', 0.18, 90); noise(0.12, 0.08, 900); },
  nibble() { tone(660, 0.07, 'sine', 0.06); },
  bite() { noise(0.3, 0.22, 1400); tone(880, 0.12, 'triangle', 0.14); },
  hook() { tone(520, 0.1, 'triangle', 0.16, 780); },
  reel() { tone(1400 + Math.random() * 300, 0.03, 'square', 0.025); },
  splash() { noise(0.45, 0.2, 1100); },
  catchJingle() {
    [523, 659, 784, 1046].forEach((f, i) =>
      setTimeout(() => tone(f, 0.22, 'triangle', 0.14), i * 90));
  },
  snap() { noise(0.15, 0.25, 3000); tone(180, 0.3, 'sawtooth', 0.1, 60); },
  coin() { tone(1320, 0.09, 'square', 0.07); setTimeout(() => tone(1760, 0.14, 'square', 0.07), 70); },
  deny() { tone(220, 0.15, 'square', 0.08, 180); },
};
