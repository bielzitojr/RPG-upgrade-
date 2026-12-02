import * as THREE from 'three';

export interface CityBuildingTextures {
  plasterMap: THREE.CanvasTexture;
  plasterBump: THREE.CanvasTexture;
  shingleMap: THREE.CanvasTexture;
  shingleBump: THREE.CanvasTexture;
  stoneMap: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  brickMap: THREE.CanvasTexture;
  woodMap: THREE.CanvasTexture;
}

let cachedTextures: CityBuildingTextures | null = null;

function createPrng(seed: number): () => number {
  let s = seed | 0 || 1337;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function toTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX = 2,
  repeatY = 2,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function buildPlasterPair(): [THREE.CanvasTexture, THREE.CanvasTexture] {
  const size = 256;
  const [cColor, ctxC] = makeCanvas(size);
  const [cBump, ctxB] = makeCanvas(size);
  const rand = createPrng(1049);

  // Neutral bright base so material.color tints cleanly per building
  ctxC.fillStyle = '#f3f1ec';
  ctxC.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#888888';
  ctxB.fillRect(0, 0, size, size);

  // Subtle hand-troweled lime plaster mottling
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 6 + rand() * 18;
    const v = Math.round(224 + rand() * 28);
    ctxC.fillStyle = `rgba(${v}, ${v - 2}, ${v - 6}, 0.16)`;
    ctxC.beginPath();
    ctxC.arc(x, y, r, 0, Math.PI * 2);
    ctxC.fill();

    const bv = Math.round(115 + rand() * 35);
    ctxB.fillStyle = `rgba(${bv}, ${bv}, ${bv}, 0.22)`;
    ctxB.beginPath();
    ctxB.arc(x, y, r * 0.85, 0, Math.PI * 2);
    ctxB.fill();
  }

  // Fine mineral sand flecks
  for (let i = 0; i < 900; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const dark = rand() > 0.5;
    ctxC.fillStyle = dark ? 'rgba(90,82,70,0.08)' : 'rgba(255,252,245,0.12)';
    ctxC.fillRect(x, y, 2, 2);
  }

  return [toTexture(cColor, true, 2, 2), toTexture(cBump, false, 2, 2)];
}

function buildShinglePair(): [THREE.CanvasTexture, THREE.CanvasTexture] {
  const size = 256;
  const [cColor, ctxC] = makeCanvas(size);
  const [cBump, ctxB] = makeCanvas(size);
  const rand = createPrng(2381);

  ctxC.fillStyle = '#d2d4d8';
  ctxC.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#555555';
  ctxB.fillRect(0, 0, size, size);

  const rows = 8;
  const cols = 8;
  const rowH = size / rows;
  const colW = size / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (colW * 0.5);
    const y = r * rowH;
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset;
      const shade = Math.round(198 + rand() * 44);
      ctxC.fillStyle = `rgb(${shade}, ${shade}, ${shade})`;
      ctxC.beginPath();
      ctxC.moveTo(x + 1, y);
      ctxC.lineTo(x + colW - 1, y);
      ctxC.lineTo(x + colW - 1, y + rowH * 0.72);
      ctxC.quadraticCurveTo(x + colW * 0.5, y + rowH + 3, x + 1, y + rowH * 0.72);
      ctxC.closePath();
      ctxC.fill();

      // Overlap shadow line under each shingle course
      ctxC.strokeStyle = 'rgba(24, 24, 28, 0.42)';
      ctxC.lineWidth = 2.2;
      ctxC.stroke();

      const bVal = Math.round(165 + rand() * 55);
      ctxB.fillStyle = `rgb(${bVal}, ${bVal}, ${bVal})`;
      ctxB.fillRect(x + 1.5, y + 1, colW - 3, rowH - 3);
      ctxB.fillStyle = '#242424';
      ctxB.fillRect(x, y + rowH - 3, colW, 3);
    }
  }

  return [toTexture(cColor, true, 3, 2), toTexture(cBump, false, 3, 2)];
}

function buildStonePair(): [THREE.CanvasTexture, THREE.CanvasTexture] {
  const size = 256;
  const [cColor, ctxC] = makeCanvas(size);
  const [cBump, ctxB] = makeCanvas(size);
  const rand = createPrng(3917);

  // Mortar background
  ctxC.fillStyle = '#737982';
  ctxC.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#383838';
  ctxB.fillRect(0, 0, size, size);

  const rows = 6;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    let x = -(r % 2) * 24;
    while (x < size) {
      const w = 44 + Math.floor(rand() * 34);
      const tone = Math.round(192 + rand() * 48);
      const warm = Math.round((rand() - 0.5) * 10);
      ctxC.fillStyle = `rgb(${tone + warm}, ${tone}, ${tone - warm})`;
      ctxC.fillRect(x + 2, y + 2, w - 4, rowH - 4);

      // Highlight top bevel
      ctxC.fillStyle = 'rgba(255,255,255,0.16)';
      ctxC.fillRect(x + 2, y + 2, w - 4, 3);

      const bShade = Math.round(170 + rand() * 65);
      ctxB.fillStyle = `rgb(${bShade}, ${bShade}, ${bShade})`;
      ctxB.fillRect(x + 2.5, y + 2.5, w - 5, rowH - 5);
      x += w;
    }
  }

  return [toTexture(cColor, true, 2, 2), toTexture(cBump, false, 2, 2)];
}

function buildBrickMap(): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size);
  const rand = createPrng(4721);

  ctx.fillStyle = '#5a3a30';
  ctx.fillRect(0, 0, size, size);

  const rows = 8;
  const cols = 4;
  const rowH = size / rows;
  const colW = size / cols;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset;
      const y = r * rowH;
      const red = Math.round(132 + rand() * 44);
      const green = Math.round(52 + rand() * 24);
      const blue = Math.round(38 + rand() * 18);
      ctx.fillStyle = `rgb(${red}, ${green}, ${blue})`;
      ctx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);
      ctx.fillStyle = 'rgba(255, 210, 180, 0.14)';
      ctx.fillRect(x + 2, y + 2, colW - 4, 2.5);
    }
  }

  return toTexture(canvas, true, 2, 3);
}

function buildWoodMap(): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size);
  const rand = createPrng(6151);

  ctx.fillStyle = '#c49a6c';
  ctx.fillRect(0, 0, size, size);

  const planks = 6;
  const plankH = size / planks;
  for (let p = 0; p < planks; p++) {
    const y = p * plankH;
    const tone = 0.88 + rand() * 0.22;
    ctx.fillStyle = `rgb(${Math.round(188 * tone)}, ${Math.round(138 * tone)}, ${Math.round(92 * tone)})`;
    ctx.fillRect(0, y + 1.5, size, plankH - 3);

    // Grain streaks
    for (let g = 0; g < 10; g++) {
      const gy = y + 3 + rand() * (plankH - 6);
      ctx.strokeStyle =
        rand() > 0.5 ? 'rgba(65, 36, 16, 0.18)' : 'rgba(235, 198, 152, 0.14)';
      ctx.lineWidth = 1.2 + rand() * 1.4;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(
        size * 0.33,
        gy + (rand() - 0.5) * 4,
        size * 0.66,
        gy + (rand() - 0.5) * 4,
        size,
        gy,
      );
      ctx.stroke();
    }

    // Plank seam
    ctx.fillStyle = 'rgba(42, 22, 10, 0.55)';
    ctx.fillRect(0, y, size, 2);
  }

  return toTexture(canvas, true, 2, 2);
}

export function getCityBuildingTextures(): CityBuildingTextures {
  if (cachedTextures) return cachedTextures;
  const [plasterMap, plasterBump] = buildPlasterPair();
  const [shingleMap, shingleBump] = buildShinglePair();
  const [stoneMap, stoneBump] = buildStonePair();
  const brickMap = buildBrickMap();
  const woodMap = buildWoodMap();
  cachedTextures = {
    plasterMap,
    plasterBump,
    shingleMap,
    shingleBump,
    stoneMap,
    stoneBump,
    brickMap,
    woodMap,
  };
  return cachedTextures;
}
