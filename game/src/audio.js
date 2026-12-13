// Synthesized sound: wading splashes, brass, coin chimes and a hound
// snarl, all from oscillators and filtered noise. No audio files.
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, seconds, type = 'sine', gain = 0.08, slideTo = null, delay = 0) {
    const ac = ensure();
    if (!ac || muted) return;
    const start = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
    amp.gain.setValueAtTime(gain, start);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(amp).connect(ac.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  }

  function rustle(seconds = 0.09, gain = 0.05, delay = 0) {
    const ac = ensure();
    if (!ac || muted) return;
    const start = ac.currentTime + delay;
    const frames = Math.floor(ac.sampleRate * seconds);
    const buffer = ac.createBuffer(1, frames, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    const source = ac.createBufferSource();
    source.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 2400;
    const amp = ac.createGain();
    amp.gain.value = gain;
    source.connect(filter).connect(amp).connect(ac.destination);
    source.start(start);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    play(event) {
      if (muted) return;
      switch (event) {
        case 'step':
          rustle(0.07, 0.028);
          break;
        case 'coin':
          tone(1320, 0.12, 'triangle', 0.06);
          tone(1760, 0.16, 'triangle', 0.05, null, 0.05);
          break;
        case 'streak':
          tone(1046, 0.1, 'triangle', 0.045);
          tone(1396, 0.14, 'triangle', 0.04, null, 0.05);
          break;
        case 'key':
          tone(880, 0.14, 'triangle', 0.07);
          tone(1174, 0.2, 'triangle', 0.07, null, 0.09);
          tone(1568, 0.3, 'sine', 0.06, null, 0.18);
          break;
        case 'oilFlask':
          rustle(0.16, 0.07);
          tone(520, 0.22, 'sine', 0.05, 780, 0.05);
          break;
        case 'crank':
          tone(2400, 0.06, 'square', 0.03, 1400);
          rustle(0.18, 0.08, 0.04);
          break;
        case 'locked':
          tone(196, 0.16, 'square', 0.035);
          tone(147, 0.2, 'square', 0.03, null, 0.1);
          break;
        case 'gate':
          tone(392, 0.5, 'triangle', 0.06, 784);
          rustle(0.5, 0.08, 0.1);
          break;
        case 'houndHit':
          tone(880, 0.18, 'sawtooth', 0.05, 440);
          rustle(0.22, 0.09);
          break;
        case 'chamber':
          tone(659, 0.25, 'triangle', 0.06);
          tone(988, 0.4, 'triangle', 0.06, null, 0.14);
          break;
        case 'dark':
          tone(392, 1.1, 'sine', 0.07, 98);
          break;
        case 'won':
          [523, 659, 784, 1046].forEach((freq, i) => tone(freq, 0.45, 'triangle', 0.07, null, i * 0.16));
          rustle(0.6, 0.05, 0.5);
          break;
        default:
          break;
      }
    },
  };
}
