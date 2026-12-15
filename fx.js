// Sound effects and confetti, made in code so there are no files to download.
let audio = null;
let muted = false;
try { muted = localStorage.getItem('mathdash-muted') === '1'; } catch { /* storage blocked */ }

export const isMuted = () => muted;
export function toggleMute() {
  muted = !muted;
  try { localStorage.setItem('mathdash-muted', muted ? '1' : '0'); } catch { /* storage blocked */ }
  return muted;
}

function tone(freq, start = 0, length = 0.12, type = 'square', volume = 0.06) {
  if (muted) return;
  try {
    audio ||= new AudioContext();
    audio.resume();
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    const at = audio.currentTime + start;
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + length);
    osc.connect(gain).connect(audio.destination);
    osc.start(at);
    osc.stop(at + length);
  } catch { /* no sound on this device */ }
}

export const sound = {
  tick: () => tone(440, 0, 0.15),
  go: () => tone(880, 0, 0.35),
  right: (streak) => { const base = 520 + Math.min(streak, 12) * 35; tone(base, 0, 0.08); tone(base * 1.5, 0.07, 0.1); },
  wrong: () => tone(150, 0, 0.3, 'sawtooth'),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.25, 'triangle', 0.12)),
};

export function confetti(count = 90) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = document.createElement('div');
  box.className = 'confetti';
  box.setAttribute('aria-hidden', 'true');
  const colors = ['#ff4d4d', '#2f8bff', '#2fe07a', '#ffd23f', '#ffffff'];
  for (let i = 0; i < count; i++) {
    const bit = document.createElement('i');
    bit.style.cssText = `left:${Math.random() * 100}%;background:${colors[i % colors.length]};`
      + `animation-delay:${Math.random() * 0.6}s;animation-duration:${1.6 + Math.random() * 1.4}s`;
    box.append(bit);
  }
  document.body.append(box);
  setTimeout(() => box.remove(), 3800);
}
