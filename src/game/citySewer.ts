import * as THREE from 'three';
import { getCityBuildingTextures } from './cityBuildingTextures';
import { InteriorBoxCollider } from './cityInteriors';
import { SEWER_BOUNDS, resolveSewerStaticCollisions } from './worldObstacles';

export const CITY_SEWER_ENTRANCE = {
  x: 8.6,
  z: -209.0,
  exitX: 8.6,
  exitZ: -207.1,
  exitYaw: 0,
  interactRadius: 2.55,
} as const;

export function isNearCitySewerEntrance(
  x: number,
  z: number,
  maxDist: number = CITY_SEWER_ENTRANCE.interactRadius,
): boolean {
  if (z > -196.0) return false;
  return (
    Math.hypot(x - CITY_SEWER_ENTRANCE.x, z - CITY_SEWER_ENTRANCE.z) <= maxDist
  );
}

export function buildCitySewerEntranceProp(): THREE.Group {
  const group = new THREE.Group();
  group.position.set(CITY_SEWER_ENTRANCE.x, 0, CITY_SEWER_ENTRANCE.z);
  group.userData.ppCategory = 'prop';

  const tex =
    typeof document !== 'undefined' ? getCityBuildingTextures() : null;

  const stoneCurbMat = new THREE.MeshStandardMaterial({
    color: 0x57534e,
    map: tex?.stoneMap ?? null,
    roughness: 0.9,
    metalness: 0.05,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.45,
    metalness: 0.78,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xb45309,
    roughness: 0.38,
    metalness: 0.72,
  });
  const pitMat = new THREE.MeshBasicMaterial({ color: 0x050b0a });
  const sewerMistMat = new THREE.MeshBasicMaterial({
    color: 0x14b8a6,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  const lanternGlowMat = new THREE.MeshStandardMaterial({
    color: 0x5eead4,
    emissive: 0x0d9488,
    emissiveIntensity: 1.45,
    roughness: 0.2,
  });

  // Base de pedra octogonal ao redor do bueiro
  const baseCurb = new THREE.Mesh(
    new THREE.CylinderGeometry(1.02, 1.14, 0.24, 12),
    stoneCurbMat,
  );
  baseCurb.position.y = 0.12;
  baseCurb.castShadow = true;
  baseCurb.receiveShadow = true;

  // Poço escuro interno e brilho úmido do esgoto
  const pitDisc = new THREE.Mesh(new THREE.CircleGeometry(0.74, 18), pitMat);
  pitDisc.rotation.x = -Math.PI / 2;
  pitDisc.position.y = 0.242;

  const mistDisc = new THREE.Mesh(
    new THREE.RingGeometry(0.18, 0.68, 18),
    sewerMistMat,
  );
  mistDisc.rotation.x = -Math.PI / 2;
  mistDisc.position.y = 0.245;

  // Anel de ferro fundido + grade de barras cruzadas
  const ironRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.76, 0.075, 8, 20),
    ironMat,
  );
  ironRim.rotation.x = Math.PI / 2;
  ironRim.position.y = 0.25;
  ironRim.castShadow = true;

  const barGeo = new THREE.BoxGeometry(1.36, 0.045, 0.065);
  for (let i = -2; i <= 2; i++) {
    const bar = new THREE.Mesh(barGeo, ironMat);
    bar.position.set(0, 0.255, i * 0.24);
    bar.castShadow = true;
    group.add(bar);
  }
  const crossBarGeo = new THREE.BoxGeometry(0.065, 0.045, 1.36);
  for (const cx of [-0.28, 0.28]) {
    const cbar = new THREE.Mesh(crossBarGeo, ironMat);
    cbar.position.set(cx, 0.255, 0);
    cbar.castShadow = true;
    group.add(cbar);
  }

  // Tampa pesada articulada entreaberta na borda norte
  const lidGroup = new THREE.Group();
  lidGroup.position.set(0, 0.26, -0.78);
  lidGroup.rotation.x = -1.08;
  const lidDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.7, 0.07, 14),
    ironMat,
  );
  lidDisc.position.set(0, 0, -0.42);
  lidDisc.castShadow = true;
  const lidRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.14, 0.025, 6, 12),
    brassMat,
  );
  lidRing.rotation.x = Math.PI / 2;
  lidRing.position.set(0, 0.05, -0.52);
  lidGroup.add(lidDisc, lidRing);

  // Marco lateral com lanterna de sinalização verde-esmeralda
  const bollard = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.21, 0.95, 8),
    stoneCurbMat,
  );
  bollard.position.set(1.06, 0.475, -0.35);
  bollard.castShadow = true;
  const postRod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.05, 0.55, 6),
    ironMat,
  );
  postRod.position.set(1.06, 1.18, -0.35);
  const lanternArm = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.05, 0.05),
    ironMat,
  );
  lanternArm.position.set(0.92, 1.42, -0.35);
  const lanternBulb = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.14, 0),
    lanternGlowMat,
  );
  lanternBulb.position.set(0.78, 1.28, -0.35);

  group.add(
    baseCurb,
    pitDisc,
    mistDisc,
    ironRim,
    lidGroup,
    bollard,
    postRod,
    lanternArm,
    lanternBulb,
  );
  return group;
}

export interface ActiveSewerScene {
  name: string;
  group: THREE.Group;
  halfW: number;
  halfD: number;
  spawnX: number;
  spawnZ: number;
  spawnYaw: number;
  exitLadderX: number;
  exitLadderZ: number;
  colliders: InteriorBoxCollider[];
  waterStrips: Array<{ mesh: THREE.Object3D; baseZ: number; speed: number; span: number }>;
  ripples: Array<{ mesh: THREE.Object3D; phase: number }>;
  spinners: Array<{ mesh: THREE.Object3D; speed: number; axis: 'x' | 'y' | 'z' }>;
  floaters: Array<{ mesh: THREE.Object3D; baseY: number; amp: number; speed: number }>;
  flickerLights: Array<{ light: THREE.PointLight; baseIntensity: number; phase: number }>;
  ownedGeometries: THREE.BufferGeometry[];
  ownedMaterials: THREE.Material[];
}

export function buildSewerScene(shadowTex: THREE.Texture): ActiveSewerScene {
  const group = new THREE.Group();
  const halfW = SEWER_BOUNDS.halfW;
  const halfD = SEWER_BOUNDS.halfD;
  const wallH = 4.2;

  const ownedGeometries: THREE.BufferGeometry[] = [];
  const ownedMaterials: THREE.Material[] = [];
  const colliders: InteriorBoxCollider[] = [];
  const waterStrips: ActiveSewerScene['waterStrips'] = [];
  const ripples: ActiveSewerScene['ripples'] = [];
  const spinners: ActiveSewerScene['spinners'] = [];
  const floaters: ActiveSewerScene['floaters'] = [];
  const flickerLights: ActiveSewerScene['flickerLights'] = [];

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

  const floorStoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x475569,
      map: tex?.stoneMap ?? null,
      roughness: 0.88,
      metalness: 0.06,
    }),
  );
  const wetBrickMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3f4e4a,
      map: tex?.brickMap ?? null,
      roughness: 0.84,
      metalness: 0.08,
    }),
  );
  const darkStoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x263130,
      roughness: 0.9,
      metalness: 0.08,
    }),
  );
  const mossMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x166534,
      roughness: 0.92,
      metalness: 0.02,
    }),
  );
  const woodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x6b4423,
      map: tex?.woodMap ?? null,
      roughness: 0.8,
      metalness: 0.04,
    }),
  );
  const darkWoodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x432914,
      roughness: 0.84,
      metalness: 0.05,
    }),
  );
  const ironMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.45,
      metalness: 0.78,
    }),
  );
  const copperMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x92522d,
      roughness: 0.42,
      metalness: 0.72,
    }),
  );
  const canalWaterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0f766e,
      emissive: 0x042f2e,
      emissiveIntensity: 0.65,
      roughness: 0.14,
      metalness: 0.2,
    }),
  );
  const foamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x5eead4,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    }),
  );
  const lanternGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.55,
      roughness: 0.2,
    }),
  );
  const bioGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x6ee7b7,
      emissive: 0x10b981,
      emissiveIntensity: 1.4,
      roughness: 0.25,
    }),
  );
  const shaftLightMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );

  // 1. Piso das galerias oeste e leste + terraço sul (canal central rebaixado entre x=-2.6 e x=2.6)
  const westDeck = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(9.4, 0.4, 34.0)),
    floorStoneMat,
  );
  westDeck.position.set(-7.3, -0.2, 0);
  westDeck.receiveShadow = true;

  const eastDeck = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(9.4, 0.4, 34.0)),
    floorStoneMat,
  );
  eastDeck.position.set(7.3, -0.2, 0);
  eastDeck.receiveShadow = true;

  // Terraço sul cobrindo toda a entrada da escada (z = 10.6..17.0)
  const southTerrace = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(5.6, 0.4, 6.4)),
    floorStoneMat,
  );
  southTerrace.position.set(0, -0.2, 13.8);
  southTerrace.receiveShadow = true;

  // Leito do canal central e superfície d'água animada
  const canalBed = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(5.4, 0.2, 27.6)),
    darkStoneMat,
  );
  canalBed.position.set(0, -0.72, -2.6);
  canalBed.receiveShadow = true;

  const canalWater = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(5.2, 27.0)),
    canalWaterMat,
  );
  canalWater.rotation.x = -Math.PI / 2;
  canalWater.position.set(0, -0.22, -2.9);

  // Bordas de alvenaria ao longo do canal
  [-2.62, 2.62].forEach((cx) => {
    const canalWall = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.28, 0.68, 26.8)),
      darkStoneMat,
    );
    canalWall.position.set(cx, -0.32, -2.8);
    canalWall.receiveShadow = true;
    group.add(canalWall);
  });

  // Faixas de correnteza fluindo pelo canal
  const stripGeo = trackGeo(new THREE.PlaneGeometry(0.32, 2.2));
  for (let i = 0; i < 10; i++) {
    const strip = new THREE.Mesh(stripGeo, foamMat);
    strip.rotation.x = -Math.PI / 2;
    const bx = ((i % 3) - 1) * 1.15;
    const bz = -14.0 + i * 2.5;
    strip.position.set(bx, -0.205, bz);
    group.add(strip);
    waterStrips.push({
      mesh: strip,
      baseZ: bz,
      speed: 1.35 + (i % 3) * 0.25,
      span: 24.5,
    });
  }

  group.add(westDeck, eastDeck, southTerrace, canalBed, canalWater);

  // Colisores do canal nos trechos sem ponte
  colliders.push(
    { x: 0, z: 6.1, hx: 2.58, hz: 4.35 },
    { x: 0, z: -5.8, hx: 2.58, hz: 4.05 },
    { x: 0, z: -14.3, hx: 2.58, hz: 1.55 },
  );

  // 2. Pontes sobre o canal (Central z=0 e Norte z=-11.3)
  const buildBridge = (bz: number, halfSpanZ: number) => {
    const br = new THREE.Group();
    br.position.set(0, 0, bz);
    const deck = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(5.8, 0.22, halfSpanZ * 2)),
      woodMat,
    );
    deck.position.y = -0.05;
    deck.castShadow = true;
    deck.receiveShadow = true;
    br.add(deck);

    // Vigas inferiores e parapeitos norte/sul (deixando passagem X aberta)
    [-halfSpanZ + 0.14, halfSpanZ - 0.14].forEach((rz) => {
      const rail = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(5.4, 0.14, 0.14)),
        darkWoodMat,
      );
      rail.position.set(0, 0.72, rz);
      br.add(rail);
      for (const px of [-2.45, 0, 2.45]) {
        const post = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.18, 0.82, 0.18)),
          darkStoneMat,
        );
        post.position.set(px, 0.38, rz);
        post.castShadow = true;
        br.add(post);
      }
    });
    group.add(br);
  };
  buildBridge(0, 1.55);
  buildBridge(-11.3, 1.25);

  // 3. Paredes de tijolos úmidos (norte, oeste, leste e sul rebaixada) + pilares em arco
  const wallT = 0.55;
  const backWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(24.0 + wallT * 2, wallH, wallT)),
    wetBrickMat,
  );
  backWall.position.set(0, wallH * 0.5, -halfD - wallT * 0.5);
  backWall.receiveShadow = true;

  [-1, 1].forEach((side) => {
    const sideWall = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(wallT, wallH, 34.0)),
      wetBrickMat,
    );
    sideWall.position.set(side * (halfW + wallT * 0.5), wallH * 0.5, 0);
    sideWall.receiveShadow = true;
    group.add(sideWall);
  });

  // Parede sul rebaixada para não obstruir câmera isométrica
  const southWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(24.0 + wallT * 2, 1.05, wallT)),
    darkStoneMat,
  );
  southWall.position.set(0, 0.525, halfD + wallT * 0.5);
  group.add(backWall, southWall);

  // Pilares laterais com arcos de reforço e arandelas iluminadas
  const pillarGeo = trackGeo(new THREE.BoxGeometry(0.9, wallH, 0.9));
  const ribGeo = trackGeo(new THREE.BoxGeometry(2.6, 0.42, 0.65));
  const lanternGlassGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.34, 0.24));
  const lanternCapGeo = trackGeo(new THREE.ConeGeometry(0.22, 0.18, 4));
  const bracketGeo = trackGeo(new THREE.BoxGeometry(0.45, 0.08, 0.08));

  for (let i = 0; i < 4; i++) {
    const pz = -12.0 + i * 8.0;
    [-1, 1].forEach((side) => {
      const pillar = new THREE.Mesh(pillarGeo, darkStoneMat);
      pillar.position.set(side * (halfW - 0.35), wallH * 0.5, pz);
      pillar.castShadow = true;
      pillar.receiveShadow = true;

      const rib = new THREE.Mesh(ribGeo, darkStoneMat);
      rib.position.set(side * (halfW - 1.35), wallH - 0.28, pz);
      rib.rotation.z = side * 0.22;

      const bracket = new THREE.Mesh(bracketGeo, ironMat);
      bracket.position.set(side * (halfW - 0.95), 2.35, pz);
      const glass = new THREE.Mesh(lanternGlassGeo, lanternGlowMat);
      glass.position.set(side * (halfW - 1.15), 2.15, pz);
      const cap = new THREE.Mesh(lanternCapGeo, ironMat);
      cap.rotation.y = Math.PI * 0.25;
      cap.position.set(side * (halfW - 1.15), 2.4, pz);

      group.add(pillar, rib, bracket, glass, cap);
      colliders.push({
        x: side * (halfW - 0.35),
        z: pz,
        hx: 0.55,
        hz: 0.55,
      });

      // Luzes pontuais nas laterais centrais (6 luzes alternadas para performance ótima)
      if ((i + (side > 0 ? 1 : 0)) % 2 === 0) {
        const pt = new THREE.PointLight(0xfbbf24, 2.2, 15.0, 1.35);
        pt.position.set(side * (halfW - 1.4), 2.25, pz);
        group.add(pt);
        flickerLights.push({
          light: pt,
          baseIntensity: 2.2,
          phase: i * 1.4 + (side > 0 ? 0.7 : 0),
        });
      }
    });
  }

  // 4. Escada de saída para a Cidade Humana + feixe de luz da grade superior (sul)
  const exitLadderX = 0;
  const exitLadderZ = 15.0;

  const landingStone = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.8, 0.14, 2.0)),
    darkStoneMat,
  );
  landingStone.position.set(exitLadderX, 0.07, exitLadderZ + 0.5);
  landingStone.receiveShadow = true;

  // Escada vertical de ferro encostada ao poço sul
  const railGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 4.1, 8));
  [-0.38, 0.38].forEach((rx) => {
    const rail = new THREE.Mesh(railGeo, ironMat);
    rail.position.set(exitLadderX + rx, 2.05, exitLadderZ + 1.35);
    rail.castShadow = true;
    group.add(rail);
  });
  const rungGeo = trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 0.76, 6));
  for (let r = 0; r < 9; r++) {
    const rung = new THREE.Mesh(rungGeo, ironMat);
    rung.rotation.z = Math.PI * 0.5;
    rung.position.set(exitLadderX, 0.42 + r * 0.42, exitLadderZ + 1.32);
    group.add(rung);
  }

  // Feixe suave de claridade descendo do bueiro da cidade
  const shaftCone = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.82, 1.35, 4.2, 14, 1, true)),
    shaftLightMat,
  );
  shaftCone.position.set(exitLadderX, 2.15, exitLadderZ + 0.4);
  const exitSpot = new THREE.PointLight(0x99f6e4, 2.1, 12.0, 1.4);
  exitSpot.position.set(exitLadderX, 2.8, exitLadderZ);
  group.add(landingStone, shaftCone, exitSpot);

  // Sombra de contato de saída no tapete de pedra
  const ladderShadow = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(2.0, 1.6)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.4,
        depthWrite: false,
      }),
    ),
  );
  ladderShadow.rotation.x = -Math.PI / 2;
  ladderShadow.position.set(exitLadderX, 0.145, exitLadderZ + 0.5);
  group.add(ladderShadow);

  // 5. Canos de drenagem com quedas d'água para o canal + roda d'água giratória
  const addDrainPipe = (side: -1 | 1, pz: number) => {
    const pipe = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 9.2, 10)),
      copperMat,
    );
    pipe.rotation.z = Math.PI * 0.5;
    pipe.position.set(side * 7.2, 2.55, pz);
    pipe.castShadow = true;

    const collar = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.32, 0.06, 6, 12)),
      ironMat,
    );
    collar.rotation.y = Math.PI * 0.5;
    collar.position.set(side * 2.65, 2.55, pz);

    const curve = new THREE.CubicBezierCurve3(
      new THREE.Vector3(side * 2.58, 2.5, pz),
      new THREE.Vector3(side * 1.95, 2.38, pz),
      new THREE.Vector3(side * 1.68, 1.25, pz),
      new THREE.Vector3(side * 1.55, -0.22, pz),
    );
    const stream = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(curve, 12, 0.12, 6, false)),
      foamMat,
    );

    const ripple = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(0.35, 0.48, 20)),
      foamMat,
    );
    ripple.rotation.x = -Math.PI / 2;
    ripple.position.set(side * 1.55, -0.2, pz);

    group.add(pipe, collar, stream, ripple);
    ripples.push({ mesh: ripple, phase: (pz + 15) * 0.25 });
  };
  addDrainPipe(-1, -7.2);
  addDrainPipe(1, 5.4);

  // Roda d'água de ferro na lateral do canal (z = -5.5)
  const wheelGroup = new THREE.Group();
  wheelGroup.position.set(-2.3, 0.65, -5.5);
  const wheelRim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.15, 0.1, 8, 18)),
    ironMat,
  );
  wheelRim.rotation.y = Math.PI * 0.5;
  wheelGroup.add(wheelRim);
  const paddleGeo = trackGeo(new THREE.BoxGeometry(0.45, 0.1, 2.3));
  for (let p = 0; p < 4; p++) {
    const paddle = new THREE.Mesh(paddleGeo, woodMat);
    paddle.rotation.x = (p / 4) * Math.PI;
    wheelGroup.add(paddle);
  }
  const axle = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 1.1, 8)),
    copperMat,
  );
  axle.rotation.z = Math.PI * 0.5;
  wheelGroup.add(axle);
  group.add(wheelGroup);
  spinners.push({ mesh: wheelGroup, speed: 0.75, axis: 'x' });

  // 6. Grade norte da comporta + cristais bioluminescentes + caixotes/barris
  const sluiceGroup = new THREE.Group();
  sluiceGroup.position.set(0, 0, -halfD + 0.35);
  const sluiceFrame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(5.6, 3.2, 0.35)),
    darkStoneMat,
  );
  sluiceFrame.position.y = 1.6;
  const sluiceOpening = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.2, 2.4, 0.4)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0x030706 })),
  );
  sluiceOpening.position.y = 1.25;
  sluiceGroup.add(sluiceFrame, sluiceOpening);
  for (let bx = -1.8; bx <= 1.81; bx += 0.45) {
    const bar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 2.5, 6)),
      ironMat,
    );
    bar.position.set(bx, 1.25, 0.12);
    sluiceGroup.add(bar);
  }
  const valveWheel = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.42, 0.055, 6, 14)),
    copperMat,
  );
  valveWheel.position.set(3.4, 1.35, 0.15);
  sluiceGroup.add(valveWheel);
  group.add(sluiceGroup);

  // Aglomerados de musgo e cristais úmidos nas galerias
  const mossGeo = trackGeo(new THREE.DodecahedronGeometry(0.42, 0));
  const crystalGeo = trackGeo(new THREE.OctahedronGeometry(0.24, 0));
  const bioSpots: Array<[number, number]> = [
    [-9.2, -13.5],
    [9.4, -14.0],
    [-9.6, 2.8],
    [9.2, -3.5],
    [8.8, 11.2],
  ];
  for (let i = 0; i < bioSpots.length; i++) {
    const [mx, mz] = bioSpots[i];
    const mound = new THREE.Mesh(mossGeo, mossMat);
    mound.scale.set(1.3, 0.45, 1.1);
    mound.position.set(mx, 0.15, mz);
    const crystal = new THREE.Mesh(crystalGeo, bioGlowMat);
    crystal.position.set(mx, 0.58, mz);
    group.add(mound, crystal);
    floaters.push({
      mesh: crystal,
      baseY: 0.58,
      amp: 0.07,
      speed: 2.1 + i * 0.35,
    });
    colliders.push({ x: mx, z: mz, hx: 0.65, hz: 0.65 });
  }

  // Barris e caixas nas laterais das galerias
  const crateGeo = trackGeo(new THREE.BoxGeometry(0.95, 0.9, 0.95));
  const barrelGeo = trackGeo(new THREE.CylinderGeometry(0.36, 0.38, 0.88, 10));
  const stashSpots: Array<[number, number]> = [
    [-7.8, 7.6],
    [7.6, 7.4],
    [-8.2, -2.5],
    [7.8, -8.5],
    [-6.6, -13.8],
    [6.8, -13.6],
  ];
  for (let i = 0; i < stashSpots.length; i++) {
    const [sx, sz] = stashSpots[i];
    const crate = new THREE.Mesh(crateGeo, darkWoodMat);
    crate.position.set(sx, 0.45, sz);
    crate.castShadow = true;
    crate.receiveShadow = true;
    const barrel = new THREE.Mesh(barrelGeo, woodMat);
    barrel.position.set(sx + 0.85, 0.44, sz + 0.15);
    barrel.castShadow = true;
    group.add(crate, barrel);
    colliders.push({ x: sx + 0.35, z: sz + 0.05, hx: 1.05, hz: 0.72 });
  }

  // Luz ambiente da câmara norte
  const northBioLight = new THREE.PointLight(0x34d399, 1.85, 16.0, 1.3);
  northBioLight.position.set(0, 2.2, -13.5);
  group.add(northBioLight);
  flickerLights.push({ light: northBioLight, baseIntensity: 1.85, phase: 1.2 });

  return {
    name: 'Esgoto da Cidade',
    group,
    halfW,
    halfD,
    spawnX: 0,
    spawnZ: 12.2,
    spawnYaw: Math.PI,
    exitLadderX,
    exitLadderZ,
    colliders,
    waterStrips,
    ripples,
    spinners,
    floaters,
    flickerLights,
    ownedGeometries,
    ownedMaterials,
  };
}

export function resolveSewerCollisions(
  _sewer: ActiveSewerScene,
  x: number,
  z: number,
): [number, number] {
  return resolveSewerStaticCollisions(x, z, 0.65);
}

export function updateSewerScene(
  sewer: ActiveSewerScene,
  _dt: number,
  elapsed: number,
): void {
  for (const s of sewer.waterStrips) {
    const offset = ((s.baseZ + 15.0 + elapsed * s.speed) % s.span) - 15.0;
    s.mesh.position.z = offset;
  }
  for (const r of sewer.ripples) {
    const t = (elapsed * 0.9 + r.phase) % 1;
    const sc = 0.7 + t * 1.45;
    r.mesh.scale.set(sc, sc, 1);
  }
  for (const sp of sewer.spinners) {
    sp.mesh.rotation[sp.axis] = elapsed * sp.speed;
  }
  for (const fl of sewer.floaters) {
    fl.mesh.position.y = fl.baseY + Math.sin(elapsed * fl.speed) * fl.amp;
    fl.mesh.rotation.y = elapsed * 1.1;
  }
  for (const l of sewer.flickerLights) {
    l.light.intensity =
      l.baseIntensity +
      Math.sin(elapsed * 7.8 + l.phase) * 0.16 +
      Math.cos(elapsed * 12.4 + l.phase) * 0.08;
  }
}

export function disposeSewerScene(sewer: ActiveSewerScene): void {
  for (const g of sewer.ownedGeometries) {
    g.dispose();
  }
  for (const m of sewer.ownedMaterials) {
    m.dispose();
  }
}
