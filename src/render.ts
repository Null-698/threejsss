import * as T from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { assets } from "./assets";
import { car, part, metal, box, lit } from "./car";
import { s, mix, clamp } from "./data";
import { atmosphere, Climate } from "./weather";
import { scenery } from "./world";
import type { Vehicle } from "./physics";
function context(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({
    canvas,
    powerPreference: "high-performance",
    antialias: !navigator.maxTouchPoints,
  });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.14;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(47, 1, 0.045, 4100);
  const env = new RoomEnvironment(),
    gen = new T.PMREMGenerator(renderer),
    target = gen.fromScene(env);
  scene.environment = target.texture;
  env.dispose();
  gen.dispose();
  function dispose() {
    const resources = new Set<any>();
    scene.traverse((o: any) => {
      if (o.geometry) resources.add(o.geometry);
      if (o.material) {
        resources.add(o.material);
        if (o.material.map) resources.add(o.material.map);
      }
      o.dispose?.();
    });
    resources.forEach((x) => x.dispose());
    target.dispose();
    renderer.dispose();
  }
  return { renderer, scene, camera, dispose };
}
export function preview() {
  const canvas = document.createElement("canvas");
  document.querySelector(".Garage")!.append(canvas);
  const { scene, camera, renderer, dispose } = context(canvas);
  renderer.setClearColor(0x141b24);
  const m = car(s.car);
  scene.add(m.group);
  part(scene, box, metal(0x282e38, 0.35, 0.48), 0, -0.06, 0, 100, 0.1, 100);
  scene.fog = new T.Fog(0x141b24, 6, 18);
  const sun = new T.DirectionalLight(0xfff6ea, 3.5);
  sun.position.set(3, 6, -5);
  scene.add(sun, new T.HemisphereLight(0xffffff, 0x575e63, 1.25));
  camera.fov = 35;
  let a = 0.86,
    id = 0,
    last = 0;
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    last = e.clientX;
  };
  canvas.onpointermove = (e) => {
    if (canvas.hasPointerCapture(e.pointerId)) {
      a += (e.clientX - last) * 0.01;
      last = e.clientX;
    }
  };
  function draw() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (canvas.width !== w || canvas.height !== h)
      renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const d = Math.max(5.1, 8.45 / camera.aspect);
    camera.position.set(Math.sin(a) * d, 1.95, -Math.cos(a) * d);
    camera.lookAt(0, 0.64, 0);
    renderer.render(scene, camera);
    id = requestAnimationFrame(draw);
  }
  draw();
  return () => {
    cancelAnimationFrame(id);
    dispose();
    renderer.forceContextLoss();
    canvas.remove();
  };
}
export async function render(field: Vehicle[], ghost: boolean) {
  const canvas = document.querySelector<HTMLCanvasElement>("#view")!,
    { renderer, scene, camera, dispose } = context(canvas);
  const v = field[0],
    t = v.t,
    sky = atmosphere(scene),
    loaded = await assets(renderer, t.city),
    land = scenery(scene, t, loaded.pine);
  const models = field.map((v, i) => {
    const m = car(v.car, !i);
    scene.add(m.group);
    return m;
  });
  const lods = field.map((o) => {
    const obj = loaded.cars.getObjectByName("lod" + o.car)!.clone();
    scene.add(obj);
    return obj;
  });
  const player = models[0],
    phantom = ghost ? car(s.car, false) : undefined;
  if (phantom) {
    phantom.group.traverse((o) => {
      if (o instanceof T.Mesh) {
        o.material.transparent = true;
        o.material.opacity = 0.29;
        o.material.depthWrite = false;
      }
    });
    scene.add(phantom.group);
  }
  const dash = document.createElement("canvas");
  dash.width = 384;
  dash.height = 108;
  const ctx = dash.getContext("2d")!,
    display = new T.CanvasTexture(dash);
  display.colorSpace = T.SRGBColorSpace;
  const gauges = part(
    player.shell,
    new T.PlaneGeometry(0.433, 0.122),
    new T.MeshBasicMaterial({ map: display, toneMapped: false }),
    -0.37,
    0.891,
    -0.474,
  );
  const cabin = part(
    player.shell,
    box,
    metal(0x171b22, 0.15, 0.69),
    0,
    0.426,
    -0.63,
    1.86,
    0.622,
    0.675,
  );
  cabin.rotation.x = -0.071;
  const mirrorCamera = new T.PerspectiveCamera(44, 4, 0.1, 225),
    mirrorTarget = new T.WebGLRenderTarget(384, 96);
  mirrorTarget.texture.repeat.x = -1;
  mirrorTarget.texture.offset.x = 1;
  const mirror = part(
    player.shell,
    new T.PlaneGeometry(0.289, 0.073),
    new T.MeshBasicMaterial({ map: mirrorTarget.texture }),
    -0.09,
    1.148,
    -0.306,
  );
  const frameMat = metal(0x101010);
  const mirrorFrame = part(
    player.shell,
    box,
    frameMat,
    -0.09,
    1.148,
    -0.32,
    0.312,
    0.092,
    0.024,
  );
  const stem = part(
    player.shell,
    box,
    frameMat,
    -0.09,
    1.219,
    -0.32,
    0.025,
    0.103,
    0.024,
  );
  const head = new T.SpotLight(0xfff4cc, 0, 90, 0.45, 0.56, 1.4);
  head.position.set(0, 0.79, -2.32);
  head.target.position.set(0, -1, -24);
  player.group.add(head, head.target);
  const trackMat = lit(0x29292d);
  trackMat.transparent = true;
  const tracks = new T.InstancedMesh(box, trackMat, 320),
    dust = new T.InstancedMesh(
      new T.SphereGeometry(1, 5, 4),
      lit(0xe6eef4),
      100,
    );
  tracks.frustumCulled = dust.frustumCulled = false;
  scene.add(tracks, dust);
  const tmp = new T.Object3D(),
    last = new T.Vector3(),
    follow = new T.Vector3();
  const studio = scene.environment;
  const probe = new T.WebGLCubeRenderTarget(64, {
      type: T.HalfFloatType,
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
    }),
    cube = new T.CubeCamera(0.2, 800, probe);
  let cnt = 0,
    frame = 0,
    angle = 0,
    scale = 1,
    measure = 0,
    frames = 0,
    q = s.quality || (navigator.maxTouchPoints ? 2 : 3),
    preset = s.quality;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  function place(m: typeof player, x: number, z: number, a: number, i: number) {
    const p = t.p(i),
      r = t.r(i),
      pitch = Math.asin(
        clamp((t.p(i + 1).y - t.p(i - 1).y) / (2 * t.step), -0.45, 0.45),
      ),
      da = a - Math.atan2(-r.z, r.x);
    m.group.position.set(
      x,
      p.y + ((x - p.x) * r.z - (z - p.z) * r.x) * Math.tan(pitch) + 0.018,
      z,
    );
    m.group.rotation.set(pitch * Math.cos(da), a, -pitch * Math.sin(da), "YXZ");
  }
  function draw(w: Climate, cam: number, beams: number, d: number, k: number) {
    if (preset !== s.quality) {
      preset = s.quality;
      q = preset || 2;
      scale = 1;
    }
    measure += d;
    frames++;
    if (measure > 2) {
      if (!preset) {
        if (frames / measure < 34) {
          scale = Math.max(0.55, scale - 0.12);
          q = Math.max(1, q - 1);
        } else if (frames / measure > 55) {
          scale = Math.min(1, scale + 0.05);
          if (scale === 1) q = Math.min(3, q + 1);
        }
      }
      measure = frames = 0;
    }
    const ratio = scale * Math.min(devicePixelRatio, [1, 0.78, 1, 1.35, 2][q]);
    const width = Math.floor(innerWidth * ratio),
      height = Math.floor(innerHeight * ratio);
    if (canvas.width !== width || canvas.height !== height) {
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
    }
    renderer.shadowMap.enabled = q > 1;
    const res = [0, 256, 512, 1024, 2048][q];
    if (sky.sun.shadow.mapSize.x !== res) {
      sky.sun.shadow.mapSize.set(res, res);
      sky.sun.shadow.map?.dispose();
      sky.sun.shadow.map = null;
    }
    const limit = [0, 260, 390, 610, 870][q];
    field.forEach((o, j) => {
      const m = models[j],
        { pose: p, prev: b } = o;
      place(m, mix(b.x, p.x, k), mix(b.z, p.z, k), mix(b.a, p.a, k), o.i);
      m.red.color.set(o.braking ? 0xff5536 : 0xb60816);
      m.reverse.color.set(o.gear < 0 ? 0xffffff : 0x393943);
      const low = lods[j];
      low.visible =
        j > 0 &&
        m.group.position.distanceTo(player.group.position) > (q < 3 ? 12 : 44);
      m.group.visible = !low.visible;
      if (j) {
        low.position.copy(m.group.position);
        low.quaternion.copy(m.group.quaternion);
        return;
      }
      const spring = o.wheels.map((w) => w.spring);
      m.shell.rotation.z =
        (spring[0] + spring[2] - spring[1] - spring[3]) * 0.22;
      m.shell.rotation.x =
        (spring[2] + spring[3] - spring[0] - spring[1]) * 0.18;
      m.wheels.forEach((wheel, j) => {
        wheel.rotation.x = -o.wheels[[0, 2, 1, 3][j]].spin;
        wheel.parent!.rotation.y = j % 2 ? 0 : -o.steer;
      });
      m.steering.rotation.z = -o.steer * 3;
    });
    const pos = player.group.position,
      rot = player.group.quaternion,
      speed = Math.abs(v.speed),
      tunnel = t.tunnel(v.i);
    const forward = new T.Vector3(0, 0, -1).applyQuaternion(rot);
    const local = (x: number, y: number, z: number) =>
      new T.Vector3(x, y, z).applyQuaternion(rot).add(pos);
    const lights = beams || w.day < 0.7 || w.fog > 0.002 || tunnel;
    head.intensity = lights ? (beams === 2 ? 450 : 165) : 0;
    head.distance = beams === 2 ? 150 : 74;
    player.white.color.set(lights ? 0xffffff : 0x94acbc);
    player.body.visible = player.glass.visible = cam !== 1;
    gauges.visible = cabin.visible = cam === 1;
    mirrorFrame.visible = stem.visible = mirror.visible = cam === 1 && q >= 3;
    if (cam === 1) {
      ctx.fillStyle = "#090d17";
      ctx.fillRect(0, 0, 384, 108);
      ctx.fillStyle = "white";
      ctx.font = "bold 53px sans-serif";
      ctx.fillText(Math.round(speed * 3.6) + "", 23, 80);
      ctx.fillStyle = "#ff6a33";
      ctx.fillText(String(v.gear < 0 ? "R" : v.gear || "N"), 176, 80);
      ctx.font = "bold 30px sans-serif";
      ctx.fillStyle = "#d6e7ff";
      ctx.fillText(Math.round(v.rpm) + "", 261, 76);
      ctx.fillStyle = "#ff5822";
      ctx.fillRect(5, 10, v.rpm / 21, 11);
      display.needsUpdate = true;
    }
    if (!frame || cam !== angle) follow.copy(forward);
    follow.lerp(forward, 1 - Math.exp(-9 * d)).normalize();
    angle = cam;
    camera.fov =
      (cam === 1 ? 77 : 58) +
      speed * 0.24 +
      Math.max(0, 1.25 - camera.aspect) * 26;
    camera.updateProjectionMatrix();
    if (cam === 0) {
      camera.position.copy(pos).addScaledVector(follow, -6.9 - speed * 0.019);
      camera.position.y += 2.44 + v.az * 0.011;
      camera.lookAt(
        pos
          .clone()
          .addScaledVector(follow, 12)
          .add(new T.Vector3(0, 0.64, 0)),
      );
    } else if (cam === 4) {
      camera.position.copy(t.at(Math.floor((v.i + 4) / 19) * 19 + 16, 4, 2.3));
      camera.lookAt(pos);
    } else {
      const x = cam === 1 ? -0.37 : 0;
      camera.position.copy(
        local(
          x,
          cam === 1
            ? 1.033 + player.shell.rotation.x * 0.3
            : cam === 2
              ? 0.99
              : 0.42,
          cam === 1 ? 0.145 : cam === 2 ? -1.19 : -2.29,
        ),
      );
      camera.lookAt(local(x, cam === 1 ? 0.92 : 0.67, -28));
    }
    sky.update(w, pos, tunnel, limit);
    land.update(v.i, 1 - w.day, limit);
    land.uniforms.speed.value = speed;
    land.uniforms.wet.value = w.wet;
    land.uniforms.snow.value = w.snow;
    land.uniforms.clock.value = w.clock;
    scene.environmentIntensity = 0.24 + w.day * 0.63;
    if (q >= 3 && frame % 60 === 2) {
      player.group.visible = false;
      cube.position.copy(pos);
      cube.position.y += 1;
      scene.environment = studio;
      cube.update(renderer, scene);
      scene.environment = probe.texture;
      player.group.visible = true;
    }
    const marking = w.snow > 0.14 || Math.abs(v.slide) > 0.16 || v.braking;
    trackMat.opacity = 0.45;
    if (last.distanceTo(pos) > 0.63) {
      if (marking)
        for (let side of [-1, 1]) {
          tmp.position.copy(local(side * 0.82, 0.025, 1.28));
          tmp.quaternion.copy(rot);
          tmp.scale.set(0.25, 0.009, 1.35);
          tmp.updateMatrix();
          tracks.setMatrixAt(cnt++ % 320, tmp.matrix);
          tracks.instanceMatrix.needsUpdate = true;
        }
      last.copy(pos);
    }
    tracks.count = Math.min(320, cnt);
    dust.count = tunnel
      ? 0
      : Math.floor(100 * (w.wet + w.snow) * clamp(speed / 32));
    dust.count = Math.min(100, dust.count);
    for (let j = 0; j < dust.count; j++) {
      const age = (w.clock * 2 + j * 0.037) % 1;
      tmp.position.copy(
        local(
          (j % 2 ? 1 : -1) * (0.87 + age * Math.sin(j)),
          0.12 + age * (j % 8) * 0.13,
          1.71 + age * speed * 0.28,
        ),
      );
      tmp.scale.setScalar(0.034 + age * 0.026);
      tmp.updateMatrix();
      dust.setMatrixAt(j, tmp.matrix);
    }
    dust.instanceMatrix.needsUpdate = true;
    if (mirror.visible && frame % 3 === 0) {
      player.group.visible = false;
      mirrorCamera.position.copy(local(0, 1.23, 2.36));
      mirrorCamera.lookAt(local(0, 1.02, 24));
      renderer.setRenderTarget(mirrorTarget);
      renderer.render(scene, mirrorCamera);
      renderer.setRenderTarget(null);
      player.group.visible = true;
    }
    renderer.render(scene, camera);
    frame++;
  }
  return {
    draw,
    ghost(p?: number[]) {
      if (phantom) {
        phantom.group.visible = !!p;
        if (p) place(phantom, p[0], p[1], p[2], p[3]);
      }
    },
    dispose() {
      mirrorTarget.dispose();
      probe.dispose();
      sky.sun.shadow.dispose();
      dispose();
    },
  };
}
