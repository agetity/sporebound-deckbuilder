// Tiny WebAudio synth: soft garden chimes and thuds, no audio files.
// Browsers need a user gesture first, so the context wakes on first input.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, seconds, type = "sine", gain = 0.08, slideTo = null) {
  if (muted) return;
  const audio = ensureContext();
  if (!audio) return;
  const osc = audio.createOscillator();
  const amp = audio.createGain();
  const now = audio.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
  amp.gain.setValueAtTime(gain, now);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  osc.connect(amp).connect(audio.destination);
  osc.start(now);
  osc.stop(now + seconds);
}

export const sounds = {
  card: () => tone(620, 0.12, "triangle", 0.06, 880),
  hit: () => tone(180, 0.16, "square", 0.05, 90),
  block: () => tone(320, 0.14, "sine", 0.07, 240),
  hurt: () => tone(140, 0.22, "sawtooth", 0.05, 80),
  bloom: () => { tone(880, 0.2, "sine", 0.07); setTimeout(() => tone(1320, 0.26, "sine", 0.06), 70); },
  reward: () => { tone(660, 0.16, "triangle", 0.07); setTimeout(() => tone(990, 0.22, "triangle", 0.07), 90); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.3, "triangle", 0.07), i * 120)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.34, "sine", 0.07), i * 140)),
  click: () => tone(520, 0.07, "triangle", 0.04),
};
