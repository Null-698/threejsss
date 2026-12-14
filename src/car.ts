import * as T from "three";
import { s, cars } from "./data";
export const box = new T.BoxGeometry();
export function part(
  parent: T.Object3D,
  geometry: T.BufferGeometry,
  mat: T.Material,
  x = 0,
  y = 0,
  z = 0,
  w = 1,
  h = 1,
  d = 1,
) {
  const mesh = new T.Mesh(geometry, mat);
  mesh.position.set(x, y, z);
  mesh.scale.set(w, h, d);
  parent.add(mesh);
  return mesh;
}
export const metal = (color: string | number, m = 0.35, r = 0.36) =>
  new T.MeshStandardMaterial({ color, roughness: r, metalness: m });
export const lit = (color: string | number) =>
  new T.MeshBasicMaterial({ color });
export function surface(rows: number[][][], material: T.Material) {
  const g = new T.BufferGeometry(),
    index: number[] = [],
    n = rows[0].length;
  rows.forEach((row, i) =>
    row.forEach((_, j) => {
      let k = i * n + j;
      if (i && j) index.push(k - n - 1, k - n, k, k, k - 1, k - n - 1);
    }),
  );
  g.setAttribute("position", new T.Float32BufferAttribute(rows.flat(2), 3));
  g.setIndex(index);
  g.computeVertexNormals();
  material.side = T.DoubleSide;
  return new T.Mesh(g, material);
}
export function car(id: number, detail = true) {
  const group = new T.Group(),
    shell = new T.Group();
  group.add(shell);
  const paint = metal(s.colors[id], 0.62, 0.22),
    black = metal(0x101216, 0.22, 0.56),
    trim = metal(0x22252b, 0.65, 0.28),
    silver = metal(0xb9bec0, 0.83, 0.24),
    glass = metal(0x172936, 0.45, 0.12);
  glass.transparent = true;
  glass.opacity = 0.81;
  const red = lit(0xff1529),
    white = lit(0xe6f6ff),
    reverse = lit(0x393943),
    rubber = metal(0x111114, 0.05, 0.83);
  const ell = new T.SphereGeometry(1, 20, 12);
  const block = (
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) => part(shell, box, m, x, y, z, w, h, d);
  const wing = id !== 0;
  const segments = detail ? 88 : 36,
    roof = [1.29, 1.19, 1.43][id];
  const rows = [],
    canopy = [],
    top = [];
  for (let j = 0; j <= segments; j++) {
    const z = -2.21 + (j / segments) * 4.42,
      f = Math.exp(-(((Math.abs(z) - 1.31) / 0.54) ** 2)),
      end = Math.pow(Math.abs(z) / 2.21, 7);
    const w = 0.917 + f * 0.086 - end * 0.117,
      h = 0.787 + 0.043 * z - 0.116 * end + (id === 2 ? 0.065 : 0),
      shoulder = h + 0.106 * f,
      arch = Math.sqrt(Math.max(0, 0.414 ** 2 - (Math.abs(z) - 1.31) ** 2));
    const edge = 0.19 + (arch ? arch + 0.15 : 0);
    const half = [
      [0, h, z],
      [w * 0.48, h + 0.016, z],
      [w * 0.76, shoulder + 0.042, z],
      [w * 0.94, shoulder, z],
      [w, shoulder - 0.088, z],
      [w * 0.992, Math.max(edge, 0.48), z],
      [w * 0.96, edge, z],
      [w * 0.84, edge - 0.015, z],
    ];
    rows.push([
      ...half
        .slice(1)
        .reverse()
        .map(([x, y, z]) => [-x, y, z]),
      ...half,
    ]);
    const u = j / segments,
      z2 = -1.12 + u * (id === 2 ? 2.94 : 2.76),
      height = Math.min(1, Math.sin(Math.PI * u) ** 0.84 * 1.12),
      a = 0.815 - height * 0.15,
      b = 0.77 + height * (roof - 0.77);
    const side = [
      [0, b, z2],
      [0.63 * a, b - 0.013, z2],
      [0.91 * a, b - 0.055, z2],
      [a, b - 0.12, z2],
      [0.847, 0.777, z2],
    ];
    const row = [
      ...side
        .slice(1)
        .reverse()
        .map(([x, y, z]) => [-x, y, z]),
      ...side,
    ];
    canopy.push(row);
    if (u > 0.345 && u < (id === 2 ? 0.76 : 0.665))
      top.push(row.slice(1, -1).map(([x, y, z]) => [x, y + 0.009, z]));
  }
  const body = surface(rows, paint);
  shell.add(body, surface(canopy, glass), surface(top, paint));
  for (const row of [rows[0], rows.at(-1)!]) {
    shell.add(
      surface(
        [row.slice(3, -3), row.slice(3, -3).map(([x, y, z]) => [x, 0.42, z])],
        paint,
      ),
    );
  }
  block(black, 0, 0.305, 0, 1.61, 0.24, 4.24);
  block(paint, 0, 0.442, 2.14, 1.654, 0.46, 0.15);
  block(black, 0, 0.585, 2.226, 1.65, 0.174, 0.035);
  block(black, 0, 0.352, -2.139, 1.63, 0.35, 0.16);
  block(paint, 0, 0.537, -2.13, 1.63, 0.12, 0.164);
  block(trim, 0, 0.17, -2.135, 1.83, 0.055, 0.255);
  block(trim, 0, 0.22, 2.137, 1.78, 0.144, 0.19);
  block(red, 0, 0.644, 2.247, 1.65, 0.021, 0.015);
  block(black, 0, 0.702, -0.69, 1.63, 0.24, 0.59);
  block(trim, 0, 0.805, -0.546, 1.52, 0.032, 0.31);
  block(black, -0.37, 0.795, -0.56, 0.54, 0.16, 0.129);
  block(trim, 0, 0.388, 2.206, 0.433, 0.122, 0.05);
  block(black, 0, 0.389, 2.237, 0.373, 0.093, 0.019);
  for (let i = -2; i <= 2; i++)
    block(silver, i * 0.028, 0.39, 2.249, 0.014, 0.032, 0.006).rotation.z =
      -0.36;
  block(trim, 0, 0.517, 2.248, 1.63, 0.021, 0.025);
  block(black, 0, 0.38, -2.221, 0.985, 0.223, 0.033);
  for (let i = -4; i <= 4; i++)
    block(
      trim,
      0,
      0.37 + i * 0.022,
      -2.242,
      1.08 - Math.abs(i) * 0.035,
      0.009,
      0.028,
    );
  for (let x of [-1, 1]) {
    block(paint, x * 0.495, 0.372, -2.262, 0.064, 0.278, 0.063).rotation.z =
      -x * 0.34;
    block(paint, x * 0.763, 0.276, -2.231, 0.103, 0.17, 0.053);
    block(trim, x * 0.643, 0.601, -2.219, 0.336, 0.084, 0.033);
    block(white, x * 0.652, 0.612, -2.241, 0.291, 0.019, 0.019);
  }

  block(black, 0, 0.51, 0, 0.28, 0.23, 1.4);
  const steering = part(
    shell,
    new T.TorusGeometry(0.18, 0.021, 8, 32),
    black,
    -0.37,
    0.766,
    -0.408,
  );
  steering.rotation.x = -0.28;
  part(steering, box, trim, 0, 0, 0, 0.315, 0.048, 0.042);
  part(steering, ell, black, 0, 0, 0, 0.079, 0.076, 0.052);
  if (wing) {
    block(trim, 0, 1.045, 1.959, 1.99, 0.043, 0.28).rotation.x = -0.13;
  }
  const wheels: T.Group[] = [];
  for (const sign of [-1, 1]) {
    block(red, sign * 0.61, 0.584, 2.25, 0.406, 0.04, 0.027);
    block(reverse, sign * 0.654, 0.403, 2.22, 0.2, 0.034, 0.022);
    block(white, sign * 0.606, 0.562, -2.225, 0.376, 0.035, 0.012);
    block(black, sign * 0.864, 0.213, 0, 0.152, 0.099, 1.88);
    block(paint, sign * 0.73, 0.36, -2.217, 0.073, 0.29, 0.035).rotation.z =
      sign * -0.3;
    part(
      shell,
      ell,
      black,
      sign * 0.38,
      0.764,
      0.44,
      0.274,
      0.391,
      0.141,
    ).rotation.x = 0.18;
    part(shell, ell, black, sign * 0.38, 1.04, 0.483, 0.154, 0.16, 0.104);
    block(black, sign * 0.875, 0.89, -0.54, 0.25, 0.046, 0.065);
    part(shell, ell, paint, sign * 1.02, 0.936, -0.55, 0.141, 0.069, 0.1);
    if (wing) {
      block(black, sign * 0.56, 0.96, 1.93, 0.036, 0.19, 0.15);
      block(trim, sign * 0.99, 1.05, 1.96, 0.026, 0.125, 0.32);
    }
    if (detail) {
      const rail = canopy
        .slice(3, -4)
        .map((row) => new T.Vector3(...row[sign < 0 ? 1 : 7]));
      part(
        shell,
        new T.TubeGeometry(new T.CatmullRomCurve3(rail), 40, 0.024, 7, false),
        paint,
      );
      block(trim, sign * 0.923, 0.74, 0.419, 0.02, 0.033, 0.153);
      for (let k = 0; k < 3; k++)
        block(
          black,
          sign * (0.35 + k * 0.115),
          0.23,
          2.22,
          0.026,
          0.155,
          0.225,
        );
      part(
        shell,
        new T.TorusGeometry(0.079, 0.012, 8, 24),
        silver,
        sign * 0.685,
        0.277,
        2.232,
      );
      block(trim, sign * 0.736, 0.997, 0.51, 0.046, 0.442, 0.07).rotation.z =
        0.43 * sign;
    }
    for (const z of [-1.31, 1.31]) {
      const pivot = new T.Group(),
        wheel = new T.Group();
      pivot.position.set(sign * 0.845, 0.353, z);
      group.add(pivot);
      pivot.add(wheel);
      wheels.push(wheel);
      const cyl = (radius: number, depth: number, x: number, m: T.Material) =>
        (part(
          wheel,
          new T.CylinderGeometry(radius, radius, depth, detail ? 40 : 18),
          m,
          x,
        ).rotation.z = Math.PI / 2);
      cyl(0.353, 0.26, 0, rubber);
      cyl(0.273, 0.02, 0.135 * sign, trim);
      if (detail) {
        cyl(0.214, 0.018, 0.147 * sign, silver);
        cyl(0.083, 0.038, 0.155 * sign, black);
        part(
          wheel,
          new T.TorusGeometry(0.269, 0.011, 7, 36),
          silver,
          0.153 * sign,
        ).rotation.y = 1.571;
        part(
          pivot,
          box,
          metal(0xe64a14),
          0.159 * sign,
          0,
          0.158,
          0.025,
          0.188,
          0.064,
        );
        const count = [10, 5, 16][s.wheels[id]];
        for (let j = 0; j < count; j++) {
          const a = (j * 6.283) / count;
          part(
            wheel,
            box,
            count === 16 ? silver : trim,
            0.175 * sign,
            0.16 * Math.cos(a),
            0.16 * Math.sin(a),
            0.023,
            0.222,
            count === 5 ? 0.067 : 0.025,
          ).rotation.x = a + 0.15;
        }
      }
    }
  }
  shell.traverse((o) => {
    if (o instanceof T.Mesh) o.castShadow = detail;
  });
  const shadow = lit(0x040507);
  shadow.transparent = true;
  shadow.opacity = 0.52;
  part(group, ell, shadow, 0, 0.024, 0, 1.09, 0.017, 2.4);
  return { body, group, shell, wheels, steering, red, white, reverse, glass };
}
