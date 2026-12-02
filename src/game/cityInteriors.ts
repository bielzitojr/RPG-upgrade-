import * as THREE from 'three';
import { CityBuildingMeta, getCityNpcSpawnSpec } from './cityBuildingRoster';
import { getCityBuildingTextures } from './cityBuildingTextures';
import {
  CityNpcActor,
  NIGHT_WATCH_CITY_NPC_IDS,
  createCityNpcMesh,
  dampAngle,
  updateCityNpcs,
} from './cityNpcs';
import { CityBuildingKind } from './rustEngineBridge';

export interface InteriorBoxCollider {
  x: number;
  z: number;
  hx: number;
  hz: number;
}

export interface InteriorNpcEntryMotion {
  actor: CityNpcActor;
  targetX: number;
  targetZ: number;
  targetYaw: number;
  delayTimer: number;
  waypoints: Array<[number, number]>;
  waypointIdx: number;
  active: boolean;
}

export interface ActiveInteriorScene {
  meta: CityBuildingMeta;
  group: THREE.Group;
  halfW: number;
  halfD: number;
  spawnX: number;
  spawnZ: number;
  spawnYaw: number;
  exitDoorX: number;
  exitDoorZ: number;
  doorPivot: THREE.Group;
  doorOpenAngle: number;
  colliders: InteriorBoxCollider[];
  npcs: CityNpcActor[];
  enteringNpcs: InteriorNpcEntryMotion[];
  animatedSpinners: Array<{ mesh: THREE.Object3D; speed: number; axis: 'x' | 'y' | 'z' }>;
  animatedFloaters: Array<{ mesh: THREE.Object3D; baseY: number; amp: number; speed: number }>;
  flickerLights: Array<{ light: THREE.PointLight; baseIntensity: number; phase: number }>;
  ownedGeometries: THREE.BufferGeometry[];
  ownedMaterials: THREE.Material[];
}

function getRoomDimensions(kind: CityBuildingKind): { w: number; d: number } {
  switch (kind) {
    case 'taverna':
    case 'mercado':
    case 'biblioteca':
    case 'templo':
    case 'guilda':
      return { w: 12.0, d: 9.6 };
    case 'casa_nobre':
    case 'alquimista':
    case 'herbalista':
    case 'ferreiro':
    case 'padaria':
    case 'oficina':
    case 'observatorio':
      return { w: 10.4, d: 8.6 };
    case 'torre_mago':
      return { w: 9.8, d: 9.0 };
    case 'casa':
    default:
      return { w: 9.2, d: 8.0 };
  }
}

function computeInteriorEntryPath(
  halfW: number,
  halfD: number,
  colliders: ReadonlyArray<InteriorBoxCollider>,
  startX: number,
  startZ: number,
  targetX: number,
  targetZ: number,
): Array<[number, number]> {
  const step = 0.44;
  const minX = -halfW + 0.55;
  const maxX = halfW - 0.55;
  const minZ = -halfD + 0.55;
  const maxZ = halfD - 0.55;
  const cols = Math.max(3, Math.floor((maxX - minX) / step) + 1);
  const rows = Math.max(3, Math.floor((maxZ - minZ) / step) + 1);

  const toCol = (x: number) =>
    Math.max(0, Math.min(cols - 1, Math.round((x - minX) / step)));
  const toRow = (z: number) =>
    Math.max(0, Math.min(rows - 1, Math.round((z - minZ) / step)));
  const toX = (c: number) => Math.min(maxX, minX + c * step);
  const toZ = (r: number) => Math.min(maxZ, minZ + r * step);

  const isBlocked = (c: number, r: number): boolean => {
    const gx = toX(c);
    const gz = toZ(r);
    for (let i = 0; i < colliders.length; i++) {
      const b = colliders[i];
      if (Math.abs(gx - b.x) < b.hx - 0.14 && Math.abs(gz - b.z) < b.hz - 0.14) {
        return true;
      }
    }
    return false;
  };

  const sc = toCol(startX);
  const sr = toRow(startZ);
  const gc = toCol(targetX);
  const gr = toRow(targetZ);

  const total = cols * rows;
  const startIdx = sr * cols + sc;
  const goalIdx = gr * cols + gc;
  const visited = new Uint8Array(total);
  const parent = new Int32Array(total).fill(-1);
  const queue: number[] = [startIdx];
  visited[startIdx] = 1;

  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ];

  let foundIdx = -1;
  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    if (cur === goalIdx) {
      foundIdx = cur;
      break;
    }
    const cc = cur % cols;
    const cr = Math.floor(cur / cols);
    for (let d = 0; d < dirs.length; d++) {
      const nc = cc + dirs[d][0];
      const nr = cr + dirs[d][1];
      if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
      const nIdx = nr * cols + nc;
      if (visited[nIdx]) continue;
      if (nIdx !== goalIdx && isBlocked(nc, nr)) continue;
      if (dirs[d][0] !== 0 && dirs[d][1] !== 0) {
        if (isBlocked(cc + dirs[d][0], cr) || isBlocked(cc, cr + dirs[d][1])) {
          continue;
        }
      }
      visited[nIdx] = 1;
      parent[nIdx] = cur;
      queue.push(nIdx);
    }
  }

  const pts: Array<[number, number]> = [[startX, startZ]];
  if (foundIdx !== -1) {
    const rawCells: Array<[number, number]> = [];
    let trace = foundIdx;
    while (trace !== -1 && trace !== startIdx) {
      const tc = trace % cols;
      const tr = Math.floor(trace / cols);
      rawCells.push([toX(tc), toZ(tr)]);
      trace = parent[trace];
    }
    rawCells.reverse();
    // Simplifica pontos colineares intermediários
    for (let i = 0; i < rawCells.length - 1; i++) {
      const prev = pts[pts.length - 1];
      const cur = rawCells[i];
      const next = rawCells[i + 1];
      const dx1 = cur[0] - prev[0];
      const dz1 = cur[1] - prev[1];
      const dx2 = next[0] - cur[0];
      const dz2 = next[1] - cur[1];
      if (Math.abs(dx1 * dz2 - dz1 * dx2) > 0.02) {
        pts.push(cur);
      }
    }
  }
  pts.push([targetX, targetZ]);
  return pts;
}

export function buildInteriorScene(
  meta: CityBuildingMeta,
  shadowTex: THREE.Texture,
  presentResidentIds: ReadonlySet<string>,
  enteringResidentIds: ReadonlySet<string> = new Set(),
): ActiveInteriorScene {
  const group = new THREE.Group();
  const { w, d } = getRoomDimensions(meta.kind);
  const halfW = w * 0.5;
  const halfD = d * 0.5;
  const wallH = 3.7;

  const ownedGeometries: THREE.BufferGeometry[] = [];
  const ownedMaterials: THREE.Material[] = [];
  const colliders: InteriorBoxCollider[] = [];
  const animatedSpinners: ActiveInteriorScene['animatedSpinners'] = [];
  const animatedFloaters: ActiveInteriorScene['animatedFloaters'] = [];
  const flickerLights: ActiveInteriorScene['flickerLights'] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    ownedGeometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    ownedMaterials.push(m);
    return m;
  };

  const tex =
    typeof document !== 'undefined' ? getCityBuildingTextures() : null;

  const isStoneFloor =
    meta.kind === 'templo' ||
    meta.kind === 'torre_mago' ||
    meta.kind === 'observatorio' ||
    meta.kind === 'ferreiro' ||
    meta.kind === 'mercado' ||
    meta.kind === 'herbalista';

  // Paleta de materiais arquitetônicos e temáticos
  const floorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color:
        meta.kind === 'templo'
          ? 0x94a3b8
          : meta.kind === 'torre_mago' || meta.kind === 'observatorio'
            ? 0x475569
            : meta.kind === 'ferreiro'
              ? 0x52525b
              : meta.kind === 'mercado'
                ? 0x78716c
                : meta.kind === 'herbalista'
                  ? 0x64748b
                  : 0x714728,
      map: isStoneFloor ? tex?.stoneMap ?? null : tex?.woodMap ?? null,
      roughness: isStoneFloor ? 0.86 : 0.76,
      metalness: 0.05,
    }),
  );
  const plankAltMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isStoneFloor ? 0x3f3f46 : 0x57331a,
      roughness: 0.85,
      metalness: 0.05,
    }),
  );
  const wallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color:
        meta.kind === 'torre_mago' || meta.kind === 'observatorio'
          ? 0x334155
          : meta.kind === 'templo'
            ? 0xf1f5f9
            : meta.kind === 'ferreiro'
              ? 0x9ca3af
              : meta.kind === 'padaria'
                ? 0xefd7be
                : meta.kind === 'herbalista'
                  ? 0xdcfce7
                  : 0xe7dcc8,
      map:
        meta.kind === 'ferreiro'
          ? tex?.brickMap ?? null
          : meta.kind === 'templo' ||
              meta.kind === 'torre_mago' ||
              meta.kind === 'observatorio'
            ? tex?.stoneMap ?? null
            : tex?.plasterMap ?? null,
      roughness: 0.88,
      metalness: 0.03,
    }),
  );
  const brickMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc26d58,
      map: tex?.brickMap ?? null,
      roughness: 0.88,
      metalness: 0.04,
    }),
  );
  const wainscotMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: meta.kind === 'templo' ? 0x475569 : 0x4a2c16,
      map: meta.kind === 'templo' ? tex?.stoneMap ?? null : tex?.woodMap ?? null,
      roughness: 0.84,
      metalness: 0.05,
    }),
  );
  const oakMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x85512a,
      map: tex?.woodMap ?? null,
      roughness: 0.76,
      metalness: 0.05,
    }),
  );
  const darkWoodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3f2412,
      map: tex?.woodMap ?? null,
      roughness: 0.84,
      metalness: 0.05,
    }),
  );
  const stoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x57534e,
      map: tex?.stoneMap ?? null,
      roughness: 0.86,
      metalness: 0.07,
    }),
  );
  const marbleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.38,
      metalness: 0.08,
    }),
  );
  const ironMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.42,
      metalness: 0.78,
    }),
  );
  const steelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.24,
      metalness: 0.88,
    }),
  );
  const copperMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc8743c,
      roughness: 0.28,
      metalness: 0.82,
    }),
  );
  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0x78350f,
      emissiveIntensity: 0.32,
      roughness: 0.28,
      metalness: 0.8,
    }),
  );
  const fireGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf97316,
      emissiveIntensity: 2.0,
      roughness: 0.25,
    }),
  );
  const arcaneGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.65,
      roughness: 0.2,
    }),
  );
  const violetGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd8b4fe,
      emissive: 0x9333ea,
      emissiveIntensity: 1.5,
      roughness: 0.22,
    }),
  );
  const emeraldGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x6ee7b7,
      emissive: 0x10b981,
      emissiveIntensity: 1.4,
      roughness: 0.24,
    }),
  );
  const rubyGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfb7185,
      emissive: 0xe11d48,
      emissiveIntensity: 1.35,
      roughness: 0.24,
    }),
  );
  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xbae6fd,
      emissive: 0x0e7490,
      emissiveIntensity: 0.22,
      roughness: 0.12,
      metalness: 0.1,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    }),
  );
  const soilMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x452b18,
      roughness: 0.95,
      metalness: 0.01,
    }),
  );
  const foliageMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x16a34a,
      roughness: 0.82,
      metalness: 0.02,
    }),
  );
  const leafDarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x15803d,
      roughness: 0.84,
      metalness: 0.02,
    }),
  );
  const burlapMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc2a378,
      roughness: 0.92,
    }),
  );
  const breadCrustMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.72,
    }),
  );
  const pastryMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      roughness: 0.68,
    }),
  );
  const terracottaMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb45309,
      roughness: 0.84,
    }),
  );
  const waterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.45,
      roughness: 0.15,
      metalness: 0.25,
    }),
  );
  const rugColor =
    meta.kind === 'templo'
      ? 0x1d4ed8
      : meta.kind === 'torre_mago' || meta.kind === 'observatorio'
        ? 0x4338ca
        : meta.kind === 'guilda'
          ? 0x991b1b
          : meta.kind === 'herbalista' || meta.kind === 'alquimista'
            ? 0x0f766e
            : meta.kind === 'padaria'
              ? 0xb45309
              : meta.kind === 'mercado'
                ? 0x92400e
                : meta.kind === 'casa_nobre'
                  ? 0x7c2d12
                  : 0x9a3412;
  const rugMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: rugColor,
      roughness: 0.88,
      metalness: 0.02,
    }),
  );
  const clothMat = trackMat(
    new THREE.MeshStandardMaterial({
      color:
        meta.kind === 'casa_nobre'
          ? 0xb91c1c
          : meta.kind === 'templo'
            ? 0x1d4ed8
            : meta.kind === 'torre_mago'
              ? 0x4338ca
              : meta.kind === 'herbalista'
                ? 0x15803d
                : 0x2563eb,
      roughness: 0.84,
    }),
  );
  const creamMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.88,
    }),
  );
  const parchmentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      roughness: 0.82,
    }),
  );
  const leatherMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x6b3a1e,
      roughness: 0.78,
    }),
  );

  // 1. Piso principal + juntas/ripas + tapete (exceto ferreiro que tem chão de oficina mineral)
  const floor = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(w, 0.24, d)),
    floorMat,
  );
  floor.position.set(0, -0.12, 0);
  floor.receiveShadow = true;
  floor.userData.ppCategory = 'terrain';
  group.add(floor);

  const plankStripGeo = trackGeo(new THREE.BoxGeometry(w - 0.5, 0.014, 0.2));
  for (let pz = -halfD + 0.75; pz <= halfD - 0.75; pz += 1.05) {
    const strip = new THREE.Mesh(plankStripGeo, plankAltMat);
    strip.position.set(0, 0.007, pz);
    strip.receiveShadow = true;
    strip.userData.ppCategory = 'terrain';
    group.add(strip);
  }

  if (meta.kind === 'templo') {
    // Passadeira longa central até o altar
    const runner = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.9, 0.024, d - 1.8)),
      rugMat,
    );
    runner.position.set(0, 0.014, 0.35);
    const runnerBorder = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.14, 0.018, d - 1.65)),
      goldMat,
    );
    runnerBorder.position.set(0, 0.01, 0.35);
    group.add(runnerBorder, runner);
  } else if (meta.kind !== 'ferreiro' && meta.kind !== 'herbalista') {
    const rugW = meta.kind === 'mercado' ? w * 0.32 : w * 0.46;
    const rugD = meta.kind === 'mercado' ? d * 0.62 : d * 0.44;
    const rug = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(rugW, 0.024, rugD)),
      rugMat,
    );
    rug.position.set(0, 0.015, 0.25);
    rug.receiveShadow = true;
    const rugBorder = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(rugW + 0.24, 0.018, rugD + 0.24)),
      goldMat,
    );
    rugBorder.position.set(0, 0.01, 0.25);
    rugBorder.receiveShadow = true;
    group.add(rugBorder, rug);
  }

  // 2. Paredes (fundo, laterais e meia-parede frontal com porta de saída)
  const wallT = 0.34;
  const backWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(w + wallT * 2, wallH, wallT)),
    wallMat,
  );
  backWall.position.set(0, wallH * 0.5, -halfD - wallT * 0.5);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  backWall.userData.ppCategory = 'building';

  const backTrim = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(w, 0.94, 0.08)),
    wainscotMat,
  );
  backTrim.position.set(0, 0.47, -halfD + 0.04);
  group.add(backWall, backTrim);

  // Pilastras de madeira/pedra nas paredes
  const postGeo = trackGeo(new THREE.BoxGeometry(0.22, wallH, 0.14));
  for (const px of [-halfW + 0.12, -halfW * 0.45, halfW * 0.45, halfW - 0.12]) {
    const p = new THREE.Mesh(postGeo, darkWoodMat);
    p.position.set(px, wallH * 0.5, -halfD + 0.05);
    group.add(p);
  }

  [-1, 1].forEach((side) => {
    const sideWall = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(wallT, wallH, d)),
      wallMat,
    );
    sideWall.position.set(side * (halfW + wallT * 0.5), wallH * 0.5, 0);
    sideWall.castShadow = true;
    sideWall.receiveShadow = true;
    sideWall.userData.ppCategory = 'building';

    const sideTrim = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.08, 0.94, d - 0.1)),
      wainscotMat,
    );
    sideTrim.position.set(side * (halfW - 0.04), 0.47, 0);

    // Janela temática nas paredes laterais
    const winW = meta.kind === 'herbalista' ? 2.4 : 1.25;
    const winH = meta.kind === 'templo' ? 1.65 : 1.08;
    const winFrame = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.12, winH + 0.18, winW + 0.18)),
      darkWoodMat,
    );
    winFrame.position.set(side * (halfW - 0.03), 2.22, -0.3);
    const winPane = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.14, winH, winW)),
      meta.kind === 'torre_mago' || meta.kind === 'observatorio'
        ? arcaneGlowMat
        : meta.kind === 'herbalista'
          ? glassMat
          : meta.kind === 'templo'
            ? goldMat
            : fireGlowMat,
    );
    winPane.position.set(side * (halfW - 0.04), 2.22, -0.3);

    group.add(sideWall, sideTrim, winFrame, winPane);
  });

  // Vigas aéreas (teto aberto para câmera isométrica) + lustre central
  const beamGeo = trackGeo(new THREE.BoxGeometry(w + 0.2, 0.2, 0.22));
  for (const bz of [-halfD + 1.15, 0, halfD - 1.15]) {
    const beam = new THREE.Mesh(beamGeo, darkWoodMat);
    beam.position.set(0, wallH - 0.1, bz);
    beam.castShadow = true;
    group.add(beam);
  }

  // Lustre metálico central suspenso (sem obstruir piso)
  const chandRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.55, 0.045, 6, 18)),
    meta.kind === 'templo' || meta.kind === 'casa_nobre' ? goldMat : ironMat,
  );
  chandRing.rotation.x = Math.PI * 0.5;
  chandRing.position.set(0, 3.35, 0);
  group.add(chandRing);
  for (let c = 0; c < 4; c++) {
    const ca = (c / 4) * Math.PI * 2;
    const cx = Math.cos(ca) * 0.52;
    const cz = Math.sin(ca) * 0.52;
    const bulb = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.075, 6, 6)),
      meta.kind === 'torre_mago' || meta.kind === 'observatorio'
        ? arcaneGlowMat
        : fireGlowMat,
    );
    bulb.position.set(cx, 3.43, cz);
    group.add(bulb);
  }

  // Parede frontal rebaixada + porta sul de saída
  const frontSideSpan = (w - 2.3) * 0.5;
  [-1, 1].forEach((side) => {
    const frontLow = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(frontSideSpan, 1.05, wallT)),
      wainscotMat,
    );
    frontLow.position.set(
      side * (1.15 + frontSideSpan * 0.5),
      0.525,
      halfD + wallT * 0.5,
    );
    frontLow.castShadow = true;
    frontLow.receiveShadow = true;
    group.add(frontLow);
  });

  const exitDoorZ = halfD - 0.15;
  const doorPostGeo = trackGeo(new THREE.BoxGeometry(0.24, 2.55, 0.34));
  [-1.08, 1.08].forEach((px) => {
    const post = new THREE.Mesh(doorPostGeo, darkWoodMat);
    post.position.set(px, 1.275, halfD + 0.04);
    post.castShadow = true;
    group.add(post);
  });
  const doorLintel = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.55, 0.28, 0.38)),
    darkWoodMat,
  );
  doorLintel.position.set(0, 2.6, halfD + 0.04);
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.94, 0, halfD + 0.16);
  const doorPanel = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.88, 2.36, 0.12)),
    oakMat,
  );
  doorPanel.position.set(0.94, 1.18, 0);
  const doorHandle = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.08, 8, 8)),
    goldMat,
  );
  doorHandle.position.set(1.66, 1.1, -0.08);
  doorPivot.add(doorPanel, doorHandle);
  const welcomeMat = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.1, 0.03, 1.1)),
    goldMat,
  );
  welcomeMat.position.set(0, 0.02, halfD - 0.55);
  const doorLantern = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.18, 0)),
    fireGlowMat,
  );
  doorLantern.position.set(0, 2.32, halfD - 0.12);
  group.add(doorLintel, doorPivot, welcomeMat, doorLantern);

  // === HELPERS DE MOBILIÁRIO COMPOSTO ===
  const addTable = (
    tx: number,
    tz: number,
    tw = 1.6,
    td = 1.0,
    prop?:
      | 'mugs'
      | 'book'
      | 'potions'
      | 'bread'
      | 'tools'
      | 'map'
      | 'candles'
      | 'meal'
      | 'tea',
    withStools = false,
  ) => {
    const tGroup = new THREE.Group();
    tGroup.position.set(tx, 0, tz);
    const top = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(tw, 0.12, td)),
      oakMat,
    );
    top.position.y = 0.78;
    top.castShadow = true;
    top.receiveShadow = true;
    tGroup.add(top);

    const legGeo = trackGeo(new THREE.BoxGeometry(0.12, 0.74, 0.12));
    [
      [-tw * 0.42, -td * 0.38],
      [tw * 0.42, -td * 0.38],
      [-tw * 0.42, td * 0.38],
      [tw * 0.42, td * 0.38],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, darkWoodMat);
      leg.position.set(lx, 0.37, lz);
      leg.castShadow = true;
      tGroup.add(leg);
    });

    if (withStools) {
      [-tw * 0.3, tw * 0.3].forEach((sx) => {
        const stoolSeat = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 8)),
          oakMat,
        );
        stoolSeat.position.set(sx, 0.46, td * 0.5 + 0.26);
        const stoolLeg = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.08, 0.12, 0.44, 6)),
          darkWoodMat,
        );
        stoolLeg.position.set(sx, 0.22, td * 0.5 + 0.26);
        tGroup.add(stoolSeat, stoolLeg);
      });
    }

    if (prop === 'candles') {
      const holder = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.12, 0.15, 0.05, 8)),
        goldMat,
      );
      holder.position.set(0, 0.86, 0);
      const candle = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.05, 0.06, 0.24, 6)),
        creamMat,
      );
      candle.position.set(0, 0.99, 0);
      const flame = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.065, 6, 6)),
        fireGlowMat,
      );
      flame.position.set(0, 1.15, 0);
      tGroup.add(holder, candle, flame);
    } else if (prop === 'mugs') {
      [-0.36, 0.32].forEach((mx, idx) => {
        const mz = idx === 0 ? 0.14 : -0.14;
        const mug = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.095, 0.105, 0.24, 8)),
          idx === 0 ? goldMat : oakMat,
        );
        mug.position.set(mx, 0.96, mz);
        const foam = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 8)),
          creamMat,
        );
        foam.position.set(mx, 1.09, mz);
        tGroup.add(mug, foam);
      });
      const plate = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.2, 0.16, 0.04, 10)),
        creamMat,
      );
      plate.position.set(0, 0.86, 0);
      const loaf = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.08, 0.14, 4, 8)),
        breadCrustMat,
      );
      loaf.rotation.z = Math.PI * 0.5;
      loaf.position.set(0, 0.92, 0);
      tGroup.add(plate, loaf);
    } else if (prop === 'book') {
      const book = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.52, 0.07, 0.38)),
        clothMat,
      );
      book.position.set(-0.18, 0.88, 0.05);
      book.rotation.y = 0.18;
      const pages = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.46, 0.08, 0.32)),
        parchmentMat,
      );
      pages.position.set(-0.18, 0.895, 0.05);
      pages.rotation.y = 0.18;
      const candle = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.045, 0.055, 0.2, 6)),
        creamMat,
      );
      candle.position.set(0.38, 0.94, -0.14);
      const flame = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.055, 6, 6)),
        fireGlowMat,
      );
      flame.position.set(0.38, 1.07, -0.14);
      tGroup.add(book, pages, candle, flame);
    } else if (prop === 'potions') {
      [
        [-0.45, 0.1, rubyGlowMat],
        [-0.1, -0.12, arcaneGlowMat],
        [0.24, 0.08, emeraldGlowMat],
        [0.52, -0.06, goldMat],
      ].forEach(([px, pz, mat]) => {
        const body = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(0.105, 8, 8)),
          mat as THREE.Material,
        );
        body.position.set(px as number, 0.94, pz as number);
        const neck = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.038, 0.048, 0.09, 6)),
          creamMat,
        );
        neck.position.set(px as number, 1.06, pz as number);
        tGroup.add(body, neck);
      });
    } else if (prop === 'bread') {
      // Tabuleiro de massa enfarinhado + rolo de massa + pães assados
      const flourPatch = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.36, 0.38, 0.015, 12)),
        creamMat,
      );
      flourPatch.position.set(-0.34, 0.85, 0);
      const dough = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.14, 8, 6)),
        parchmentMat,
      );
      dough.scale.set(1.2, 0.55, 1.0);
      dough.position.set(-0.34, 0.89, 0.04);
      const pin = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.44, 8)),
        oakMat,
      );
      pin.rotation.z = Math.PI * 0.5;
      pin.rotation.y = 0.35;
      pin.position.set(0.32, 0.88, 0.12);
      const loaf = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.11, 0.22, 4, 8)),
        breadCrustMat,
      );
      loaf.rotation.z = Math.PI * 0.5;
      loaf.position.set(0.35, 0.93, -0.18);
      tGroup.add(flourPatch, dough, pin, loaf);
    } else if (prop === 'tools') {
      // Morsa de metal, martelo, serra e engrenagens de latão
      const vise = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.24, 0.18, 0.2)),
        ironMat,
      );
      vise.position.set(-tw * 0.36, 0.91, td * 0.32);
      const handle = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.025, 0.03, 0.42, 6)),
        oakMat,
      );
      handle.rotation.z = Math.PI * 0.5;
      handle.rotation.y = 0.4;
      handle.position.set(-0.15, 0.87, 0.08);
      const head = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.12, 0.12, 0.2)),
        steelMat,
      );
      head.rotation.y = 0.4;
      head.position.set(-0.32, 0.9, 0.15);
      const gearA = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.16, 0.045, 6, 12)),
        goldMat,
      );
      gearA.rotation.x = Math.PI * 0.5;
      gearA.position.set(0.36, 0.88, -0.06);
      const plank = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.75, 0.05, 0.22)),
        pastryMat,
      );
      plank.rotation.y = -0.15;
      plank.position.set(0.1, 0.86, 0.2);
      tGroup.add(vise, handle, head, gearA, plank);
    } else if (prop === 'map') {
      const scroll = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(tw * 0.74, 0.04, td * 0.68)),
        parchmentMat,
      );
      scroll.position.set(0, 0.86, 0);
      const pinA = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.075, 0.2, 6)),
        rubyGlowMat,
      );
      pinA.position.set(-0.28, 0.98, 0.12);
      const pinB = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.075, 0.2, 6)),
        arcaneGlowMat,
      );
      pinB.position.set(0.32, 0.98, -0.14);
      const compass = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.13, 0.13, 0.05, 10)),
        goldMat,
      );
      compass.position.set(0.58, 0.88, 0.24);
      tGroup.add(scroll, pinA, pinB, compass);
    } else if (prop === 'meal') {
      [-0.36, 0.36].forEach((px) => {
        const plate = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.18, 0.14, 0.04, 10)),
          creamMat,
        );
        plate.position.set(px, 0.86, 0);
        tGroup.add(plate);
      });
      const pot = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 0.16, 10)),
        copperMat,
      );
      pot.position.set(0, 0.92, -0.14);
      const loaf = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.075, 0.15, 4, 8)),
        breadCrustMat,
      );
      loaf.rotation.z = Math.PI * 0.5;
      loaf.position.set(0, 0.91, 0.16);
      tGroup.add(pot, loaf);
    } else if (prop === 'tea') {
      const pot = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.14, 10, 8)),
        copperMat,
      );
      pot.position.set(-0.22, 0.95, 0);
      const mortar = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.14, 0.1, 0.14, 10)),
        stoneMat,
      );
      mortar.position.set(0.28, 0.91, 0.08);
      const herb = new THREE.Mesh(
        trackGeo(new THREE.DodecahedronGeometry(0.11, 0)),
        foliageMat,
      );
      herb.position.set(0.06, 0.93, -0.18);
      tGroup.add(pot, mortar, herb);
    }

    tGroup.userData.ppCategory = 'prop';
    group.add(tGroup);
    colliders.push({
      x: tx,
      z: tz,
      hx: tw * 0.5 + 0.34,
      hz: td * 0.5 + (withStools ? 0.54 : 0.34),
    });
  };

  const addBed = (bx: number, bz: number, yaw = 0, ornate = false) => {
    const bed = new THREE.Group();
    bed.position.set(bx, 0, bz);
    bed.rotation.y = yaw;
    const frame = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.18, 0.36, 2.0)),
      darkWoodMat,
    );
    frame.position.y = 0.22;
    frame.castShadow = true;
    const headboard = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.22, ornate ? 1.15 : 0.86, 0.14)),
      oakMat,
    );
    headboard.position.set(0, ornate ? 0.6 : 0.45, -0.95);
    const mattress = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.06, 0.16, 1.84)),
      creamMat,
    );
    mattress.position.set(0, 0.44, 0.02);
    const blanket = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.08, 0.18, 1.22)),
      clothMat,
    );
    blanket.position.set(0, 0.46, 0.32);
    const pillow = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.76, 0.14, 0.38)),
      creamMat,
    );
    pillow.position.set(0, 0.54, -0.62);
    bed.add(frame, headboard, mattress, blanket, pillow);

    if (ornate) {
      [-0.55, 0.55].forEach((px) => {
        const finial = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(0.08, 8, 8)),
          goldMat,
        );
        finial.position.set(px, 1.24, -0.95);
        bed.add(finial);
      });
    }

    bed.userData.ppCategory = 'prop';
    group.add(bed);
    const rot = Math.abs(Math.sin(yaw)) > 0.5;
    colliders.push({
      x: bx,
      z: bz,
      hx: (rot ? 1.0 : 0.6) + 0.32,
      hz: (rot ? 0.6 : 1.0) + 0.32,
    });
  };

  const addHearth = (
    hx: number,
    hz: number,
    style: 'fireplace' | 'forge' | 'oven' | 'hearth_pot',
  ) => {
    const hearth = new THREE.Group();
    hearth.position.set(hx, 0, hz);

    const bodyMat = style === 'oven' ? brickMat : stoneMat;
    const base = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.15, style === 'oven' ? 1.55 : 1.38, 0.96)),
      bodyMat,
    );
    base.position.y = style === 'oven' ? 0.775 : 0.69;
    base.castShadow = true;

    const chimney = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.08, 2.3, 0.72)),
      bodyMat,
    );
    chimney.position.set(0, 2.52, -0.08);

    const cavity = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.16, 0.72, 0.32)),
      ironMat,
    );
    cavity.position.set(0, style === 'oven' ? 0.92 : 0.44, 0.35);

    const fire = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.98, 0.5, 0.24)),
      fireGlowMat,
    );
    fire.position.set(0, style === 'oven' ? 0.9 : 0.4, 0.42);
    hearth.add(base, chimney, cavity, fire);

    if (style === 'oven') {
      // Capô arqueado do forno de tijolos + pá de padeiro encostada
      const dome = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.95, 1.05, 0.55, 12)),
        brickMat,
      );
      dome.position.set(0, 1.72, -0.05);
      const ledge = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.6, 0.1, 0.38)),
        stoneMat,
      );
      ledge.position.set(0, 0.56, 0.58);
      const peelStick = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 1.65, 6)),
        oakMat,
      );
      peelStick.position.set(1.22, 0.82, 0.38);
      peelStick.rotation.z = -0.16;
      const peelBlade = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.32, 0.04, 0.38)),
        oakMat,
      );
      peelBlade.position.set(1.36, 0.16, 0.38);
      hearth.add(dome, ledge, peelStick, peelBlade);
    } else if (style === 'forge') {
      // Coifa metálica e fole lateral
      const hood = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.58, 1.25, 0.75, 4)),
        ironMat,
      );
      hood.rotation.y = Math.PI * 0.25;
      hood.position.set(0, 1.75, 0.15);
      const bellows = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.36, 0.75, 4)),
        leatherMat,
      );
      bellows.rotation.z = Math.PI * 0.5;
      bellows.position.set(-1.35, 0.9, 0.1);
      hearth.add(hood, bellows);
    } else if (style === 'hearth_pot') {
      const pot = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.24, 10, 8)),
        ironMat,
      );
      pot.position.set(0, 0.58, 0.44);
      const mantel = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.28, 0.12, 1.05)),
        oakMat,
      );
      mantel.position.set(0, 1.42, 0.04);
      hearth.add(pot, mantel);
    } else {
      const mantel = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.28, 0.12, 1.05)),
        oakMat,
      );
      mantel.position.set(0, 1.42, 0.04);
      hearth.add(mantel);
    }

    const fLight = new THREE.PointLight(0xfb923c, 1.95, 10.5, 1.6);
    fLight.position.set(hx, 1.15, hz + 0.9);
    group.add(hearth, fLight);
    flickerLights.push({ light: fLight, baseIntensity: 1.95, phase: 0.7 + hx });
    colliders.push({ x: hx, z: hz, hx: 1.35, hz: 0.85 });
  };

  const addBookcase = (
    sx: number,
    sz: number,
    sw: number,
    sh: number,
    sd: number,
  ) => {
    const caseMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(sw, sh, sd)),
      darkWoodMat,
    );
    caseMesh.position.set(sx, sh * 0.5, sz);
    caseMesh.castShadow = true;
    caseMesh.receiveShadow = true;
    group.add(caseMesh);

    const bookColors = [0xb91c1c, 0x1d4ed8, 0x047857, 0xd97706, 0x7c3aed];
    const rows = sh > 2.2 ? 4 : 3;
    for (let row = 0; row < rows; row++) {
      const bRow = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(sw * 0.86, 0.26, sd + 0.06)),
        trackMat(
          new THREE.MeshStandardMaterial({
            color: bookColors[(row + Math.abs(Math.round(sx))) % bookColors.length],
            roughness: 0.74,
          }),
        ),
      );
      bRow.position.set(sx, 0.55 + row * 0.54, sz);
      group.add(bRow);
    }
    colliders.push({ x: sx, z: sz, hx: sw * 0.5 + 0.3, hz: sd * 0.5 + 0.3 });
  };

  const addChest = (cx: number, cz: number, yaw = 0) => {
    const chest = new THREE.Group();
    chest.position.set(cx, 0, cz);
    chest.rotation.y = yaw;
    const base = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.95, 0.5, 0.58)),
      oakMat,
    );
    base.position.y = 0.25;
    base.castShadow = true;
    const lid = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.29, 0.29, 0.95, 8, 1, false, 0, Math.PI)),
      darkWoodMat,
    );
    lid.rotation.z = Math.PI * 0.5;
    lid.position.y = 0.5;
    const lock = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.14, 0.16, 0.08)),
      goldMat,
    );
    lock.position.set(0, 0.45, 0.3);
    chest.add(base, lid, lock);
    group.add(chest);
    const rot = Math.abs(Math.sin(yaw)) > 0.5;
    colliders.push({
      x: cx,
      z: cz,
      hx: (rot ? 0.32 : 0.5) + 0.28,
      hz: (rot ? 0.5 : 0.32) + 0.28,
    });
  };

  const addBarrel = (bx: number, bz: number, horiz = false) => {
    const barrel = new THREE.Group();
    barrel.position.set(bx, 0, bz);
    const body = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.34, 0.32, 0.82, 10)),
      oakMat,
    );
    const hoopA = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.355, 0.355, 0.07, 10)),
      ironMat,
    );
    const hoopB = hoopA.clone();
    if (horiz) {
      body.rotation.z = Math.PI * 0.5;
      body.position.y = 0.42;
      hoopA.rotation.z = Math.PI * 0.5;
      hoopA.position.set(-0.22, 0.42, 0);
      hoopB.rotation.z = Math.PI * 0.5;
      hoopB.position.set(0.22, 0.42, 0);
      const tap = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.14, 6)),
        goldMat,
      );
      tap.rotation.x = Math.PI * 0.5;
      tap.position.set(0, 0.32, 0.36);
      barrel.add(tap);
    } else {
      body.position.y = 0.41;
      hoopA.position.y = 0.18;
      hoopB.position.y = 0.64;
    }
    barrel.add(body, hoopA, hoopB);
    group.add(barrel);
    return barrel;
  };

  const addPlanterBox = (
    px: number,
    pz: number,
    pw: number,
    pd: number,
    variant: 'herbs' | 'flowers',
  ) => {
    const planter = new THREE.Group();
    planter.position.set(px, 0, pz);
    const box = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(pw, 0.46, pd)),
      oakMat,
    );
    box.position.y = 0.23;
    box.castShadow = true;
    const soil = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(pw - 0.18, 0.08, pd - 0.18)),
      soilMat,
    );
    soil.position.y = 0.44;
    planter.add(box, soil);

    const cols = Math.max(2, Math.floor(pw / 0.72));
    for (let c = 0; c < cols; c++) {
      const fx = -pw * 0.34 + (c / Math.max(1, cols - 1)) * (pw * 0.68);
      for (const fz of [-pd * 0.22, pd * 0.22]) {
        const bush = new THREE.Mesh(
          trackGeo(new THREE.DodecahedronGeometry(0.22, 0)),
          (c + (fz > 0 ? 1 : 0)) % 2 === 0 ? foliageMat : leafDarkMat,
        );
        bush.position.set(fx, 0.62, fz);
        planter.add(bush);

        if (variant === 'flowers' || c % 2 === 1) {
          const blossom = new THREE.Mesh(
            trackGeo(new THREE.SphereGeometry(0.08, 6, 6)),
            c % 3 === 0
              ? rubyGlowMat
              : c % 3 === 1
                ? violetGlowMat
                : arcaneGlowMat,
          );
          blossom.position.set(fx, 0.84, fz);
          planter.add(blossom);
        }
      }
    }
    group.add(planter);
    colliders.push({ x: px, z: pz, hx: pw * 0.5 + 0.3, hz: pd * 0.5 + 0.3 });
  };

  const addWeaponRack = (rx: number, rz: number, yaw = 0) => {
    const rack = new THREE.Group();
    rack.position.set(rx, 0, rz);
    rack.rotation.y = yaw;
    const base = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.2, 0.14, 0.56)),
      darkWoodMat,
    );
    base.position.y = 0.07;
    const postL = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.12, 1.85, 0.14)),
      darkWoodMat,
    );
    postL.position.set(-1.0, 0.95, 0);
    const postR = postL.clone();
    postR.position.x = 1.0;
    const rail = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.15, 0.12, 0.12)),
      oakMat,
    );
    rail.position.set(0, 1.32, 0);
    rack.add(base, postL, postR, rail);

    // Espadas e machado expostos
    [-0.62, 0.0, 0.62].forEach((wx, idx) => {
      const blade = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.1, 1.15, 0.04)),
        steelMat,
      );
      blade.position.set(wx, 0.85, 0.08);
      const guard = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.32, 0.06, 0.08)),
        goldMat,
      );
      guard.position.set(wx, 1.42, 0.08);
      const grip = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 6)),
        leatherMat,
      );
      grip.position.set(wx, 1.56, 0.08);
      rack.add(blade, guard, grip);
      if (idx === 1) {
        const shield = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.38, 0.38, 0.06, 12)),
          ironMat,
        );
        shield.rotation.x = Math.PI * 0.5;
        shield.position.set(0, 0.72, 0.18);
        const boss = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(0.11, 8, 8)),
          goldMat,
        );
        boss.position.set(0, 0.72, 0.22);
        rack.add(shield, boss);
      }
    });

    group.add(rack);
    const rot = Math.abs(Math.sin(yaw)) > 0.5;
    colliders.push({
      x: rx,
      z: rz,
      hx: (rot ? 0.34 : 1.15) + 0.3,
      hz: (rot ? 1.15 : 0.34) + 0.3,
    });
  };

  // === 3. MOBÍLIA ESPECÍFICA DE CADA COMÉRCIO, EDIFÍCIO CÍVICO E CASA ===
  let indoorSpots: Array<[number, number, number]> = [
    [-1.1, -1.5, 0.2],
    [1.4, -1.5, -0.3],
    [-1.0, 1.1, 0.4],
  ];

  switch (meta.kind) {
    case 'padaria': {
      // Forno de tijolos à esquerda + farinha + bancada de massa + vitrine de pães à direita
      addHearth(-2.5, -halfD + 0.85, 'oven');

      // Sacos de farinha e barril de grãos
      addBarrel(-4.2, -0.8);
      [-3.85, -4.45].forEach((sx, i) => {
        const sack = new THREE.Mesh(
          trackGeo(new THREE.CapsuleGeometry(0.24, 0.32, 4, 8)),
          burlapMat,
        );
        sack.position.set(sx, 0.36, 0.25 + i * 0.35);
        group.add(sack);
      });
      colliders.push({ x: -4.15, z: -0.25, hx: 0.85, hz: 1.15 });

      // Mesa de sovar massa
      addTable(-1.55, -0.75, 1.85, 1.05, 'bread');

      // Vitrine / Balcão de pães, bolos e croissants à direita
      const counter = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.1, 0.96, 3.0)),
        oakMat,
      );
      counter.position.set(2.65, 0.48, -1.15);
      counter.castShadow = true;
      const topGlass = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.95, 0.42, 2.75)),
        glassMat,
      );
      topGlass.position.set(2.65, 1.18, -1.15);
      group.add(counter, topGlass);

      for (let i = 0; i < 4; i++) {
        const pz = -2.15 + i * 0.68;
        const loaf = new THREE.Mesh(
          trackGeo(new THREE.CapsuleGeometry(0.11, 0.24, 4, 8)),
          i % 2 === 0 ? breadCrustMat : pastryMat,
        );
        loaf.rotation.x = Math.PI * 0.5;
        loaf.position.set(2.55, 1.08, pz);
        const tart = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.16, 0.14, 0.09, 10)),
          i % 2 === 0 ? pastryMat : rubyGlowMat,
        );
        tart.position.set(2.85, 1.04, pz + 0.16);
        group.add(loaf, tart);
      }
      colliders.push({ x: 2.65, z: -1.15, hx: 0.85, hz: 1.72 });

      // Mesinha de degustação na frente direita
      addTable(2.75, 1.85, 1.35, 0.95, 'tea', true);

      indoorSpots = [
        [1.15, -1.15, -Math.PI * 0.5],
        [-0.35, -2.05, 0.2],
        [0.9, 1.35, -0.45],
      ];
      break;
    }

    case 'ferreiro': {
      // Forja de pedra com fole + bigorna com metal incandescente + tina de têmpera + rack de armas
      addHearth(-2.4, -halfD + 0.85, 'forge');

      // Bigorna com chifre em tronco de carvalho + barra em brasa
      const stump = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.36, 0.42, 0.54, 8)),
        oakMat,
      );
      stump.position.set(-0.3, 0.27, -1.55);
      const anvilBody = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.76, 0.28, 0.34)),
        ironMat,
      );
      anvilBody.position.set(-0.3, 0.68, -1.55);
      const anvilHorn = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.14, 0.34, 6)),
        steelMat,
      );
      anvilHorn.rotation.z = Math.PI * 0.5;
      anvilHorn.position.set(-0.82, 0.72, -1.55);
      const hotIngot = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.32, 0.08, 0.12)),
        fireGlowMat,
      );
      hotIngot.position.set(-0.26, 0.85, -1.55);
      group.add(stump, anvilBody, anvilHorn, hotIngot);
      colliders.push({ x: -0.35, z: -1.55, hx: 0.76, hz: 0.62 });

      // Tina de água para têmpera
      const tub = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.48, 0.42, 0.66, 12)),
        oakMat,
      );
      tub.position.set(1.45, 0.33, -1.85);
      const tubWater = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 12)),
        waterMat,
      );
      tubWater.position.set(1.45, 0.64, -1.85);
      group.add(tub, tubWater);
      colliders.push({ x: 1.45, z: -1.85, hx: 0.75, hz: 0.75 });

      // Suporte de armas e escudos na parede direita
      addWeaponRack(halfW - 0.85, -0.45, -Math.PI * 0.5);

      // Bancada de ferramentas e caixa de carvão na esquerda
      addTable(-3.85, 0.9, 1.3, 2.1, 'tools');
      const coalCrate = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.95, 0.52, 0.85)),
        darkWoodMat,
      );
      coalCrate.position.set(-3.85, 0.26, -1.2);
      const coalPile = new THREE.Mesh(
        trackGeo(new THREE.DodecahedronGeometry(0.36, 0)),
        ironMat,
      );
      coalPile.position.set(-3.85, 0.56, -1.2);
      group.add(coalCrate, coalPile);
      colliders.push({ x: -3.85, z: -1.2, hx: 0.75, hz: 0.72 });

      // Escudo decorativo na parede do fundo
      const wallShield = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.48, 0.48, 0.08, 12)),
        steelMat,
      );
      wallShield.rotation.x = Math.PI * 0.5;
      wallShield.position.set(2.2, 2.2, -halfD + 0.08);
      group.add(wallShield);

      indoorSpots = [
        [-1.75, -1.55, Math.PI * 0.45],
        [2.35, 0.85, -Math.PI * 0.45],
        [0.45, 0.7, 0.1],
      ];
      break;
    }

    case 'taverna': {
      // Lareira acolhedora à esquerda + parede de barris + balcão de bebidas + 2 mesas com canecas
      addHearth(-2.8, -halfD + 0.85, 'hearth_pot');

      // Parede de barris de hidromel atrás do balcão
      [1.7, 2.8, 3.9].forEach((bx) => {
        addBarrel(bx, -halfD + 0.65, true);
      });
      colliders.push({ x: 2.8, z: -halfD + 0.65, hx: 1.8, hz: 0.65 });

      // Balcão da taverna com bancos na frente
      const bar = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(3.5, 1.02, 0.84)),
        oakMat,
      );
      bar.position.set(2.8, 0.51, -1.75);
      bar.castShadow = true;
      const barTop = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(3.64, 0.1, 0.96)),
        darkWoodMat,
      );
      barTop.position.set(2.8, 1.04, -1.75);
      group.add(bar, barTop);
      [1.6, 2.8, 4.0].forEach((mx) => {
        const mug = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.09, 0.1, 0.22, 8)),
          goldMat,
        );
        mug.position.set(mx, 1.2, -1.75);
        const stool = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.22, 0.2, 0.56, 8)),
          oakMat,
        );
        stool.position.set(mx, 0.28, -1.0);
        group.add(mug, stool);
      });
      colliders.push({ x: 2.8, z: -1.75, hx: 2.02, hz: 0.85 });

      // Mesas sociais com canecas espumantes e pratos
      addTable(-2.9, 0.6, 1.9, 1.15, 'mugs', true);
      addTable(2.9, 1.45, 1.85, 1.1, 'mugs', true);

      // Cantinho do bardo (alaúde e baú no canto esquerdo)
      addChest(-halfW + 0.95, -1.55, Math.PI * 0.5);
      const lute = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.24, 8, 8)),
        pastryMat,
      );
      lute.scale.set(0.9, 1.2, 0.55);
      lute.position.set(-halfW + 0.95, 0.88, -1.55);
      const luteNeck = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.55, 6)),
        darkWoodMat,
      );
      luteNeck.position.set(-halfW + 0.95, 1.32, -1.55);
      group.add(lute, luteNeck);

      indoorSpots = [
        [2.8, -2.92, 0],
        [-0.35, -1.3, 0.25],
        [-1.05, 1.45, 0.4],
      ];
      break;
    }

    case 'oficina': {
      // Bancada do artesão Caio (ferramentas + engrenagens giratórias) + estoque de madeira + roda/esmeril
      addTable(-1.85, -halfD + 1.15, 2.5, 1.1, 'tools');

      // Mecanismo de engrenagens e torno animado sobre suporte
      const stand = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.3, 0.85, 0.9)),
        darkWoodMat,
      );
      stand.position.set(2.0, 0.425, -halfD + 1.3);
      const gearWheel = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.42, 0.08, 8, 16)),
        goldMat,
      );
      gearWheel.position.set(2.0, 1.25, -halfD + 1.3);
      const wheelHub = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.28, 8)),
        ironMat,
      );
      wheelHub.rotation.x = Math.PI * 0.5;
      wheelHub.position.set(2.0, 1.25, -halfD + 1.3);
      group.add(stand, gearWheel, wheelHub);
      animatedSpinners.push({ mesh: gearWheel, speed: 1.1, axis: 'z' });
      colliders.push({ x: 2.0, z: -halfD + 1.3, hx: 0.95, hz: 0.8 });

      // Rack de tábuas e vigas de madeira na parede direita
      const rackFrame = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.85, 2.0, 2.6)),
        darkWoodMat,
      );
      rackFrame.position.set(halfW - 0.72, 1.0, -0.6);
      group.add(rackFrame);
      for (let p = 0; p < 3; p++) {
        const plankStack = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.75, 0.2, 2.35)),
          p % 2 === 0 ? oakMat : pastryMat,
        );
        plankStack.position.set(halfW - 0.78, 0.45 + p * 0.56, -0.6);
        group.add(plankStack);
      }
      colliders.push({ x: halfW - 0.72, z: -0.6, hx: 0.75, hz: 1.62 });

      // Roda de carroça + baú artesanal na esquerda
      addChest(-halfW + 1.0, 0.9, Math.PI * 0.5);
      const wagonWheel = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.55, 0.07, 8, 16)),
        oakMat,
      );
      wagonWheel.rotation.y = Math.PI * 0.42;
      wagonWheel.position.set(-halfW + 0.65, 0.62, -0.7);
      group.add(wagonWheel);
      colliders.push({ x: -halfW + 0.75, z: -0.7, hx: 0.65, hz: 0.85 });

      // Bancada auxiliar com cristal de precisão rúnica
      addTable(2.55, 1.5, 1.4, 0.95, 'book');

      indoorSpots = [
        [-1.8, -1.7, Math.PI],
        [0.55, -0.5, -0.35],
        [-1.4, 1.25, 0.4],
      ];
      break;
    }

    case 'mercado': {
      // Três bancas internas cobertas com toldos listrados (Frutas, Especiarias/Caixa, Tecidos) + ilhas de mercadorias
      const addIndoorStall = (
        sx: number,
        sz: number,
        awningHex: number,
        theme: 'produce' | 'spices' | 'fabrics',
      ) => {
        const st = new THREE.Group();
        st.position.set(sx, 0, sz);
        const base = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(2.35, 0.96, 1.05)),
          oakMat,
        );
        base.position.y = 0.48;
        base.castShadow = true;
        const awningMat = trackMat(
          new THREE.MeshStandardMaterial({ color: awningHex, roughness: 0.82 }),
        );
        const awning = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(2.55, 0.16, 1.35)),
          awningMat,
        );
        awning.position.set(0, 2.35, 0.08);
        awning.rotation.x = 0.16;
        [-1.08, 1.08].forEach((px) => {
          const post = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.11, 2.35, 0.11)),
            darkWoodMat,
          );
          post.position.set(px, 1.175, -0.42);
          st.add(post);
        });
        st.add(base, awning);

        if (theme === 'produce') {
          [-0.65, 0, 0.65].forEach((cx, idx) => {
            const crate = new THREE.Mesh(
              trackGeo(new THREE.BoxGeometry(0.54, 0.24, 0.54)),
              darkWoodMat,
            );
            crate.position.set(cx, 1.08, 0.05);
            const fruit = new THREE.Mesh(
              trackGeo(new THREE.SphereGeometry(0.16, 8, 8)),
              idx === 0 ? rubyGlowMat : idx === 1 ? pastryMat : foliageMat,
            );
            fruit.position.set(cx, 1.24, 0.05);
            st.add(crate, fruit);
          });
        } else if (theme === 'spices') {
          const scalePost = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.035, 0.045, 0.55, 6)),
            goldMat,
          );
          scalePost.position.set(-0.55, 1.24, 0.1);
          const scaleArm = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.52, 0.04, 0.04)),
            goldMat,
          );
          scaleArm.position.set(-0.55, 1.48, 0.1);
          [0.1, 0.62].forEach((bx, idx) => {
            const bowl = new THREE.Mesh(
              trackGeo(new THREE.CylinderGeometry(0.18, 0.13, 0.16, 8)),
              idx === 0 ? rubyGlowMat : pastryMat,
            );
            bowl.position.set(bx, 1.04, 0.05);
            st.add(bowl);
          });
          st.add(scalePost, scaleArm);
        } else {
          const boltColors = [0xbe123c, 0x1d4ed8, 0x059669, 0xd97706];
          boltColors.forEach((hex, idx) => {
            const bolt = new THREE.Mesh(
              trackGeo(new THREE.CylinderGeometry(0.12, 0.12, 0.68, 8)),
              trackMat(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.85 })),
            );
            bolt.rotation.z = Math.PI * 0.5;
            bolt.position.set(-0.55 + (idx % 2) * 0.95, 1.1 + Math.floor(idx / 2) * 0.24, 0.05);
            st.add(bolt);
          });
        }

        group.add(st);
        colliders.push({ x: sx, z: sz, hx: 1.48, hz: 0.88 });
      };

      addIndoorStall(-3.55, -halfD + 1.35, 0x16a34a, 'produce');
      addIndoorStall(0.0, -halfD + 1.35, 0xd97706, 'spices');
      addIndoorStall(3.55, -halfD + 1.35, 0x2563eb, 'fabrics');

      // Ilhas de sacos, barris e cestas nos corredores laterais
      addBarrel(-4.2, 0.8);
      addChest(-3.4, 0.95, 0.15);
      colliders.push({ x: -3.8, z: 0.88, hx: 1.15, hz: 0.9 });

      addBarrel(4.2, 0.8);
      const grainSack = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.26, 0.35, 4, 8)),
        burlapMat,
      );
      grainSack.position.set(3.45, 0.4, 0.88);
      group.add(grainSack);
      colliders.push({ x: 3.85, z: 0.88, hx: 1.15, hz: 0.9 });

      indoorSpots = [
        [-1.35, -1.6, 0.25],
        [1.35, -1.6, -0.25],
        [0.0, -0.4, 0],
      ];
      break;
    }

    case 'alquimista': {
      // Estante de poções iluminadas + alambique de cobre + caldeirão borbulhante + mesa de fórmulas
      // Estante de botica com fileiras de frascos coloridos (NÃO livros!)
      const apothecaryBack = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(3.6, 2.35, 0.58)),
        darkWoodMat,
      );
      apothecaryBack.position.set(-0.4, 1.175, -halfD + 0.58);
      apothecaryBack.castShadow = true;
      group.add(apothecaryBack);

      const flaskMats = [rubyGlowMat, arcaneGlowMat, emeraldGlowMat, violetGlowMat, goldMat];
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 6; col++) {
          const fx = -1.75 + col * 0.54;
          const fy = 0.58 + row * 0.62;
          const flask = new THREE.Mesh(
            trackGeo(new THREE.SphereGeometry(0.11, 8, 8)),
            flaskMats[(row + col) % flaskMats.length],
          );
          flask.position.set(fx, fy, -halfD + 0.86);
          group.add(flask);
        }
      }
      colliders.push({ x: -0.4, z: -halfD + 0.62, hx: 2.05, hz: 0.58 });

      // Bancada com alambique de cobre & destilador
      addTable(2.35, -1.0, 2.0, 1.05, 'potions');
      const alembicBody = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.28, 10, 10)),
        copperMat,
      );
      alembicBody.position.set(2.35, 1.05, -1.15);
      const alembicSpout = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.04, 0.08, 0.55, 8)),
        copperMat,
      );
      alembicSpout.rotation.z = -0.65;
      alembicSpout.position.set(2.65, 1.32, -1.15);
      group.add(alembicBody, alembicSpout);

      // Caldeirão borbulhante sobre braseiro à esquerda
      const embers = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.58, 0.68, 0.14, 12)),
        fireGlowMat,
      );
      embers.position.set(-2.55, 0.07, 0.55);
      const cauldron = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.58, 0.44, 0.72, 12)),
        ironMat,
      );
      cauldron.position.set(-2.55, 0.46, 0.55);
      const brew = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.49, 0.49, 0.08, 12)),
        emeraldGlowMat,
      );
      brew.position.set(-2.55, 0.8, 0.55);
      const bubble = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.11, 8, 8)),
        emeraldGlowMat,
      );
      bubble.position.set(-2.55, 1.05, 0.55);
      group.add(embers, cauldron, brew, bubble);
      animatedFloaters.push({ mesh: bubble, baseY: 1.08, amp: 0.14, speed: 3.1 });
      colliders.push({ x: -2.55, z: 0.55, hx: 0.92, hz: 0.92 });

      // Baú de ingredientes + armário lateral
      addChest(halfW - 1.05, 1.35, -Math.PI * 0.5);
      addTable(-3.8, -1.55, 1.15, 1.4, 'tea');

      indoorSpots = [
        [-0.4, -1.65, 0],
        [0.95, 0.85, -0.5],
        [-1.3, 1.85, 0.3],
      ];
      break;
    }

    case 'herbalista': {
      // Estufa de madeira e vidro com canteiros esculpidos, flores, vasos em prateleiras e ervas secando no teto
      addPlanterBox(-2.5, -halfD + 1.35, 2.8, 1.25, 'herbs');
      addPlanterBox(2.5, -halfD + 1.35, 2.8, 1.25, 'flowers');

      // Prateleira escalonada de vasos de terracota à direita
      const stand = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.9, 1.1, 2.3)),
        oakMat,
      );
      stand.position.set(halfW - 0.8, 0.55, 0.6);
      group.add(stand);
      for (let i = 0; i < 3; i++) {
        const pz = -0.2 + i * 0.8;
        const pot = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.22, 0.16, 0.28, 8)),
          terracottaMat,
        );
        pot.position.set(halfW - 0.8, 1.24, pz);
        const plant = new THREE.Mesh(
          trackGeo(new THREE.DodecahedronGeometry(0.24, 0)),
          i % 2 === 0 ? foliageMat : leafDarkMat,
        );
        plant.position.set(halfW - 0.8, 1.54, pz);
        group.add(pot, plant);
      }
      colliders.push({ x: halfW - 0.8, z: 0.6, hx: 0.78, hz: 1.42 });

      // Mesa de preparo botânico com regador de cobre, almofariz e ervas
      addTable(-2.5, 0.95, 1.9, 1.05, 'tea');

      // Feixes de ervas secando pendurados nas vigas do teto
      for (const hx of [-2.4, 0, 2.4]) {
        const bundle = new THREE.Mesh(
          trackGeo(new THREE.ConeGeometry(0.18, 0.5, 6)),
          hx === 0 ? violetGlowMat : foliageMat,
        );
        bundle.position.set(hx, 3.1, -1.1);
        group.add(bundle);
      }

      indoorSpots = [
        [0.0, -1.5, 0],
        [1.35, 0.85, -0.45],
        [-0.6, 1.05, 0.3],
      ];
      break;
    }

    case 'biblioteca': {
      // Altas estantes reais + escada inclinada + globo + 2 mesas de leitura iluminadas
      addBookcase(0.0, -halfD + 0.55, 6.2, 2.75, 0.7);
      addBookcase(-halfW + 0.55, -0.35, 0.7, 2.75, 4.2);
      addBookcase(halfW - 0.55, -0.35, 0.7, 2.75, 4.2);

      // Escada de biblioteca encostada na estante do fundo
      [-0.22, 0.22].forEach((lx) => {
        const rail = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.07, 2.55, 0.08)),
          oakMat,
        );
        rail.position.set(2.1 + lx, 1.25, -halfD + 1.08);
        rail.rotation.x = -0.18;
        group.add(rail);
      });

      // Globo central em pedestal
      const globePed = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.28, 0.36, 0.92, 10)),
        darkWoodMat,
      );
      globePed.position.set(0.0, 0.46, -2.05);
      const globe = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.32, 12, 10)),
        arcaneGlowMat,
      );
      globe.position.set(0.0, 1.24, -2.05);
      const globeRing = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.38, 0.03, 6, 18)),
        goldMat,
      );
      globeRing.position.set(0.0, 1.24, -2.05);
      group.add(globePed, globe, globeRing);
      animatedSpinners.push({ mesh: globe, speed: 0.45, axis: 'y' });
      colliders.push({ x: 0.0, z: -2.05, hx: 0.7, hz: 0.7 });

      // Mesas de estudo com tomos e velas
      addTable(-2.55, 0.65, 1.9, 1.1, 'book', true);
      addTable(2.55, 0.65, 1.9, 1.1, 'book', true);

      indoorSpots = [
        [-1.45, -2.4, 0.35],
        [1.5, -2.4, -0.35],
        [0.0, -0.45, 0],
      ];
      break;
    }

    case 'torre_mago': {
      // Círculo rúnico no piso + cristal flutuante + atril com grimório + estantes arcanas
      const runeRing = new THREE.Mesh(
        trackGeo(new THREE.RingGeometry(1.45, 1.65, 24)),
        arcaneGlowMat,
      );
      runeRing.rotation.x = -Math.PI * 0.5;
      runeRing.position.set(0, 0.025, -0.7);
      group.add(runeRing);

      const orbPed = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.46, 0.58, 1.08, 10)),
        stoneMat,
      );
      orbPed.position.set(0.0, 0.54, -0.7);
      const orb = new THREE.Mesh(
        trackGeo(new THREE.OctahedronGeometry(0.38, 1)),
        arcaneGlowMat,
      );
      orb.position.set(0.0, 1.56, -0.7);
      group.add(orbPed, orb);
      animatedFloaters.push({ mesh: orb, baseY: 1.56, amp: 0.1, speed: 2.3 });
      animatedSpinners.push({ mesh: orb, speed: 1.35, axis: 'y' });
      colliders.push({ x: 0.0, z: -0.7, hx: 0.85, hz: 0.85 });

      addBookcase(1.85, -halfD + 0.58, 3.0, 2.6, 0.65);
      addBookcase(-halfW + 0.58, 0.5, 0.65, 2.3, 2.2);

      // Atril do Arquimago com tomo aberto
      const lectern = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.18, 0.32, 1.05, 8)),
        darkWoodMat,
      );
      lectern.position.set(-2.25, 0.525, -2.85);
      const tome = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.62, 0.08, 0.44)),
        violetGlowMat,
      );
      tome.position.set(-2.25, 1.1, -2.85);
      tome.rotation.x = 0.25;
      group.add(lectern, tome);
      colliders.push({ x: -2.25, z: -2.85, hx: 0.72, hz: 0.72 });

      indoorSpots = [
        [-1.7, -1.25, 0.65],
        [1.95, -1.25, -0.65],
        [0.0, -2.55, 0],
      ];
      break;
    }

    case 'templo': {
      // Santuário em mármore + altar com emblema solar + 4 bancos de madeira + pia batismal
      const dais = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(4.4, 0.28, 2.2)),
        marbleMat,
      );
      dais.position.set(0, 0.14, -halfD + 1.25);
      const altar = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.5, 1.05, 1.05)),
        marbleMat,
      );
      altar.position.set(0, 0.8, -halfD + 1.25);
      const altarCloth = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.4, 0.95, 1.12)),
        clothMat,
      );
      altarCloth.position.set(0, 0.84, -halfD + 1.25);
      const emblem = new THREE.Mesh(
        trackGeo(new THREE.OctahedronGeometry(0.36, 0)),
        goldMat,
      );
      emblem.position.set(0, 1.88, -halfD + 1.25);
      group.add(dais, altar, altarCloth, emblem);
      animatedSpinners.push({ mesh: emblem, speed: 0.95, axis: 'y' });
      colliders.push({ x: 0, z: -halfD + 1.25, hx: 2.05, hz: 1.05 });

      // Fileiras de bancos (pews) dos dois lados do corredor central
      for (const side of [-1, 1]) {
        for (const pz of [-0.45, 1.35]) {
          const px = side * 3.15;
          const seat = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(2.5, 0.45, 0.56)),
            oakMat,
          );
          seat.position.set(px, 0.225, pz);
          const back = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(2.5, 0.55, 0.12)),
            darkWoodMat,
          );
          back.position.set(px, 0.72, pz + 0.22);
          group.add(seat, back);
          colliders.push({ x: px, z: pz, hx: 1.52, hz: 0.55 });
        }
      }

      // Fonte de água sagrada à esquerda e atril à direita
      const fontPed = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.45, 0.32, 0.86, 10)),
        marbleMat,
      );
      fontPed.position.set(-4.35, 0.43, -2.7);
      const fontWater = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.38, 0.38, 0.08, 10)),
        waterMat,
      );
      fontWater.position.set(-4.35, 0.88, -2.7);
      group.add(fontPed, fontWater);
      colliders.push({ x: -4.35, z: -2.7, hx: 0.74, hz: 0.74 });

      addTable(4.25, -2.7, 1.15, 0.85, 'book');

      indoorSpots = [
        [-2.5, -2.15, 0.4],
        [2.5, -2.15, -0.4],
        [0.0, -1.65, 0],
      ];
      break;
    }

    case 'observatorio': {
      // Planetário central giratório + telescópio de latão em tripé + escrivaninha de cartas estelares
      const dais = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(1.08, 1.26, 0.32, 16)),
        stoneMat,
      );
      dais.position.set(0.2, 0.16, -0.4);
      const orrery = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.74, 0.05, 8, 24)),
        goldMat,
      );
      orrery.position.set(0.2, 1.44, -0.4);
      const innerRing = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.5, 0.04, 8, 20)),
        copperMat,
      );
      innerRing.rotation.x = 0.65;
      innerRing.position.set(0.2, 1.44, -0.4);
      const core = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.24, 10, 10)),
        arcaneGlowMat,
      );
      core.position.set(0.2, 1.44, -0.4);
      group.add(dais, orrery, innerRing, core);
      animatedSpinners.push({ mesh: orrery, speed: 1.1, axis: 'y' });
      animatedSpinners.push({ mesh: innerRing, speed: -0.85, axis: 'z' });
      colliders.push({ x: 0.2, z: -0.4, hx: 1.35, hz: 1.35 });

      // Telescópio de latão em tripé
      const teleMount = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.45, 1.05, 6)),
        darkWoodMat,
      );
      teleMount.position.set(-2.5, 0.525, -2.75);
      const teleTube = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.14, 0.18, 1.45, 10)),
        goldMat,
      );
      teleTube.position.set(-2.5, 1.35, -2.75);
      teleTube.rotation.x = -0.68;
      teleTube.rotation.z = -0.25;
      group.add(teleMount, teleTube);
      colliders.push({ x: -2.5, z: -2.75, hx: 0.95, hz: 0.95 });

      addTable(2.65, -halfD + 1.2, 1.9, 1.0, 'map');
      addBookcase(halfW - 0.58, 1.0, 0.65, 2.0, 1.8);

      indoorSpots = [
        [-2.25, -0.55, 0.5],
        [2.5, -1.25, -0.5],
        [-1.95, 1.35, 0.3],
      ];
      break;
    }

    case 'guilda': {
      // Quadro de missões + lareira + mesa tática com mapa + rack de armas + boneco de treino
      const board = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.8, 1.55, 0.16)),
        oakMat,
      );
      board.position.set(-2.6, 1.85, -halfD + 0.12);
      group.add(board);
      for (let s = 0; s < 4; s++) {
        const note = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.42, 0.52, 0.04)),
          parchmentMat,
        );
        note.position.set(-3.4 + s * 0.54, 1.88 + (s % 2 === 0 ? 0.12 : -0.14), -halfD + 0.22);
        group.add(note);
      }

      addHearth(2.7, -halfD + 0.85, 'fireplace');
      addTable(0.0, -0.7, 2.4, 1.35, 'map');
      addWeaponRack(halfW - 0.85, 0.45, -Math.PI * 0.5);

      // Boneco de treino à esquerda
      const dummyPost = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.1, 0.14, 1.5, 8)),
        oakMat,
      );
      dummyPost.position.set(-4.65, 0.75, 0.75);
      const dummyTorso = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.32, 0.26, 0.72, 8)),
        burlapMat,
      );
      dummyTorso.position.set(-4.65, 1.25, 0.75);
      const dummyArm = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.16, 0.16, 1.0)),
        oakMat,
      );
      dummyArm.position.set(-4.65, 1.35, 0.75);
      group.add(dummyPost, dummyTorso, dummyArm);
      colliders.push({ x: -4.65, z: 0.75, hx: 0.74, hz: 0.78 });

      indoorSpots = [
        [-2.35, -1.65, 0.5],
        [2.45, -1.55, -0.5],
        [0.0, -2.65, 0],
      ];
      break;
    }

    case 'casa_nobre': {
      // Solar nobre: camas com dossel, lareira, estante, mesa de jantar com velas, poltrona & baú
      const resCount = Math.min(2, Math.max(1, meta.residents.length));
      for (let i = 0; i < resCount; i++) {
        addBed(-3.75, -2.8 + i * 2.25, Math.PI * 0.5, true);
      }
      addHearth(0.35, -halfD + 0.85, 'fireplace');
      addBookcase(3.45, -halfD + 0.62, 2.1, 2.35, 0.64);
      addTable(2.3, 0.6, 1.9, 1.1, 'candles', true);
      addChest(-3.65, 1.65, Math.PI * 0.5);

      // Toque de personalidade por solar
      if (meta.id.includes('valen') || meta.id.includes('vigilia') || meta.id.includes('sentinelas')) {
        addWeaponRack(halfW - 0.8, 2.1, -Math.PI * 0.5);
      } else {
        // Vaso ornamental de flores na janela
        const vase = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.22, 0.16, 0.42, 8)),
          goldMat,
        );
        vase.position.set(halfW - 0.75, 0.21, -1.2);
        const bouquet = new THREE.Mesh(
          trackGeo(new THREE.DodecahedronGeometry(0.26, 0)),
          rubyGlowMat,
        );
        bouquet.position.set(halfW - 0.75, 0.58, -1.2);
        group.add(vase, bouquet);
      }

      indoorSpots = [
        [-1.05, -1.45, 0.25],
        [1.35, -1.55, -0.35],
        [-0.85, 1.25, 0.4],
      ];
      break;
    }

    case 'casa':
    default: {
      // Casa acolhedora: cama(s), fogão/lareira com caldeirão, despensa, mesa de refeições e toque pessoal
      const resCount = Math.min(2, Math.max(1, meta.residents.length));
      for (let i = 0; i < resCount; i++) {
        addBed(-3.25, -2.68 + i * 2.15, Math.PI * 0.5, false);
      }
      addHearth(0.3, -halfD + 0.82, 'hearth_pot');

      // Armário / despensa de cozinha
      const pantry = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.7, 1.1, 0.72)),
        oakMat,
      );
      pantry.position.set(3.05, 0.55, -halfD + 0.66);
      const jarA = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.24, 8)),
        terracottaMat,
      );
      jarA.position.set(2.7, 1.22, -halfD + 0.66);
      const jarB = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.1, 0.1, 0.2, 8)),
        creamMat,
      );
      jarB.position.set(3.35, 1.2, -halfD + 0.66);
      group.add(pantry, jarA, jarB);
      colliders.push({ x: 3.05, z: -halfD + 0.66, hx: 1.15, hz: 0.68 });

      addTable(2.15, 0.65, 1.65, 1.0, 'meal', true);

      // Personalização por morador/rua
      if (meta.id.includes('teares')) {
        // Tear de madeira e rolos de tecido
        const loom = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(1.15, 1.45, 0.55)),
          oakMat,
        );
        loom.position.set(-3.15, 0.725, 1.55);
        const fabric = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.85, 0.85, 0.1)),
          clothMat,
        );
        fabric.position.set(-3.15, 0.85, 1.55);
        group.add(loom, fabric);
        colliders.push({ x: -3.15, z: 1.55, hx: 0.88, hz: 0.65 });
      } else if (meta.id.includes('forja')) {
        addChest(-3.25, 1.5, Math.PI * 0.5);
        const wallShield = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.08, 10)),
          steelMat,
        );
        wallShield.rotation.x = Math.PI * 0.5;
        wallShield.position.set(1.85, 2.05, -halfD + 0.08);
        group.add(wallShield);
      } else if (meta.id.includes('pomar')) {
        addChest(-3.25, 1.5, Math.PI * 0.5);
        const basket = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.28, 0.22, 0.28, 8)),
          terracottaMat,
        );
        basket.position.set(-2.35, 0.14, 1.55);
        const apple = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(0.14, 8, 8)),
          rubyGlowMat,
        );
        apple.position.set(-2.35, 0.3, 1.55);
        group.add(basket, apple);
      } else {
        addChest(-3.25, 1.5, Math.PI * 0.5);
      }

      indoorSpots = [
        [-0.95, -1.35, 0.2],
        [1.3, -1.5, -0.35],
        [-0.85, 1.05, 0.35],
      ];
      break;
    }
  }

  // Luz principal acolhedora do interior (imune ao escuro noturno externo)
  const roomLightColor =
    meta.kind === 'herbalista'
      ? 0xfef9c3
      : meta.kind === 'torre_mago' || meta.kind === 'observatorio'
        ? 0xe0f2fe
        : 0xffedd5;
  const roomLight = new THREE.PointLight(roomLightColor, 2.4, 19.0, 1.3);
  roomLight.position.set(0, 3.25, 0);
  group.add(roomLight);
  flickerLights.push({ light: roomLight, baseIntensity: 2.4, phase: 2.1 });

  // 4. Moradores presentes no interior
  const npcs: CityNpcActor[] = [];
  const enteringNpcs: InteriorNpcEntryMotion[] = [];
  let spotIdx = 0;
  let entryIdx = 0;
  for (const resId of meta.residents) {
    if (!presentResidentIds.has(resId)) continue;
    const spec = getCityNpcSpawnSpec(resId);
    if (!spec) continue;
    const spot = indoorSpots[spotIdx % indoorSpots.length];
    spotIdx += 1;
    const isEntering = enteringResidentIds.has(resId);
    const rig = createCityNpcMesh(spec.visual, shadowTex);
    rig.group.userData.ppCategory = 'actor';

    let startX = spot[0];
    let startZ = spot[1];
    let startYaw = spot[2];
    let entryLaneX = 0.54;
    let delayTimer = 0;

    if (isEntering) {
      entryLaneX = entryIdx === 0 ? 0.54 : entryIdx % 2 === 1 ? 0.18 : 0.66;
      startX = entryLaneX;
      startZ = halfD + 0.22;
      startYaw = Math.PI;
      delayTimer = 0.22 + entryIdx * 0.48;
      entryIdx += 1;
      rig.group.visible = false;
    }

    rig.group.position.set(startX, 0, startZ);
    rig.group.rotation.y = startYaw;
    group.add(rig.group);

    const actor: CityNpcActor = {
      spec: {
        ...spec,
        mode: 'stationary',
        x: spot[0],
        z: spot[1],
        yaw: spot[2],
      },
      rig,
      x: startX,
      z: startZ,
      yaw: startYaw,
      waypointIdx: 0,
      pauseTimer: 0,
      walkCycle: spec.phase,
      moving: false,
      walkBlend: 0,
      lookYaw: 0,
      lookPitch: 0,
      blinkTimer: 1.8,
      blinkDur: 0,
      homeBuildingId: meta.id,
      isNightWatch: NIGHT_WATCH_CITY_NPC_IDS.has(spec.id),
      atHomeInside: false,
      interiorEntering: isEntering,
      nightCommuteTimer: 0,
    };
    npcs.push(actor);

    if (isEntering) {
      const interiorPath = computeInteriorEntryPath(
        halfW,
        halfD,
        colliders,
        entryLaneX,
        halfD - 1.35,
        spot[0],
        spot[1],
      );
      enteringNpcs.push({
        actor,
        targetX: spot[0],
        targetZ: spot[1],
        targetYaw: spot[2],
        delayTimer,
        waypoints: [[entryLaneX, halfD - 0.55], ...interiorPath],
        waypointIdx: 0,
        active: true,
      });
    }
  }

  return {
    meta,
    group,
    halfW,
    halfD,
    spawnX: 0,
    spawnZ: exitDoorZ - 1.05,
    spawnYaw: Math.PI,
    exitDoorX: 0,
    exitDoorZ,
    doorPivot,
    doorOpenAngle: 0,
    colliders,
    npcs,
    enteringNpcs,
    animatedSpinners,
    animatedFloaters,
    flickerLights,
    ownedGeometries,
    ownedMaterials,
  };
}

export function resolveInteriorCollisions(
  interior: ActiveInteriorScene,
  x: number,
  z: number,
): [number, number] {
  const minX = -interior.halfW + 0.55;
  const maxX = interior.halfW - 0.55;
  const minZ = -interior.halfD + 0.55;
  const maxZ = interior.halfD - 0.55;
  let px = Math.max(minX, Math.min(maxX, x));
  let pz = Math.max(minZ, Math.min(maxZ, z));

  for (const b of interior.colliders) {
    const dx = px - b.x;
    const dz = pz - b.z;
    const ox = b.hx - Math.abs(dx);
    const oz = b.hz - Math.abs(dz);
    if (ox > 0 && oz > 0) {
      if (ox < oz) {
        px += dx >= 0 ? ox : -ox;
      } else {
        pz += dz >= 0 ? oz : -oz;
      }
    }
  }

  for (const npc of interior.npcs) {
    if (!npc.rig.group.visible) continue;
    const dx = px - npc.x;
    const dz = pz - npc.z;
    const r = 0.68 * (npc.spec.visual.scale ?? 1.0);
    const dist = Math.hypot(dx, dz);
    if (dist < r) {
      if (dist > 0.001) {
        px = npc.x + (dx / dist) * r;
        pz = npc.z + (dz / dist) * r;
      } else {
        pz = npc.z + r;
      }
    }
  }

  return [
    Math.max(minX, Math.min(maxX, px)),
    Math.max(minZ, Math.min(maxZ, pz)),
  ];
}

export function updateInteriorScene(
  interior: ActiveInteriorScene,
  dt: number,
  elapsed: number,
  playerX: number,
  playerZ: number,
): void {
  const safeDt = Math.min(0.05, Math.max(0, dt));
  for (const s of interior.animatedSpinners) {
    s.mesh.rotation[s.axis] = elapsed * s.speed;
  }
  for (const f of interior.animatedFloaters) {
    f.mesh.position.y = f.baseY + Math.sin(elapsed * f.speed) * f.amp;
  }
  for (const fl of interior.flickerLights) {
    fl.light.intensity =
      fl.baseIntensity +
      Math.sin(elapsed * 8.2 + fl.phase) * 0.14 +
      Math.cos(elapsed * 13.7 + fl.phase) * 0.07;
  }

  let keepDoorOpen = false;
  for (let i = 0; i < interior.enteringNpcs.length; i++) {
    const entry = interior.enteringNpcs[i];
    if (!entry.active) continue;
    const actor = entry.actor;

    if (entry.delayTimer > 0) {
      keepDoorOpen = true;
      entry.delayTimer = Math.max(0, entry.delayTimer - safeDt);
      if (entry.delayTimer <= 0) {
        actor.rig.group.visible = true;
        actor.moving = true;
      }
      continue;
    }

    if (actor.z > interior.halfD - 1.45) {
      keepDoorOpen = true;
    }

    const wp = entry.waypoints[entry.waypointIdx];
    if (!wp) {
      actor.x = entry.targetX;
      actor.z = entry.targetZ;
      actor.moving = false;
      actor.interiorEntering = false;
      entry.active = false;
      actor.rig.group.position.set(actor.x, 0, actor.z);
      continue;
    }

    const dx = wp[0] - actor.x;
    const dz = wp[1] - actor.z;
    const dist = Math.hypot(dx, dz);
    const walkSpeed = 2.25;
    if (dist <= Math.max(0.14, walkSpeed * safeDt)) {
      actor.x = wp[0];
      actor.z = wp[1];
      entry.waypointIdx += 1;
      if (entry.waypointIdx >= entry.waypoints.length) {
        actor.x = entry.targetX;
        actor.z = entry.targetZ;
        actor.moving = false;
        actor.interiorEntering = false;
        entry.active = false;
      }
    } else {
      const dirX = dx / dist;
      const dirZ = dz / dist;
      const targetYaw = Math.atan2(dirX, dirZ);
      actor.yaw = dampAngle(actor.yaw, targetYaw, 10.0, safeDt);
      const step = Math.min(dist, walkSpeed * safeDt);
      actor.x += dirX * step;
      actor.z += dirZ * step;
      actor.moving = true;
      actor.walkCycle += safeDt * walkSpeed * 3.75;
    }

    actor.rig.group.position.set(actor.x, 0, actor.z);
    actor.rig.group.rotation.y = actor.yaw;
  }

  const targetDoorAngle = keepDoorOpen ? 1.15 : 0;
  interior.doorOpenAngle = THREE.MathUtils.damp(
    interior.doorOpenAngle,
    targetDoorAngle,
    keepDoorOpen ? 10.5 : 5.2,
    safeDt,
  );
  interior.doorPivot.rotation.y = interior.doorOpenAngle;

  updateCityNpcs(interior.npcs, dt, elapsed, playerX, playerZ, false, false);
}

export function disposeInteriorScene(interior: ActiveInteriorScene): void {
  for (const npc of interior.npcs) {
    // Apenas remove o grupo do NPC interno sem descartar geometrias/materiais compartilhados do cache global
    interior.group.remove(npc.rig.group);
  }
  for (const g of interior.ownedGeometries) {
    g.dispose();
  }
  for (const m of interior.ownedMaterials) {
    m.dispose();
  }
}
