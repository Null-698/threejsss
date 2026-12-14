# Apex Racing

[Play Apex Racing](https://null-698.github.io/threejsss/)

A single-player Babylon.js racing game. The races and garage are rendered in WebGL 2. The cover and selection thumbnails are menu art.

## Play on a phone

Open the HTTPS site directly in current Safari or Chrome. Landscape is recommended. Allow the first race to load the physics and graphics modules. Use the arrows on the left and the pedals on the right. Hold Brake after stopping to reverse in automatic. E-BRK applies the rear handbrake. Manual shifting buttons appear when Manual is selected in Garage.

For tilt, hold the phone in a relaxed driving position, open Settings and tap Enable tilt steering. Approve motion access on iOS. Hold still for the next reading. The crosshair in a race enables tilt or recalibrates the center. Rotate the phone and allow the screen to change orientation before recalibrating. The sensor reads phone roll relative to gravity, so keep the display angled up toward your face. Touch steering overrides tilt. Use Settings to tune the dead zone and sensitivity or disable tilt. If no readings arrive, use touch steering and check browser and OS sensor permissions. Sensor access generally needs a top-level HTTPS origin.

The sun button cycles automatic headlights, low beams and high beams. Pause to change settings or weather, restart or exit. Lower Graphics if the device gets warm. Progress is stored locally in IndexedDB per origin. Private browsing, clearing site data or moving to another host can remove access to records.

## Modes

* Quick Race runs one lap against four opponents.
* Time Trial repeats laps until you exit. Best laps and ghost samples are saved per track and car. The ghost appears on subsequent laps.
* Free Roam removes timing, checkpoints from the HUD and opponents. It uses the same bounded circuit.
* Endurance runs three laps with moving time and weather.
* Drift Mode awards points for sustained controlled slides during one lap. Disabling stability and traction control in Garage makes slides easier.
* Finished races offer a trackside replay of the last 15 seconds. Use pause to stop it.

The cyan minimap marker is the next checkpoint. Follow the course in order. Selecting a map applies its default hour and weather, so adjust Conditions after selecting the map.

## Desktop

WASD or arrows drive, Space applies the handbrake, Q/E shift, R resets to the road, C cycles cameras, L cycles lights and Escape pauses. A standard gamepad uses the left stick, triggers, A, bumpers, X, Y and Start. Menus use mouse or touch.

## Development

Use Node.js 22.12+ or 24 and npm. Run these commands in the project directory.

```sh
npm ci
npm run dev
```

Open http://localhost:3000 on that machine. For phone motion testing use an HTTPS deployment. Run npm test for dry and reduced-grip AI laps and mode progression. With a server running on port 3000 and Chromium installed at /usr/bin/chromium, run npm run mobile and npm run restart for browser smoke tests. The former uses Chromium touch emulation. The latter runs a snowy cockpit restart. Neither benchmarks a phone.

## Build and deploy

```sh
npm run build
```

GitHub Pages serves the root of the gh-pages branch. The docs directory on main is a copy of the published build. To publish changes from a clean, up-to-date main branch, commit your source changes, then run the commands below. The last command updates the site with the exact committed docs tree.

```sh
npm run pages
git add docs
git commit -m "Build the updated game"
git push origin main
git fetch origin gh-pages
release=$(git commit-tree HEAD:docs -p origin/gh-pages -m "Publish $(git rev-parse --short HEAD)")
git push origin "$release:refs/heads/gh-pages"
```

For other hosts upload the contents of dist to a static HTTPS directory. Preserve the relative paths and use a trailing slash on the directory URL. Set GAME_URL to the deployed URL when running the browser tests.

Serve WASM as application/wasm, JS as JavaScript and CSS as text/css. Enable Brotli or gzip, particularly for the lazy-loaded Rapier module. If using a content security policy allow same-origin scripts, WASM compilation. Permit accelerometer and gyroscope for self. Revalidate index.html on updates. To inspect the built version locally stop the dev server and run npm run preview.

## Architecture and limits

* src/physics.ts runs Rapier at 100 Hz with planar rigid-body collisions, per-wheel forces, spring/damper load transfer and road grade. Road elevation and pitch are projected from the track spline. It does not solve wheel contact against a 3D terrain mesh, jumps or rollovers. Car specifications and tire curves are fictional.
* src/track.ts and src/world.ts generate two closed circuits. Chunks are built locally at load and culled during driving. src/assets.ts creates the Babylon.js engine and materials. src/mesh.ts and src/car.ts build indexed body panels, glass, trim and rotating wheels at runtime. src/render.ts handles interpolation, adaptive rendering, cameras, the rear-view render target, tire marks and spray.
* src/weather.ts, src/surface.ts and src/audio.ts handle weather, GLSL shading and synthesized audio. The asphalt, grass and cliffs use CC0 surface textures. The distant peaks use a panoramic sky texture beyond the 3D foothills. The glass and paint use environment maps, Fresnel reflections and a GGX highlight. Reflections, contact shadows, water effects, road blur and haze are approximations. High and Ultra enable a live cockpit rear view. Automatic can lower detail and render resolution.
* src/race.ts coordinates drivers, laps, HUD and replay. src/input.ts handles sensors, keyboard and controllers. src/main.ts manages menus and touch controls. src/data.ts holds configuration and records.
* Frame-rate targets, sensor calibration and compatibility across iOS and Android hardware require on-device validation. Start with Automatic or Low on older devices.

Third-party licenses and asset credits are included under public/licenses.
