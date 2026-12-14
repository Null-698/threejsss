import R from "@dimforge/rapier3d-compat";
import { Track } from "./src/track";
import { worldFor, Vehicle } from "./src/physics";
import { Driver } from "./src/ai";
await R.init();
for (const mu of [1.17, 0.6])
  for (const city of [false, true]) {
    const t = new Track(city),
      w = worldFor(t),
      field = [1, 2, 3, 4].map((i) => new Vehicle(w, t, i % 3, i)),
      drivers = field.map(() => new Driver());
    for (let k = 0; k < 32000; k++) {
      field.forEach((v, j) => v.tick(drivers[j].control(v, field, mu), mu, 0));
      w.step();
      field.forEach((v) => v.sync());
      if (k % 5000 === 0)
        console.log(
          city,
          t.n,
          field.map((v) => [v.i, v.speed.toFixed()]),
        );
      if (field.every((v) => v.i >= t.n)) break;
    }
    if (field.some((v) => v.i < t.n)) throw Error("DNF");
    w.free();
  }
import { s } from "./src/data";
import assert from "node:assert/strict";
Object.assign(globalThis, {
  window: { addEventListener() {} },
  screen: {},
  document: {},
  cancelAnimationFrame() {},
});
const { Race } = await import("./src/race");
for (s.mode = 0; s.mode < 5; s.mode++) {
  const r = new Race();
  r.elapsed = 1;
  for (let cp = 1; cp <= 24; cp++) {
    r.v.reset(Math.ceil((cp * r.t.n) / 8) + 1);
    r.tick();
    if (r.result) break;
  }
  if (s.mode === 0 || s.mode === 3 || s.mode === 4) assert.ok(r.result);
  if (s.mode === 3) assert.equal(r.lap, 3);
  if (s.mode === 1) assert.ok(r.record.ghost.length);
  if (s.mode === 2) assert.equal(r.checkpoint, 1);
  r.dispose();
}
console.log("Mode progression passed");
