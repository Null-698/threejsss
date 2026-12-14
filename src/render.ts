import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import { RenderTargetTexture } from "@babylonjs/core/Materials/Textures/renderTargetTexture";
import { Studio } from "./assets";
import { V, point as p, Batch, cos, sin } from "./mesh";
import { Quaternion, Matrix } from "@babylonjs/core/Maths/math.vector";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture";
import { car } from "./car";
import { scenery } from "./world";
import { s, clamp, mix } from "./data";
import { Climate } from "./weather";
import type { Vehicle } from "./physics";

export function preview() {
  const canvas = document.createElement("canvas");
  document.querySelector(".Garage")!.append(canvas);
  const studio = new Studio(canvas, false, true),
    { camera, scene } = studio;
  const model = car(studio, s.car);
  model.inside?.setEnabled(false);
  model.steering.setEnabled(false);
  new Batch()
    .box(p(0, -0.12, 0), 130, 0.22, 130, 0xffffff)
    .build(studio.mat("FLOOR"));
  const w = new Climate();
  w.day = 1;
  w.cloud = 0;
  w.hour = 16;
  camera.fov = 0.6;
  let a = 0.88,
    id = 0,
    last = 0;
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    last = e.clientX;
  };
  canvas.onpointermove = (e) => {
    if (canvas.hasPointerCapture(e.pointerId)) {
      a += (e.clientX - last) * 0.012;
      last = e.clientX;
    }
  };
  const draw = () => {
    studio.resize(Math.min(devicePixelRatio, 1.75));
    const d = Math.max(5.33, (8.92 * canvas.height) / canvas.width);
    camera.position.set(sin(a) * d, 1.64, -cos(a) * d);
    camera.setTarget(p(0, 0.616, 0));
    studio.lighting(w, [V.Zero()], p(0, 0, -1), 0, 0, false, 300);
    scene.render();
    id = requestAnimationFrame(draw);
  };
  draw();
  return () => {
    cancelAnimationFrame(id);
    studio.dispose();
    canvas.remove();
  };
}
export async function render(field: Vehicle[], ghost: boolean) {
  const v = field[0],
    t = v.t,
    canvas = document.querySelector<HTMLCanvasElement>("#view")!;
  const studio = new Studio(canvas, t.city),
    { camera, scene } = studio;
  const updateWorld = scenery(studio, t);
  const models = field.map((o, i) => car(studio, o.car, !i)),
    player = models[0],
    phantom = ghost ? car(studio, v.car, false, true) : undefined;
  const dash = new DynamicTexture(
      "instruments",
      { width: 512, height: 128 },
      scene,
      false,
    ),
    ctx = dash.getContext();
  const gauges = new Batch()
    .quad(
      p(-0.57, 0.826, -0.388),
      p(-0.168, 0.826, -0.388),
      p(-0.168, 0.943, -0.388),
      p(-0.57, 0.943, -0.388),
    )
    .build(studio.mat("DECAL").setTexture("base", dash), player.shell);
  const back = new FreeCamera("rear", V.Zero(), scene);
  back.inputs.clear();
  back.fov = 0.485;
  back.minZ = 0.16;
  back.maxZ = 2600;
  const capture = new RenderTargetTexture(
    "rear-view",
    { width: 384, height: 96 },
    scene,
    false,
  );
  capture.activeCamera = back;
  capture.refreshRate = 4;
  capture.renderList = scene.meshes.filter(
    (m) => !m.isDescendantOf(player.root),
  );
  capture.onBeforeRenderObservable.add(() => {
    for (const m of studio.materials) m.setVector3("eye", back.position);
  });
  capture.onAfterRenderObservable.add(() => {
    for (const m of studio.materials) m.setVector3("eye", camera.position);
  });
  const mirror = new Batch()
    .quad(
      p(0.045, 1.193, -0.32),
      p(-0.225, 1.193, -0.32),
      p(-0.225, 1.259, -0.32),
      p(0.045, 1.259, -0.32),
    )
    .build(studio.mat("DECAL").setTexture("base", capture), player.shell);
  const frame = new Batch()
    .box(p(-0.09, 1.226, -0.331), 0.286, 0.084, 0.019, 0x0f1012)
    .box(p(-0.09, 1.299, -0.331), 0.023, 0.073, 0.019, 0x121316)
    .build(studio.mat("FLAT"), player.shell);
  const marks = new Batch()
    .box(V.Zero(), 0.215, 0.009, 1.32, 0x383734)
    .build(studio.mat("FLAT"));
  marks.isVisible = false;
  const tireMarks = Array.from({ length: 190 }, (_, i) => {
    const m = marks.clone("track" + i);
    m.setEnabled(false);
    m.isVisible = true;
    return m;
  });
  let count = 0;
  const spray = new Batch();
  // Overlapping translucent sheets dissipate behind each contact patch.
  for (const side of [-1, 1]) {
    for (let j = 0; j < 16; j++) {
      const f = j / 16,
        span = 0.19 + f * 0.52,
        z = 1.58 + f * 3.53;
      spray.grid(
        1,
        1,
        (u, v) =>
          p(
            side * (0.85 + 0.19 * f) + (2 * u - 1) * span,
            0.01 + v * (0.32 + f * 0.96),
            z,
          ),
        [0xb6c8d8, f],
      );
    }
  }
  const mist = spray.build(studio.mat("SPRAY", undefined, true), player.root);
  let frames = 0,
    measure = 0,
    scale = 1,
    preset = s.quality,
    q = s.quality || (navigator.maxTouchPoints ? 2 : 3),
    prev = -1;
  const follow = V.Zero(),
    last = V.Zero();
  function place(m: typeof player, x: number, z: number, a: number, i: number) {
    const center = t.p(i),
      r = t.r(i),
      pitch = Math.asin(
        clamp((t.p(i + 1).y - t.p(i - 1).y) / (2 * t.step), -0.45, 0.45),
      ),
      da = a - Math.atan2(-r.z, r.x);
    m.root.position.set(
      x,
      center.y +
        ((x - center.x) * r.z - (z - center.z) * r.x) * Math.tan(pitch) +
        0.012,
      z,
    );
    m.root.rotationQuaternion = Quaternion.RotationYawPitchRoll(
      a,
      pitch * cos(da),
      -pitch * sin(da),
    );
  }
  const draw = (
    w: Climate,
    cam: number,
    beams: number,
    d: number,
    k: number,
  ) => {
    if (s.quality !== preset) {
      q = s.quality || 2;
      preset = s.quality;
      scale = 1;
    }
    measure += d;
    frames++;
    if (measure > 2) {
      if (!preset) {
        if (frames / measure < 32) {
          scale = Math.max(0.85, scale - 0.08);
          q = Math.max(1, q - 1);
        }
        if (frames / measure > 54) {
          scale = Math.min(1, scale + 0.06);
          if (scale === 1) q = Math.min(3, q + 1);
        }
      }
      frames = measure = 0;
    }
    studio.resize(scale * Math.min(devicePixelRatio, [1, 1, 1.33, 1.67, 2][q]));
    const limit = [0, 270, 391, 590, 810][q];
    const tunnel = t.tunnel(v.i),
      headlights = beams || +(w.day < 0.72 || w.fog > 0.002 || tunnel),
      speed = Math.abs(v.speed);
    field.forEach((o, j) => {
      const m = models[j],
        { prev: b, pose: h } = o;
      place(m, mix(b.x, h.x, k), mix(b.z, h.z, k), mix(b.a, h.a, k), o.i);
      m.lights(o.braking, o.gear < 0, !!headlights);
      if (j)
        m.root.setEnabled(
          V.DistanceSquared(m.root.position, player.root.position) <
            limit * limit,
        );
      const [a1, a2, a3, a4] = o.wheels.map((w) => w.spring);
      m.shell.rotation.z = (a1 + a3 - a2 - a4) * 0.22;
      m.shell.rotation.x = (a3 + a4 - a1 - a2) * 0.18;
      m.wheels.forEach((wheel, i) => {
        wheel.rotation.x = -o.wheels[i].spin;
        (wheel.parent as typeof m.root).rotation.y = i < 2 ? -o.steer : 0;
      });
      m.steering.rotation.z = -o.steer * 3;
    });
    const pos = player.root.position,
      rot = player.root.rotationQuaternion!,
      matrix = Matrix.FromQuaternionToRef(rot, Matrix.Identity());
    const local = (x: number, y: number, z: number) =>
      V.TransformCoordinates(p(x, y, z), matrix).add(pos);
    const forward = local(0, 0, -1).subtract(pos);
    if (prev !== cam) follow.copyFrom(forward);
    V.LerpToRef(follow, forward, 1 - Math.exp(-d * 9), follow);
    follow.normalize();
    prev = cam;
    player.outer.forEach((m) => m.setEnabled(cam !== 1));
    player.inside?.setEnabled(cam === 1);
    player.steering.setEnabled(cam === 1);
    gauges.setEnabled(cam === 1);
    const aspect = canvas.width / canvas.height;
    camera.fov =
      (cam === 1 ? 1.23 : cam === 4 ? 0.51 : 0.818) +
      speed * 0.0026 +
      Math.max(0, 1.51 - aspect) * 0.546;
    if (cam === 0) {
      camera.position.copyFrom(pos.add(follow.scale(-6.48 - speed * 0.017)));
      camera.position.y += 2.14 + v.az * 0.012;
      camera.setTarget(pos.add(follow.scale(12)).add(p(0, 0.355, 0)));
    } else if (cam === 4) {
      camera.position.copyFrom(
        t.at(Math.floor((v.i + 4) / 19) * 19 + 16, 4, 2.3),
      );
      camera.setTarget(pos.add(p(0, 0.53, 0)));
    } else {
      const x = cam === 1 ? -0.37 : 0;
      camera.position.copyFrom(
        local(
          x,
          cam === 1
            ? 1.104 + player.shell.rotation.x * 0.3
            : cam === 2
              ? 0.995
              : 0.42,
          cam === 1 ? 0.125 : cam === 2 ? -1.19 : -2.29,
        ),
      );
      camera.setTarget(local(x, cam === 1 ? -1.82 : 0.61, -28));
    }
    const hasMirror = cam === 1 && q >= 3;
    mirror.setEnabled(hasMirror);
    frame.setEnabled(hasMirror);
    if (hasMirror) {
      back.position.copyFrom(local(0, 1.37, 2.3));
      back.setTarget(local(0, 1.04, 20));
      if (!scene.customRenderTargets.length)
        scene.customRenderTargets.push(capture);
    } else scene.customRenderTargets.length = 0;
    if (cam === 1) {
      ctx.fillStyle = "#090d15";
      ctx.fillRect(0, 0, 512, 128);
      ctx.fillStyle = "#ff6825";
      ctx.fillRect(8, 8, v.rpm / 16, 9);
      for (let i = 0; i < 39; i++) {
        ctx.fillStyle = i < 34 ? "#839394" : "#ff5343";
        ctx.fillRect(10 + i * 12.8, 21, 2, i % 5 ? 4 : 9);
      }
      ctx.font = "bold 14px sans-serif";
      ctx.fillStyle = "#9bafc8";
      ctx.fillText("KM/H", 44, 117);
      ctx.fillText("GEAR", 225, 117);
      ctx.fillText("RPM", 367, 117);
      ctx.font = "bold 70px sans-serif";
      ctx.fillStyle = "white";
      ctx.fillText(Math.round(speed * 3.6) + "", 28, 96);
      ctx.fillStyle = "#ff6329";
      ctx.fillText(v.gear < 0 ? "R" : String(v.gear || "N"), 222, 96);
      ctx.font = "bold 41px sans-serif";
      ctx.fillStyle = "#e6f7ff";
      ctx.fillText(Math.round(v.rpm) + "", 351, 92);
      dash.update();
    }
    mist.setEnabled(speed > 4 && !tunnel && w.snow + w.wet > 0.2);
    mist.scaling.y = 0.49 + speed * 0.019;
    mist.scaling.x = 1 + 0.015 * Math.sin(w.clock * 12);
    if (V.Distance(last, pos) > 0.59) {
      if (w.snow > 0.12 || Math.abs(v.slide) > 0.16 || v.braking)
        for (let k of [-1, 1]) {
          const m = tireMarks[count++ % tireMarks.length];
          m.setEnabled(true);
          m.position.copyFrom(local(0.83 * k, 0.027, 1.31));
          m.rotationQuaternion = rot.clone();
        }
      last.copyFrom(pos);
    }
    updateWorld(v.i, limit, w.rain + w.flakes > 0.02);
    studio.lighting(
      w,
      models.map((m) => m.root.position),
      forward,
      headlights,
      speed,
      tunnel,
      limit,
    );
    scene.render();
  };
  try {
    await Promise.all(studio.pending);
  } catch (e) {
    studio.dispose();
    throw e;
  }
  return {
    draw,
    ghost(a?: number[]) {
      if (phantom) {
        phantom.root.setEnabled(!!a);
        if (a) place(phantom, a[0], a[1], a[2], a[3]);
      }
    },
    dispose() {
      studio.dispose();
    },
  };
}
