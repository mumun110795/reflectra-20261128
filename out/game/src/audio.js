// All of REFLECTRA's sound, synthesised in the browser: no files, no network. The audio context is
// created on the first click or key press (browsers require a gesture), then tiny envelopes carry
// the dig chips, block thuds, shard chimes and the win and abyss tones.

export function createSound() {
  let ctx = null;
  let master = null;
  let noise = null;

  function unlock() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    ctx = new AudioContextClass();
    master = ctx.createGain();
    master.gain.value = 0.2;
    master.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.25, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  }

  function tone({ freq = 440, end = freq, dur = 0.12, type = 'triangle', vol = 0.5, delay = 0 }) {
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, end), t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function hiss({ dur = 0.09, vol = 0.25, cutoff = 1400, delay = 0 }) {
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = cutoff;
    filter.Q.value = 0.8;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(gain).connect(master);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  return {
    unlock,
    dig(id) {
      const base = [0, 170, 150, 120, 230, 310, 100, 520][id] ?? 160;
      hiss({ dur: 0.08, vol: 0.22, cutoff: 900 + base * 4 });
      tone({ freq: base * 1.6, end: base, dur: 0.09, type: 'square', vol: 0.16 });
    },
    place() {
      tone({ freq: 260, end: 180, dur: 0.09, type: 'triangle', vol: 0.24 });
      tone({ freq: 520, end: 390, dur: 0.06, type: 'sine', vol: 0.1, delay: 0.02 });
    },
    select() {
      tone({ freq: 880, end: 880, dur: 0.04, type: 'sine', vol: 0.12 });
    },
    jump() {
      tone({ freq: 300, end: 520, dur: 0.11, type: 'sine', vol: 0.14 });
    },
    shard() {
      [660, 880, 1320, 1760].forEach((freq, i) => tone({ freq, end: freq, dur: 0.28, type: 'sine', vol: 0.2, delay: i * 0.075 }));
    },
    win() {
      [523, 659, 784, 1046, 1318].forEach((freq, i) => tone({ freq, end: freq, dur: 0.7, type: 'triangle', vol: 0.18, delay: i * 0.14 }));
      tone({ freq: 261, end: 261, dur: 1.6, type: 'sine', vol: 0.1, delay: 0.1 });
    },
    lose() {
      tone({ freq: 220, end: 55, dur: 1.3, type: 'sawtooth', vol: 0.16 });
      hiss({ dur: 0.7, vol: 0.12, cutoff: 300 });
    },
  };
}
