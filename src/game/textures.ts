import * as THREE from 'three';

export type GroundTheme =
  | 'clareira'
  | 'ruinas'
  | 'cidadela'
  | 'cidade'
  | 'ponte'
  | 'exterior'
  | 'floresta_oeste'
  | 'floresta_norte'
  | 'floresta_leste';

export interface PbrGroundMaps {
  map: THREE.CanvasTexture;
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
  emissiveMap?: THREE.DataTexture;
}

function hash2D(ix: number, iy: number, period: number, seed: number): number {
  const x = ((ix % period) + period) % period;
  const y = ((iy % period) + period) % period;
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = ((h ^ (h >>> 13)) * 1274126177) | 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function periodicNoise(
  u: number,
  v: number,
  period: number,
  seed: number,
): number {
  const gx = u * period;
  const gy = v * period;
  const ix = Math.floor(gx);
  const iy = Math.floor(gy);
  const fx = smoothstep(gx - ix);
  const fy = smoothstep(gy - iy);

  const n00 = hash2D(ix, iy, period, seed);
  const n10 = hash2D(ix + 1, iy, period, seed);
  const n01 = hash2D(ix, iy + 1, period, seed);
  const n11 = hash2D(ix + 1, iy + 1, period, seed);

  return lerp(lerp(n00, n10, fx), lerp(n01, n11, fx), fy);
}

function periodicFbm(u: number, v: number, basePeriod: number, seed: number): number {
  let sum = 0;
  let amp = 0.52;
  let freq = basePeriod;
  let norm = 0;
  for (let o = 0; o < 4; o++) {
    sum += amp * periodicNoise(u, v, freq, seed + o * 97);
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / norm;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function clampByte(v: number): number {
  return Math.max(0, Math.min(255, Math.round(v)));
}

function buildNormalFromHeight(
  heightField: Float32Array,
  size: number,
  strength: number,
): Uint8Array {
  const normalData = new Uint8Array(size * size * 4);
  const sampleH = (x: number, y: number): number => {
    const wx = (x + size) & (size - 1);
    const wy = (y + size) & (size - 1);
    return heightField[wy * size + wx];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = sampleH(x - 1, y - 1);
      const t = sampleH(x, y - 1);
      const tr = sampleH(x + 1, y - 1);
      const l = sampleH(x - 1, y);
      const r = sampleH(x + 1, y);
      const bl = sampleH(x - 1, y + 1);
      const b = sampleH(x, y + 1);
      const br = sampleH(x + 1, y + 1);

      const dx = tr + 2 * r + br - (tl + 2 * l + bl);
      const dy = bl + 2 * b + br - (tl + 2 * t + tr);

      let nx = -dx * strength;
      let ny = -dy * strength;
      let nz = 1.0;
      const len = Math.hypot(nx, ny, nz);
      nx /= len;
      ny /= len;
      nz /= len;

      const p4 = (y * size + x) * 4;
      normalData[p4] = clampByte((nx * 0.5 + 0.5) * 255);
      normalData[p4 + 1] = clampByte((ny * 0.5 + 0.5) * 255);
      normalData[p4 + 2] = clampByte((nz * 0.5 + 0.5) * 255);
      normalData[p4 + 3] = 255;
    }
  }
  return normalData;
}

function configureRepeat<T extends THREE.Texture>(
  tex: T,
  isSrgb: boolean,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number,
): T {
  tex.colorSpace = isSrgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createForestGroundMaps(
  variant: 'clareira' | 'exterior' | 'floresta_oeste' | 'floresta_norte' | 'floresta_leste',
  maxAnisotropy: number,
  repeatX: number,
  repeatY: number,
): PbrGroundMaps {
  const size = 512;
  const isOuter = variant === 'exterior';
  const seedBase =
    variant === 'exterior'
      ? 811
      : variant === 'floresta_oeste'
        ? 919
        : variant === 'floresta_norte'
          ? 1031
          : variant === 'floresta_leste'
            ? 1153
            : 509;

  const palette =
    variant === 'exterior'
      ? {
          deep: '#0e2116',
          lush: '#163321',
          clover: '#1d3f28',
          soil: '#121417',
          moss: '#18362a',
        }
      : variant === 'floresta_norte'
        ? {
            deep: '#123023',
            lush: '#1f5038',
            clover: '#2b6a48',
            soil: '#271e15',
            moss: '#1f4f42',
          }
        : variant === 'floresta_leste'
          ? {
              deep: '#1d4423',
              lush: '#336b32',
              clover: '#4d823b',
              soil: '#362617',
              moss: '#2c5c34',
            }
          : variant === 'floresta_oeste'
            ? {
                deep: '#153a24',
                lush: '#255e37',
                clover: '#357744',
                soil: '#2a2016',
                moss: '#1e543b',
              }
            : {
                deep: '#1b4225',
                lush: '#2d6636',
                clover: '#3d7d40',
                soil: '#2e2217',
                moss: '#275938',
              };

  const deepGrass = hexToRgb(palette.deep);
  const lushGrass = hexToRgb(palette.lush);
  const sunlitClover = hexToRgb(palette.clover);
  const richSoil = hexToRgb(palette.soil);
  const dampMoss = hexToRgb(palette.moss);

  const heightField = new Float32Array(size * size);
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const ctx = albedoCanvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const data = img.data;
  const roughData = new Uint8Array(size * size * 4);

  for (let py = 0; py < size; py++) {
    const v = py / size;
    for (let px = 0; px < size; px++) {
      const u = px / size;

      // Soft organic woodland mounds, soil clearings & lush grass patches
      const meadowMacro = periodicFbm(u, v, 3, seedBase + 13);
      const soilPatchNoise = periodicFbm(u + 0.37, v + 0.19, 4, seedBase + 47);
      const mossCluster = periodicFbm(u + 0.61, v + 0.73, 6, seedBase + 89);
      const turfGrain = periodicNoise(u, v, 48, seedBase + 127);
      const fineFiber = periodicNoise(u, v, 96, seedBase + 163);

      // Bare dirt/humus appears smoothly in natural organic clearings
      const dirtFactor = Math.min(
        1,
        Math.max(0, (0.37 - soilPatchNoise) * 4.2),
      );
      const lushFactor = Math.min(1, Math.max(0, (meadowMacro - 0.32) * 1.8));

      let r = lerp(deepGrass[0], lushGrass[0], lushFactor);
      let g = lerp(deepGrass[1], lushGrass[1], lushFactor);
      let b = lerp(deepGrass[2], lushGrass[2], lushFactor);

      // Sunlit grassy ridges
      const cloverMix = Math.max(0, (mossCluster - 0.52) * 1.9);
      r = lerp(r, sunlitClover[0], cloverMix * 0.65);
      g = lerp(g, sunlitClover[1], cloverMix * 0.65);
      b = lerp(b, sunlitClover[2], cloverMix * 0.65);

      // Velvet moss patches
      const mossMix = Math.max(0, (0.48 - meadowMacro) * 1.5);
      r = lerp(r, dampMoss[0], Math.min(0.6, mossMix));
      g = lerp(g, dampMoss[1], Math.min(0.6, mossMix));
      b = lerp(b, dampMoss[2], Math.min(0.6, mossMix));

      // Blend rich forest soil / humus
      r = lerp(r, richSoil[0], dirtFactor * 0.85);
      g = lerp(g, richSoil[1], dirtFactor * 0.85);
      b = lerp(b, richSoil[2], dirtFactor * 0.85);

      // Micro turf & earth texture variation
      const shade = 0.85 + turfGrain * 0.20 + fineFiber * 0.10;
      r *= shade;
      g *= shade;
      b *= shade;

      const idx = py * size + px;
      const p4 = idx * 4;
      data[p4] = clampByte(r);
      data[p4 + 1] = clampByte(g);
      data[p4 + 2] = clampByte(b);
      data[p4 + 3] = 255;

      // Soft soil undulations + grassy tuft micro-height
      heightField[idx] =
        meadowMacro * 0.42 +
        (1 - dirtFactor) * 0.25 +
        turfGrain * 0.21 +
        fineFiber * 0.12;

      // Earth is slightly rougher/drier than fresh dew grass
      const rough = lerp(0.84, 0.96, dirtFactor * 0.6 + (1 - fineFiber) * 0.4);
      const rb = clampByte(rough * 255);
      roughData[p4] = rb;
      roughData[p4 + 1] = rb;
      roughData[p4 + 2] = rb;
      roughData[p4 + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);

  // Wrapped organic grass blades, clover tufts & fallen forest leaves
  let seed = seedBase * 73;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  ctx.lineCap = 'round';
  const tuftCount = isOuter ? 450 : 1250;
  for (let i = 0; i < tuftCount; i++) {
    const bx = rand() * size;
    const by = rand() * size;
    const tone = rand();
    ctx.strokeStyle = isOuter
      ? tone > 0.5
        ? 'rgba(34, 82, 50, 0.36)'
        : 'rgba(20, 52, 33, 0.38)'
      : tone > 0.65
        ? 'rgba(84, 168, 86, 0.42)'
        : tone > 0.3
          ? 'rgba(54, 128, 66, 0.45)'
          : 'rgba(31, 84, 44, 0.45)';
    ctx.lineWidth = isOuter ? 1.5 : 1.1 + rand() * 0.9;
    const blades = 2 + Math.floor(rand() * 3);
    const lenBase = isOuter ? 5 : 4 + rand() * 5.5;

    for (let ox = -size; ox <= size; ox += size) {
      for (let oy = -size; oy <= size; oy += size) {
        const x = bx + ox;
        const y = by + oy;
        if (x < -14 || x > size + 14 || y < -14 || y > size + 14) continue;
        for (let b = 0; b < blades; b++) {
          const ang = -Math.PI / 2 + (b - (blades - 1) / 2) * 0.42 + (rand() - 0.5) * 0.25;
          const len = lenBase * (0.8 + rand() * 0.4);
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
          ctx.stroke();

          // Stamp subtle height into normal heightfield along grass blades
          if (!isOuter) {
            const hx = ((Math.round(x + Math.cos(ang) * len * 0.6) % size) + size) % size;
            const hy = ((Math.round(y + Math.sin(ang) * len * 0.6) % size) + size) % size;
            heightField[hy * size + hx] += 0.14;
          }
        }
      }
    }
  }

  // Scattered fallen autumn/forest leaves & tiny wildflowers in the clearing
  if (!isOuter) {
    for (let i = 0; i < 190; i++) {
      const lx = rand() * size;
      const ly = rand() * size;
      const isFlower = rand() > 0.82;
      ctx.fillStyle = isFlower
        ? rand() > 0.5
          ? 'rgba(234, 244, 148, 0.52)'
          : 'rgba(187, 247, 208, 0.48)'
        : rand() > 0.5
          ? 'rgba(110, 74, 42, 0.46)'
          : 'rgba(84, 56, 32, 0.42)';
      const rx = isFlower ? 1.5 : 2.4 + rand() * 1.6;
      const ry = isFlower ? 1.5 : 1.1 + rand() * 0.8;
      const rot = rand() * Math.PI;

      for (let ox = -size; ox <= size; ox += size) {
        for (let oy = -size; oy <= size; oy += size) {
          const x = lx + ox;
          const y = ly + oy;
          if (x < -8 || x > size + 8 || y < -8 || y > size + 8) continue;
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(rot);
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }
  }

  const normalData = buildNormalFromHeight(
    heightField,
    size,
    isOuter ? 1.6 : 2.3,
  );

  return {
    map: configureRepeat(
      new THREE.CanvasTexture(albedoCanvas),
      true,
      repeatX,
      repeatY,
      maxAnisotropy,
    ),
    normalMap: configureRepeat(
      new THREE.DataTexture(normalData, size, size, THREE.RGBAFormat),
      false,
      repeatX,
      repeatY,
      maxAnisotropy,
    ),
    roughnessMap: configureRepeat(
      new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat),
      false,
      repeatX,
      repeatY,
      maxAnisotropy,
    ),
  };
}

interface StonePalette {
  stoneA: [number, number, number];
  stoneB: [number, number, number];
  seam: [number, number, number];
  mossOrVein: [number, number, number];
  pebble: [number, number, number];
  cellCount: number;
  stoneRoughMin: number;
  stoneRoughMax: number;
  seamRough: number;
  normalStrength: number;
  crackGlow?: [number, number, number];
}

const STONE_PALETTES: Record<'ruinas' | 'cidadela' | 'cidade' | 'ponte', StonePalette> = {
  ruinas: {
    stoneA: hexToRgb('#1e1938'),
    stoneB: hexToRgb('#312758'),
    seam: hexToRgb('#0b0817'),
    mossOrVein: hexToRgb('#6d42b8'),
    pebble: hexToRgb('#4a3c78'),
    cellCount: 6,
    stoneRoughMin: 0.48,
    stoneRoughMax: 0.68,
    seamRough: 0.92,
    normalStrength: 3.8,
    crackGlow: hexToRgb('#9333ea'),
  },
  cidadela: {
    stoneA: hexToRgb('#141422'),
    stoneB: hexToRgb('#221f38'),
    seam: hexToRgb('#07060d'),
    mossOrVein: hexToRgb('#9f1239'),
    pebble: hexToRgb('#3f3b63'),
    cellCount: 6,
    stoneRoughMin: 0.42,
    stoneRoughMax: 0.62,
    seamRough: 0.90,
    normalStrength: 4.1,
    crackGlow: hexToRgb('#e11d48'),
  },
  cidade: {
    stoneA: hexToRgb('#59524b'),
    stoneB: hexToRgb('#746a5f'),
    seam: hexToRgb('#2c2723'),
    mossOrVein: hexToRgb('#8a7856'),
    pebble: hexToRgb('#a39583'),
    cellCount: 7,
    stoneRoughMin: 0.58,
    stoneRoughMax: 0.76,
    seamRough: 0.94,
    normalStrength: 3.1,
  },
  ponte: {
    stoneA: hexToRgb('#475569'),
    stoneB: hexToRgb('#607087'),
    seam: hexToRgb('#1e293b'),
    mossOrVein: hexToRgb('#3b624d'),
    pebble: hexToRgb('#7a8ba3'),
    cellCount: 5,
    stoneRoughMin: 0.64,
    stoneRoughMax: 0.80,
    seamRough: 0.94,
    normalStrength: 3.2,
  },
};

export function createPbrGroundMaps(
  theme: GroundTheme,
  maxAnisotropy: number,
  repeatX: number,
  repeatY: number,
): PbrGroundMaps {
  if (
    theme === 'clareira' ||
    theme === 'exterior' ||
    theme === 'floresta_oeste' ||
    theme === 'floresta_norte' ||
    theme === 'floresta_leste'
  ) {
    return createForestGroundMaps(theme, maxAnisotropy, repeatX, repeatY);
  }

  const size = 512;
  const pal = STONE_PALETTES[theme];
  const cells = pal.cellCount;
  const seedBase =
    theme === 'ruinas'
      ? 202
      : theme === 'cidadela'
        ? 404
        : theme === 'cidade'
          ? 606
          : 303;

  const cellPx = new Float32Array(cells * cells);
  const cellPy = new Float32Array(cells * cells);
  const cellTint = new Float32Array(cells * cells);
  const cellTilt = new Float32Array(cells * cells);

  for (let cy = 0; cy < cells; cy++) {
    for (let cx = 0; cx < cells; cx++) {
      const idx = cy * cells + cx;
      const jitter =
        theme === 'cidade' ? 0.24 : theme === 'ponte' ? 0.34 : 0.62;
      cellPx[idx] = cx + 0.5 + (hash2D(cx, cy, cells, seedBase + 11) - 0.5) * jitter;
      cellPy[idx] = cy + 0.5 + (hash2D(cx, cy, cells, seedBase + 23) - 0.5) * jitter;
      cellTint[idx] = hash2D(cx, cy, cells, seedBase + 37);
      cellTilt[idx] = hash2D(cx, cy, cells, seedBase + 53);
    }
  }

  const heightField = new Float32Array(size * size);
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const albedoCtx = albedoCanvas.getContext('2d')!;
  const albedoImg = albedoCtx.createImageData(size, size);
  const albedoData = albedoImg.data;

  const roughData = new Uint8Array(size * size * 4);
  const emissiveData = pal.crackGlow ? new Uint8Array(size * size * 4) : null;

  for (let py = 0; py < size; py++) {
    const v = py / size;
    const gy = v * cells;
    const baseCy = Math.floor(gy);

    for (let px = 0; px < size; px++) {
      const u = px / size;
      const gx = u * cells;
      const baseCx = Math.floor(gx);

      let d1 = 999;
      let d2 = 999;
      let nearestIdx = 0;

      for (let oy = -1; oy <= 1; oy++) {
        const nyRaw = baseCy + oy;
        const wrapY = ((nyRaw % cells) + cells) % cells;
        const shiftY = nyRaw - wrapY;

        for (let ox = -1; ox <= 1; ox++) {
          const nxRaw = baseCx + ox;
          const wrapX = ((nxRaw % cells) + cells) % cells;
          const shiftX = nxRaw - wrapX;

          const cIdx = wrapY * cells + wrapX;
          const dx = cellPx[cIdx] + shiftX - gx;
          const dy = cellPy[cIdx] + shiftY - gy;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < d1) {
            d2 = d1;
            d1 = dist;
            nearestIdx = cIdx;
          } else if (dist < d2) {
            d2 = dist;
          }
        }
      }

      const warp = (periodicNoise(u, v, cells * 2, seedBase + 71) - 0.5) * 0.085;
      const edgeDist = Math.max(0, d2 - d1 + warp);
      const bevelMask = Math.min(1, Math.max(0, (edgeDist - 0.032) / 0.095));
      const smoothBevel = smoothstep(bevelMask);

      const macroNoise = periodicFbm(u, v, 4, seedBase + 109);
      const grainNoise = periodicNoise(u, v, 32, seedBase + 131);
      const microGrain = periodicNoise(u, v, 64, seedBase + 157);
      const mossPatch = periodicFbm(u + 0.17, v + 0.31, 6, seedBase + 193);

      const crackSignal = Math.abs(periodicNoise(u, v, 10, seedBase + 221) - 0.5);
      const crackMask = Math.max(0, 1 - crackSignal / 0.028) * smoothBevel;

      const slabHeight =
        smoothBevel * (0.62 + cellTilt[nearestIdx] * 0.14) +
        macroNoise * 0.22 +
        grainNoise * 0.11 +
        microGrain * 0.05 -
        crackMask * 0.22;

      const idx = py * size + px;
      heightField[idx] = slabHeight;

      const stoneBlend = Math.min(
        1,
        Math.max(0, cellTint[nearestIdx] * 0.72 + macroNoise * 0.38 - 0.1),
      );
      let r = lerp(pal.stoneA[0], pal.stoneB[0], stoneBlend);
      let g = lerp(pal.stoneA[1], pal.stoneB[1], stoneBlend);
      let b = lerp(pal.stoneA[2], pal.stoneB[2], stoneBlend);

      const surfaceShade = 0.86 + grainNoise * 0.18 + microGrain * 0.10;
      r *= surfaceShade;
      g *= surfaceShade;
      b *= surfaceShade;

      if (microGrain > 0.78 && smoothBevel > 0.4) {
        const peb = (microGrain - 0.78) * 2.2;
        r = lerp(r, pal.pebble[0], peb);
        g = lerp(g, pal.pebble[1], peb);
        b = lerp(b, pal.pebble[2], peb);
      }

      const seamBlend = 1 - smoothBevel;
      r = lerp(r, pal.seam[0], seamBlend * 0.92);
      g = lerp(g, pal.seam[1], seamBlend * 0.92);
      b = lerp(b, pal.seam[2], seamBlend * 0.92);

      const mossGrow =
        theme === 'ruinas' || theme === 'cidadela'
          ? Math.max(0, (mossPatch - 0.56) * 1.45) * (0.2 + seamBlend * 0.8)
          : Math.max(0, (mossPatch - 0.58) * 1.2) * seamBlend;

      const mossClamped = Math.min(0.85, mossGrow);
      r = lerp(r, pal.mossOrVein[0], mossClamped);
      g = lerp(g, pal.mossOrVein[1], mossClamped);
      b = lerp(b, pal.mossOrVein[2], mossClamped);

      if (crackMask > 0.01) {
        r = lerp(r, pal.seam[0], crackMask * 0.75);
        g = lerp(g, pal.seam[1], crackMask * 0.75);
        b = lerp(b, pal.seam[2], crackMask * 0.75);
      }

      const p4 = idx * 4;
      albedoData[p4] = clampByte(r);
      albedoData[p4 + 1] = clampByte(g);
      albedoData[p4 + 2] = clampByte(b);
      albedoData[p4 + 3] = 255;

      const baseRough = lerp(
        pal.stoneRoughMin,
        pal.stoneRoughMax,
        grainNoise * 0.7 + macroNoise * 0.3,
      );
      const finalRough = lerp(
        baseRough,
        pal.seamRough,
        Math.min(1, seamBlend * 0.8 + mossClamped * 0.6),
      );
      const roughByte = clampByte(finalRough * 255);
      roughData[p4] = roughByte;
      roughData[p4 + 1] = roughByte;
      roughData[p4 + 2] = roughByte;
      roughData[p4 + 3] = 255;

      if (emissiveData && pal.crackGlow) {
        const veinStrength =
          Math.max(0, 1 - edgeDist / 0.045) *
          Math.max(0, (mossPatch - 0.48) * 2.1);
        const glow = Math.min(1, veinStrength + crackMask * 0.45);
        emissiveData[p4] = clampByte(pal.crackGlow[0] * glow);
        emissiveData[p4 + 1] = clampByte(pal.crackGlow[1] * glow);
        emissiveData[p4 + 2] = clampByte(pal.crackGlow[2] * glow);
        emissiveData[p4 + 3] = 255;
      }
    }
  }

  albedoCtx.putImageData(albedoImg, 0, 0);

  const normalData = buildNormalFromHeight(heightField, size, pal.normalStrength);

  return {
    map: configureRepeat(
      new THREE.CanvasTexture(albedoCanvas),
      true,
      repeatX,
      repeatY,
      maxAnisotropy,
    ),
    normalMap: configureRepeat(
      new THREE.DataTexture(normalData, size, size, THREE.RGBAFormat),
      false,
      repeatX,
      repeatY,
      maxAnisotropy,
    ),
    roughnessMap: configureRepeat(
      new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat),
      false,
      repeatX,
      repeatY,
      maxAnisotropy,
    ),
    emissiveMap: emissiveData
      ? configureRepeat(
          new THREE.DataTexture(emissiveData, size, size, THREE.RGBAFormat),
          true,
          repeatX,
          repeatY,
          maxAnisotropy,
        )
      : undefined,
  };
}

export function createChasmTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const data = img.data;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const n1 = periodicFbm(u, v, 4, 701);
      const n2 = periodicNoise(u + 0.25, v, 8, 733);
      const wave = Math.sin((u * 6 + n1 * 2.4) * Math.PI * 2) * 0.5 + 0.5;
      const t = n1 * 0.65 + n2 * 0.2 + wave * 0.15;

      const p4 = (y * size + x) * 4;
      data[p4] = clampByte(lerp(4, 14, t));
      data[p4 + 1] = clampByte(lerp(18, 62, t));
      data[p4 + 2] = clampByte(lerp(38, 104, t));
      data[p4 + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 1.4);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createGroundTexture(
  baseHex: string,
  accentHex: string,
  gridHex: string,
  maxAnisotropy: number,
  repeatX = 14,
  repeatY = 14,
): THREE.CanvasTexture {
  void baseHex;
  void accentHex;
  void gridHex;
  return createPbrGroundMaps('clareira', maxAnisotropy, repeatX, repeatY).map;
}

export function createAltarRuneTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);
  const cx = size / 2;
  const cy = size / 2;

  const grad = ctx.createRadialGradient(cx, cy, 20, cx, cy, 240);
  grad.addColorStop(0, 'rgba(251, 191, 36, 0.35)');
  grad.addColorStop(0.7, 'rgba(245, 158, 11, 0.22)');
  grad.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, 215, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 175, 0, Math.PI * 2);
  ctx.stroke();

  // Geometric arcane star
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const x1 = cx + Math.cos(a) * 175;
    const y1 = cy + Math.sin(a) * 175;
    const x2 = cx + Math.cos(a + (Math.PI * 3) / 4) * 175;
    const y2 = cy + Math.sin(a + (Math.PI * 3) / 4) * 175;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Outer ticks
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * 195, cy + Math.sin(a) * 195, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#fef3c7';
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(5, 8, 20, 0.58)');
  grad.addColorStop(0.55, 'rgba(5, 8, 20, 0.22)');
  grad.addColorStop(1, 'rgba(5, 8, 20, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
