import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

// Helper to calculate CRC32
function makeCRCTable() {
  let c;
  const crcTable = [];
  for (let n = 0; n < 256; n++) {
    c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    }
    crcTable[n] = c;
  }
  return crcTable;
}

const crcTable = makeCRCTable();

function crc32(buf) {
  let crc = 0 ^ (-1);
  for (let i = 0; i < buf.length; i++) {
    crc = (crc >>> 8) ^ crcTable[(crc ^ buf[i]) & 0xFF];
  }
  return (crc ^ (-1)) >>> 0;
}

function createChunk(type, data) {
  const len = data.length;
  const buf = Buffer.alloc(4 + 4 + len + 4);
  buf.writeUInt32BE(len, 0);
  buf.write(type, 4, 4, 'ascii');
  data.copy(buf, 8);
  const checkBuf = Buffer.alloc(4 + len);
  checkBuf.write(type, 0, 4, 'ascii');
  data.copy(checkBuf, 4);
  const crc = crc32(checkBuf);
  buf.writeUInt32BE(crc, 8 + len);
  return buf;
}

/**
 * Generates an ultra-crisp, professional financial icon PNG.
 * 
 * Concept: "PrestamosPro"
 * - Deep navy/indigo gradient canvas (#1e1b4b -> #4338ca)
 * - Central rounded squircle badge container (#312e81 to #4f46e5 with subtle glow border)
 * - Stylized geometric monogram "P" in crisp pure white
 * - Rising dynamic gold coin / credit star + 3 vibrant emerald financial growth bars
 * - Scaled to respect the strict Android Safe-Zone (all main visual weight is within central 65%)
 */
function generatePrestamosProPNG(width, height, isMaskable) {
  const scanlineLength = width * 4 + 1;
  const rawData = Buffer.alloc(height * scanlineLength);

  // Palette
  const bgTop = [30, 27, 75];     // #1e1b4b
  const bgBot = [67, 56, 202];    // #4338ca
  const cardTop = [49, 46, 129];  // #312e81
  const cardBot = [79, 70, 229];  // #4f46e5
  const gold = [251, 191, 36];    // #fbbf24
  const goldLight = [254, 240, 138]; // #fef08a
  const emerald = [16, 185, 129]; // #10b981
  const emeraldLight = [52, 211, 153]; // #34d399
  const white = [255, 255, 255];
  const slateBorder = [129, 140, 248]; // #818cf8

  const cx = width / 2;
  const cy = height / 2;
  // For standard icon, apply subtle outer rounded squircle corner; for maskable, full bleed
  const cornerRadius = isMaskable ? 0 : width * 0.22;

  // Scaling factor for artwork inside safe-zone:
  // Maskable: safe zone is 80% circle, artwork scale = 0.35 (keeps it strictly in center 65%)
  // Standard: artwork scale = 0.38
  const artScale = (isMaskable ? 0.33 : 0.37) * width;

  for (let y = 0; y < height; y++) {
    const rowOffset = y * scanlineLength;
    rawData[rowOffset] = 0; // Filter: None

    const t = y / height;
    const bgR = Math.round(bgTop[0] * (1 - t) + bgBot[0] * t);
    const bgG = Math.round(bgTop[1] * (1 - t) + bgBot[1] * t);
    const bgB = Math.round(bgTop[2] * (1 - t) + bgBot[2] * t);

    for (let x = 0; x < width; x++) {
      const pixelOffset = rowOffset + 1 + x * 4;

      // Squircle boundary check for non-maskable icons
      if (!isMaskable) {
        const dx = Math.abs(x - cx);
        const dy = Math.abs(y - cy);
        const half = width / 2;
        const innerHalf = half - cornerRadius;

        if (dx > innerHalf && dy > innerHalf) {
          const cornerDist = Math.sqrt((dx - innerHalf) ** 2 + (dy - innerHalf) ** 2);
          if (cornerDist > cornerRadius) {
            rawData[pixelOffset] = 0;
            rawData[pixelOffset + 1] = 0;
            rawData[pixelOffset + 2] = 0;
            rawData[pixelOffset + 3] = 0; // Transparent
            continue;
          }
        }
      }

      let r = bgR;
      let g = bgG;
      let b = bgB;
      let a = 255;

      // Normalized coordinates [-1, 1] relative to center
      const nx = (x - cx) / artScale;
      const ny = (y - cy) / artScale;

      // 1. Central Card / Shield Container
      const cardHalfW = 0.88;
      const cardHalfH = 0.82;
      const cardRad = 0.28;
      const cdx = Math.abs(nx);
      const cdy = Math.abs(ny);
      let inCard = false;
      if (cdx <= cardHalfW && cdy <= cardHalfH) {
        if (cdx > cardHalfW - cardRad && cdy > cardHalfH - cardRad) {
          const dist = Math.sqrt((cdx - (cardHalfW - cardRad)) ** 2 + (cdy - (cardHalfH - cardRad)) ** 2);
          if (dist <= cardRad) inCard = true;
        } else {
          inCard = true;
        }
      }

      if (inCard) {
        const cardT = (ny + cardHalfH) / (cardHalfH * 2);
        r = Math.round(cardTop[0] * (1 - cardT) + cardBot[0] * cardT);
        g = Math.round(cardTop[1] * (1 - cardT) + cardBot[1] * cardT);
        b = Math.round(cardTop[2] * (1 - cardT) + cardBot[2] * cardT);

        // Card Border Accent Glow
        const isBorder = (cdx > cardHalfW - 0.05 || cdy > cardHalfH - 0.05);
        if (isBorder) {
          r = Math.round(r * 0.25 + slateBorder[0] * 0.75);
          g = Math.round(g * 0.25 + slateBorder[1] * 0.75);
          b = Math.round(b * 0.25 + slateBorder[2] * 0.75);
        }
      }

      // 2. Stylized "P" Stem and Upper Loop
      // Stem: nx in [-0.55, -0.28], ny in [-0.55, 0.55]
      const inPStem = (nx >= -0.55 && nx <= -0.28 && ny >= -0.55 && ny <= 0.55);

      // Loop: Outer circle centered at (-0.28, -0.15) with radius 0.42
      const loopCx = -0.28;
      const loopCy = -0.16;
      const loopDist = Math.sqrt((nx - loopCx) ** 2 + (ny - loopCy) ** 2);
      const inPLoopOuter = (loopDist <= 0.43 && nx >= -0.32 && ny >= -0.55 && ny <= 0.24);
      const inPLoopHole = (loopDist < 0.20 && nx >= -0.26 && ny >= -0.40 && ny <= 0.08);
      const inPLoop = inPLoopOuter && !inPLoopHole;

      // Crossbars to cleanly attach the loop to the stem
      const inPTopBar = (nx >= -0.45 && nx <= loopCx + 0.15 && ny >= -0.55 && ny <= -0.33);
      const inPMidBar = (nx >= -0.45 && nx <= loopCx + 0.15 && ny >= -0.05 && ny <= 0.18);

      if (inPStem || inPLoop || inPTopBar || inPMidBar) {
        r = white[0];
        g = white[1];
        b = white[2];
      }

      // 3. Dynamic Currency Coin / Golden Badge on Top Right
      const coinCx = 0.38;
      const coinCy = -0.25;
      const coinDist = Math.sqrt((nx - coinCx) ** 2 + (ny - coinCy) ** 2);
      if (coinDist <= 0.28) {
        if (coinDist > 0.22) {
          // Golden outer ring
          r = gold[0];
          g = gold[1];
          b = gold[2];
        } else {
          // Gold inner fill
          const coinT = (ny - coinCy + 0.22) / 0.44;
          r = Math.round(goldLight[0] * (1 - coinT) + gold[0] * coinT);
          g = Math.round(goldLight[1] * (1 - coinT) + gold[1] * coinT);
          b = Math.round(goldLight[2] * (1 - coinT) + gold[2] * coinT);
        }

        // Dollar "$" sign inside coin
        const dcx = Math.abs(nx - coinCx);
        const dcy = Math.abs(ny - coinCy);
        const inDollarLine = (dcx <= 0.035 && dcy <= 0.14);
        const inDollarTop = (Math.abs(ny - (coinCy - 0.07)) <= 0.035 && dcx <= 0.09);
        const inDollarMid = (Math.abs(ny - coinCy) <= 0.035 && dcx <= 0.09);
        const inDollarBot = (Math.abs(ny - (coinCy + 0.07)) <= 0.035 && dcx <= 0.09);
        const inDollarLeft = (nx >= coinCx - 0.09 && nx <= coinCx - 0.04 && ny >= coinCy - 0.07 && ny <= coinCy);
        const inDollarRight = (nx >= coinCx + 0.04 && nx <= coinCx + 0.09 && ny >= coinCy && ny <= coinCy + 0.07);

        if (inDollarLine || inDollarTop || inDollarMid || inDollarBot || inDollarLeft || inDollarRight) {
          r = 30;
          g = 27;
          b = 75; // Deep indigo contrasting mark
        }
      }

      // 4. Financial Growth Step Bars (3 rising emerald pillars)
      // Bar 1 (Low)
      if (nx >= 0.02 && nx <= 0.16 && ny >= 0.22 && ny <= 0.52) {
        r = emerald[0];
        g = emerald[1];
        b = emerald[2];
      }
      // Bar 2 (Mid)
      if (nx >= 0.24 && nx <= 0.38 && ny >= 0.05 && ny <= 0.52) {
        r = emeraldLight[0];
        g = emeraldLight[1];
        b = emeraldLight[2];
      }
      // Bar 3 (High - Gold Peak)
      if (nx >= 0.46 && nx <= 0.60 && ny >= -0.12 && ny <= 0.52) {
        r = gold[0];
        g = gold[1];
        b = gold[2];
      }

      rawData[pixelOffset] = r;
      rawData[pixelOffset + 1] = g;
      rawData[pixelOffset + 2] = b;
      rawData[pixelOffset + 3] = a;
    }
  }

  // Compress IDAT with zlib
  const compressed = zlib.deflateSync(rawData, { level: 9 });

  // PNG Header
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR chunk
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8; // Bit depth
  ihdrData[9] = 6; // Color type: RGBA
  ihdrData[10] = 0; // Compression: Deflate
  ihdrData[11] = 0; // Filter: Standard
  ihdrData[12] = 0; // Interlace: None
  const ihdrChunk = createChunk('IHDR', ihdrData);

  // IDAT chunk
  const idatChunk = createChunk('IDAT', compressed);

  // IEND chunk
  const iendChunk = createChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

// Ensure output directories exist
const publicDir = path.resolve('public');
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

// Complete set of sizes
const iconSpecs = [
  { name: 'favicon-16.png', size: 16, maskable: false },
  { name: 'favicon-32.png', size: 32, maskable: false },
  { name: 'favicon-48.png', size: 48, maskable: false },
  { name: 'icon-72.png', size: 72, maskable: false },
  { name: 'icon-96.png', size: 96, maskable: false },
  { name: 'icon-128.png', size: 128, maskable: false },
  { name: 'icon-144.png', size: 144, maskable: false },
  { name: 'icon-152.png', size: 152, maskable: false },
  { name: 'icon-192.png', size: 192, maskable: false },
  { name: 'icon-384.png', size: 384, maskable: false },
  { name: 'icon-512.png', size: 512, maskable: false },
  { name: 'icon-192-maskable.png', size: 192, maskable: true },
  { name: 'icon-512-maskable.png', size: 512, maskable: true },
];

console.log('Generating full suite of PWA & Favicon PNG assets...');

for (const spec of iconSpecs) {
  const pngBuffer = generatePrestamosProPNG(spec.size, spec.size, spec.maskable);
  // Write to public/
  fs.writeFileSync(path.join(publicDir, spec.name), pngBuffer);
  // Also write to root for maximum relative path compatibility
  fs.writeFileSync(path.resolve(spec.name), pngBuffer);
  console.log(`✓ Generated ${spec.name} (${spec.size}x${spec.size}px ${spec.maskable ? '[maskable]' : ''})`);
}

// Also create favicon.ico and favicon.png
const fav32 = fs.readFileSync(path.join(publicDir, 'favicon-32.png'));
fs.writeFileSync(path.join(publicDir, 'favicon.png'), fav32);
fs.writeFileSync(path.join(publicDir, 'favicon.ico'), fav32);
fs.writeFileSync(path.resolve('favicon.png'), fav32);
fs.writeFileSync(path.resolve('favicon.ico'), fav32);

console.log('✅ All PWA Icons and Favicons successfully created in public/ and project root!');
