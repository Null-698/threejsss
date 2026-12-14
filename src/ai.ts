import { Vehicle, dt } from "./physics";
import { clamp, mix, s } from "./data";
export class Driver {
  lane = 0;
  stuck = 0;
  clock = 0;
  control(v: Vehicle, field: Vehicle[], mu: number) {
    const { i, t, pose: p, speed, ai } = v;
    this.clock += dt;
    if (speed < 1) this.stuck += dt;
    else this.stuck = 0;
    if (this.stuck > 3) {
      v.reset(i, this.lane);
      this.stuck = 0;
    }
    const r = t.r(i),
      ahead = Math.max(3, Math.round(speed * 0.18)),
      w = t.width[t.idx(i)] - 2;
    let target = [32, 43, 56][s.level] + ai * 0.45;
    let lane = clamp(
      (t.r(i + ahead * 2).x * r.z - t.r(i + ahead * 2).z * r.x) * 7,
      -2,
      2,
    );
    const risk = [0.55, 0.68, 0.79][s.level];
    for (let k = 1; k < 42; k += 3) {
      const d =
        t
          .r(i + k - 2)
          .subtract(t.r(i + k + 2))
          .length() / 12;
      target = Math.min(
        target,
        Math.sqrt(mu * ((risk * 9.8) / (d + 0.0004) + Math.max(0, k - 4) * 34)),
      );
    }
    if (Math.sin(this.clock * 0.27 + ai * 6.8) > 0.978) lane += 1.8;
    for (const o of field)
      if (o !== v) {
        const dx = o.pose.x - p.x,
          dz = o.pose.z - p.z,
          dist = dx * r.z - dz * r.x,
          side = dx * r.x + dz * r.z;
        if (Math.abs(side) > 8 || dist > 25 || dist < -12) continue;
        const other = (o.pose.x - t.p(i).x) * r.x + (o.pose.z - t.p(i).z) * r.z;
        if (dist < -4) lane = other * 0.42;
        else if (dist < 12 || o.speed < speed + 1) {
          lane = other + (other > 0 ? -3.7 : 3.7);
          if (dist > 0 && dist < 10 && Math.abs(side) < 2.4)
            target = Math.min(target, Math.max(4, o.speed - 2));
        }
      }
    this.lane = mix(this.lane, clamp(lane, -w, w), 0.025);
    const goal = t.at(i + ahead, this.lane),
      dx = goal.x - p.x,
      dz = goal.z - p.z;
    const error = Math.atan2(
      dx * Math.cos(p.a) - dz * Math.sin(p.a),
      -dx * Math.sin(p.a) - dz * Math.cos(p.a),
    );
    return {
      turn: clamp(
        (error * 5.3) /
          (Math.hypot(dx, dz) * (0.035 + 0.54 / (1 + (speed * speed) / 180))),
        -1,
        1,
      ),
      gas: clamp((target - speed) * 0.8),
      brake: clamp((speed - target) * 0.5),
      hand: false,
    };
  }
}
