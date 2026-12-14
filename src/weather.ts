import { s, clamp, mix } from "./data";
import * as T from "three";
import { boom } from "./audio";
export class Climate {
  hour = s.hour;
  type = s.weather;
  timer = 0;
  wet = 0;
  snow = 0;
  cloud = 0;
  fog = 0;
  wind = 0;
  rain = 0;
  flakes = 0;
  flash = 0;
  storm = 0;
  day = 1;
  clock = 0;
  constructor() {
    this.tick(0, true);
  }
  tick(d: number, init = false) {
    this.clock += d;
    if (s.cycle || s.mode === 3) this.hour = (this.hour + d * 0.05) % 24;
    if (s.dynamic || s.mode === 3) {
      this.timer += d;
      if (this.timer > 55) {
        this.timer = 0;
        this.type = (this.type + 1 + Math.floor(Math.random() * 6)) % 9;
      }
    }
    const t = this.type,
      k = init ? 1 : 1 - Math.exp(-d * 0.25);
    this.cloud = mix(
      this.cloud,
      [0, 0.38, 0.89, 0.76, 0.95, 1, 0.76, 0.85, 1][t],
      k,
    );
    this.fog = mix(
      this.fog,
      [0.00045, 0.00059, 0.001, 0.002, 0.0036, 0.005, 0.016, 0.004, 0.012][t],
      k,
    );
    this.wind = mix(this.wind, [0, 5, 10, 13, 20, 35, 5, 10, 31][t], k);
    this.rain = mix(this.rain, [0, 0, 0, 0.35, 0.81, 1, 0, 0, 0][t], k);
    this.flakes = mix(this.flakes, t === 8 ? 1 : t === 7 ? 0.51 : 0, k);
    this.wet = mix(
      this.wet,
      Math.min(1, this.rain * 1.44),
      init ? 1 : d * 0.098,
    );
    this.snow = mix(
      this.snow,
      this.flakes > 0.15 ? 1 : 0,
      init ? 0.55 : d * 0.042,
    );
    this.day = clamp(0.5 + Math.sin(((this.hour - 6) * Math.PI) / 12) * 2.2);
    this.flash *= Math.exp(-d * 10);
    if (t === 5 && (this.storm -= d) <= 0) {
      this.flash = 1;
      this.storm = 3 + Math.random() * 9;
      setTimeout(() => boom(3), 750);
    }
  }
  grip(speed: number) {
    return (
      1.17 -
      this.wet * (0.31 + 0.32 * clamp((Math.abs(speed) - 29) / 24) * this.wet) -
      this.snow * 0.57
    );
  }
}
export function atmosphere(scene: T.Scene) {
  const fog = new T.FogExp2(0xffffff);
  scene.fog = fog;
  const sun = new T.DirectionalLight(),
    hemi = new T.HemisphereLight(0xd7e6ff, 0x877974, 1);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -33,
    right: 33,
    top: 33,
    bottom: -33,
    near: 1,
    far: 180,
  });
  sun.shadow.normalBias = 0.035;
  scene.add(sun, sun.target, hemi);
  const u = {
    sky: { value: fog.color },
    dir: { value: new T.Vector3() },
    day: { value: 1 },
    cloud: { value: 0 },
    clock: { value: 0 },
  };
  const dome = new T.Mesh(
    new T.SphereGeometry(3200, 32, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      uniforms: u,
      depthWrite: false,
      vertexShader:
        "varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 d;uniform vec3 sky,dir;uniform float day,cloud,clock;
 float hash(vec2 p){return fract(sin(dot(p,vec2(41.32,21.4)))*47424.);}
 float noise(vec2 p){vec2 i=floor(p),f=smoothstep(0.,1.,fract(p));return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){
 vec3 n=normalize(d);float h=max(0.,n.y);vec2 p=n.xz/(h+.13)*2.+clock*.009;
 float v=noise(p)*.52+noise(p*2.)*.28+noise(p*5.)*.14+noise(p*14.)*.06;
 vec3 c=mix(sky,vec3(.005,.009,.03)+day*vec3(.07,.23,.5),smoothstep(0.,.62,h));
 c+=step(.998,hash(floor(n.xz*430.)))*(1.-day)*smoothstep(.08,.28,h);
 float a=max(0.,dot(n,dir));c+=vec3(1.,.77,.46)*(pow(a,12.)*.52+pow(a,640.)*2.+step(.9997,a)*6.)*(.17+day);
 c=mix(c,(.05+day)*mix(vec3(1.15),vec3(.22,.27,.34),cloud)*(.42+v),smoothstep(.72-cloud*.71,.96-cloud*.71,v)*smoothstep(.0,.14,h));
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
    }),
  );
  scene.add(dome);
  const g = new T.BufferGeometry();
  g.setAttribute(
    "position",
    new T.BufferAttribute(
      Float32Array.from({ length: 12000 }, () => Math.random() * 36),
      3,
    ),
  );
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { time: u.clock, wind: { value: 0 }, snow: { value: 0 } },
    vertexShader: `uniform float time,wind,snow;void main(){
 vec3 p=mod(position+vec3(wind*.23,-22.+snow*19.,0.)*time,36.)-18.;vec4 mv=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*mv;gl_PointSize=clamp(65./(-mv.z),2.,14.);}`,
    fragmentShader: `uniform float snow,wind;void main(){vec2 p=gl_PointCoord-.5;p.x-=p.y*wind*.01;p.x*=6.-5.*snow;gl_FragColor=vec4(.89,.94,1.,(.45+snow*.45)*(1.-smoothstep(.1,.5,length(p))));}`,
  });
  const particles = new T.Points(g, mat);
  particles.frustumCulled = false;
  scene.add(particles);
  return {
    sun,
    update(w: Climate, p: T.Vector3, tunnel: boolean, limit: number) {
      const a = ((w.hour - 6) * Math.PI) / 12;
      u.dir.value
        .set(Math.cos(a) * 0.48, Math.sin(a), -Math.cos(a))
        .normalize()
        .multiplyScalar(w.day < 0.5 ? -1 : 1);
      u.day.value = w.day;
      u.cloud.value = w.cloud;
      u.clock.value = w.clock;
      fog.color
        .set(0x152343)
        .lerp(new T.Color(0xbad7ea), w.day)
        .lerp(new T.Color(0x919aa6), w.cloud * 0.69 * w.day)
        .lerp(
          new T.Color(0xffaa76),
          (1 - w.cloud) * clamp(1 - Math.abs(Math.sin(a)) * 3) * w.day,
        );
      fog.density = Math.max(1.65 / limit, w.fog) * (1 + w.flash);
      sun.target.position.copy(p);
      sun.position.copy(p).addScaledVector(u.dir.value, 86);
      sun.color
        .set(0xfff4e4)
        .lerp(new T.Color(0xff964e), clamp(1 - Math.sin(a) * 1.65));
      sun.intensity = w.day * (3.1 - w.cloud * 2.7) + w.flash * 7;
      hemi.intensity = 0.29 + w.day * 1.68 + w.flash * 4;
      dome.position.copy(p);
      particles.position.copy(p);
      particles.visible = !tunnel;
      g.setDrawRange(0, Math.floor((w.rain + w.flakes) * 4000));
      mat.uniforms.wind.value = w.wind;
      mat.uniforms.snow.value = clamp(w.flakes * 2);
    },
  };
}
