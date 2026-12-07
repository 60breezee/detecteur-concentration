import sharp from 'sharp';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const publicDir = join(__dirname, '..', 'public');

const baseSvg = readFileSync(join(publicDir, 'icon-base.svg'));
const maskableSvg = readFileSync(join(publicDir, 'icon-base-maskable.svg'));

const sizes = [
  { size: 180, name: 'apple-touch-icon.png', svg: baseSvg },
  { size: 192, name: 'icon-192.png', svg: baseSvg },
  { size: 512, name: 'icon-512.png', svg: baseSvg },
  { size: 192, name: 'icon-192-maskable.png', svg: maskableSvg },
  { size: 512, name: 'icon-512-maskable.png', svg: maskableSvg },
];

async function generateIcons() {
  for (const { size, name, svg } of sizes) {
    await sharp(svg)
      .resize(size, size)
      .png()
      .toFile(join(publicDir, name));
    console.log(`✓ Generated ${name} (${size}×${size})`);
  }
}

generateIcons().catch(console.error);
