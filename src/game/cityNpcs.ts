import * as THREE from 'three';
import { createContactShadow } from './models';
import { resolveCityCollisions } from './rustEngineBridge';

export type CityNpcRole =
  | 'guard'
  | 'blacksmith'
  | 'alchemist'
  | 'mage'
  | 'merchant'
  | 'baker'
  | 'scholar'
  | 'priest'
  | 'innkeeper'
  | 'herbalist'
  | 'noble'
  | 'artisan'
  | 'townsfolk';

export type CityNpcIdleStyle =
  | 'guard'
  | 'hammer'
  | 'brew'
  | 'read'
  | 'channel'
  | 'pray'
  | 'toast'
  | 'wave'
  | 'tend'
  | 'chat';

export interface CityNpcVisualSpec {
  role: CityNpcRole;
  tunicColor: number;
  accentColor: number;
  pantsColor: number;
  skinColor: number;
  hairColor: number;
  hatStyle:
    | 'none'
    | 'helm'
    | 'wizard_hat'
    | 'hood'
    | 'baker_hat'
    | 'straw_hat'
    | 'merchant_cap'
    | 'noble_hat'
    | 'circlet'
    | 'goggles';
  hairStyle: 'short' | 'long' | 'bun';
  hasApron?: boolean;
  hasCape?: boolean;
  hasBeard?: boolean;
  propKind?:
    | 'none'
    | 'halberd'
    | 'hammer'
    | 'flask'
    | 'staff'
    | 'book'
    | 'mug'
    | 'basket'
    | 'bread'
    | 'scroll'
    | 'satchel';
  scale?: number;
}

export interface CityNpcSpawnSpec {
  id: string;
  mode: 'stationary' | 'walk';
  x: number;
  z: number;
  yaw: number;
  idleStyle: CityNpcIdleStyle;
  waypoints?: ReadonlyArray<readonly [number, number]>;
  speed?: number;
  pauseDuration?: number;
  phase: number;
  visual: CityNpcVisualSpec;
}

export interface CityNpcRig {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  hipsGroup: THREE.Group;
  upperBodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftLid: THREE.Mesh;
  rightLid: THREE.Mesh;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftKneePivot: THREE.Group;
  rightKneePivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftElbowPivot: THREE.Group;
  rightElbowPivot: THREE.Group;
  capePivot: THREE.Group | null;
  skirtGroup: THREE.Group | null;
  propGroup: THREE.Group;
  propAnimTarget: THREE.Object3D | null;
}

export interface CityNpcActor {
  spec: CityNpcSpawnSpec;
  rig: CityNpcRig;
  x: number;
  z: number;
  yaw: number;
  waypointIdx: number;
  pauseTimer: number;
  walkCycle: number;
  moving: boolean;
  walkBlend: number;
  lookYaw: number;
  lookPitch: number;
  blinkTimer: number;
  blinkDur: number;
  homeBuildingId: string;
  isNightWatch: boolean;
  atHomeInside: boolean;
  accompaniedInside?: boolean;
  interiorEntering?: boolean;
  nightCommuteTimer: number;
  pvaFocusYaw?: number;
  pvaFocusPitch?: number;
  pvaWantsStop?: boolean;
}

export const NIGHT_WATCH_CITY_NPC_IDS: ReadonlySet<string> = new Set([
  'city_gate_guard_w',
  'city_gate_guard_e',
  'city_guild_captain',
  'walk_avenue_patrol',
  'walk_royal_square_patrol',
]);

interface SharedGeometries {
  thigh: THREE.CylinderGeometry;
  shin: THREE.CylinderGeometry;
  bootShaft: THREE.CylinderGeometry;
  bootCuff: THREE.TorusGeometry;
  bootFoot: THREE.CapsuleGeometry;
  bootToe: THREE.SphereGeometry;
  bootSole: THREE.BoxGeometry;
  torso: THREE.LatheGeometry;
  armorChest: THREE.LatheGeometry;
  skirt: THREE.LatheGeometry;
  skirtHem: THREE.TorusGeometry;
  belt: THREE.TorusGeometry;
  beltBuckle: THREE.BoxGeometry;
  beltPouch: THREE.BoxGeometry;
  apronBib: THREE.BoxGeometry;
  apronSkirt: THREE.CylinderGeometry;
  cape: THREE.CylinderGeometry;
  mantle: THREE.CylinderGeometry;
  mantleTrim: THREE.TorusGeometry;
  pauldron: THREE.SphereGeometry;
  pauldronRim: THREE.TorusGeometry;
  neck: THREE.CylinderGeometry;
  head: THREE.SphereGeometry;
  jaw: THREE.SphereGeometry;
  ear: THREE.SphereGeometry;
  nose: THREE.ConeGeometry;
  mouth: THREE.TorusGeometry;
  eyeLash: THREE.SphereGeometry;
  eyeSclera: THREE.SphereGeometry;
  eyeIris: THREE.SphereGeometry;
  eyePupil: THREE.SphereGeometry;
  eyeGlint: THREE.SphereGeometry;
  eyeLid: THREE.SphereGeometry;
  brow: THREE.BoxGeometry;
  hairCap: THREE.SphereGeometry;
  hairSideLock: THREE.ConeGeometry;
  hairLongBack: THREE.CylinderGeometry;
  hairBun: THREE.SphereGeometry;
  hairBunBand: THREE.TorusGeometry;
  beard: THREE.ConeGeometry;
  mustache: THREE.CapsuleGeometry;
  upperArm: THREE.CylinderGeometry;
  forearm: THREE.CylinderGeometry;
  sleeveBell: THREE.CylinderGeometry;
  sleeveCuff: THREE.TorusGeometry;
  shoulderCap: THREE.SphereGeometry;
  handPalm: THREE.SphereGeometry;
  handThumb: THREE.CapsuleGeometry;
  helmDome: THREE.SphereGeometry;
  helmVisor: THREE.BoxGeometry;
  helmNasal: THREE.BoxGeometry;
  helmCrest: THREE.TorusGeometry;
  wizBrim: THREE.LatheGeometry;
  wizCone: THREE.ConeGeometry;
  wizBand: THREE.CylinderGeometry;
  hood: THREE.ConeGeometry;
  hoodRim: THREE.TorusGeometry;
  bakerBand: THREE.CylinderGeometry;
  bakerPuff: THREE.SphereGeometry;
  strawBrim: THREE.LatheGeometry;
  strawCrown: THREE.CylinderGeometry;
  strawBand: THREE.CylinderGeometry;
  capDome: THREE.SphereGeometry;
  capBrim: THREE.TorusGeometry;
  nobleBrim: THREE.CylinderGeometry;
  nobleCrown: THREE.CylinderGeometry;
  nobleFeather: THREE.TubeGeometry;
  circlet: THREE.TorusGeometry;
  circletGem: THREE.OctahedronGeometry;
  goggleStrap: THREE.TorusGeometry;
  goggleRim: THREE.TorusGeometry;
  goggleLens: THREE.CylinderGeometry;
}

let sharedGeo: SharedGeometries | null = null;
const matCache = new Map<string, THREE.MeshStandardMaterial>();

function buildPleatedSkirtGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.0, -0.56),
    new THREE.Vector2(0.38, -0.56),
    new THREE.Vector2(0.35, -0.38),
    new THREE.Vector2(0.28, -0.18),
    new THREE.Vector2(0.22, 0.02),
    new THREE.Vector2(0.0, 0.03),
  ];
  const geo = new THREE.LatheGeometry(pts, 24);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const r = Math.hypot(vx, vz);
    if (r > 0.04) {
      const ang = Math.atan2(vz, vx);
      const hemWeight = THREE.MathUtils.clamp((0.02 - vy) / 0.58, 0, 1);
      const pleat = Math.cos(ang * 6.0) * 0.022 * hemWeight;
      const factor = (r + pleat) / r;
      pos.setX(i, vx * factor);
      pos.setZ(i, vz * factor);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

function buildSculptedCapeGeometry(): THREE.CylinderGeometry {
  const geo = new THREE.CylinderGeometry(
    0.19,
    0.42,
    0.9,
    16,
    6,
    true,
    Math.PI * 0.6,
    Math.PI * 0.8,
  );
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);
    const t = THREE.MathUtils.clamp((0.45 - py) / 0.9, 0, 1);
    const ang = Math.atan2(px, -pz);
    const fold = Math.cos(ang * 4.0) * 0.024 * t;
    const swallowtail = Math.cos(ang * 1.4) * 0.055 * t * t;
    pos.setZ(i, pz - Math.pow(t, 1.45) * 0.16 - fold);
    pos.setY(i, py + swallowtail);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildWizardConeGeometry(): THREE.ConeGeometry {
  const geo = new THREE.ConeGeometry(0.25, 0.56, 16, 10);
  geo.translate(0, 0.28, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const t = THREE.MathUtils.clamp(vy / 0.56, 0, 1);
    const crinkle = 1.0 - Math.sin(t * Math.PI * 3.0) * 0.04 * (1 - t);
    pos.setX(i, vx * crinkle + Math.sin(t * Math.PI * 0.7) * 0.06);
    pos.setZ(i, vz * crinkle - Math.pow(t, 1.8) * 0.18);
    pos.setY(i, vy - Math.pow(t, 2.6) * 0.07);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildWavyBrimGeometry(outerR: number, droop: number): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.21, 0.0),
    new THREE.Vector2(outerR * 0.72, -droop * 0.3),
    new THREE.Vector2(outerR, droop),
    new THREE.Vector2(outerR * 0.96, droop + 0.025),
    new THREE.Vector2(0.22, 0.03),
  ];
  const geo = new THREE.LatheGeometry(pts, 20);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vz = pos.getZ(i);
    const r = Math.hypot(vx, vz);
    const ang = Math.atan2(vz, vx);
    const w = THREE.MathUtils.clamp((r - 0.22) / (outerR - 0.22), 0, 1);
    pos.setY(i, pos.getY(i) + Math.sin(ang * 3 + 0.4) * 0.018 * w);
  }
  geo.computeVertexNormals();
  return geo;
}

function getSharedGeometries(): SharedGeometries {
  if (sharedGeo) return sharedGeo;

  const torsoPts = [
    new THREE.Vector2(0.0, -0.02),
    new THREE.Vector2(0.215, -0.02),
    new THREE.Vector2(0.22, 0.08),
    new THREE.Vector2(0.275, 0.28),
    new THREE.Vector2(0.29, 0.42),
    new THREE.Vector2(0.215, 0.51),
    new THREE.Vector2(0.105, 0.54),
    new THREE.Vector2(0.0, 0.55),
  ];

  const armorPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.23, 0.0),
    new THREE.Vector2(0.245, 0.1),
    new THREE.Vector2(0.302, 0.3),
    new THREE.Vector2(0.308, 0.43),
    new THREE.Vector2(0.225, 0.51),
    new THREE.Vector2(0.0, 0.53),
  ];

  const featherCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.08, 0.1, -0.03),
    new THREE.Vector3(0.14, 0.22, -0.1),
    new THREE.Vector3(0.11, 0.3, -0.18),
  ]);

  sharedGeo = {
    thigh: new THREE.CylinderGeometry(0.086, 0.072, 0.3, 10),
    shin: new THREE.CylinderGeometry(0.07, 0.06, 0.2, 10),
    bootShaft: new THREE.CylinderGeometry(0.086, 0.072, 0.18, 12),
    bootCuff: new THREE.TorusGeometry(0.086, 0.014, 6, 14),
    bootFoot: new THREE.CapsuleGeometry(0.066, 0.125, 6, 10),
    bootToe: new THREE.SphereGeometry(0.062, 10, 8),
    bootSole: new THREE.BoxGeometry(0.142, 0.036, 0.265),
    torso: new THREE.LatheGeometry(torsoPts, 18),
    armorChest: new THREE.LatheGeometry(armorPts, 18),
    skirt: buildPleatedSkirtGeometry(),
    skirtHem: new THREE.TorusGeometry(0.386, 0.016, 6, 24),
    belt: new THREE.TorusGeometry(0.235, 0.036, 8, 20),
    beltBuckle: new THREE.BoxGeometry(0.088, 0.078, 0.042),
    beltPouch: new THREE.BoxGeometry(0.075, 0.11, 0.065),
    apronBib: new THREE.BoxGeometry(0.25, 0.23, 0.04),
    apronSkirt: new THREE.CylinderGeometry(
      0.242,
      0.305,
      0.4,
      12,
      1,
      false,
      -Math.PI * 0.35,
      Math.PI * 0.7,
    ),
    cape: buildSculptedCapeGeometry(),
    mantle: new THREE.CylinderGeometry(0.195, 0.35, 0.19, 16),
    mantleTrim: new THREE.TorusGeometry(0.345, 0.016, 6, 20),
    pauldron: new THREE.SphereGeometry(
      0.116,
      12,
      8,
      0,
      Math.PI * 2,
      0,
      Math.PI * 0.56,
    ),
    pauldronRim: new THREE.TorusGeometry(0.118, 0.014, 6, 14),
    neck: new THREE.CylinderGeometry(0.08, 0.098, 0.14, 10),
    head: new THREE.SphereGeometry(0.222, 18, 14),
    jaw: new THREE.SphereGeometry(0.132, 12, 10),
    ear: new THREE.SphereGeometry(0.038, 8, 6),
    nose: new THREE.ConeGeometry(0.023, 0.056, 6),
    mouth: new THREE.TorusGeometry(0.026, 0.006, 5, 10, Math.PI * 0.72),
    eyeLash: new THREE.SphereGeometry(0.037, 10, 8),
    eyeSclera: new THREE.SphereGeometry(0.03, 8, 8),
    eyeIris: new THREE.SphereGeometry(0.021, 8, 8),
    eyePupil: new THREE.SphereGeometry(0.011, 6, 6),
    eyeGlint: new THREE.SphereGeometry(0.006, 6, 6),
    eyeLid: new THREE.SphereGeometry(
      0.038,
      10,
      8,
      0,
      Math.PI * 2,
      0,
      Math.PI * 0.54,
    ),
    brow: new THREE.BoxGeometry(0.068, 0.016, 0.024),
    hairCap: new THREE.SphereGeometry(
      0.236,
      14,
      10,
      0,
      Math.PI * 2,
      0,
      Math.PI * 0.58,
    ),
    hairSideLock: new THREE.ConeGeometry(0.042, 0.17, 7),
    hairLongBack: new THREE.CylinderGeometry(
      0.17,
      0.215,
      0.38,
      12,
      1,
      false,
      Math.PI * 0.55,
      Math.PI * 0.9,
    ),
    hairBun: new THREE.SphereGeometry(0.092, 10, 8),
    hairBunBand: new THREE.TorusGeometry(0.086, 0.018, 6, 12),
    beard: new THREE.ConeGeometry(0.115, 0.21, 8),
    mustache: new THREE.CapsuleGeometry(0.019, 0.075, 4, 6),
    upperArm: new THREE.CylinderGeometry(0.072, 0.062, 0.23, 10),
    forearm: new THREE.CylinderGeometry(0.058, 0.05, 0.21, 10),
    sleeveBell: new THREE.CylinderGeometry(0.064, 0.095, 0.21, 10),
    sleeveCuff: new THREE.TorusGeometry(0.064, 0.014, 6, 12),
    shoulderCap: new THREE.SphereGeometry(0.082, 10, 8),
    handPalm: new THREE.SphereGeometry(0.048, 8, 8),
    handThumb: new THREE.CapsuleGeometry(0.014, 0.03, 4, 6),
    helmDome: new THREE.SphereGeometry(
      0.244,
      14,
      10,
      0,
      Math.PI * 2,
      0,
      Math.PI * 0.58,
    ),
    helmVisor: new THREE.BoxGeometry(0.32, 0.05, 0.13),
    helmNasal: new THREE.BoxGeometry(0.036, 0.13, 0.044),
    helmCrest: new THREE.TorusGeometry(0.238, 0.034, 6, 14, Math.PI * 0.85),
    wizBrim: buildWavyBrimGeometry(0.45, 0.014),
    wizCone: buildWizardConeGeometry(),
    wizBand: new THREE.CylinderGeometry(0.236, 0.256, 0.075, 16),
    hood: new THREE.ConeGeometry(0.285, 0.42, 12),
    hoodRim: new THREE.TorusGeometry(0.235, 0.05, 8, 16),
    bakerBand: new THREE.CylinderGeometry(0.222, 0.232, 0.14, 14),
    bakerPuff: new THREE.SphereGeometry(0.25, 12, 10),
    strawBrim: buildWavyBrimGeometry(0.46, -0.025),
    strawCrown: new THREE.CylinderGeometry(0.205, 0.235, 0.18, 14),
    strawBand: new THREE.CylinderGeometry(0.238, 0.242, 0.045, 14),
    capDome: new THREE.SphereGeometry(
      0.238,
      12,
      8,
      0,
      Math.PI * 2,
      0,
      Math.PI * 0.52,
    ),
    capBrim: new THREE.TorusGeometry(0.222, 0.024, 6, 14),
    nobleBrim: new THREE.CylinderGeometry(0.35, 0.37, 0.04, 16),
    nobleCrown: new THREE.CylinderGeometry(0.21, 0.235, 0.15, 14),
    nobleFeather: new THREE.TubeGeometry(featherCurve, 10, 0.022, 6, false),
    circlet: new THREE.TorusGeometry(0.222, 0.02, 8, 20),
    circletGem: new THREE.OctahedronGeometry(0.042, 0),
    goggleStrap: new THREE.TorusGeometry(0.228, 0.016, 6, 18),
    goggleRim: new THREE.TorusGeometry(0.054, 0.015, 6, 12),
    goggleLens: new THREE.CylinderGeometry(0.045, 0.045, 0.024, 10),
  };
  return sharedGeo;
}

function getMat(
  color: number,
  roughness = 0.72,
  metalness = 0.06,
  emissive = 0x000000,
  emissiveIntensity = 0,
  side: THREE.Side = THREE.FrontSide,
): THREE.MeshStandardMaterial {
  const key = `${color}_${roughness}_${metalness}_${emissive}_${emissiveIntensity}_${side}`;
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness,
      emissive,
      emissiveIntensity,
      side,
    });
    matCache.set(key, m);
  }
  return m;
}

function getRoleEyeColor(role: CityNpcRole): { color: number; emissive: number; intensity: number } {
  switch (role) {
    case 'mage':
      return { color: 0x38bdf8, emissive: 0x0284c7, intensity: 0.65 };
    case 'scholar':
      return { color: 0x60a5fa, emissive: 0x1d4ed8, intensity: 0.25 };
    case 'alchemist':
    case 'herbalist':
      return { color: 0x10b981, emissive: 0x047857, intensity: 0.2 };
    case 'priest':
      return { color: 0xf59e0b, emissive: 0xd97706, intensity: 0.35 };
    case 'noble':
      return { color: 0x7c3aed, emissive: 0x000000, intensity: 0 };
    case 'guard':
      return { color: 0x334155, emissive: 0x000000, intensity: 0 };
    default:
      return { color: 0x4b3621, emissive: 0x000000, intensity: 0 };
  }
}

function attachProp(
  propGroup: THREE.Group,
  propKind: CityNpcVisualSpec['propKind'],
  accentColor: number,
): THREE.Object3D | null {
  if (!propKind || propKind === 'none') return null;

  const woodMat = getMat(0x6b4423, 0.84, 0.04);
  const darkWoodMat = getMat(0x4a2c16, 0.86, 0.04);
  const steelMat = getMat(0xcbd5e1, 0.24, 0.88);
  const darkIronMat = getMat(0x475569, 0.36, 0.78);
  const goldMat = getMat(0xf59e0b, 0.28, 0.82);
  const clothMat = getMat(0xf8fafc, 0.78, 0.02);
  const parchmentMat = getMat(0xfef3c7, 0.78, 0.02);

  switch (propKind) {
    case 'halberd': {
      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.028, 0.035, 1.88, 8),
        darkWoodMat,
      );
      shaft.position.y = 0.32;
      shaft.castShadow = true;

      const buttCap = new THREE.Mesh(
        new THREE.ConeGeometry(0.04, 0.14, 8),
        goldMat,
      );
      buttCap.rotation.x = Math.PI;
      buttCap.position.y = -0.66;

      const ferrule = new THREE.Mesh(
        new THREE.CylinderGeometry(0.046, 0.036, 0.14, 8),
        goldMat,
      );
      ferrule.position.y = 1.06;

      const spear = new THREE.Mesh(
        new THREE.ConeGeometry(0.075, 0.36, 4),
        steelMat,
      );
      spear.position.y = 1.38;

      const axeBlade = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.25, 0.032),
        steelMat,
      );
      axeBlade.position.set(0.09, 1.12, 0);
      axeBlade.rotation.z = -0.1;

      const backSpike = new THREE.Mesh(
        new THREE.ConeGeometry(0.035, 0.16, 4),
        steelMat,
      );
      backSpike.rotation.z = Math.PI / 2;
      backSpike.position.set(-0.09, 1.13, 0);

      const tassel = new THREE.Mesh(
        new THREE.ConeGeometry(0.055, 0.16, 7),
        getMat(accentColor, 0.7, 0.05),
      );
      tassel.position.set(0, 0.96, 0);

      propGroup.add(shaft, buttCap, ferrule, spear, axeBlade, backSpike, tassel);
      return null;
    }
    case 'hammer': {
      const handle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.028, 0.034, 0.62, 8),
        woodMat,
      );
      handle.rotation.x = Math.PI / 2;
      handle.position.z = 0.18;

      const grip = new THREE.Mesh(
        new THREE.CylinderGeometry(0.036, 0.036, 0.18, 8),
        darkWoodMat,
      );
      grip.rotation.x = Math.PI / 2;
      grip.position.z = 0.04;

      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.045, 0.06, 8),
        goldMat,
      );
      collar.rotation.x = Math.PI / 2;
      collar.position.z = 0.38;

      const head = new THREE.Mesh(
        new THREE.BoxGeometry(0.19, 0.16, 0.28),
        darkIronMat,
      );
      head.position.z = 0.48;
      head.castShadow = true;

      const faceFront = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.08, 0.04, 8),
        steelMat,
      );
      faceFront.rotation.x = Math.PI / 2;
      faceFront.position.z = 0.63;

      propGroup.add(handle, grip, collar, head, faceFront);
      return null;
    }
    case 'flask': {
      const glassMat = getMat(0xe0f2fe, 0.18, 0.22);
      const bulbMat = getMat(accentColor, 0.18, 0.18, accentColor, 1.35);
      const liquidCore = new THREE.Mesh(
        new THREE.SphereGeometry(0.115, 10, 8),
        bulbMat,
      );
      liquidCore.position.y = 0.055;

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.118, 0.012, 6, 12),
        goldMat,
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.055;

      const neck = new THREE.Mesh(
        new THREE.CylinderGeometry(0.038, 0.055, 0.12, 8),
        glassMat,
      );
      neck.position.y = 0.18;

      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(0.042, 0.01, 6, 10),
        goldMat,
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.23;

      const cork = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.025, 0.045, 7),
        woodMat,
      );
      cork.position.y = 0.26;

      propGroup.add(liquidCore, ring, neck, rim, cork);
      return liquidCore;
    }
    case 'staff': {
      const staffCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -0.68, 0),
        new THREE.Vector3(-0.025, -0.1, 0.02),
        new THREE.Vector3(0.025, 0.48, -0.02),
        new THREE.Vector3(0, 0.96, 0.02),
      ]);
      const shaft = new THREE.Mesh(
        new THREE.TubeGeometry(staffCurve, 14, 0.034, 8, false),
        darkWoodMat,
      );
      shaft.castShadow = true;

      const ferrule = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.04, 0.14, 10),
        goldMat,
      );
      ferrule.position.set(0, 0.96, 0.02);

      const orbMat = getMat(accentColor, 0.16, 0.25, accentColor, 1.45);
      const orbPivot = new THREE.Group();
      orbPivot.position.set(0, 1.18, 0.02);

      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), orbMat);
      orb.scale.set(0.85, 1.35, 0.85);
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.165, 0.013, 6, 16),
        goldMat,
      );
      halo.rotation.x = Math.PI / 2.8;
      orbPivot.add(orb, halo);

      propGroup.add(shaft, ferrule, orbPivot);
      return orbPivot;
    }
    case 'book': {
      const coverMat = getMat(accentColor, 0.62, 0.14);
      const spine = new THREE.Mesh(
        new THREE.CylinderGeometry(0.034, 0.034, 0.23, 8),
        coverMat,
      );
      spine.rotation.x = Math.PI / 2;
      spine.position.set(-0.13, 0, 0);

      const cover = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.058, 0.22),
        coverMat,
      );
      cover.rotation.x = 0.28;

      const pages = new THREE.Mesh(
        new THREE.BoxGeometry(0.245, 0.044, 0.19),
        parchmentMat,
      );
      pages.position.set(0.012, 0.018, 0);
      pages.rotation.x = 0.28;

      const seal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.036, 0),
        goldMat,
      );
      seal.scale.set(1, 0.45, 1);
      seal.position.set(0.01, 0.048, 0.01);
      seal.rotation.x = 0.28;

      propGroup.add(spine, cover, pages, seal);
      return null;
    }
    case 'mug': {
      const cup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.098, 0.088, 0.22, 10),
        woodMat,
      );
      cup.position.y = 0.06;

      const handle = new THREE.Mesh(
        new THREE.TorusGeometry(0.065, 0.016, 6, 10, Math.PI),
        darkWoodMat,
      );
      handle.rotation.z = -Math.PI / 2;
      handle.position.set(0.095, 0.06, 0);

      const rimTop = new THREE.Mesh(
        new THREE.TorusGeometry(0.096, 0.015, 6, 12),
        goldMat,
      );
      rimTop.rotation.x = Math.PI / 2;
      rimTop.position.y = 0.14;

      const rimBot = new THREE.Mesh(
        new THREE.TorusGeometry(0.089, 0.014, 6, 12),
        goldMat,
      );
      rimBot.rotation.x = Math.PI / 2;
      rimBot.position.y = -0.02;

      const foam = new THREE.Mesh(
        new THREE.SphereGeometry(0.088, 8, 7),
        clothMat,
      );
      foam.scale.set(1, 0.65, 1);
      foam.position.y = 0.175;

      propGroup.add(cup, handle, rimTop, rimBot, foam);
      return null;
    }
    case 'basket': {
      const basket = new THREE.Mesh(
        new THREE.CylinderGeometry(0.185, 0.13, 0.21, 10),
        woodMat,
      );
      basket.position.set(0, -0.05, 0.09);

      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(0.185, 0.018, 6, 14),
        darkWoodMat,
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.set(0, 0.055, 0.09);

      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(0.165, 0.015, 6, 14, Math.PI),
        darkWoodMat,
      );
      arch.position.set(0, 0.055, 0.09);

      const herbA = new THREE.Mesh(
        new THREE.SphereGeometry(0.12, 8, 6),
        getMat(0x22c55e, 0.8, 0.02),
      );
      herbA.scale.set(1.15, 0.65, 1.0);
      herbA.position.set(-0.04, 0.06, 0.09);

      const fruit = new THREE.Mesh(
        new THREE.SphereGeometry(0.065, 8, 6),
        getMat(0xef4444, 0.55, 0.05),
      );
      fruit.position.set(0.06, 0.08, 0.12);

      propGroup.add(basket, rim, arch, herbA, fruit);
      return null;
    }
    case 'bread': {
      const tray = new THREE.Mesh(
        new THREE.BoxGeometry(0.34, 0.036, 0.24),
        woodMat,
      );
      tray.position.z = 0.05;

      const loafMat = getMat(0xd97706, 0.74, 0.02);
      const loaf1 = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 7), loafMat);
      loaf1.scale.set(1.3, 0.62, 0.78);
      loaf1.position.set(-0.05, 0.055, 0.02);

      const loaf2 = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 7), loafMat);
      loaf2.scale.set(1.15, 0.62, 0.78);
      loaf2.position.set(0.06, 0.052, 0.09);

      propGroup.add(tray, loaf1, loaf2);
      return null;
    }
    case 'scroll': {
      const roll = new THREE.Mesh(
        new THREE.CylinderGeometry(0.048, 0.048, 0.3, 10),
        parchmentMat,
      );
      roll.rotation.z = Math.PI / 2;

      const endCapL = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.055, 0.024, 10),
        goldMat,
      );
      endCapL.rotation.z = Math.PI / 2;
      endCapL.position.x = -0.155;

      const endCapR = endCapL.clone();
      endCapR.position.x = 0.155;

      const ribbon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.053, 0.053, 0.046, 10),
        getMat(accentColor, 0.58, 0.1),
      );
      ribbon.rotation.z = Math.PI / 2;

      propGroup.add(roll, endCapL, endCapR, ribbon);
      return null;
    }
    case 'satchel': {
      const bag = new THREE.Mesh(
        new THREE.BoxGeometry(0.13, 0.22, 0.24),
        darkWoodMat,
      );
      bag.position.set(0.02, -0.06, 0.02);

      const flap = new THREE.Mesh(
        new THREE.BoxGeometry(0.145, 0.1, 0.245),
        woodMat,
      );
      flap.position.set(0.02, 0.01, 0.02);

      const clasp = new THREE.Mesh(
        new THREE.BoxGeometry(0.155, 0.045, 0.06),
        goldMat,
      );
      clasp.position.set(0.02, -0.025, 0.02);

      const letter = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.025, 0.18, 7),
        parchmentMat,
      );
      letter.rotation.x = 0.25;
      letter.position.set(0.02, 0.07, 0.08);

      propGroup.add(bag, flap, clasp, letter);
      return null;
    }
  }
}

export function createCityNpcMesh(
  visual: CityNpcVisualSpec,
  shadowTex: THREE.Texture,
): CityNpcRig {
  const g = getSharedGeometries();
  const group = new THREE.Group();
  group.userData.ppCategory = 'actor';

  const bodyGroup = new THREE.Group();
  const scale = visual.scale ?? 1.0;
  bodyGroup.scale.setScalar(scale);
  group.add(bodyGroup);

  const shadow = createContactShadow(shadowTex, 0.74 * scale);
  group.add(shadow);

  const tunicMat = getMat(visual.tunicColor, 0.78, 0.05);
  const tunicDoubleMat = getMat(
    visual.tunicColor,
    0.78,
    0.05,
    0x000000,
    0,
    THREE.DoubleSide,
  );
  const accentMat = getMat(visual.accentColor, 0.48, 0.22);
  const accentDoubleMat = getMat(
    visual.accentColor,
    0.66,
    0.1,
    0x000000,
    0,
    THREE.DoubleSide,
  );
  const pantsMat = getMat(visual.pantsColor, 0.8, 0.04);
  const skinMat = getMat(visual.skinColor, 0.62, 0.03);
  const hairMat = getMat(visual.hairColor, 0.82, 0.04);
  const bootMat = getMat(0x2d1e14, 0.68, 0.14);
  const soleMat = getMat(0x18181b, 0.9, 0.05);
  const leatherMat = getMat(0x4a2f1d, 0.72, 0.12);
  const metalMat = getMat(0xa3b3c6, 0.26, 0.84);
  const goldMat = getMat(0xf59e0b, 0.26, 0.82);
  const lashMat = getMat(0x0f172a, 0.35, 0.08);
  const scleraMat = getMat(0xf8fafc, 0.25, 0.02);
  const eyeSpec = getRoleEyeColor(visual.role);
  const irisMat = getMat(
    eyeSpec.color,
    0.18,
    0.1,
    eyeSpec.emissive,
    eyeSpec.intensity,
  );
  const glintMat = getMat(0xffffff, 0.1, 0.0, 0xffffff, 1.1);
  const mouthMat = getMat(0xb4695a, 0.68, 0.02);

  // 1. Hips root (y = 0.64 so boots touch y = 0 cleanly)
  const hipsGroup = new THREE.Group();
  hipsGroup.position.set(0, 0.64, 0);
  bodyGroup.add(hipsGroup);

  const buildLeg = (side: -1 | 1): [THREE.Group, THREE.Group] => {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.125, 0, 0);

    const thigh = new THREE.Mesh(g.thigh, pantsMat);
    thigh.position.y = -0.14;
    thigh.castShadow = true;

    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.29, 0);

    const shin = new THREE.Mesh(g.shin, pantsMat);
    shin.position.y = -0.09;

    const bootShaft = new THREE.Mesh(g.bootShaft, bootMat);
    bootShaft.position.y = -0.2;
    bootShaft.castShadow = true;

    const bootCuff = new THREE.Mesh(
      g.bootCuff,
      visual.role === 'guard' ? metalMat : leatherMat,
    );
    bootCuff.rotation.x = Math.PI / 2;
    bootCuff.position.y = -0.115;

    const bootFoot = new THREE.Mesh(g.bootFoot, bootMat);
    bootFoot.rotation.x = Math.PI / 2;
    bootFoot.position.set(0, -0.29, 0.045);
    bootFoot.castShadow = true;

    const bootToe = new THREE.Mesh(g.bootToe, bootMat);
    bootToe.scale.set(0.95, 0.72, 1.15);
    bootToe.position.set(0, -0.295, 0.115);

    const bootSole = new THREE.Mesh(g.bootSole, soleMat);
    bootSole.position.set(0, -0.332, 0.045);

    kneePivot.add(shin, bootShaft, bootCuff, bootFoot, bootToe, bootSole);
    legPivot.add(thigh, kneePivot);
    hipsGroup.add(legPivot);
    return [legPivot, kneePivot];
  };

  const [leftLegPivot, leftKneePivot] = buildLeg(-1);
  const [rightLegPivot, rightKneePivot] = buildLeg(1);

  // Robe skirt for robed roles
  let skirtGroup: THREE.Group | null = null;
  if (
    visual.role === 'mage' ||
    visual.role === 'priest' ||
    visual.role === 'scholar'
  ) {
    skirtGroup = new THREE.Group();
    skirtGroup.position.set(0, 0.09, 0);
    const skirt = new THREE.Mesh(g.skirt, tunicDoubleMat);
    skirt.scale.set(1.04, 1.0, 0.92);
    skirt.castShadow = true;
    const hem = new THREE.Mesh(g.skirtHem, goldMat);
    hem.scale.set(1.04, 0.92, 1.0);
    hem.rotation.x = Math.PI / 2;
    hem.position.y = -0.55;
    skirtGroup.add(skirt, hem);
    hipsGroup.add(skirtGroup);
  }

  // 2. Articulated Upper Body (waist pivot at y = 0.10 inside hipsGroup)
  const upperBodyGroup = new THREE.Group();
  upperBodyGroup.position.set(0, 0.1, 0);
  hipsGroup.add(upperBodyGroup);

  const isGuard = visual.role === 'guard';
  const torso = new THREE.Mesh(
    isGuard ? g.armorChest : g.torso,
    isGuard ? metalMat : tunicMat,
  );
  torso.scale.set(1.05, 1.0, 0.84);
  torso.castShadow = true;
  upperBodyGroup.add(torso);

  // Belt + buckle + pouch
  const belt = new THREE.Mesh(g.belt, leatherMat);
  belt.scale.set(1.04, 0.85, 1.0);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 0.025;
  const buckle = new THREE.Mesh(g.beltBuckle, goldMat);
  buckle.position.set(0, 0.025, 0.22);
  const pouch = new THREE.Mesh(g.beltPouch, leatherMat);
  pouch.position.set(-0.23, -0.02, 0.06);
  pouch.rotation.z = 0.15;
  upperBodyGroup.add(belt, buckle, pouch);

  // Apron (bib + curved skirt)
  if (visual.hasApron) {
    const apronMat =
      visual.role === 'blacksmith'
        ? getMat(0x5c3a21, 0.84, 0.06)
        : getMat(0xf8fafc, 0.78, 0.02, 0x000000, 0, THREE.DoubleSide);
    const apronBib = new THREE.Mesh(g.apronBib, apronMat);
    apronBib.position.set(0, 0.24, 0.225);
    const apronSkirt = new THREE.Mesh(g.apronSkirt, apronMat);
    apronSkirt.scale.set(1.04, 1.0, 0.88);
    apronSkirt.position.set(0, -0.14, 0.03);
    upperBodyGroup.add(apronBib, apronSkirt);
  }

  // Mantle / Shoulder Pauldrons
  if (isGuard) {
    [-1, 1].forEach((side) => {
      const pGroup = new THREE.Group();
      pGroup.position.set(side * 0.31, 0.45, 0);
      pGroup.rotation.z = side * -0.24;
      const plate = new THREE.Mesh(g.pauldron, metalMat);
      plate.scale.set(1.12, 0.85, 1.04);
      plate.castShadow = true;
      const rim = new THREE.Mesh(g.pauldronRim, goldMat);
      rim.rotation.x = Math.PI / 2;
      rim.scale.set(1.12, 1.04, 1.0);
      pGroup.add(plate, rim);
      upperBodyGroup.add(pGroup);
    });
  } else if (
    visual.role === 'mage' ||
    visual.role === 'priest' ||
    visual.role === 'noble' ||
    visual.role === 'scholar'
  ) {
    const mantle = new THREE.Mesh(g.mantle, accentMat);
    mantle.scale.set(1.05, 1.0, 0.86);
    mantle.position.y = 0.44;
    mantle.castShadow = true;
    const mTrim = new THREE.Mesh(g.mantleTrim, goldMat);
    mTrim.scale.set(1.05, 0.86, 1.0);
    mTrim.rotation.x = Math.PI / 2;
    mTrim.position.y = 0.345;
    upperBodyGroup.add(mantle, mTrim);
  }

  // Sculpted articulated Cape
  let capePivot: THREE.Group | null = null;
  if (visual.hasCape || isGuard) {
    capePivot = new THREE.Group();
    capePivot.position.set(0, 0.49, -0.15);
    const capeMesh = new THREE.Mesh(g.cape, accentDoubleMat);
    capeMesh.position.y = -0.45;
    capeMesh.castShadow = true;
    capePivot.add(capeMesh);
    upperBodyGroup.add(capePivot);
  }

  // 3. Articulated Head & Expressive Face (neck pivot at y = 0.54)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.54, 0);
  upperBodyGroup.add(headGroup);

  const neck = new THREE.Mesh(g.neck, skinMat);
  neck.position.y = 0.03;

  const head = new THREE.Mesh(g.head, skinMat);
  head.scale.set(0.97, 1.05, 0.96);
  head.position.y = 0.21;
  head.castShadow = true;

  const jaw = new THREE.Mesh(g.jaw, skinMat);
  jaw.scale.set(1.0, 0.76, 0.9);
  jaw.position.set(0, 0.11, 0.055);

  const nose = new THREE.Mesh(g.nose, skinMat);
  nose.rotation.x = Math.PI / 2.2;
  nose.position.set(0, 0.195, 0.215);

  const mouth = new THREE.Mesh(g.mouth, mouthMat);
  mouth.position.set(0, 0.128, 0.198);
  mouth.rotation.x = Math.PI * 0.92;
  mouth.rotation.z = Math.PI * 0.14;

  [-0.21, 0.21].forEach((ex) => {
    const ear = new THREE.Mesh(g.ear, skinMat);
    ear.scale.set(0.45, 1.05, 0.72);
    ear.position.set(ex, 0.2, 0.01);
    headGroup.add(ear);
  });

  // Layered Eyes + Eyelids for blinking
  const lids: THREE.Mesh[] = [];
  [-0.078, 0.078].forEach((ex, idx) => {
    const lash = new THREE.Mesh(g.eyeLash, lashMat);
    lash.scale.set(1.04, 1.15, 0.48);
    lash.position.set(ex, 0.22, 0.195);

    const sclera = new THREE.Mesh(g.eyeSclera, scleraMat);
    sclera.scale.set(1.0, 1.06, 0.45);
    sclera.position.set(ex, 0.218, 0.203);

    const iris = new THREE.Mesh(g.eyeIris, irisMat);
    iris.scale.set(0.95, 1.05, 0.48);
    iris.position.set(ex, 0.218, 0.209);

    const pupil = new THREE.Mesh(g.eyePupil, lashMat);
    pupil.scale.set(1.0, 1.0, 0.5);
    pupil.position.set(ex, 0.218, 0.214);

    const glint = new THREE.Mesh(g.eyeGlint, glintMat);
    glint.position.set(ex + 0.009, 0.227, 0.218);

    const lid = new THREE.Mesh(g.eyeLid, skinMat);
    lid.scale.set(1.08, 1.12, 0.56);
    lid.position.set(ex, 0.224, 0.198);
    lid.rotation.x = -Math.PI * 0.42; // Open by default, rotates toward 0.15 when blinking
    lids.push(lid);

    const brow = new THREE.Mesh(g.brow, hairMat);
    brow.position.set(ex, 0.272, 0.2);
    brow.rotation.z = idx === 0 ? -0.1 : 0.1;

    headGroup.add(lash, sclera, iris, pupil, glint, lid, brow);
  });

  headGroup.add(neck, head, jaw, nose, mouth);

  // Hair
  if (visual.hatStyle !== 'helm' && visual.hatStyle !== 'hood') {
    const hairCap = new THREE.Mesh(g.hairCap, hairMat);
    hairCap.position.set(0, 0.225, -0.01);
    headGroup.add(hairCap);

    [-0.185, 0.185].forEach((sx, idx) => {
      const lock = new THREE.Mesh(g.hairSideLock, hairMat);
      lock.position.set(sx, 0.2, 0.08);
      lock.rotation.x = Math.PI * 0.94;
      lock.rotation.z = idx === 0 ? 0.16 : -0.16;
      headGroup.add(lock);
    });

    if (visual.hairStyle === 'long') {
      const backHair = new THREE.Mesh(
        g.hairLongBack,
        getMat(visual.hairColor, 0.82, 0.04, 0x000000, 0, THREE.DoubleSide),
      );
      backHair.position.set(0, 0.08, -0.02);
      headGroup.add(backHair);
    } else if (visual.hairStyle === 'bun') {
      const bun = new THREE.Mesh(g.hairBun, hairMat);
      bun.position.set(0, 0.31, -0.21);
      const band = new THREE.Mesh(g.hairBunBand, accentMat);
      band.position.set(0, 0.3, -0.19);
      band.rotation.x = 0.45;
      headGroup.add(bun, band);
    }
  }

  if (visual.hasBeard) {
    const beard = new THREE.Mesh(g.beard, hairMat);
    beard.scale.set(1.02, 1.0, 0.82);
    beard.position.set(0, 0.06, 0.135);
    beard.rotation.x = Math.PI + 0.18;

    const mustache = new THREE.Mesh(g.mustache, hairMat);
    mustache.rotation.z = Math.PI / 2;
    mustache.position.set(0, 0.145, 0.205);
    headGroup.add(beard, mustache);
  }

  // Headgear
  switch (visual.hatStyle) {
    case 'helm': {
      const dome = new THREE.Mesh(g.helmDome, metalMat);
      dome.position.y = 0.25;
      const visor = new THREE.Mesh(g.helmVisor, metalMat);
      visor.position.set(0, 0.295, 0.16);
      visor.rotation.x = 0.18;
      const nasal = new THREE.Mesh(g.helmNasal, metalMat);
      nasal.position.set(0, 0.22, 0.23);
      const crest = new THREE.Mesh(g.helmCrest, accentMat);
      crest.rotation.y = Math.PI / 2;
      crest.position.set(0, 0.31, -0.02);
      headGroup.add(dome, visor, nasal, crest);
      break;
    }
    case 'wizard_hat': {
      const brim = new THREE.Mesh(g.wizBrim, tunicDoubleMat);
      brim.position.y = 0.35;
      const band = new THREE.Mesh(g.wizBand, leatherMat);
      band.position.y = 0.39;
      const cone = new THREE.Mesh(g.wizCone, accentMat);
      cone.position.y = 0.39;
      headGroup.add(brim, band, cone);
      break;
    }
    case 'hood': {
      const hood = new THREE.Mesh(g.hood, accentMat);
      hood.position.set(0, 0.37, -0.02);
      hood.rotation.x = -0.14;
      const rim = new THREE.Mesh(g.hoodRim, accentMat);
      rim.rotation.x = Math.PI / 2 + 0.18;
      rim.position.set(0, 0.18, 0.02);
      headGroup.add(hood, rim);
      break;
    }
    case 'baker_hat': {
      const whiteMat = getMat(0xf8fafc, 0.74, 0.02);
      const band = new THREE.Mesh(g.bakerBand, whiteMat);
      band.position.y = 0.37;
      const puff = new THREE.Mesh(g.bakerPuff, whiteMat);
      puff.scale.set(1.08, 0.82, 1.08);
      puff.position.y = 0.51;
      headGroup.add(band, puff);
      break;
    }
    case 'straw_hat': {
      const strawMat = getMat(0xfde68a, 0.84, 0.02, 0x000000, 0, THREE.DoubleSide);
      const brim = new THREE.Mesh(g.strawBrim, strawMat);
      brim.position.y = 0.35;
      const crown = new THREE.Mesh(g.strawCrown, strawMat);
      crown.position.y = 0.44;
      const band = new THREE.Mesh(g.strawBand, accentMat);
      band.position.y = 0.38;
      headGroup.add(brim, crown, band);
      break;
    }
    case 'merchant_cap': {
      const dome = new THREE.Mesh(g.capDome, accentMat);
      dome.position.set(0, 0.32, -0.01);
      dome.rotation.x = -0.1;
      const brim = new THREE.Mesh(g.capBrim, leatherMat);
      brim.rotation.x = Math.PI / 2 - 0.1;
      brim.position.set(0, 0.34, 0.01);
      headGroup.add(dome, brim);
      break;
    }
    case 'noble_hat': {
      const brim = new THREE.Mesh(g.nobleBrim, accentMat);
      brim.position.y = 0.37;
      const crown = new THREE.Mesh(g.nobleCrown, tunicMat);
      crown.position.y = 0.44;
      const feather = new THREE.Mesh(g.nobleFeather, goldMat);
      feather.position.set(0.18, 0.44, 0.02);
      headGroup.add(brim, crown, feather);
      break;
    }
    case 'circlet': {
      const circlet = new THREE.Mesh(g.circlet, goldMat);
      circlet.rotation.x = Math.PI / 2;
      circlet.position.y = 0.33;
      const gem = new THREE.Mesh(
        g.circletGem,
        getMat(visual.accentColor, 0.2, 0.3, visual.accentColor, 0.9),
      );
      gem.scale.set(0.85, 1.15, 0.6);
      gem.position.set(0, 0.34, 0.22);
      headGroup.add(circlet, gem);
      break;
    }
    case 'goggles': {
      const strap = new THREE.Mesh(g.goggleStrap, leatherMat);
      strap.rotation.x = Math.PI / 2;
      strap.position.y = 0.3;
      const lRim = new THREE.Mesh(g.goggleRim, goldMat);
      lRim.position.set(-0.075, 0.3, 0.21);
      const rRim = new THREE.Mesh(g.goggleRim, goldMat);
      rRim.position.set(0.075, 0.3, 0.21);
      const lensMat = getMat(0x38bdf8, 0.15, 0.3, 0x0ea5e9, 0.8);
      const lLens = new THREE.Mesh(g.goggleLens, lensMat);
      lLens.rotation.x = Math.PI / 2;
      lLens.position.set(-0.075, 0.3, 0.21);
      const rLens = new THREE.Mesh(g.goggleLens, lensMat);
      rLens.rotation.x = Math.PI / 2;
      rLens.position.set(0.075, 0.3, 0.21);
      headGroup.add(strap, lRim, rRim, lLens, rLens);
      break;
    }
    case 'none':
    default:
      break;
  }

  // 4. Articulated Arms with Elbows, Sleeves, Cuffs & Hands (pivot at y = 0.44 inside upperBodyGroup)
  const sleeveMat = isGuard ? metalMat : tunicMat;
  const forearmMat =
    visual.role === 'blacksmith' || visual.role === 'innkeeper'
      ? skinMat
      : sleeveMat;
  const isRobedSleeve =
    visual.role === 'mage' || visual.role === 'priest' || visual.role === 'scholar';

  const buildArm = (side: -1 | 1): [THREE.Group, THREE.Group] => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.31, 0.44, 0);

    const shoulderCap = new THREE.Mesh(g.shoulderCap, sleeveMat);
    const upperArm = new THREE.Mesh(g.upperArm, sleeveMat);
    upperArm.position.y = -0.115;
    upperArm.castShadow = true;

    const elbowPivot = new THREE.Group();
    elbowPivot.position.set(0, -0.23, 0);

    const forearm = new THREE.Mesh(
      isRobedSleeve ? g.sleeveBell : g.forearm,
      forearmMat,
    );
    forearm.position.y = -0.105;
    forearm.castShadow = true;

    const cuff = new THREE.Mesh(
      g.sleeveCuff,
      isRobedSleeve ? goldMat : leatherMat,
    );
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.205;

    const palm = new THREE.Mesh(g.handPalm, skinMat);
    palm.scale.set(0.85, 1.12, 0.72);
    palm.position.set(0, -0.245, 0.01);

    const thumb = new THREE.Mesh(g.handThumb, skinMat);
    thumb.position.set(-side * 0.032, -0.235, 0.035);
    thumb.rotation.z = side * 0.45;

    elbowPivot.add(forearm, cuff, palm, thumb);
    armPivot.add(shoulderCap, upperArm, elbowPivot);
    upperBodyGroup.add(armPivot);
    return [armPivot, elbowPivot];
  };

  const [leftArmPivot, leftElbowPivot] = buildArm(-1);
  const [rightArmPivot, rightElbowPivot] = buildArm(1);

  const propGroup = new THREE.Group();
  propGroup.position.set(0, -0.25, 0.04);
  const propAnimTarget = attachProp(
    propGroup,
    visual.propKind,
    visual.accentColor,
  );
  rightElbowPivot.add(propGroup);

  return {
    group,
    bodyGroup,
    hipsGroup,
    upperBodyGroup,
    headGroup,
    leftLid: lids[0],
    rightLid: lids[1],
    leftLegPivot,
    rightLegPivot,
    leftKneePivot,
    rightKneePivot,
    leftArmPivot,
    rightArmPivot,
    leftElbowPivot,
    rightElbowPivot,
    capePivot,
    skirtGroup,
    propGroup,
    propAnimTarget,
  };
}

export const CITY_NPC_SPECS: ReadonlyArray<CityNpcSpawnSpec> = [
  // === NPCs PARADOS (17) ===
  {
    id: 'city_gate_guard_w',
    mode: 'stationary',
    x: -3.8,
    z: -195.8,
    yaw: 0.14,
    idleStyle: 'guard',
    phase: 0.2,
    visual: {
      role: 'guard',
      tunicColor: 0x1d4ed8,
      accentColor: 0x1e40af,
      pantsColor: 0x334155,
      skinColor: 0xf1c27d,
      hairColor: 0x3f2e21,
      hatStyle: 'helm',
      hairStyle: 'short',
      propKind: 'halberd',
      scale: 1.04,
    },
  },
  {
    id: 'city_gate_guard_e',
    mode: 'stationary',
    x: 3.8,
    z: -195.8,
    yaw: -0.14,
    idleStyle: 'guard',
    phase: 1.4,
    visual: {
      role: 'guard',
      tunicColor: 0x1d4ed8,
      accentColor: 0x1e40af,
      pantsColor: 0x334155,
      skinColor: 0xe0ac69,
      hairColor: 0x292524,
      hatStyle: 'helm',
      hairStyle: 'short',
      propKind: 'halberd',
      scale: 1.04,
    },
  },
  {
    id: 'city_blacksmith',
    mode: 'stationary',
    x: -14.3,
    z: -207.2,
    yaw: Math.PI,
    idleStyle: 'hammer',
    phase: 0.5,
    visual: {
      role: 'blacksmith',
      tunicColor: 0x7c2d12,
      accentColor: 0xb45309,
      pantsColor: 0x292524,
      skinColor: 0xd99b66,
      hairColor: 0x27272a,
      hatStyle: 'none',
      hairStyle: 'short',
      hasApron: true,
      hasBeard: true,
      propKind: 'hammer',
      scale: 1.05,
    },
  },
  {
    id: 'city_baker',
    mode: 'stationary',
    x: -29.2,
    z: -207.2,
    yaw: Math.PI,
    idleStyle: 'tend',
    phase: 1.1,
    visual: {
      role: 'baker',
      tunicColor: 0xfef3c7,
      accentColor: 0xd97706,
      pantsColor: 0x78350f,
      skinColor: 0xf5cfa0,
      hairColor: 0x92400e,
      hatStyle: 'baker_hat',
      hairStyle: 'bun',
      hasApron: true,
      propKind: 'bread',
      scale: 0.96,
    },
  },
  {
    id: 'city_innkeeper',
    mode: 'stationary',
    x: 17.2,
    z: -207.2,
    yaw: Math.PI,
    idleStyle: 'toast',
    phase: 2.0,
    visual: {
      role: 'innkeeper',
      tunicColor: 0x9a3412,
      accentColor: 0xf59e0b,
      pantsColor: 0x3f2e21,
      skinColor: 0xf1c27d,
      hairColor: 0x7c2d12,
      hatStyle: 'none',
      hairStyle: 'short',
      hasApron: true,
      hasBeard: true,
      propKind: 'mug',
      scale: 1.02,
    },
  },
  {
    id: 'city_artisan',
    mode: 'stationary',
    x: 26.8,
    z: -207.2,
    yaw: Math.PI,
    idleStyle: 'hammer',
    phase: 2.7,
    visual: {
      role: 'artisan',
      tunicColor: 0x0f766e,
      accentColor: 0x92400e,
      pantsColor: 0x451a03,
      skinColor: 0xe0ac69,
      hairColor: 0x451a03,
      hatStyle: 'merchant_cap',
      hairStyle: 'short',
      hasApron: true,
      propKind: 'hammer',
      scale: 0.99,
    },
  },
  {
    id: 'city_stall_fruit_vendor',
    mode: 'stationary',
    x: -9.3,
    z: -212.8,
    yaw: Math.PI * 0.34,
    idleStyle: 'wave',
    phase: 0.8,
    visual: {
      role: 'merchant',
      tunicColor: 0xdc2626,
      accentColor: 0xfbbf24,
      pantsColor: 0x44403c,
      skinColor: 0xf1c27d,
      hairColor: 0x1c1917,
      hatStyle: 'straw_hat',
      hairStyle: 'long',
      hasApron: true,
      propKind: 'basket',
      scale: 0.95,
    },
  },
  {
    id: 'city_stall_potion_vendor',
    mode: 'stationary',
    x: 9.3,
    z: -212.8,
    yaw: -Math.PI * 0.34,
    idleStyle: 'brew',
    phase: 1.9,
    visual: {
      role: 'merchant',
      tunicColor: 0x2563eb,
      accentColor: 0x38bdf8,
      pantsColor: 0x1e293b,
      skinColor: 0xf5cfa0,
      hairColor: 0x78350f,
      hatStyle: 'merchant_cap',
      hairStyle: 'short',
      propKind: 'flask',
      scale: 0.98,
    },
  },
  {
    id: 'city_stall_fabric_vendor',
    mode: 'stationary',
    x: -10.1,
    z: -225.0,
    yaw: Math.PI * 0.5,
    idleStyle: 'wave',
    phase: 3.1,
    visual: {
      role: 'merchant',
      tunicColor: 0x7c3aed,
      accentColor: 0xfde047,
      pantsColor: 0x312e81,
      skinColor: 0xc68642,
      hairColor: 0x1c1917,
      hatStyle: 'none',
      hairStyle: 'bun',
      hasApron: true,
      propKind: 'none',
      scale: 0.96,
    },
  },
  {
    id: 'city_stall_weapon_vendor',
    mode: 'stationary',
    x: 10.1,
    z: -225.0,
    yaw: -Math.PI * 0.5,
    idleStyle: 'guard',
    phase: 2.3,
    visual: {
      role: 'blacksmith',
      tunicColor: 0x991b1b,
      accentColor: 0x64748b,
      pantsColor: 0x1f2937,
      skinColor: 0xe0ac69,
      hairColor: 0x451a03,
      hatStyle: 'none',
      hairStyle: 'short',
      hasBeard: true,
      propKind: 'hammer',
      scale: 1.02,
    },
  },
  {
    id: 'city_alchemist_master',
    mode: 'stationary',
    x: 18.2,
    z: -219.2,
    yaw: -Math.PI * 0.52,
    idleStyle: 'brew',
    phase: 0.9,
    visual: {
      role: 'alchemist',
      tunicColor: 0x115e59,
      accentColor: 0x34d399,
      pantsColor: 0x1e293b,
      skinColor: 0xf5cfa0,
      hairColor: 0xb45309,
      hatStyle: 'goggles',
      hairStyle: 'bun',
      hasApron: true,
      propKind: 'flask',
      scale: 0.97,
    },
  },
  {
    id: 'city_market_hall_clerk',
    mode: 'stationary',
    x: -18.0,
    z: -222.8,
    yaw: Math.PI * 0.52,
    idleStyle: 'tend',
    phase: 1.6,
    visual: {
      role: 'merchant',
      tunicColor: 0xb45309,
      accentColor: 0xfef3c7,
      pantsColor: 0x451a03,
      skinColor: 0xf1c27d,
      hairColor: 0x57534e,
      hatStyle: 'merchant_cap',
      hairStyle: 'short',
      hasBeard: true,
      propKind: 'scroll',
      scale: 1.0,
    },
  },
  {
    id: 'city_herbalist_keeper',
    mode: 'stationary',
    x: 18.4,
    z: -228.7,
    yaw: -Math.PI * 0.5,
    idleStyle: 'tend',
    phase: 2.5,
    visual: {
      role: 'herbalist',
      tunicColor: 0x15803d,
      accentColor: 0x86efac,
      pantsColor: 0x3f2e21,
      skinColor: 0xe0ac69,
      hairColor: 0x422006,
      hatStyle: 'straw_hat',
      hairStyle: 'long',
      hasApron: true,
      propKind: 'basket',
      scale: 0.95,
    },
  },
  {
    id: 'city_librarian',
    mode: 'stationary',
    x: -16.1,
    z: -251.5,
    yaw: Math.PI * 0.48,
    idleStyle: 'read',
    phase: 0.3,
    visual: {
      role: 'scholar',
      tunicColor: 0x1e3a8a,
      accentColor: 0xf59e0b,
      pantsColor: 0x1e293b,
      skinColor: 0xf5cfa0,
      hairColor: 0x94a3b8,
      hatStyle: 'circlet',
      hairStyle: 'bun',
      propKind: 'book',
      scale: 0.96,
    },
  },
  {
    id: 'city_archmage',
    mode: 'stationary',
    x: 16.4,
    z: -251.7,
    yaw: -Math.PI * 0.48,
    idleStyle: 'channel',
    phase: 1.2,
    visual: {
      role: 'mage',
      tunicColor: 0x312e81,
      accentColor: 0x38bdf8,
      pantsColor: 0x1e1b4b,
      skinColor: 0xf1c27d,
      hairColor: 0xe2e8f0,
      hatStyle: 'wizard_hat',
      hairStyle: 'short',
      hasCape: true,
      hasBeard: true,
      propKind: 'staff',
      scale: 1.01,
    },
  },
  {
    id: 'city_temple_priestess',
    mode: 'stationary',
    x: -16.7,
    z: -268.8,
    yaw: 0.1,
    idleStyle: 'pray',
    phase: 0.7,
    visual: {
      role: 'priest',
      tunicColor: 0xf8fafc,
      accentColor: 0xf59e0b,
      pantsColor: 0xe2e8f0,
      skinColor: 0xf5cfa0,
      hairColor: 0xd97706,
      hatStyle: 'circlet',
      hairStyle: 'long',
      hasCape: true,
      propKind: 'book',
      scale: 0.97,
    },
  },
  {
    id: 'city_guild_captain',
    mode: 'stationary',
    x: 16.7,
    z: -268.8,
    yaw: -0.1,
    idleStyle: 'guard',
    phase: 2.9,
    visual: {
      role: 'guard',
      tunicColor: 0x991b1b,
      accentColor: 0xb91c1c,
      pantsColor: 0x1e293b,
      skinColor: 0xc68642,
      hairColor: 0x1c1917,
      hatStyle: 'helm',
      hairStyle: 'short',
      hasCape: true,
      propKind: 'halberd',
      scale: 1.05,
    },
  },
  {
    id: 'city_fountain_chat_a',
    mode: 'stationary',
    x: -4.4,
    z: -223.4,
    yaw: 0.58,
    idleStyle: 'chat',
    phase: 0.4,
    visual: {
      role: 'townsfolk',
      tunicColor: 0x0284c7,
      accentColor: 0xfef3c7,
      pantsColor: 0x334155,
      skinColor: 0xf1c27d,
      hairColor: 0x78350f,
      hatStyle: 'none',
      hairStyle: 'long',
      propKind: 'basket',
      scale: 0.95,
    },
  },
  {
    id: 'city_fountain_chat_b',
    mode: 'stationary',
    x: -3.5,
    z: -222.0,
    yaw: -2.56,
    idleStyle: 'chat',
    phase: 1.9,
    visual: {
      role: 'noble',
      tunicColor: 0x6d28d9,
      accentColor: 0xf59e0b,
      pantsColor: 0x1e1b4b,
      skinColor: 0xf5cfa0,
      hairColor: 0x292524,
      hatStyle: 'noble_hat',
      hairStyle: 'short',
      hasCape: true,
      propKind: 'none',
      scale: 1.0,
    },
  },

  // === NPCs ANDANDO (10) ===
  {
    id: 'walk_avenue_patrol',
    mode: 'walk',
    x: -2.8,
    z: -199.0,
    yaw: Math.PI,
    idleStyle: 'guard',
    speed: 2.05,
    pauseDuration: 1.6,
    phase: 0.0,
    waypoints: [
      [-2.8, -199.0],
      [-2.8, -219.2],
      [2.8, -219.2],
      [2.8, -199.0],
    ],
    visual: {
      role: 'guard',
      tunicColor: 0x1d4ed8,
      accentColor: 0x2563eb,
      pantsColor: 0x334155,
      skinColor: 0xf1c27d,
      hairColor: 0x292524,
      hatStyle: 'helm',
      hairStyle: 'short',
      propKind: 'halberd',
      scale: 1.03,
    },
  },
  {
    id: 'walk_royal_square_patrol',
    mode: 'walk',
    x: -5.6,
    z: -250.5,
    yaw: Math.PI / 2,
    idleStyle: 'guard',
    speed: 1.9,
    pauseDuration: 1.4,
    phase: 1.1,
    waypoints: [
      [-5.6, -250.5],
      [5.6, -250.5],
      [5.6, -261.5],
      [-5.6, -261.5],
    ],
    visual: {
      role: 'guard',
      tunicColor: 0x1e40af,
      accentColor: 0xf59e0b,
      pantsColor: 0x1e293b,
      skinColor: 0xe0ac69,
      hairColor: 0x1c1917,
      hatStyle: 'helm',
      hairStyle: 'short',
      propKind: 'halberd',
      scale: 1.04,
    },
  },
  {
    id: 'walk_fountain_stroller',
    mode: 'walk',
    x: 0.0,
    z: -219.8,
    yaw: Math.PI * 0.7,
    idleStyle: 'tend',
    speed: 1.65,
    pauseDuration: 0.35,
    phase: 2.2,
    waypoints: [
      [0.0, -219.8],
      [3.7, -221.3],
      [5.2, -225.0],
      [3.7, -228.7],
      [0.0, -230.2],
      [-3.7, -228.7],
      [-5.2, -225.0],
      [-3.7, -221.3],
    ],
    visual: {
      role: 'townsfolk',
      tunicColor: 0x059669,
      accentColor: 0xfde68a,
      pantsColor: 0x44403c,
      skinColor: 0xf5cfa0,
      hairColor: 0x92400e,
      hatStyle: 'none',
      hairStyle: 'long',
      propKind: 'basket',
      scale: 0.94,
    },
  },
  {
    id: 'walk_royal_courier',
    mode: 'walk',
    x: 1.8,
    z: -198.0,
    yaw: Math.PI,
    idleStyle: 'tend',
    speed: 2.7,
    pauseDuration: 1.0,
    phase: 0.6,
    waypoints: [
      [1.8, -198.0],
      [4.5, -221.5],
      [4.5, -228.5],
      [1.8, -248.5],
      [-1.8, -248.5],
      [4.1, -228.5],
      [4.1, -221.5],
    ],
    visual: {
      role: 'townsfolk',
      tunicColor: 0x0369a1,
      accentColor: 0xfbbf24,
      pantsColor: 0x1e293b,
      skinColor: 0xe0ac69,
      hairColor: 0x451a03,
      hatStyle: 'merchant_cap',
      hairStyle: 'short',
      propKind: 'satchel',
      scale: 0.97,
    },
  },
  {
    id: 'walk_market_merchant',
    mode: 'walk',
    x: -15.4,
    z: -225.0,
    yaw: Math.PI,
    idleStyle: 'tend',
    speed: 1.7,
    pauseDuration: 2.1,
    phase: 1.5,
    waypoints: [
      [-15.4, -225.0],
      [-15.4, -217.5],
      [-8.2, -217.5],
      [-8.2, -233.0],
      [-15.4, -233.0],
    ],
    visual: {
      role: 'merchant',
      tunicColor: 0xc2410c,
      accentColor: 0xfef3c7,
      pantsColor: 0x451a03,
      skinColor: 0xf1c27d,
      hairColor: 0x57534e,
      hatStyle: 'straw_hat',
      hairStyle: 'short',
      hasApron: true,
      propKind: 'bread',
      scale: 0.98,
    },
  },
  {
    id: 'walk_mage_apprentice',
    mode: 'walk',
    x: 15.4,
    z: -248.0,
    yaw: 0,
    idleStyle: 'read',
    speed: 1.85,
    pauseDuration: 1.8,
    phase: 2.8,
    waypoints: [
      [15.4, -248.0],
      [15.4, -241.0],
      [-15.4, -241.0],
      [-15.4, -248.0],
      [-15.4, -241.0],
      [15.4, -241.0],
    ],
    visual: {
      role: 'mage',
      tunicColor: 0x4338ca,
      accentColor: 0xa855f7,
      pantsColor: 0x1e1b4b,
      skinColor: 0xf5cfa0,
      hairColor: 0x1e293b,
      hatStyle: 'hood',
      hairStyle: 'short',
      propKind: 'staff',
      scale: 0.95,
    },
  },
  {
    id: 'walk_herbalist_gatherer',
    mode: 'walk',
    x: 16.2,
    z: -230.5,
    yaw: 0,
    idleStyle: 'tend',
    speed: 1.65,
    pauseDuration: 2.0,
    phase: 0.9,
    waypoints: [
      [16.2, -230.5],
      [16.2, -220.0],
      [16.2, -209.5],
      [26.5, -209.5],
      [16.2, -209.5],
      [16.2, -220.0],
    ],
    visual: {
      role: 'herbalist',
      tunicColor: 0x0d9488,
      accentColor: 0x34d399,
      pantsColor: 0x3f2e21,
      skinColor: 0xc68642,
      hairColor: 0x27272a,
      hatStyle: 'goggles',
      hairStyle: 'bun',
      hasApron: true,
      propKind: 'flask',
      scale: 0.96,
    },
  },
  {
    id: 'walk_west_noble',
    mode: 'walk',
    x: -35.4,
    z: -209.5,
    yaw: Math.PI / 2,
    idleStyle: 'chat',
    speed: 1.55,
    pauseDuration: 2.0,
    phase: 3.4,
    waypoints: [
      [-35.4, -209.5],
      [-15.5, -209.5],
      [-35.4, -209.5],
      [-35.4, -223.5],
      [-35.4, -240.0],
      [-35.4, -256.0],
      [-35.4, -271.5],
      [-35.4, -240.0],
    ],
    visual: {
      role: 'noble',
      tunicColor: 0xbe123c,
      accentColor: 0xf59e0b,
      pantsColor: 0x1e293b,
      skinColor: 0xf5cfa0,
      hairColor: 0x78350f,
      hatStyle: 'noble_hat',
      hairStyle: 'long',
      hasCape: true,
      propKind: 'scroll',
      scale: 1.0,
    },
  },
  {
    id: 'walk_astronomer',
    mode: 'walk',
    x: 0.0,
    z: -269.0,
    yaw: 0,
    idleStyle: 'read',
    speed: 1.65,
    pauseDuration: 2.2,
    phase: 1.7,
    waypoints: [
      [0.0, -269.0],
      [-15.0, -264.5],
      [-15.0, -261.5],
      [15.0, -261.5],
      [35.4, -261.5],
      [35.4, -223.5],
      [35.4, -261.5],
      [15.0, -264.5],
    ],
    visual: {
      role: 'scholar',
      tunicColor: 0x1d4ed8,
      accentColor: 0x38bdf8,
      pantsColor: 0x0f172a,
      skinColor: 0xe0ac69,
      hairColor: 0xcbd5e1,
      hatStyle: 'circlet',
      hairStyle: 'short',
      hasBeard: true,
      propKind: 'book',
      scale: 0.99,
    },
  },
  {
    id: 'walk_plaza_citizen',
    mode: 'walk',
    x: 8.2,
    z: -217.8,
    yaw: Math.PI,
    idleStyle: 'wave',
    speed: 1.75,
    pauseDuration: 1.5,
    phase: 2.4,
    waypoints: [
      [8.2, -217.8],
      [8.2, -233.0],
      [-8.2, -233.0],
      [-8.2, -217.8],
    ],
    visual: {
      role: 'townsfolk',
      tunicColor: 0xd97706,
      accentColor: 0xfef3c7,
      pantsColor: 0x57534e,
      skinColor: 0xf1c27d,
      hairColor: 0x451a03,
      hatStyle: 'none',
      hairStyle: 'bun',
      hasApron: true,
      propKind: 'basket',
      scale: 0.95,
    },
  },
];

function wrapAngle(a: number): number {
  let d = a % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function dampAngle(
  current: number,
  target: number,
  lambda: number,
  dt: number,
): number {
  const diff = wrapAngle(target - current);
  return current + diff * (1 - Math.exp(-lambda * dt));
}

export function spawnCityNpcs(
  parent: THREE.Object3D,
  shadowTex: THREE.Texture,
  resolveHomeBuildingId?: (npcId: string) => string,
): CityNpcActor[] {
  const actors: CityNpcActor[] = [];
  for (const spec of CITY_NPC_SPECS) {
    const rig = createCityNpcMesh(spec.visual, shadowTex);
    rig.group.position.set(spec.x, 0, spec.z);
    rig.group.rotation.y = spec.yaw;
    parent.add(rig.group);
    actors.push({
      spec,
      rig,
      x: spec.x,
      z: spec.z,
      yaw: spec.yaw,
      waypointIdx: spec.waypoints && spec.waypoints.length > 1 ? 1 : 0,
      pauseTimer: 0,
      walkCycle: spec.phase * 2.1,
      moving: spec.mode === 'walk',
      walkBlend: spec.mode === 'walk' ? 1 : 0,
      lookYaw: 0,
      lookPitch: 0,
      blinkTimer: 1.5 + (spec.phase % 3.5),
      blinkDur: 0,
      homeBuildingId: resolveHomeBuildingId ? resolveHomeBuildingId(spec.id) : '',
      isNightWatch: NIGHT_WATCH_CITY_NPC_IDS.has(spec.id),
      atHomeInside: false,
      accompaniedInside: false,
      nightCommuteTimer: 0,
    });
  }
  return actors;
}

interface PoseTargets {
  hipsY: number;
  hipsYaw: number;
  hipsRoll: number;
  torsoPitch: number;
  torsoYaw: number;
  torsoRoll: number;
  headPitch: number;
  headYaw: number;
  headRoll: number;
  lLegPitch: number;
  rLegPitch: number;
  lKneePitch: number;
  rKneePitch: number;
  lArmPitch: number;
  lArmYaw: number;
  lArmRoll: number;
  lElbowPitch: number;
  rArmPitch: number;
  rArmYaw: number;
  rArmRoll: number;
  rElbowPitch: number;
  capePitch: number;
  capeRoll: number;
  skirtPitch: number;
  skirtRoll: number;
}

function computeIdlePose(
  actor: CityNpcActor,
  elapsed: number,
  out: PoseTargets,
): void {
  const { spec } = actor;
  const t = elapsed + spec.phase;
  const breath = Math.sin(t * 2.15);
  const weightShift = Math.sin(t * 0.72);

  out.hipsY = 0.64 + breath * 0.012;
  out.hipsYaw = weightShift * 0.04;
  out.hipsRoll = weightShift * 0.025;
  out.torsoPitch = breath * 0.018;
  out.torsoYaw = -weightShift * 0.03;
  out.torsoRoll = -weightShift * 0.015;
  out.headPitch = 0;
  out.headYaw = 0;
  out.headRoll = 0;
  out.lLegPitch = -weightShift * 0.04;
  out.rLegPitch = weightShift * 0.04;
  out.lKneePitch = Math.max(0, weightShift) * 0.08;
  out.rKneePitch = Math.max(0, -weightShift) * 0.08;
  out.lArmPitch = -0.1 + breath * 0.03;
  out.lArmYaw = 0;
  out.lArmRoll = -0.08;
  out.lElbowPitch = -0.26;
  out.rArmPitch = -0.14 + breath * 0.03;
  out.rArmYaw = 0;
  out.rArmRoll = 0.08;
  out.rElbowPitch = -0.3;
  out.capePitch = 0.1 + Math.sin(t * 1.8) * 0.025;
  out.capeRoll = Math.cos(t * 1.3) * 0.02;
  out.skirtPitch = 0.01;
  out.skirtRoll = weightShift * 0.015;

  switch (spec.idleStyle) {
    case 'guard': {
      const scan = Math.sin(t * 0.55) * 0.24 + Math.sin(t * 1.1) * 0.06;
      out.headPitch = -0.02 + Math.sin(t * 0.9) * 0.025;
      out.headYaw = scan;
      out.lArmPitch = -0.08 + breath * 0.02;
      out.lArmRoll = -0.06;
      out.lElbowPitch = -0.22;
      out.rArmPitch = -0.44 + breath * 0.015;
      out.rArmRoll = 0.08;
      out.rElbowPitch = -0.42;
      break;
    }
    case 'hammer': {
      // Multi-phase forging cycle: wind up -> strike -> anvil bounce -> inspect
      const cycle = (t * 0.85) % 1;
      let swing = 0;
      let elbow = -0.5;
      let recoil = 0;
      if (cycle < 0.28) {
        const u = cycle / 0.28;
        const ease = Math.sin((u * Math.PI) / 2);
        swing = -0.35 - ease * 0.92;
        elbow = -0.55 - ease * 0.55;
        recoil = -0.04 * ease;
      } else if (cycle < 0.44) {
        const u = (cycle - 0.28) / 0.16;
        const snap = u * u;
        swing = -1.27 + snap * 1.15;
        elbow = -1.1 + snap * 0.82;
        recoil = 0.09 * snap;
      } else if (cycle < 0.6) {
        const u = (cycle - 0.44) / 0.16;
        const bounce = Math.sin(u * Math.PI);
        swing = -0.12 - bounce * 0.18;
        elbow = -0.28 - bounce * 0.18;
        recoil = 0.09 * (1 - u);
      } else {
        const u = (cycle - 0.6) / 0.4;
        const settle = Math.sin(u * Math.PI);
        swing = -0.12 - 0.23 * u;
        elbow = -0.28 - 0.27 * u;
        recoil = -0.02 * settle;
      }
      out.hipsY = 0.64 - Math.max(0, recoil) * 0.14;
      out.torsoPitch = 0.08 + recoil;
      out.torsoYaw = -swing * 0.08;
      out.headPitch = 0.18 + recoil * 0.6;
      out.headYaw = Math.sin(t * 1.1) * 0.05;
      out.lLegPitch = -0.08;
      out.lKneePitch = 0.16 + Math.max(0, recoil) * 0.2;
      out.rLegPitch = 0.06;
      out.rKneePitch = 0.08;
      out.lArmPitch = -0.38;
      out.lArmYaw = 0.14;
      out.lArmRoll = -0.08;
      out.lElbowPitch = -0.68;
      out.rArmPitch = swing;
      out.rArmRoll = 0.08;
      out.rElbowPitch = elbow;
      break;
    }
    case 'brew': {
      const swirlA = Math.sin(t * 3.0);
      const swirlB = Math.cos(t * 3.0);
      out.torsoPitch = 0.05 + breath * 0.015;
      out.torsoYaw = swirlA * 0.04;
      out.headPitch = 0.14 + Math.sin(t * 1.5) * 0.04;
      out.headYaw = swirlA * 0.1;
      out.headRoll = swirlB * 0.05;
      out.lArmPitch = -0.44 + swirlB * 0.1;
      out.lArmYaw = 0.18;
      out.lArmRoll = -0.1;
      out.lElbowPitch = -0.74 + swirlA * 0.12;
      out.rArmPitch = -0.52 + swirlA * 0.12;
      out.rArmYaw = -0.12 + swirlB * 0.12;
      out.rArmRoll = 0.14;
      out.rElbowPitch = -0.86 + swirlB * 0.14;
      break;
    }
    case 'read': {
      const scan = Math.sin(t * 1.4) * 0.08;
      const pageTurn = Math.max(0, Math.sin(t * 0.55 - 1.2));
      out.torsoPitch = 0.05 + breath * 0.014;
      out.headPitch = 0.24 + Math.sin(t * 1.9) * 0.03;
      out.headYaw = scan;
      out.headRoll = Math.sin(t * 0.8) * 0.03;
      out.lArmPitch = -0.46 - pageTurn * 0.12;
      out.lArmYaw = 0.22;
      out.lArmRoll = -0.08;
      out.lElbowPitch = -0.78 - pageTurn * 0.22;
      out.rArmPitch = -0.52 + breath * 0.02;
      out.rArmYaw = -0.18;
      out.rArmRoll = 0.08;
      out.rElbowPitch = -0.82;
      break;
    }
    case 'channel': {
      const pulse = Math.sin(t * 2.4);
      const weave = Math.cos(t * 1.9);
      out.hipsY = 0.655 + pulse * 0.02;
      out.torsoPitch = -0.02 + pulse * 0.025;
      out.torsoYaw = weave * 0.05;
      out.headPitch = -0.04 + pulse * 0.035;
      out.headYaw = Math.sin(t * 0.9) * 0.12;
      out.lArmPitch = -0.42 + pulse * 0.16;
      out.lArmYaw = 0.18 + weave * 0.12;
      out.lArmRoll = -0.2 - pulse * 0.06;
      out.lElbowPitch = -0.58 + weave * 0.14;
      out.rArmPitch = -0.58 + pulse * 0.08;
      out.rArmYaw = -0.08;
      out.rArmRoll = 0.14;
      out.rElbowPitch = -0.52 + pulse * 0.08;
      out.capePitch = 0.14 + pulse * 0.04;
      break;
    }
    case 'pray': {
      const bow = Math.sin(t * 1.25) * 0.035;
      out.torsoPitch = 0.06 + bow;
      out.headPitch = 0.22 + bow * 1.2;
      out.lArmPitch = -0.55;
      out.lArmYaw = 0.34;
      out.lArmRoll = -0.06;
      out.lElbowPitch = -0.86;
      out.rArmPitch = -0.55;
      out.rArmYaw = -0.34;
      out.rArmRoll = 0.06;
      out.rElbowPitch = -0.86;
      break;
    }
    case 'toast': {
      const raiseCycle = Math.max(0, Math.sin(t * 1.35));
      const raise = Math.pow(raiseCycle, 1.4);
      out.torsoPitch = -0.02 + raise * 0.03;
      out.torsoYaw = Math.sin(t * 0.9) * 0.06;
      out.headPitch = -0.04 - raise * 0.05;
      out.headYaw = Math.sin(t * 1.1) * 0.16;
      out.headRoll = Math.sin(t * 1.8) * 0.04;
      out.lArmPitch = -0.2 + breath * 0.05;
      out.lArmRoll = -0.14;
      out.lElbowPitch = -0.45 + breath * 0.08;
      out.rArmPitch = -0.42 - raise * 0.48;
      out.rArmRoll = 0.14 + raise * 0.08;
      out.rElbowPitch = -0.68 - raise * 0.26;
      break;
    }
    case 'wave': {
      const windowWave = Math.max(0, Math.sin(t * 0.72));
      const active = THREE.MathUtils.smoothstep(windowWave, 0.28, 0.55);
      const flutter = Math.sin(t * 7.8) * 0.26 * active;
      out.torsoYaw = Math.sin(t * 1.1) * 0.05;
      out.headYaw = Math.sin(t * 1.4) * 0.18;
      out.headRoll = Math.sin(t * 1.9) * 0.04;
      out.lArmPitch = THREE.MathUtils.lerp(-0.14, -1.25, active);
      out.lArmRoll = THREE.MathUtils.lerp(-0.08, -0.38, active) - flutter * 0.65;
      out.lElbowPitch = THREE.MathUtils.lerp(-0.28, -0.95 + flutter, active);
      out.rArmPitch = -0.28 + breath * 0.04;
      out.rArmRoll = 0.1;
      out.rElbowPitch = -0.52;
      break;
    }
    case 'chat': {
      const gA = Math.sin(t * 3.2);
      const gB = Math.cos(t * 2.4);
      out.torsoYaw = Math.sin(t * 1.3) * 0.08;
      out.headPitch = 0.04 + Math.sin(t * 4.6) * 0.06;
      out.headYaw = Math.sin(t * 1.8) * 0.12;
      out.headRoll = gB * 0.06;
      out.lArmPitch = -0.38 + gA * 0.2;
      out.lArmYaw = 0.16;
      out.lArmRoll = -0.14 - gB * 0.06;
      out.lElbowPitch = -0.78 + gA * 0.22;
      out.rArmPitch = -0.28 - gB * 0.16;
      out.rArmYaw = -0.1;
      out.rArmRoll = 0.12;
      out.rElbowPitch = -0.68 - gA * 0.18;
      break;
    }
    case 'tend':
    default: {
      out.torsoPitch = 0.04 + breath * 0.015;
      out.headPitch = 0.08 + Math.sin(t * 1.5) * 0.05;
      out.headYaw = Math.sin(t * 0.95) * 0.18;
      out.lArmPitch = -0.28 + Math.sin(t * 2.1) * 0.08;
      out.lArmYaw = 0.1;
      out.lArmRoll = -0.08;
      out.lElbowPitch = -0.55 + Math.cos(t * 2.1) * 0.1;
      out.rArmPitch = -0.44 + Math.cos(t * 2.1) * 0.07;
      out.rArmYaw = -0.12;
      out.rArmRoll = 0.08;
      out.rElbowPitch = -0.68;
      break;
    }
  }
}

function computeWalkPose(
  actor: CityNpcActor,
  elapsed: number,
  out: PoseTargets,
): void {
  const { spec, walkCycle } = actor;
  const stride = Math.sin(walkCycle);
  const cosCycle = Math.cos(walkCycle);
  const bob = Math.abs(stride);

  out.hipsY = 0.64 + bob * 0.048;
  out.hipsYaw = stride * 0.085;
  out.hipsRoll = cosCycle * 0.032;

  out.torsoPitch = 0.065 + bob * 0.025;
  out.torsoYaw = -stride * 0.095;
  out.torsoRoll = -cosCycle * 0.025;

  out.headPitch = -0.03 + Math.sin(walkCycle * 2) * 0.02;
  out.headYaw = Math.sin(elapsed * 0.85 + spec.phase) * 0.08;
  out.headRoll = 0;

  // Natural leg swing + knee flexion during swing-forward phase
  out.lLegPitch = stride * 0.56;
  out.rLegPitch = -stride * 0.56;
  out.lKneePitch = Math.max(0, cosCycle) * 0.68 + Math.max(0, -cosCycle) * 0.1;
  out.rKneePitch = Math.max(0, -cosCycle) * 0.68 + Math.max(0, cosCycle) * 0.1;

  // Arm & elbow swing respecting held props
  const prop = spec.visual.propKind;
  out.lArmPitch = -stride * 0.44 - 0.06;
  out.lArmYaw = 0;
  out.lArmRoll = -0.08;
  out.lElbowPitch = -0.28 - Math.max(0, stride) * 0.24;

  if (prop === 'halberd' || prop === 'staff') {
    out.rArmPitch = -0.38 + stride * 0.1;
    out.rArmYaw = 0;
    out.rArmRoll = 0.08;
    out.rElbowPitch = -0.42;
  } else if (prop === 'bread' || prop === 'book' || prop === 'flask') {
    out.rArmPitch = -0.48 + stride * 0.08;
    out.rArmYaw = -0.14;
    out.rArmRoll = 0.08;
    out.rElbowPitch = -0.78;
  } else {
    out.rArmPitch = stride * 0.42 - 0.06;
    out.rArmYaw = 0;
    out.rArmRoll = 0.08;
    out.rElbowPitch = -0.28 - Math.max(0, -stride) * 0.24;
  }

  out.capePitch = 0.16 + 0.26 + bob * 0.09;
  out.capeRoll = stride * 0.04;
  out.skirtPitch = 0.08 + bob * 0.03;
  out.skirtRoll = cosCycle * 0.035;
}

const _idlePose: PoseTargets = {
  hipsY: 0.64,
  hipsYaw: 0,
  hipsRoll: 0,
  torsoPitch: 0,
  torsoYaw: 0,
  torsoRoll: 0,
  headPitch: 0,
  headYaw: 0,
  headRoll: 0,
  lLegPitch: 0,
  rLegPitch: 0,
  lKneePitch: 0,
  rKneePitch: 0,
  lArmPitch: 0,
  lArmYaw: 0,
  lArmRoll: 0,
  lElbowPitch: 0,
  rArmPitch: 0,
  rArmYaw: 0,
  rArmRoll: 0,
  rElbowPitch: 0,
  capePitch: 0.1,
  capeRoll: 0,
  skirtPitch: 0,
  skirtRoll: 0,
};

const _walkPose: PoseTargets = { ..._idlePose };

function lerpPose(
  a: PoseTargets,
  b: PoseTargets,
  t: number,
  rig: CityNpcRig,
  lookYaw: number,
  lookPitch = 0,
): void {
  rig.hipsGroup.position.y = THREE.MathUtils.lerp(a.hipsY, b.hipsY, t);
  rig.hipsGroup.rotation.set(
    0,
    THREE.MathUtils.lerp(a.hipsYaw, b.hipsYaw, t),
    THREE.MathUtils.lerp(a.hipsRoll, b.hipsRoll, t),
  );
  rig.upperBodyGroup.rotation.set(
    THREE.MathUtils.lerp(a.torsoPitch, b.torsoPitch, t),
    THREE.MathUtils.lerp(a.torsoYaw, b.torsoYaw, t),
    THREE.MathUtils.lerp(a.torsoRoll, b.torsoRoll, t),
  );
  rig.headGroup.rotation.set(
    THREE.MathUtils.lerp(a.headPitch, b.headPitch, t) + lookPitch,
    THREE.MathUtils.lerp(a.headYaw, b.headYaw, t) + lookYaw,
    THREE.MathUtils.lerp(a.headRoll, b.headRoll, t),
  );
  rig.leftLegPivot.rotation.x = THREE.MathUtils.lerp(a.lLegPitch, b.lLegPitch, t);
  rig.rightLegPivot.rotation.x = THREE.MathUtils.lerp(a.rLegPitch, b.rLegPitch, t);
  rig.leftKneePivot.rotation.x = THREE.MathUtils.lerp(a.lKneePitch, b.lKneePitch, t);
  rig.rightKneePivot.rotation.x = THREE.MathUtils.lerp(a.rKneePitch, b.rKneePitch, t);

  rig.leftArmPivot.rotation.set(
    THREE.MathUtils.lerp(a.lArmPitch, b.lArmPitch, t),
    THREE.MathUtils.lerp(a.lArmYaw, b.lArmYaw, t),
    THREE.MathUtils.lerp(a.lArmRoll, b.lArmRoll, t),
  );
  rig.leftElbowPivot.rotation.x = THREE.MathUtils.lerp(a.lElbowPitch, b.lElbowPitch, t);

  rig.rightArmPivot.rotation.set(
    THREE.MathUtils.lerp(a.rArmPitch, b.rArmPitch, t),
    THREE.MathUtils.lerp(a.rArmYaw, b.rArmYaw, t),
    THREE.MathUtils.lerp(a.rArmRoll, b.rArmRoll, t),
  );
  rig.rightElbowPivot.rotation.x = THREE.MathUtils.lerp(a.rElbowPitch, b.rElbowPitch, t);

  if (rig.capePivot) {
    rig.capePivot.rotation.set(
      THREE.MathUtils.lerp(a.capePitch, b.capePitch, t),
      0,
      THREE.MathUtils.lerp(a.capeRoll, b.capeRoll, t),
    );
  }
  if (rig.skirtGroup) {
    rig.skirtGroup.rotation.set(
      THREE.MathUtils.lerp(a.skirtPitch, b.skirtPitch, t),
      0,
      THREE.MathUtils.lerp(a.skirtRoll, b.skirtRoll, t),
    );
  }
}

const CITY_CROSS_STREETS = [-209.6, -241.5, -263.5] as const;

function pickClosestCrossStreetZ(targetZ: number): number {
  let bestZ: number = CITY_CROSS_STREETS[0];
  let bestD = Math.abs(targetZ - bestZ);
  for (let i = 1; i < CITY_CROSS_STREETS.length; i++) {
    const d = Math.abs(targetZ - CITY_CROSS_STREETS[i]);
    if (d < bestD) {
      bestD = d;
      bestZ = CITY_CROSS_STREETS[i];
    }
  }
  return bestZ;
}

function getStreetAwareSubTarget(
  ax: number,
  az: number,
  tx: number,
  tz: number,
): [number, number] {
  const directDist = Math.hypot(tx - ax, tz - az);
  if (directDist < 6.5) return [tx, tz];

  const targetResidential = Math.abs(tx) > 35.0;
  const actorResidential = Math.abs(ax) > 33.0;

  if (targetResidential) {
    const laneX = Math.sign(tx) * 35.4;
    if (Math.abs(ax - laneX) <= 3.2) {
      return Math.abs(az - tz) <= 4.0 ? [tx, tz] : [laneX, tz];
    }
    const crossZ = pickClosestCrossStreetZ(tz);
    if (Math.abs(az - crossZ) <= 2.4) {
      return [laneX, crossZ];
    }
    if (Math.abs(ax) > 15.0) {
      return [0, crossZ];
    }
    return [0, crossZ];
  }

  if (actorResidential) {
    const laneX = Math.sign(ax) * 35.4;
    const crossZ = pickClosestCrossStreetZ(az);
    if (Math.abs(az - crossZ) > 2.4) {
      return [laneX, crossZ];
    }
    return [0, crossZ];
  }

  // Centro comercial/cívico: se precisa cruzar prédio lateral, usa a avenida x=0
  if (Math.abs(ax - tx) > 22.0 && Math.abs(ax) > 10.0) {
    const crossZ = pickClosestCrossStreetZ((az + tz) * 0.5);
    if (Math.abs(az - crossZ) > 2.4) {
      return [0, crossZ];
    }
  }
  return [tx, tz];
}

function stepActorAlongRoute(
  actor: CityNpcActor,
  subX: number,
  subZ: number,
  speed: number,
  safeDt: number,
): void {
  const dx = subX - actor.x;
  const dz = subZ - actor.z;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.001) return;

  const dirX = dx / dist;
  const dirZ = dz / dist;
  const targetYaw = Math.atan2(dirX, dirZ);
  actor.yaw = dampAngle(actor.yaw, targetYaw, 9.5, safeDt);

  const turnDiff = Math.abs(wrapAngle(targetYaw - actor.yaw));
  const turnThrottle = turnDiff > 0.55 ? 0.55 : 1.0;
  const actualSpeed = speed * turnThrottle;
  const step = Math.min(dist, actualSpeed * safeDt);
  const rawX = actor.x + dirX * step;
  const rawZ = actor.z + dirZ * step;
  const [resolvedX, resolvedZ] = resolveCityCollisions(rawX, rawZ);
  actor.x = resolvedX;
  actor.z = resolvedZ;
  actor.moving = true;
  actor.walkCycle += safeDt * actualSpeed * 3.75;
  actor.rig.group.position.set(actor.x, 0, actor.z);
  actor.rig.group.rotation.y = actor.yaw;
}

export interface CityNpcHomePortal {
  buildingId: string;
  doorX: number;
  doorZ: number;
  exitX: number;
  exitZ: number;
}

export function updateCityNpcs(
  actors: CityNpcActor[],
  dt: number,
  elapsed: number,
  playerX?: number,
  playerZ?: number,
  usePvaControl = false,
  isNight = false,
  getHomePortal?: (npcId: string) => CityNpcHomePortal | undefined,
): void {
  const safeDt = Math.min(0.05, Math.max(0, dt));

  for (let i = 0; i < actors.length; i++) {
    const actor = actors[i];
    const { spec, rig } = actor;
    const portal = getHomePortal?.(spec.id);

    if (actor.accompaniedInside) {
      continue;
    }

    // Transição amanhecer: sai de casa pela porta
    if (actor.atHomeInside && !isNight) {
      actor.atHomeInside = false;
      actor.nightCommuteTimer = 0;
      if (portal) {
        actor.x = portal.exitX;
        actor.z = portal.exitZ;
      } else {
        actor.x = spec.x;
        actor.z = spec.z;
      }
      actor.yaw = spec.yaw;
      rig.group.position.set(actor.x, 0, actor.z);
      rig.group.rotation.y = actor.yaw;
      rig.group.visible = true;
    }

    if (actor.atHomeInside) {
      continue;
    }

    // Rotina noturna: moradores (exceto guardas da vigília) caminham até a porta de casa e entram
    if (actor.interiorEntering) {
      // Movimento e trajetória conduzidos pela animação de entrada do interior
    } else if (isNight && !actor.isNightWatch && portal) {
      actor.nightCommuteTimer += safeDt;
      const distDoor = Math.hypot(portal.doorX - actor.x, portal.doorZ - actor.z);
      if (distDoor <= 1.25 || actor.nightCommuteTimer > 38.0) {
        actor.atHomeInside = true;
        actor.moving = false;
        actor.nightCommuteTimer = 0;
        rig.group.visible = false;
        continue;
      }
      const [subX, subZ] = getStreetAwareSubTarget(
        actor.x,
        actor.z,
        portal.doorX,
        portal.doorZ,
      );
      stepActorAlongRoute(actor, subX, subZ, 2.55, safeDt);
    } else if (spec.mode === 'walk' && spec.waypoints && spec.waypoints.length >= 2) {
      actor.nightCommuteTimer = 0;
      if (actor.pauseTimer > 0) {
        actor.pauseTimer = Math.max(0, actor.pauseTimer - safeDt);
        actor.moving = false;
      } else {
        const [tx, tz] = spec.waypoints[actor.waypointIdx];
        const dx = tx - actor.x;
        const dz = tz - actor.z;
        const dist = Math.hypot(dx, dz);
        const baseSpeed = spec.speed ?? 1.75;

        if (dist <= Math.max(0.14, baseSpeed * safeDt)) {
          actor.x = tx;
          actor.z = tz;
          actor.waypointIdx = (actor.waypointIdx + 1) % spec.waypoints.length;
          actor.pauseTimer = spec.pauseDuration ?? 0;
          actor.moving = actor.pauseTimer <= 0;
        } else {
          const dirX = dx / dist;
          const dirZ = dz / dist;
          let blockedByPlayer = false;
          if (usePvaControl) {
            blockedByPlayer = Boolean(actor.pvaWantsStop);
          } else if (playerX !== undefined && playerZ !== undefined) {
            const pDx = playerX - actor.x;
            const pDz = playerZ - actor.z;
            const pDist = Math.hypot(pDx, pDz);
            const stopDist = 0.85 * (spec.visual.scale ?? 1.0);
            if (pDist < stopDist && pDist > 0.001) {
              const dot = (pDx * dirX + pDz * dirZ) / pDist;
              if (dot > 0.15) {
                blockedByPlayer = true;
              }
            }
          }

          const targetYaw = Math.atan2(dx, dz);
          actor.yaw = dampAngle(actor.yaw, targetYaw, 9.5, safeDt);

          if (blockedByPlayer) {
            actor.moving = false;
          } else {
            stepActorAlongRoute(actor, tx, tz, baseSpeed, safeDt);
          }
        }

        rig.group.position.set(actor.x, 0, actor.z);
        rig.group.rotation.y = actor.yaw;
      }
    } else {
      // NPC estacionário: se saiu de casa ao amanhecer, retorna ao posto diurno
      actor.nightCommuteTimer = 0;
      const distPost = Math.hypot(spec.x - actor.x, spec.z - actor.z);
      if (distPost > 0.28) {
        const [subX, subZ] = getStreetAwareSubTarget(
          actor.x,
          actor.z,
          spec.x,
          spec.z,
        );
        stepActorAlongRoute(actor, subX, subZ, 2.25, safeDt);
      } else {
        if (distPost > 0.001) {
          actor.x = spec.x;
          actor.z = spec.z;
          rig.group.position.set(actor.x, 0, actor.z);
        }
        actor.yaw = dampAngle(actor.yaw, spec.yaw, 7.5, safeDt);
        rig.group.rotation.y = actor.yaw;
        actor.moving = false;
      }
    }

    // Smooth blend between stationary idle and walking stride
    const targetBlend = actor.moving ? 1 : 0;
    actor.walkBlend +=
      (targetBlend - actor.walkBlend) * (1 - Math.exp(-9.0 * safeDt));

    // Direção do olhar: guiada pela atenção do PVA quando ativo (nunca onisciente)
    let targetLookYaw = 0;
    let targetLookPitch = 0;
    if (usePvaControl) {
      if (actor.pvaFocusYaw !== undefined) {
        const neckMax =
          spec.idleStyle === 'hammer' || spec.idleStyle === 'pray' ? 0.42 : 0.88;
        targetLookYaw = THREE.MathUtils.clamp(actor.pvaFocusYaw, -neckMax, neckMax);
      }
      if (actor.pvaFocusPitch !== undefined) {
        targetLookPitch = THREE.MathUtils.clamp(-actor.pvaFocusPitch, -0.35, 0.35);
      }
    } else if (
      playerX !== undefined &&
      playerZ !== undefined &&
      spec.idleStyle !== 'hammer' &&
      spec.idleStyle !== 'pray'
    ) {
      const pdx = playerX - actor.x;
      const pdz = playerZ - actor.z;
      const pDistSq = pdx * pdx + pdz * pdz;
      if (pDistSq < 23.04 && pDistSq > 0.25) {
        const worldAngle = Math.atan2(pdx, pdz);
        const rel = wrapAngle(worldAngle - actor.yaw);
        if (Math.abs(rel) < 1.35) {
          targetLookYaw = THREE.MathUtils.clamp(rel * 0.72, -0.52, 0.52);
        }
      }
    }
    actor.lookYaw += (targetLookYaw - actor.lookYaw) * (1 - Math.exp(-6.5 * safeDt));
    actor.lookPitch +=
      (targetLookPitch - actor.lookPitch) * (1 - Math.exp(-6.5 * safeDt));

    // Natural blinking
    actor.blinkTimer -= safeDt;
    if (actor.blinkTimer <= 0) {
      actor.blinkDur = 0.14;
      actor.blinkTimer = 2.8 + ((Math.sin(elapsed * 3.1 + spec.phase * 5) + 1) * 1.4);
    }
    if (actor.blinkDur > 0) {
      actor.blinkDur = Math.max(0, actor.blinkDur - safeDt);
      const p = Math.sin((actor.blinkDur / 0.14) * Math.PI);
      const lidRot = THREE.MathUtils.lerp(-Math.PI * 0.42, 0.18, p);
      rig.leftLid.rotation.x = lidRot;
      rig.rightLid.rotation.x = lidRot;
    } else {
      rig.leftLid.rotation.x = -Math.PI * 0.42;
      rig.rightLid.rotation.x = -Math.PI * 0.42;
    }

    // Compute and blend pose
    computeIdlePose(actor, elapsed, _idlePose);
    if (actor.walkBlend > 0.005) {
      computeWalkPose(actor, elapsed, _walkPose);
      lerpPose(
        _idlePose,
        _walkPose,
        actor.walkBlend,
        rig,
        actor.lookYaw,
        actor.lookPitch,
      );
    } else {
      lerpPose(_idlePose, _idlePose, 0, rig, actor.lookYaw, actor.lookPitch);
    }

    // Secondary prop animation (arcane staff crystal, glowing flask)
    if (rig.propAnimTarget) {
      if (spec.visual.propKind === 'staff') {
        rig.propAnimTarget.rotation.y = elapsed * 1.8 + spec.phase;
        rig.propAnimTarget.position.y =
          1.18 + Math.sin(elapsed * 2.8 + spec.phase) * 0.03;
      } else if (spec.visual.propKind === 'flask') {
        rig.propAnimTarget.rotation.y = elapsed * 2.4;
        const s = 1 + Math.sin(elapsed * 4.0 + spec.phase) * 0.04;
        rig.propAnimTarget.scale.setScalar(s);
      }
    }
  }
}

export function resolveCityNpcCollisions(
  x: number,
  z: number,
  actors: ReadonlyArray<CityNpcActor>,
): [number, number] {
  let px = x;
  let pz = z;

  for (let i = 0; i < actors.length; i++) {
    const actor = actors[i];
    if (actor.atHomeInside || actor.accompaniedInside) continue;
    const dx = px - actor.x;
    const dz = pz - actor.z;
    if (Math.abs(dx) > 1.6 || Math.abs(dz) > 1.6) continue;

    const r = 0.68 * (actor.spec.visual.scale ?? 1.0);
    const dist = Math.hypot(dx, dz);
    if (dist < r) {
      if (dist > 0.001) {
        px = actor.x + (dx / dist) * r;
        pz = actor.z + (dz / dist) * r;
      } else {
        pz = actor.z + r;
      }
    }
  }

  return [px, pz];
}

export function applyCityNpcTalkAnim(
  rig: CityNpcRig,
  visual: CityNpcVisualSpec,
  elapsed: number,
  speaking = true,
): void {
  const amp = speaking ? 1.0 : 0.42;
  const breath = Math.sin(elapsed * 2.5);
  const nod =
    (Math.sin(elapsed * 5.6) * 0.08 + Math.sin(elapsed * 9.1) * 0.032) * amp;
  const headTurn = Math.sin(elapsed * 2.2) * 0.085 * amp;
  const headTilt = Math.cos(elapsed * 3.0) * 0.05 * amp;
  const gesture = Math.sin(elapsed * 4.1) * amp;
  const gestureAlt = Math.cos(elapsed * 3.2) * amp;

  rig.hipsGroup.position.set(0, 0.64 + breath * 0.015, 0);
  rig.hipsGroup.rotation.set(0, Math.sin(elapsed * 1.6) * 0.04 * amp, 0);
  rig.leftLegPivot.rotation.set(-0.04, 0, -0.02);
  rig.rightLegPivot.rotation.set(0.04, 0, 0.02);
  rig.leftKneePivot.rotation.x = 0.08;
  rig.rightKneePivot.rotation.x = 0.06;

  rig.upperBodyGroup.rotation.set(
    0.04 * amp + breath * 0.02,
    Math.sin(elapsed * 1.9) * 0.05 * amp,
    0,
  );
  rig.headGroup.rotation.set(0.04 + nod, headTurn, headTilt);

  rig.leftArmPivot.rotation.set(
    (-0.42 + gesture * 0.22) * amp - 0.1,
    (0.14 + gestureAlt * 0.08) * amp,
    (-0.18 - gestureAlt * 0.08) * amp,
  );
  rig.leftElbowPivot.rotation.x = -0.78 + gesture * 0.18 * amp;

  const hasProp = visual.propKind && visual.propKind !== 'none';
  rig.rightArmPivot.rotation.set(
    hasProp ? -0.22 + breath * 0.05 : (-0.28 - gesture * 0.14) * amp,
    Math.sin(elapsed * 2.0) * 0.05 * amp,
    0.1 + gestureAlt * 0.04 * amp,
  );
  rig.rightElbowPivot.rotation.x = hasProp
    ? -0.62 + breath * 0.04
    : -0.72 + gestureAlt * 0.12 * amp;

  if (rig.capePivot) {
    rig.capePivot.rotation.set(0.06 + breath * 0.025, 0, 0);
  }
  if (rig.skirtGroup) {
    rig.skirtGroup.rotation.set(0.02, 0, breath * 0.015);
  }
  if (rig.propAnimTarget) {
    if (visual.propKind === 'staff') {
      rig.propAnimTarget.rotation.y = elapsed * 1.8;
      rig.propAnimTarget.position.y = 1.18 + Math.sin(elapsed * 2.8) * 0.03;
    } else if (visual.propKind === 'flask') {
      rig.propAnimTarget.rotation.y = elapsed * 2.4;
    }
  }
}


