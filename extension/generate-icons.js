const fs = require('fs');
const path = require('path');

// PNG signature
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);

// CRC calculation for PNG chunks
function crc32(data) {
  let crc = 0xFFFFFFFF;
  const table = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c;
  }
  for (let i = 0; i < data.length; i++) {
    crc = table[(crc ^ data[i]) & 0xFF] ^ (crc >>> 8);
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

function createChunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);

  const typeBuffer = Buffer.from(type);
  const crcData = Buffer.concat([typeBuffer, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(crcData), 0);

  return Buffer.concat([length, typeBuffer, data, crc]);
}

function createPNG(width, height, pixelData) {
  // IHDR chunk
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;  // bit depth
  ihdr[9] = 6;  // color type (RGBA)
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  // IDAT chunk (compressed pixel data)
  const zlib = require('zlib');
  const compressed = zlib.deflateSync(pixelData);

  // IEND chunk
  const iend = Buffer.alloc(0);

  return Buffer.concat([
    PNG_SIGNATURE,
    createChunk('IHDR', ihdr),
    createChunk('IDAT', compressed),
    createChunk('IEND', iend)
  ]);
}

function drawW(ctx, size) {
  const pixelData = ctx;
  const w = size;
  const h = size;
  const bgColor = [0x4a, 0x90, 0xd9, 0xFF]; // #4a90d9
  const textColor = [0xFF, 0xFF, 0xFF, 0xFF]; // white

  // Fill background
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      pixelData[idx] = bgColor[0];
      pixelData[idx + 1] = bgColor[1];
      pixelData[idx + 2] = bgColor[2];
      pixelData[idx + 3] = bgColor[3];
    }
  }

  // Draw "W" using simple line segments
  const margin = Math.floor(size * 0.15);
  const innerW = w - margin * 2;
  const innerH = h - margin * 2;

  // W coordinates (relative to margin)
  // Left leg
  const x1 = margin;
  const y1 = margin;
  const x2 = margin + Math.floor(innerW * 0.2);
  const y2 = margin + innerH;
  // Middle left
  const x3 = margin + Math.floor(innerW * 0.4);
  const y3 = margin + Math.floor(innerH * 0.5);
  // Middle right
  const x4 = margin + Math.floor(innerW * 0.6);
  const y4 = margin + Math.floor(innerH * 0.5);
  // Right leg
  const x5 = margin + Math.floor(innerW * 0.8);
  const y5 = margin + innerH;
  const x6 = margin + innerW;
  const y6 = margin;

  function drawLine(x1, y1, x2, y2, thickness) {
    thickness = Math.max(1, Math.floor(thickness));
    const pts = [];

    // Bresenham-like line drawing
    const dx = Math.abs(x2 - x1);
    const dy = Math.abs(y2 - y1);
    const sx = x1 < x2 ? 1 : -1;
    const sy = y1 < y2 ? 1 : -1;
    let err = dx - dy;

    let cx = x1;
    let cy = y1;

    while (true) {
      for (let tx = -thickness; tx <= thickness; tx++) {
        for (let ty = -thickness; ty <= thickness; ty++) {
          const px = cx + tx;
          const py = cy + ty;
          if (px >= 0 && px < w && py >= 0 && py < h) {
            pts.push([px, py]);
          }
        }
      }
      if (cx === x2 && cy === y2) break;
      const e2 = 2 * err;
      if (e2 > -dy) { err -= dy; cx += sx; }
      if (e2 < dx) { err += dx; cy += sy; }
    }
    return pts;
  }

  const thickness = Math.max(1, Math.floor(size / 12));

  // Draw W lines
  const points = [
    ...drawLine(x1, y1, x2, y2, thickness),
    ...drawLine(x2, y2, x3, y3, thickness),
    ...drawLine(x3, y3, x4, y4, thickness),
    ...drawLine(x4, y4, x5, y5, thickness),
    ...drawLine(x5, y5, x6, y6, thickness)
  ];

  // Set pixel colors for W
  for (const [px, py] of points) {
    const idx = (py * w + px) * 4;
    pixelData[idx] = textColor[0];
    pixelData[idx + 1] = textColor[1];
    pixelData[idx + 2] = textColor[2];
    pixelData[idx + 3] = textColor[3];
  }
}

function generateIcon(size) {
  const pixelData = Buffer.alloc(size * size * 4);
  drawW(pixelData, size);
  return createPNG(size, size, pixelData);
}

// Generate icons
const sizes = [16, 48, 128];
const iconsDir = path.join(__dirname, 'icons');

for (const size of sizes) {
  const png = generateIcon(size);
  const filename = `icon${size}.png`;
  fs.writeFileSync(path.join(iconsDir, filename), png);
  console.log(`Generated ${filename} (${size}x${size})`);
}

console.log('Done!');
