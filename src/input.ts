import { s, clamp, save } from "./data";
export const keys = new Set<string>();
let raw = 0,
  center = NaN,
  tilt = 0,
  connected = false;
function motion(e: DeviceOrientationEvent) {
  if (e.gamma == null || e.beta == null) return;
  const a =
    ((screen.orientation?.angle ?? (window as any).orientation ?? 0) *
      Math.PI) /
    180;
  const beta = (e.beta * Math.PI) / 180,
    gamma = (e.gamma * Math.PI) / 180;
  raw =
    (Math.asin(
      clamp(
        Math.cos(a) * Math.sin(gamma) * Math.cos(beta) +
          Math.sin(a) * Math.sin(beta),
        -1,
        1,
      ),
    ) *
      180) /
    Math.PI;
  connected = true;
  if (isNaN(center)) center = raw;
}
export function calibrate() {
  center = NaN;
  tilt = 0;
}
window.addEventListener("orientationchange", calibrate);
screen.orientation?.addEventListener("change", calibrate);
export async function enable() {
  try {
    if (!isSecureContext || !window.DeviceOrientationEvent) throw Error();
    const api = DeviceOrientationEvent as any;
    if (api.requestPermission && (await api.requestPermission()) !== "granted")
      throw Error();
    calibrate();
    window.addEventListener("deviceorientation", motion);
    s.tilt = true;
    save();
    return true;
  } catch {
    s.tilt = false;
    save();
    return false;
  }
}
export function read() {
  const pad = navigator.getGamepads?.()[0];
  const button = (i: number) => pad?.buttons[i]?.value || 0;
  const held = (a: string, b: string) => +(keys.has(a) || keys.has(b));
  const delta = raw - center;
  tilt +=
    ((s.tilt && connected && !isNaN(delta)
      ? clamp(((Math.abs(delta) - s.dead) * s.sensitivity) / 32) *
        Math.sign(delta)
      : 0) -
      tilt) *
    0.09;
  const axis = pad?.axes[0] || 0;
  return {
    gas: held("KeyW", "ArrowUp") || button(7),
    brake: held("KeyS", "ArrowDown") || button(6),
    turn:
      held("KeyD", "ArrowRight") - held("KeyA", "ArrowLeft") ||
      (Math.abs(axis) > 0.1 ? axis : tilt),
    hand: keys.has("Space") || !!button(0),
  };
}
