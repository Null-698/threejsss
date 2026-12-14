import { s } from "./data";
import { Engine } from "@babylonjs/core/Engines/engine";
import { Scene } from "@babylonjs/core/scene";
import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { Vector4 } from "@babylonjs/core/Maths/math.vector";
import { Color4 } from "@babylonjs/core/Maths/math.color";
import { V, point } from "./mesh";
import type { Climate } from "./weather";
import frag from "./surface";

const vertexSource = `
precision highp float;
attribute vec3 position,normal;
attribute vec2 uv;
attribute vec4 color;
uniform mat4 world,viewProjection;
uniform vec3 eye;
uniform vec4 weather,timing;
varying vec3 P,N;
varying vec2 st;
varying vec4 tint;
void main(){
 vec4 w=world*vec4(position,1.);
 P=w.xyz; N=mat3(world)*normal; st=uv;tint=color;
 #ifdef SKY
 P+=eye;
 #endif
 #ifdef RAIN
 P=eye+mod(P+vec3(timing.z*.32,-28.+weather.w*25.,0.)*timing.x,36.)-18.;
 P.y+=uv.y*mix(.39,.042,weather.w);
 P.x+=uv.x*.025-uv.y*timing.z*.003;
 #endif
 gl_Position=viewProjection*vec4(P,1.);
}`;
export class Studio {
  engine: Engine;
  scene: Scene;
  camera: FreeCamera;
  materials: ShaderMaterial[] = [];
  textures = new Map<string, Texture>();
  pending: Promise<void>[] = [];
  constructor(
    public canvas: HTMLCanvasElement,
    public city = false,
    public garage = false,
  ) {
    this.engine = new Engine(
      canvas,
      garage || s.quality !== 1,
      {
        stencil: false,
        preserveDrawingBuffer: false,
        powerPreference: "high-performance",
      },
      false,
    );
    this.scene = new Scene(this.engine);
    this.scene.useRightHandedSystem = true;
    this.scene.clearColor = new Color4(0.084, 0.11, 0.14, 1);
    this.camera = new FreeCamera("driver", point(0, 2, 6), this.scene);
    this.camera.minZ = 0.065;
    this.camera.maxZ = 4000;
    this.camera.inputs.clear();
    this.scene.activeCamera = this.camera;
  }
  texture(key: string) {
    if (!this.textures.has(key)) {
      let ok!: () => void, fail!: (e: Error) => void;
      this.pending.push(
        new Promise<void>((resolve, reject) => {
          ok = resolve;
          fail = reject;
        }),
      );
      const t = new Texture(
        "./surface/" + key + ".webp",
        this.scene,
        false,
        true,
        Texture.TRILINEAR_SAMPLINGMODE,
        ok,
        () => fail(new Error("Could not load " + key)),
      );
      t.anisotropicFilteringLevel = key === "road" ? 8 : 2;
      this.textures.set(key, t);
    }
    return this.textures.get(key)!;
  }
  mat(kind: string, map?: string, blend = false) {
    const m = new ShaderMaterial(
      kind,
      this.scene,
      { vertexSource, fragmentSource: frag },
      {
        attributes: ["position", "normal", "uv", "color"],
        uniforms: [
          "world",
          "viewProjection",
          "eye",
          "sun",
          "weather",
          "timing",
          "climate",
          "carPos",
          "carDir",
          "controls",
          "rival1",
          "rival2",
          "rival3",
          "rival4",
        ],
        samplers: ["base", "env", "bump", "panorama", "shade"],
        defines: [
          "#define " + kind,
          ...(this.city ? ["#define CITY"] : []),
          ...(this.garage ? ["#define GARAGE"] : []),
        ],
        needAlphaBlending: blend,
      },
    );
    if (kind === "RIDGE") m.setTexture("shade", this.texture("pine"));
    if (map) m.setTexture("base", this.texture(map));
    if (kind === "ROAD") {
      m.setTexture("bump", this.texture("normal"));
      if (!this.city) m.setTexture("shade", this.texture("pine"));
    }
    if (["ROAD", "AUTO", "GHOST", "LAKE"].includes(kind))
      m.setTexture("env", this.texture(this.city ? "tower" : "chrome"));
    if (["SKY", "ROAD", "AUTO", "GHOST", "LAKE"].includes(kind))
      m.setTexture("panorama", this.texture("alps"));
    m.backFaceCulling = false;
    if (blend) m.disableDepthWrite = true;
    m.setVector4("controls", new Vector4());
    this.materials.push(m);
    return m;
  }
  resize(ratio: number) {
    const w = Math.max(1, Math.round(this.canvas.clientWidth * ratio)),
      h = Math.max(1, Math.round(this.canvas.clientHeight * ratio));
    if (this.canvas.width !== w || this.canvas.height !== h)
      this.engine.setSize(w, h);
  }
  lighting(
    w: Climate,
    positions: V[],
    direction: V,
    beams: number,
    speed: number,
    tunnel: boolean,
    limit: number,
  ) {
    const a = ((w.hour - 6) * Math.PI) / 12,
      sun = point(
        Math.cos(a) * -0.73,
        Math.sin(a),
        Math.cos(a) * 0.68,
      ).normalize();
    const weather = new Vector4(
      w.wet,
      w.snow,
      w.rain,
      Math.min(1, w.flakes * 2),
    );
    const timing = new Vector4(w.clock, speed, w.wind, beams);
    const climate = new Vector4(
      w.day,
      w.cloud,
      Math.max(w.fog, 1.32 / limit),
      tunnel ? -1 : w.flash,
    );
    const cp = positions[0],
      eye = this.camera.position;
    for (const m of this.materials) {
      m.setVector3("eye", eye)
        .setVector3("sun", sun)
        .setVector4("weather", weather)
        .setVector4("timing", timing)
        .setVector4("climate", climate)
        .setVector3("carPos", cp)
        .setVector3("carDir", direction);
      if (m.name === "ROAD")
        for (let i = 1; i < 5; i++)
          m.setVector3("rival" + i, positions[i] ?? point(9000, 0, 0));
    }
  }
  dispose() {
    this.scene.dispose();
    this.engine.dispose();
  }
}
