import { Vector3 } from "@babylonjs/core/Maths/math.vector";
// Centripetal Catmull-Rom with an arc-length table keeps the original route distances and checkpoint indices.
function route(nodes: Vector3[]) {
  const n = nodes.length,
    table: Vector3[] = [],
    dist = [0];
  for (let j = 0; j <= 3000; j++) {
    const u = (j / 3000) * n,
      i = Math.floor(u),
      alpha = u - i;
    const [a, b, c, d] = [-1, 0, 1, 2].map((k) => nodes[(n + i + k) % n]);
    const t0 = -Math.sqrt(Vector3.Distance(a, b)),
      t2 = Math.sqrt(Vector3.Distance(b, c)),
      t3 = t2 + Math.sqrt(Vector3.Distance(c, d)),
      t = alpha * t2;
    const lerp = (v: Vector3, w: Vector3, start: number, end: number) =>
      Vector3.Lerp(v, w, (t - start) / (end - start));
    const e = lerp(a, b, t0, 0),
      f = lerp(b, c, 0, t2),
      g = lerp(c, d, t2, t3);
    table.push(lerp(lerp(e, f, t0, t2), lerp(f, g, 0, t3), 0, t2));
    if (j) dist.push(dist[j - 1] + Vector3.Distance(table[j], table[j - 1]));
  }
  const length = dist[3000],
    count = Math.ceil(length / 3);
  let j = 1;
  const points = Array.from({ length: count }, (_, i) => {
    const at = (length * i) / count;
    while (dist[j] < at) j++;
    return Vector3.Lerp(
      table[j - 1],
      table[j],
      (at - dist[j - 1]) / (dist[j] - dist[j - 1]),
    );
  });
  return { length, points };
}
export class Track {
  points: Vector3[];
  n: number;
  step: number;
  width: number[];
  right: Vector3[];
  constructor(public city: boolean) {
    const nodes = city
      ? [
          [0, 0],
          [0, -480],
          [60, -550],
          [360, -550],
          [420, -480],
          [420, -310],
          [350, -250],
          [190, -250],
          [140, -190],
          [200, -120],
          [540, -120],
          [620, -50],
          [620, 470],
          [550, 550],
          [260, 550],
          [200, 490],
          [200, 270],
          [130, 210],
          [0, 160],
        ]
      : [
          [0, 0],
          [0, -210],
          [65, -360],
          [230, -470],
          [380, -465],
          [407, -405],
          [260, -330],
          [175, -230],
          [240, -165],
          [475, -235],
          [590, -200],
          [630, -40],
          [530, 110],
          [565, 300],
          [440, 495],
          [310, 535],
          [175, 460],
          [105, 330],
          [0, 240],
        ];
    const curve = route(
      nodes.map(
        ([x, z], i) =>
          new Vector3(
            x,
            city
              ? 9 * Math.sin(i * 1.05)
              : 46 * Math.sin(i * 0.36) + 13 * Math.sin(i * 1.02),
            z,
          ),
      ),
    );

    this.n = Math.ceil(curve.length / 3);
    this.step = curve.length / this.n;
    this.points = curve.points;
    this.right = this.points.map((_, i) => {
      const d = this.p(i + 1)
        .clone()
        .subtract(this.p(i - 1));
      return new Vector3(-d.z, 0, d.x).normalize();
    });
    this.width = this.points.map((_, i) =>
      city ? 8 + 2 * Math.cos((6 * Math.PI * i) / this.n) : 6.8,
    );
  }
  idx(i: number) {
    return ((Math.round(i) % this.n) + this.n) % this.n;
  }
  p(i: number) {
    return this.points[this.idx(i)];
  }
  r(i: number) {
    return this.right[this.idx(i)];
  }
  at(i: number, x = 0, y = 0) {
    const p = this.p(i).add(this.r(i).scale(x));
    p.y += y;
    return p;
  }
  tunnel(i: number) {
    let t = this.idx(i) / this.n;
    return (t > 0.32 && t < 0.4) || (this.city && t > 0.73 && t < 0.81);
  }
  nearest(i: number, x: number, z: number) {
    let best = Infinity,
      k = i;
    for (let j = i - 6; j <= i + 6; j++) {
      const p = this.p(j),
        d = (p.x - x) ** 2 + (p.z - z) ** 2;
      if (d < best) {
        k = j;
        best = d;
      }
    }
    return k;
  }
}
