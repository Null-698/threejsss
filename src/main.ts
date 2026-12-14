import "@fontsource/barlow/latin-400.css";
import "@fontsource/barlow/latin-600.css";
import "@fontsource/barlow/latin-700.css";
import "@fontsource/barlow/latin-900-italic.css";
import "@fontsource/barlow-condensed/latin-700-italic.css";
import "@fontsource/barlow-condensed/latin-600.css";
import "./style.css";
import {
  createIcons,
  Flag,
  Settings,
  Trophy,
  CarFront,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  ChevronLeft,
  ChevronRight,
  ChevronsRight,
  MapPin,
  Sun,
  CloudSun,
  Cloud,
  CloudRain,
  CloudLightning,
  CloudFog,
  Snowflake,
  X,
  Check,
  Pause,
  Camera,
  RotateCcw,
  Crosshair,
  ArrowUp,
  ArrowDown,
  Play,
} from "lucide";
import {
  s,
  ready,
  save,
  modes,
  descriptions,
  maps,
  cars,
  skies,
  time,
} from "./data";
import { keys, enable, calibrate } from "./input";
import { sound, mute } from "./audio";
import type { Race } from "./race";
const main = document.querySelector("main")!,
  icons = {
    Flag,
    Settings,
    Trophy,
    CarFront,
    Volume2,
    VolumeX,
    Maximize,
    Minimize,
    ChevronLeft,
    ChevronRight,
    ChevronsRight,
    MapPin,
    Sun,
    CloudSun,
    Cloud,
    CloudRain,
    CloudLightning,
    CloudFog,
    Snowflake,
    X,
    Check,
    Pause,
    Camera,
    RotateCcw,
    Crosshair,
    ArrowUp,
    ArrowDown,
    Play,
  };
const icon = (name: string) => '<i data-lucide="' + name + '"></i>';
const refresh = () => createIcons({ icons });
let panel = "",
  race: Race | undefined,
  garage: (() => void) | undefined,
  generation = 0,
  warning = "";
const skyIcon = () =>
  [
    "Sun",
    "CloudSun",
    "Cloud",
    "CloudRain",
    "CloudRain",
    "CloudLightning",
    "CloudFog",
    "Snowflake",
    "Snowflake",
  ][s.weather];
const button = (action: string, content: string, cls = "", label = action) =>
  `<button class="${cls}" data-action="${action}" aria-label="${label}">${content}</button>`;
const round = (action: string, i: string) => button(action, icon(i), "round");
const tile = (
  a: string,
  i: string,
  title: string,
  value: string,
  img: string,
) =>
  button(
    a,
    `<span>${icon(i)}${title}</span><strong>${value}</strong>${icon("ChevronRight")}<b style="background-image:url(./${img}.webp)"></b>`,
    "tile " + a,
  );
function home() {
  panel = "";
  garage?.();
  garage = undefined;
  generation++;
  main.className = "home";
  main.innerHTML = `<header><div class="logo"><i></i><i></i><i></i>APEX</div><nav>${["Play", "Garage", "Records", "Settings"].map((a, i) => button(a, icon(["Flag", "CarFront", "Trophy", "Settings"][i]) + a)).join("")}</nav><aside>${round("Sound", s.sound ? "Volume2" : "VolumeX")}${document.fullscreenEnabled ? round("Fullscreen", document.fullscreenElement ? "Minimize" : "Maximize") : ""}</aside></header>
 <section><small>${icon("Flag")} Game Mode</small><h1>${modes[s.mode]}</h1><p>${descriptions[s.mode]}</p>
 <div class="pager">${round("Previous", "ChevronLeft")}${modes.map((name, i) => button("mode" + i, "", i === s.mode ? "dot active" : "dot", name)).join("")}${round("Next", "ChevronRight")}</div></section>
 <footer>${tile("Map", "MapPin", "Location", maps[s.map], "card" + s.map)}${tile("Vehicle", "CarFront", "Vehicle", cars[s.car].name, ["hero", "card2", "card3"][s.car])}${tile("Weather", skyIcon(), "Conditions", skies[s.weather] + " · " + String(s.hour).padStart(2, "0") + ":00", "hero")}${button("Start", "Start " + (s.mode === 0 || s.mode === 3 ? "Race" : "Drive") + icon("ChevronsRight"), "primary")}</footer>`;
  refresh();
}
type Key = keyof typeof s;
function row(
  label: string,
  key: Key,
  items: string[] = ["Off", "On"],
  value: any = s[key],
) {
  const selected = typeof value === "string" ? items.indexOf(value) : +value;
  return `<label>${label}<select data-key="${key}">${items.map((x, i) => `<option value="${i}" ${i === selected ? "selected" : ""}>${x}</option>`).join("")}</select></label>`;
}
const range = (
  label: string,
  key: Key,
  min: number,
  max: number,
  step: number,
) =>
  `<label>${label}<input type="range" data-key="${key}" min="${min}" max="${max}" step="${step}" value="${s[key]}"></label>`;
const drives = ["FWD", "RWD", "AWD"];
function dialog(name: string) {
  const old = document.querySelector(".overlay"),
    scroll = old?.querySelector("article")?.scrollTop || 0;
  old?.remove();
  garage?.();
  garage = undefined;
  panel = name;
  generation++;
  const c = cars[s.car];
  let body = "";
  if (name === "Map")
    body = maps
      .map((v, i) =>
        button(
          "map" + i,
          `<img src="./card${i}.webp"><div>${v} ${s.map === i ? icon("Check") : ""}</div>`,
          "option",
        ),
      )
      .join("");
  if (name === "Weather" && race) {
    s.weather = race.weather.type;
    s.hour = Math.floor(race.weather.hour);
  }
  if (name === "Weather")
    body =
      row("Weather", "weather", skies) +
      row(
        "Time of day",
        "hour",
        Array.from(
          { length: 24 },
          (_, i) => String(i).padStart(2, "0") + ":00",
        ),
      ) +
      row("Weather changes", "dynamic") +
      row("Time progression", "cycle", ["Fixed", "180×"]) +
      "<p>Endurance always advances time and weather.</p>";
  if (name === "Garage")
    body =
      `<div class="picker">${round("PrevCar", "ChevronLeft")}${c.name}${round("NextCar", "ChevronRight")}</div><div class="stats">${c.hp} HP &nbsp; / &nbsp; ${c.kg} KG &nbsp; / &nbsp; ${s.drive[s.car]}</div><label>Paint<input type=color value="${s.colors[s.car]}" data-key="colors"></label>` +
      row("Wheels", "wheels", ["Split", "Track", "Alloy"], s.wheels[s.car]) +
      row("Drivetrain", "drive", drives, s.drive[s.car]) +
      row("Transmission", "manual", ["Automatic", "Manual"]) +
      row("ABS", "abs") +
      row("Traction control", "tc") +
      row("Stability control", "esc");
  if (name === "Records")
    body = maps
      .map(
        (m, i) =>
          `<h3>${m}</h3>${cars.map((c, j) => `<label>${c.name}<b>${time(s.records[i + "-" + j]?.best)}</b></label>`).join("")}<label>Best drift<b>${s.drift[i]} pts</b></label>`,
      )
      .join("");
  if (name === "Settings")
    body =
      row("AI difficulty", "level", ["Easy", "Sport", "Expert"]) +
      row("Graphics", "quality", [
        "Automatic",
        "Low",
        "Medium",
        "High",
        "Ultra",
      ]) +
      row("Show FPS", "fps") +
      row("Audio", "sound") +
      "<h3>Controls</h3>" +
      row("Touch buttons", "touch", ["Auto", "Always"]) +
      button(
        "Tilt",
        s.tilt ? "Disable tilt steering" : "Enable tilt steering",
        "sub",
      ) +
      (s.tilt ? button("Center", "Calibrate neutral", "sub") : "") +
      `<p>${warning || "Hold your phone in driving position. Landscape recommended."}</p>` +
      range("Tilt sensitivity", "sensitivity", 0.5, 2, 0.1) +
      range("Dead zone", "dead", 0, 12, 1) +
      "<p>WASD or arrows to drive · Hold brake to reverse in automatic · Space handbrake · Q/E shift · C camera · R reset · L lights · Esc pause</p><p>Gamepad · Left stick, triggers, A handbrake, bumpers shift, Y camera, X reset, Start pause</p>";
  if (name === "Paused" || name === "Finished")
    body =
      (name === "Paused"
        ? button("Resume", "Resume", "primary") +
          button("Weather", "Conditions", "sub") +
          button("Settings", "Settings", "sub")
        : race!.result + button("Replay", "Watch replay", "primary")) +
      button("Restart", "Restart", "sub") +
      button("Exit", "Main menu", "sub");
  main.insertAdjacentHTML(
    "beforeend",
    `<div class="overlay ${name}"><article><div class="heading"><h2>${name}</h2>${name === "Finished" ? "" : round("Close", "X")}</div>${body}${["Map", "Paused", "Finished"].includes(name) ? "" : button("Close", "Done", "primary")}</article></div>`,
  );
  main.querySelector("article")!.scrollTop = scroll;
  refresh();
  if (name === "Garage") {
    const g = generation;
    import("./render").then((m) => {
      if (g === generation) garage = m.preview();
    });
  }
}
main.onchange = (e) => {
  const el = e.target as HTMLInputElement,
    key = el.dataset.key as Key,
    n = +el.value;
  if (key === "colors") s.colors[s.car] = el.value;
  else if (key === "wheels") s.wheels[s.car] = n;
  else if (key === "drive") s.drive[s.car] = drives[n];
  else (s as any)[key] = typeof s[key] === "boolean" ? !!n : n;
  if (race && key === "weather") race.weather.type = n;
  if (race && key === "hour") race.weather.hour = n;
  if (race && key === "touch")
    main.classList.toggle("mobile", s.touch || navigator.maxTouchPoints > 0);
  save();
  if (panel === "Garage") dialog(panel);
};
function close() {
  if (!race) home();
  else if (panel === "Paused") resume();
  else if (panel !== "Finished") dialog("Paused");
}
function resume() {
  panel = "";
  main.querySelector(".overlay")?.remove();
  race!.paused = false;
  sound();
}
function pause() {
  if (race && !panel && !race.result) {
    keys.clear();
    main.querySelectorAll(".held").forEach((el) => el.classList.remove("held"));
    race.paused = true;
    mute();
    dialog("Paused");
  }
}
async function action(a: string) {
  if (a === "Close") close();
  else if (a === "Resume") resume();
  else if (a === "Replay" && race) {
    panel = "";
    main.querySelector(".overlay")?.remove();
    race.replay(() => dialog("Finished"));
  } else if (a === "Pause" && race?.result) {
    race.endReplay();
  } else if (a === "Pause") pause();
  else if (a === "Exit") {
    race?.dispose();
    race = undefined;
    mute();
    home();
  } else if (a === "Start" || a === "Restart") await start();
  else if (a === "Center") {
    if (!s.tilt && race) {
      const success = await enable();
      race.say(success ? "Tilt enabled" : "Touch steering");
      return;
    }
    calibrate();
    if (race) race.say("Centered");
    warning = "Neutral will use your next sensor reading.";
    if (panel) dialog(panel);
  } else if (a === "Tilt") {
    if (s.tilt) {
      s.tilt = false;
      warning = "";
    } else
      warning = (await enable())
        ? "Tilt enabled. Hold still to center."
        : "Motion unavailable. Use touch steering on this device.";
    dialog(panel);
  } else if (a === "Sound") {
    s.sound = !s.sound;
    home();
  } else if (a === "Fullscreen") {
    await (document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen());
    home();
  } else if (["Next", "Previous"].includes(a) || a.startsWith("mode")) {
    s.mode = a.startsWith("mode")
      ? +a[4]
      : (s.mode + (a === "Next" ? 1 : 4)) % 5;
    home();
  } else if (a.startsWith("map")) {
    s.map = +a[3];
    s.hour = s.map ? 23 : 17;
    s.weather = s.map ? 3 : 0;
    home();
  } else if (a === "PrevCar" || a === "NextCar") {
    s.car = (s.car + (a === "NextCar" ? 1 : 2)) % 3;
    dialog("Garage");
  } else if (a === "Play") home();
  else if (race && ["Camera", "Reset", "Up", "Down", "Lights"].includes(a))
    race.command(a);
  else dialog(a === "Vehicle" ? "Garage" : a);
  save();
}
main.onclick = (e) => {
  const a = (e.target as Element).closest("button")?.dataset.action;
  if (a) action(a);
};
const shortcuts: Record<string, string> = {
  KeyC: "Camera",
  KeyR: "Reset",
  KeyE: "Up",
  KeyQ: "Down",
  KeyL: "Lights",
};
window.onkeydown = (e) => {
  if (e.repeat || panel === "loading") return;
  if (e.code === "Escape" && race?.result) {
    race.endReplay();
    return;
  }
  if (e.code === "Escape") {
    if (panel) close();
    else pause();
    return;
  }
  if (panel) return;
  if (race) {
    keys.add(e.code);
    if (shortcuts[e.code]) race.command(shortcuts[e.code]);
  } else if (e.code === "ArrowLeft" || e.code === "ArrowRight")
    action(e.code === "ArrowLeft" ? "Previous" : "Next");
  else if (e.code === "Enter" && document.activeElement === document.body)
    action("Start");
};
window.onkeyup = (e) => keys.delete(e.code);
window.onblur = () => {
  keys.clear();
  pause();
};
document.onvisibilitychange = () => {
  if (document.hidden) pause();
};
const pedal = (code: string, text: string) =>
  `<button data-code="${code}">${text}</button>`;
async function start() {
  sound();
  mute();
  if (s.tilt) void enable();
  panel = "loading";
  race?.dispose();
  race = undefined;
  keys.clear();
  main.className = "loading";
  main.innerHTML =
    "<h2>" + maps[s.map] + '</h2><progress value="10" max="100"></progress>';
  const progress = async (n: number) => {
    main.querySelector("progress")!.value = n;
    await new Promise((r) => setTimeout(r, 26));
  };
  try {
    const m = await import("./race");
    await progress(37);
    await m.init();
    await progress(65);
    race = new m.Race();
    await race.load();
    await progress(92);
    race.draw(0);
    await progress(100);
    main.className = "racing";
    if (s.touch || navigator.maxTouchPoints) main.classList.add("mobile");
    main.innerHTML = `<div id="hud"></div><canvas id="mini" width="190" height="190"></canvas><canvas id="rain"></canvas><div id="message"></div><div class="tools">${round("Pause", "Pause")}${round("Camera", "Camera")}${round("Reset", "RotateCcw")}${round("Lights", "Sun")}${round("Center", "Crosshair")}</div><div class="touch left">${pedal("KeyA", icon("ChevronLeft"))}${pedal("KeyD", icon("ChevronRight"))}</div><div class="touch right">${s.manual ? round("Down", "ArrowDown") + round("Up", "ArrowUp") : ""}${pedal("Space", "E-BRK")}${pedal("KeyS", "Brake")}${pedal("KeyW", "Gas")}</div>`;
    refresh();
    panel = "";
    main.querySelectorAll<HTMLElement>("[data-code]").forEach((el) => {
      const code = el.dataset.code!;
      el.onpointerdown = (e) => {
        e.preventDefault();
        el.setPointerCapture(e.pointerId);
        keys.add(code);
        el.classList.add("held");
      };
      el.onlostpointercapture =
        el.onpointercancel =
        el.onpointerup =
          () => {
            keys.delete(code);
            el.classList.remove("held");
          };
    });
    race.run(() => {
      mute();
      dialog("Finished");
    }, pause);
  } catch (e) {
    console.error(e);
    main.innerHTML =
      "<p>Unable to load the race. Check WebGL 2 support.</p>" +
      button("Exit", "Back", "sub");
  }
}
ready.then(home);
