import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";
import type { WebGLRenderer } from "three";
import { SRGBColorSpace } from "three";
export async function assets(renderer: WebGLRenderer, city: boolean) {
  const draco = new DRACOLoader().setDecoderPath("./lib/").setWorkerLimit(1);
  const ktx = new KTX2Loader()
    .setTranscoderPath("./lib/")
    .setWorkerLimit(1)
    .detectSupport(renderer);
  try {
    const [cars, pine] = await Promise.all([
      new GLTFLoader().setDRACOLoader(draco).loadAsync("./grid.glb"),
      city ? undefined : ktx.loadAsync("./pine.ktx2"),
    ]);
    if (pine) pine.colorSpace = SRGBColorSpace;
    return { cars: cars.scene, pine };
  } finally {
    draco.dispose();
    ktx.dispose();
  }
}
