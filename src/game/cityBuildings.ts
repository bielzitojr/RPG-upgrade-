import * as THREE from 'three';
import { getCityBuildingTextures } from './cityBuildingTextures';
import { CityBuildingKind, CityStallTheme } from './rustEngineBridge';

export interface CityPalette {
  flagstoneMat: THREE.MeshStandardMaterial;
  ashlarMat: THREE.MeshStandardMaterial;
  darkStoneMat: THREE.MeshStandardMaterial;
  trimGoldMat: THREE.MeshStandardMaterial;
  timberMat: THREE.MeshStandardMaterial;
  woodPlankMat: THREE.MeshStandardMaterial;
  slateRoofMat: THREE.MeshStandardMaterial;
  ironMat: THREE.MeshStandardMaterial;
  warmGlowMat: THREE.MeshStandardMaterial;
  royalBannerMat: THREE.MeshStandardMaterial;
}

export interface CityBuildingSpec {
  x: number;
  z: number;
  w: number;
  d: number;
  floors: 1 | 2;
  roofColor: number;
  wallColor: number;
  yaw: number;
  kind: CityBuildingKind;
}

export interface CityStallSpec {
  x: number;
  z: number;
  yaw: number;
  stripeColor: number;
  theme: CityStallTheme;
}

export interface CityAnimatedTargets {
  floatingCrystals: Array<{
    mesh: THREE.Object3D;
    baseY: number;
    phase: number;
    speed: number;
    amp: number;
  }>;
  spinningRings: Array<{
    mesh: THREE.Object3D;
    axis: 'x' | 'y' | 'z';
    speed: number;
  }>;
  flickerGlows: Array<{
    mesh: THREE.Mesh;
    baseScale: number;
    phase: number;
  }>;
}

interface ExtraMaterials {
  copperMat: THREE.MeshStandardMaterial;
  brickMat: THREE.MeshStandardMaterial;
  emberMat: THREE.MeshStandardMaterial;
  arcaneCyanMat: THREE.MeshStandardMaterial;
  arcaneVioletMat: THREE.MeshStandardMaterial;
  emeraldBrewMat: THREE.MeshStandardMaterial;
  rubyMat: THREE.MeshStandardMaterial;
  amberMat: THREE.MeshStandardMaterial;
  glassConservatoryMat: THREE.MeshPhysicalMaterial;
  foliageMat: THREE.MeshStandardMaterial;
  parchmentMat: THREE.MeshStandardMaterial;
  steelMat: THREE.MeshStandardMaterial;
  breadMat: THREE.MeshStandardMaterial;
  creamClothMat: THREE.MeshStandardMaterial;
  crimsonClothMat: THREE.MeshStandardMaterial;
  terracottaMat: THREE.MeshStandardMaterial;
  stoneBlockMat: THREE.MeshStandardMaterial;
  woodGrainMat: THREE.MeshStandardMaterial;
  shutterGreenMat: THREE.MeshStandardMaterial;
  shutterBlueMat: THREE.MeshStandardMaterial;
  shutterRedMat: THREE.MeshStandardMaterial;
  brassMat: THREE.MeshStandardMaterial;
  burlapMat: THREE.MeshStandardMaterial;
}

let cachedExtraMats: ExtraMaterials | null = null;

function getExtraMaterials(): ExtraMaterials {
  if (cachedExtraMats) return cachedExtraMats;
  const tex = getCityBuildingTextures();
  cachedExtraMats = {
    copperMat: new THREE.MeshStandardMaterial({
      color: 0xc8743c,
      roughness: 0.28,
      metalness: 0.82,
    }),
    brickMat: new THREE.MeshStandardMaterial({
      color: 0xd99b8c,
      map: tex.brickMap,
      roughness: 0.88,
      metalness: 0.04,
    }),
    emberMat: new THREE.MeshStandardMaterial({
      color: 0xfb923c,
      emissive: 0xea580c,
      emissiveIntensity: 1.85,
      roughness: 0.3,
    }),
    arcaneCyanMat: new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x06b6d4,
      emissiveIntensity: 1.45,
      roughness: 0.2,
      metalness: 0.25,
    }),
    arcaneVioletMat: new THREE.MeshStandardMaterial({
      color: 0xd8b4fe,
      emissive: 0x9333ea,
      emissiveIntensity: 1.5,
      roughness: 0.2,
      metalness: 0.3,
    }),
    emeraldBrewMat: new THREE.MeshStandardMaterial({
      color: 0x6ee7b7,
      emissive: 0x10b981,
      emissiveIntensity: 1.5,
      roughness: 0.22,
    }),
    rubyMat: new THREE.MeshStandardMaterial({
      color: 0xfb7185,
      emissive: 0xe11d48,
      emissiveIntensity: 1.1,
      roughness: 0.22,
    }),
    amberMat: new THREE.MeshStandardMaterial({
      color: 0xfcd34d,
      emissive: 0xd97706,
      emissiveIntensity: 1.0,
      roughness: 0.25,
    }),
    glassConservatoryMat: new THREE.MeshPhysicalMaterial({
      color: 0xbaf3fc,
      emissive: 0x0e7490,
      emissiveIntensity: 0.28,
      roughness: 0.12,
      metalness: 0.15,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    }),
    foliageMat: new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      roughness: 0.84,
      metalness: 0.02,
    }),
    parchmentMat: new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      roughness: 0.8,
      metalness: 0.02,
    }),
    steelMat: new THREE.MeshStandardMaterial({
      color: 0xd4dce6,
      roughness: 0.22,
      metalness: 0.88,
    }),
    breadMat: new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.72,
      metalness: 0.04,
    }),
    creamClothMat: new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.76,
    }),
    crimsonClothMat: new THREE.MeshStandardMaterial({
      color: 0xb91c1c,
      roughness: 0.68,
      side: THREE.DoubleSide,
    }),
    terracottaMat: new THREE.MeshStandardMaterial({
      color: 0xc2410c,
      map: tex.shingleMap,
      roughness: 0.72,
      metalness: 0.06,
    }),
    stoneBlockMat: new THREE.MeshStandardMaterial({
      color: 0xb8c0cc,
      map: tex.stoneMap,
      bumpMap: tex.stoneBump,
      bumpScale: 0.045,
      roughness: 0.86,
      metalness: 0.06,
    }),
    woodGrainMat: new THREE.MeshStandardMaterial({
      color: 0x9c663b,
      map: tex.woodMap,
      roughness: 0.78,
      metalness: 0.04,
    }),
    shutterGreenMat: new THREE.MeshStandardMaterial({
      color: 0x1e5631,
      roughness: 0.62,
      metalness: 0.04,
    }),
    shutterBlueMat: new THREE.MeshStandardMaterial({
      color: 0x1e3a5f,
      roughness: 0.62,
      metalness: 0.05,
    }),
    shutterRedMat: new THREE.MeshStandardMaterial({
      color: 0x882924,
      roughness: 0.64,
      metalness: 0.04,
    }),
    brassMat: new THREE.MeshStandardMaterial({
      color: 0xeab308,
      roughness: 0.24,
      metalness: 0.86,
    }),
    burlapMat: new THREE.MeshStandardMaterial({
      color: 0xc5a87a,
      roughness: 0.92,
      metalness: 0.01,
    }),
  };
  return cachedExtraMats;
}

function makeWallMat(color: number): THREE.MeshStandardMaterial {
  const tex = getCityBuildingTextures();
  return new THREE.MeshStandardMaterial({
    color,
    map: tex.plasterMap,
    bumpMap: tex.plasterBump,
    bumpScale: 0.032,
    roughness: 0.88,
    metalness: 0.02,
  });
}

function makeRoofMat(color: number): THREE.MeshStandardMaterial {
  const tex = getCityBuildingTextures();
  return new THREE.MeshStandardMaterial({
    color,
    map: tex.shingleMap,
    bumpMap: tex.shingleBump,
    bumpScale: 0.055,
    roughness: 0.56,
    metalness: 0.14,
  });
}

function addGableRoof(
  parent: THREE.Group,
  lw: number,
  ld: number,
  baseY: number,
  roofH: number,
  roofMat: THREE.Material,
  wallMat: THREE.Material,
  overhangX = 0.75,
  overhangZ = 0.58,
  trimMat?: THREE.Material,
): void {
  const slopeHalf = Math.hypot(ld * 0.5 + overhangZ, roofH);
  const slopeAngle = Math.atan2(roofH, ld * 0.5 + overhangZ);

  const roofFront = new THREE.Mesh(
    new THREE.BoxGeometry(lw + overhangX, 0.2, slopeHalf),
    roofMat,
  );
  roofFront.position.set(0, baseY + roofH * 0.48, ld * 0.25 + overhangZ * 0.35);
  roofFront.rotation.x = slopeAngle;
  roofFront.castShadow = true;
  roofFront.receiveShadow = true;

  const roofBack = new THREE.Mesh(
    new THREE.BoxGeometry(lw + overhangX, 0.2, slopeHalf),
    roofMat,
  );
  roofBack.position.set(0, baseY + roofH * 0.48, -(ld * 0.25 + overhangZ * 0.35));
  roofBack.rotation.x = -slopeAngle;
  roofBack.castShadow = true;
  roofBack.receiveShadow = true;

  // Crisp extruded triangular gable wall filling exactly lw x ld
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-ld * 0.495, 0);
  gableShape.lineTo(ld * 0.495, 0);
  gableShape.lineTo(0, roofH * 0.98);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, {
    depth: lw * 0.99,
    bevelEnabled: false,
  });
  gableGeo.rotateY(Math.PI / 2);
  gableGeo.translate(-lw * 0.495, baseY - 0.02, 0);
  const gableFiller = new THREE.Mesh(gableGeo, wallMat);
  gableFiller.castShadow = true;
  gableFiller.receiveShadow = true;

  parent.add(gableFiller, roofFront, roofBack);

  if (trimMat) {
    // Timber ridge cap beam along the peak
    const ridge = new THREE.Mesh(
      new THREE.BoxGeometry(lw + overhangX + 0.14, 0.22, 0.24),
      trimMat,
    );
    ridge.position.set(0, baseY + roofH + 0.04, 0);
    ridge.castShadow = true;
    parent.add(ridge);

    // Gable end bargeboards on -X and +X eaves
    for (const sx of [-(lw + overhangX) * 0.5 + 0.06, (lw + overhangX) * 0.5 - 0.06]) {
      for (const side of [-1, 1]) {
        const barge = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 0.24, slopeHalf + 0.04),
          trimMat,
        );
        barge.position.set(
          sx,
          baseY + roofH * 0.48 - 0.05,
          side * (ld * 0.25 + overhangZ * 0.35),
        );
        barge.rotation.x = side * slopeAngle;
        parent.add(barge);
      }
    }
  }
}

function addWindow(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  frameMat: THREE.Material,
  paneMat: THREE.Material,
  w = 0.85,
  h = 0.95,
  rotY = 0,
  shutterMat?: THREE.Material,
): void {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.22, h + 0.22, 0.12), frameMat);
  const pane = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.14), paneMat);
  pane.position.z = 0.02;
  const sill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.36, 0.12, 0.24), frameMat);
  sill.position.set(0, -h * 0.5 - 0.09, 0.05);
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(w + 0.32, 0.12, 0.18), frameMat);
  lintel.position.set(0, h * 0.5 + 0.09, 0.03);
  // Cross-mullions dividing glass into 4 cozy panes
  const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, h, 0.16), frameMat);
  vBar.position.z = 0.03;
  const hBar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, 0.16), frameMat);
  hBar.position.z = 0.03;
  g.add(frame, pane, sill, lintel, vBar, hBar);

  if (shutterMat) {
    const shW = w * 0.42;
    for (const side of [-1, 1]) {
      const shutter = new THREE.Mesh(
        new THREE.BoxGeometry(shW, h + 0.04, 0.07),
        shutterMat,
      );
      shutter.position.set(side * (w * 0.5 + 0.14 + shW * 0.48), 0, 0.06);
      shutter.rotation.y = side * -0.18;
      g.add(shutter);
    }
  }
  parent.add(g);
}

function addDoor(
  parent: THREE.Group,
  x: number,
  yBase: number,
  z: number,
  frameMat: THREE.Material,
  doorMat: THREE.Material,
  ironMat: THREE.Material,
  w = 1.15,
  h = 1.9,
): void {
  const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.28, h + 0.2, 0.14), frameMat);
  frame.position.set(x, yBase + h * 0.5 + 0.06, z);
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(w + 0.44, 0.18, 0.24), frameMat);
  lintel.position.set(x, yBase + h + 0.14, z + 0.04);
  const door = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.16), doorMat);
  door.position.set(x, yBase + h * 0.5, z + 0.03);
  // Iron hinge straps & handle
  for (const hy of [0.28, 0.72]) {
    const hinge = new THREE.Mesh(new THREE.BoxGeometry(w * 0.42, 0.07, 0.19), ironMat);
    hinge.position.set(x - w * 0.24, yBase + h * hy, z + 0.03);
    parent.add(hinge);
  }
  const handle = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), ironMat);
  handle.position.set(x + w * 0.32, yBase + h * 0.48, z + 0.13);
  // Threshold stone step in front
  const step = new THREE.Mesh(new THREE.BoxGeometry(w + 0.55, 0.2, 0.45), frameMat);
  step.position.set(x, Math.max(0.1, yBase - 0.12), z + 0.28);
  parent.add(frame, lintel, door, handle, step);
}

function addDormer(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  wallMat: THREE.Material,
  roofMat: THREE.Material,
  frameMat: THREE.Material,
  paneMat: THREE.Material,
): void {
  const dGroup = new THREE.Group();
  dGroup.position.set(x, y, z);
  const box = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.12, 1.35), wallMat);
  box.castShadow = true;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.12, 0.9, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 0.96;
  roof.castShadow = true;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.7, 0.1), frameMat);
  frame.position.set(0, 0, 0.67);
  const pane = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.52, 0.12), paneMat);
  pane.position.set(0, 0, 0.69);
  const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.52, 0.14), frameMat);
  vBar.position.set(0, 0, 0.7);
  const hBar = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.14), frameMat);
  hBar.position.set(0, 0, 0.7);
  dGroup.add(box, roof, frame, pane, vBar, hBar);
  parent.add(dGroup);
}

function addHalfTimbering(
  parent: THREE.Group,
  w: number,
  h: number,
  d: number,
  yBase: number,
  centerZ: number,
  timberMat: THREE.Material,
  centerX = 0,
): void {
  const postW = 0.18;
  // Vertical corner & side posts
  for (const sx of [-w * 0.5, w * 0.5]) {
    for (const sz of [-d * 0.5, 0, d * 0.5]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(postW, h + 0.04, postW), timberMat);
      post.position.set(centerX + sx, yBase + h * 0.5, centerZ + sz);
      parent.add(post);
    }
  }
  // Top & bottom plate beams around perimeter
  for (const py of [yBase + 0.08, yBase + h - 0.08]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.16, d + 0.12), timberMat);
    band.position.set(centerX, py, centerZ);
    parent.add(band);
  }
  // Tudor diagonal knee braces on side walls
  for (const sx of [-w * 0.5, w * 0.5]) {
    for (const dir of [-1, 1]) {
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.12, h * 0.62, 0.12), timberMat);
      brace.position.set(centerX + sx, yBase + h * 0.5, centerZ + dir * d * 0.25);
      brace.rotation.x = dir * 0.45;
      parent.add(brace);
    }
  }
}

function addPorchCanopy(
  parent: THREE.Group,
  x: number,
  yEave: number,
  frontZ: number,
  w: number,
  depth: number,
  roofMat: THREE.Material,
  timberMat: THREE.Material,
  ironMat: THREE.Material,
  glowMat: THREE.Material,
): void {
  const canopy = new THREE.Mesh(
    new THREE.BoxGeometry(w, 0.14, depth),
    roofMat,
  );
  canopy.position.set(x, yEave, frontZ + depth * 0.48);
  canopy.rotation.x = 0.3;
  canopy.castShadow = true;
  parent.add(canopy);

  for (const side of [-1, 1]) {
    const bx = x + side * (w * 0.42);
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.72, 0.12), timberMat);
    strut.position.set(bx, yEave - 0.36, frontZ + depth * 0.34);
    strut.rotation.x = 0.68;
    parent.add(strut);
  }

  // Hanging wrought-iron porch lantern
  const hook = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.38), ironMat);
  hook.position.set(x + w * 0.34, yEave - 0.14, frontZ + depth * 0.68);
  const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), glowMat);
  lantern.position.set(x + w * 0.34, yEave - 0.34, frontZ + depth * 0.82);
  parent.add(hook, lantern);
}

function addChimney(
  parent: THREE.Group,
  x: number,
  yBottom: number,
  yTop: number,
  z: number,
  brickMat: THREE.Material,
  stoneMat: THREE.Material,
  potMat: THREE.Material,
  size = 0.82,
): void {
  const h = yTop - yBottom;
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(size, h, size), brickMat);
  shaft.position.set(x, yBottom + h * 0.5, z);
  shaft.castShadow = true;
  const collar = new THREE.Mesh(new THREE.BoxGeometry(size + 0.2, 0.24, size + 0.2), stoneMat);
  collar.position.set(x, yTop - 0.05, z);
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(size * 0.22, size * 0.28, 0.42, 8),
    potMat,
  );
  pot.position.set(x, yTop + 0.24, z);
  parent.add(shaft, collar, pot);
}

function addFlowerBox(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  woodMat: THREE.Material,
  foliageMat: THREE.Material,
  bloomMat: THREE.Material,
  rotY = 0,
): void {
  const fg = new THREE.Group();
  fg.position.set(x, y, z);
  fg.rotation.y = rotY;
  const box = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.24, 0.34), woodMat);
  const bush = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.22, 0.26), foliageMat);
  bush.position.y = 0.16;
  fg.add(box, bush);
  for (let i = -1; i <= 1; i++) {
    const flower = new THREE.Mesh(new THREE.SphereGeometry(0.085, 6, 6), bloomMat);
    flower.position.set(i * 0.28, 0.29, (i % 2) * 0.05);
    fg.add(flower);
  }
  parent.add(fg);
}

function addCrate(
  parent: THREE.Group,
  x: number,
  yBase: number,
  z: number,
  size: number,
  plankMat: THREE.Material,
  trimMat: THREE.Material,
): void {
  const body = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), plankMat);
  body.position.set(x, yBase + size * 0.5, z);
  body.castShadow = true;
  body.receiveShadow = true;
  const band = new THREE.Mesh(
    new THREE.BoxGeometry(size + 0.04, size * 0.16, size + 0.04),
    trimMat,
  );
  band.position.set(x, yBase + size * 0.5, z);
  parent.add(body, band);
}

function addBarrel(
  parent: THREE.Group,
  x: number,
  yBase: number,
  z: number,
  r: number,
  h: number,
  woodMat: THREE.Material,
  ironMat: THREE.Material,
): void {
  const body = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.88, r * 0.82, h, 10), woodMat);
  body.position.set(x, yBase + h * 0.5, z);
  body.castShadow = true;
  const bulge = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.96, h * 0.45, 10), woodMat);
  bulge.position.set(x, yBase + h * 0.5, z);
  const ringTop = new THREE.Mesh(new THREE.TorusGeometry(r * 0.9, 0.03, 6, 12), ironMat);
  ringTop.rotation.x = Math.PI / 2;
  ringTop.position.set(x, yBase + h * 0.78, z);
  const ringBot = new THREE.Mesh(new THREE.TorusGeometry(r * 0.88, 0.03, 6, 12), ironMat);
  ringBot.rotation.x = Math.PI / 2;
  ringBot.position.set(x, yBase + h * 0.22, z);
  parent.add(body, bulge, ringTop, ringBot);
}

function buildFerreiro(
  group: THREE.Group,
  lw: number,
  ld: number,
  spec: CityBuildingSpec,
  p: CityPalette,
  ext: ExtraMaterials,
  anim: CityAnimatedTargets,
): void {
  const wallMat = makeWallMat(spec.wallColor);
  const roofMat = makeRoofMat(spec.roofColor);

  // Heavy cut-stone plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(lw, 0.44, ld), ext.stoneBlockMat);
  plinth.position.y = 0.22;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  // Enclosed rear smithy workshop with stone lower course & Tudor upper wall
  const shopD = ld * 0.52;
  const shopZ = -ld * 0.22;
  const wallH = 3.45;
  const stoneBase = new THREE.Mesh(new THREE.BoxGeometry(lw - 0.26, 1.45, shopD + 0.06), ext.stoneBlockMat);
  stoneBase.position.set(0, 0.44 + 0.725, shopZ);
  stoneBase.castShadow = true;
  stoneBase.receiveShadow = true;
  const shopBody = new THREE.Mesh(new THREE.BoxGeometry(lw - 0.34, wallH - 1.45, shopD), wallMat);
  shopBody.position.set(0, 0.44 + 1.45 + (wallH - 1.45) * 0.5, shopZ);
  shopBody.castShadow = true;
  shopBody.receiveShadow = true;
  group.add(stoneBase, shopBody);

  addHalfTimbering(group, lw - 0.34, wallH - 1.45, shopD, 0.44 + 1.45, shopZ, p.timberMat);

  // Main pitched roof with ridge & bargeboards
  const roofGroup = new THREE.Group();
  roofGroup.position.set(0, 0, shopZ);
  addGableRoof(roofGroup, lw - 0.2, shopD, 0.44 + wallH, 2.1, roofMat, wallMat, 0.85, 0.6, p.timberMat);
  group.add(roofGroup);

  // Tall blackened stone & brick forge chimney with stepped shoulder and iron spark hood
  const chimX = -lw * 0.28;
  const chimZ = shopZ + shopD * 0.14;
  const chimBase = new THREE.Mesh(new THREE.BoxGeometry(1.55, 4.3, 1.55), ext.stoneBlockMat);
  chimBase.position.set(chimX, 2.55, chimZ);
  chimBase.castShadow = true;
  const chimFlue = new THREE.Mesh(new THREE.BoxGeometry(1.12, 3.35, 1.12), ext.brickMat);
  chimFlue.position.set(chimX, 6.25, chimZ);
  chimFlue.castShadow = true;
  const chimCollar = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.26, 1.36), p.darkStoneMat);
  chimCollar.position.set(chimX, 7.9, chimZ);
  const chimHood = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.65, 4), p.ironMat);
  chimHood.rotation.y = Math.PI / 4;
  chimHood.position.set(chimX, 8.45, chimZ);
  const chimGlow = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 0.68), ext.emberMat);
  chimGlow.position.set(chimX, 8.0, chimZ);
  group.add(chimBase, chimFlue, chimCollar, chimHood, chimGlow);

  // Open timber forge veranda roof over front workyard (+Z) with rafters & knee braces
  const porchD = ld * 0.45;
  const porchZ = shopZ + shopD * 0.5 + porchD * 0.5;
  for (const px of [-lw * 0.43, lw * 0.43]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.26, 2.8, 0.26), p.timberMat);
    col.position.set(px, 0.44 + 1.4, ld * 0.44);
    col.castShadow = true;
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.85, 0.14), p.timberMat);
    brace.position.set(px, 2.8, ld * 0.36);
    brace.rotation.x = 0.72;
    group.add(col, brace);
  }
  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(lw + 0.28, 0.18, porchD + 0.5),
    roofMat,
  );
  awning.position.set(0, 3.18, porchZ + 0.06);
  awning.rotation.x = 0.22;
  awning.castShadow = true;
  const frontBeam = new THREE.Mesh(new THREE.BoxGeometry(lw + 0.12, 0.22, 0.24), p.timberMat);
  frontBeam.position.set(0, 2.88, ld * 0.44);
  group.add(awning, frontBeam);

  // Stone arched forge furnace (fornalha) with glowing molten coals & tongs
  const hearthX = -lw * 0.25;
  const hearthZ = shopZ + shopD * 0.5 + 0.65;
  const hearth = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.5, 1.38), ext.stoneBlockMat);
  hearth.position.set(hearthX, 0.44 + 0.75, hearthZ);
  hearth.castShadow = true;
  const hood = new THREE.Mesh(new THREE.ConeGeometry(1.18, 1.4, 4), p.ironMat);
  hood.rotation.y = Math.PI / 4;
  hood.position.set(hearthX, 2.6, hearthZ);
  const coalPit = new THREE.Mesh(new THREE.SphereGeometry(0.52, 10, 8), ext.emberMat);
  coalPit.scale.set(1.35, 0.55, 0.92);
  coalPit.position.set(hearthX, 1.24, hearthZ + 0.3);
  anim.flickerGlows.push({ mesh: coalPit, baseScale: 1.0, phase: 0.4 });
  group.add(hearth, hood, coalPit);

  // Anvil (Bigorna) mounted on a banded oak stump + glowing hot ingot
  const anvilX = 0.1;
  const anvilZ = ld * 0.24;
  const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.64, 9), ext.woodGrainMat);
  stump.position.set(anvilX, 0.44 + 0.32, anvilZ);
  stump.castShadow = true;
  const stumpBand = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.035, 6, 12), p.ironMat);
  stumpBand.rotation.x = Math.PI / 2;
  stumpBand.position.set(anvilX, 0.44 + 0.48, anvilZ);
  const anvilBase = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.22, 0.38), p.ironMat);
  anvilBase.position.set(anvilX, 0.44 + 0.74, anvilZ);
  const anvilWaist = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.24), p.ironMat);
  anvilWaist.position.set(anvilX, 0.44 + 0.94, anvilZ);
  const anvilTop = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.22, 0.34), ext.steelMat);
  anvilTop.position.set(anvilX, 0.44 + 1.14, anvilZ);
  anvilTop.castShadow = true;
  const anvilHorn = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.45, 6), ext.steelMat);
  anvilHorn.rotation.z = -Math.PI / 2;
  anvilHorn.position.set(anvilX + 0.56, 0.44 + 1.14, anvilZ);
  const hotIngot = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.14), ext.emberMat);
  hotIngot.position.set(anvilX - 0.08, 0.44 + 1.28, anvilZ);
  anim.flickerGlows.push({ mesh: hotIngot, baseScale: 1.0, phase: 1.3 });
  group.add(stump, stumpBand, anvilBase, anvilWaist, anvilTop, anvilHorn, hotIngot);

  // Stone grindstone (rebolo) on wooden A-frame beside quenching barrel
  const grindX = -lw * 0.16;
  const grindZ = ld * 0.32;
  const grindWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.16, 12), p.ashlarMat);
  grindWheel.rotation.z = Math.PI / 2;
  grindWheel.position.set(grindX, 0.44 + 0.58, grindZ);
  grindWheel.castShadow = true;
  const grindFrame = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.55), p.timberMat);
  grindFrame.position.set(grindX, 0.44 + 0.28, grindZ);
  group.add(grindFrame, grindWheel);

  // Quenching barrel with shimmering water
  addBarrel(group, -lw * 0.35, 0.44, ld * 0.3, 0.42, 0.82, ext.woodGrainMat, p.ironMat);
  const waterTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.34, 0.06, 10),
    ext.arcaneCyanMat,
  );
  waterTop.position.set(-lw * 0.35, 0.44 + 0.79, ld * 0.3);
  group.add(waterTop);

  // Weapon & shield rack on right side of porch
  const rackX = lw * 0.28;
  const rackZ = ld * 0.22;
  const rackStand = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 0.48), p.timberMat);
  rackStand.position.set(rackX, 0.44 + 0.07, rackZ);
  const rackBar = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.1, 0.1), p.timberMat);
  rackBar.position.set(rackX, 0.44 + 1.25, rackZ - 0.1);
  group.add(rackStand, rackBar);
  for (const sx of [-0.45, 0, 0.45]) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.35, 0.05), ext.steelMat);
    blade.position.set(rackX + sx, 0.44 + 0.85, rackZ);
    blade.rotation.x = -0.18;
    const hilt = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.08), ext.brassMat);
    hilt.position.set(rackX + sx, 0.44 + 1.45, rackZ - 0.12);
    group.add(blade, hilt);
  }
  const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.08, 12), ext.steelMat);
  shield.rotation.x = Math.PI / 2;
  shield.position.set(rackX, 1.95, shopZ + shopD * 0.5 + 0.08);
  const shieldBoss = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), ext.brassMat);
  shieldBoss.position.set(rackX, 1.95, shopZ + shopD * 0.5 + 0.13);
  group.add(shield, shieldBoss);

  // Door & glowing forge windows (front + sides)
  addDoor(group, lw * 0.12, 0.44, shopZ + shopD * 0.5, p.timberMat, ext.woodGrainMat, p.ironMat);
  addWindow(group, -lw * 0.04, 2.1, shopZ + shopD * 0.5, p.ironMat, ext.emberMat, 0.8, 0.8);
  addWindow(group, lw * 0.5 - 0.14, 2.35, shopZ, p.timberMat, ext.emberMat, 0.78, 0.82, Math.PI / 2);

  // Hanging 3D anvil signboard + lantern on porch beam
  const signBracket = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.72), p.ironMat);
  signBracket.position.set(lw * 0.43, 2.75, ld * 0.44 + 0.35);
  const signPlate = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.58, 0.08), p.ironMat);
  signPlate.position.set(lw * 0.43, 2.38, ld * 0.44 + 0.58);
  const signEmblem = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.2, 0.14), ext.brassMat);
  signEmblem.position.set(lw * 0.43, 2.38, ld * 0.44 + 0.58);
  const porchLantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), p.warmGlowMat);
  porchLantern.position.set(-lw * 0.43, 2.52, ld * 0.44 + 0.22);
  group.add(signBracket, signPlate, signEmblem, porchLantern);
}

function buildAlquimista(
  group: THREE.Group,
  lw: number,
  ld: number,
  spec: CityBuildingSpec,
  p: CityPalette,
  ext: ExtraMaterials,
  anim: CityAnimatedTargets,
): void {
  const wallMat = makeWallMat(spec.wallColor);
  const roofMat = makeRoofMat(spec.roofColor);

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(lw, 0.46, ld), ext.stoneBlockMat);
  plinth.position.y = 0.23;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  const mainW = lw * 0.76;
  const mainD = ld * 0.66;
  const mainX = -lw * 0.08;
  const mainZ = -ld * 0.12;

  // Stone lower workshop + overhanging Tudor upper floor
  const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(mainW, 2.45, mainD), ext.stoneBlockMat);
  lowerBody.position.set(mainX, 0.46 + 1.225, mainZ);
  lowerBody.castShadow = true;
  lowerBody.receiveShadow = true;
  const jetty = new THREE.Mesh(new THREE.BoxGeometry(mainW + 0.45, 2.3, mainD + 0.45), wallMat);
  jetty.position.set(mainX, 0.46 + 2.45 + 1.15, mainZ);
  jetty.castShadow = true;
  jetty.receiveShadow = true;
  group.add(lowerBody, jetty);

  addHalfTimbering(group, mainW + 0.45, 2.3, mainD + 0.45, 0.46 + 2.45, mainZ, p.timberMat, mainX);

  // Steep whimsical roof with ridge beam, bargeboards & skylight dormer
  const roofHolder = new THREE.Group();
  roofHolder.position.set(mainX, 0, mainZ);
  addGableRoof(roofHolder, mainW + 0.45, mainD + 0.45, 0.46 + 4.75, 2.95, roofMat, wallMat, 0.8, 0.6, p.timberMat);
  addDormer(roofHolder, 0.35, 0.46 + 5.55, (mainD + 0.45) * 0.26, wallMat, roofMat, p.timberMat, ext.arcaneCyanMat);
  group.add(roofHolder);

  // Side octagonal alchemist turret with arched emerald windows & copper finial
  const turretX = lw * 0.34;
  const turretZ = -ld * 0.14;
  const turretBody = new THREE.Mesh(new THREE.CylinderGeometry(1.16, 1.28, 6.4, 8), ext.stoneBlockMat);
  turretBody.position.set(turretX, 0.46 + 3.2, turretZ);
  turretBody.castShadow = true;
  const turretCollar = new THREE.Mesh(new THREE.CylinderGeometry(1.36, 1.2, 0.3, 8), p.darkStoneMat);
  turretCollar.position.set(turretX, 0.46 + 6.45, turretZ);
  const turretRoof = new THREE.Mesh(new THREE.ConeGeometry(1.58, 2.7, 8), roofMat);
  turretRoof.position.set(turretX, 0.46 + 7.75, turretZ);
  turretRoof.castShadow = true;
  const turretOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), ext.emeraldBrewMat);
  turretOrb.position.set(turretX, 0.46 + 9.45, turretZ);
  anim.floatingCrystals.push({
    mesh: turretOrb,
    baseY: 0.46 + 9.45,
    phase: 1.2,
    speed: 2.1,
    amp: 0.14,
  });
  addWindow(group, turretX, 0.46 + 4.8, turretZ + 1.18, ext.copperMat, ext.emeraldBrewMat, 0.5, 0.85);
  group.add(turretBody, turretCollar, turretRoof, turretOrb);

  // External copper alembic distillation tank, coil pipe & condenser dome
  const pipeX = mainX - mainW * 0.36;
  const pipeZ = mainZ - mainD * 0.16;
  const pipeVert = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 4.7, 10), ext.copperMat);
  pipeVert.position.set(pipeX, 5.3, pipeZ);
  pipeVert.castShadow = true;
  const pipeBand = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.07, 6, 12), ext.brassMat);
  pipeBand.rotation.x = Math.PI / 2;
  pipeBand.position.set(pipeX, 7.2, pipeZ);
  const pipeCap = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.5, 10), ext.copperMat);
  pipeCap.position.set(pipeX, 7.9, pipeZ);
  // Copper coil pipe wrapping side facade
  const alembicDome = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), ext.glassConservatoryMat);
  alembicDome.position.set(mainX - mainW * 0.52, 2.25, mainZ + 0.5);
  const alembicStand = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 0.72, 8), ext.copperMat);
  alembicStand.position.set(mainX - mainW * 0.52, 1.55, mainZ + 0.5);
  group.add(pipeVert, pipeBand, pipeCap, alembicDome, alembicStand);

  // Front entrance + covered porch + glowing potion windows
  const frontZ = mainZ + mainD * 0.5;
  addDoor(group, mainX - 0.9, 0.46, frontZ, p.timberMat, ext.woodGrainMat, ext.copperMat);
  addPorchCanopy(group, mainX - 0.9, 2.72, frontZ, 1.85, 0.95, roofMat, p.timberMat, p.ironMat, ext.emeraldBrewMat);
  addWindow(group, mainX + 1.15, 1.75, frontZ, p.timberMat, ext.arcaneCyanMat, 1.0, 1.05, 0, ext.shutterBlueMat);
  addWindow(group, mainX - 1.1, 4.05, frontZ + 0.22, p.timberMat, ext.arcaneVioletMat, 0.85, 0.9);
  addWindow(group, mainX + 1.1, 4.05, frontZ + 0.22, p.timberMat, ext.emeraldBrewMat, 0.85, 0.9);
  // Side glowing window facing turret lane
  addWindow(group, mainX - mainW * 0.5 - 0.22, 4.05, mainZ, p.timberMat, ext.arcaneCyanMat, 0.8, 0.85, -Math.PI / 2);

  // Front outdoor potion counter with multi-colored glowing flasks
  const shelfX = mainX + 1.3;
  const shelfZ = ld * 0.32;
  const table = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.88, 0.82), ext.woodGrainMat);
  table.position.set(shelfX, 0.46 + 0.44, shelfZ);
  table.castShadow = true;
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.1, 0.92), p.timberMat);
  tableTop.position.set(shelfX, 0.46 + 0.9, shelfZ);
  group.add(table, tableTop);
  const flaskMats = [ext.rubyMat, ext.arcaneCyanMat, ext.emeraldBrewMat, ext.arcaneVioletMat, ext.amberMat];
  flaskMats.forEach((fMat, idx) => {
    const fx = shelfX - 0.72 + idx * 0.36;
    const fy = 0.46 + 0.95;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), fMat);
    bulb.position.set(fx, fy + 0.13, shelfZ);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.14, 8), fMat);
    neck.position.set(fx, fy + 0.28, shelfZ);
    group.add(bulb, neck);
  });

  // Bubbling Emerald Cauldron (Caldeirão) over hearth stones
  const caulX = -lw * 0.28;
  const caulZ = ld * 0.32;
  const cauldron = new THREE.Mesh(new THREE.SphereGeometry(0.68, 12, 10), p.ironMat);
  cauldron.scale.set(1, 0.82, 1);
  cauldron.position.set(caulX, 0.46 + 0.58, caulZ);
  cauldron.castShadow = true;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.08, 8, 14), p.ironMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.set(caulX, 0.46 + 0.98, caulZ);
  const brew = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.1, 12), ext.emeraldBrewMat);
  brew.position.set(caulX, 0.46 + 0.96, caulZ);
  anim.flickerGlows.push({ mesh: brew, baseScale: 1.0, phase: 1.7 });
  const emberBase = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.6, 0.16, 10), ext.emberMat);
  emberBase.position.set(caulX, 0.46 + 0.08, caulZ);
  group.add(cauldron, rim, brew, emberBase);

  addFlowerBox(group, lw * 0.28, 0.62, ld * 0.34, ext.woodGrainMat, ext.foliageMat, ext.arcaneVioletMat);
}

function buildTorreMago(
  group: THREE.Group,
  lw: number,
  ld: number,
  spec: CityBuildingSpec,
  p: CityPalette,
  ext: ExtraMaterials,
  anim: CityAnimatedTargets,
): void {
  const spireMat = new THREE.MeshStandardMaterial({
    color: spec.roofColor,
    roughness: 0.45,
    metalness: 0.26,
  });

  // Stepped octagonal foundation plinth
  const basePlinth = new THREE.Mesh(
    new THREE.CylinderGeometry(lw * 0.47, lw * 0.5, 0.65, 8),
    p.darkStoneMat,
  );
  basePlinth.position.y = 0.325;
  basePlinth.castShadow = true;
  basePlinth.receiveShadow = true;
  group.add(basePlinth);

  // Front recessed arcane vestibule (+Z)
  const vest = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.3, 2.2), p.ashlarMat);
  vest.position.set(0, 0.65 + 1.65, ld * 0.28);
  vest.castShadow = true;
  vest.receiveShadow = true;
  const vestRoof = new THREE.Mesh(new THREE.ConeGeometry(2.35, 1.5, 4), spireMat);
  vestRoof.rotation.y = Math.PI / 4;
  vestRoof.position.set(0, 0.65 + 3.95, ld * 0.28);
  vestRoof.castShadow = true;
  group.add(vest, vestRoof);
  addDoor(group, 0, 0.65, ld * 0.28 + 1.1, p.trimGoldMat, p.woodPlankMat, p.trimGoldMat, 1.25, 2.15);

  // Twin arcane lantern pedestals flanking the entrance
  for (const bx of [-1.85, 1.85]) {
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 1.3, 8), p.darkStoneMat);
    ped.position.set(bx, 0.65 + 0.65, ld * 0.36);
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), ext.arcaneVioletMat);
    orb.position.set(bx, 0.65 + 1.52, ld * 0.36);
    group.add(ped, orb);
  }

  // Tall 3-tiered wizard tower
  const towerZ = -ld * 0.08;
  const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(2.65, 2.95, 5.2, 10), p.ashlarMat);
  tier1.position.set(0, 0.65 + 2.6, towerZ);
  tier1.castShadow = true;
  tier1.receiveShadow = true;

  // Stone buttresses around base
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2 + Math.PI / 4;
    const buttress = new THREE.Mesh(new THREE.BoxGeometry(0.65, 3.6, 0.95), p.darkStoneMat);
    buttress.position.set(
      Math.cos(angle) * 2.75,
      0.65 + 1.8,
      towerZ + Math.sin(angle) * 2.75,
    );
    buttress.rotation.y = -angle;
    buttress.castShadow = true;
    group.add(buttress);
  }

  // Mid stone cornice & balcony ring
  const balcony = new THREE.Mesh(new THREE.CylinderGeometry(3.05, 2.7, 0.45, 10), p.darkStoneMat);
  balcony.position.set(0, 0.65 + 5.3, towerZ);
  balcony.castShadow = true;
  const goldTrim1 = new THREE.Mesh(new THREE.TorusGeometry(2.85, 0.08, 6, 20), p.trimGoldMat);
  goldTrim1.rotation.x = Math.PI / 2;
  goldTrim1.position.set(0, 0.65 + 5.55, towerZ);

  // Upper slender observatory drum
  const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.55, 4.4, 10), p.ashlarMat);
  tier2.position.set(0, 0.65 + 7.6, towerZ);
  tier2.castShadow = true;

  // Corbel ring under roof
  const topCorbel = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.35, 0.55, 10), p.darkStoneMat);
  topCorbel.position.set(0, 0.65 + 9.9, towerZ);

  // Steep conical indigo wizard roof
  const coneRoof = new THREE.Mesh(new THREE.ConeGeometry(3.15, 4.6, 10), spireMat);
  coneRoof.position.set(0, 0.65 + 12.45, towerZ);
  coneRoof.castShadow = true;

  // Glowing arcane arched windows spiraling up tower
  for (let w = 0; w < 5; w++) {
    const a = w * 1.25 - 0.3;
    const wy = 3.2 + w * 1.45;
    const rad = wy < 6.0 ? 2.82 : 2.46;
    addWindow(
      group,
      Math.sin(a) * rad,
      wy,
      towerZ + Math.cos(a) * rad,
      p.trimGoldMat,
      w % 2 === 0 ? ext.arcaneCyanMat : ext.arcaneVioletMat,
      0.55,
      0.95,
      a,
    );
  }

  // Finial + Floating Arcane Crystal & Counter-Rotating Rune Rings at Summit
  const spireStem = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.2, 0.9, 8), p.trimGoldMat);
  spireStem.position.set(0, 0.65 + 14.9, towerZ);

  const summitY = 0.65 + 16.05;
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), ext.arcaneCyanMat);
  crystal.position.set(0, summitY, towerZ);

  const ringA = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.07, 8, 24), p.trimGoldMat);
  ringA.position.set(0, summitY, towerZ);
  ringA.rotation.x = 0.55;

  const ringB = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.06, 8, 20), ext.arcaneVioletMat);
  ringB.position.set(0, summitY, towerZ);
  ringB.rotation.y = 0.75;

  anim.floatingCrystals.push({ mesh: crystal, baseY: summitY, phase: 0, speed: 2.2, amp: 0.24 });
  anim.spinningRings.push({ mesh: ringA, axis: 'y', speed: 1.05 });
  anim.spinningRings.push({ mesh: ringB, axis: 'x', speed: -1.35 });

  group.add(tier1, balcony, goldTrim1, tier2, topCorbel, coneRoof, spireStem, crystal, ringA, ringB);
}

function buildBiblioteca(
  group: THREE.Group,
  lw: number,
  ld: number,
  spec: CityBuildingSpec,
  p: CityPalette,
  ext: ExtraMaterials,
): void {
  const wallMat = new THREE.MeshStandardMaterial({
    color: spec.wallColor,
    roughness: 0.8,
    metalness: 0.05,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: spec.roofColor,
    roughness: 0.54,
    metalness: 0.2,
  });

  // Grand multi-stepped stone plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(lw, 0.56, ld), p.darkStoneMat);
  plinth.position.y = 0.28;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  const bodyW = lw - 0.4;
  const bodyD = ld - 1.3;
  const bodyZ = -0.45;
  const wallH = 5.4;

  const walls = new THREE.Mesh(new THREE.BoxGeometry(bodyW, wallH, bodyD), wallMat);
  walls.position.set(0, 0.56 + wallH * 0.5, bodyZ);
  walls.castShadow = true;
  walls.receiveShadow = true;
  group.add(walls);

  // Carved stone corner pilasters
  for (const px of [-bodyW * 0.48, bodyW * 0.48]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.42, wallH + 0.1, 0.42), p.ashlarMat);
    pil.position.set(px, 0.56 + wallH * 0.5, bodyZ + bodyD * 0.5);
    group.add(pil);
  }

  // Classical 4-column front portico with pediment
  const portZ = bodyZ + bodyD * 0.5 + 0.72;
  [-1.95, -0.95, 0.95, 1.95].forEach((cx) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 4.1, 10), p.ashlarMat);
    col.position.set(cx, 0.56 + 2.05, portZ);
    col.castShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.22, 0.62), p.trimGoldMat);
    cap.position.set(cx, 0.56 + 4.15, portZ);
    group.add(col, cap);
  });

  // Portico entablature + triangular pediment with golden scroll/book medallion
  const beam = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.45, 1.4), p.ashlarMat);
  beam.position.set(0, 0.56 + 4.42, bodyZ + bodyD * 0.5 + 0.45);
  const pediment = new THREE.Mesh(new THREE.ConeGeometry(2.55, 1.45, 4), roofMat);
  pediment.scale.set(1.3, 1.0, 0.52);
  pediment.rotation.y = Math.PI / 4;
  pediment.position.set(0, 0.56 + 5.25, bodyZ + bodyD * 0.5 + 0.45);
  const medallion = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.14, 16), p.trimGoldMat);
  medallion.rotation.x = Math.PI / 2;
  medallion.position.set(0, 0.56 + 5.0, bodyZ + bodyD * 0.5 + 1.15);
  group.add(beam, pediment, medallion);

  // Grand double doors & tall scholar stained windows
  addDoor(group, 0, 0.56, bodyZ + bodyD * 0.5, p.trimGoldMat, p.woodPlankMat, p.trimGoldMat, 1.5, 2.45);
  addWindow(group, -bodyW * 0.34, 0.56 + 2.5, bodyZ + bodyD * 0.5, p.ashlarMat, p.warmGlowMat, 0.9, 2.3);
  addWindow(group, bodyW * 0.34, 0.56 + 2.5, bodyZ + bodyD * 0.5, p.ashlarMat, p.warmGlowMat, 0.9, 2.3);

  // Main high-pitched roof + central domed skylight rotunda
  const roofHolder = new THREE.Group();
  roofHolder.position.set(0, 0, bodyZ);
  addGableRoof(roofHolder, bodyW, bodyD, 0.56 + wallH, 2.35, roofMat, wallMat, 0.75, 0.55);
  group.add(roofHolder);

  const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.7, 1.35, 12), p.ashlarMat);
  drum.position.set(0, 0.56 + wallH + 1.55, bodyZ);
  drum.castShadow = true;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(1.52, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    ext.glassConservatoryMat,
  );
  dome.position.set(0, 0.56 + wallH + 2.2, bodyZ);
  const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), p.trimGoldMat);
  finial.position.set(0, 0.56 + wallH + 3.9, bodyZ);
  group.add(drum, dome, finial);

  // Outdoor stone reading lectern with open illuminated tome
  const lectX = -2.85;
  const lectZ = portZ - 0.1;
  const lectStand = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 1.05, 8), p.ashlarMat);
  lectStand.position.set(lectX, 0.56 + 0.525, lectZ);
  const tomeBase = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.12, 0.52), ext.parchmentMat);
  tomeBase.position.set(lectX, 0.56 + 1.1, lectZ);
  tomeBase.rotation.x = 0.35;
  group.add(lectStand, tomeBase);
}

function buildMercadoHall(
  group: THREE.Group,
  lw: number,
  ld: number,
  spec: CityBuildingSpec,
  p: CityPalette,
  ext: ExtraMaterials,
): void {
  const wallMat = makeWallMat(spec.wallColor);
  const roofMat = makeRoofMat(spec.roofColor);

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(lw, 0.46, ld), ext.stoneBlockMat);
  plinth.position.y = 0.23;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  const mainD = ld * 0.72;
  const mainZ = -ld * 0.13;
  const wallH = 5.0;
  // Cut stone ground floor + textured plaster upper floor
  const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(lw - 0.28, 2.55, mainD + 0.06), ext.stoneBlockMat);
  lowerBody.position.set(0, 0.46 + 1.275, mainZ);
  lowerBody.castShadow = true;
  lowerBody.receiveShadow = true;
  const upperBody = new THREE.Mesh(new THREE.BoxGeometry(lw - 0.18, wallH - 2.55, mainD + 0.22), wallMat);
  upperBody.position.set(0, 0.46 + 2.55 + (wallH - 2.55) * 0.5, mainZ);
  upperBody.castShadow = true;
  upperBody.receiveShadow = true;
  group.add(lowerBody, upperBody);

  addHalfTimbering(group, lw - 0.18, wallH - 2.55, mainD + 0.22, 0.46 + 2.55, mainZ, p.timberMat);

  const roofHolder = new THREE.Group();
  roofHolder.position.set(0, 0, mainZ);
  addGableRoof(roofHolder, lw - 0.18, mainD + 0.22, 0.46 + wallH, 2.4, roofMat, wallMat, 0.85, 0.6, p.timberMat);
  addDormer(roofHolder, -1.6, 0.46 + wallH + 0.8, (mainD + 0.22) * 0.26, wallMat, roofMat, p.timberMat, p.warmGlowMat);
  addDormer(roofHolder, 1.6, 0.46 + wallH + 0.8, (mainD + 0.22) * 0.26, wallMat, roofMat, p.timberMat, p.warmGlowMat);
  group.add(roofHolder);

  // Wide striped merchant awning across the front portico
  const frontZ = mainZ + mainD * 0.5;
  const porchZ = ld * 0.38;
  for (const px of [-lw * 0.42, 0, lw * 0.42]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.55, 0.22), p.timberMat);
    post.position.set(px, 0.46 + 1.275, porchZ);
    post.castShadow = true;
    group.add(post);
  }
  const stripCount = 9;
  const stripW = (lw - 0.05) / stripCount;
  for (let i = 0; i < stripCount; i++) {
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(stripW, 0.14, 2.0),
      i % 2 === 0 ? ext.crimsonClothMat : ext.creamClothMat,
    );
    strip.position.set(-(lw - 0.05) * 0.5 + stripW * (i + 0.5), 3.08, frontZ + 0.88);
    strip.rotation.x = 0.28;
    strip.castShadow = true;
    group.add(strip);
  }

  // Cargo hoist beam under gable peak with hanging burlap cargo crate
  const hoistBeam = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 1.5), p.timberMat);
  hoistBeam.position.set(0, 0.46 + wallH + 0.35, frontZ + 0.55);
  const pulley = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.14, 10), p.ironMat);
  pulley.rotation.z = Math.PI / 2;
  pulley.position.set(0, 0.46 + wallH + 0.05, frontZ + 1.1);
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.25, 6), ext.burlapMat);
  rope.position.set(0, 0.46 + wallH - 0.58, frontZ + 1.1);
  const hangingCrate = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.5, 0.55), ext.woodGrainMat);
  hangingCrate.position.set(0, 0.46 + wallH - 1.35, frontZ + 1.1);
  group.add(hoistBeam, pulley, rope, hangingCrate);

  // Front merchant double doors + shuttered windows (front & sides)
  addDoor(group, 0, 0.46, frontZ, ext.stoneBlockMat, ext.woodGrainMat, ext.brassMat, 1.45, 2.1);
  addWindow(group, -lw * 0.29, 1.9, frontZ, p.timberMat, p.warmGlowMat, 1.05, 0.95);
  addWindow(group, lw * 0.29, 1.9, frontZ, p.timberMat, p.warmGlowMat, 1.05, 0.95);
  addWindow(group, -lw * 0.28, 4.25, frontZ + 0.12, p.timberMat, p.warmGlowMat, 0.85, 0.95, 0, ext.shutterRedMat);
  addWindow(group, lw * 0.28, 4.25, frontZ + 0.12, p.timberMat, p.warmGlowMat, 0.85, 0.95, 0, ext.shutterRedMat);
  addWindow(group, -(lw - 0.18) * 0.5, 4.25, mainZ, p.timberMat, p.warmGlowMat, 0.85, 0.9, -Math.PI / 2);
  addWindow(group, (lw - 0.18) * 0.5, 4.25, mainZ, p.timberMat, p.warmGlowMat, 0.85, 0.9, Math.PI / 2);

  // Stacked merchant crates, spice sacks, barrels & brass balance counter
  addCrate(group, -lw * 0.34, 0.46, porchZ - 0.22, 0.72, ext.woodGrainMat, p.timberMat);
  addCrate(group, -lw * 0.34, 0.46 + 0.72, porchZ - 0.22, 0.48, ext.woodGrainMat, p.timberMat);
  addBarrel(group, lw * 0.32, 0.46, porchZ - 0.15, 0.38, 0.78, ext.woodGrainMat, p.ironMat);
  addBarrel(group, lw * 0.2, 0.46, porchZ - 0.28, 0.34, 0.72, ext.woodGrainMat, p.ironMat);
  for (const sx of [-lw * 0.19, -lw * 0.11]) {
    const sack = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), ext.burlapMat);
    sack.scale.set(1.0, 1.25, 0.9);
    sack.position.set(sx, 0.46 + 0.3, porchZ - 0.24);
    sack.castShadow = true;
    group.add(sack);
  }
  const scaleSign = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), ext.brassMat);
  scaleSign.position.set(0, 2.85, frontZ + 0.35);
  group.add(scaleSign);
}

function buildTaverna(
  group: THREE.Group,
  lw: number,
  ld: number,
  spec: CityBuildingSpec,
  p: CityPalette,
  ext: ExtraMaterials,
): void {
  const wallMat = makeWallMat(spec.wallColor);
  const roofMat = makeRoofMat(spec.roofColor);

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(lw, 0.46, ld), ext.stoneBlockMat);
  plinth.position.y = 0.23;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  const bodyW = lw - 0.45;
  const bodyD = ld * 0.66;
  const bodyZ = -ld * 0.15;

  // Ground floor cut-stone tavern hall
  const groundFloor = new THREE.Mesh(new THREE.BoxGeometry(bodyW, 2.55, bodyD), ext.stoneBlockMat);
  groundFloor.position.set(0, 0.46 + 1.275, bodyZ);
  groundFloor.castShadow = true;
  groundFloor.receiveShadow = true;
  group.add(groundFloor);

  // Overhanging 2nd floor Tudor timber jetty
  const upperFloor = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.56, 2.5, bodyD + 0.56), wallMat);
  upperFloor.position.set(0, 0.46 + 2.55 + 1.25, bodyZ);
  upperFloor.castShadow = true;
  upperFloor.receiveShadow = true;
  group.add(upperFloor);

  addHalfTimbering(group, bodyW + 0.56, 2.5, bodyD + 0.56, 0.46 + 2.55, bodyZ, p.timberMat);

  const roofHolder = new THREE.Group();
  roofHolder.position.set(0, 0, bodyZ);
  addGableRoof(roofHolder, bodyW + 0.56, bodyD + 0.56, 0.46 + 5.05, 2.45, roofMat, wallMat, 0.85, 0.6, p.timberMat);
  addDormer(roofHolder, 0, 0.46 + 5.75, (bodyD + 0.56) * 0.26, wallMat, roofMat, p.timberMat, p.warmGlowMat);
  group.add(roofHolder);

  // Massive stepped brick & stone tavern fireplace chimney
  addChimney(group, -bodyW * 0.38, 0.46, 0.46 + 7.55, bodyZ - bodyD * 0.22, ext.brickMat, p.darkStoneMat, ext.terracottaMat, 0.92);

  const frontZ = bodyZ + bodyD * 0.5;
  addDoor(group, 0, 0.46, frontZ, ext.stoneBlockMat, ext.woodGrainMat, ext.brassMat, 1.35, 2.08);
  addPorchCanopy(group, 0, 2.75, frontZ, 2.2, 0.95, roofMat, p.timberMat, p.ironMat, p.warmGlowMat);

  addWindow(group, -bodyW * 0.31, 1.78, frontZ, p.timberMat, p.warmGlowMat, 0.95, 0.95);
  addWindow(group, bodyW * 0.31, 1.78, frontZ, p.timberMat, p.warmGlowMat, 0.95, 0.95);
  addWindow(group, -bodyW * 0.29, 4.25, frontZ + 0.28, p.timberMat, p.warmGlowMat, 0.85, 0.95, 0, ext.shutterGreenMat);
  addWindow(group, 0, 4.25, frontZ + 0.28, p.timberMat, p.warmGlowMat, 0.85, 0.95);
  addWindow(group, bodyW * 0.29, 4.25, frontZ + 0.28, p.timberMat, p.warmGlowMat, 0.85, 0.95, 0, ext.shutterGreenMat);
  // Side tavern windows
  addWindow(group, -(bodyW + 0.56) * 0.5, 4.25, bodyZ, p.timberMat, p.warmGlowMat, 0.85, 0.9, -Math.PI / 2);
  addWindow(group, (bodyW + 0.56) * 0.5, 4.25, bodyZ, p.timberMat, p.warmGlowMat, 0.85, 0.9, Math.PI / 2);

  addFlowerBox(group, -bodyW * 0.29, 3.65, frontZ + 0.42, ext.woodGrainMat, ext.foliageMat, ext.amberMat);
  addFlowerBox(group, bodyW * 0.29, 3.65, frontZ + 0.42, ext.woodGrainMat, ext.foliageMat, ext.amberMat);

  // Swinging Golden Mug tavern sign on iron bracket
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1.0), p.ironMat);
  arm.position.set(bodyW * 0.4, 2.88, frontZ + 0.5);
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.45, 10), ext.brassMat);
  mug.position.set(bodyW * 0.4, 2.48, frontZ + 0.85);
  const foam = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), ext.creamClothMat);
  foam.position.set(bodyW * 0.4, 2.71, frontZ + 0.85);
  group.add(arm, mug, foam);

  // Outdoor tavern terrace deck: round barrel table, wooden stools & stacked ale kegs
  const deckZ = ld * 0.35;
  addBarrel(group, -lw * 0.26, 0.46, deckZ, 0.4, 0.84, ext.woodGrainMat, p.ironMat);
  const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.1, 12), ext.woodGrainMat);
  tableTop.position.set(-lw * 0.26, 0.46 + 0.88, deckZ);
  tableTop.castShadow = true;
  // Two tavern mugs atop the outdoor barrel table
  for (const mx of [-0.22, 0.18]) {
    const miniMug = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.16, 8), ext.brassMat);
    miniMug.position.set(-lw * 0.26 + mx, 0.46 + 1.01, deckZ + 0.12);
    group.add(miniMug);
  }
  // Wooden stools beside the barrel table
  for (const sx of [-lw * 0.39, -lw * 0.13]) {
    const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.19, 0.46, 8), p.timberMat);
    stool.position.set(sx, 0.46 + 0.23, deckZ);
    group.add(stool);
  }
  addBarrel(group, lw * 0.28, 0.46, deckZ, 0.38, 0.78, ext.woodGrainMat, p.ironMat);
  addBarrel(group, lw * 0.18, 0.46, deckZ - 0.1, 0.34, 0.7, ext.woodGrainMat, p.ironMat);
  group.add(tableTop);
}

function buildPadaria(
  group: THREE.Group,
  lw: number,
  ld: number,
  spec: CityBuildingSpec,
  p: CityPalette,
  ext: ExtraMaterials,
  anim: CityAnimatedTargets,
): void {
  const wallMat = makeWallMat(spec.wallColor);
  const roofMat = makeRoofMat(spec.roofColor);

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(lw, 0.44, ld), ext.stoneBlockMat);
  plinth.position.y = 0.22;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  const mainW = lw * 0.7;
  const mainD = ld * 0.68;
  const mainX = -lw * 0.12;
  const mainZ = -ld * 0.1;
  const wallH = 3.35;

  const walls = new THREE.Mesh(new THREE.BoxGeometry(mainW, wallH, mainD), wallMat);
  walls.position.set(mainX, 0.44 + wallH * 0.5, mainZ);
  walls.castShadow = true;
  walls.receiveShadow = true;
  group.add(walls);

  addHalfTimbering(group, mainW, wallH, mainD, 0.44, mainZ, p.timberMat, mainX);

  const roofHolder = new THREE.Group();
  roofHolder.position.set(mainX, 0, mainZ);
  addGableRoof(roofHolder, mainW, mainD, 0.44 + wallH, 2.15, roofMat, wallMat, 0.75, 0.55, p.timberMat);
  addDormer(roofHolder, 0, 0.44 + wallH + 0.65, mainD * 0.26, wallMat, roofMat, p.timberMat, p.warmGlowMat);
  group.add(roofHolder);

  // Domed brick & stone wood-fired bread oven built onto right side with firewood niche
  const ovenX = lw * 0.34;
  const ovenZ = -ld * 0.04;
  const ovenBase = new THREE.Mesh(new THREE.BoxGeometry(1.95, 1.38, 2.15), ext.stoneBlockMat);
  ovenBase.position.set(ovenX, 0.44 + 0.69, ovenZ);
  ovenBase.castShadow = true;
  const ovenDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.98, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    ext.brickMat,
  );
  ovenDome.position.set(ovenX, 0.44 + 1.38, ovenZ);
  ovenDome.castShadow = true;
  const ovenChim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 2.75, 8), ext.brickMat);
  ovenChim.position.set(ovenX, 0.44 + 3.2, ovenZ - 0.25);
  const ovenChimCap = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.28, 0.18, 8), p.darkStoneMat);
  ovenChimCap.position.set(ovenX, 0.44 + 4.6, ovenZ - 0.25);
  const ovenMouthArch = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.58, 0.24), p.darkStoneMat);
  ovenMouthArch.position.set(ovenX, 0.44 + 1.62, ovenZ + 0.82);
  const ovenFire = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.38, 0.22), ext.emberMat);
  ovenFire.position.set(ovenX, 0.44 + 1.56, ovenZ + 0.88);
  anim.flickerGlows.push({ mesh: ovenFire, baseScale: 1.0, phase: 2.3 });
  // Stacked firewood logs beneath the oven arch
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 3 - r; c++) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.8, 7), ext.woodGrainMat);
      log.rotation.x = Math.PI / 2;
      log.position.set(ovenX - 0.24 + c * 0.24 + r * 0.12, 0.44 + 0.14 + r * 0.18, ovenZ + 0.92);
      group.add(log);
    }
  }
  group.add(ovenBase, ovenDome, ovenChim, ovenChimCap, ovenMouthArch, ovenFire);

  // Door, striped bakery awning, glowing bakery window & side window
  const frontZ = mainZ + mainD * 0.5;
  addDoor(group, mainX - 1.05, 0.44, frontZ, p.timberMat, ext.woodGrainMat, p.ironMat);
  addWindow(group, mainX + 1.05, 1.9, frontZ, p.timberMat, p.warmGlowMat, 1.15, 1.0, 0, ext.shutterRedMat);
  addWindow(group, mainX - mainW * 0.5, 1.9, mainZ, p.timberMat, p.warmGlowMat, 0.85, 0.9, -Math.PI / 2);

  for (let s = 0; s < 5; s++) {
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(0.64, 0.14, 1.45),
      s % 2 === 0 ? ext.terracottaMat : ext.creamClothMat,
    );
    strip.position.set(mainX + 0.5 - 1.28 + s * 0.64, 2.82, frontZ + 0.66);
    strip.rotation.x = 0.28;
    strip.castShadow = true;
    group.add(strip);
  }

  // Stepped outdoor bread & pastry display counter + flour sack
  const breadTable = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.86, 0.92), ext.woodGrainMat);
  breadTable.position.set(mainX + 0.95, 0.44 + 0.43, ld * 0.33);
  breadTable.castShadow = true;
  group.add(breadTable);
  for (let b = 0; b < 4; b++) {
    const loaf = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), ext.breadMat);
    loaf.scale.set(1.2, 0.65, 0.9);
    loaf.position.set(mainX + 0.26 + b * 0.45, 0.44 + 0.96, ld * 0.33);
    group.add(loaf);
  }
  const flourSack = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), ext.creamClothMat);
  flourSack.scale.set(1.0, 1.25, 0.9);
  flourSack.position.set(mainX - 0.55, 0.44 + 0.32, ld * 0.34);
  const signLoaf = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), ext.brassMat);
  signLoaf.scale.set(1.3, 0.7, 0.4);
  signLoaf.position.set(mainX - 1.05, 2.95, frontZ + 0.42);
  group.add(flourSack, signLoaf);
}

function buildOficina(
  group: THREE.Group,
  lw: number,
  ld: number,
  spec: CityBuildingSpec,
  p: CityPalette,
  ext: ExtraMaterials,
  anim: CityAnimatedTargets,
): void {
  const wallMat = makeWallMat(spec.wallColor);
  const roofMat = makeRoofMat(spec.roofColor);

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(lw, 0.42, ld), ext.stoneBlockMat);
  plinth.position.y = 0.21;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  const mainW = lw * 0.68;
  const mainD = ld * 0.74;
  const mainX = -lw * 0.12;
  const mainZ = -ld * 0.06;
  const wallH = 3.45;

  const walls = new THREE.Mesh(new THREE.BoxGeometry(mainW, wallH, mainD), wallMat);
  walls.position.set(mainX, 0.42 + wallH * 0.5, mainZ);
  walls.castShadow = true;
  walls.receiveShadow = true;
  group.add(walls);

  addHalfTimbering(group, mainW, wallH, mainD, 0.42, mainZ, p.timberMat, mainX);

  const roofHolder = new THREE.Group();
  roofHolder.position.set(mainX, 0, mainZ);
  addGableRoof(roofHolder, mainW, mainD, 0.42 + wallH, 2.1, roofMat, wallMat, 0.75, 0.55, p.timberMat);
  addDormer(roofHolder, 0, 0.42 + wallH + 0.65, mainD * 0.25, wallMat, roofMat, p.timberMat, p.warmGlowMat);
  group.add(roofHolder);

  // Rotating brass mechanical gearwheel mounted on the left gable wall
  const gearGroup = new THREE.Group();
  gearGroup.position.set(mainX - mainW * 0.5 - 0.14, 0.42 + 2.3, mainZ);
  gearGroup.rotation.y = Math.PI / 2;
  const gearRim = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.1, 8, 16), ext.brassMat);
  const gearCrossA = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.12, 0.1), p.timberMat);
  const gearCrossB = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.32, 0.1), p.timberMat);
  gearGroup.add(gearRim, gearCrossA, gearCrossB);
  anim.spinningRings.push({ mesh: gearGroup, axis: 'z', speed: 0.75 });
  group.add(gearGroup);

  // Open timber shed lean-to on right side for lumber storage
  const shedX = lw * 0.32;
  for (const sz of [-ld * 0.3, ld * 0.3]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.65, 0.2), p.timberMat);
    post.position.set(lw * 0.42, 0.42 + 1.325, sz);
    post.castShadow = true;
    group.add(post);
  }
  const shedRoof = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.16, ld * 0.74), roofMat);
  shedRoof.position.set(shedX, 3.08, 0);
  shedRoof.rotation.z = -0.25;
  shedRoof.castShadow = true;
  group.add(shedRoof);

  // Stacked cut timber logs
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3 - row; col++) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 2.4, 8), ext.woodGrainMat);
      log.rotation.x = Math.PI / 2;
      log.position.set(shedX - 0.35 + col * 0.42 + row * 0.21, 0.42 + 0.2 + row * 0.34, 0);
      group.add(log);
    }
  }

  // Leaning wooden wagon wheel against front wall + workbench & crates
  const frontZ = mainZ + mainD * 0.5;
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.09, 8, 16), ext.woodGrainMat);
  wheel.position.set(mainX + 1.65, 0.42 + 0.65, frontZ + 0.16);
  wheel.rotation.x = -0.18;
  const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.04, 6, 16), p.ironMat);
  wheelRim.position.copy(wheel.position);
  wheelRim.rotation.copy(wheel.rotation);
  group.add(wheel, wheelRim);

  addDoor(group, mainX - 0.7, 0.42, frontZ, p.timberMat, ext.woodGrainMat, p.ironMat, 1.5, 2.15);
  addWindow(group, mainX + 1.3, 2.05, frontZ, p.timberMat, p.warmGlowMat, 0.9, 0.95, 0, ext.shutterBlueMat);
  addCrate(group, mainX - 2.1, 0.42, frontZ + 0.55, 0.72, ext.woodGrainMat, p.ironMat);
  addBarrel(group, mainX - 2.1, 0.42 + 0.72, frontZ + 0.55, 0.26, 0.52, ext.woodGrainMat, p.ironMat);
}

function buildHerbalista(
  group: THREE.Group,
  lw: number,
  ld: number,
  spec: CityBuildingSpec,
  p: CityPalette,
  ext: ExtraMaterials,
): void {
  const wallMat = makeWallMat(spec.wallColor);
  const roofMat = makeRoofMat(spec.roofColor);

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(lw, 0.44, ld), ext.stoneBlockMat);
  plinth.position.y = 0.22;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  // Back half-timbered cottage section
  const cottageD = ld * 0.45;
  const cottageZ = -ld * 0.24;
  const wallH = 3.25;
  const cottage = new THREE.Mesh(new THREE.BoxGeometry(lw - 0.45, wallH, cottageD), wallMat);
  cottage.position.set(0, 0.44 + wallH * 0.5, cottageZ);
  cottage.castShadow = true;
  cottage.receiveShadow = true;
  group.add(cottage);

  addHalfTimbering(group, lw - 0.45, wallH, cottageD, 0.44, cottageZ, p.timberMat);

  const roofHolder = new THREE.Group();
  roofHolder.position.set(0, 0, cottageZ);
  addGableRoof(roofHolder, lw - 0.45, cottageD, 0.44 + wallH, 1.95, roofMat, wallMat, 0.75, 0.5, p.timberMat);
  group.add(roofHolder);

  addChimney(group, -lw * 0.28, 0.44, 0.44 + wallH + 2.4, cottageZ, ext.brickMat, p.darkStoneMat, ext.terracottaMat, 0.7);
  addWindow(group, -(lw - 0.45) * 0.5, 2.0, cottageZ, p.timberMat, p.warmGlowMat, 0.78, 0.85, -Math.PI / 2);
  addWindow(group, (lw - 0.45) * 0.5, 2.0, cottageZ, p.timberMat, p.warmGlowMat, 0.78, 0.85, Math.PI / 2);

  // Front vaulted glass & wrought-iron botanical conservatory bay
  const glassD = ld * 0.47;
  const glassZ = ld * 0.2;
  const kneeWall = new THREE.Mesh(new THREE.BoxGeometry(lw - 0.75, 0.88, glassD), ext.stoneBlockMat);
  kneeWall.position.set(0, 0.44 + 0.44, glassZ);
  kneeWall.castShadow = true;
  const glassWalls = new THREE.Mesh(
    new THREE.BoxGeometry(lw - 0.9, 1.95, glassD - 0.14),
    ext.glassConservatoryMat,
  );
  glassWalls.position.set(0, 0.44 + 0.88 + 0.975, glassZ);
  glassWalls.renderOrder = 2;
  const glassRoof = new THREE.Mesh(
    new THREE.ConeGeometry(ld * 0.35, 1.32, 4),
    ext.glassConservatoryMat,
  );
  glassRoof.scale.set((lw - 0.75) / (ld * 0.52), 1, 1);
  glassRoof.rotation.y = Math.PI / 4;
  glassRoof.position.set(0, 0.44 + 3.45, glassZ);
  glassRoof.renderOrder = 2;
  const roofFinial = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), ext.brassMat);
  roofFinial.position.set(0, 0.44 + 4.22, glassZ);
  group.add(kneeWall, glassWalls, glassRoof, roofFinial);

  // Dark iron mullions & vine trellis frame on conservatory
  for (const mx of [-(lw - 0.88) * 0.5, -0.75, 0.75, (lw - 0.88) * 0.5]) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.02, 0.11), p.ironMat);
    mullion.position.set(mx, 0.44 + 1.88, glassZ + glassD * 0.5 - 0.07);
    group.add(mullion);
  }
  const archBeam = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.14, 0.24), p.timberMat);
  archBeam.position.set(0, 0.44 + 2.88, glassZ + glassD * 0.5 - 0.05);
  group.add(archBeam);

  // Lush exterior herb & flower beds + potted terracotta planters
  addFlowerBox(group, -lw * 0.28, 0.58, ld * 0.45, ext.woodGrainMat, ext.foliageMat, ext.rubyMat);
  addFlowerBox(group, lw * 0.28, 0.58, ld * 0.45, ext.woodGrainMat, ext.foliageMat, ext.amberMat);
  // Foliage & glowing blossoms visible inside conservatory
  for (const gx of [-1.25, 0, 1.25]) {
    const shrub = new THREE.Mesh(new THREE.SphereGeometry(0.54, 8, 8), ext.foliageMat);
    shrub.position.set(gx, 0.44 + 1.28, glassZ);
    const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 6), gx === 0 ? ext.arcaneCyanMat : ext.rubyMat);
    bloom.position.set(gx, 0.44 + 1.75, glassZ);
    group.add(shrub, bloom);
  }
}

function buildObservatorio(
  group: THREE.Group,
  lw: number,
  ld: number,
  spec: CityBuildingSpec,
  p: CityPalette,
  ext: ExtraMaterials,
  anim: CityAnimatedTargets,
): void {
  const wallMat = new THREE.MeshStandardMaterial({
    color: spec.wallColor,
    roughness: 0.82,
    metalness: 0.05,
  });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(lw, 0.5, ld), p.darkStoneMat);
  plinth.position.y = 0.25;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  // Lower hall base
  const baseW = lw - 0.8;
  const baseD = ld - 0.8;
  const baseHall = new THREE.Mesh(new THREE.BoxGeometry(baseW, 3.2, baseD), wallMat);
  baseHall.position.y = 0.5 + 1.6;
  baseHall.castShadow = true;
  baseHall.receiveShadow = true;
  group.add(baseHall);

  addDoor(group, 0, 0.5, baseD * 0.5, p.trimGoldMat, p.woodPlankMat, p.trimGoldMat);
  addWindow(group, -baseW * 0.3, 2.0, baseD * 0.5, p.ashlarMat, ext.arcaneCyanMat);
  addWindow(group, baseW * 0.3, 2.0, baseD * 0.5, p.ashlarMat, ext.arcaneCyanMat);

  // Circular astronomical drum + copper/bronze dome
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 3.1, 16), p.ashlarMat);
  drum.position.y = 0.5 + 3.2 + 1.55;
  drum.castShadow = true;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(2.65, 0.12, 8, 24), p.trimGoldMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.5 + 6.35;

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
    ext.copperMat,
  );
  dome.position.y = 0.5 + 6.35;
  dome.castShadow = true;

  // Brass telescope protruding out of dome
  const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 2.8, 12), p.trimGoldMat);
  scope.position.set(0.6, 0.5 + 7.9, 1.9);
  scope.rotation.x = Math.PI / 3.1;
  scope.rotation.z = -0.2;
  scope.castShadow = true;

  // Spinning golden armillary rings on dome crown
  const armillary = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.06, 8, 18), p.trimGoldMat);
  armillary.position.y = 0.5 + 9.45;
  anim.spinningRings.push({ mesh: armillary, axis: 'y', speed: 0.9 });

  group.add(drum, rim, dome, scope, armillary);
}

function buildTemplo(
  group: THREE.Group,
  lw: number,
  ld: number,
  spec: CityBuildingSpec,
  p: CityPalette,
  ext: ExtraMaterials,
): void {
  const wallMat = new THREE.MeshStandardMaterial({
    color: spec.wallColor,
    roughness: 0.78,
    metalness: 0.04,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: spec.roofColor,
    roughness: 0.5,
    metalness: 0.22,
  });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(lw, 0.55, ld), p.darkStoneMat);
  plinth.position.y = 0.275;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  const bodyW = lw - 0.8;
  const bodyD = ld - 0.8;
  const wallH = 5.0;
  const walls = new THREE.Mesh(new THREE.BoxGeometry(bodyW, wallH, bodyD), wallMat);
  walls.position.y = 0.55 + wallH * 0.5;
  walls.castShadow = true;
  walls.receiveShadow = true;
  group.add(walls);

  // Buttresses along corners
  [
    [-bodyW * 0.5, -bodyD * 0.35],
    [bodyW * 0.5, -bodyD * 0.35],
    [-bodyW * 0.5, bodyD * 0.35],
    [bodyW * 0.5, bodyD * 0.35],
  ].forEach(([bx, bz]) => {
    const butt = new THREE.Mesh(new THREE.BoxGeometry(0.45, wallH * 0.85, 0.55), p.ashlarMat);
    butt.position.set(bx, 0.55 + wallH * 0.425, bz);
    group.add(butt);
  });

  addGableRoof(group, bodyW, bodyD, 0.55 + wallH, 2.7, roofMat, wallMat);

  // Belfry bell tower at ridge center
  const belfryBase = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.2, 1.75), wallMat);
  belfryBase.position.set(0, 0.55 + wallH + 2.1, -bodyD * 0.15);
  belfryBase.castShadow = true;
  const belfryRoof = new THREE.Mesh(new THREE.ConeGeometry(1.5, 2.1, 4), roofMat);
  belfryRoof.rotation.y = Math.PI / 4;
  belfryRoof.position.set(0, 0.55 + wallH + 4.15, -bodyD * 0.15);
  const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 0.65, 10), p.trimGoldMat);
  bell.position.set(0, 0.55 + wallH + 2.2, -bodyD * 0.15);
  const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), p.trimGoldMat);
  finial.position.set(0, 0.55 + wallH + 5.4, -bodyD * 0.15);
  group.add(belfryBase, belfryRoof, bell, finial);

  // Golden circular rose window above arched double doors
  const frontZ = bodyD * 0.5;
  addDoor(group, 0, 0.55, frontZ, p.trimGoldMat, p.woodPlankMat, p.trimGoldMat, 1.45, 2.35);
  const roseFrame = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.16, 16), p.trimGoldMat);
  roseFrame.rotation.x = Math.PI / 2;
  roseFrame.position.set(0, 0.55 + 3.85, frontZ + 0.04);
  const roseGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.2, 16), ext.arcaneCyanMat);
  roseGlow.rotation.x = Math.PI / 2;
  roseGlow.position.set(0, 0.55 + 3.85, frontZ + 0.06);
  group.add(roseFrame, roseGlow);
  addWindow(group, -bodyW * 0.3, 0.55 + 2.2, frontZ, p.ashlarMat, p.warmGlowMat, 0.65, 1.6);
  addWindow(group, bodyW * 0.3, 0.55 + 2.2, frontZ, p.ashlarMat, p.warmGlowMat, 0.65, 1.6);
}

function buildGuilda(
  group: THREE.Group,
  lw: number,
  ld: number,
  spec: CityBuildingSpec,
  p: CityPalette,
  ext: ExtraMaterials,
): void {
  const wallMat = new THREE.MeshStandardMaterial({
    color: spec.wallColor,
    roughness: 0.85,
    metalness: 0.06,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: spec.roofColor,
    roughness: 0.68,
    metalness: 0.12,
  });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(lw, 0.5, ld), p.darkStoneMat);
  plinth.position.y = 0.25;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  const bodyW = lw - 0.7;
  const bodyD = ld - 0.9;
  // Stone fortified ground floor + timber upper guild hall
  const lower = new THREE.Mesh(new THREE.BoxGeometry(bodyW, 2.7, bodyD), p.ashlarMat);
  lower.position.y = 0.5 + 1.35;
  lower.castShadow = true;
  lower.receiveShadow = true;
  const upper = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.3, 2.4, bodyD + 0.3), wallMat);
  upper.position.y = 0.5 + 2.7 + 1.2;
  upper.castShadow = true;
  group.add(lower, upper);

  addGableRoof(group, bodyW + 0.3, bodyD + 0.3, 0.5 + 5.1, 2.1, roofMat, wallMat);

  // Heraldic banners flanking front doors
  const frontZ = bodyD * 0.5;
  addDoor(group, 0, 0.5, frontZ, p.darkStoneMat, p.woodPlankMat, p.ironMat, 1.45, 2.1);
  for (const bx of [-1.45, 1.45]) {
    const banner = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.75, 0.08), p.royalBannerMat);
    banner.position.set(bx, 0.5 + 3.25, frontZ + 0.22);
    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), p.trimGoldMat);
    crest.position.set(bx, 0.5 + 3.35, frontZ + 0.28);
    group.add(banner, crest);
  }

  addWindow(group, -bodyW * 0.32, 0.5 + 3.9, frontZ + 0.15, p.timberMat, p.warmGlowMat);
  addWindow(group, 0, 0.5 + 3.9, frontZ + 0.15, p.timberMat, p.warmGlowMat);
  addWindow(group, bodyW * 0.32, 0.5 + 3.9, frontZ + 0.15, p.timberMat, p.warmGlowMat);

  // Outdoor guard weapon stand + training dummy
  const dummyX = bodyW * 0.35;
  const dummyZ = ld * 0.4;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 1.45, 8), p.timberMat);
  post.position.set(dummyX, 0.5 + 0.725, dummyZ);
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.75, 8), ext.parchmentMat);
  torso.position.set(dummyX, 0.5 + 1.15, dummyZ);
  const arms = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.14, 0.14), p.timberMat);
  arms.position.set(dummyX, 0.5 + 1.28, dummyZ);
  group.add(post, torso, arms);
}

function buildCasaVariada(
  group: THREE.Group,
  lw: number,
  ld: number,
  spec: CityBuildingSpec,
  p: CityPalette,
  ext: ExtraMaterials,
  isNoble: boolean,
): void {
  const wallMat = makeWallMat(spec.wallColor);
  const roofMat = makeRoofMat(spec.roofColor);

  const variant = Math.abs(Math.round(spec.x * 3 + spec.z)) % 4;
  const shutterMats = [ext.shutterGreenMat, ext.shutterBlueMat, ext.shutterRedMat, p.timberMat];
  const bloomMats = [ext.amberMat, ext.rubyMat, ext.arcaneVioletMat, ext.arcaneCyanMat];
  const shutterMat = shutterMats[variant];
  const bloomMat = isNoble ? ext.rubyMat : bloomMats[variant];

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(lw, 0.48, ld), ext.stoneBlockMat);
  plinth.position.y = 0.24;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  const bodyW = lw - 0.6;
  const bodyD = ld - 0.72;
  const bodyZ = -0.08;
  const wallH = isNoble ? 5.25 : 4.95;

  if (isNoble) {
    // Cut-stone ground floor + overhanging Tudor plaster 2nd floor
    const lower = new THREE.Mesh(new THREE.BoxGeometry(bodyW - 0.25, 2.55, bodyD - 0.25), ext.stoneBlockMat);
    lower.position.set(0, 0.48 + 1.275, bodyZ);
    lower.castShadow = true;
    lower.receiveShadow = true;
    const upper = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.28, 2.7, bodyD + 0.28), wallMat);
    upper.position.set(0, 0.48 + 2.55 + 1.35, bodyZ);
    upper.castShadow = true;
    upper.receiveShadow = true;
    group.add(lower, upper);
    addHalfTimbering(group, bodyW + 0.28, 2.7, bodyD + 0.28, 0.48 + 2.55, bodyZ, p.timberMat);

    // Octagonal noble corner turret with shingled conical spire & brass finial
    const turX = bodyW * 0.46;
    const turZ = bodyZ + bodyD * 0.36;
    const turBody = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.9, wallH + 0.65, 8), ext.stoneBlockMat);
    turBody.position.set(turX, 0.48 + (wallH + 0.65) * 0.5, turZ);
    turBody.castShadow = true;
    const turRoof = new THREE.Mesh(new THREE.ConeGeometry(1.08, 1.85, 8), roofMat);
    turRoof.position.set(turX, 0.48 + wallH + 1.5, turZ);
    turRoof.castShadow = true;
    const turFinial = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), ext.brassMat);
    turFinial.position.set(turX, 0.48 + wallH + 2.52, turZ);
    group.add(turBody, turRoof, turFinial);
  } else {
    const lower = new THREE.Mesh(new THREE.BoxGeometry(bodyW, 2.4, bodyD), wallMat);
    lower.position.set(0, 0.48 + 1.2, bodyZ);
    lower.castShadow = true;
    lower.receiveShadow = true;
    const upper = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.16, 2.55, bodyD + 0.16), wallMat);
    upper.position.set(0, 0.48 + 2.4 + 1.275, bodyZ);
    upper.castShadow = true;
    upper.receiveShadow = true;
    group.add(lower, upper);
    addHalfTimbering(group, bodyW, 2.4, bodyD, 0.48, bodyZ, p.timberMat);
    addHalfTimbering(group, bodyW + 0.16, 2.55, bodyD + 0.16, 0.48 + 2.4, bodyZ, p.timberMat);
  }

  // Detailed gable roof with bargeboards, ridge cap & dormers
  const roofW = isNoble ? bodyW + 0.28 : bodyW + 0.16;
  const roofD = isNoble ? bodyD + 0.28 : bodyD + 0.16;
  const roofHolder = new THREE.Group();
  roofHolder.position.set(0, 0, bodyZ);
  addGableRoof(roofHolder, roofW, roofD, 0.48 + wallH, 2.35, roofMat, wallMat, 0.78, 0.58, p.timberMat);
  addDormer(
    roofHolder,
    isNoble ? -1.4 : 0,
    0.48 + wallH + 0.8,
    roofD * 0.28,
    wallMat,
    roofMat,
    p.timberMat,
    p.warmGlowMat,
  );
  if (isNoble) {
    addDormer(roofHolder, 1.3, 0.48 + wallH + 0.8, roofD * 0.28, wallMat, roofMat, p.timberMat, p.warmGlowMat);
  }
  group.add(roofHolder);

  // Brick chimney(s) with stone shoulder & terracotta pot
  addChimney(group, -bodyW * 0.3, 0.48 + wallH * 0.6, 0.48 + wallH + 2.45, bodyZ - bodyD * 0.2, ext.brickMat, p.darkStoneMat, ext.terracottaMat, 0.78);
  if (isNoble) {
    addChimney(group, bodyW * 0.28, 0.48 + wallH * 0.6, 0.48 + wallH + 2.35, bodyZ - bodyD * 0.22, ext.brickMat, p.darkStoneMat, ext.terracottaMat, 0.74);
  }

  // Front entrance + covered porch canopy + shutters & flower boxes
  const frontZ = bodyZ + bodyD * 0.5;
  addDoor(
    group,
    0,
    0.48,
    frontZ,
    isNoble ? ext.stoneBlockMat : p.timberMat,
    ext.woodGrainMat,
    isNoble ? ext.brassMat : p.ironMat,
    isNoble ? 1.25 : 1.12,
    isNoble ? 2.02 : 1.9,
  );
  addPorchCanopy(
    group,
    0,
    0.48 + 2.28,
    frontZ,
    isNoble ? 2.15 : 1.85,
    0.92,
    roofMat,
    p.timberMat,
    p.ironMat,
    p.warmGlowMat,
  );

  // Noble front upper balcony (sacada) overlooking the residential lane
  if (isNoble) {
    const balcY = 0.48 + 2.6;
    const balcZ = frontZ + 0.48;
    const balcDeck = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.14, 0.78), p.timberMat);
    balcDeck.position.set(0, balcY, balcZ);
    balcDeck.castShadow = true;
    const balcRail = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.1, 0.1), p.timberMat);
    balcRail.position.set(0, balcY + 0.58, balcZ + 0.32);
    group.add(balcDeck, balcRail);
    for (let b = -3; b <= 3; b++) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 0.08), p.timberMat);
      post.position.set(b * 0.38, balcY + 0.28, balcZ + 0.32);
      group.add(post);
    }
  }

  addWindow(group, -bodyW * 0.29, 0.48 + 1.48, frontZ, p.timberMat, p.warmGlowMat, 0.8, 0.92, 0, shutterMat);
  if (!isNoble) {
    addWindow(group, bodyW * 0.29, 0.48 + 1.48, frontZ, p.timberMat, p.warmGlowMat, 0.8, 0.92, 0, shutterMat);
  }
  const upperFrontZ = frontZ + (isNoble ? 0.14 : 0.08);
  addWindow(group, -bodyW * 0.29, 0.48 + 3.92, upperFrontZ, p.timberMat, p.warmGlowMat, 0.82, 0.95, 0, shutterMat);
  addWindow(group, 0, 0.48 + 3.92, upperFrontZ, p.timberMat, p.warmGlowMat, 0.82, 0.95);
  addWindow(group, bodyW * 0.29, 0.48 + 3.92, upperFrontZ, p.timberMat, p.warmGlowMat, 0.82, 0.95, 0, shutterMat);

  // Side & rear windows so houses look rich from every camera angle
  const sideX = (isNoble ? bodyW + 0.28 : bodyW + 0.16) * 0.5;
  addWindow(group, -sideX, 0.48 + 1.48, bodyZ, p.timberMat, p.warmGlowMat, 0.78, 0.9, -Math.PI / 2, shutterMat);
  addWindow(group, sideX, 0.48 + 1.48, bodyZ, p.timberMat, p.warmGlowMat, 0.78, 0.9, Math.PI / 2, shutterMat);
  addWindow(group, -sideX, 0.48 + 3.92, bodyZ, p.timberMat, p.warmGlowMat, 0.78, 0.9, -Math.PI / 2, shutterMat);
  addWindow(group, sideX, 0.48 + 3.92, bodyZ, p.timberMat, p.warmGlowMat, 0.78, 0.9, Math.PI / 2, shutterMat);
  addWindow(group, 0, 0.48 + 3.92, bodyZ - bodyD * 0.5 - 0.1, p.timberMat, p.warmGlowMat, 0.82, 0.9, Math.PI);

  // Front & side window flower boxes
  addFlowerBox(group, -bodyW * 0.29, 0.48 + 0.9, frontZ + 0.22, ext.woodGrainMat, ext.foliageMat, bloomMat);
  if (!isNoble) {
    addFlowerBox(group, bodyW * 0.29, 0.48 + 0.9, frontZ + 0.22, ext.woodGrainMat, ext.foliageMat, bloomMat);
  }
  addFlowerBox(group, -sideX - 0.18, 0.48 + 0.9, bodyZ, ext.woodGrainMat, ext.foliageMat, bloomMat, -Math.PI / 2);
  addFlowerBox(group, sideX + 0.18, 0.48 + 0.9, bodyZ, ext.woodGrainMat, ext.foliageMat, bloomMat, Math.PI / 2);

  // Courtyard side domestic props (firewood stack or water barrel & crate)
  if (variant % 2 === 0) {
    addBarrel(group, -bodyW * 0.36, 0.48, frontZ + 0.34, 0.28, 0.62, ext.woodGrainMat, p.ironMat);
  } else {
    addCrate(group, bodyW * 0.35, 0.48, frontZ + 0.34, 0.54, ext.woodGrainMat, p.ironMat);
  }
}

export function buildCityBuilding(
  spec: CityBuildingSpec,
  palette: CityPalette,
  animTargets: CityAnimatedTargets,
): THREE.Group {
  const house = new THREE.Group();
  house.position.set(spec.x, 0, spec.z);
  house.rotation.y = spec.yaw;
  house.userData.ppCategory = 'prop';

  // Troca largura/profundidade local quando rotacionada ±90° para casar exatamente com a colisão AABB
  const rotated = Math.abs(Math.sin(spec.yaw)) > 0.5;
  const lw = rotated ? spec.d - 0.5 : spec.w - 0.5;
  const ld = rotated ? spec.w - 0.5 : spec.d - 0.5;
  const ext = getExtraMaterials();

  switch (spec.kind) {
    case 'ferreiro':
      buildFerreiro(house, lw, ld, spec, palette, ext, animTargets);
      break;
    case 'alquimista':
      buildAlquimista(house, lw, ld, spec, palette, ext, animTargets);
      break;
    case 'torre_mago':
      buildTorreMago(house, lw, ld, spec, palette, ext, animTargets);
      break;
    case 'biblioteca':
      buildBiblioteca(house, lw, ld, spec, palette, ext);
      break;
    case 'mercado':
      buildMercadoHall(house, lw, ld, spec, palette, ext);
      break;
    case 'taverna':
      buildTaverna(house, lw, ld, spec, palette, ext);
      break;
    case 'padaria':
      buildPadaria(house, lw, ld, spec, palette, ext, animTargets);
      break;
    case 'oficina':
      buildOficina(house, lw, ld, spec, palette, ext, animTargets);
      break;
    case 'herbalista':
      buildHerbalista(house, lw, ld, spec, palette, ext);
      break;
    case 'observatorio':
      buildObservatorio(house, lw, ld, spec, palette, ext, animTargets);
      break;
    case 'templo':
      buildTemplo(house, lw, ld, spec, palette, ext);
      break;
    case 'guilda':
      buildGuilda(house, lw, ld, spec, palette, ext);
      break;
    case 'casa_nobre':
      buildCasaVariada(house, lw, ld, spec, palette, ext, true);
      break;
    case 'casa':
    default:
      buildCasaVariada(house, lw, ld, spec, palette, ext, false);
      break;
  }

  return house;
}

export function buildCityStall(
  stallSpec: CityStallSpec,
  palette: CityPalette,
): THREE.Group {
  const stall = new THREE.Group();
  stall.position.set(stallSpec.x, 0, stallSpec.z);
  stall.rotation.y = stallSpec.yaw;
  stall.userData.ppCategory = 'prop';

  const ext = getExtraMaterials();

  const counter = new THREE.Mesh(
    new THREE.BoxGeometry(2.85, 0.88, 1.35),
    ext.woodGrainMat,
  );
  counter.position.y = 0.44;
  counter.castShadow = true;
  counter.receiveShadow = true;
  const counterLip = new THREE.Mesh(
    new THREE.BoxGeometry(3.0, 0.1, 1.48),
    palette.timberMat,
  );
  counterLip.position.y = 0.91;
  counterLip.castShadow = true;
  const frontApron = new THREE.Mesh(
    new THREE.BoxGeometry(2.55, 0.52, 0.08),
    palette.timberMat,
  );
  frontApron.position.set(0, 0.44, 0.68);
  stall.add(counter, counterLip, frontApron);

  [
    [-1.25, -0.58],
    [1.25, -0.58],
    [-1.25, 0.58],
    [1.25, 0.58],
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, 2.38, 0.15),
      palette.timberMat,
    );
    post.position.set(px, 1.19, pz);
    post.castShadow = true;
    stall.add(post);
  });

  // Diagonal canopy corner braces
  for (const px of [-1.25, 1.25]) {
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.55, 0.1), palette.timberMat);
    brace.position.set(px * 0.86, 2.15, 0.58);
    brace.rotation.z = px < 0 ? -0.75 : 0.75;
    stall.add(brace);
  }

  const canopyStripeMat = new THREE.MeshStandardMaterial({
    color: stallSpec.stripeColor,
    roughness: 0.68,
  });
  for (let s = 0; s < 5; s++) {
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.12, 2.18),
      s % 2 === 0 ? canopyStripeMat : ext.creamClothMat,
    );
    strip.position.set(-1.24 + s * 0.62, 2.4, 0.06);
    strip.rotation.x = 0.22;
    strip.castShadow = true;
    stall.add(strip);
  }

  // Hanging stall lantern on iron hook
  const hook = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.24), palette.ironMat);
  hook.position.set(1.18, 2.18, 0.64);
  const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), palette.warmGlowMat);
  lantern.position.set(1.18, 2.0, 0.72);
  stall.add(hook, lantern);

  // Thematic wares atop counter
  const topY = 0.92;
  switch (stallSpec.theme) {
    case 'frutas': {
      const trayL = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.18, 0.72), palette.timberMat);
      trayL.position.set(-0.65, topY + 0.09, 0.08);
      const trayR = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.18, 0.72), palette.timberMat);
      trayR.position.set(0.55, topY + 0.09, 0.08);
      stall.add(trayL, trayR);
      const fruitMats = [ext.rubyMat, ext.amberMat, ext.foliageMat];
      for (let i = 0; i < 6; i++) {
        const fruit = new THREE.Mesh(
          new THREE.SphereGeometry(0.14, 8, 8),
          fruitMats[i % fruitMats.length],
        );
        fruit.position.set(
          (i < 3 ? -0.82 : 0.38) + (i % 3) * 0.18,
          topY + 0.24,
          0.08 + ((i % 2) - 0.5) * 0.14,
        );
        stall.add(fruit);
      }
      break;
    }
    case 'pocoes': {
      const rack = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.22, 0.45), palette.timberMat);
      rack.position.set(0, topY + 0.11, -0.1);
      stall.add(rack);
      const vMats = [ext.arcaneCyanMat, ext.emeraldBrewMat, ext.rubyMat, ext.arcaneVioletMat, ext.amberMat];
      vMats.forEach((vm, idx) => {
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), vm);
        bulb.position.set(-0.76 + idx * 0.38, topY + 0.34, -0.1);
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.12, 6), vm);
        neck.position.set(-0.76 + idx * 0.38, topY + 0.48, -0.1);
        stall.add(bulb, neck);
      });
      break;
    }
    case 'tecidos': {
      const boltColors = [canopyStripeMat, ext.crimsonClothMat, palette.trimGoldMat, ext.creamClothMat];
      boltColors.forEach((bm, idx) => {
        const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.82, 10), bm);
        roll.rotation.x = Math.PI / 2;
        roll.position.set(-0.78 + idx * 0.52, topY + 0.16, 0.04);
        stall.add(roll);
      });
      break;
    }
    case 'armas': {
      const stand = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 0.45), palette.timberMat);
      stand.position.set(-0.2, topY + 0.07, 0);
      stall.add(stand);
      for (let i = 0; i < 3; i++) {
        const sword = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.72, 0.05), ext.steelMat);
        sword.position.set(-0.65 + i * 0.45, topY + 0.46, 0);
        sword.rotation.x = -0.25;
        stall.add(sword);
      }
      const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 12), ext.steelMat);
      shield.rotation.x = Math.PI / 2 - 0.3;
      shield.position.set(0.85, topY + 0.32, 0.05);
      stall.add(shield);
      break;
    }
    case 'paes': {
      const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.46, 0.24, 10), palette.timberMat);
      basket.position.set(-0.45, topY + 0.12, 0.05);
      stall.add(basket);
      for (let i = 0; i < 4; i++) {
        const loaf = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), ext.breadMat);
        loaf.scale.set(1.2, 0.68, 0.9);
        loaf.position.set(-0.65 + i * 0.36, topY + 0.26, 0.05 + ((i % 2) - 0.5) * 0.12);
        stall.add(loaf);
      }
      break;
    }
    case 'pergaminhos':
    default: {
      const cubby = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.42, 0.55), palette.timberMat);
      cubby.position.set(-0.45, topY + 0.21, -0.05);
      stall.add(cubby);
      for (let i = 0; i < 4; i++) {
        const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.65, 8), ext.parchmentMat);
        scroll.rotation.x = Math.PI / 2;
        scroll.position.set(-0.78 + i * 0.22, topY + 0.48, 0.05);
        stall.add(scroll);
      }
      const tome = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 0.35), canopyStripeMat);
      tome.position.set(0.68, topY + 0.07, 0.1);
      stall.add(tome);
      break;
    }
  }

  return stall;
}
