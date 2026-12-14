import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
export { V };
export const pi = Math.PI,
  sin = Math.sin,
  cos = Math.cos;
export const point = (x: number, y: number, z: number) => new V(x, y, z);
export type Paint = number | [number, number];
export class Batch {
  positions: number[] = [];
  uv: number[] = [];
  indices: number[] = [];
  colors: number[] = [];
  grid(
    nx: number,
    ny: number,
    fn: (u: number, v: number) => V,
    color: Paint = 0xffffff,
    repeat = 1,
    rows = 1,
    off = 0,
  ) {
    const base = this.positions.length / 3;
    const [hex, key] = typeof color === "number" ? [color, 0] : color;
    for (let y = 0; y <= ny; y++)
      for (let x = 0; x <= nx; x++) {
        const p = fn(x / nx, y / ny),
          i = base + x + y * (nx + 1);
        this.positions.push(p.x, p.y, p.z);
        this.uv.push((x / nx) * repeat, (y / ny) * rows + off);
        this.colors.push(
          ((hex >> 16) & 255) / 255,
          ((hex >> 8) & 255) / 255,
          (hex & 255) / 255,
          key,
        );
        if (x && y)
          this.indices.push(i - nx - 2, i - nx - 1, i, i, i - 1, i - nx - 2);
      }
    return this;
  }
  quad(a: V, b: V, c: V, d: V, color: Paint = 0xffffff, u = 1, v = 1) {
    return this.grid(
      1,
      1,
      (x, y) => (y ? (x ? c : d) : x ? b : a),
      color,
      u,
      v,
    );
  }
  box(center: V, w: number, h: number, d: number, c: Paint, a = 0) {
    const corners = Array.from({ length: 8 }, (_, i) => {
      const x = (i & 1 ? 0.5 : -0.5) * w,
        z = (i & 4 ? 0.5 : -0.5) * d;
      return center.add(
        point(
          cos(a) * x + sin(a) * z,
          (i & 2 ? 0.5 : -0.5) * h,
          cos(a) * z - sin(a) * x,
        ),
      );
    });
    for (let [i, j, k, l] of [
      [0, 1, 3, 2],
      [5, 4, 6, 7],
      [4, 0, 2, 6],
      [1, 5, 7, 3],
      [2, 3, 7, 6],
      [4, 5, 1, 0],
    ])
      this.quad(corners[i], corners[j], corners[k], corners[l], c);
    return this;
  }
  oval(center: V, x: number, y: number, z: number, c: Paint, n = 18) {
    return this.grid(
      n,
      Math.ceil(n / 2),
      (u, v) => {
        const a = u * pi * 2,
          b = v * pi;
        return center.add(
          point(x * sin(b) * cos(a), y * cos(b), z * sin(b) * sin(a)),
        );
      },
      c,
    );
  }
  tube(path: V[], radius: number, color: Paint, res = 6) {
    const tangents = path.map((p, i) =>
      (path[i + 1] || p).subtract(path[i - 1] || p).normalize(),
    );
    const ref = Math.abs(tangents[0].y) > 0.9 ? V.Right() : V.Up();
    let ax = ref;
    const bases = tangents.map((z) => {
      const bx = V.Cross(z, ax).normalize();
      ax = V.Cross(bx, z).normalize();
      return [ax, bx];
    });
    return this.grid(
      res,
      path.length - 1,
      (u, v) => {
        const i = Math.round(v * (path.length - 1)),
          [a, b] = bases[i];
        return path[i]
          .add(a.scale(radius * cos(u * pi * 2)))
          .add(b.scale(radius * sin(u * pi * 2)));
      },
      color,
    );
  }
  build(mat: ShaderMaterial, parent?: TransformNode) {
    const m = new Mesh(mat.name, mat.getScene()),
      data = new VertexData(),
      normals: number[] = [];
    VertexData.ComputeNormals(this.positions, this.indices, normals, {
      useRightHandedSystem: true,
    });
    data.positions = this.positions;
    data.indices = this.indices;
    data.uvs = this.uv;
    data.normals = normals;
    data.colors = this.colors;
    data.applyToMesh(m);
    m.material = mat;
    m.hasVertexAlpha = false;
    if (parent) m.parent = parent;
    return m;
  }
}
