import * as THREE from 'three';
import {
  CITY_GATE_EAST,
  CITY_GATE_NORTH,
  CITY_GATE_WEST,
  FOREST_PROP_DATA,
  FOREST_ZONE_BOUNDS,
} from './forestZones';
import { createPbrGroundMaps } from './textures';

export interface ForestSceneBuildResult {
  group: THREE.Group;
  treeEntries: Array<[number, number, 5 | 6 | 7]>;
}

function buildGateArchway(
  x: number,
  z: number,
  pillars: ReadonlyArray<readonly [number, number]>,
  orientation: 'ew' | 'ns',
  ashlarMat: THREE.Material,
  darkStoneMat: THREE.Material,
  woodMat: THREE.Material,
  glowMat: THREE.Material,
  bannerMat: THREE.Material,
): THREE.Group {
  const gate = new THREE.Group();
  const isEW = orientation === 'ew'; // West/East wall (passage along X)

  for (const [px, pz] of pillars) {
    const col = new THREE.Group();
    col.position.set(px, 0, pz);

    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(isEW ? 2.6 : 2.1, 0.55, isEW ? 2.1 : 2.6),
      darkStoneMat,
    );
    plinth.position.y = 0.275;
    plinth.castShadow = true;
    plinth.receiveShadow = true;

    const shaft = new THREE.Mesh(
      new THREE.BoxGeometry(isEW ? 2.3 : 1.85, 4.4, isEW ? 1.85 : 2.3),
      ashlarMat,
    );
    shaft.position.y = 2.4;
    shaft.castShadow = true;
    shaft.receiveShadow = true;

    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(isEW ? 2.65 : 2.15, 0.5, isEW ? 2.15 : 2.65),
      darkStoneMat,
    );
    cap.position.y = 4.75;
    cap.castShadow = true;

    const lantern = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.22, 0),
      glowMat,
    );
    lantern.position.set(isEW ? (px < 0 ? -1.15 : 1.15) : 0, 3.2, isEW ? 0 : -1.15);

    col.add(plinth, shaft, cap, lantern);
    gate.add(col);
  }

  // Lintel / viga superior do portão
  const spanLen = isEW ? 8.8 : 8.8;
  const lintel = new THREE.Mesh(
    new THREE.BoxGeometry(isEW ? 2.0 : spanLen, 0.85, isEW ? spanLen : 2.0),
    ashlarMat,
  );
  lintel.position.set(x, 4.35, z);
  lintel.castShadow = true;

  const beam = new THREE.Mesh(
    new THREE.BoxGeometry(isEW ? 2.2 : spanLen + 0.3, 0.3, isEW ? spanLen + 0.3 : 2.2),
    woodMat,
  );
  beam.position.set(x, 4.9, z);
  beam.castShadow = true;

  const crest = new THREE.Mesh(
    new THREE.BoxGeometry(isEW ? 0.16 : 1.35, 1.5, isEW ? 1.35 : 0.16),
    bannerMat,
  );
  crest.position.set(x, 3.45, z);

  gate.add(lintel, beam, crest);
  return gate;
}

function buildForestSignpost(
  x: number,
  z: number,
  pointDirYaw: number,
  woodMat: THREE.Material,
  darkWoodMat: THREE.Material,
): THREE.Group {
  const postGroup = new THREE.Group();
  postGroup.position.set(x, 0, z);
  postGroup.userData.ppCategory = 'prop';

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.11, 2.0, 7),
    darkWoodMat,
  );
  pole.position.y = 1.0;
  pole.castShadow = true;

  const board = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.28, 0.1),
    woodMat,
  );
  board.position.set(0.18, 1.65, 0);
  board.rotation.y = pointDirYaw;
  board.castShadow = true;

  const tip = new THREE.Mesh(
    new THREE.ConeGeometry(0.15, 0.24, 4),
    woodMat,
  );
  tip.rotation.z = -Math.PI / 2;
  tip.position.set(0.72, 1.65, 0);
  tip.rotation.y = pointDirYaw;

  postGroup.add(pole, board, tip);
  return postGroup;
}

function buildForestGladeLandmark(
  x: number,
  z: number,
  crystalColor: number,
  crystalEmissive: number,
  stoneMat: THREE.Material,
  mossMat: THREE.Material,
): THREE.Group {
  const glade = new THREE.Group();
  glade.position.set(x, 0, z);
  glade.userData.ppCategory = 'prop';

  const ringBase = new THREE.Mesh(
    new THREE.RingGeometry(3.2, 4.4, 24),
    mossMat,
  );
  ringBase.rotation.x = -Math.PI / 2;
  ringBase.position.y = 0.022;
  ringBase.receiveShadow = true;
  glade.add(ringBase);

  const crystalMat = new THREE.MeshStandardMaterial({
    color: crystalColor,
    emissive: crystalEmissive,
    emissiveIntensity: 1.15,
    roughness: 0.22,
    metalness: 0.2,
  });

  // Pequenas pedras baixas decorativas ao redor da clareira (sem obstruir a passagem)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.25;
    const stone = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.45, 0),
      stoneMat,
    );
    stone.position.set(Math.cos(a) * 5.6, 0.22, Math.sin(a) * 5.6);
    stone.scale.set(1.2, 0.65, 1.0);
    stone.rotation.y = a;
    stone.castShadow = true;
    stone.receiveShadow = true;

    const shard = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.16, 0),
      crystalMat,
    );
    shard.position.set(Math.cos(a) * 5.6, 0.62, Math.sin(a) * 5.6);
    glade.add(stone, shard);
  }

  return glade;
}

export function buildParte567Forests(
  maxAnisotropy: number,
  isSoftwareGl: boolean,
): ForestSceneBuildResult {
  const group = new THREE.Group();
  group.userData.ppSplitChildren = true;

  // 1. Terrenos PBR das 3 novas zonas florestais (5 = Esquerda, 6 = Acima/Norte, 7 = Direita)
  const themeMap: Record<5 | 6 | 7, 'floresta_oeste' | 'floresta_norte' | 'floresta_leste'> = {
    5: 'floresta_oeste',
    6: 'floresta_norte',
    7: 'floresta_leste',
  };

  ([5, 6, 7] as const).forEach((zId) => {
    const bounds = FOREST_ZONE_BOUNDS[zId];
    const maps = createPbrGroundMaps(themeMap[zId], maxAnisotropy, 15, 16);
    const ground = new THREE.Mesh(
      new THREE.BoxGeometry(bounds.groundWidth, 0.4, bounds.groundDepth),
      new THREE.MeshStandardMaterial({
        map: maps.map,
        normalMap: maps.normalMap,
        normalScale: new THREE.Vector2(1.2, 1.2),
        roughnessMap: maps.roughnessMap,
        roughness: 1.0,
        metalness: 0.03,
      }),
    );
    ground.position.set(bounds.groundCenterX, -0.2, bounds.groundCenterZ);
    ground.receiveShadow = true;
    ground.userData.ppCategory = 'terrain';
    group.add(ground);
  });

  // 2. Materiais compartilhados para portões, trilhas e flora
  const ashlarMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.82,
    metalness: 0.08,
  });
  const darkStoneMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.86,
    metalness: 0.1,
  });
  const flagstoneMat = new THREE.MeshStandardMaterial({
    color: 0xb6bec8,
    roughness: 0.78,
    metalness: 0.06,
  });
  const forestTrailMat = new THREE.MeshStandardMaterial({
    color: 0x7c5e3c,
    roughness: 0.94,
    metalness: 0.02,
  });
  const mossRingMat = new THREE.MeshStandardMaterial({
    color: 0x2f6e49,
    roughness: 0.9,
    side: THREE.DoubleSide,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x784724,
    roughness: 0.85,
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({
    color: 0x452b1a,
    roughness: 0.92,
  });
  const birchBarkMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.78,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.2,
    roughness: 0.25,
  });
  const forestBannerMat = new THREE.MeshStandardMaterial({
    color: 0x059669,
    emissive: 0x047857,
    emissiveIntensity: 0.25,
    roughness: 0.65,
    side: THREE.DoubleSide,
  });

  // 3. Portões Oeste, Norte e Leste + estradas de ligação com as ruas da Cidade
  group.add(
    buildGateArchway(
      CITY_GATE_WEST.x,
      CITY_GATE_WEST.z,
      CITY_GATE_WEST.pillars,
      'ew',
      ashlarMat,
      darkStoneMat,
      woodMat,
      glowMat,
      forestBannerMat,
    ),
    buildGateArchway(
      CITY_GATE_EAST.x,
      CITY_GATE_EAST.z,
      CITY_GATE_EAST.pillars,
      'ew',
      ashlarMat,
      darkStoneMat,
      woodMat,
      glowMat,
      forestBannerMat,
    ),
    buildGateArchway(
      CITY_GATE_NORTH.x,
      CITY_GATE_NORTH.z,
      CITY_GATE_NORTH.pillars,
      'ns',
      ashlarMat,
      darkStoneMat,
      woodMat,
      glowMat,
      forestBannerMat,
    ),
  );

  // Calçadas de pedra conectando as ruas internas da cidade aos 3 portões
  const westRoad = new THREE.Mesh(
    new THREE.BoxGeometry(19.0, 0.03, 5.2),
    flagstoneMat,
  );
  westRoad.position.set(-44.5, 0.015, CITY_GATE_WEST.z);
  westRoad.receiveShadow = true;
  westRoad.userData.ppCategory = 'terrain';

  const eastRoad = new THREE.Mesh(
    new THREE.BoxGeometry(19.0, 0.03, 5.2),
    flagstoneMat,
  );
  eastRoad.position.set(44.5, 0.015, CITY_GATE_EAST.z);
  eastRoad.receiveShadow = true;
  eastRoad.userData.ppCategory = 'terrain';

  const northRoad = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 0.03, 25.0),
    flagstoneMat,
  );
  northRoad.position.set(CITY_GATE_NORTH.x, 0.015, -277.0);
  northRoad.receiveShadow = true;
  northRoad.userData.ppCategory = 'terrain';
  group.add(westRoad, eastRoad, northRoad);

  // Trilhas de terra batida adentrando cada floresta até a clareira central
  const trailStrips: Array<[number, number, number, number, number]> = [
    // Parte 5 (Oeste)
    [-64.0, -231.75, 22.0, 4.6, 0],
    [-86.0, -235.6, 23.0, 4.4, -0.36],
    [-106.0, -230.2, 24.0, 3.6, 0.72],
    [-105.0, -249.8, 24.0, 3.6, -0.78],
    // Parte 6 (Norte)
    [9.3, -297.5, 4.6, 20.0, 0],
    [4.6, -319.0, 4.4, 27.5, 0.34],
    [-12.0, -342.5, 3.6, 30.0, -0.76],
    [12.0, -342.0, 3.6, 29.0, 0.74],
    // Parte 7 (Leste)
    [64.0, -231.75, 22.0, 4.6, 0],
    [86.0, -235.6, 23.0, 4.4, 0.36],
    [105.5, -229.8, 24.0, 3.6, -0.78],
    [105.0, -250.2, 24.0, 3.6, 0.78],
  ];
  for (const [tx, tz, tw, td, rotY] of trailStrips) {
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(tw, 0.025, td),
      forestTrailMat,
    );
    pad.position.set(tx, 0.013, tz);
    pad.rotation.y = rotY;
    pad.receiveShadow = true;
    pad.userData.ppCategory = 'terrain';
    group.add(pad);
  }

  // Clareiras centrais de terra e anéis de pedra em cada floresta
  for (const cl of FOREST_PROP_DATA.clearings) {
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(cl.radius * 0.78, 24),
      forestTrailMat,
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.set(cl.x, 0.016, cl.z);
    disc.receiveShadow = true;
    disc.userData.ppCategory = 'terrain';
    group.add(disc);
  }

  group.add(
    buildForestGladeLandmark(-96.0, -239.5, 0x34d399, 0x059669, darkStoneMat, mossRingMat),
    buildForestGladeLandmark(0.0, -332.0, 0x2dd4bf, 0x0f766e, darkStoneMat, mossRingMat),
    buildForestGladeLandmark(96.0, -239.5, 0xfbbf24, 0xd97706, darkStoneMat, mossRingMat),
  );

  // Placas indicativas junto às entradas das 3 florestas
  group.add(
    buildForestSignpost(-56.2, -228.0, 0, woodMat, darkWoodMat),
    buildForestSignpost(5.6, -291.5, Math.PI / 2, woodMat, darkWoodMat),
    buildForestSignpost(56.2, -228.0, Math.PI, woodMat, darkWoodMat),
  );

  // 4. Árvores instanciadas por espécie (Pinheiro, Carvalho, Bétula)
  const pines = FOREST_PROP_DATA.trees.filter((t) => t.kind === 'pine');
  const oaks = FOREST_PROP_DATA.trees.filter((t) => t.kind === 'oak');
  const birches = FOREST_PROP_DATA.trees.filter((t) => t.kind === 'birch');

  const dummy = new THREE.Object3D();
  const colorTmp = new THREE.Color();

  // --- Pinheiros (tronco + 2 camadas de copa cônica) ---
  if (pines.length > 0) {
    const pineTrunkGeo = new THREE.CylinderGeometry(0.24, 0.42, 2.2, 7);
    pineTrunkGeo.translate(0, 1.1, 0);
    const pineLowGeo = new THREE.ConeGeometry(1.55, 2.6, 8);
    pineLowGeo.translate(0, 2.5, 0);
    const pineTopGeo = new THREE.ConeGeometry(1.12, 2.4, 8);
    pineTopGeo.translate(0, 4.0, 0);
    const foliageMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.84 });

    const trunks = new THREE.InstancedMesh(pineTrunkGeo, darkWoodMat, pines.length);
    const lowCanopy = new THREE.InstancedMesh(pineLowGeo, foliageMat, pines.length);
    const topCanopy = new THREE.InstancedMesh(pineTopGeo, foliageMat, pines.length);
    trunks.castShadow = !isSoftwareGl;
    lowCanopy.castShadow = !isSoftwareGl;
    topCanopy.castShadow = !isSoftwareGl;

    pines.forEach((t, i) => {
      dummy.position.set(t.x, 0, t.z);
      dummy.rotation.set(0, t.rot, 0);
      dummy.scale.setScalar(t.scale);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
      lowCanopy.setMatrixAt(i, dummy.matrix);
      topCanopy.setMatrixAt(i, dummy.matrix);

      const hue = t.zone === 6 ? 0.41 : t.zone === 7 ? 0.34 : 0.38;
      colorTmp.setHSL(hue + (i % 4) * 0.012, 0.48, 0.21 + (i % 3) * 0.035);
      lowCanopy.setColorAt(i, colorTmp);
      colorTmp.offsetHSL(0, 0, 0.04);
      topCanopy.setColorAt(i, colorTmp);
    });
    trunks.instanceMatrix.needsUpdate = true;
    lowCanopy.instanceMatrix.needsUpdate = true;
    topCanopy.instanceMatrix.needsUpdate = true;
    if (lowCanopy.instanceColor) lowCanopy.instanceColor.needsUpdate = true;
    if (topCanopy.instanceColor) topCanopy.instanceColor.needsUpdate = true;
    trunks.userData.ppCategory = 'prop';
    lowCanopy.userData.ppCategory = 'prop';
    topCanopy.userData.ppCategory = 'prop';
    group.add(trunks, lowCanopy, topCanopy);
  }

  // --- Carvalhos (tronco robusto + copa arredondada dupla) ---
  if (oaks.length > 0) {
    const oakTrunkGeo = new THREE.CylinderGeometry(0.3, 0.48, 2.1, 7);
    oakTrunkGeo.translate(0, 1.05, 0);
    const oakCrownAGeo = new THREE.DodecahedronGeometry(1.45, 1);
    oakCrownAGeo.translate(0, 2.95, 0);
    const oakCrownBGeo = new THREE.DodecahedronGeometry(1.05, 1);
    oakCrownBGeo.translate(0.5, 3.6, -0.35);
    const foliageMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.84 });

    const trunks = new THREE.InstancedMesh(oakTrunkGeo, darkWoodMat, oaks.length);
    const crownA = new THREE.InstancedMesh(oakCrownAGeo, foliageMat, oaks.length);
    const crownB = new THREE.InstancedMesh(oakCrownBGeo, foliageMat, oaks.length);
    trunks.castShadow = !isSoftwareGl;
    crownA.castShadow = !isSoftwareGl;
    crownB.castShadow = !isSoftwareGl;

    oaks.forEach((t, i) => {
      dummy.position.set(t.x, 0, t.z);
      dummy.rotation.set(0, t.rot, 0);
      dummy.scale.setScalar(t.scale);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
      crownA.setMatrixAt(i, dummy.matrix);
      crownB.setMatrixAt(i, dummy.matrix);

      const hue = t.zone === 7 ? 0.27 : t.zone === 6 ? 0.36 : 0.33;
      colorTmp.setHSL(hue + (i % 5) * 0.015, 0.5, 0.27 + (i % 3) * 0.04);
      crownA.setColorAt(i, colorTmp);
      colorTmp.offsetHSL(0.01, 0, 0.04);
      crownB.setColorAt(i, colorTmp);
    });
    trunks.instanceMatrix.needsUpdate = true;
    crownA.instanceMatrix.needsUpdate = true;
    crownB.instanceMatrix.needsUpdate = true;
    if (crownA.instanceColor) crownA.instanceColor.needsUpdate = true;
    if (crownB.instanceColor) crownB.instanceColor.needsUpdate = true;
    trunks.userData.ppCategory = 'prop';
    crownA.userData.ppCategory = 'prop';
    crownB.userData.ppCategory = 'prop';
    group.add(trunks, crownA, crownB);
  }

  // --- Bétulas (tronco claro + copa leve) ---
  if (birches.length > 0) {
    const birchTrunkGeo = new THREE.CylinderGeometry(0.18, 0.29, 2.5, 7);
    birchTrunkGeo.translate(0, 1.25, 0);
    const birchCrownGeo = new THREE.DodecahedronGeometry(1.22, 1);
    birchCrownGeo.translate(0, 3.3, 0);
    const foliageMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 });

    const trunks = new THREE.InstancedMesh(birchTrunkGeo, birchBarkMat, birches.length);
    const crowns = new THREE.InstancedMesh(birchCrownGeo, foliageMat, birches.length);
    trunks.castShadow = !isSoftwareGl;
    crowns.castShadow = !isSoftwareGl;

    birches.forEach((t, i) => {
      dummy.position.set(t.x, 0, t.z);
      dummy.rotation.set(0, t.rot, 0);
      dummy.scale.setScalar(t.scale);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
      crowns.setMatrixAt(i, dummy.matrix);

      const hue = t.zone === 7 ? 0.2 : 0.3;
      colorTmp.setHSL(hue + (i % 4) * 0.02, 0.56, 0.36 + (i % 3) * 0.04);
      crowns.setColorAt(i, colorTmp);
    });
    trunks.instanceMatrix.needsUpdate = true;
    crowns.instanceMatrix.needsUpdate = true;
    if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
    trunks.userData.ppCategory = 'prop';
    crowns.userData.ppCategory = 'prop';
    group.add(trunks, crowns);
  }

  // 5. Rochas musgosas, troncos caídos, samambaias e cogumelos
  if (FOREST_PROP_DATA.rocks.length > 0) {
    const rockGeo = new THREE.DodecahedronGeometry(1.0, 0);
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.88,
      metalness: 0.06,
    });
    const rocksMesh = new THREE.InstancedMesh(rockGeo, rockMat, FOREST_PROP_DATA.rocks.length);
    rocksMesh.castShadow = !isSoftwareGl;
    rocksMesh.receiveShadow = true;

    FOREST_PROP_DATA.rocks.forEach((r, i) => {
      dummy.position.set(r.x, r.height * 0.36, r.z);
      dummy.rotation.set(0.2, r.rot, 0.15);
      dummy.scale.set(r.radius, r.height * 0.65, r.radius * 0.9);
      dummy.updateMatrix();
      rocksMesh.setMatrixAt(i, dummy.matrix);
    });
    rocksMesh.instanceMatrix.needsUpdate = true;
    rocksMesh.userData.ppCategory = 'prop';
    group.add(rocksMesh);
  }

  for (const log of FOREST_PROP_DATA.logs) {
    const logMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(log.radius, log.radius * 1.1, log.length, 8),
      darkWoodMat,
    );
    logMesh.rotation.z = Math.PI / 2;
    logMesh.rotation.y = log.yaw;
    logMesh.position.set(log.x, log.radius * 0.72, log.z);
    logMesh.castShadow = !isSoftwareGl;
    logMesh.receiveShadow = true;
    logMesh.userData.ppCategory = 'prop';
    group.add(logMesh);
  }

  if (FOREST_PROP_DATA.ferns.length > 0) {
    const fernGeo = new THREE.ConeGeometry(0.55, 0.45, 5);
    fernGeo.scale(1, -1, 1);
    fernGeo.translate(0, 0.22, 0);
    const fernMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.85,
    });
    const fernsMesh = new THREE.InstancedMesh(fernGeo, fernMat, FOREST_PROP_DATA.ferns.length);
    FOREST_PROP_DATA.ferns.forEach((f, i) => {
      dummy.position.set(f.x, 0, f.z);
      dummy.rotation.set(0, f.rot, 0);
      dummy.scale.setScalar(f.scale);
      dummy.updateMatrix();
      fernsMesh.setMatrixAt(i, dummy.matrix);
      colorTmp.setHSL(f.zone === 7 ? 0.28 : 0.36, 0.52, 0.32 + (i % 3) * 0.04);
      fernsMesh.setColorAt(i, colorTmp);
    });
    fernsMesh.instanceMatrix.needsUpdate = true;
    if (fernsMesh.instanceColor) fernsMesh.instanceColor.needsUpdate = true;
    group.add(fernsMesh);
  }

  if (FOREST_PROP_DATA.mushrooms.length > 0) {
    const capGeo = new THREE.SphereGeometry(0.24, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55);
    capGeo.translate(0, 0.26, 0);
    const stemGeo = new THREE.CylinderGeometry(0.06, 0.08, 0.28, 6);
    stemGeo.translate(0, 0.14, 0);
    const capMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x1e293b,
      emissiveIntensity: 0.35,
      roughness: 0.35,
    });
    const stemMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7 });
    const caps = new THREE.InstancedMesh(capGeo, capMat, FOREST_PROP_DATA.mushrooms.length);
    const stems = new THREE.InstancedMesh(stemGeo, stemMat, FOREST_PROP_DATA.mushrooms.length);
    FOREST_PROP_DATA.mushrooms.forEach((m, i) => {
      dummy.position.set(m.x, 0, m.z);
      dummy.rotation.set(0, i * 0.9, 0);
      dummy.scale.setScalar(m.scale);
      dummy.updateMatrix();
      caps.setMatrixAt(i, dummy.matrix);
      stems.setMatrixAt(i, dummy.matrix);
      colorTmp.setHex(m.color);
      caps.setColorAt(i, colorTmp);
    });
    caps.instanceMatrix.needsUpdate = true;
    stems.instanceMatrix.needsUpdate = true;
    if (caps.instanceColor) caps.instanceColor.needsUpdate = true;
    group.add(stems, caps);
  }

  const treeEntries: Array<[number, number, 5 | 6 | 7]> = FOREST_PROP_DATA.trees.map((t) => [
    t.x,
    t.z,
    t.zone,
  ]);

  return { group, treeEntries };
}
