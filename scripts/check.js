import { access, readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const root = path.resolve('extension');
const manifest = JSON.parse(await readFile(path.join(root, 'manifest.json'), 'utf8'));
const scripts = [...manifest.content_scripts.flatMap((entry) => entry.js), manifest.action.default_popup.replace(/\.html$/, '.js')];

for (const relative of scripts) {
  await access(path.join(root, relative));
  const result = spawnSync(process.execPath, ['--check', path.join(root, relative)], { stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

for (const icon of Object.values(manifest.icons)) {
  await access(path.join(root, icon));
}

console.log('Extension syntax, manifest references, and icons are valid.');
