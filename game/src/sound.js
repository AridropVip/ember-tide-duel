// Original synthesized sound: soft card snaps, elemental chimes, combat
// thuds and a small win/loss motif. No audio files, everything is WebAudio.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, slideTo) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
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

const ELEMENT_NOTES = { ember: 392, tide: 330, grove: 294, storm: 466, prism: 523 };

export const sfx = {
  select() { tone(660, 0.07, 'sine', 0.05); },
  playCard(element) {
    tone(180, 0.12, 'triangle', 0.12, 90);
    tone(ELEMENT_NOTES[element] || 392, 0.25, 'sine', 0.08);
  },
  spell(element) {
    tone(ELEMENT_NOTES[element] || 392, 0.35, 'sawtooth', 0.04, (ELEMENT_NOTES[element] || 392) * 2);
  },
  hit() { tone(120, 0.16, 'square', 0.08, 60); },
  heroHit() { tone(90, 0.3, 'square', 0.12, 45); },
  heal() { tone(523, 0.3, 'sine', 0.07, 784); },
  resonance() { tone(784, 0.2, 'sine', 0.08); setTimeout(() => tone(1046, 0.3, 'sine', 0.08), 90); },
  endTurn() { tone(440, 0.12, 'triangle', 0.07, 330); },
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.45, 'triangle', 0.1), i * 140)); },
  loss() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.5, 'triangle', 0.1), i * 170)); },
};
