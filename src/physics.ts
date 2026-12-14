import R from "@dimforge/rapier3d-compat";
import { Track } from "./track";
import { cars, s, clamp, mix } from "./data";
export const dt = 1 / 100;
export type Control = {
  gas: number;
  brake: number;
  turn: number;
  hand: boolean;
};
export class Vehicle {
  body: R.RigidBody;
  spec;
  i = 0;
  gear = 1;
  rpm = 900;
  speed = 0;
  steer = 0;
  slide = 0;
  shiftTime = 0;
  ax = 0;
  az = 0;
  reverse = 0;
  braking = false;
  impact = 0;
  wheels = Array.from({ length: 4 }, () => ({
    spring: 0,
    v: 0,
    spin: 0,
    omega: 0,
  }));
  prev = { x: 0, z: 0, a: 0 };
  pose = { x: 0, z: 0, a: 0 };
  constructor(
    world: R.World,
    public t: Track,
    public car: number,
    public ai = 0,
  ) {
    this.spec = cars[car];
    this.body = world.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .enabledTranslations(true, false, true)
        .enabledRotations(false, true, false)
        .setCcdEnabled(true),
    );
    world.createCollider(
      R.ColliderDesc.cuboid(0.94, 0.6, 2.04)
        .setMass(this.spec.kg)
        .setFriction(0.24)
        .setRestitution(0.12),
      this.body,
    );
    this.reset(ai * 4, ai % 2 ? 2 : -2);
  }
  reset(i = this.i, lane = 0) {
    const p = this.t.at(i, lane),
      r = this.t.r(i),
      a = Math.atan2(-r.z, r.x);
    this.body.setTranslation({ x: p.x, y: 0, z: p.z }, true);
    this.body.setRotation(
      { x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) },
      true,
    );
    this.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    this.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    this.i = i;
    this.gear = 1;
    this.reverse = 0;
    this.speed = 0;
    this.pose = { x: p.x, z: p.z, a };
    this.prev = this.pose;
    this.wheels.forEach((w) => {
      w.omega = w.spring = w.v = 0;
    });
    this.ax = this.az = this.steer = this.impact = 0;
  }
  shift(d: number) {
    if (this.shiftTime <= 0) {
      this.gear = clamp(this.gear + d, -1, 6);
      this.shiftTime = 0.19;
    }
  }
  sync() {
    const { x, z } = this.body.translation(),
      q = this.body.rotation(),
      a = 2 * Math.atan2(q.y, q.w);
    this.prev = this.pose;
    this.pose = {
      x,
      z,
      a:
        this.prev.a +
        Math.atan2(Math.sin(a - this.prev.a), Math.cos(a - this.prev.a)),
    };
    this.i = this.t.nearest(this.i, x, z);
  }
  tick({ gas, brake, turn, hand }: Control, grip: number, wind: number) {
    const { a } = this.pose,
      c = Math.cos(a),
      b = Math.sin(a),
      v = this.body.linvel(),
      u = -b * v.x - c * v.z,
      l = c * v.x - b * v.z,
      yaw = this.body.angvel().y;
    this.impact = Math.max(this.impact * 0.96, Math.abs(this.speed - u) - 1);
    this.speed = u;
    const speed = Math.abs(u);
    this.slide = Math.atan2(l, Math.max(3, speed));
    const auto = this.ai || !s.manual;
    this.steer = mix(
      this.steer,
      turn *
        (0.035 + 0.54 / (1 + (speed * speed) / 180)) *
        (this.ai ? 1 : 0.62 + 0.38 / (1 + (speed * speed) / 220)),
      dt * (this.ai ? 10 : 6),
    );
    this.shiftTime -= dt;
    if (auto) {
      if (brake && speed < 0.7) this.reverse += dt;
      else this.reverse = 0;
      if (this.reverse > 0.4) this.gear = -1;
      if (gas && this.gear < 1) this.gear = 1;
      if (this.gear < 0) [gas, brake] = [brake, gas];
      if (this.gear > 0 && this.rpm > 7110 && this.gear < 6) this.shift(1);
      else if (this.gear > 1 && this.rpm < 3500) this.shift(-1);
    }
    this.braking = !!brake || hand;
    const { kg, hp, spring } = this.spec,
      drive = this.ai ? this.spec.drive : s.drive[this.car];
    const ratio = [-11, 0, 12, 8.3, 6.2, 4.9, 3.95, 3.15][this.gear + 1];
    this.rpm = mix(
      this.rpm,
      clamp(Math.abs(u * ratio) * 28 + gas * (ratio ? 450 : 6900), 900, 7800),
      0.13,
    );
    const torque =
      gas *
      (this.shiftTime > 0 || this.rpm > 7650
        ? 0
        : hp * 1.08 * ratio * (0.72 + 0.28 * Math.sin(this.rpm / 2800)));
    const grade =
      (this.t.p(this.i + 1).y - this.t.p(this.i - 1).y) / (2 * this.t.step);
    let fx = 0,
      fz =
        -u * (0.43 * speed + 6) -
        kg * 9.81 * grade * (c * this.t.r(this.i).x - b * this.t.r(this.i).z),
      moment = 0;
    for (let j = 0; j < 4; j++) {
      const w = this.wheels[j],
        rear = j >= 2,
        x = j % 2 ? 0.81 : -0.81,
        z = rear ? -1.34 : 1.27,
        ang = rear ? 0 : this.steer,
        cs = Math.cos(ang),
        sn = Math.sin(ang);
      const vx = l - yaw * z,
        vz = u + yaw * x,
        side = vx * cs - vz * sn,
        roll = vz * cs + vx * sn;
      const load =
        kg *
          (9.81 / 4 +
            (rear ? 1 : -1) * this.az * 0.09 +
            Math.sign(x) * this.ax * 0.135) +
        0.17 * u * u;
      w.v +=
        (dt *
          (load -
            kg * 2.45 -
            spring * w.spring -
            w.v * (w.v > 0 ? 3100 : 4100))) /
        (kg / 4);
      w.spring = clamp(w.spring + dt * w.v, -0.115, 0.115);
      const limit =
        Math.max(350, kg * 2.45 + spring * w.spring + w.v * 1800) *
        grip *
        (rear && hand ? 0.31 : 1);
      const driven = drive === "AWD" || drive === (rear ? "RWD" : "FWD");
      let power = driven ? torque / (drive === "AWD" ? 4 : 2) / 0.34 : 0;
      if (s.tc || this.ai) power = clamp(power, -limit * 0.91, limit * 0.91);
      let stop = brake * kg * this.spec.brake * (rear ? 0.202 : 0.298);
      if (s.abs || this.ai) stop = Math.min(stop, limit * 0.94);
      const wanted =
        power - Math.tanh(roll * 2) * (rear && hand ? limit : stop + 35);
      const lateral = -limit * Math.tanh((side * 10) / (Math.abs(roll) + 3));
      const scale = Math.min(1, limit / (Math.hypot(wanted, lateral) || 1));
      const X = (lateral * cs + wanted * sn) * scale,
        Z = (wanted * cs - lateral * sn) * scale;
      fx += X;
      fz += Z;
      moment += x * Z - z * X;
      w.omega = mix(
        w.omega,
        rear && hand
          ? 0
          : roll / 0.34 + clamp((wanted - wanted * scale) * 0.009, -24, 24),
        0.25,
      );
      w.spin += w.omega * dt;
    }
    if ((s.esc || this.ai) && !hand)
      moment -= kg * (yaw + (this.steer * u) / 2.65) * 2.2;
    moment -= yaw * kg * 0.44;
    this.ax = mix(this.ax, fx / kg, 0.1);
    this.az = mix(this.az, fz / kg, 0.1);
    this.body.applyImpulse(
      { x: (fx * c - fz * b + wind) * dt, y: 0, z: (-fx * b - fz * c) * dt },
      true,
    );
    this.body.applyTorqueImpulse({ x: 0, y: moment * dt, z: 0 }, true);
  }
}
export function worldFor(t: Track) {
  const w = new R.World({ x: 0, y: 0, z: 0 });
  w.timestep = dt;
  for (let i = 0; i < t.n; i++)
    for (const side of [-1, 1]) {
      const a = t.at(i, side * (t.width[i] + 0.17)),
        b = t.at(i + 1, side * (t.width[t.idx(i + 1)] + 0.17)),
        angle = Math.atan2(b.x - a.x, b.z - a.z) / 2;
      w.createCollider(
        R.ColliderDesc.cuboid(0.17, 120, a.subtract(b).length() / 2 + 0.035)
          .setTranslation((a.x + b.x) / 2, 0, (a.z + b.z) / 2)
          .setRotation({ x: 0, y: Math.sin(angle), z: 0, w: Math.cos(angle) })
          .setFriction(0.08),
      );
    }
  return w;
}
