import { CatmullRomCurve3, Vector3 } from "three";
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
    const curve = new CatmullRomCurve3(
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
      true,
    );
    curve.arcLengthDivisions = 3000;
    this.n = Math.ceil(curve.getLength() / 3);
    this.step = curve.getLength() / this.n;
    this.points = curve.getSpacedPoints(this.n).slice(0, -1);
    this.right = this.points.map((_, i) => {
      const d = this.p(i + 1)
        .clone()
        .sub(this.p(i - 1));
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
    const p = this.p(i).clone().addScaledVector(this.r(i), x);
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
