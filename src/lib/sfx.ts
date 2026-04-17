// Sound effects using WebAudio (no external assets needed)
let ctx: AudioContext | null = null;
function getCtx() {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (Ctor) ctx = new Ctor();
  }
  return ctx;
}

function tone(freq: number, duration = 0.15, type: OscillatorType = "sine", gain = 0.15) {
  const c = getCtx();
  if (!c) return;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.value = gain;
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + duration);
  osc.connect(g).connect(c.destination);
  osc.start();
  osc.stop(c.currentTime + duration);
}

export const sfx = {
  bid: () => tone(660, 0.1, "triangle", 0.18),
  tick: () => tone(880, 0.05, "square", 0.06),
  correct: () => { tone(523, 0.1, "sine", 0.15); setTimeout(() => tone(784, 0.18, "sine", 0.18), 90); },
  wrong: () => { tone(220, 0.18, "sawtooth", 0.18); setTimeout(() => tone(140, 0.22, "sawtooth", 0.18), 100); },
  win: () => { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.18, "triangle", 0.2), i * 110)); },
  power: () => { tone(440, 0.06, "square", 0.15); setTimeout(() => tone(880, 0.12, "square", 0.18), 60); },
  start: () => tone(392, 0.25, "triangle", 0.2),
};
