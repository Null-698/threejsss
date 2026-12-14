import { s, clamp } from "./data";
import type { Vehicle } from "./physics";
let ctx: AudioContext, master: GainNode, noise: AudioBuffer, echo: GainNode;
const sounds: {
  gain: GainNode;
  node: AudioBufferSourceNode | OscillatorNode;
}[] = [];
export function sound() {
  if (ctx) {
    ctx.resume();
    return;
  }
  ctx = new AudioContext();
  master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  const delay = ctx.createDelay();
  delay.delayTime.value = 0.16;
  echo = ctx.createGain();
  echo.gain.value = 0;
  master.connect(delay).connect(echo).connect(ctx.destination);
  noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const a = noise.getChannelData(0);
  for (let j = 0; j < a.length; j++) a[j] = Math.random() * 2 - 1;
  for (let i = 0; i < 7; i++) {
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(master);
    const filter = ctx.createBiquadFilter();
    filter.frequency.value = [390, 280, 2600, 900, 5000, 1700, 200][i];
    filter.connect(gain);
    let node;
    if (i < 3) {
      node = ctx.createOscillator();
      node.type = i === 0 ? "sawtooth" : i === 1 ? "triangle" : "sine";
    } else {
      node = ctx.createBufferSource();
      node.buffer = noise;
      node.loop = true;
    }
    node.connect(filter);
    node.start();
    sounds.push({ gain, node });
  }
}
export function mute() {
  if (master) master.gain.value = 0;
}
export function boom(seconds: number) {
  if (!ctx) return;
  const src = ctx.createBufferSource(),
    g = ctx.createGain(),
    f = ctx.createBiquadFilter(),
    pan = ctx.createStereoPanner();
  src.buffer = noise;
  src.loop = true;
  pan.pan.value = Math.random() * 2 - 1;
  f.frequency.value = seconds > 1 ? 135 : 490;
  g.gain.value = 2;
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
  src.connect(f).connect(g).connect(pan).connect(master);
  src.start();
  src.stop(ctx.currentTime + seconds);
}
let hit = 0;
export function audio(
  v: Vehicle,
  gas: number,
  rain: number,
  wet: number,
  tunnel: boolean,
) {
  if (!ctx) return;
  master.gain.value = s.sound ? 0.55 : 0;
  echo.gain.value = tunnel ? 0.51 : 0;
  const speed = Math.abs(v.speed),
    load = v.shiftTime > 0 ? 0.02 : gas,
    r = v.rpm / 60;
  const levels = [
    0.044 + 0.098 * load,
    0.127 + 0.12 * load,
    load * r * 0.00016,
    0.002 + speed * 0.003,
    rain * 0.084,
    clamp(Math.abs(v.slide) * 2 - 0.15) * clamp(speed / 12) * 0.18,
    0.04 + wet * speed * 0.009,
  ];
  sounds.forEach(({ node, gain }, i) => {
    gain.gain.setTargetAtTime(levels[i], ctx.currentTime, 0.04);
    if ("frequency" in node)
      node.frequency.setTargetAtTime(
        [r * (2 + v.car * 0.5), r, 480 + r * 10][i],
        ctx.currentTime,
        0.02,
      );
  });
  if (v.impact > 2 && performance.now() - hit > 500) {
    boom(0.28);
    hit = performance.now();
  }
}
