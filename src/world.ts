import * as T from "three";
import { surface, box, part, metal, lit } from "./car";
import { Track } from "./track";
export function canvasTexture(
  w: number,
  h: number,
  draw: (c: CanvasRenderingContext2D) => void,
) {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  draw(el.getContext("2d")!);
  const tex = new T.CanvasTexture(el);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
export function scenery(scene: T.Scene, t: Track, tree?: T.Texture) {
  let seed = 88;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const asphalt = canvasTexture(512, 512, (c) => {
    c.fillStyle = "#636367";
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 115000; i++) {
      c.fillStyle = rand() > 0.45 ? "#12131933" : "#bcc4c91f";
      c.fillRect(rand() * 512, rand() * 512, 2, 1);
    }
    for (let x of [110, 180, 330, 400])
      for (let j = 0; j < 27; j++) {
        c.fillStyle = "#16161b09";
        c.fillRect(x + rand() * 27, 0, 6, 512);
      }
    for (let x of [18, 489]) {
      c.fillStyle = "#dfdfcf";
      c.fillRect(x, 0, 5, 512);
    }
    c.fillStyle = t.city ? "#ece8dc" : "#ffcf66";
    c.fillRect(250, 0, 4, 512);
    c.fillRect(258, 0, 4, 512);
    if (t.city) for (let x of [134, 374]) c.fillRect(x, 0, 4, 220);
  });
  const road = new T.MeshStandardMaterial({
    color: 0xcecece,
    map: asphalt,
    roughness: 0.85,
  });
  const uniforms = {
    speed: { value: 0 },
    wet: { value: 0 },
    snow: { value: 0 },
    clock: { value: 0 },
    night: { value: 0 },
  };
  road.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader =
      "uniform float speed,wet,snow,clock,night;\n" +
      shader.fragmentShader
        .replace(
          "#include <map_fragment>",
          `#include <map_fragment>
 vec2 p=vMapUv;
 if(speed>33.){
 vec2 delta=vec2(0.,min(.048,(speed-33.)*.001));
 diffuseColor.rgb=mix(diffuseColor.rgb,(texture2D(map,p+delta).rgb+texture2D(map,p-delta).rgb)*.31,.46);
 }
 diffuseColor.rgb*=.62+.38*smoothstep(.0,.24,min(p.x,1.-p.x));
 float pools=smoothstep(.45,1.5,sin(p.y*11.+sin(p.x*47.))+sin(p.x*19.+p.y*4.));
 float shine=wet*(.35+.65*pools);
 diffuseColor.rgb=mix(diffuseColor.rgb*(1.-shine*.5),vec3(.85,.89,.94),snow*(.76+.2*cos(p.x*18.)));
 diffuseColor.rgb+=shine*.04*sin(length(fract(p*16.)-.5)*38.-clock*7.);`,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          "#include <roughnessmap_fragment>\n roughnessFactor=max(.09,roughnessFactor-.77*shine);",
        )
        .replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
 totalEmissiveRadiance+=night*wet*vec3(.38,.23,.12)*pow(abs(p.x-.5)*2.,3.)*pow(abs(cos(p.y*1.65)),6.)*(.6+pools);`,
        );
  };
  const noise = canvasTexture(256, 256, (c) => {
    c.fillStyle = "#918e85";
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 28000; i++) {
      const size = 1 + Math.pow(rand(), 5) * 33;
      c.fillStyle = rand() > 0.52 ? "#06070732" : "#e3e3d538";
      c.fillRect(rand() * 256, rand() * 256, size, size * 0.44);
    }
  });
  const rail = metal(0x949ca1),
    stone = metal(0x535457, 0, 0.97),
    grass = metal(0x455436, 0, 0.95),
    light = lit(0xffdda2),
    mark = lit(0xff5821),
    blue = lit(0x35cdff);
  stone.map = noise;
  stone.color.set(0xb2aaa2);
  grass.map = noise;
  grass.color.set(0x729351);
  const windows = canvasTexture(256, 512, (c) => {
    c.fillStyle = "#182339";
    c.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 16; i++)
      for (let j = 0; j < 32; j++) {
        c.fillStyle =
          rand() < 0.37 ? (rand() < 0.7 ? "#87b2ce" : "#ffd391") : "#26374a";
        c.fillRect(i * 16, j * 16, 12, 10);
      }
  });
  const ads = ["APEX   //   RACING", "MIDNIGHT  /  24"].map(
    (text, i) =>
      new T.MeshBasicMaterial({
        map: canvasTexture(512, 128, (c) => {
          c.fillStyle = "#09111a";
          c.fillRect(0, 0, 512, 128);
          c.fillStyle = c.shadowColor = i ? "#04efff" : "#ff4b93";
          c.shadowBlur = 14;
          c.font = "italic 900 52px sans-serif";
          c.fillText(text, 14, 84, 480);
        }),
      }),
  );
  const waterfall = canvasTexture(128, 256, (c) => {
    c.fillStyle = "#78bfcf";
    c.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 1200; i++) {
      c.fillStyle = "#f3ffff44";
      c.fillRect(rand() * 128, rand() * 256, rand() * 4, rand() * 72);
    }
  });
  waterfall.repeat.y = 4;
  const tower = new T.MeshStandardMaterial({
    map: windows,
    emissiveMap: windows,
    emissive: 0xffffff,
  });
  const needles = new T.MeshBasicMaterial({
    map: tree || null,
    alphaTest: 0.37,
    side: T.DoubleSide,
    color: 0xb2c9c2,
  });
  const plane = new T.PlaneGeometry();
  const trunk = new T.CylinderGeometry(0.65, 1, 1, 6),
    rock = new T.DodecahedronGeometry(1, 1);
  const chunks: T.Group[] = [];
  const matrix = new T.Object3D();
  for (let start = 0; start < t.n; start += 64) {
    const group = new T.Group();
    scene.add(group);
    chunks.push(group);
    const batches = new Map<T.Material, Map<T.BufferGeometry, T.Matrix4[]>>();
    function add(
      mat: T.Material,
      p: T.Vector3,
      w: number,
      h: number,
      d: number,
      a = 0,
      g: T.BufferGeometry = box,
      tilt = 0,
    ) {
      matrix.position.copy(p);
      matrix.rotation.set(tilt, a, 0, "YXZ");
      matrix.scale.set(w, h, d);
      matrix.updateMatrix();
      if (!batches.has(mat)) batches.set(mat, new Map());
      const batch = batches.get(mat)!;
      if (!batch.has(g)) batch.set(g, []);
      batch.get(g)!.push(matrix.matrix.clone());
    }
    const rows = [],
      uv: number[] = [],
      slopes = [[], []] as number[][][][];
    for (let i = start; i <= Math.min(start + 64, t.n); i++) {
      const w = t.width[t.idx(i)],
        r = t.r(i),
        angle = Math.atan2(-r.z, r.x),
        tunnel = t.tunnel(i);
      const grade = Math.asin((t.p(i + 1).y - t.p(i).y) / t.step);
      rows.push([-w, w].map((x) => t.at(i, x).toArray()));
      uv.push(0, i / 5, 1, i / 5);
      for (let side of [-1, 1]) {
        const pos = (x: number, y: number) => t.at(i, side * (w + x), y);
        const bridge = !t.city && i / t.n > 0.6 && i / t.n < 0.72;
        slopes[side === 1 ? 1 : 0].push(
          [
            pos(-0.1, -0.08),
            pos(2, -0.2),
            pos(
              18,
              t.city ? -0.3 : bridge ? -77 : side > 0 ? 6 + rand() * 4 : -10,
            ),
            pos(65, t.city ? -1 : bridge ? -99 : side > 0 ? 21 : -37),
          ].map((p) => p.toArray()),
        );
        if (i === start + 64 || i === t.n) continue;
        add(
          rail,
          pos(0.12, 0.64),
          0.22,
          t.city ? 1.3 : 0.33,
          3.32,
          angle,
          box,
          grade,
        );
        if (!t.city) add(stone, pos(0.18, 0.35), 0.16, 0.83, 0.21, angle);
        if (i % 5 === 0) add(mark, pos(0.08, 0.9), 0.18, 0.1, 0.12, angle);
        if (i % 23 === 0 && !tunnel) {
          add(rail, pos(0.7, 1.59), 0.09, 2.8, 0.09);
          add(mark, pos(0.74, 2.44), 0.55, 0.95, 0.08, angle + 0.32);
        }
        if (tunnel) {
          add(stone, pos(0.59, 3.2), 1.1, 7, 3.45, angle, box, grade);
          if (side === 1)
            add(stone, t.at(i, 0, 6.6), w * 2 + 1, 1, 3.45, angle, box, grade);
          if (i % 3 === 0) add(light, pos(-1, 5.9), 0.34, 0.14, 2.8, angle);
        } else if (t.city) {
          if (i % 9 === 0) {
            add(rail, pos(0.68, 4), 0.14, 8, 0.14);
            add(light, pos(-0.45, 8), 2.47, 0.16, 0.41, angle);
            if (i % 27 === 0) {
              add(stone, pos(-1.6, 7.35), 0.48, 1.24, 0.39);
              add(blue, pos(-1.6, 7), 0.28, 0.24, 0.45);
            }
          }
          if (i % 21 === 0)
            add(
              ads[(i / 21) % 2],
              pos(5, 7.2),
              12,
              3,
              0.19,
              angle - side * 0.89,
            );
          if (i / t.n > 0.48 && i / t.n < 0.64) {
            if (i % 6 === 0) {
              add(stone, pos(10, 3), 10, 8, 17, angle);
              add(rail, pos(9, 13), 1.7, 24, 1.7, angle, trunk);
              add(mark, pos(9, 24), 1.72, 0.7, 1.72, angle, trunk);
              for (let j = 0; j < 3; j++)
                add(j === 1 ? blue : mark, pos(3, 1 + j * 2.1), 3, 2, 9, angle);
            }
          } else if (i % 7 === 0) {
            const h = 27 + rand() ** 2 * 122;
            add(tower, pos(17, h / 2 - 6), 18, h + 12, 17, angle);
            add(tower, pos(49, 48), 28, 136 * rand() + 55, 24, angle);
            if (i % 14 === 0)
              add(side === 1 ? blue : mark, pos(7.8, 9), 0.48, 0.74, 16, angle);
          }
        } else if (!bridge) {
          if (i / t.n < 0.6 || i / t.n > 0.72) {
            for (let j = 0; j < 3; j++) {
              if (side < 0 && i % 180 < 90) continue;
              const x = 3 + rand() * 28,
                y = x * (side > 0 ? 0.34 : -0.62),
                h = 7 + rand() * 15,
                dir = rand() * Math.PI;
              for (let k = 0; k < 2; k++)
                add(
                  needles,
                  pos(x, y + h * 0.45),
                  h * 0.53,
                  h,
                  1,
                  dir + (k * Math.PI) / 2,
                  plane,
                );
            }
          }
          if (side > 0)
            add(
              stone,
              pos(9, rand() * 3),
              4 + rand() * 3,
              5 + rand() * 6,
              4,
              rand(),
              rock,
            );
        } else if (i % 10 === 0) add(stone, pos(0.3, -43), 1.5, 86, 2, angle);
      }
    }
    const section = surface(rows, road);
    section.geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    section.receiveShadow = true;
    group.add(section);
    slopes.forEach((a) => {
      const mesh = surface(a, t.city ? stone : grass);
      mesh.geometry.setAttribute(
        "uv",
        new T.Float32BufferAttribute(
          a.flatMap((row, i) => row.flatMap((_, j) => [j * 0.9, i * 0.23])),
          2,
        ),
      );
      group.add(mesh);
    });
    batches.forEach((gs, m) =>
      gs.forEach((arr, g) => {
        const inst = new T.InstancedMesh(g, m, arr.length);
        arr.forEach((x, i) => inst.setMatrixAt(i, x));
        inst.castShadow = g === plane || m === tower || m === stone;
        group.add(inst);
      }),
    );
  }
  if (!t.city) {
    const falls = new T.MeshStandardMaterial({
      map: waterfall,
      transparent: true,
      opacity: 0.83,
      roughness: 0.21,
    });
    for (const i of [38, Math.floor(t.n * 0.67)]) {
      const base = t.at(i, -94, -65 - t.p(i).y);
      for (let j = 0; j < 6; j++)
        part(
          scene,
          rock,
          stone,
          base.x - 25,
          base.y + 20,
          base.z + j * 15 - 40,
          22,
          64 + rand() * 16,
          20,
        );
      for (let j = 0; j < 9; j++)
        part(
          scene,
          trunk,
          falls,
          base.x + rand() * 3,
          base.y + 39,
          base.z + j * 1.3,
          2,
          78 + rand() * 5,
          1.8,
        );
    }
    const lake = metal(0x247890, 0.43, 0.21);
    part(scene, box, lake, 240, -65, 0, 3700, 1, 3700);
    const peaks = new T.PlaneGeometry(6800, 6800, 152, 152);
    peaks.rotateX(-Math.PI / 2);
    const attr = peaks.attributes.position,
      colors = [];
    for (let i = 0; i < attr.count; i++) {
      const x = attr.getX(i),
        z = attr.getZ(i),
        d = Math.hypot(x, z),
        height =
          d < 830
            ? -100
            : (d - 850) *
                (0.44 +
                  0.18 * Math.sin(x / 187) * Math.sin(z / 199) +
                  0.12 * Math.cos(z / 87)) +
              rand() * 130 -
              120;
      attr.setY(i, height);
      colors.push(
        ...new T.Color(
          height > 490 + rand() * 165
            ? 0xeff4ff
            : height < 180
              ? 0x303f39
              : 0x717171,
        ).toArray(),
      );
    }
    peaks.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    peaks.computeVertexNormals();
    const uv = peaks.attributes.uv;
    for (let j = 0; j < uv.count; j++)
      uv.setXY(j, uv.getX(j) * 64, uv.getY(j) * 64);
    const mountain = new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 1,
      map: noise,
    });
    mountain.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace(
        "#include <fog_vertex>",
        "#include <fog_vertex>\nvFogDepth*=.105;",
      );
    };
    part(scene, peaks, mountain, 300);
  } else {
    part(scene, box, stone, 300, -25, 0, 3500, 1, 3500);
    for (let j = 0; j < 4; j++) {
      part(
        scene,
        box,
        stone,
        250,
        22 + j * 2,
        100 + j * 15,
        1700,
        2,
        13,
      ).rotation.y = 0.34;
    }
  }
  for (let cp = 1; cp <= 8; cp++) {
    const i = Math.round((cp * t.n) / 8) % t.n;
    const name = cp === 8 ? "APEX    /    FINISH" : "CHECKPOINT    " + cp;
    const sign = new T.MeshBasicMaterial({
      map: canvasTexture(512, 64, (c) => {
        c.fillStyle = "#14171c";
        c.fillRect(0, 0, 512, 64);
        c.fillStyle = "#ff591d";
        c.fillRect(0, 59, 512, 5);
        c.font = "italic bold 37px sans-serif";
        c.textAlign = "center";
        c.fillStyle = "white";
        c.fillText(name, 256, 45);
      }),
    });
    const r = t.r(i),
      angle = Math.atan2(-r.z, r.x);
    for (const side of [-1, 1]) {
      const p = t.at(i, (t.width[i] - 0.025) * side, 2.63);
      part(scene, box, rail, p.x, p.y, p.z, 0.17, 5.26, 0.18);
    }
    const p = t.at(i, 0, 5.25);
    part(
      scene,
      box,
      sign,
      p.x,
      p.y,
      p.z,
      2 * t.width[i] + 0.24,
      1.26,
      0.135,
    ).rotation.y = angle;
  }
  const stripe = canvasTexture(512, 64, (c) => {
    for (let x = 0; x < 16; x++)
      for (let y = 0; y < 2; y++) {
        c.fillStyle = (x + y) % 2 ? "white" : "black";
        c.fillRect(x * 32, y * 32, 32, 32);
      }
  });
  const line = part(
    scene,
    box,
    new T.MeshBasicMaterial({ map: stripe }),
    0,
    0.023,
    0,
    t.width[0] * 2,
    0.02,
    1.4,
  );
  line.rotation.x = Math.asin(t.p(1).y / t.step);
  return {
    uniforms,
    update(i: number, night: number, distance: number) {
      chunks.forEach((g, j) => {
        const d = Math.abs(t.idx(i) - (j * 64 + 32));
        g.visible = Math.min(d, t.n - d) * 3 < distance + 120;
      });
      waterfall.offset.y = uniforms.clock.value * 0.85;
      tower.emissiveIntensity = 0.06 + night;
      light.color.setScalar(0.7 + night * 3);
      uniforms.night.value = night;
    },
  };
}
