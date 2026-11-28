/**
 * PWA Icon Generator
 * Creates placeholder gradient circle icons for the noise masker PWA
 *
 * Run with: node scripts/generate-icons.mjs
 *
 * This script creates:
 * - public/icons/icon-192.png (192x192)
 * - public/icons/icon-512.png (512x512)
 * - public/icons/apple-touch-icon.png (180x180)
 */

import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { createHash } from 'crypto';
import { deflateSync } from 'zlib';

const __dirname = dirname(fileURLToPath(import.meta.url));
const publicDir = join(__dirname, '..', 'public', 'icons');

// Ensure icons directory exists
if (!existsSync(publicDir)) {
  mkdirSync(publicDir, { recursive: true });
}

/**
 * Create a radial gradient disc icon
 * Cyan to violet gradient matching the app's liquid glass theme
 */
function createGradientIcon(size) {
  const pixels = new Uint8ClampedArray(size * size * 4);

  const centerX = size / 2;
  const centerY = size / 2;
  const radius = size / 2 - 2; // Small padding

  // Colors (RGBA)
  const cyan = [0, 212, 255, 255];      // #00D4FF
  const violet = [139, 92, 246, 255];   // #8B5CF6
  const obsidian = [5, 7, 10, 255];     // #05070A

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;

      // Distance from center
      const dx = x - centerX;
      const dy = y - centerY;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist <= radius) {
        // Inside circle - apply gradient
        // Use angle for gradient direction (diagonal)
        const angle = Math.atan2(dy, dx);
        const normalizedAngle = (angle + Math.PI) / (2 * Math.PI); // 0 to 1

        // Also factor in distance for radial gradient effect
        const normalizedDist = dist / radius;

        // Mix colors based on position
        const gradientPos = normalizedAngle * 0.7 + normalizedDist * 0.3;
        const t = Math.max(0, Math.min(1, gradientPos));

        // Interpolate between cyan and violet
        pixels[idx] = Math.round(cyan[0] + (violet[0] - cyan[0]) * t);
        pixels[idx + 1] = Math.round(cyan[1] + (violet[1] - cyan[1]) * t);
        pixels[idx + 2] = Math.round(cyan[2] + (violet[2] - cyan[2]) * t);
        pixels[idx + 3] = 255;

        // Add subtle vignette at edges
        const vignette = Math.pow(1 - normalizedDist, 0.5);
        pixels[idx] = Math.round(pixels[idx] * (0.7 + 0.3 * vignette));
        pixels[idx + 1] = Math.round(pixels[idx + 1] * (0.7 + 0.3 * vignette));
        pixels[idx + 2] = Math.round(pixels[idx + 2] * (0.7 + 0.3 * vignette));
      } else {
        // Outside circle - obsidian background
        pixels[idx] = obsidian[0];
        pixels[idx + 1] = obsidian[1];
        pixels[idx + 2] = obsidian[2];
        pixels[idx + 3] = obsidian[3];
      }
    }
  }

  return pixels;
}

/**
 * Write a PNG file (minimal implementation without external dependencies)
 */
function writePNG(filepath, pixels, width, height) {
  // PNG signature
  const signature = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);

  // IHDR chunk
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);      // Width
  ihdrData.writeUInt32BE(height, 4);     // Height
  ihdrData.writeUInt8(8, 8);             // Bit depth (8 bits per channel)
  ihdrData.writeUInt8(6, 9);             // Color type (RGBA)
  ihdrData.writeUInt8(0, 10);            // Compression method
  ihdrData.writeUInt8(0, 11);            // Filter method
  ihdrData.writeUInt8(0, 12);            // Interlace method

  const ihdrChunk = createChunk('IHDR', ihdrData);

  // IDAT chunk (image data)
  // Add filter byte (0 = None) at the start of each row
  const rawData = Buffer.alloc(height * (1 + width * 4));
  let rawIdx = 0;

  for (let y = 0; y < height; y++) {
    rawData[rawIdx++] = 0; // Filter type: None
    for (let x = 0; x < width; x++) {
      const pixelIdx = (y * width + x) * 4;
      rawData[rawIdx++] = pixels[pixelIdx];     // R
      rawData[rawIdx++] = pixels[pixelIdx + 1]; // G
      rawData[rawIdx++] = pixels[pixelIdx + 2]; // B
      rawData[rawIdx++] = pixels[pixelIdx + 3]; // A
    }
  }

  const compressed = deflateSync(rawData, { level: 9 });
  const idatChunk = createChunk('IDAT', compressed);

  // IEND chunk
  const iendChunk = createChunk('IEND', Buffer.alloc(0));

  // Combine all chunks
  const png = Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);

  writeFileSync(filepath, png);
  console.log(`Created: ${filepath}`);
}

/**
 * Create a PNG chunk with CRC
 */
function createChunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);

  const typeBuffer = Buffer.from(type, 'ascii');
  const crcData = Buffer.concat([typeBuffer, data]);
  const crc = crc32(crcData);

  const crcBuffer = Buffer.alloc(4);
  crcBuffer.writeUInt32BE(crc >>> 0, 0);

  return Buffer.concat([length, typeBuffer, data, crcBuffer]);
}

/**
 * Calculate CRC32 for PNG chunks
 */
function crc32(data) {
  let crc = 0xFFFFFFFF;

  // Build CRC table
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c;
  }

  // Calculate CRC
  for (let i = 0; i < data.length; i++) {
    crc = table[(crc ^ data[i]) & 0xFF] ^ (crc >>> 8);
  }

  return crc ^ 0xFFFFFFFF;
}

// Generate icons
console.log('Generating PWA icons...\n');

const sizes = [
  { name: 'icon-192.png', size: 192 },
  { name: 'icon-512.png', size: 512 },
  { name: 'apple-touch-icon.png', size: 180 },
];

for (const { name, size } of sizes) {
  const pixels = createGradientIcon(size);
  const filepath = join(publicDir, name);
  writePNG(filepath, pixels, size, size);
}

console.log('\n✓ Icons generated successfully!');
