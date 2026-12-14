import R from "@dimforge/rapier3d-compat";
import { s, save, time, skies, clamp } from "./data";
import { Vehicle, dt, worldFor } from "./physics";
import { Track } from "./track";
import { Climate } from "./weather";
import { audio } from "./audio";
import { read } from "./input";
import { render } from "./render";
import { Driver } from "./ai";
let initialized = false;
export async function init() {
  if (!initialized) {
    await R.init();
    initialized = true;
  }
}
export class Race {
  t = new Track(!!s.map);
  world = worldFor(this.t);
  v = new Vehicle(this.world, this.t, s.car);
  drivers = [0, 1, 2, 3].map(() => new Driver());
  field = [
    this.v,
    ...([0, 3].includes(s.mode)
      ? this.drivers.map(
          (_, i) => new Vehicle(this.world, this.t, (i + 1) % 3, i + 1),
        )
      : []),
  ];
  weather = new Climate();
  key = s.map + "-" + s.car;
  record = s.records[this.key];
  view!: Awaited<ReturnType<typeof render>>;
  async load() {
    this.view = await render(this.field, s.mode === 1);
  }
  cam = 0;
  lights = 0;
  paused = false;
  id = 0;
  result = "";
  buffer = 0;
  elapsed = -3;
  lapTime = 0;
  lap = 1;
  checkpoint = 1;
  points = 0;
  chain = 0;
  frames: number[][] = [];
  fps = 0;
  hudTime = 0;
  history: number[][][] = [];
  sample = 0;
  replayId = 0;
  endReplay = () => {};
  replay(done: () => void) {
    const start = performance.now(),
      poses = this.field.map((o) => [o.pose.x, o.pose.z, o.pose.a, o.i]);
    const apply = (frames: number[][], next: number[][]) => {
      this.field.forEach((o, j) => {
        const [x, z, a, i] = frames[j];
        o.prev = { x, z, a };
        o.pose = { x: next[j][0], z: next[j][1], a: next[j][2] };
        o.i = i;
      });
    };
    document.querySelector("main")!.classList.add("replaying");
    this.endReplay = () => {
      cancelAnimationFrame(this.replayId);
      apply(poses, poses);
      document.querySelector("main")!.classList.remove("replaying");
      this.endReplay = () => {};
      done();
    };
    const loop = (now: number) => {
      const n = (now - start) / 60,
        i = Math.floor(n);
      if (i >= this.history.length - 1) {
        this.endReplay();
        return;
      }
      apply(this.history[i], this.history[i + 1]);
      this.view.draw(this.weather, 4, this.lights, 1 / 60, n - i);
      this.replayId = requestAnimationFrame(loop);
    };
    this.replayId = requestAnimationFrame(loop);
  }
  msg = "";
  until = 0;
  best = Infinity;
  prevPad: boolean[] = [];
  get rank() {
    return 1 + this.field.filter((o) => o.i > this.v.i).length;
  }
  command(a: string) {
    if (this.paused) return;
    if (a === "Camera") {
      this.cam = (this.cam + 1) % 5;
      this.say(["Chase", "Cockpit", "Hood", "Bumper", "Cinematic"][this.cam]);
    }
    if (a === "Reset") this.v.reset();
    if (a === "Lights") {
      this.lights = (this.lights + 1) % 3;
      this.say(["Auto lights", "Low beams", "High beams"][this.lights]);
    }
    if (s.manual && ["Up", "Down"].includes(a))
      this.v.shift(a === "Up" ? 1 : -1);
  }
  say(text: string) {
    this.msg = text;
    this.until = this.elapsed + 1.25;
  }
  tick() {
    this.elapsed += dt;
    if (this.elapsed < 0) return;
    this.lapTime += dt;
    const w = this.weather,
      v = this.v;
    w.tick(dt);
    this.field.forEach((o, j) => {
      const grip = w.grip(o.speed);
      o.tick(
        j ? this.drivers[j - 1].control(o, this.field, grip) : read(),
        grip,
        w.wind * 6 * Math.sin(w.clock),
      );
    });
    this.world.step();
    this.field.forEach((o) => o.sync());
    if (s.mode === 2) return;
    if (s.mode !== 1 && ++this.sample % 5 === 0) {
      this.history.push(
        this.field.map((o) => [o.pose.x, o.pose.z, o.pose.a, o.i]),
      );
      if (this.history.length > 300) this.history.shift();
    }
    if (s.mode === 4) {
      const angle = Math.abs(v.slide);
      if (angle > 0.14 && angle < 1.16 && v.speed > 7 && v.impact < 2) {
        this.chain += dt;
        this.points +=
          angle * v.speed * dt * 9 * (1 + Math.min(3, this.chain * 0.4));
      } else this.chain = 0;
    }
    if (s.mode === 1 && this.frames.length <= this.lapTime * 10)
      this.frames.push([v.pose.x, v.pose.z, v.pose.a, v.i]);
    if (v.i >= this.t.n * (this.lap - 1 + this.checkpoint / 8)) {
      if (++this.checkpoint <= 8) return;
      this.checkpoint = 1;
      this.best = Math.min(this.lapTime, this.best);
      if (s.mode === 1) {
        if (!this.record || this.lapTime < this.record.best) {
          this.record = s.records[this.key] = {
            best: this.lapTime,
            ghost: this.frames,
          };
          save();
          this.say("Personal best");
        } else this.say(time(this.lapTime));
        this.frames = [];
      } else if (this.lap >= (s.mode === 3 ? 3 : 1)) {
        if (s.mode === 4) {
          s.drift[s.map] = Math.max(s.drift[s.map], Math.floor(this.points));
          save();
        }
        this.result =
          "<h2>" +
          (s.mode === 4
            ? Math.floor(this.points) + " pts"
            : "Position " + this.rank + " / " + this.field.length) +
          "</h2><p>Total " +
          time(this.elapsed) +
          " · Best lap " +
          time(this.best) +
          "</p>";
        return;
      }
      this.lapTime = 0;
      this.lap++;
    }
  }
  draw(d: number) {
    if (s.mode === 1) {
      const f = this.lapTime * 10,
        j = Math.floor(f),
        first = this.record?.ghost[j],
        second = this.record?.ghost[j + 1];
      this.view.ghost(
        first && second
          ? first.map((p, i) => p + (second[i] - p) * (f - j))
          : first,
      );
    }
    this.view.draw(
      this.weather,
      this.cam,
      this.lights,
      d,
      clamp(this.buffer / dt),
    );
  }
  hud() {
    const v = this.v,
      w = this.weather,
      speed = Math.round(Math.abs(v.speed) * 3.6),
      gear = v.gear < 0 ? "R" : v.gear || "N",
      free = s.mode === 2;
    const hud = document.getElementById("hud")!;
    hud.innerHTML = `<div class="timing">${this.field.length > 1 ? "POS " + this.rank + " / 5 &nbsp; " : s.mode === 4 ? Math.floor(this.points) + " PTS " : ""}${free ? "Free roam" : "Lap " + this.lap + (s.mode === 3 ? " / 3" : "") + " · CP " + this.checkpoint + "/8"}<br>${free ? "" : time(this.lapTime) + " &nbsp; Best " + time(this.record?.best || (isFinite(this.best) ? this.best : 0)) + "<br>"}${skies[w.type]} ${s.fps ? " · " + Math.round(this.fps) + " FPS" : ""}</div><div class="speed"><em>${gear}</em> <b>${speed}</b> KM/H<i style="width:${v.rpm / 78}%"></i>${Math.round(v.rpm)} RPM</div>`;
    document.getElementById("message")!.textContent =
      this.elapsed < 0
        ? String(Math.ceil(-this.elapsed))
        : this.elapsed < 0.8
          ? "GO"
          : this.until > this.elapsed
            ? this.msg
            : "";
    const c = (document.getElementById("mini") as HTMLCanvasElement).getContext(
      "2d",
    )!;
    c.clearRect(0, 0, 190, 190);
    c.beginPath();
    this.t.points.forEach((p) => c.lineTo(48 + p.x * 0.15, 95 + p.z * 0.15));
    c.closePath();
    c.lineWidth = 7;
    c.strokeStyle = "#0009";
    c.stroke();
    c.lineWidth = 3;
    c.strokeStyle = "#fff";
    c.stroke();
    const dot = (x: number, z: number, color: string, r: number) => {
      c.fillStyle = color;
      c.beginPath();
      c.arc(48 + x * 0.15, 95 + z * 0.15, r, 0, 7);
      c.fill();
    };
    const p = this.t.p((this.t.n * this.checkpoint) / 8);
    if (!free) dot(p.x, p.z, "#40edff", 5);
    this.field.forEach((o) =>
      dot(o.pose.x, o.pose.z, o.ai ? "white" : "#ff5722", o.ai ? 4 : 7),
    );
    const rain = document.getElementById("rain") as HTMLCanvasElement,
      g = rain.getContext("2d")!;
    if (rain.width !== innerWidth || rain.height !== innerHeight) {
      rain.width = innerWidth;
      rain.height = innerHeight;
    } else if (rain.dataset.active) {
      g.clearRect(0, 0, innerWidth, innerHeight);
      delete rain.dataset.active;
    }
    if (this.cam === 1 && w.rain > 0.02 && !this.t.tunnel(v.i)) {
      rain.dataset.active = "1";
      const a = Math.sin(w.clock * (3 + w.rain * 4)) * 1.1;
      g.strokeStyle = "#ffffff77";
      g.lineWidth = 1.4;
      for (let i = 0; i < w.rain * 420; i++) {
        const x = innerWidth * (0.5 + 0.5 * Math.sin(i * 321)),
          y = innerHeight * ((i * 0.321 + w.clock * 0.048) % 1);
        if (
          Math.abs(Math.atan2(x - innerWidth / 2, innerHeight - y) - a) < 0.34
        )
          continue;
        g.beginPath();
        g.arc(x, y, 2 + (i % 4), 0.13, 3.8);
        g.stroke();
      }
      g.strokeStyle = "#12151a";
      g.lineWidth = 8;
      g.beginPath();
      g.moveTo(innerWidth / 2, innerHeight);
      g.lineTo(
        innerWidth / 2 + Math.sin(a) * innerHeight * 0.82,
        innerHeight * (1 - 0.82 * Math.cos(a)),
      );
      g.stroke();
    }
  }
  run(finish: () => void, pause: () => void) {
    let last = performance.now();
    const loop = (now: number) => {
      const d = Math.min(0.15, (now - last) * 0.001);
      last = now;
      this.id = requestAnimationFrame(loop);
      const pad = navigator.getGamepads?.()[0];
      pad?.buttons.forEach((b, i) => {
        if (b.pressed && !this.prevPad[i]) {
          if (i === 9) {
            if (this.paused)
              document
                .querySelector<HTMLButtonElement>("[data-action=Resume]")
                ?.click();
            else pause();
          } else
            this.command(
              (
                { 2: "Reset", 3: "Camera", 4: "Down", 5: "Up" } as Record<
                  number,
                  string
                >
              )[i],
            );
        }
        this.prevPad[i] = b.pressed;
      });
      if (this.paused) return;
      this.fps += 0.05 * (1 / Math.max(0.001, d) - this.fps);
      this.buffer += d;
      while (this.buffer >= dt && !this.result) {
        this.tick();
        this.buffer -= dt;
      }
      this.draw(d);
      if (now - this.hudTime >= 32) {
        this.hud();
        this.hudTime = now;
      }
      audio(
        this.v,
        read().gas,
        this.weather.rain,
        this.weather.snow + this.weather.wet,
        this.t.tunnel(this.v.i),
      );
      if (this.result) {
        this.paused = true;
        finish();
      }
    };
    this.id = requestAnimationFrame(loop);
  }
  dispose() {
    cancelAnimationFrame(this.replayId);
    cancelAnimationFrame(this.id);
    this.view?.dispose();
    this.world.free();
  }
}
