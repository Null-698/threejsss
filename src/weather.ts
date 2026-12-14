import { s, clamp, mix } from "./data";
import { boom } from "./audio";
export class Climate {
  hour = s.hour;
  type = s.weather;
  timer = 0;
  wet = 0;
  snow = 0;
  cloud = 0;
  fog = 0;
  wind = 0;
  rain = 0;
  flakes = 0;
  flash = 0;
  storm = 0;
  day = 1;
  clock = 0;
  constructor() {
    this.tick(0, true);
  }
  tick(d: number, init = false) {
    this.clock += d;
    if (s.cycle || s.mode === 3) this.hour = (this.hour + d * 0.05) % 24;
    if (s.dynamic || s.mode === 3) {
      this.timer += d;
      if (this.timer > 55) {
        this.timer = 0;
        this.type = (this.type + 1 + Math.floor(Math.random() * 6)) % 9;
      }
    }
    const t = this.type,
      k = init ? 1 : 1 - Math.exp(-d * 0.25);
    this.cloud = mix(
      this.cloud,
      [0, 0.38, 0.89, 0.76, 0.95, 1, 0.76, 0.85, 1][t],
      k,
    );
    this.fog = mix(
      this.fog,
      [0.00045, 0.00059, 0.001, 0.002, 0.0036, 0.005, 0.016, 0.004, 0.012][t],
      k,
    );
    this.wind = mix(this.wind, [0, 5, 10, 13, 20, 35, 5, 10, 31][t], k);
    this.rain = mix(this.rain, [0, 0, 0, 0.35, 0.81, 1, 0, 0, 0][t], k);
    this.flakes = mix(this.flakes, t === 8 ? 1 : t === 7 ? 0.51 : 0, k);
    this.wet = mix(
      this.wet,
      Math.min(1, this.rain * 1.44),
      init ? 1 : d * 0.098,
    );
    this.snow = mix(
      this.snow,
      this.flakes > 0.15 ? 1 : 0,
      init ? 0.55 : d * 0.042,
    );
    this.day = clamp(0.5 + Math.sin(((this.hour - 6) * Math.PI) / 12) * 2.2);
    this.flash *= Math.exp(-d * 10);
    if (t === 5 && (this.storm -= d) <= 0) {
      this.flash = 1;
      this.storm = 3 + Math.random() * 9;
      setTimeout(() => boom(3), 750);
    }
  }
  grip(speed: number) {
    return (
      1.17 -
      this.wet * (0.31 + 0.32 * clamp((Math.abs(speed) - 29) / 24) * this.wet) -
      this.snow * 0.57
    );
  }
}
