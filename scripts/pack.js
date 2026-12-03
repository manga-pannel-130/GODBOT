import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import JSZip from 'jszip';

const sourceDir = path.resolve('extension');
const outputDir = path.resolve('dist');
const zip = new JSZip();

async function addDirectory(directory, relative = '') {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const absolute = path.join(directory, entry.name);
    const name = path.posix.join(relative, entry.name);
    if (entry.isDirectory()) await addDirectory(absolute, name);
    else zip.file(name, await readFile(absolute));
  }
}

await addDirectory(sourceDir);
await mkdir(outputDir, { recursive: true });
const output = path.join(outputDir, 'paperio-pilot-chrome-extension.zip');
await writeFile(output, await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE', compressionOptions: { level: 9 } }));
console.log(`Created ${output}`);
