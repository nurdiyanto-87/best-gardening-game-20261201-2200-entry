// Tiny sounds, synthesised in the browser with WebAudio: no audio files, no network.
// Everything is guarded, so a browser without audio (or a screenshot run) just stays quiet.
export function createSound() {
  let context = null;

  function audio() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
      return context;
    } catch {
      return null;
    }
  }

  function blip(frequency, duration, type, volume, when = 0) {
    const ctx = audio();
    if (!ctx) return;
    try {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(volume, ctx.currentTime + when);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + when + duration);
      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.start(ctx.currentTime + when);
      oscillator.stop(ctx.currentTime + when + duration);
    } catch {
      // A sound that cannot play is never worth an error.
    }
  }

  return {
    plant() { blip(220, 0.12, 'triangle', 0.12); blip(330, 0.1, 'triangle', 0.08, 0.05); },
    water() { blip(520, 0.18, 'sine', 0.07); blip(380, 0.22, 'sine', 0.06, 0.08); },
    coin() { blip(880, 0.1, 'sine', 0.1); blip(1318, 0.16, 'sine', 0.1, 0.07); },
    error() { blip(140, 0.16, 'square', 0.05); },
    festival() { [523, 659, 784, 1046].forEach((f, i) => blip(f, 0.2, 'triangle', 0.1, i * 0.09)); },
  };
}
