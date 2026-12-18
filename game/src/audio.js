// All sound is synthesized with WebAudio — no audio files, works offline.
// A low ember-pad hums under the duel; card sounds are short shaped blips.

let ctx = null;
let master = null;
let muted = false;
let padNodes = null;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    startPad();
  } catch { ctx = null; }
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export const isMuted = () => muted;

function tone(freq, dur, { type = 'sine', vol = 0.2, slide = null, delay = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slide), t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noise(dur, { vol = 0.15, freq = 1200, delay = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, (ctx.sampleRate * dur) | 0);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = freq; filter.Q.value = 0.8;
  const gain = ctx.createGain();
  gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(master);
  src.start(t0);
}

function startPad() {
  if (!ctx || padNodes) return;
  const gain = ctx.createGain();
  gain.gain.value = 0.035;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 420;
  const oscs = [110, 164.8, 220].map((f, i) => {
    const o = ctx.createOscillator();
    o.type = i === 2 ? 'triangle' : 'sine';
    o.frequency.value = f;
    o.detune.value = i * 4 - 4;
    o.connect(filter);
    o.start();
    return o;
  });
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.frequency.value = 0.07; lfoGain.gain.value = 140;
  lfo.connect(lfoGain).connect(filter.frequency);
  lfo.start();
  filter.connect(gain).connect(master);
  padNodes = { oscs, gain };
}

export const sfx = {
  select: () => tone(660, 0.07, { type: 'triangle', vol: 0.08 }),
  play: () => { noise(0.16, { vol: 0.2, freq: 700 }); tone(180, 0.18, { type: 'triangle', vol: 0.22, slide: 90 }); },
  spell: () => { tone(880, 0.3, { type: 'sine', vol: 0.14, slide: 1760 }); noise(0.25, { vol: 0.08, freq: 2600 }); },
  hit: () => { noise(0.12, { vol: 0.28, freq: 380 }); tone(120, 0.16, { type: 'square', vol: 0.1, slide: 55 }); },
  faceHit: () => { noise(0.2, { vol: 0.3, freq: 240 }); tone(90, 0.3, { type: 'sawtooth', vol: 0.12, slide: 45 }); },
  death: () => { tone(420, 0.4, { type: 'triangle', vol: 0.14, slide: 70 }); noise(0.3, { vol: 0.12, freq: 900 }); },
  heal: () => { tone(523, 0.22, { vol: 0.1 }); tone(784, 0.3, { vol: 0.1, delay: 0.09 }); },
  kindle: () => { noise(0.35, { vol: 0.16, freq: 1500 }); tone(330, 0.25, { type: 'triangle', vol: 0.1, slide: 660 }); },
  draw: () => noise(0.09, { vol: 0.1, freq: 2000 }),
  turn: () => tone(440, 0.14, { type: 'triangle', vol: 0.1 }),
  deny: () => tone(160, 0.14, { type: 'square', vol: 0.07 }),
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.45, { type: 'triangle', vol: 0.16, delay: i * 0.13 })),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.5, { type: 'triangle', vol: 0.15, delay: i * 0.16 })),
};
