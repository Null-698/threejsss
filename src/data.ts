export const cars = [
  {
    name: "Veloce GT",
    color: "#009597",
    drive: "RWD",
    kg: 1320,
    hp: 425,
    brake: 12,
    spring: 35000,
  },
  {
    name: "Strada RS",
    color: "#ffb21b",
    drive: "RWD",
    kg: 1460,
    hp: 675,
    brake: 14,
    spring: 51000,
  },
  {
    name: "Kairo RX",
    color: "#1064ea",
    drive: "AWD",
    kg: 1490,
    hp: 360,
    brake: 11,
    spring: 29000,
  },
];
export const maps = ["Alpine Mountain Pass", "Midnight Metropolitan"];
export const modes = [
  "Quick Race",
  "Time Trial",
  "Free Roam",
  "Endurance",
  "Drift Mode",
];
export const descriptions = [
  "Compete against AI drivers in a single race.",
  "Beat your best lap against your own ghost.",
  "Explore the open circuit at your own pace.",
  "Race three laps through changing conditions.",
  "Link controlled slides to score in one lap.",
];
export const skies = [
  "Clear",
  "Partly Cloudy",
  "Overcast",
  "Light Rain",
  "Heavy Rain",
  "Thunderstorm",
  "Dense Fog",
  "Snowfall",
  "Blizzard",
];
export const s = {
  map: 0,
  mode: 0,
  car: 0,
  colors: cars.map((c) => c.color),
  wheels: [0, 1, 2],
  drive: cars.map((c) => c.drive),
  manual: false,
  abs: true,
  tc: true,
  esc: true,
  weather: 0,
  hour: 17,
  cycle: false,
  dynamic: false,
  level: 1,
  quality: 0,
  fps: false,
  sound: true,
  tilt: false,
  sensitivity: 1,
  dead: 3,
  touch: false,
  records: {} as Record<string, { best: number; ghost: number[][] }>,
  drift: [0, 0],
};
let db: IDBDatabase;
export const ready = new Promise<void>((done) => {
  if (!globalThis.indexedDB) return done();
  const req = indexedDB.open("apex", 1);
  req.onupgradeneeded = () => req.result.createObjectStore("config");
  req.onsuccess = () => {
    db = req.result;
    const q = db.transaction("config").objectStore("config").get("save");
    q.onsuccess = () => {
      Object.assign(s, q.result);
      done();
    };
    q.onerror = () => done();
  };
  req.onerror = () => done();
}).catch(() => {});
export function save() {
  db?.transaction("config", "readwrite").objectStore("config").put(s, "save");
}
export const time = (a: number) =>
  a
    ? Math.floor(a / 60) + ":" + (a % 60).toFixed(3).padStart(6, "0")
    : "–:––.–––";
export const clamp = (n: number, l = 0, h = 1) => Math.min(h, Math.max(n, l));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
