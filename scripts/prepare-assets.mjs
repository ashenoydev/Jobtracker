#!/usr/bin/env node

/**
 * prepare-assets.mjs
 * Generates all PWA icons, favicons, and avatar assets from source images.
 *
 * Usage: npm run assets
 *
 * Source images (in Images/ directory):
 *   - superset.jpeg  → logo / PWA icons / favicon
 *   - adithya.jpeg   → avatar
 *   - uzair.jpeg     → avatar
 *
 * Output (in public/ directory):
 *   - icons/icon-192.png, icon-512.png
 *   - icons/maskable-512.png
 *   - icons/apple-touch-icon.png
 *   - icons/notification-badge.png
 *   - favicon.png, favicon.ico
 *   - avatars/adithya.webp, avatars/adithya-64.webp
 *   - avatars/uzair.webp, avatars/uzair-64.webp
 */

import sharp from 'sharp';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const IMAGES = path.join(ROOT, 'Images');
const PUBLIC = path.join(ROOT, 'public');

// Ensure output directories exist
await fs.mkdir(path.join(PUBLIC, 'icons'), { recursive: true });
await fs.mkdir(path.join(PUBLIC, 'avatars'), { recursive: true });

console.log('🎨 SS Jobtracker Asset Pipeline\n');

// ─── 1. Logo / PWA Icons from logo.png ──────────────────────────────────────────

const logoFile = (await fs.stat(path.join(ROOT, 'logo.png')).catch(() => null))
  ? path.join(ROOT, 'logo.png')
  : path.join(IMAGES, 'logo.png');
const logoBuf = await fs.readFile(logoFile);
const logoMeta = await sharp(logoBuf).metadata();

console.log(`📐 Logo source: ${logoMeta.width}x${logoMeta.height}, ${logoMeta.format}`);

// The logo is 200x200, already square. We need to upscale for 512px icons.
// For crisp results, use Lanczos resampling.

// icon-192.png — standard PWA icon
await sharp(logoBuf)
  .resize(192, 192, { fit: 'cover', position: 'centre' })
  .png()
  .toFile(path.join(PUBLIC, 'icons', 'icon-192.png'));
console.log('  ✅ icons/icon-192.png (192x192)');

// icon-512.png — standard PWA icon (large)
await sharp(logoBuf)
  .resize(512, 512, { fit: 'cover', position: 'centre' })
  .png()
  .toFile(path.join(PUBLIC, 'icons', 'icon-512.png'));
console.log('  ✅ icons/icon-512.png (512x512)');

// maskable-512.png — logo at ~70% on solid background from edge pixels
// Edge pixels are white (255,255,255) based on analysis. The logo's brand color
// is blue-purple (#5b4fed). We'll use white as the background since that's the
// edge color, and the logo graphic will be at 70% centered.
{
  // Sample edge pixels to determine background
  const edgeSample = await sharp(logoBuf)
    .resize(200, 200)
    .raw()
    .toBuffer();

  // Top-left pixel gives us the background color
  const bgR = edgeSample[0];
  const bgG = edgeSample[1];
  const bgB = edgeSample[2];
  console.log(`  🎨 Maskable background from edge: rgb(${bgR},${bgG},${bgB})`);

  // Create a 512x512 canvas with the edge color, then composite the logo at 70%
  const logoScaled = await sharp(logoBuf)
    .resize(358, 358, { fit: 'contain', background: { r: bgR, g: bgG, b: bgB } }) // ~70% of 512
    .png()
    .toBuffer();

  await sharp({
    create: {
      width: 512,
      height: 512,
      channels: 3,
      background: { r: bgR, g: bgG, b: bgB },
    },
  })
    .png()
    .composite([
      {
        input: logoScaled,
        gravity: 'centre',
      },
    ])
    .toFile(path.join(PUBLIC, 'icons', 'maskable-512.png'));
  console.log('  ✅ icons/maskable-512.png (512x512, maskable)');
}

// apple-touch-icon.png — 180x180, opaque (no transparency)
await sharp(logoBuf)
  .resize(180, 180, { fit: 'cover', position: 'centre' })
  .flatten({ background: { r: 255, g: 255, b: 255 } }) // Ensure opaque
  .png()
  .toFile(path.join(PUBLIC, 'icons', 'apple-touch-icon.png'));
console.log('  ✅ icons/apple-touch-icon.png (180x180, opaque)');

// favicon.png — 32x32
await sharp(logoBuf)
  .resize(32, 32, { fit: 'cover', position: 'centre' })
  .png()
  .toFile(path.join(PUBLIC, 'favicon.png'));
console.log('  ✅ favicon.png (32x32)');

// favicon.ico — 32x32 ICO format
// We'll create a simple ICO by wrapping the PNG data
{
  const faviconPng = await sharp(logoBuf)
    .resize(32, 32, { fit: 'cover', position: 'centre' })
    .png()
    .toBuffer();

  // ICO file format: header + directory entry + PNG data
  // Modern ICO files can embed PNG directly
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // Reserved
  header.writeUInt16LE(1, 2); // Type: ICO
  header.writeUInt16LE(1, 4); // Number of images

  const dirEntry = Buffer.alloc(16);
  dirEntry.writeUInt8(32, 0);  // Width
  dirEntry.writeUInt8(32, 1);  // Height
  dirEntry.writeUInt8(0, 2);   // Color palette
  dirEntry.writeUInt8(0, 3);   // Reserved
  dirEntry.writeUInt16LE(1, 4);  // Color planes
  dirEntry.writeUInt16LE(32, 6); // Bits per pixel
  dirEntry.writeUInt32LE(faviconPng.length, 8); // Image size
  dirEntry.writeUInt32LE(22, 12); // Offset (6 header + 16 dir entry)

  const ico = Buffer.concat([header, dirEntry, faviconPng]);
  await fs.writeFile(path.join(PUBLIC, 'favicon.ico'), ico);
  console.log('  ✅ favicon.ico (32x32)');
}

// notification-badge.png — 96x96, white-on-transparent monochrome silhouette
{
  // Convert to greyscale, threshold to get the logo shape, then make it white-on-transparent
  const greyscale = await sharp(logoBuf)
    .resize(96, 96, { fit: 'cover', position: 'centre' })
    .greyscale()
    .raw()
    .toBuffer();

  // Create RGBA buffer: white pixel where logo is dark, transparent where background is white
  const rgba = Buffer.alloc(96 * 96 * 4);
  for (let i = 0; i < 96 * 96; i++) {
    const grey = greyscale[i];
    // Threshold: pixels darker than 200 are considered "logo"
    if (grey < 200) {
      rgba[i * 4] = 255;     // R (white)
      rgba[i * 4 + 1] = 255; // G
      rgba[i * 4 + 2] = 255; // B
      rgba[i * 4 + 3] = 255; // A (opaque)
    } else {
      rgba[i * 4] = 0;       // R
      rgba[i * 4 + 1] = 0;   // G
      rgba[i * 4 + 2] = 0;   // B
      rgba[i * 4 + 3] = 0;   // A (transparent)
    }
  }

  await sharp(rgba, { raw: { width: 96, height: 96, channels: 4 } })
    .png()
    .toFile(path.join(PUBLIC, 'icons', 'notification-badge.png'));
  console.log('  ✅ icons/notification-badge.png (96x96, white-on-transparent)');
}

// ─── 2. Avatars from profile photos ──────────────────────────────────────────

const avatars = [
  { name: 'adithya', file: 'adithya.jpeg' },
  { name: 'uzair', file: 'uzair.jpeg' },
];

for (const { name, file } of avatars) {
  const photoPath = path.join(IMAGES, file);
  const exists = await fs.stat(photoPath).catch(() => null);
  if (!exists) {
    console.log(`\n⏭️  Skipping ${name} (${file} not found in Images/)`);
    continue;
  }
  const photoBuf = await fs.readFile(photoPath);
  const photoMeta = await sharp(photoBuf).metadata();
  console.log(`\n📸 ${name}: ${photoMeta.width}x${photoMeta.height}`);

  // 256x256 — main avatar, face-centered crop using attention strategy
  const avatar256 = await sharp(photoBuf)
    .resize(256, 256, {
      fit: 'cover',
      position: sharp.strategy.attention, // Face-detection-like attention strategy
    })
    .webp({ quality: 80 })
    .toBuffer();

  const size256 = avatar256.length;
  console.log(`  256x256: ${(size256 / 1024).toFixed(1)} KB ${size256 <= 30720 ? '✅' : '⚠️  Over 30KB!'}`);

  // If over 30KB, reduce quality
  if (size256 > 30720) {
    const reduced = await sharp(photoBuf)
      .resize(256, 256, {
        fit: 'cover',
        position: sharp.strategy.attention,
      })
      .webp({ quality: 65 })
      .toBuffer();
    await fs.writeFile(path.join(PUBLIC, 'avatars', `${name}.webp`), reduced);
    console.log(`  Re-encoded at q65: ${(reduced.length / 1024).toFixed(1)} KB`);
  } else {
    await fs.writeFile(path.join(PUBLIC, 'avatars', `${name}.webp`), avatar256);
  }

  // 64x64 — small chip version
  const avatar64 = await sharp(photoBuf)
    .resize(64, 64, {
      fit: 'cover',
      position: sharp.strategy.attention,
    })
    .webp({ quality: 80 })
    .toBuffer();

  await fs.writeFile(path.join(PUBLIC, 'avatars', `${name}-64.webp`), avatar64);
  console.log(`  64x64: ${(avatar64.length / 1024).toFixed(1)} KB ✅`);
}

// ─── Summary ─────────────────────────────────────────────────────────────────

console.log('\n✨ All assets generated successfully!\n');

// List all generated files
const icons = await fs.readdir(path.join(PUBLIC, 'icons'));
const avatarFiles = await fs.readdir(path.join(PUBLIC, 'avatars'));
const rootFiles = (await fs.readdir(PUBLIC)).filter(
  (f) => f.endsWith('.png') || f.endsWith('.ico')
);

console.log('Generated files:');
for (const f of rootFiles) {
  const stat = await fs.stat(path.join(PUBLIC, f));
  console.log(`  public/${f} (${(stat.size / 1024).toFixed(1)} KB)`);
}
for (const f of icons) {
  const stat = await fs.stat(path.join(PUBLIC, 'icons', f));
  console.log(`  public/icons/${f} (${(stat.size / 1024).toFixed(1)} KB)`);
}
for (const f of avatarFiles) {
  const stat = await fs.stat(path.join(PUBLIC, 'avatars', f));
  console.log(`  public/avatars/${f} (${(stat.size / 1024).toFixed(1)} KB)`);
}
