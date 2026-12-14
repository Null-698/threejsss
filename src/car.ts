import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { Vector4 } from "@babylonjs/core/Maths/math.vector";
import type { Studio } from "./assets";
import { Batch, pi, sin, cos, V, point as p, type Paint } from "./mesh";
import { s, clamp, mix } from "./data";
const black: Paint = 0x090b0e,
  rubber: Paint = 0x141418,
  trim: Paint = [0x393f46, 3],
  alloy: Paint = [0xe3e2df, 3],
  glass: Paint = [0x050a12, 2],
  red: Paint = [0xff1515, 4],
  led: Paint = [0xe7f6ff, 5];
const path = (n: number, fn: (t: number) => V) =>
  Array.from({ length: n + 1 }, (_, i) => fn(i / n));
const power = (x: number, n: number) => Math.sign(x) * Math.abs(x) ** n;
export function car(studio: Studio, id: number, detail = true, ghost = false) {
  const root = new TransformNode("chassis", studio.scene),
    shell = new TransformNode("suspension", studio.scene);
  shell.parent = root;
  const paint: Paint = [parseInt(s.colors[id].slice(1), 16), 1],
    mat = studio.mat(ghost ? "GHOST" : "AUTO", undefined, ghost);
  const body = new Batch(),
    glasshouse = new Batch(),
    cabin = new Batch(),
    n = detail ? 96 : 40;
  const roof = [1.31, 1.205, 1.418][id],
    length = [2.215, 2.296, 2.108][id],
    track = [0.998, 1.034, 0.961][id];
  const belt = (z: number) =>
    0.762 +
    0.051 * z +
    0.05 * Math.exp(-((z - 0.9) ** 2)) +
    (id === 2 ? 0.048 : 0);
  const arch = (z: number) => Math.exp(-(((Math.abs(z) - 1.31) / 0.58) ** 2));
  const width = (z: number) =>
    track - 0.087 + 0.088 * arch(z) - 0.134 * (z / length) ** 10;
  const shoulder = (z: number) => belt(z) + 0.105 * arch(z);
  const end = (x: number, z: number) => z - 0.188 * x * x * (z / length) ** 7;
  const deck = (z: number, x: number) =>
    belt(z) +
    0.069 * arch(z) * x ** 2 +
    0.048 * (1 - x ** 4) -
    0.058 * x ** 14 +
    0.007 * Math.exp(-(((x - 0.66) * 9) ** 2));
  // Swept hood, rear deck and flanks with elliptical wheel cutouts.
  for (const side of [-1, 1]) {
    body.grid(
      24,
      n,
      (u, v) => {
        const z = (v * 2 - 1) * length,
          w = width(z),
          x = Math.sin(u * pi * 0.5);
        const y = deck(z, x);
        return p(side * w * x, y, end(x, z));
      },
      paint,
    );
    body.grid(
      9,
      n,
      (u, v) => {
        const z = (v * 2 - 1) * length,
          w = width(z),
          cut = Math.abs(Math.abs(z) - 1.31);
        const lip =
          cut < 0.413 ? 0.34 + Math.sqrt(0.413 ** 2 - cut ** 2) : 0.154;
        return p(
          side * (w + 0.013 * sin(pi * u) - 0.021 * u ** 3),
          mix(deck(z, 1), lip, u),
          end(1, z),
        );
      },
      paint,
    );
    for (const front of [-1, 1]) {
      const z = front * 1.31;
      const curve = path(detail ? 36 : 15, (t) => {
        const a = pi * (t * 1.16 - 0.08),
          d = z + 0.41 * cos(a);
        return p(side * width(d), 0.34 + 0.41 * sin(a), end(1, d));
      });
      body.tube(curve, 0.016, id === 2 ? trim : paint);
      body.grid(
        20,
        1,
        (u, v) => {
          const a = u * pi,
            d = z + 0.41 * cos(a);
          return p(
            side * width(d) * (1 - v * 0.34),
            0.34 + 0.41 * sin(a),
            end(1, d),
          );
        },
        black,
      );
    }
    body.tube(
      [
        p(side * 0.942, 0.184, -0.938),
        p(side * 0.923, 0.15, 0.65),
        p(side * 0.949, 0.209, 0.948),
      ],
      0.044,
      trim,
    );
    if (detail) {
      const line = path(32, (t) => {
        const z = t * 3.44 - 1.68;
        return p(side * (width(z) + 0.008), shoulder(z) - 0.098, end(1, z));
      });
      body.tube(line, 0.0065, paint);
      for (const z of [-0.798, 0.72])
        body.tube(
          path(12, (t) =>
            p(
              side * (width(z) + 0.008 + 0.008 * sin(t * pi)),
              0.247 + t * (shoulder(z) - 0.32),
              z + 0.039 * sin(t * pi),
            ),
          ),
          0.0045,
          black,
        );
      body.oval(
        p(side * (width(0.52) + 0.012), 0.727, 0.52),
        0.013,
        0.017,
        0.093,
        trim,
      );
      if (id === 1)
        body.oval(p(side * 0.957, 0.581, 0.765), 0.051, 0.139, 0.205, black);
    }
    body.tube(
      [p(side * 0.8, 0.85, -0.63), p(side * 0.995, 0.941, -0.61)],
      0.026,
      trim,
    );
    body.oval(p(side * 1.062, 0.957, -0.614), 0.144, 0.065, 0.11, paint);
    body.oval(p(side * 1.066, 0.963, -0.538), 0.124, 0.048, 0.043, glass);
  }
  body.box(p(0, 0.226, 0), 1.574, 0.174, 3.95, black);
  // Rounded nose and tail, with swept fascia inserts following the bumper curvature.
  for (const sign of [-1, 1]) {
    const z = length * sign,
      w = width(z);
    const face = (x: number, y: number, offset = 0) => {
      const f = clamp((y - 0.154) / (deck(z, x) - 0.154));
      return p(
        x * (w + 0.013 * sin(pi * f) - 0.021 * (1 - f) ** 3),
        y,
        end(x, z) + sign * (offset + 0.069 * (1 - x ** 4) * sin(pi * f)),
      );
    };
    body.grid(
      38,
      12,
      (u, v) => {
        const x = u * 2 - 1;
        return face(x, mix(0.154, deck(z, x), v));
      },
      paint,
    );
    const panel = (
      center: number,
      y: number,
      a: number,
      h: number,
      c: Paint,
      offset: number,
      tilt = 0,
      curve = 0,
    ) => {
      body.grid(
        36,
        5,
        (u, v) => {
          const f = u * 2 - 1,
            x = center + f * a * (1 - tilt * (v - 0.5)),
            rise = Math.sqrt(Math.max(0, 1 - f ** 12));
          return face(x, y + h * (v - 0.5) * rise + curve * f * f, offset);
        },
        c,
      );
    };
    if (sign > 0) {
      panel(0, 0.355, 0.968, 0.328, black, 0.018, -0.12, -0.046);
      panel(0, 0.314, 0.676, 0.215, trim, 0.023, 0.12);
      panel(0, 0.337, 0.648, 0.168, black, 0.027);
      panel(0, 0.711, 0.989, 0.15, glass, 0.018, 0, -0.015);
      body.tube(
        path(40, (t) => {
          const x = t * 2 - 1;
          return face(x, deck(z, x) - 0.011, 0.005);
        }),
        0.021,
        id ? trim : paint,
      );
      panel(0, 0.819, 0.866, 0.013, black, 0.01, 0, -0.036);
      if (id !== 1) panel(0, 0.744, 0.922, 0.017, red, 0.029, 0, -0.012);
      panel(0, 0.518, 0.318, 0.147, trim, 0.026);
      panel(0, 0.523, 0.284, 0.115, black, 0.029);
      // Inset plate with four slanted badge strokes and slim bumper reflectors.
      for (let j = -2; j <= 2; j++)
        body.tube(
          [
            face(j * 0.039 - 0.014, 0.495, 0.039),
            face(j * 0.039 + 0.014, 0.551, 0.039),
          ],
          0.007,
          alloy,
        );
      for (let j = -3; j <= 3; j++)
        body.box(face(j * 0.17, 0.221, 0.041), 0.018, 0.134, 0.11, trim);
      for (const k of [-1, 1]) {
        if (id === 1) {
          for (let j of [0, 1]) {
            const center = face(k * (0.581 + 0.201 * j), 0.706, 0.074);
            body.tube(
              path(32, (t) =>
                center.add(
                  p(0.065 * cos(2 * pi * t), 0.056 * sin(2 * pi * t), 0),
                ),
              ),
              0.011,
              red,
            );
          }
        } else {
          panel(k * 0.706, 0.707, 0.241, 0.09, red, 0.036, 0, 0.014);
          panel(k * 0.707, 0.715, 0.197, 0.038, black, 0.044, 0, 0.011);
          panel(k * 0.699, 0.692, 0.195, 0.013, red, 0.05, 0, 0.015);
        }
        panel(k * 0.583, 0.641, 0.106, 0.023, [0xffffff, 6], 0.036);
        panel(k * 0.835, 0.469, 0.118, 0.023, red, 0.043);
        for (const j of id === 0 ? [0, 1] : [0]) {
          const center = face(k * (0.788 + j * 0.158), 0.301, 0.07),
            r = id === 0 ? 0.064 : 0.09;
          body.tube(
            path(24, (t) =>
              center.add(p(cos(t * pi * 2) * r, sin(t * pi * 2) * r, 0)),
            ),
            0.009,
            alloy,
          );
          body.oval(center.add(p(0, 0, -0.009)), r, r, 0.01, black);
        }
      }
      if (detail)
        for (let j = 0; j < 8; j++)
          panel(0, 0.269 + j * 0.016, 0.62, 0.004, trim, 0.034);
    } else {
      panel(0, 0.349, 0.642, 0.272, black, 0.041, 0.27);
      panel(0, 0.177, 1.04, 0.059, trim, 0.051);
      for (let j = 0; j < 9; j++)
        panel(0, 0.24 + j * 0.025, 0.533 - j * 0.009, 0.006, trim, 0.046);
      for (const k of [-1, 1]) {
        panel(k * 0.808, 0.344, 0.153, 0.24, black, 0.037, -0.18);
        panel(k * 0.693, 0.566, 0.279, 0.109, glass, 0.033, 0, 0.014);
        panel(k * 0.691, 0.582, 0.231, 0.025, led, 0.041, 0, 0.026);
        panel(k * 0.821, 0.552, 0.097, 0.017, led, 0.039);
      }
    }
  }
  // The roof and windshield share one parametric surface. Side glass is inset between pillars.
  const roofZ = (t: number) => -1.099 + t * (id === 2 ? 2.91 : 2.735);
  const top = (x: number, t: number) => {
    const z = roofZ(t),
      shape = Math.pow(Math.max(0.001, sin(t * pi)), 1.41);
    return p(
      x * (0.821 - 0.182 * shape),
      mix(belt(z) + 0.04, roof, shape) - (0.008 + 0.081 * shape) * x ** 4,
      z + 0.121 * x * x * (1 - 2 * t),
    );
  };
  glasshouse.grid(28, 38, (u, v) => top(2 * u - 1, v), glass);
  glasshouse.grid(
    24,
    15,
    (u, v) =>
      top(2 * u - 1, 0.352 + v * (id === 2 ? 0.395 : 0.273)).add(
        p(0, 0.009, 0),
      ),
    paint,
  );
  for (const side of [-1, 1]) {
    const base = (t: number) => {
      const z = roofZ(t);
      return p(
        side * (0.852 + 0.021 * sin(pi * t)),
        belt(z) + 0.011,
        top(1, t).z,
      );
    };
    glasshouse.grid(40, 7, (u, v) => V.Lerp(base(u), top(side, u), v), glass);
    glasshouse.tube(
      path(42, (t) => top(side, t)),
      0.026,
      paint,
    );
    glasshouse.tube(path(42, base), 0.012, trim);
    glasshouse.tube([base(0.634), top(side, 0.634)], 0.034, black);
    glasshouse.grid(
      18,
      5,
      (u, v) =>
        V.Lerp(top(side, 0.665 + 0.33 * u), base(0.665 + 0.33 * u), v).add(
          p(side * 0.008, 0, 0),
        ),
      paint,
    );
    if (id !== 0)
      body.tube(
        [p(0.625 * side, 0.829, 1.84), p(0.684 * side, 1.073, 1.94)],
        0.03,
        trim,
      );
  }
  if (id !== 0) {
    body.grid(
      24,
      5,
      (u, v) =>
        p(
          (u * 2 - 1) * 0.994,
          1.07 + 0.025 * (u * 2 - 1) ** 2 + 0.056 * v,
          1.842 + 0.29 * v,
        ),
      trim,
    );
    for (let side of [-1, 1])
      body.oval(p(0.997 * side, 1.1, 1.982), 0.014, 0.075, 0.18, trim);
  }
  if (id === 2) {
    for (const side of [-1, 1]) {
      body.box(p(0.698 * side, 1.23, 0.41), 0.037, 0.044, 1.12, trim);
      body.box(p(0.644 * side, 0.418, 2.107), 0.128, 0.073, 0.039, red);
    }
  }
  const outer = [body.build(mat, shell), glasshouse.build(mat, shell)];
  const wheels: TransformNode[] = [];
  const wheelRadius = 0.357;
  for (const z of [-1.31, 1.31])
    for (const side of [-1, 1]) {
      const pivot = new TransformNode("hub", studio.scene);
      pivot.parent = root;
      pivot.position.set(side * (track - 0.158), wheelRadius, z);
      const wheel = new Batch();
      const ring = (radius: number, depth: number, c: Paint, bead = 0.012) =>
        wheel.tube(
          path(detail ? 42 : 18, (t) =>
            p(depth * side, cos(t * pi * 2) * radius, sin(t * pi * 2) * radius),
          ),
          bead,
          c,
        );
      wheel.grid(
        detail ? 48 : 20,
        10,
        (u, v) => {
          const r = wheelRadius - 0.032 * (2 * v - 1) ** 6;
          return p((v - 0.5) * 0.292, cos(u * 2 * pi) * r, sin(u * 2 * pi) * r);
        },
        rubber,
      );
      wheel.grid(
        detail ? 44 : 20,
        4,
        (u, v) =>
          p(
            0.144 * side,
            cos(u * 2 * pi) * v * 0.334,
            sin(u * 2 * pi) * v * 0.334,
          ),
        black,
      );
      ring(0.274, 0.144, alloy, 0.011);
      if (detail) {
        for (let j = -2; j <= 2; j++) ring(0.355, j * 0.047, black, 0.003);
        ring(0.314, 0.147, rubber, 0.009);
        wheel.oval(p(side * 0.149, 0, 0), 0.012, 0.234, 0.234, [0x76797a, 3]);
        const caliper = new Batch().oval(
          p(side * 0.166, 0, 0.177),
          0.013,
          0.108,
          0.046,
          [0xea5a11, 7],
        );
        caliper.build(mat, pivot);
        const design = s.wheels[id],
          count = [10, 5, 16][design];
        for (let i = 0; i < count; i++) {
          const a = (2 * pi * i) / count;
          for (const delta of design === 0 ? [-0.078, 0.078] : [0]) {
            wheel.tube(
              [
                p(0.178 * side, 0, 0),
                p(0.192 * side, 0.135 * cos(a), 0.135 * sin(a)),
                p(0.17 * side, 0.269 * cos(a + delta), 0.269 * sin(a + delta)),
              ],
              design === 1 ? 0.028 : 0.011,
              design === 2 ? alloy : trim,
            );
          }
        }
        wheel.oval(p(side * 0.179, 0, 0), 0.03, 0.064, 0.064, trim);
        ring(0.039, 0.207, alloy, 0.004);
      }
      wheels.push(wheel.build(mat, pivot));
    }
  const steering = new TransformNode("steering", studio.scene);
  steering.parent = shell;
  steering.position.set(-0.369, 0.681, -0.293);
  if (detail) {
    cabin.box(p(0, 0.495, -0.72), 1.89, 0.436, 0.64, black);
    cabin.oval(p(0, 0.758, -0.722), 0.912, 0.115, 0.254, rubber);
    cabin.oval(p(-0.372, 0.805, -0.58), 0.331, 0.152, 0.167, black);
    cabin.tube(
      [
        p(-0.84, 0.776, -0.405),
        p(-0.54, 0.785, -0.394),
        p(0.11, 0.787, -0.453),
        p(0.91, 0.757, -0.443),
      ],
      0.006,
      alloy,
    );
    cabin.tube(
      [
        p(-0.85, 0.767, -0.406),
        p(-0.41, 0.773, -0.395),
        p(0.88, 0.747, -0.432),
      ],
      0.003,
      [0x229ea9, 7],
    );
    for (let x of [-0.705, 0.047, 0.267]) {
      cabin.box(p(x, 0.824, -0.486), 0.189, 0.083, 0.12, trim);
      for (let j = 0; j < 4; j++)
        cabin.box(p(x, 0.796 + j * 0.018, -0.419), 0.174, 0.011, 0.019, black);
    }
    for (let k of [-1, 1]) {
      cabin.box(p(0.892 * k, 0.503, 0), 0.155, 0.62, 1.62, rubber);
      cabin.tube(
        [p(0.816 * k, 0.751, -0.94), p(0.618 * k, 1.248, -0.064)],
        0.052,
        rubber,
      );
      cabin.tube(
        [p(0.845 * k, 0.754, -0.621), p(0.996 * k, 0.891, -0.61)],
        0.034,
        black,
      );
      cabin.oval(p(k * 1.031, 0.906, -0.61), 0.141, 0.078, 0.071, glass);
    }
    const rim = new Batch().tube(
      path(44, (t) => p(0.188 * cos(t * 2 * pi), 0.179 * sin(t * 2 * pi), 0)),
      0.022,
      black,
      10,
    );
    rim.oval(p(0, 0, 0), 0.083, 0.066, 0.037, rubber);
    for (let k of [-1, 1])
      rim.tube([p(0, 0, 0), p(0.17 * k, 0.018, 0)], 0.019, trim);
    rim.tube([p(0, 0, 0), p(0, -0.17, 0.008)], 0.02, trim);
    rim.build(mat, steering);
  }
  const inside = cabin.positions.length ? cabin.build(mat, shell) : null;
  return {
    root,
    shell,
    outer,
    inside,
    wheels,
    steering,
    lights: (a: boolean, b: boolean, c: boolean) =>
      mat.setVector4("controls", new Vector4(+a, +b, +c, 0)),
  };
}
