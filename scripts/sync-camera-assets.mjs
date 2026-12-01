import { mkdir, copyFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const destination = path.join(root, 'public', 'mediapipe');
await mkdir(destination, { recursive: true });
for (const file of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm', 'vision_wasm_nosimd_internal.js', 'vision_wasm_nosimd_internal.wasm']) {
  await copyFile(path.join(root, 'node_modules', '@mediapipe', 'tasks-vision', 'wasm', file), path.join(destination, file));
}
console.log('Local camera runtime assets synced from the installed @mediapipe/tasks-vision package.');
