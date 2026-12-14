import { defineConfig } from "vite";
export default defineConfig({
  base: "./",
  optimizeDeps: {
    include: [
      "three",
      "three/examples/jsm/loaders/GLTFLoader.js",
      "three/examples/jsm/loaders/DRACOLoader.js",
      "three/examples/jsm/loaders/KTX2Loader.js",
      "three/examples/jsm/environments/RoomEnvironment.js",
      "@dimforge/rapier3d-compat",
    ],
  },
});
