import { car } from "./src/car";
import { Mesh } from "three";
import { Document, NodeIO } from "@gltf-transform/core";
import { draco } from "@gltf-transform/functions";
import { KHRDracoMeshCompression } from "@gltf-transform/extensions";
import draco3d from "draco3dgltf";
const io = new NodeIO()
  .registerExtensions([KHRDracoMeshCompression])
  .registerDependencies({
    "draco3d.encoder": await draco3d.createEncoderModule(),
  });
const doc = new Document(),
  scene = doc.createScene(),
  buffer = doc.createBuffer();
for (let id = 0; id < 3; id++) {
  const { group } = car(id, false);
  group.updateMatrixWorld();
  const pos = [],
    norm = [],
    colors = [],
    indices = [];
  group.traverse((m) => {
    if (!(m instanceof Mesh)) return;
    const g = m.geometry.clone().applyMatrix4(m.matrixWorld),
      offset = pos.length / 3;
    pos.push(...g.attributes.position.array);
    norm.push(...g.attributes.normal.array);
    for (let i = 0; i < g.attributes.position.count; i++)
      colors.push(...m.material.color.toArray());
    for (let i = 0; i < g.index.count; i++)
      indices.push(offset + g.index.getX(i));
  });
  const attr = (a) =>
    doc
      .createAccessor()
      .setType("VEC3")
      .setArray(new Float32Array(a))
      .setBuffer(buffer);
  const primitive = doc
    .createPrimitive()
    .setAttribute("POSITION", attr(pos))
    .setAttribute("NORMAL", attr(norm))
    .setAttribute("COLOR_0", attr(colors))
    .setIndices(
      doc
        .createAccessor()
        .setType("SCALAR")
        .setArray(new Uint16Array(indices))
        .setBuffer(buffer),
    )
    .setMaterial(
      doc
        .createMaterial()
        .setDoubleSided(true)
        .setMetallicFactor(0.36)
        .setRoughnessFactor(0.33),
    );
  scene.addChild(
    doc
      .createNode("lod" + id)
      .setMesh(doc.createMesh().addPrimitive(primitive)),
  );
}
await doc.transform(draco());
await io.write("public/grid.glb", doc);
