// Shrinks the Blender exports. Run after each export: npm run models
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { statSync } from 'node:fs';

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });

// Only meshopt: flatten, join or prune could remove the CAM_, HS_ and Door_ names.
for (const name of ['exterior', 'interior', 'repair', 'people']) {
  const file = new URL(`./public/models/${name}.glb`, import.meta.url).pathname.replace(/^\/([A-Z]:)/i, '$1');
  const path = decodeURIComponent(file);
  const before = statSync(path).size;
  const doc = await io.read(path);
  if (doc.getRoot().listExtensionsUsed().some((e) => e.extensionName === 'EXT_meshopt_compression')) continue;
  await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  await io.write(path, doc);
  console.log(`${name}: ${Math.round(before / 1024)} KB -> ${Math.round(statSync(path).size / 1024)} KB`);
}
