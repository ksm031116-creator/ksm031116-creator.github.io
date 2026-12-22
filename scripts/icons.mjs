// Regenerate from the vector master with `node scripts/icons.mjs`.
import { readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const dir = new URL('../public/', import.meta.url);
const svg = await readFile(new URL('favicon.svg', dir));
const render = size => sharp(svg, { density: 576 }).resize(size, size);
const touch = await render(180).flatten({ background: '#161616' }).png().toBuffer();
await writeFile(new URL('apple-touch-icon.png', dir), touch);

// ICO header, directory, then one lossless PNG per tab size.
const sizes = [16, 32, 48];
const images = await Promise.all(sizes.map(size => render(size).png().toBuffer()));
const directory = Buffer.alloc(6 + sizes.length * 16);
directory.writeUInt16LE(1, 2);
directory.writeUInt16LE(sizes.length, 4);
let offset = directory.length;
for (const [i, image] of images.entries()) {
  const entry = 6 + 16 * i;
  directory[entry] = directory[entry + 1] = sizes[i];
  directory.writeUInt16LE(1, entry + 4);
  directory.writeUInt16LE(32, entry + 6);
  directory.writeUInt32LE(image.length, entry + 8);
  directory.writeUInt32LE(offset, entry + 12);
  offset += image.length;
}
await writeFile(new URL('favicon.ico', dir), Buffer.concat([directory, ...images]));
