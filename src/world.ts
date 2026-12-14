import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { Studio } from "./assets";
import { Batch, point as p, V, sin, cos, pi, type Paint } from "./mesh";
import { Track } from "./track";
export function label(studio: Studio, text: string, accent: string) {
  const tex = new DynamicTexture(
      text,
      { width: 1024, height: 128 },
      studio.scene,
      true,
    ),
    ctx = tex.getContext();
  ctx.fillStyle = "#10151a";
  ctx.fillRect(0, 0, 1024, 128);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 115, 1024, 13);
  ctx.fillRect(0, 0, 32, 128);
  ctx.fillRect(992, 0, 32, 128);
  (ctx as CanvasRenderingContext2D).textAlign = "center";
  ctx.fillStyle = "#fafbfc";
  ctx.font = "italic bold 68px sans-serif";
  ctx.fillText(text, 512, 87);
  tex.update();
  return studio.mat("DECAL").setTexture("base", tex);
}
export function scenery(studio: Studio, t: Track) {
  let seed = 31;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const sky = new Batch()
    .box(V.Zero(), 3200, 3200, 3200, 0xffffff)
    .build(studio.mat("SKY"));
  sky.alwaysSelectAsActiveMesh = true;
  const flat = studio.mat("FLAT"),
    rock = studio.mat("ROCK", "cliff"),
    grass = studio.mat("GRASS", "grass"),
    pine = studio.mat("PINE", "pine"),
    tower = studio.mat("TOWER", "tower"),
    road = studio.mat("ROAD", "road");
  const chunks: TransformNode[] = [];
  const sign = label(studio, "APEX    /    CHECKPOINT", "#f35c17"),
    finish = label(studio, "APEX     /     FINISH", "#f35c17");
  const steel = 0x969ea5,
    iron = 0x363b41,
    light: Paint = [0xffe4b0, 1];
  const step = 48;
  for (let start = 0; start < t.n; start += step) {
    const group = new TransformNode("sector", studio.scene);
    chunks.push(group);
    const ground = new Batch(),
      features = new Batch(),
      trees = new Batch(),
      cliffs = new Batch(),
      buildings = new Batch();
    const count = Math.min(step, t.n - start);
    const section = new Batch();
    section.grid(
      2,
      count,
      (u, v) => {
        const i = start + Math.round(v * count);
        return t.at(i, (2 * u - 1) * t.width[t.idx(i)]);
      },
      0xffffff,
      1,
      count * 0.25,
      start * 0.25,
    );
    section.build(road, group);
    for (const k of [-1, 1]) {
      const bank = (i: number, x: number, y: number) =>
        t.at(i, k * (t.width[t.idx(i)] + x), y);
      ground.grid(
        3,
        count,
        (u, v) => {
          const i = start + Math.round(v * count),
            span = i / t.n > 0.6 && i / t.n < 0.72 && !t.city;
          return bank(
            i,
            [0, 2.5, 12, 37][Math.round(u * 3)],
            -0.026 -
              (span
                ? u * 8
                : t.city
                  ? u * 0.8
                  : k === 1
                    ? -u * u * 11
                    : u * u * 22),
          );
        },
        t.city ? 0x383639 : 0xeeeae4,
        3,
        count * 0.39,
      );
      if (!t.city && k === 1) {
        cliffs.grid(
          14,
          count * 2,
          (u, v) => {
            const i = start + v * count,
              j = Math.floor(i);
            const a =
              2.5 +
              1.7 * sin(i * 0.18) +
              1.5 * cos(i * 0.42 + u * 4.5) +
              rand() * 0.85 +
              sin(u * 12 + i * 0.79);
            const h =
              i / t.n > 0.6 && i / t.n < 0.72
                ? -14
                : 13 + 5 * sin(i * 0.091) + 2 * cos(i * 0.47);
            const x = 3.4 + u * 8 + a * 0.7;
            return V.Lerp(
              bank(j, x, u * h - 1),
              bank(j + 1, x, u * h - 1),
              i - j,
            );
          },
          0xdedfe3,
          1.54,
          count * 0.193,
        );
      }
      for (let i = start; i < start + count; i++) {
        const r = t.r(i),
          a = Math.atan2(-r.z, r.x);
        const at = (x: number, y: number) => bank(i, x, y);
        const wall = (x: number, lo: number, hi: number, c: Paint) =>
          features.quad(
            at(x, lo),
            bank(i + 1, x, lo),
            bank(i + 1, x, hi),
            at(x, hi),
            c,
          );
        wall(0, -0.06, 0.135, 0x7a7b78);
        if (t.city) {
          wall(0.024, 0.12, 1.08, 0x555963);
          wall(0.021, 0.79, 0.89, 0xcccac4);
          wall(0.018, 1.06, 1.12, steel);
        } else {
          for (const y of [0.38, 0.52]) {
            wall(0.04, y, y + 0.064, 0x5a5f64);
            wall(0.034, y + 0.064, y + 0.119, steel);
            wall(0.032, y + 0.119, y + 0.14, 0xc3c3be);
          }
          features.box(at(0.133, 0.412), 0.118, 0.824, 0.135, iron, a);
          if (i % 4 === 0) {
            features.box(at(0.12, 0.77), 0.135, 0.26, 0.09, 0xe9e4da, a);
            features.box(at(0.12, 0.791), 0.135, 0.11, 0.112, [0xfe4c19, 1], a);
          }
        }
        if (t.tunnel(i)) {
          wall(0.27, 0.13, 6.6, 0x464952);
          wall(0.26, 1.41, 1.51, 0xf1b647);
          if (k === 1) features.box(t.at(i, 0, 6.58), 23, 0.92, 3.68, iron, a);
          if (i % 2 === 0)
            features.box(at(-1.42, 6.008), 0.29, 0.12, 2.8, light, a);
        } else if (t.city) {
          if (i % 9 === 0) {
            features.tube(
              [at(0.54, 0.1), at(0.54, 7.6), at(-0.27, 8.2), at(-2.7, 8.2)],
              0.081,
              iron,
            );
            features.box(at(-2.61, 8.09), 1.36, 0.14, 0.5, light, a);
            if (i % 27 === 0) {
              features.box(at(-2.63, 7.21), 0.51, 1.36, 0.367, 0x171b1e, a);
              for (let j = 0; j < 3; j++)
                features.oval(
                  at(-2.63, 6.8 + j * 0.39),
                  0.136,
                  0.136,
                  0.225,
                  j ? 0x272526 : [0x21ffaf, 1],
                  8,
                );
            }
          }
          if (i % 7 === 0) {
            const h = 18 + rand() ** 1.7 * 124;
            if (i / t.n > 0.48 && i / t.n < 0.64) {
              features.box(at(14, 3), 18, 8, 20, iron, a);
              features.tube([at(12, 0), at(12, 28)], 1.66, steel, 16);
              for (let j = 0; j < 3; j++)
                features.box(
                  at(3.3, j * 2.31 + 1),
                  3,
                  2.26,
                  16,
                  j === 1 ? 0x19557a : 0x9f381d,
                  a,
                );
            } else {
              const hue = rand() > 0.48 ? 0xc8e6ff : 0xffdcc4;
              for (const [x, y, w] of [
                [14 + rand() * 7, h, 14 + rand() * 4],
                [41, h * 1.34 + 30, 27],
              ]) {
                const base = at(x, -6),
                  right = r.scale(w * 0.5),
                  along = p(r.z, 0, -r.x).scale(9.64);
                const pts = [
                  base.add(right).add(along),
                  base.subtract(right).add(along),
                  base.subtract(right).subtract(along),
                  base.add(right).subtract(along),
                ];
                for (let j = 0; j < 4; j++) {
                  const b = pts[j],
                    c = pts[(j + 1) % 4];
                  buildings.quad(
                    b,
                    c,
                    c.add(p(0, y, 0)),
                    b.add(p(0, y, 0)),
                    hue,
                    1,
                    y / 25,
                  );
                  features.box(b.add(p(0, y * 0.5, 0)), 0.33, y, 0.33, iron, a);
                }
                features.box(at(x, y - 6), w + 0.17, 0.58, 19.4, iron, a);
              }
              const neon: Paint = rand() > 0.5 ? [0xff346f, 1] : [0x39d5ff, 1];
              features.box(at(5.29, 7), 0.13, 0.22, 18, neon, a);
              features.box(at(5.29, 7.63), 0.13, 0.064, 18, neon, a);
              features.box(at(5.35, 7.31), 0.11, 0.65, 18, iron, a);
            }
          }
        } else if (i / t.n > 0.6 && i / t.n < 0.72) {
          if (i % 12 === 0) features.box(at(0, -44), 1.64, 87, 2.27, iron, a);
        } else {
          for (let j = 0; j < 4; j++) {
            const x = 2.1 + rand() * 28;
            if (k < 0 && sin(i * 0.036 + 0.44) > 0.14 && x < 24) continue;
            if (k > 0 && sin(i * 0.057) > 0.56 && x < 12) continue;
            const base = at(x, k > 0 ? x * 0.31 - 1.8 : -x * 0.72 - 1.7);
            const h = (5 + rand() * 13) * (k < 0 && x > 23 ? 0.69 : 1.23);
            for (const angle of [a + 0.36, a + 1.79]) {
              const lateral = p(
                cos(angle) * h * 0.265,
                0,
                -sin(angle) * h * 0.265,
              );
              const l = base.add(lateral),
                b = base.subtract(lateral);
              trees.quad(
                b,
                l,
                l.add(p(0, h, 0)),
                b.add(p(0, h, 0)),
                j % 2 ? 0xa2aea9 : 0xe3e0d5,
              );
            }
          }
        }
      }
    }
    for (const [batch, mat] of [
      [features, flat],
      [ground, grass],
      [trees, pine],
      [cliffs, rock],
      [buildings, tower],
    ] as const)
      if (batch.indices.length) batch.build(mat, group);
  }
  if (!t.city) {
    // Nested, irregular foothills give the lake a physical shoreline and parallax.
    const ridge = new Batch();
    for (let j = 0; j < 3; j++) {
      ridge.grid(
        420,
        10,
        (u, v) => {
          const a = u * 2 * pi,
            r = 810 + j * 152 + sin(a * 9) * 36 + sin(a * 23) * 14 + v * 92;
          const h =
            91 +
            34 * j +
            sin(5 * a + 2 * j) * 49 +
            sin(13 * a + j) * 24 +
            sin(a * 35) * 5;
          return p(310 + r * sin(a), -82 + v * h + rand() * 6, r * cos(a));
        },
        j === 0 ? 0x405657 : 0x617882,
        74,
        4,
      );
    }
    ridge.build(studio.mat("RIDGE", "grass"));
    new Batch()
      .box(p(0, -71, 0), 2300, 1, 2300, 0xffffff)
      .build(studio.mat("LAKE"));
    const falls = new Batch();
    for (const i of [148, 705]) {
      const base = t.at(i, -76, -t.p(i).y - 71);
      for (let j = 0; j < 7; j++)
        falls.tube(
          [base.add(p(j, 0, 0)), base.add(p(j + 1, 77 + rand() * 4, 3))],
          0.9,
          0xa5cad9,
        );
    }
    falls.build(flat);
  } else {
    const loop = new Batch();
    for (let j = 0; j < 3; j++)
      loop.box(p(310, 22 + j * 4, 85 + j * 12), 1480, 1.41, 11, iron, 0.35);
    loop.build(flat);
  }
  const gates = new Batch();
  for (let j = 1; j <= 8; j++) {
    const i = t.idx((t.n * j) / 8),
      w = t.width[i],
      z = 5.2;
    for (let k of [-1, 1])
      gates.box(t.at(i, w * k, z / 2), 0.18, z, 0.18, iron);
    new Batch()
      .quad(
        t.at(i, -w, z - 0.57),
        t.at(i, w, z - 0.57),
        t.at(i, w, z + 0.57),
        t.at(i, -w, z + 0.57),
      )
      .build(j === 8 ? finish : sign);
  }
  for (let j = -14; j < 14; j++)
    for (let k = 0; k < 2; k++) {
      const pos = t.at(0, ((j + 0.5) * t.width[0]) / 14, 0.022);
      pos.z += k * 0.47;
      gates.box(
        pos,
        t.width[0] / 14,
        0.02,
        0.47,
        (j + k) % 2 ? 0xe3dfd6 : 0x28282b,
      );
    }
  gates.build(flat);
  const rain = new Batch();
  for (let j = 0; j < 3700; j++) {
    const origin = p(rand() * 36, rand() * 36, rand() * 36);
    rain.grid(1, 1, () => origin);
  }
  const drops = rain.build(studio.mat("RAIN", undefined, true));
  drops.alwaysSelectAsActiveMesh = true;
  return (i: number, limit: number, precipitation: boolean) => {
    drops.setEnabled(precipitation && !t.tunnel(i));
    chunks.forEach((c, j) => {
      const delta = Math.abs(t.idx(i) - j * step - step / 2);
      c.setEnabled(Math.min(delta, t.n - delta) * 3 < limit + 85);
    });
  };
}
