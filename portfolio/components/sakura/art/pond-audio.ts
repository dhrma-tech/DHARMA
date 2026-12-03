// Pond sound, synthesized with the Web Audio API (no audio files). Nothing plays until
// the visitor interacts: a click on the water makes a drop; the ambient water bed only
// runs while the sound button is on.

let ctx: AudioContext | null = null;
let ambient: { stop: () => void } | null = null;

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx ??= new AC();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function noiseBuffer(ac: AudioContext, seconds: number, brown = false) {
  const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * seconds), ac.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1;
    if (brown) {
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.5;
    } else data[i] = white;
  }
  return buf;
}

/** A single water drop: a falling pitch "bloop" plus a short splash of filtered noise. */
export function plop(intensity = 1) {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime;
  const out = ac.createGain();
  out.gain.value = 0.22 * intensity;
  out.connect(ac.destination);

  const osc = ac.createOscillator();
  osc.type = "sine";
  const f0 = 700 + Math.random() * 500;
  osc.frequency.setValueAtTime(f0, t);
  osc.frequency.exponentialRampToValueAtTime(f0 * 0.28, t + 0.16);
  const og = ac.createGain();
  og.gain.setValueAtTime(0.0001, t);
  og.gain.exponentialRampToValueAtTime(0.9, t + 0.006);
  og.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
  osc.connect(og).connect(out);
  osc.start(t);
  osc.stop(t + 0.26);

  const n = ac.createBufferSource();
  n.buffer = noiseBuffer(ac, 0.12);
  const bp = ac.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 1700;
  bp.Q.value = 0.9;
  const ng = ac.createGain();
  ng.gain.setValueAtTime(0.35, t);
  ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
  n.connect(bp).connect(ng).connect(out);
  n.start(t);
}

/** Gentle water bed: low-passed brown noise with a slow swell and the odd bubble. */
export function startAmbient() {
  const ac = audio();
  if (!ac || ambient) return;
  const src = ac.createBufferSource();
  src.buffer = noiseBuffer(ac, 4, true);
  src.loop = true;
  const lp = ac.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 520;
  const gain = ac.createGain();
  gain.gain.value = 0;
  gain.gain.linearRampToValueAtTime(0.09, ac.currentTime + 1.2);
  const lfo = ac.createOscillator();
  lfo.frequency.value = 0.12;
  const lfoGain = ac.createGain();
  lfoGain.gain.value = 0.03;
  lfo.connect(lfoGain).connect(gain.gain);
  src.connect(lp).connect(gain).connect(ac.destination);
  src.start();
  lfo.start();
  let timer: ReturnType<typeof setTimeout>;
  const bubble = () => {
    plop(0.18);
    timer = setTimeout(bubble, 1800 + Math.random() * 3500);
  };
  timer = setTimeout(bubble, 1500);
  ambient = {
    stop: () => {
      clearTimeout(timer);
      const now = ac.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.linearRampToValueAtTime(0, now + 0.4);
      setTimeout(() => {
        src.stop();
        lfo.stop();
      }, 450);
    },
  };
}

export function stopAmbient() {
  ambient?.stop();
  ambient = null;
}
