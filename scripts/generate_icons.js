import { PNG } from 'pngjs';
import fs from 'node:fs';
import path from 'node:path';

const outDir = path.resolve('extension/icons');
fs.mkdirSync(outDir, { recursive: true });

function renderIcon(size) {
  const png = new PNG({ width: size, height: size });
  const cornerRadius = size * 0.22;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (size * y + x) << 2;

      // Rounded corner distance
      let alpha = 255;
      const cornerX = x < cornerRadius ? cornerRadius - x : x > size - 1 - cornerRadius ? x - (size - 1 - cornerRadius) : 0;
      const cornerY = y < cornerRadius ? cornerRadius - y : y > size - 1 - cornerRadius ? y - (size - 1 - cornerRadius) : 0;
      if (cornerX > 0 && cornerY > 0) {
        const dist = Math.hypot(cornerX, cornerY);
        if (dist > cornerRadius) {
          alpha = Math.max(0, Math.min(255, Math.round((1 - (dist - cornerRadius)) * 255)));
        }
      }

      if (alpha === 0) {
        png.data[idx] = 0;
        png.data[idx + 1] = 0;
        png.data[idx + 2] = 0;
        png.data[idx + 3] = 0;
        continue;
      }

      // Linear gradient: cyan #22d3ee (34, 211, 238) to royal blue #2563eb (37, 99, 235)
      const t = (x + y) / (size * 2);
      let r = Math.round(34 * (1 - t) + 37 * t);
      let g = Math.round(211 * (1 - t) + 99 * t);
      let b = Math.round(238 * (1 - t) + 235 * t);

      // Stylized "П" black arch mark
      // Center box: from x ~ 0.28 to 0.72, y ~ 0.26 to 0.74
      const left = size * 0.28;
      const right = size * 0.72;
      const top = size * 0.26;
      const bottom = size * 0.74;
      const legWidth = size * 0.14;
      const topHeight = size * 0.15;

      const inArchOuter = x >= left && x <= right && y >= top && y <= bottom;
      const inArchHole = x > left + legWidth && x < right - legWidth && y > top + topHeight;

      if (inArchOuter && !inArchHole) {
        // Black / deep navy arch #070d18
        r = 7;
        g = 13;
        b = 24;
      }

      png.data[idx] = r;
      png.data[idx + 1] = g;
      png.data[idx + 2] = b;
      png.data[idx + 3] = alpha;
    }
  }

  return PNG.sync.write(png);
}

for (const size of [16, 48, 128]) {
  const buf = renderIcon(size);
  fs.writeFileSync(path.join(outDir, `icon${size}.png`), buf);
  console.log(`Generated icon${size}.png (${buf.length} bytes)`);
}
