import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { CHARACTERS } from './characters';
import { DROP_META } from './rustEngineBridge';
import {
  ArcaneOrb,
  BielAnimationShowcaseId,
  BielSkillId,
  CharacterId,
  DropKind,
  EnemyKind,
  EnemyProjectile,
  EnemyTelegraph,
  FrancisAnimationShowcaseId,
  MartinsStrikeForm,
  NpcId,
} from './types';
import {
  type TigerTailPhysicsConfig,
  type TigerTailPhysicsState,
  solveTigerTailIdlePose,
  stepTigerTailPhysics,
} from './tigerTailPhysics';
import {
  SLIME_NODE_COUNT,
  SLIME_NODE_SPECS,
  type SlimeSoftBodyResolvedFrame,
} from './slimeSoftBody';

export interface MartinsBoneHandle {
  bone: THREE.Object3D;
  restQuat: THREE.Quaternion;
  restWorldQuat: THREE.Quaternion;
  restWorldQuatInv: THREE.Quaternion;
}

export interface MartinsFingerBone {
  handle: MartinsBoneHandle;
  level: 1 | 2 | 3;
  isThumb: boolean;
  fingerName: 'Index' | 'Middle' | 'Ring' | 'Pinky' | 'Thumb';
}

export interface MartinsAnimParts {
  modelRoot: THREE.Group;
  loaded: boolean;
  hips?: MartinsBoneHandle;
  spine?: MartinsBoneHandle;
  spine1?: MartinsBoneHandle;
  spine2?: MartinsBoneHandle;
  neck?: MartinsBoneHandle;
  head?: MartinsBoneHandle;
  leftUpLeg?: MartinsBoneHandle;
  leftLeg?: MartinsBoneHandle;
  leftFoot?: MartinsBoneHandle;
  leftToeBase?: MartinsBoneHandle;
  rightUpLeg?: MartinsBoneHandle;
  rightLeg?: MartinsBoneHandle;
  rightFoot?: MartinsBoneHandle;
  rightToeBase?: MartinsBoneHandle;
  leftShoulder?: MartinsBoneHandle;
  leftArm?: MartinsBoneHandle;
  leftForeArm?: MartinsBoneHandle;
  leftHand?: MartinsBoneHandle;
  rightShoulder?: MartinsBoneHandle;
  rightArm?: MartinsBoneHandle;
  rightForeArm?: MartinsBoneHandle;
  rightHand?: MartinsBoneHandle;
  leftFingers: MartinsFingerBone[];
  rightFingers: MartinsFingerBone[];
  materials: THREE.MeshStandardMaterial[];
  bielGrimoire?: THREE.Group;
  grimoireBookPivot?: THREE.Group;
  grimoireCoverL?: THREE.Group;
  grimoireCoverR?: THREE.Group;
  grimoireGem?: THREE.Mesh;
  grimoireGlowMat?: THREE.MeshStandardMaterial;
  grimoirePageMat?: THREE.MeshStandardMaterial;
  grimoireFlipPages?: THREE.Mesh[];
  grimoireInkOrb?: THREE.Mesh;
  taigaHumanRoot?: THREE.Group;
  taigaScytheGroup?: THREE.Group;
  taigaScytheBladeMats?: THREE.MeshStandardMaterial[];
  taigaGuardDome?: THREE.Mesh;
  taigaTiger?: TaigaTigerParts;
}

export interface TaigaTigerParts {
  root: THREE.Group;
  model: THREE.Group;
  pelvis?: THREE.Bone;
  spine?: THREE.Bone;
  chest?: THREE.Bone;
  neck?: THREE.Bone;
  head?: THREE.Bone;
  earL?: THREE.Bone;
  earR?: THREE.Bone;
  tailBase?: THREE.Bone;
  tailMid?: THREE.Bone;
  tailTip?: THREE.Bone;
  shoulderL?: THREE.Bone;
  forearmL?: THREE.Bone;
  pawFL?: THREE.Bone;
  shoulderR?: THREE.Bone;
  forearmR?: THREE.Bone;
  pawFR?: THREE.Bone;
  hipL?: THREE.Bone;
  kneeL?: THREE.Bone;
  pawBL?: THREE.Bone;
  hipR?: THREE.Bone;
  kneeR?: THREE.Bone;
  pawBR?: THREE.Bone;
  soleHeights: { fl: number; fr: number; bl: number; br: number };
  auraRing: THREE.Mesh;
}

const _martinsEuler = new THREE.Euler(0, 0, 0, 'YXZ');
const _martinsQuatChar = new THREE.Quaternion();
const _martinsQuatDelta = new THREE.Quaternion();
const _martinsBox = new THREE.Box3();
const _martinsSize = new THREE.Vector3();
const _martinsCenter = new THREE.Vector3();

interface CachedHeroGlbTemplate {
  scene: THREE.Group;
  scale: number;
  offsetX: number;
  offsetY: number;
  offsetZ: number;
}

let bielTemplatePromise: Promise<CachedHeroGlbTemplate> | null = null;
let bielTemplateReady: CachedHeroGlbTemplate | null = null;
let arianaTemplatePromise: Promise<CachedHeroGlbTemplate> | null = null;
let arianaTemplateReady: CachedHeroGlbTemplate | null = null;
let martinsTemplatePromise: Promise<CachedHeroGlbTemplate> | null = null;
let martinsTemplateReady: CachedHeroGlbTemplate | null = null;
let elyTemplatePromise: Promise<CachedHeroGlbTemplate> | null = null;
let elyTemplateReady: CachedHeroGlbTemplate | null = null;
let francisTemplatePromise: Promise<CachedHeroGlbTemplate> | null = null;
let francisTemplateReady: CachedHeroGlbTemplate | null = null;
let anchieTemplatePromise: Promise<CachedHeroGlbTemplate> | null = null;
let anchieTemplateReady: CachedHeroGlbTemplate | null = null;
let baldurTemplatePromise: Promise<CachedHeroGlbTemplate> | null = null;
let baldurTemplateReady: CachedHeroGlbTemplate | null = null;
let harleyTemplatePromise: Promise<CachedHeroGlbTemplate> | null = null;
let harleyTemplateReady: CachedHeroGlbTemplate | null = null;
let sandraTemplatePromise: Promise<CachedHeroGlbTemplate> | null = null;
let sandraTemplateReady: CachedHeroGlbTemplate | null = null;
let taigaTemplatePromise: Promise<CachedHeroGlbTemplate> | null = null;
let taigaTemplateReady: CachedHeroGlbTemplate | null = null;
let tekaTemplatePromise: Promise<CachedHeroGlbTemplate> | null = null;
let tekaTemplateReady: CachedHeroGlbTemplate | null = null;
let theoTemplatePromise: Promise<CachedHeroGlbTemplate> | null = null;
let theoTemplateReady: CachedHeroGlbTemplate | null = null;
let colossoFrancisTemplatePromise: Promise<CachedHeroGlbTemplate> | null = null;
let colossoFrancisTemplateReady: CachedHeroGlbTemplate | null = null;
let tigreTemplatePromise: Promise<CachedHeroGlbTemplate> | null = null;
let tigreTemplateReady: CachedHeroGlbTemplate | null = null;
let slimeTemplatePromise: Promise<CachedHeroGlbTemplate> | null = null;
let slimeTemplateReady: CachedHeroGlbTemplate | null = null;

const bielGlbModules =
  typeof import.meta.glob === 'function'
    ? (import.meta.glob('../../Biel*.glb', {
        query: '?url',
        import: 'default',
        eager: true,
      }) as Record<string, string>)
    : {};
const bielGlbUrl =
  Object.values(bielGlbModules)[0] ?? '/Biel (colorido e com animações).glb';

const arianaGlbModules =
  typeof import.meta.glob === 'function'
    ? (import.meta.glob('../../Ariana.glb', {
        query: '?url',
        import: 'default',
        eager: true,
      }) as Record<string, string>)
    : {};
const arianaGlbUrl = Object.values(arianaGlbModules)[0] ?? '/Ariana.glb';

const martinsGlbModules =
  typeof import.meta.glob === 'function'
    ? (import.meta.glob('../../Martins.glb', {
        query: '?url',
        import: 'default',
        eager: true,
      }) as Record<string, string>)
    : {};
const martinsGlbUrl =
  Object.values(martinsGlbModules)[0] ?? '/Martins.glb';

const elyGlbModules =
  typeof import.meta.glob === 'function'
    ? (import.meta.glob('../../Ely.glb', {
        query: '?url',
        import: 'default',
        eager: true,
      }) as Record<string, string>)
    : {};
const elyGlbUrl = Object.values(elyGlbModules)[0] ?? '/Ely.glb';

const francisGlbModules =
  typeof import.meta.glob === 'function'
    ? (import.meta.glob('../../Francis.glb', {
        query: '?url',
        import: 'default',
        eager: true,
      }) as Record<string, string>)
    : {};
const francisGlbUrl =
  Object.values(francisGlbModules)[0] ?? '/Francis.glb';

const anchieGlbModules =
  typeof import.meta.glob === 'function'
    ? (import.meta.glob('../../Anchie.glb', {
        query: '?url',
        import: 'default',
        eager: true,
      }) as Record<string, string>)
    : {};
const anchieGlbUrl = Object.values(anchieGlbModules)[0] ?? '/Anchie.glb';

const baldurGlbModules =
  typeof import.meta.glob === 'function'
    ? (import.meta.glob('../../Baldur.glb', {
        query: '?url',
        import: 'default',
        eager: true,
      }) as Record<string, string>)
    : {};
const baldurGlbUrl = Object.values(baldurGlbModules)[0] ?? '/Baldur.glb';

const harleyGlbModules =
  typeof import.meta.glob === 'function'
    ? (import.meta.glob('../../Harley.glb', {
        query: '?url',
        import: 'default',
        eager: true,
      }) as Record<string, string>)
    : {};
const harleyGlbUrl = Object.values(harleyGlbModules)[0] ?? '/Harley.glb';

const sandraGlbModules =
  typeof import.meta.glob === 'function'
    ? (import.meta.glob('../../Sandra.glb', {
        query: '?url',
        import: 'default',
        eager: true,
      }) as Record<string, string>)
    : {};
const sandraGlbUrl = Object.values(sandraGlbModules)[0] ?? '/Sandra.glb';

const taigaGlbModules =
  typeof import.meta.glob === 'function'
    ? (import.meta.glob('../../Taiga.glb', {
        query: '?url',
        import: 'default',
        eager: true,
      }) as Record<string, string>)
    : {};
const taigaGlbUrl = Object.values(taigaGlbModules)[0] ?? '/Taiga.glb';

const tekaGlbModules =
  typeof import.meta.glob === 'function'
    ? (import.meta.glob('../../Teka.glb', {
        query: '?url',
        import: 'default',
        eager: true,
      }) as Record<string, string>)
    : {};
const tekaGlbUrl = Object.values(tekaGlbModules)[0] ?? '/Teka.glb';

const theoGlbModules =
  typeof import.meta.glob === 'function'
    ? (import.meta.glob('../../Theo.glb', {
        query: '?url',
        import: 'default',
        eager: true,
      }) as Record<string, string>)
    : {};
const theoGlbUrl = Object.values(theoGlbModules)[0] ?? '/Theo.glb';

const colossoFrancisGlbModules =
  typeof import.meta.glob === 'function'
    ? (import.meta.glob('../../Colosso*.glb', {
        query: '?url',
        import: 'default',
        eager: true,
      }) as Record<string, string>)
    : {};
const colossoFrancisGlbUrl =
  Object.values(colossoFrancisGlbModules)[0] ?? '/Colosso Francis.glb';

const tigreGlbModules =
  typeof import.meta.glob === 'function'
    ? (import.meta.glob('../../tigre.glb', {
        query: '?url',
        import: 'default',
        eager: true,
      }) as Record<string, string>)
    : {};
const tigreGlbUrl = Object.values(tigreGlbModules)[0] ?? '/tigre.glb';

const slimeGlbModules =
  typeof import.meta.glob === 'function'
    ? (import.meta.glob('../../Slime.glb', {
        query: '?url',
        import: 'default',
        eager: true,
      }) as Record<string, string>)
    : {};
const slimeGlbUrl = Object.values(slimeGlbModules)[0] ?? '/Slime.glb';

function loadHeroGlbTemplate(
  url: string,
  targetHeight: number,
): Promise<CachedHeroGlbTemplate> {
  const loader = new GLTFLoader();
  return loader.loadAsync(url).then((gltf) => {
    const root = gltf.scene;
    root.updateMatrixWorld(true);

    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        if (m.geometry) {
          m.geometry.userData.__sharedGlbAsset = true;
        }
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        for (const mat of mats) {
          if (!mat) continue;
          const std = mat as THREE.MeshStandardMaterial;
          if (std.map) {
            std.map.colorSpace = THREE.SRGBColorSpace;
            std.map.anisotropy = 4;
            std.map.userData.__sharedGlbAsset = true;
          }
          if (std.emissiveMap) std.emissiveMap.userData.__sharedGlbAsset = true;
          if (std.normalMap) std.normalMap.userData.__sharedGlbAsset = true;
          if (std.roughnessMap) std.roughnessMap.userData.__sharedGlbAsset = true;
          if (std.metalnessMap) std.metalnessMap.userData.__sharedGlbAsset = true;
        }
      }
    });

    _martinsBox.setFromObject(root);
    _martinsBox.getSize(_martinsSize);
    _martinsBox.getCenter(_martinsCenter);
    const rawH = Math.max(0.1, _martinsSize.y);
    const scale = targetHeight / rawH;
    return {
      scene: root,
      scale,
      offsetX: -_martinsCenter.x * scale,
      offsetY: -_martinsBox.min.y * scale,
      offsetZ: -_martinsCenter.z * scale,
    };
  });
}

export function preloadBielModel(): Promise<CachedHeroGlbTemplate> {
  if (bielTemplateReady) return Promise.resolve(bielTemplateReady);
  if (!bielTemplatePromise) {
    bielTemplatePromise = loadHeroGlbTemplate(bielGlbUrl, 1.86).then(
      (tpl) => {
        bielTemplateReady = tpl;
        return tpl;
      },
    );
  }
  return bielTemplatePromise;
}

export function preloadArianaModel(): Promise<CachedHeroGlbTemplate> {
  if (arianaTemplateReady) return Promise.resolve(arianaTemplateReady);
  if (!arianaTemplatePromise) {
    arianaTemplatePromise = loadHeroGlbTemplate(arianaGlbUrl, 1.82).then(
      (tpl) => {
        arianaTemplateReady = tpl;
        return tpl;
      },
    );
  }
  return arianaTemplatePromise;
}

export function preloadMartinsModel(): Promise<CachedHeroGlbTemplate> {
  if (martinsTemplateReady) return Promise.resolve(martinsTemplateReady);
  if (!martinsTemplatePromise) {
    martinsTemplatePromise = loadHeroGlbTemplate(martinsGlbUrl, 1.84).then(
      (tpl) => {
        martinsTemplateReady = tpl;
        return tpl;
      },
    );
  }
  return martinsTemplatePromise;
}

interface StaticHeroSkinSpec {
  hipY: number;
  spineY: number;
  spine1Y: number;
  headY: number;
  headZ: number;
  shoulderY: number;
  shoulderX: number;
  forearmX: number;
  armY0: number;
  armY1: number;
  armX0: number;
  armX1: number;
  foreX0: number;
  foreX1: number;
  torsoY0: number;
  torsoY1: number;
}

const ELY_SKIN_SPEC: StaticHeroSkinSpec = {
  hipY: 0.49,
  spineY: 0.57,
  spine1Y: 0.68,
  headY: 0.815,
  headZ: -0.015,
  shoulderY: 0.745,
  shoulderX: 0.135,
  forearmX: 0.275,
  armY0: 0.675,
  armY1: 0.708,
  armX0: 0.105,
  armX1: 0.155,
  foreX0: 0.245,
  foreX1: 0.305,
  torsoY0: 0.42,
  torsoY1: 0.505,
};

const SANDRA_SKIN_SPEC: StaticHeroSkinSpec = {
  hipY: 0.51,
  spineY: 0.59,
  spine1Y: 0.7,
  headY: 0.855,
  headZ: 0,
  shoulderY: 0.775,
  shoulderX: 0.15,
  forearmX: 0.31,
  armY0: 0.7,
  armY1: 0.735,
  armX0: 0.125,
  armX1: 0.175,
  foreX0: 0.275,
  foreX1: 0.34,
  torsoY0: 0.45,
  torsoY1: 0.53,
};

const TEKA_SKIN_SPEC: StaticHeroSkinSpec = {
  hipY: 0.49,
  spineY: 0.58,
  spine1Y: 0.72,
  headY: 0.905,
  headZ: 0,
  shoulderY: 0.825,
  shoulderX: 0.125,
  forearmX: 0.26,
  armY0: 0.765,
  armY1: 0.795,
  armX0: 0.105,
  armX1: 0.15,
  foreX0: 0.23,
  foreX1: 0.295,
  torsoY0: 0.43,
  torsoY1: 0.51,
};

const COLOSSO_FRANCIS_SKIN_SPEC: StaticHeroSkinSpec = {
  hipY: 0.43,
  spineY: 0.54,
  spine1Y: 0.69,
  headY: 0.88,
  headZ: 0.02,
  shoulderY: 0.78,
  shoulderX: 0.19,
  forearmX: 0.33,
  armY0: 0.68,
  armY1: 0.74,
  armX0: 0.17,
  armX1: 0.23,
  foreX0: 0.305,
  foreX1: 0.365,
  torsoY0: 0.36,
  torsoY1: 0.46,
};

function buildElySkinnedScene(
  root: THREE.Group,
  spec: StaticHeroSkinSpec = ELY_SKIN_SPEC,
): void {
  let targetMesh: THREE.Mesh | null = null;
  root.traverse((obj) => {
    if (!targetMesh && (obj as THREE.Mesh).isMesh) {
      targetMesh = obj as THREE.Mesh;
    }
  });
  if (!targetMesh) return;
  const mesh: THREE.Mesh = targetMesh;
  if ((mesh as unknown as THREE.SkinnedMesh).isSkinnedMesh) return;
  const parent = mesh.parent ?? root;
  const geo = mesh.geometry;
  const posAttr = geo.attributes.position;
  if (!posAttr) return;

  const smoothstep = (e0: number, e1: number, x: number): number => {
    const t = THREE.MathUtils.clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };

  // Cria esqueleto de 14 ossos alinhado às proporções reais do modelo estático (altura normalizada 0..1)
  const boneSpecs: Array<{
    name: string;
    parentIdx: number;
    worldPos: [number, number, number];
  }> = [
    { name: 'ElyHips', parentIdx: -1, worldPos: [0, spec.hipY, 0.005] }, // 0
    { name: 'ElySpine', parentIdx: 0, worldPos: [0, spec.spineY, 0.005] }, // 1
    { name: 'ElySpine1', parentIdx: 1, worldPos: [0, spec.spine1Y, 0.005] }, // 2
    { name: 'ElyHead', parentIdx: 2, worldPos: [0, spec.headY, spec.headZ] }, // 3
    {
      name: 'ElyLeftUpLeg',
      parentIdx: 0,
      worldPos: [0.075, spec.hipY - 0.015, 0.01],
    }, // 4
    {
      name: 'ElyLeftLeg',
      parentIdx: 4,
      worldPos: [0.085, spec.hipY * 0.54, 0.015],
    }, // 5
    { name: 'ElyLeftFoot', parentIdx: 5, worldPos: [0.09, 0.075, 0.015] }, // 6
    {
      name: 'ElyRightUpLeg',
      parentIdx: 0,
      worldPos: [-0.075, spec.hipY - 0.015, 0.01],
    }, // 7
    {
      name: 'ElyRightLeg',
      parentIdx: 7,
      worldPos: [-0.085, spec.hipY * 0.54, 0.015],
    }, // 8
    { name: 'ElyRightFoot', parentIdx: 8, worldPos: [-0.09, 0.075, 0.015] }, // 9
    {
      name: 'ElyLeftArm',
      parentIdx: 2,
      worldPos: [spec.shoulderX, spec.shoulderY, 0.015],
    }, // 10
    {
      name: 'ElyLeftForeArm',
      parentIdx: 10,
      worldPos: [spec.forearmX, spec.shoulderY - 0.003, 0.018],
    }, // 11
    {
      name: 'ElyRightArm',
      parentIdx: 2,
      worldPos: [-spec.shoulderX, spec.shoulderY - 0.005, 0.015],
    }, // 12
    {
      name: 'ElyRightForeArm',
      parentIdx: 12,
      worldPos: [-spec.forearmX, spec.shoulderY - 0.009, 0.018],
    }, // 13
  ];

  const bones: THREE.Bone[] = boneSpecs.map((bSpec) => {
    const b = new THREE.Bone();
    b.name = bSpec.name;
    if (bSpec.parentIdx === -1) {
      b.position.set(bSpec.worldPos[0], bSpec.worldPos[1], bSpec.worldPos[2]);
    } else {
      const pPos = boneSpecs[bSpec.parentIdx].worldPos;
      b.position.set(
        bSpec.worldPos[0] - pPos[0],
        bSpec.worldPos[1] - pPos[1],
        bSpec.worldPos[2] - pPos[2],
      );
    }
    return b;
  });
  boneSpecs.forEach((bSpec, i) => {
    if (bSpec.parentIdx !== -1) {
      bones[bSpec.parentIdx].add(bones[i]);
    }
  });

  const vCount = posAttr.count;
  const skinIndices = new Uint16Array(vCount * 4);
  const skinWeights = new Float32Array(vCount * 4);
  const weightBuf = new Float32Array(boneSpecs.length);

  for (let i = 0; i < vCount; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    weightBuf.fill(0);

    // Braços horizontais em T-pose
    const armYMask = smoothstep(spec.armY0, spec.armY1, y);
    const lArmMask = armYMask * smoothstep(spec.armX0, spec.armX1, x);
    const rArmMask = armYMask * smoothstep(spec.armX0, spec.armX1, -x);

    if (lArmMask > 0) {
      const lForeBlend = smoothstep(spec.foreX0, spec.foreX1, x);
      weightBuf[10] += lArmMask * (1 - lForeBlend);
      weightBuf[11] += lArmMask * lForeBlend;
    }
    if (rArmMask > 0) {
      const rForeBlend = smoothstep(spec.foreX0, spec.foreX1, -x);
      weightBuf[12] += rArmMask * (1 - rForeBlend);
      weightBuf[13] += rArmMask * rForeBlend;
    }

    const bodyMask = Math.max(0, 1 - lArmMask - rArmMask);
    if (bodyMask > 0) {
      // Separação tronco vs pernas na região do quadril
      const torsoShare = smoothstep(spec.torsoY0, spec.torsoY1, y);
      const legShare = 1 - torsoShare;

      if (torsoShare > 0) {
        const wHead = smoothstep(spec.headY - 0.025, spec.headY + 0.02, y);
        const wUpper = (1 - wHead) * smoothstep(spec.spine1Y - 0.075, spec.spine1Y, y);
        const wMid =
          (1 - wHead) *
          (1 - wUpper) *
          smoothstep(spec.torsoY1, spec.spineY + 0.015, y);
        const wHips = Math.max(0, 1 - wHead - wUpper - wMid);

        weightBuf[0] += bodyMask * torsoShare * wHips;
        weightBuf[1] += bodyMask * torsoShare * wMid;
        weightBuf[2] += bodyMask * torsoShare * wUpper;
        weightBuf[3] += bodyMask * torsoShare * wHead;
      }

      if (legShare > 0) {
        const sideL = smoothstep(-0.038, 0.038, x);
        const sideR = 1 - sideL;
        const wFoot = 1 - smoothstep(0.065, 0.11, y);
        const wKnee =
          (1 - wFoot) *
          (1 - smoothstep(spec.hipY * 0.49, spec.hipY * 0.61, y));
        const wThigh = Math.max(0, 1 - wFoot - wKnee);

        weightBuf[4] += bodyMask * legShare * sideL * wThigh;
        weightBuf[5] += bodyMask * legShare * sideL * wKnee;
        weightBuf[6] += bodyMask * legShare * sideL * wFoot;

        weightBuf[7] += bodyMask * legShare * sideR * wThigh;
        weightBuf[8] += bodyMask * legShare * sideR * wKnee;
        weightBuf[9] += bodyMask * legShare * sideR * wFoot;
      }
    }

    // Seleciona até 4 influências mais fortes e normaliza
    let i0 = 0, i1 = 0, i2 = 0, i3 = 0;
    let w0 = 0, w1 = 0, w2 = 0, w3 = 0;
    for (let b = 0; b < boneSpecs.length; b++) {
      const w = weightBuf[b];
      if (w <= 1e-5) continue;
      if (w > w0) {
        w3 = w2; i3 = i2;
        w2 = w1; i2 = i1;
        w1 = w0; i1 = i0;
        w0 = w; i0 = b;
      } else if (w > w1) {
        w3 = w2; i3 = i2;
        w2 = w1; i2 = i1;
        w1 = w; i1 = b;
      } else if (w > w2) {
        w3 = w2; i3 = i2;
        w2 = w; i2 = b;
      } else if (w > w3) {
        w3 = w; i3 = b;
      }
    }
    const sum = w0 + w1 + w2 + w3;
    const inv = sum > 1e-5 ? 1 / sum : 0;
    const base = i * 4;
    if (inv > 0) {
      skinIndices[base] = i0;
      skinIndices[base + 1] = i1;
      skinIndices[base + 2] = i2;
      skinIndices[base + 3] = i3;
      skinWeights[base] = w0 * inv;
      skinWeights[base + 1] = w1 * inv;
      skinWeights[base + 2] = w2 * inv;
      skinWeights[base + 3] = w3 * inv;
    } else {
      skinIndices[base] = 0;
      skinWeights[base] = 1;
    }
  }

  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));

  const skinnedMesh = new THREE.SkinnedMesh(geo, mesh.material);
  skinnedMesh.name = mesh.name;
  skinnedMesh.position.copy(mesh.position);
  skinnedMesh.quaternion.copy(mesh.quaternion);
  skinnedMesh.scale.copy(mesh.scale);
  skinnedMesh.castShadow = true;
  skinnedMesh.receiveShadow = true;
  skinnedMesh.frustumCulled = false;

  parent.remove(mesh);
  parent.add(skinnedMesh);
  parent.add(bones[0]);
  root.updateMatrixWorld(true);

  const skeleton = new THREE.Skeleton(bones);
  skinnedMesh.bind(skeleton, skinnedMesh.matrixWorld.clone());
}

export function preloadElyModel(): Promise<CachedHeroGlbTemplate> {
  if (elyTemplateReady) return Promise.resolve(elyTemplateReady);
  if (!elyTemplatePromise) {
    elyTemplatePromise = loadHeroGlbTemplate(elyGlbUrl, 1.82).then((tpl) => {
      buildElySkinnedScene(tpl.scene);
      elyTemplateReady = tpl;
      return tpl;
    });
  }
  return elyTemplatePromise;
}

export function preloadFrancisModel(): Promise<CachedHeroGlbTemplate> {
  if (francisTemplateReady) return Promise.resolve(francisTemplateReady);
  if (!francisTemplatePromise) {
    francisTemplatePromise = loadHeroGlbTemplate(francisGlbUrl, 1.98).then(
      (tpl) => {
        francisTemplateReady = tpl;
        return tpl;
      },
    );
  }
  return francisTemplatePromise;
}

export function preloadAnchieModel(): Promise<CachedHeroGlbTemplate> {
  if (anchieTemplateReady) return Promise.resolve(anchieTemplateReady);
  if (!anchieTemplatePromise) {
    anchieTemplatePromise = loadHeroGlbTemplate(anchieGlbUrl, 1.8).then(
      (tpl) => {
        anchieTemplateReady = tpl;
        return tpl;
      },
    );
  }
  return anchieTemplatePromise;
}

export function preloadBaldurModel(): Promise<CachedHeroGlbTemplate> {
  if (baldurTemplateReady) return Promise.resolve(baldurTemplateReady);
  if (!baldurTemplatePromise) {
    baldurTemplatePromise = loadHeroGlbTemplate(baldurGlbUrl, 2.0).then(
      (tpl) => {
        baldurTemplateReady = tpl;
        return tpl;
      },
    );
  }
  return baldurTemplatePromise;
}

export function preloadHarleyModel(): Promise<CachedHeroGlbTemplate> {
  if (harleyTemplateReady) return Promise.resolve(harleyTemplateReady);
  if (!harleyTemplatePromise) {
    harleyTemplatePromise = loadHeroGlbTemplate(harleyGlbUrl, 1.82).then(
      (tpl) => {
        harleyTemplateReady = tpl;
        return tpl;
      },
    );
  }
  return harleyTemplatePromise;
}

export function preloadSandraModel(): Promise<CachedHeroGlbTemplate> {
  if (sandraTemplateReady) return Promise.resolve(sandraTemplateReady);
  if (!sandraTemplatePromise) {
    sandraTemplatePromise = loadHeroGlbTemplate(sandraGlbUrl, 1.83).then(
      (tpl) => {
        buildElySkinnedScene(tpl.scene, SANDRA_SKIN_SPEC);
        sandraTemplateReady = tpl;
        return tpl;
      },
    );
  }
  return sandraTemplatePromise;
}

export function preloadTaigaModel(): Promise<CachedHeroGlbTemplate> {
  if (taigaTemplateReady) return Promise.resolve(taigaTemplateReady);
  if (!taigaTemplatePromise) {
    taigaTemplatePromise = loadHeroGlbTemplate(taigaGlbUrl, 1.86).then(
      (tpl) => {
        taigaTemplateReady = tpl;
        return tpl;
      },
    );
  }
  return taigaTemplatePromise;
}

export function preloadTekaModel(): Promise<CachedHeroGlbTemplate> {
  if (tekaTemplateReady) return Promise.resolve(tekaTemplateReady);
  if (!tekaTemplatePromise) {
    tekaTemplatePromise = loadHeroGlbTemplate(tekaGlbUrl, 1.78).then(
      (tpl) => {
        buildElySkinnedScene(tpl.scene, TEKA_SKIN_SPEC);
        tekaTemplateReady = tpl;
        return tpl;
      },
    );
  }
  return tekaTemplatePromise;
}

export function preloadTheoModel(): Promise<CachedHeroGlbTemplate> {
  if (theoTemplateReady) return Promise.resolve(theoTemplateReady);
  if (!theoTemplatePromise) {
    theoTemplatePromise = loadHeroGlbTemplate(theoGlbUrl, 1.88).then((tpl) => {
      theoTemplateReady = tpl;
      return tpl;
    });
  }
  return theoTemplatePromise;
}

export function preloadColossoFrancisModel(): Promise<CachedHeroGlbTemplate> {
  if (colossoFrancisTemplateReady) return Promise.resolve(colossoFrancisTemplateReady);
  if (!colossoFrancisTemplatePromise) {
    colossoFrancisTemplatePromise = loadHeroGlbTemplate(colossoFrancisGlbUrl, 3.15).then(
      (tpl) => {
        buildElySkinnedScene(tpl.scene, COLOSSO_FRANCIS_SKIN_SPEC);
        colossoFrancisTemplateReady = tpl;
        return tpl;
      },
    );
  }
  return colossoFrancisTemplatePromise;
}

function buildTigreSkinnedScene(root: THREE.Group): void {
  let targetMesh: THREE.Mesh | null = null;
  root.traverse((obj) => {
    if (!targetMesh && (obj as THREE.Mesh).isMesh) {
      targetMesh = obj as THREE.Mesh;
    }
  });
  if (!targetMesh) return;
  const mesh: THREE.Mesh = targetMesh;
  if ((mesh as unknown as THREE.SkinnedMesh).isSkinnedMesh) return;
  const parent = mesh.parent ?? root;
  const geo = mesh.geometry;
  const posAttr = geo.attributes.position;
  if (!posAttr) return;

  // Bake node transform (+90 deg X em tigre.glb) na geometria para que +Y seja cima e +Z seja frente
  mesh.updateMatrix();
  if (!mesh.matrix.equals(new THREE.Matrix4())) {
    geo.applyMatrix4(mesh.matrix);
  }

  const smoothstep = (e0: number, e1: number, x: number): number => {
    const t = THREE.MathUtils.clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };

  // Esqueleto quadrúpede articulado (22 ossos) alinhado à anatomia real de tigre.glb:
  // x: [-0.139..0.133], y: [0.002..0.642], z: [-0.653..0.500] (frente +Z)
  const boneSpecs: Array<{
    name: string;
    parentIdx: number;
    worldPos: [number, number, number];
  }> = [
    { name: 'TigrePelvis', parentIdx: -1, worldPos: [0, 0.33, -0.26] }, // 0
    { name: 'TigreSpine', parentIdx: 0, worldPos: [0, 0.33, -0.05] }, // 1
    { name: 'TigreChest', parentIdx: 1, worldPos: [0, 0.37, 0.17] }, // 2
    { name: 'TigreNeck', parentIdx: 2, worldPos: [0, 0.44, 0.26] }, // 3
    { name: 'TigreHead', parentIdx: 3, worldPos: [0, 0.51, 0.34] }, // 4
    { name: 'TigreEarL', parentIdx: 4, worldPos: [0.052, 0.575, 0.325] }, // 5
    { name: 'TigreEarR', parentIdx: 4, worldPos: [-0.052, 0.575, 0.325] }, // 6
    { name: 'TigreTailBase', parentIdx: 0, worldPos: [0, 0.22, -0.45] }, // 7
    { name: 'TigreTailMid', parentIdx: 7, worldPos: [0, 0.145, -0.53] }, // 8
    { name: 'TigreTailTip', parentIdx: 8, worldPos: [0, 0.145, -0.61] }, // 9
    { name: 'TigreShoulderL', parentIdx: 2, worldPos: [0.051, 0.3, 0.195] }, // 10
    { name: 'TigreForearmL', parentIdx: 10, worldPos: [0.055, 0.165, 0.176] }, // 11
    { name: 'TigrePawFL', parentIdx: 11, worldPos: [0.052, 0.045, 0.203] }, // 12
    { name: 'TigreShoulderR', parentIdx: 2, worldPos: [-0.048, 0.3, 0.2] }, // 13
    { name: 'TigreForearmR', parentIdx: 13, worldPos: [-0.052, 0.165, 0.182] }, // 14
    { name: 'TigrePawFR', parentIdx: 14, worldPos: [-0.049, 0.045, 0.215] }, // 15
    { name: 'TigreHipL', parentIdx: 0, worldPos: [0.056, 0.3, -0.325] }, // 16
    { name: 'TigreKneeL', parentIdx: 16, worldPos: [0.064, 0.168, -0.412] }, // 17
    { name: 'TigrePawBL', parentIdx: 17, worldPos: [0.075, 0.04, -0.442] }, // 18
    { name: 'TigreHipR', parentIdx: 0, worldPos: [-0.062, 0.3, -0.292] }, // 19
    { name: 'TigreKneeR', parentIdx: 19, worldPos: [-0.08, 0.162, -0.33] }, // 20
    { name: 'TigrePawBR', parentIdx: 20, worldPos: [-0.076, 0.04, -0.297] }, // 21
  ];

  const bones: THREE.Bone[] = boneSpecs.map((bSpec) => {
    const b = new THREE.Bone();
    b.name = bSpec.name;
    if (bSpec.parentIdx === -1) {
      b.position.set(bSpec.worldPos[0], bSpec.worldPos[1], bSpec.worldPos[2]);
    } else {
      const pPos = boneSpecs[bSpec.parentIdx].worldPos;
      b.position.set(
        bSpec.worldPos[0] - pPos[0],
        bSpec.worldPos[1] - pPos[1],
        bSpec.worldPos[2] - pPos[2],
      );
    }
    return b;
  });
  boneSpecs.forEach((bSpec, i) => {
    if (bSpec.parentIdx !== -1) {
      bones[bSpec.parentIdx].add(bones[i]);
    }
  });

  const vCount = posAttr.count;
  const skinIndices = new Uint16Array(vCount * 4);
  const skinWeights = new Float32Array(vCount * 4);
  const weightBuf = new Float32Array(boneSpecs.length);

  for (let i = 0; i < vCount; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    weightBuf.fill(0);

    // Cauda articulada (base -> meio -> ponta), isolada por X próximo ao centro e Y da cauda
    const tailPastLegs = smoothstep(-0.475, -0.505, z);
    const tailMinY0 = THREE.MathUtils.lerp(0.105, 0.068, tailPastLegs);
    const tailMinY1 = THREE.MathUtils.lerp(0.14, 0.092, tailPastLegs);
    const wTailRegion =
      smoothstep(-0.425, -0.485, z) *
      (1 - smoothstep(0.03, 0.046, Math.abs(x))) *
      smoothstep(tailMinY0, tailMinY1, y) *
      (1 - smoothstep(0.27, 0.34, y));
    const tTailMid = smoothstep(-0.485, -0.545, z);
    const tTailTip = smoothstep(-0.555, -0.615, z);
    weightBuf[7] = wTailRegion * (1 - tTailMid);
    weightBuf[8] = wTailRegion * tTailMid * (1 - tTailTip);
    weightBuf[9] = wTailRegion * tTailTip;

    // Orelhas esquerda e direita
    const wEarMask =
      smoothstep(0.575, 0.6, y) *
      smoothstep(0.036, 0.05, Math.abs(x)) *
      smoothstep(0.27, 0.3, z) *
      (1 - smoothstep(0.36, 0.39, z));
    const earLeft = smoothstep(-0.01, 0.01, x);
    weightBuf[5] = wEarMask * earLeft;
    weightBuf[6] = wEarMask * (1 - earLeft);

    // Pescoço e cabeça
    const wHeadNeck =
      smoothstep(0.22, 0.28, z) *
      smoothstep(0.36, 0.43, y) *
      (1 - wEarMask) *
      (1 - wTailRegion);
    const tHead = smoothstep(0.27, 0.34, z) * smoothstep(0.45, 0.51, y);
    weightBuf[3] = wHeadNeck * (1 - tHead);
    weightBuf[4] = wHeadNeck * tHead;

    // 4 patas articuladas (Ombro/Quadril -> Antebraço/Joelho -> Pata)
    const nonHeadTail = Math.max(0, 1 - wTailRegion - wEarMask - wHeadNeck);
    const legYMask = (1 - smoothstep(0.24, 0.34, y)) * nonHeadTail;
    const frontShare = smoothstep(-0.07, 0.05, z);
    const backShare = 1 - frontShare;
    const leftShare = smoothstep(-0.016, 0.016, x);
    const rightShare = 1 - leftShare;

    const pawShareF = 1 - smoothstep(0.055, 0.095, y);
    const foreShareF =
      smoothstep(0.055, 0.095, y) * (1 - smoothstep(0.175, 0.225, y));
    const shoShareF = Math.max(0, 1 - pawShareF - foreShareF);

    const wFL = legYMask * frontShare * leftShare;
    const wFR = legYMask * frontShare * rightShare;
    weightBuf[10] = wFL * shoShareF;
    weightBuf[11] = wFL * foreShareF;
    weightBuf[12] = wFL * pawShareF;
    weightBuf[13] = wFR * shoShareF;
    weightBuf[14] = wFR * foreShareF;
    weightBuf[15] = wFR * pawShareF;

    const pawShareB = 1 - smoothstep(0.05, 0.09, y);
    const kneeShareB =
      smoothstep(0.05, 0.09, y) * (1 - smoothstep(0.18, 0.235, y));
    const hipShareB = Math.max(0, 1 - pawShareB - kneeShareB);

    const wBL = legYMask * backShare * leftShare;
    const wBR = legYMask * backShare * rightShare;
    weightBuf[16] = wBL * hipShareB;
    weightBuf[17] = wBL * kneeShareB;
    weightBuf[18] = wBL * pawShareB;
    weightBuf[19] = wBR * hipShareB;
    weightBuf[20] = wBR * kneeShareB;
    weightBuf[21] = wBR * pawShareB;

    // Coluna/Tronco residual distribuído suavemente entre Pélvis, Lombar e Tórax
    const used =
      weightBuf[3] +
      weightBuf[4] +
      weightBuf[5] +
      weightBuf[6] +
      weightBuf[7] +
      weightBuf[8] +
      weightBuf[9] +
      weightBuf[10] +
      weightBuf[11] +
      weightBuf[12] +
      weightBuf[13] +
      weightBuf[14] +
      weightBuf[15] +
      weightBuf[16] +
      weightBuf[17] +
      weightBuf[18] +
      weightBuf[19] +
      weightBuf[20] +
      weightBuf[21];
    const torsoBudget = Math.max(0, 1 - used);
    const wChestTorso = smoothstep(0.02, 0.14, z);
    const wPelvisTorso = 1 - smoothstep(-0.18, -0.06, z);
    const wSpineTorso = Math.max(0, 1 - wChestTorso - wPelvisTorso);
    const tSum = Math.max(1e-5, wChestTorso + wPelvisTorso + wSpineTorso);
    weightBuf[0] = torsoBudget * (wPelvisTorso / tSum);
    weightBuf[1] = torsoBudget * (wSpineTorso / tSum);
    weightBuf[2] = torsoBudget * (wChestTorso / tSum);

    let i0 = 0, i1 = 0, i2 = 0, i3 = 0;
    let w0 = 0, w1 = 0, w2 = 0, w3 = 0;
    for (let b = 0; b < boneSpecs.length; b++) {
      const w = weightBuf[b];
      if (w <= 1e-5) continue;
      if (w > w0) {
        w3 = w2; i3 = i2;
        w2 = w1; i2 = i1;
        w1 = w0; i1 = i0;
        w0 = w; i0 = b;
      } else if (w > w1) {
        w3 = w2; i3 = i2;
        w2 = w1; i2 = i1;
        w1 = w; i1 = b;
      } else if (w > w2) {
        w3 = w2; i3 = i2;
        w2 = w; i2 = b;
      } else if (w > w3) {
        w3 = w; i3 = b;
      }
    }
    const sum = w0 + w1 + w2 + w3;
    const inv = sum > 1e-5 ? 1 / sum : 0;
    const base = i * 4;
    if (inv > 0) {
      skinIndices[base] = i0;
      skinIndices[base + 1] = i1;
      skinIndices[base + 2] = i2;
      skinIndices[base + 3] = i3;
      skinWeights[base] = w0 * inv;
      skinWeights[base + 1] = w1 * inv;
      skinWeights[base + 2] = w2 * inv;
      skinWeights[base + 3] = w3 * inv;
    } else {
      skinIndices[base] = 0;
      skinWeights[base] = 1;
    }
  }

  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));

  const skinnedMesh = new THREE.SkinnedMesh(geo, mesh.material);
  skinnedMesh.name = mesh.name;
  skinnedMesh.position.set(0, 0, 0);
  skinnedMesh.quaternion.identity();
  skinnedMesh.scale.set(1, 1, 1);
  skinnedMesh.castShadow = true;
  skinnedMesh.receiveShadow = true;
  skinnedMesh.frustumCulled = false;

  parent.remove(mesh);
  parent.add(skinnedMesh);
  parent.add(bones[0]);
  root.updateMatrixWorld(true);

  const skeleton = new THREE.Skeleton(bones);
  skinnedMesh.bind(skeleton, skinnedMesh.matrixWorld.clone());
}

export function preloadTigreModel(): Promise<CachedHeroGlbTemplate> {
  if (tigreTemplateReady) return Promise.resolve(tigreTemplateReady);
  if (!tigreTemplatePromise) {
    tigreTemplatePromise = loadHeroGlbTemplate(tigreGlbUrl, 1.18).then(
      (tpl) => {
        buildTigreSkinnedScene(tpl.scene);
        tigreTemplateReady = tpl;
        return tpl;
      },
    );
  }
  return tigreTemplatePromise;
}

export function preloadSlimeModel(): Promise<CachedHeroGlbTemplate> {
  if (slimeTemplateReady) return Promise.resolve(slimeTemplateReady);
  if (!slimeTemplatePromise) {
    slimeTemplatePromise = loadHeroGlbTemplate(slimeGlbUrl, 0.86).then(
      (tpl) => {
        tpl.scene.updateMatrixWorld(true);
        const identityMat = new THREE.Matrix4();
        tpl.scene.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const m = obj as THREE.Mesh;
            m.updateMatrix();
            if (!m.matrix.equals(identityMat)) {
              const bakedGeo = m.geometry.clone();
              bakedGeo.userData.__sharedGlbAsset = true;
              bakedGeo.applyMatrix4(m.matrix);
              m.geometry = bakedGeo;
              m.position.set(0, 0, 0);
              m.quaternion.identity();
              m.scale.set(1, 1, 1);
              m.updateMatrix();
            }
          }
        });
        tpl.scene.updateMatrixWorld(true);
        _martinsBox.setFromObject(tpl.scene);
        _martinsBox.getSize(_martinsSize);
        _martinsBox.getCenter(_martinsCenter);
        const rawH = Math.max(0.1, _martinsSize.y);
        const scale = 0.86 / rawH;
        const bakedTpl: CachedHeroGlbTemplate = {
          scene: tpl.scene,
          scale,
          offsetX: -_martinsCenter.x * scale,
          offsetY: -_martinsBox.min.y * scale,
          offsetZ: -_martinsCenter.z * scale,
        };
        slimeTemplateReady = bakedTpl;
        return bakedTpl;
      },
    );
  }
  return slimeTemplatePromise;
}

export function preloadAllNewHeroModels(): Promise<CachedHeroGlbTemplate[]> {
  return Promise.all([
    preloadBielModel(),
    preloadArianaModel(),
    preloadAnchieModel(),
    preloadBaldurModel(),
    preloadHarleyModel(),
    preloadSandraModel(),
    preloadTaigaModel(),
    preloadTigreModel(),
    preloadTekaModel(),
    preloadTheoModel(),
    preloadColossoFrancisModel(),
    preloadSlimeModel(),
  ]);
}

function captureMartinsBone(
  root: THREE.Object3D,
  nameOrSuffix: string,
): MartinsBoneHandle | undefined {
  const clean = nameOrSuffix.replace(/^mixamorig:?/, '');
  const bone =
    root.getObjectByName(`mixamorig${clean}`) ??
    root.getObjectByName(`mixamorig:${clean}`) ??
    root.getObjectByName(nameOrSuffix);
  if (!bone) return undefined;
  const wq = new THREE.Quaternion();
  bone.getWorldQuaternion(wq);
  return {
    bone,
    restQuat: bone.quaternion.clone(),
    restWorldQuat: wq.clone(),
    restWorldQuatInv: wq.clone().invert(),
  };
}

function captureMartinsFingers(
  root: THREE.Object3D,
  side: 'Left' | 'Right',
): MartinsFingerBone[] {
  const out: MartinsFingerBone[] = [];
  const fingers = ['Index', 'Middle', 'Ring', 'Pinky'] as const;
  for (const finger of fingers) {
    for (const level of [1, 2, 3] as const) {
      const handle = captureMartinsBone(root, `${side}Hand${finger}${level}`);
      if (handle) {
        out.push({ handle, level, isThumb: false, fingerName: finger });
      }
    }
  }
  for (const level of [1, 2] as const) {
    const handle = captureMartinsBone(root, `${side}HandThumb${level}`);
    if (handle) {
      out.push({ handle, level, isThumb: true, fingerName: 'Thumb' });
    }
  }
  return out;
}

export function poseMartinsBone(
  handle: MartinsBoneHandle | undefined,
  rx: number,
  ry: number,
  rz: number,
): void {
  if (!handle) return;
  _martinsEuler.set(rx, ry, rz, 'YXZ');
  _martinsQuatChar.setFromEuler(_martinsEuler);
  _martinsQuatDelta
    .copy(handle.restWorldQuatInv)
    .multiply(_martinsQuatChar)
    .multiply(handle.restWorldQuat);
  handle.bone.quaternion.copy(handle.restQuat).multiply(_martinsQuatDelta);
}

export function setMartinsFistCurl(
  mp: { leftFingers: MartinsFingerBone[]; rightFingers: MartinsFingerBone[] },
  curl: number,
): void {
  const c = THREE.MathUtils.clamp(curl, 0, 1);
  for (let i = 0; i < mp.leftFingers.length; i++) {
    const f = mp.leftFingers[i];
    if (f.isThumb) {
      poseMartinsBone(
        f.handle,
        c * 0.48,
        c * 0.36,
        -c * (f.level === 1 ? 0.72 : 0.88),
      );
    } else {
      const angle = f.level === 1 ? 1.42 : f.level === 2 ? 1.54 : 1.24;
      poseMartinsBone(f.handle, 0, 0, -c * angle);
    }
  }
  for (let i = 0; i < mp.rightFingers.length; i++) {
    const f = mp.rightFingers[i];
    if (f.isThumb) {
      poseMartinsBone(
        f.handle,
        c * 0.48,
        -c * 0.36,
        c * (f.level === 1 ? 0.72 : 0.88),
      );
    } else {
      const angle = f.level === 1 ? 1.42 : f.level === 2 ? 1.54 : 1.24;
      poseMartinsBone(f.handle, 0, 0, c * angle);
    }
  }
}

type BielRightGesture =
  | 'default'
  | 'two_finger_point'
  | 'index_point'
  | 'pinch_squeeze'
  | 'open_write'
  | 'fist';

function setBielHandGesture(
  fingers: MartinsFingerBone[],
  side: 'Left' | 'Right',
  gesture: BielRightGesture,
  squeezeAmt = 0.85,
): void {
  const sign = side === 'Left' ? -1 : 1;
  for (let i = 0; i < fingers.length; i++) {
    const f = fingers[i];
    let c = 0.25;
    if (gesture === 'two_finger_point') {
      c =
        f.fingerName === 'Index' || f.fingerName === 'Middle'
          ? 0.03
          : f.fingerName === 'Thumb'
            ? 0.72
            : 0.96;
    } else if (gesture === 'index_point') {
      c =
        f.fingerName === 'Index'
          ? 0.03
          : f.fingerName === 'Thumb'
            ? 0.72
            : 0.96;
    } else if (gesture === 'pinch_squeeze') {
      c = THREE.MathUtils.clamp(squeezeAmt, 0.1, 1.0);
    } else if (gesture === 'open_write') {
      c =
        f.fingerName === 'Index'
          ? 0.42
          : f.fingerName === 'Thumb'
            ? 0.54
            : 0.28;
    } else if (gesture === 'fist') {
      c = 1.0;
    }
    if (f.isThumb) {
      poseMartinsBone(
        f.handle,
        c * 0.48,
        -sign * c * 0.36,
        sign * c * (f.level === 1 ? 0.72 : 0.88),
      );
    } else {
      const angle = f.level === 1 ? 1.42 : f.level === 2 ? 1.54 : 1.24;
      poseMartinsBone(f.handle, 0, 0, sign * c * angle);
    }
  }
}

function sampleMartinsWalkLeg(theta: number): {
  hipX: number;
  kneeX: number;
  footX: number;
  toeX: number;
} {
  const s = Math.sin(theta);
  const c = Math.cos(theta);
  // Coxa: avança na batida de calcanhar (theta=0 -> -0.37) e empurra atrás no impulso (theta=pi -> +0.29)
  const hipX = -0.33 * c - 0.05 * s - 0.04;

  // Joelho: absorção leve na pisada, quase estendido no apoio médio, flexão limpa só na fase de balanço
  const impactFlex = Math.pow(Math.max(0, Math.sin(theta + 0.45)), 2.2) * 0.11;
  const swingBell = Math.pow(Math.max(0, -Math.sin(theta + 0.22)), 1.45);
  const kneeX = 0.06 + impactFlex + 0.62 * swingBell;

  // Tornozelo: dorsiflexão no ataque de calcanhar e no balanço; extensão no impulso de saída
  const heelStrike = Math.pow(Math.max(0, Math.cos(theta + 0.1)), 3.0);
  const pushOff = Math.pow(Math.max(0, -Math.cos(theta - 0.2)), 2.5);
  const footX = -0.02 - 0.16 * heelStrike + 0.24 * pushOff - 0.2 * swingBell;
  const toeX = -0.22 * pushOff + 0.06 * heelStrike;

  return { hipX, kneeX, footX, toeX };
}

export function applyMartinsCombatAnimation(
  mp: MartinsAnimParts,
  params: {
    elapsed: number;
    walkPhase: number;
    runBlend: number;
    turnLean: number;
    boxerIdlePulse: number;
    attackProgress: number | null;
    comboStep: number;
    skillKind?: string | null;
    skillProgress?: number | null;
    skillVariant?: 'cast' | 'recast' | 'stepA' | 'stepB' | null;
    empoweredStrikeForm?: MartinsStrikeForm | null;
    martinsCapoeiraStep?: number | null;
    martinsGuardActive?: boolean;
    martinsRodaKind?: 'soco' | 'cotovelada' | 'joelhada' | 'chute' | 'final' | null;
    martinsRodaStep?: number;
    dashProgress?: number | null;
    hurtIntensity?: number;
  },
): void {
  if (!mp.loaded) return;
  const {
    elapsed,
    walkPhase,
    runBlend,
    turnLean,
    boxerIdlePulse,
    attackProgress,
    comboStep,
    skillKind,
    skillProgress,
    skillVariant,
    empoweredStrikeForm,
    martinsCapoeiraStep,
    martinsGuardActive = false,
    martinsRodaKind,
    martinsRodaStep = 0,
    dashProgress,
    hurtIntensity = 0,
  } = params;
  const idleFactor = 1 - runBlend;
  const weave = boxerIdlePulse === 0 ? 0 : Math.sin(elapsed * 2.4);

  // Ciclo biomecânico de passada: pé direito ataca em walkPhase=0, esquerdo em walkPhase=PI
  const rGait = sampleMartinsWalkLeg(walkPhase);
  const lGait = sampleMartinsWalkLeg(walkPhase + Math.PI);
  const phaseCos = Math.cos(walkPhase);
  const phaseSin = Math.sin(walkPhase);
  const walkComY = -0.024 * Math.cos(walkPhase * 2) - 0.012;

  let modelY =
    Math.abs(boxerIdlePulse) * 0.015 * idleFactor + walkComY * runBlend;
  let modelZ = 0;
  let modelRootRotY = 0;

  let hipPitch = 0.05 * idleFactor + 0.04 * runBlend;
  let hipYaw =
    (-0.22 + boxerIdlePulse * 0.06 + weave * 0.04) * idleFactor +
    0.08 * phaseCos * runBlend;
  let hipRoll =
    weave * 0.025 * idleFactor -
    0.035 * phaseSin * runBlend +
    turnLean * 0.45;

  // Base de boxe/capoeira escalonada em idle + passada firme em movimento
  let leftHipX = -0.22 * idleFactor + lGait.hipX * runBlend;
  let leftHipY = 0.08 * idleFactor + 0.02 * runBlend;
  let leftHipZ = -0.025 * runBlend;
  let rightHipX = 0.12 * idleFactor + rGait.hipX * runBlend;
  let rightHipY = -0.08 * idleFactor - 0.02 * runBlend;
  let rightHipZ = 0.025 * runBlend;

  let leftKneeX = 0.42 * idleFactor + lGait.kneeX * runBlend;
  let rightKneeX = 0.34 * idleFactor + rGait.kneeX * runBlend;

  let leftFootX = -0.18 * idleFactor + lGait.footX * runBlend;
  let rightFootX = -0.36 * idleFactor + rGait.footX * runBlend;
  let leftToeX = 0.05 * idleFactor + lGait.toeX * runBlend;
  let rightToeX = 0.24 * idleFactor + rGait.toeX * runBlend;

  let spinePitch = 0.09 * idleFactor + 0.09 * runBlend;
  let spineYaw =
    (0.18 + boxerIdlePulse * 0.05) * idleFactor - 0.13 * phaseCos * runBlend;
  let spineRoll =
    weave * 0.035 * idleFactor +
    0.025 * phaseSin * runBlend +
    turnLean * 0.6;

  let neckPitch = -0.04 * idleFactor - 0.04 * runBlend;
  let headPitch = -0.05 * idleFactor - 0.05 * runBlend;
  let headYaw =
    (-0.12 - boxerIdlePulse * 0.03) * idleFactor +
    0.07 * phaseCos * runBlend;
  let headRoll = -spineRoll * 0.45;

  // Em idle: guarda de boxe na altura do rosto; andando: balanço natural alternado dos braços ao lado do corpo
  let lShoulderY = -0.1 * idleFactor - 0.05 * phaseCos * runBlend;
  let lShoulderZ = -0.02 * idleFactor;
  let lArmX =
    -0.12 * idleFactor + (-0.44 * phaseCos + 0.02) * runBlend;
  let lArmY =
    (-0.48 + boxerIdlePulse * 0.04) * idleFactor - 0.04 * phaseCos * runBlend;
  let lArmZ = -0.82 * idleFactor - 1.27 * runBlend;
  let lForeArmX = 0.38 * idleFactor;
  let lForeArmY =
    -1.85 * idleFactor - (0.52 + 0.22 * phaseCos) * runBlend;
  let lForeArmZ = 0.28 * idleFactor;
  let lHandX = 0.1 * idleFactor;
  let lHandY = -0.15 * idleFactor;
  let lHandZ = 0;

  let rShoulderY = 0.1 * idleFactor - 0.05 * phaseCos * runBlend;
  let rShoulderZ = 0.02 * idleFactor;
  let rArmX =
    -0.1 * idleFactor + (0.44 * phaseCos + 0.02) * runBlend;
  let rArmY =
    (0.46 - boxerIdlePulse * 0.04) * idleFactor - 0.04 * phaseCos * runBlend;
  let rArmZ = 0.84 * idleFactor + 1.27 * runBlend;
  let rForeArmX = 0.42 * idleFactor;
  let rForeArmY =
    1.92 * idleFactor + (0.52 - 0.22 * phaseCos) * runBlend;
  let rForeArmZ = -0.28 * idleFactor;
  let rHandX = 0.1 * idleFactor;
  let rHandY = 0.15 * idleFactor;
  let rHandZ = 0;

  let fistCurl = 1.0;

  const applyDirectPunch = (p: number, leftSide: boolean, power = 1.0) => {
    const sign = leftSide ? -1 : 1;
    if (p < 0.2) {
      const ease = Math.sin(((p / 0.2) * Math.PI) / 2);
      spineYaw = THREE.MathUtils.lerp(spineYaw, -sign * 0.28 * power, ease);
      hipYaw = THREE.MathUtils.lerp(hipYaw, -sign * 0.18 * power, ease);
      if (leftSide) {
        lShoulderY = THREE.MathUtils.lerp(lShoulderY, 0.08, ease);
        lArmY = THREE.MathUtils.lerp(lArmY, -0.32, ease);
        lArmZ = THREE.MathUtils.lerp(lArmZ, -0.86, ease);
      } else {
        rShoulderY = THREE.MathUtils.lerp(rShoulderY, -0.12, ease);
        rArmY = THREE.MathUtils.lerp(rArmY, 0.1, ease);
        rArmZ = THREE.MathUtils.lerp(rArmZ, 0.9, ease);
      }
    } else if (p < 0.56) {
      const snap = 1 - Math.pow(1 - (p - 0.2) / 0.36, 2.4);
      modelZ += (0.08 + 0.05 * power) * snap;
      spineYaw = THREE.MathUtils.lerp(-sign * 0.28 * power, sign * 0.48 * power, snap);
      spinePitch = THREE.MathUtils.lerp(spinePitch, 0.24 * power, snap);
      hipYaw = THREE.MathUtils.lerp(-sign * 0.18 * power, sign * 0.24 * power, snap);
      if (leftSide) {
        lShoulderY = THREE.MathUtils.lerp(0.08, -0.34, snap);
        lArmX = THREE.MathUtils.lerp(lArmX, 0, snap);
        lArmY = THREE.MathUtils.lerp(-0.32, -1.2, snap);
        lArmZ = THREE.MathUtils.lerp(-0.86, -0.05, snap);
        lForeArmX = THREE.MathUtils.lerp(lForeArmX, 0, snap);
        lForeArmY = THREE.MathUtils.lerp(lForeArmY, -0.04, snap);
        lForeArmZ = THREE.MathUtils.lerp(lForeArmZ, 0, snap);
        lHandZ = 0.3 * snap;
        rArmY = THREE.MathUtils.lerp(rArmY, 0.56, snap);
        rArmZ = THREE.MathUtils.lerp(rArmZ, 0.92, snap);
        rForeArmY = THREE.MathUtils.lerp(rForeArmY, 1.98, snap);
        headYaw = THREE.MathUtils.lerp(headYaw, 0.42, snap);
      } else {
        rShoulderY = THREE.MathUtils.lerp(-0.12, 0.36, snap);
        rArmX = THREE.MathUtils.lerp(rArmX, -0.04, snap);
        rArmY = THREE.MathUtils.lerp(0.1, 1.18, snap);
        rArmZ = THREE.MathUtils.lerp(0.9, 0.05, snap);
        rForeArmX = THREE.MathUtils.lerp(rForeArmX, 0, snap);
        rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.04, snap);
        rForeArmZ = THREE.MathUtils.lerp(rForeArmZ, 0, snap);
        rHandZ = -0.34 * snap;
        lArmY = THREE.MathUtils.lerp(lArmY, -0.56, snap);
        lArmZ = THREE.MathUtils.lerp(lArmZ, -0.92, snap);
        lForeArmY = THREE.MathUtils.lerp(lForeArmY, -1.96, snap);
        headYaw = THREE.MathUtils.lerp(headYaw, -0.46, snap);
      }
    } else {
      const rec = 1 - Math.pow((p - 0.56) / 0.44, 0.72);
      modelZ += (0.08 + 0.05 * power) * rec;
      spineYaw = THREE.MathUtils.lerp(spineYaw, sign * 0.48 * power, rec);
      spinePitch = THREE.MathUtils.lerp(spinePitch, 0.24 * power, rec);
      if (leftSide) {
        lShoulderY = THREE.MathUtils.lerp(lShoulderY, -0.34, rec);
        lArmY = THREE.MathUtils.lerp(lArmY, -1.2, rec);
        lArmZ = THREE.MathUtils.lerp(lArmZ, -0.05, rec);
        lForeArmX = THREE.MathUtils.lerp(lForeArmX, 0, rec);
        lForeArmY = THREE.MathUtils.lerp(lForeArmY, -0.04, rec);
        lForeArmZ = THREE.MathUtils.lerp(lForeArmZ, 0, rec);
        headYaw = THREE.MathUtils.lerp(headYaw, 0.42, rec);
      } else {
        rShoulderY = THREE.MathUtils.lerp(rShoulderY, 0.36, rec);
        rArmY = THREE.MathUtils.lerp(rArmY, 1.18, rec);
        rArmZ = THREE.MathUtils.lerp(rArmZ, 0.05, rec);
        rForeArmX = THREE.MathUtils.lerp(rForeArmX, 0, rec);
        rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.04, rec);
        rForeArmZ = THREE.MathUtils.lerp(rForeArmZ, 0, rec);
        headYaw = THREE.MathUtils.lerp(headYaw, -0.46, rec);
      }
    }
  };

  const applySpinningElbow = (p: number, fullSpin: boolean) => {
    const spinTurns = fullSpin ? Math.PI * 2 : Math.PI * 1.15;
    if (p < 0.24) {
      const ease = Math.sin(((p / 0.24) * Math.PI) / 2);
      modelY -= 0.08 * ease;
      hipYaw = THREE.MathUtils.lerp(hipYaw, -0.42, ease);
      spineYaw = THREE.MathUtils.lerp(spineYaw, -0.52, ease);
      leftKneeX += 0.28 * ease;
      rightKneeX += 0.22 * ease;
      rArmY = THREE.MathUtils.lerp(rArmY, 0.12, ease);
      rArmZ = THREE.MathUtils.lerp(rArmZ, 0.35, ease);
      rForeArmY = THREE.MathUtils.lerp(rForeArmY, 2.25, ease);
    } else if (p < 0.68) {
      const snap = 1 - Math.pow(1 - (p - 0.24) / 0.44, 2.1);
      modelRootRotY = snap * spinTurns;
      modelZ += 0.1 * Math.sin(snap * Math.PI);
      hipYaw = THREE.MathUtils.lerp(-0.42, 0.46, snap);
      spineYaw = THREE.MathUtils.lerp(-0.52, 0.56, snap);
      spinePitch = THREE.MathUtils.lerp(spinePitch, 0.22, snap);
      rShoulderY = THREE.MathUtils.lerp(rShoulderY, 0.34, snap);
      rArmX = THREE.MathUtils.lerp(rArmX, -0.18, snap);
      rArmY = THREE.MathUtils.lerp(0.12, 1.32, snap);
      rArmZ = THREE.MathUtils.lerp(0.35, 0.08, snap);
      rForeArmX = THREE.MathUtils.lerp(rForeArmX, 0.1, snap);
      rForeArmY = THREE.MathUtils.lerp(2.25, 2.15, snap);
      rForeArmZ = THREE.MathUtils.lerp(rForeArmZ, -0.2, snap);
      lArmY = THREE.MathUtils.lerp(lArmY, -0.46, snap);
      lArmZ = THREE.MathUtils.lerp(lArmZ, -0.82, snap);
      lForeArmY = THREE.MathUtils.lerp(lForeArmY, -1.9, snap);
      headYaw = THREE.MathUtils.lerp(headYaw, -0.35, snap);
    } else {
      const rec = 1 - Math.pow((p - 0.68) / 0.32, 0.72);
      modelRootRotY = spinTurns;
      spineYaw = THREE.MathUtils.lerp(spineYaw, 0.56, rec);
      rArmY = THREE.MathUtils.lerp(rArmY, 1.32, rec);
      rArmZ = THREE.MathUtils.lerp(rArmZ, 0.08, rec);
      rForeArmY = THREE.MathUtils.lerp(rForeArmY, 2.15, rec);
    }
  };

  const applyCircularKick = (p: number, leaping = false) => {
    if (p < 0.25) {
      const ease = Math.sin(((p / 0.25) * Math.PI) / 2);
      modelY -= 0.09 * ease;
      hipYaw = THREE.MathUtils.lerp(hipYaw, -0.35, ease);
      leftKneeX += 0.35 * ease;
      rightHipX = THREE.MathUtils.lerp(rightHipX, -0.38, ease);
      rightKneeX = THREE.MathUtils.lerp(rightKneeX, 0.92, ease);
      spinePitch = THREE.MathUtils.lerp(spinePitch, 0.16, ease);
      lArmZ = THREE.MathUtils.lerp(lArmZ, -0.68, ease);
      rArmZ = THREE.MathUtils.lerp(rArmZ, 0.68, ease);
    } else if (p < 0.68) {
      const arc = (p - 0.25) / 0.43;
      const snap = Math.sin(arc * Math.PI * 0.85);
      modelRootRotY = arc * Math.PI * 0.92;
      if (leaping) {
        modelY += 0.26 * Math.sin(arc * Math.PI);
      } else {
        modelY += 0.06 * Math.sin(arc * Math.PI);
      }
      hipPitch = THREE.MathUtils.lerp(hipPitch, -0.22, snap);
      hipRoll = THREE.MathUtils.lerp(hipRoll, -0.34, snap);
      hipYaw = THREE.MathUtils.lerp(-0.35, 0.62, snap);
      spinePitch = THREE.MathUtils.lerp(spinePitch, -0.18, snap);
      spineRoll = THREE.MathUtils.lerp(spineRoll, -0.28, snap);
      leftHipX = THREE.MathUtils.lerp(leftHipX, 0.1, snap);
      leftKneeX = THREE.MathUtils.lerp(leftKneeX, leaping ? 0.56 : 0.24, snap);
      // Chute circular varrendo alto com a perna direita
      const sweepZ = THREE.MathUtils.lerp(-0.35, 0.62, arc);
      rightHipX = THREE.MathUtils.lerp(rightHipX, -1.28 - (leaping ? 0.18 : 0), snap);
      rightHipZ = THREE.MathUtils.lerp(rightHipZ, sweepZ, snap);
      rightKneeX = THREE.MathUtils.lerp(rightKneeX, 0.22, snap);
      rightFootX = THREE.MathUtils.lerp(rightFootX, 0.28, snap);
      lArmY = THREE.MathUtils.lerp(lArmY, -0.35, snap);
      lArmZ = THREE.MathUtils.lerp(lArmZ, -0.45, snap);
      rArmY = THREE.MathUtils.lerp(rArmY, 0.35, snap);
      rArmZ = THREE.MathUtils.lerp(rArmZ, 0.45, snap);
      headYaw = THREE.MathUtils.lerp(headYaw, -0.45, snap);
    } else {
      const rec = 1 - Math.pow((p - 0.68) / 0.32, 0.72);
      modelRootRotY = THREE.MathUtils.lerp(Math.PI * 0.92, Math.PI * 2, 1 - rec);
      hipRoll = THREE.MathUtils.lerp(hipRoll, -0.34, rec);
      rightHipX = THREE.MathUtils.lerp(rightHipX, -1.28, rec);
      rightKneeX = THREE.MathUtils.lerp(rightKneeX, 0.22, rec);
    }
  };

  if (dashProgress !== null && dashProgress !== undefined) {
    // Dash: esquiva veloz baixa com tronco inclinado e guarda compacta
    const p = dashProgress;
    const surge = p < 0.72 ? Math.sin(((p / 0.72) * Math.PI) / 2) : 1 - (p - 0.72) / 0.28;
    modelY -= 0.12 * surge;
    modelZ += 0.08 * surge;
    hipPitch = THREE.MathUtils.lerp(hipPitch, 0.24, surge);
    hipYaw = THREE.MathUtils.lerp(hipYaw, -0.16, surge);
    leftHipX = THREE.MathUtils.lerp(leftHipX, -0.62, surge);
    leftKneeX = THREE.MathUtils.lerp(leftKneeX, 0.94, surge);
    leftFootX = THREE.MathUtils.lerp(leftFootX, -0.3, surge);
    rightHipX = THREE.MathUtils.lerp(rightHipX, 0.36, surge);
    rightKneeX = THREE.MathUtils.lerp(rightKneeX, 0.56, surge);
    rightFootX = THREE.MathUtils.lerp(rightFootX, -0.45, surge);
    spinePitch = THREE.MathUtils.lerp(spinePitch, 0.36, surge);
    neckPitch = THREE.MathUtils.lerp(neckPitch, -0.18, surge);
    headPitch = THREE.MathUtils.lerp(headPitch, -0.16, surge);
    lArmY = THREE.MathUtils.lerp(lArmY, -0.42, surge);
    lArmZ = THREE.MathUtils.lerp(lArmZ, -0.95, surge);
    lForeArmY = THREE.MathUtils.lerp(lForeArmY, -1.95, surge);
    rArmY = THREE.MathUtils.lerp(rArmY, 0.42, surge);
    rArmZ = THREE.MathUtils.lerp(rArmZ, 0.95, surge);
    rForeArmY = THREE.MathUtils.lerp(rForeArmY, 1.95, surge);
  } else if (skillProgress !== null && skillProgress !== undefined && skillKind) {
    const p = skillProgress;
    if (skillKind === 'bolaDeFogo') {
      // Q — Sequência de Capoeira: (1) Soco direto rápido, (2) Cotovelada giratória, (3) Chute circular
      const step = martinsCapoeiraStep === 2 || martinsCapoeiraStep === 3 ? martinsCapoeiraStep : 1;
      if (step === 1) {
        applyDirectPunch(p, false, 1.1);
      } else if (step === 2) {
        applySpinningElbow(p, true);
      } else {
        applyCircularKick(p, false);
      }
    } else if (skillKind === 'estacaDeGelo') {
      if (skillVariant === 'recast') {
        // W Contra-ataque: cotovelada rápida seguida de soco pesado no abdômen
        if (p < 0.46) {
          applySpinningElbow(p / 0.46, false);
        } else {
          const punchP = (p - 0.46) / 0.54;
          applyDirectPunch(punchP, false, 1.38);
          spinePitch = THREE.MathUtils.lerp(spinePitch, 0.34, Math.sin(punchP * Math.PI));
        }
      } else {
        // W — Guarda de Ferro: cruza os braços firmemente à frente do peito/rosto
        const brace = Math.sin(Math.min(1, p * 2.2) * (Math.PI / 2));
        modelY -= 0.065 * brace;
        hipPitch = THREE.MathUtils.lerp(hipPitch, 0.14, brace);
        leftKneeX += 0.24 * brace;
        rightKneeX += 0.24 * brace;
        spinePitch = THREE.MathUtils.lerp(spinePitch, 0.16, brace);
        lShoulderY = THREE.MathUtils.lerp(lShoulderY, -0.22, brace);
        lArmX = THREE.MathUtils.lerp(lArmX, -0.18, brace);
        lArmY = THREE.MathUtils.lerp(lArmY, -1.04, brace);
        lArmZ = THREE.MathUtils.lerp(lArmZ, -0.35, brace);
        lForeArmX = THREE.MathUtils.lerp(lForeArmX, 0.28, brace);
        lForeArmY = THREE.MathUtils.lerp(lForeArmY, -1.58, brace);
        lForeArmZ = THREE.MathUtils.lerp(lForeArmZ, 0.4, brace);
        rShoulderY = THREE.MathUtils.lerp(rShoulderY, 0.22, brace);
        rArmX = THREE.MathUtils.lerp(rArmX, -0.18, brace);
        rArmY = THREE.MathUtils.lerp(rArmY, 1.04, brace);
        rArmZ = THREE.MathUtils.lerp(rArmZ, 0.35, brace);
        rForeArmX = THREE.MathUtils.lerp(rForeArmX, 0.28, brace);
        rForeArmY = THREE.MathUtils.lerp(rForeArmY, 1.58, brace);
        rForeArmZ = THREE.MathUtils.lerp(rForeArmZ, -0.4, brace);
      }
    } else if (skillKind === 'laminaDeAgua') {
      // E — Passo Entre Mundos: agachamento baixo tocando o chão com uma mão -> clarão e onda de energia
      if (p < 0.42) {
        const crouch = Math.sin(((p / 0.42) * Math.PI) / 2);
        modelY -= 0.34 * crouch;
        hipPitch = THREE.MathUtils.lerp(hipPitch, 0.48, crouch);
        leftHipX = THREE.MathUtils.lerp(leftHipX, -0.92, crouch);
        leftKneeX = THREE.MathUtils.lerp(leftKneeX, 1.48, crouch);
        leftFootX = THREE.MathUtils.lerp(leftFootX, -0.52, crouch);
        rightHipX = THREE.MathUtils.lerp(rightHipX, -0.68, crouch);
        rightKneeX = THREE.MathUtils.lerp(rightKneeX, 1.32, crouch);
        rightFootX = THREE.MathUtils.lerp(rightFootX, -0.52, crouch);
        spinePitch = THREE.MathUtils.lerp(spinePitch, 0.62, crouch);
        spineYaw = THREE.MathUtils.lerp(spineYaw, 0.25, crouch);
        rArmX = THREE.MathUtils.lerp(rArmX, 0.45, crouch);
        rArmY = THREE.MathUtils.lerp(rArmY, 0.52, crouch);
        rArmZ = THREE.MathUtils.lerp(rArmZ, 0.26, crouch);
        rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.14, crouch);
        lArmY = THREE.MathUtils.lerp(lArmY, -0.42, crouch);
        lArmZ = THREE.MathUtils.lerp(lArmZ, -0.78, crouch);
        lForeArmY = THREE.MathUtils.lerp(lForeArmY, -1.3, crouch);
        fistCurl = THREE.MathUtils.lerp(1.0, 0.12, crouch);
        headPitch = THREE.MathUtils.lerp(headPitch, -0.35, crouch);
      } else {
        const release = 1 - Math.pow((p - 0.42) / 0.58, 0.72);
        const burst = Math.sin(Math.min(1, (p - 0.42) / 0.32) * Math.PI);
        modelY -= 0.18 * release;
        spinePitch = THREE.MathUtils.lerp(spinePitch, -0.14, burst);
        lArmY = THREE.MathUtils.lerp(lArmY, -0.45, burst);
        lArmZ = THREE.MathUtils.lerp(lArmZ, -0.15, burst);
        lForeArmY = THREE.MathUtils.lerp(lForeArmY, -0.2, burst);
        rArmY = THREE.MathUtils.lerp(rArmY, 0.45, burst);
        rArmZ = THREE.MathUtils.lerp(rArmZ, 0.15, burst);
        rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.2, burst);
        fistCurl = 0.2;
      }
    } else {
      // R — Roda de Combate: sequência giratória de socos, cotoveladas, joelhadas e chutes + chute descendente final
      const rKind = martinsRodaKind ?? 'soco';
      if (rKind === 'final') {
        // Chute descendente (meia-lua de compasso / chute machado) com onda de choque
        if (p < 0.34) {
          const jump = Math.sin(((p / 0.34) * Math.PI) / 2);
          modelY += 0.3 * jump;
          hipPitch = THREE.MathUtils.lerp(hipPitch, -0.22, jump);
          spinePitch = THREE.MathUtils.lerp(spinePitch, -0.26, jump);
          leftKneeX = THREE.MathUtils.lerp(leftKneeX, 0.65, jump);
          rightHipX = THREE.MathUtils.lerp(rightHipX, -1.62, jump);
          rightKneeX = THREE.MathUtils.lerp(rightKneeX, 0.18, jump);
          lArmZ = THREE.MathUtils.lerp(lArmZ, -0.25, jump);
          rArmZ = THREE.MathUtils.lerp(rArmZ, 0.25, jump);
          headPitch = -0.15 * jump;
        } else if (p < 0.7) {
          const drop = Math.pow((p - 0.34) / 0.36, 1.5);
          modelY = THREE.MathUtils.lerp(0.3, -0.14, drop);
          hipPitch = THREE.MathUtils.lerp(-0.22, 0.22, drop);
          spinePitch = THREE.MathUtils.lerp(-0.26, 0.42, drop);
          leftHipX = THREE.MathUtils.lerp(leftHipX, -0.45, drop);
          leftKneeX = THREE.MathUtils.lerp(0.65, 0.94, drop);
          rightHipX = THREE.MathUtils.lerp(-1.62, 0.08, drop);
          rightKneeX = THREE.MathUtils.lerp(0.18, 0.62, drop);
          lArmZ = THREE.MathUtils.lerp(-0.25, -0.92, drop);
          rArmZ = THREE.MathUtils.lerp(0.25, 0.92, drop);
        } else {
          const rec = 1 - Math.pow((p - 0.7) / 0.3, 0.72);
          modelY -= 0.14 * rec;
          spinePitch = THREE.MathUtils.lerp(spinePitch, 0.42, rec);
          leftKneeX = THREE.MathUtils.lerp(leftKneeX, 0.94, rec);
        }
      } else if (rKind === 'cotovelada') {
        applySpinningElbow(p, false);
      } else if (rKind === 'joelhada') {
        const snap = Math.sin(Math.min(1, p * 1.15) * Math.PI);
        modelY += 0.08 * snap;
        modelZ += 0.12 * snap;
        hipPitch = THREE.MathUtils.lerp(hipPitch, -0.18, snap);
        spinePitch = THREE.MathUtils.lerp(spinePitch, 0.22, snap);
        rightHipX = THREE.MathUtils.lerp(rightHipX, -1.34, snap);
        rightKneeX = THREE.MathUtils.lerp(rightKneeX, 1.68, snap);
        lArmY = THREE.MathUtils.lerp(lArmY, -0.7, snap);
        lArmZ = THREE.MathUtils.lerp(lArmZ, -0.32, snap);
        rArmY = THREE.MathUtils.lerp(rArmY, 0.7, snap);
        rArmZ = THREE.MathUtils.lerp(rArmZ, 0.32, snap);
      } else if (rKind === 'chute') {
        applyCircularKick(p, false);
      } else {
        applyDirectPunch(p, martinsRodaStep % 2 === 1, 1.15);
      }
    }
  } else if (attackProgress !== null) {
    const p = attackProgress;
    if (empoweredStrikeForm) {
      // Golpe fortalecido (5 cargas de Cadência): animação exclusiva baseada no golpe anterior
      if (empoweredStrikeForm === 'cotovelada') {
        applySpinningElbow(p, true);
      } else if (empoweredStrikeForm === 'chute') {
        applyCircularKick(p, true);
      } else {
        applyDirectPunch(p, false, 1.35);
      }
    } else if (comboStep === 0) {
      // Golpe 1: Soco direto rápido
      applyDirectPunch(p, true, 1.0);
    } else if (comboStep === 1) {
      // Golpe 2: Cotovelada ágil
      applySpinningElbow(p, false);
    } else {
      // Golpe 3: Chute circular de impacto
      applyCircularKick(p, false);
    }
  } else if (martinsGuardActive) {
    // Postura de Guarda de Ferro ativa (braços cruzados em defesa frontal)
    modelY -= 0.045 * idleFactor;
    hipPitch += 0.08;
    leftKneeX += 0.18;
    rightKneeX += 0.18;
    spinePitch += 0.1;
    lShoulderY = -0.22;
    lArmX = -0.16;
    lArmY = -1.04;
    lArmZ = -0.34;
    lForeArmX = 0.26;
    lForeArmY = -1.56;
    lForeArmZ = 0.38;
    rShoulderY = 0.22;
    rArmX = -0.16;
    rArmY = 1.04;
    rArmZ = 0.34;
    rForeArmX = 0.26;
    rForeArmY = 1.56;
    rForeArmZ = -0.38;
  }

  // Reação rápida ao sofrer dano (hit-react)
  if (hurtIntensity > 0.02) {
    const flinch = Math.min(1, hurtIntensity);
    spinePitch -= 0.18 * flinch;
    neckPitch -= 0.16 * flinch;
    headPitch -= 0.14 * flinch;
    lArmZ = THREE.MathUtils.lerp(lArmZ, -0.92, flinch * 0.4);
    rArmZ = THREE.MathUtils.lerp(rArmZ, 0.92, flinch * 0.4);
  }

  // Respiração sutil adicional quando parado
  if (
    idleFactor > 0.5 &&
    attackProgress === null &&
    !skillKind &&
    (dashProgress === null || dashProgress === undefined)
  ) {
    modelY += Math.sin(elapsed * 2.5) * 0.004 * idleFactor;
  }

  mp.modelRoot.position.set(0, modelY, modelZ);
  mp.modelRoot.rotation.set(0, modelRootRotY, 0);
  poseMartinsBone(mp.hips, hipPitch, hipYaw, hipRoll);
  poseMartinsBone(mp.leftUpLeg, leftHipX, leftHipY, leftHipZ);
  poseMartinsBone(mp.rightUpLeg, rightHipX, rightHipY, rightHipZ);
  poseMartinsBone(mp.leftLeg, leftKneeX, 0, 0);
  poseMartinsBone(mp.rightLeg, rightKneeX, 0, 0);
  poseMartinsBone(mp.leftFoot, leftFootX, 0, 0);
  poseMartinsBone(mp.rightFoot, rightFootX, 0, 0);
  poseMartinsBone(mp.leftToeBase, leftToeX, 0, 0);
  poseMartinsBone(mp.rightToeBase, rightToeX, 0, 0);
  poseMartinsBone(mp.spine, spinePitch * 0.35, spineYaw * 0.35, spineRoll * 0.35);
  poseMartinsBone(mp.spine1, spinePitch * 0.3, spineYaw * 0.3, spineRoll * 0.3);
  poseMartinsBone(mp.spine2, spinePitch * 0.35, spineYaw * 0.35, spineRoll * 0.35);
  poseMartinsBone(mp.neck, neckPitch, headYaw * 0.35, headRoll * 0.35);
  poseMartinsBone(mp.head, headPitch, headYaw * 0.65, headRoll * 0.65);
  poseMartinsBone(mp.leftShoulder, 0, lShoulderY, lShoulderZ);
  poseMartinsBone(mp.leftArm, lArmX, lArmY, lArmZ);
  poseMartinsBone(mp.leftForeArm, lForeArmX, lForeArmY, lForeArmZ);
  poseMartinsBone(mp.leftHand, lHandX, lHandY, lHandZ);
  poseMartinsBone(mp.rightShoulder, 0, rShoulderY, rShoulderZ);
  poseMartinsBone(mp.rightArm, rArmX, rArmY, rArmZ);
  poseMartinsBone(mp.rightForeArm, rForeArmX, rForeArmY, rForeArmZ);
  poseMartinsBone(mp.rightHand, rHandX, rHandY, rHandZ);
  setMartinsFistCurl(mp, fistCurl);
}

export function applyElyCombatAnimation(
  ep: ElyAnimParts,
  params: {
    elapsed: number;
    walkPhase: number;
    runBlend: number;
    turnLean: number;
    idlePulse: number;
    attackProgress: number | null;
    comboStep: number;
    dashProgress?: number | null;
    hurtIntensity?: number;
  },
): void {
  if (!ep.loaded) return;
  const {
    elapsed,
    walkPhase,
    runBlend,
    turnLean,
    idlePulse,
    attackProgress,
    comboStep,
    dashProgress,
    hurtIntensity = 0,
  } = params;
  const idleFactor = 1 - runBlend;
  const breath = idlePulse === 0 ? 0 : Math.sin(elapsed * 2.4);

  // Ciclo biomecânico de passada ágil
  const rGait = sampleMartinsWalkLeg(walkPhase);
  const lGait = sampleMartinsWalkLeg(walkPhase + Math.PI);
  const phaseCos = Math.cos(walkPhase);
  const phaseSin = Math.sin(walkPhase);
  const walkComY = -0.02 * Math.cos(walkPhase * 2) - 0.01;

  let modelY =
    idlePulse * 0.012 * idleFactor + walkComY * runBlend;
  let modelZ = 0;

  let hipPitch = 0.04 * idleFactor + 0.06 * runBlend;
  let hipYaw =
    (-0.14 + breath * 0.04) * idleFactor + 0.1 * phaseCos * runBlend;
  let hipRoll =
    breath * 0.02 * idleFactor - 0.04 * phaseSin * runBlend + turnLean * 0.45;

  // Base leve de caçadora/assassina em idle + passada ágil em movimento
  let leftHipX = -0.1 * idleFactor + lGait.hipX * runBlend;
  let leftHipY = 0.05 * idleFactor + 0.02 * runBlend;
  let leftHipZ = -0.02 * runBlend;
  let rightHipX = 0.08 * idleFactor + rGait.hipX * runBlend;
  let rightHipY = -0.05 * idleFactor - 0.02 * runBlend;
  let rightHipZ = 0.02 * runBlend;

  let leftKneeX = 0.22 * idleFactor + lGait.kneeX * runBlend;
  let rightKneeX = 0.16 * idleFactor + rGait.kneeX * runBlend;

  let leftFootX = -0.1 * idleFactor + lGait.footX * runBlend;
  let rightFootX = -0.14 * idleFactor + rGait.footX * runBlend;

  let spinePitch = 0.06 * idleFactor + 0.14 * runBlend;
  let spineYaw =
    (0.14 + breath * 0.04) * idleFactor - 0.16 * phaseCos * runBlend;
  let spineRoll =
    breath * 0.025 * idleFactor + 0.03 * phaseSin * runBlend + turnLean * 0.65;

  let headPitch = -0.04 * idleFactor - 0.08 * runBlend;
  let headYaw =
    (-0.1 + breath * 0.03) * idleFactor + 0.08 * phaseCos * runBlend;
  let headRoll = -spineRoll * 0.45;

  // Em idle: braços abaixados em guarda ágil; andando: balanço alternado natural
  let lArmX = -0.08 * idleFactor + (-0.48 * phaseCos + 0.04) * runBlend;
  let lArmY =
    (-0.28 + breath * 0.04) * idleFactor - 0.08 * phaseCos * runBlend;
  let lArmZ = -1.14 * idleFactor - 1.24 * runBlend;
  let lForeArmX = 0.18 * idleFactor;
  let lForeArmY = -0.78 * idleFactor - (0.58 + 0.24 * phaseCos) * runBlend;
  let lForeArmZ = 0.12 * idleFactor;

  let rArmX = -0.06 * idleFactor + (0.48 * phaseCos + 0.04) * runBlend;
  let rArmY =
    (0.24 - breath * 0.04) * idleFactor - 0.08 * phaseCos * runBlend;
  let rArmZ = 1.14 * idleFactor + 1.24 * runBlend;
  let rForeArmX = 0.16 * idleFactor;
  let rForeArmY = 0.72 * idleFactor + (0.58 - 0.24 * phaseCos) * runBlend;
  let rForeArmZ = -0.12 * idleFactor;

  if (dashProgress !== null && dashProgress !== undefined) {
    // Dash: arranque baixo e aerodinâmico com braços varridos para trás
    const p = dashProgress;
    const surge =
      p < 0.72 ? Math.sin(((p / 0.72) * Math.PI) / 2) : 1 - (p - 0.72) / 0.28;
    modelY -= 0.13 * surge;
    modelZ += 0.14 * surge;
    hipPitch = THREE.MathUtils.lerp(hipPitch, 0.26, surge);
    leftHipX = THREE.MathUtils.lerp(leftHipX, -0.62, surge);
    leftKneeX = THREE.MathUtils.lerp(leftKneeX, 0.92, surge);
    leftFootX = THREE.MathUtils.lerp(leftFootX, -0.28, surge);
    rightHipX = THREE.MathUtils.lerp(rightHipX, 0.36, surge);
    rightKneeX = THREE.MathUtils.lerp(rightKneeX, 0.56, surge);
    rightFootX = THREE.MathUtils.lerp(rightFootX, -0.42, surge);
    spinePitch = THREE.MathUtils.lerp(spinePitch, 0.4, surge);
    headPitch = THREE.MathUtils.lerp(headPitch, -0.22, surge);
    lArmX = THREE.MathUtils.lerp(lArmX, 0.56, surge);
    lArmY = THREE.MathUtils.lerp(lArmY, 0.18, surge);
    lArmZ = THREE.MathUtils.lerp(lArmZ, -1.16, surge);
    lForeArmY = THREE.MathUtils.lerp(lForeArmY, -0.45, surge);
    rArmX = THREE.MathUtils.lerp(rArmX, 0.56, surge);
    rArmY = THREE.MathUtils.lerp(rArmY, -0.18, surge);
    rArmZ = THREE.MathUtils.lerp(rArmZ, 1.16, surge);
    rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.45, surge);
  } else if (attackProgress !== null) {
    const p = attackProgress;
    if (comboStep === 0) {
      // Golpe 1: Corte diagonal rápido com braço direito
      if (p < 0.22) {
        const ease = Math.sin(((p / 0.22) * Math.PI) / 2);
        hipYaw = THREE.MathUtils.lerp(hipYaw, -0.34, ease);
        spineYaw = THREE.MathUtils.lerp(spineYaw, -0.42, ease);
        spinePitch = THREE.MathUtils.lerp(spinePitch, 0.04, ease);
        rArmY = THREE.MathUtils.lerp(rArmY, -0.35, ease);
        rArmZ = THREE.MathUtils.lerp(rArmZ, 0.55, ease);
        rForeArmY = THREE.MathUtils.lerp(rForeArmY, 1.15, ease);
        lArmY = THREE.MathUtils.lerp(lArmY, -0.58, ease);
        lArmZ = THREE.MathUtils.lerp(lArmZ, -0.82, ease);
        headYaw = THREE.MathUtils.lerp(headYaw, 0.24, ease);
      } else if (p < 0.56) {
        const snap = 1 - Math.pow(1 - (p - 0.22) / 0.34, 2.5);
        modelZ += 0.14 * snap;
        modelY -= 0.04 * snap;
        hipYaw = THREE.MathUtils.lerp(-0.34, 0.34, snap);
        spineYaw = THREE.MathUtils.lerp(-0.42, 0.54, snap);
        spinePitch = THREE.MathUtils.lerp(0.04, 0.24, snap);
        leftHipX = THREE.MathUtils.lerp(leftHipX, -0.34, snap);
        leftKneeX = THREE.MathUtils.lerp(leftKneeX, 0.58, snap);
        rightHipX = THREE.MathUtils.lerp(rightHipX, 0.26, snap);
        rArmY = THREE.MathUtils.lerp(-0.35, 1.38, snap);
        rArmZ = THREE.MathUtils.lerp(0.55, 0.28, snap);
        rForeArmX = -0.25 * snap;
        rForeArmY = THREE.MathUtils.lerp(1.15, 0.22, snap);
        lArmY = THREE.MathUtils.lerp(-0.58, 0.16, snap);
        lArmZ = THREE.MathUtils.lerp(-0.82, -1.16, snap);
        headYaw = THREE.MathUtils.lerp(0.24, -0.36, snap);
      } else {
        const rec = 1 - Math.pow((p - 0.56) / 0.44, 0.72);
        modelZ += 0.14 * rec;
        hipYaw = THREE.MathUtils.lerp(hipYaw, 0.34, rec);
        spineYaw = THREE.MathUtils.lerp(spineYaw, 0.54, rec);
        spinePitch = THREE.MathUtils.lerp(spinePitch, 0.24, rec);
        rArmY = THREE.MathUtils.lerp(rArmY, 1.38, rec);
        rArmZ = THREE.MathUtils.lerp(rArmZ, 0.28, rec);
        rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.22, rec);
        headYaw = THREE.MathUtils.lerp(headYaw, -0.36, rec);
      }
    } else if (comboStep === 1) {
      // Golpe 2: Cruzado ágil com braço esquerdo
      if (p < 0.22) {
        const ease = Math.sin(((p / 0.22) * Math.PI) / 2);
        hipYaw = THREE.MathUtils.lerp(hipYaw, 0.34, ease);
        spineYaw = THREE.MathUtils.lerp(spineYaw, 0.42, ease);
        lArmY = THREE.MathUtils.lerp(lArmY, 0.35, ease);
        lArmZ = THREE.MathUtils.lerp(lArmZ, -0.55, ease);
        lForeArmY = THREE.MathUtils.lerp(lForeArmY, -1.15, ease);
        rArmY = THREE.MathUtils.lerp(rArmY, 0.58, ease);
        rArmZ = THREE.MathUtils.lerp(rArmZ, 0.82, ease);
        headYaw = THREE.MathUtils.lerp(headYaw, -0.24, ease);
      } else if (p < 0.56) {
        const snap = 1 - Math.pow(1 - (p - 0.22) / 0.34, 2.5);
        modelZ += 0.16 * snap;
        modelY -= 0.04 * snap;
        hipYaw = THREE.MathUtils.lerp(0.34, -0.34, snap);
        spineYaw = THREE.MathUtils.lerp(0.42, -0.54, snap);
        spinePitch = THREE.MathUtils.lerp(0.04, 0.24, snap);
        rightHipX = THREE.MathUtils.lerp(rightHipX, -0.34, snap);
        rightKneeX = THREE.MathUtils.lerp(rightKneeX, 0.58, snap);
        leftHipX = THREE.MathUtils.lerp(leftHipX, 0.26, snap);
        lArmY = THREE.MathUtils.lerp(0.35, -1.38, snap);
        lArmZ = THREE.MathUtils.lerp(-0.55, -0.28, snap);
        lForeArmX = -0.25 * snap;
        lForeArmY = THREE.MathUtils.lerp(-1.15, -0.22, snap);
        rArmY = THREE.MathUtils.lerp(0.58, -0.16, snap);
        rArmZ = THREE.MathUtils.lerp(0.82, 1.16, snap);
        headYaw = THREE.MathUtils.lerp(-0.24, 0.36, snap);
      } else {
        const rec = 1 - Math.pow((p - 0.56) / 0.44, 0.72);
        modelZ += 0.16 * rec;
        hipYaw = THREE.MathUtils.lerp(hipYaw, -0.34, rec);
        spineYaw = THREE.MathUtils.lerp(spineYaw, -0.54, rec);
        spinePitch = THREE.MathUtils.lerp(spinePitch, 0.24, rec);
        lArmY = THREE.MathUtils.lerp(lArmY, -1.38, rec);
        lArmZ = THREE.MathUtils.lerp(lArmZ, -0.28, rec);
        lForeArmY = THREE.MathUtils.lerp(lForeArmY, -0.22, rec);
        headYaw = THREE.MathUtils.lerp(headYaw, 0.36, rec);
      }
    } else {
      // Golpe 3: Bote duplo saltado para frente
      if (p < 0.25) {
        const ease = Math.sin(((p / 0.25) * Math.PI) / 2);
        modelY -= 0.09 * ease;
        leftHipX = THREE.MathUtils.lerp(leftHipX, -0.45, ease);
        leftKneeX = THREE.MathUtils.lerp(leftKneeX, 0.85, ease);
        rightHipX = THREE.MathUtils.lerp(rightHipX, -0.35, ease);
        rightKneeX = THREE.MathUtils.lerp(rightKneeX, 0.72, ease);
        spinePitch = THREE.MathUtils.lerp(spinePitch, 0.22, ease);
        lArmX = THREE.MathUtils.lerp(lArmX, 0.42, ease);
        lArmZ = THREE.MathUtils.lerp(lArmZ, -0.92, ease);
        lForeArmY = THREE.MathUtils.lerp(lForeArmY, -1.1, ease);
        rArmX = THREE.MathUtils.lerp(rArmX, 0.42, ease);
        rArmZ = THREE.MathUtils.lerp(rArmZ, 0.92, ease);
        rForeArmY = THREE.MathUtils.lerp(rForeArmY, 1.1, ease);
      } else if (p < 0.58) {
        const snap = 1 - Math.pow(1 - (p - 0.25) / 0.33, 2.3);
        modelY += Math.sin(snap * Math.PI) * 0.13;
        modelZ += 0.22 * snap;
        spinePitch = THREE.MathUtils.lerp(0.22, 0.36, snap);
        leftHipX = THREE.MathUtils.lerp(-0.45, -0.26, snap);
        leftKneeX = THREE.MathUtils.lerp(0.85, 0.42, snap);
        rightHipX = THREE.MathUtils.lerp(-0.35, 0.28, snap);
        rightKneeX = THREE.MathUtils.lerp(0.72, 0.24, snap);
        lArmX = THREE.MathUtils.lerp(0.42, -0.18, snap);
        lArmY = THREE.MathUtils.lerp(lArmY, -1.26, snap);
        lArmZ = THREE.MathUtils.lerp(-0.92, -0.34, snap);
        lForeArmY = THREE.MathUtils.lerp(-1.1, -0.28, snap);
        rArmX = THREE.MathUtils.lerp(0.42, -0.18, snap);
        rArmY = THREE.MathUtils.lerp(rArmY, 1.26, snap);
        rArmZ = THREE.MathUtils.lerp(0.92, 0.34, snap);
        rForeArmY = THREE.MathUtils.lerp(1.1, 0.28, snap);
      } else {
        const rec = 1 - Math.pow((p - 0.58) / 0.42, 0.72);
        modelZ += 0.22 * rec;
        spinePitch = THREE.MathUtils.lerp(spinePitch, 0.36, rec);
        lArmY = THREE.MathUtils.lerp(lArmY, -1.26, rec);
        lArmZ = THREE.MathUtils.lerp(lArmZ, -0.34, rec);
        lForeArmY = THREE.MathUtils.lerp(lForeArmY, -0.28, rec);
        rArmY = THREE.MathUtils.lerp(rArmY, 1.26, rec);
        rArmZ = THREE.MathUtils.lerp(rArmZ, 0.34, rec);
        rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.28, rec);
      }
    }
  }

  if (hurtIntensity > 0.02) {
    const flinch = Math.min(1, hurtIntensity);
    spinePitch -= 0.18 * flinch;
    headPitch -= 0.14 * flinch;
    lArmZ = THREE.MathUtils.lerp(lArmZ, -0.9, flinch * 0.4);
    rArmZ = THREE.MathUtils.lerp(rArmZ, 0.9, flinch * 0.4);
    modelZ -= 0.06 * flinch;
  }

  ep.modelRoot.position.set(0, modelY, modelZ);
  ep.modelRoot.rotation.set(0, 0, 0);
  poseMartinsBone(ep.hips, hipPitch, hipYaw, hipRoll);
  poseMartinsBone(ep.leftUpLeg, leftHipX, leftHipY, leftHipZ);
  poseMartinsBone(ep.rightUpLeg, rightHipX, rightHipY, rightHipZ);
  poseMartinsBone(ep.leftLeg, leftKneeX, 0, 0);
  poseMartinsBone(ep.rightLeg, rightKneeX, 0, 0);
  poseMartinsBone(ep.leftFoot, leftFootX, 0, 0);
  poseMartinsBone(ep.rightFoot, rightFootX, 0, 0);
  poseMartinsBone(
    ep.spine,
    spinePitch * 0.48,
    spineYaw * 0.48,
    spineRoll * 0.48,
  );
  poseMartinsBone(
    ep.spine1,
    spinePitch * 0.52,
    spineYaw * 0.52,
    spineRoll * 0.52,
  );
  poseMartinsBone(ep.head, headPitch, headYaw, headRoll);
  poseMartinsBone(ep.leftArm, lArmX, lArmY, lArmZ);
  poseMartinsBone(ep.leftForeArm, lForeArmX, lForeArmY, lForeArmZ);
  poseMartinsBone(ep.rightArm, rArmX, rArmY, rArmZ);
  poseMartinsBone(ep.rightForeArm, rForeArmX, rForeArmY, rForeArmZ);
}

export interface BielAnimStateOverride {
  id: BielAnimationShowcaseId;
  progress: number;
  elapsed: number;
}

export interface TigerLocomotionParams {
  speedNorm: number;
  stridePhase: number;
  accel: number;
  stopSettle: number;
  turnRate: number;
  idleAlertness?: number;
}

export interface TigerTailPhysicsRuntime {
  state: TigerTailPhysicsState;
  config: TigerTailPhysicsConfig;
  dt: number;
  yaw: number;
  vx: number;
  vz: number;
  turnRate: number;
  speedNorm: number;
}

interface TigerLegAngles {
  upperX: number;
  upperZ: number;
  lowerX: number;
  pawX: number;
  stanceWeight: number;
}

function evalTigerQuadrupedLeg(
  cycleU: number,
  dutyRatio: number,
  reachFront: number,
  pushBack: number,
  swingTuck: number,
  stanceAbsorb: number,
  isFront: boolean,
  turnOuterBias: number,
): TigerLegAngles {
  const u = ((cycleU % 1) + 1) % 1;
  const duty = THREE.MathUtils.clamp(dutyRatio, 0.22, 0.78);
  const stanceSpan = 1 + turnOuterBias * 0.16;
  const fReach = reachFront * stanceSpan;
  const bPush = pushBack * stanceSpan;

  if (u < duty) {
    const s = u / duty; // 0 = toque inicial à frente, 1 = impulso final atrás
    const upperX = THREE.MathUtils.lerp(-fReach, bPush, s);
    const midWeight = Math.sin(s * Math.PI);
    const lowerX = isFront
      ? stanceAbsorb * midWeight - 0.12 * s
      : stanceAbsorb * 0.9 * midWeight - 0.24 * Math.pow(s, 1.5);
    // Durante o apoio, a pata contrarrotaciona mantendo a almofada firme no solo e empurra no fim
    const pushToe = Math.pow(THREE.MathUtils.clamp((s - 0.65) / 0.35, 0, 1), 1.4);
    const pawX = -(upperX + lowerX) * 0.78 + pushToe * (isFront ? 0.24 : 0.34);
    const stanceEdgeFade =
      THREE.MathUtils.clamp(s / 0.08, 0, 1) *
      THREE.MathUtils.clamp((1 - s) / 0.08, 0, 1);
    return {
      upperX,
      upperZ: -turnOuterBias * 0.045 * midWeight,
      lowerX,
      pawX,
      stanceWeight: 0.45 + 0.55 * stanceEdgeFade,
    };
  }

  const sw = (u - duty) / Math.max(0.05, 1 - duty); // 0 = saída do chão, 1 = toque à frente
  const swingSweep = (1 - Math.cos(sw * Math.PI)) * 0.5;
  const liftCurve = Math.sin(sw * Math.PI);
  const tuckBell = Math.pow(Math.sin(Math.min(1, sw * 1.12) * Math.PI), 1.08);
  const upperX = THREE.MathUtils.lerp(bPush, -fReach, swingSweep);
  const preStrikeReach = Math.pow(THREE.MathUtils.clamp((sw - 0.62) / 0.38, 0, 1), 1.3);
  const lowerX =
    swingTuck * tuckBell - preStrikeReach * (isFront ? 0.24 : 0.16);
  const pawX =
    0.48 * liftCurve - preStrikeReach * (isFront ? 0.14 : 0.1);
  return {
    upperX,
    upperZ: -turnOuterBias * 0.055 * liftCurve,
    lowerX,
    pawX,
    stanceWeight: 0,
  };
}

function solveTigerLocomotionBlendSpace(
  tRig: TaigaTigerParts,
  elapsed: number,
  loco: TigerLocomotionParams,
) {
  const s = THREE.MathUtils.clamp(loco.speedNorm, 0, 1.4);
  const smoothTent = (x: number, left: number, peak: number, right: number) => {
    if (x <= left || x >= right) return 0;
    const t = x < peak ? (x - left) / (peak - left) : (right - x) / (right - peak);
    return t * t * (3 - 2 * t);
  };

  // Blend Space 1D contínua: Idle (0) -> Caminhada (0.26) -> Trote (0.56) -> Corrida (0.94) -> Sprint (1.24+)
  const wIdle = s <= 0 ? 1 : s < 0.24 ? 1 - (s / 0.24) * (s / 0.24) * (3 - 2 * (s / 0.24)) : 0;
  const wWalk = smoothTent(s, 0.02, 0.26, 0.54);
  const wTrot = smoothTent(s, 0.28, 0.56, 0.88);
  const wRun = smoothTent(s, 0.6, 0.94, 1.2);
  const wSprint =
    s >= 1.22
      ? 1
      : s > 0.92
        ? (() => {
            const t = (s - 0.92) / 0.3;
            return t * t * (3 - 2 * t);
          })()
        : 0;
  const moveSum = wWalk + wTrot + wRun + wSprint;
  const moveBlend = THREE.MathUtils.clamp(moveSum, 0, 1);
  const invMove = moveSum > 1e-4 ? 1 / moveSum : 0;
  const mwWalk = wWalk * invMove;
  const mwTrot = wTrot * invMove;
  const mwRun = wRun * invMove;
  const mwSprint = wSprint * invMove;

  // Parâmetros biomecânicos contínuos interpolados no Blend Space
  const duty =
    mwWalk * 0.66 + mwTrot * 0.5 + mwRun * 0.38 + mwSprint * 0.29 || 0.66;
  const reachFront =
    mwWalk * 0.34 + mwTrot * 0.44 + mwRun * 0.64 + mwSprint * 0.84;
  const pushBack =
    mwWalk * 0.32 + mwTrot * 0.42 + mwRun * 0.62 + mwSprint * 0.8;
  const tuckF =
    mwWalk * 0.46 + mwTrot * 0.66 + mwRun * 0.96 + mwSprint * 1.16;
  const tuckB =
    mwWalk * 0.44 + mwTrot * 0.62 + mwRun * 0.9 + mwSprint * 1.1;
  const absorb =
    mwWalk * 0.1 + mwTrot * 0.16 + mwRun * 0.24 + mwSprint * 0.28;

  // Offsets de fase alinhados continuamente (sem saltos ao cruzar trote <-> galope)
  const offFR = mwWalk * 0.5 + mwTrot * 0.5 + mwRun * 0.22 + mwSprint * 0.14;
  const offBL = mwWalk * 0.75 + mwTrot * 0.5 + mwRun * 0.52 + mwSprint * 0.48;
  const offBR = mwWalk * 0.25 + mwTrot * 0.0 + mwRun * -0.3 + mwSprint * -0.38;

  const baseCycle = loco.stridePhase / (Math.PI * 2);
  const turn = THREE.MathUtils.clamp(loco.turnRate, -1, 1);
  const turnLeftBias = turn; // >0 virando à esquerda (patas direitas por fora têm passada maior)

  const idleLegZero: TigerLegAngles = {
    upperX: 0,
    upperZ: 0,
    lowerX: 0,
    pawX: 0,
    stanceWeight: 1,
  };

  const legFL =
    moveBlend > 0.01
      ? evalTigerQuadrupedLeg(
          baseCycle,
          duty,
          reachFront,
          pushBack,
          tuckF,
          absorb,
          true,
          -turnLeftBias,
        )
      : idleLegZero;
  const legFR =
    moveBlend > 0.01
      ? evalTigerQuadrupedLeg(
          baseCycle + offFR,
          duty,
          reachFront,
          pushBack,
          tuckF,
          absorb,
          true,
          turnLeftBias,
        )
      : idleLegZero;
  const legBL =
    moveBlend > 0.01
      ? evalTigerQuadrupedLeg(
          baseCycle + offBL,
          duty,
          reachFront * 0.94,
          pushBack * 1.06,
          tuckB,
          absorb * 0.9,
          false,
          -turnLeftBias,
        )
      : idleLegZero;
  const legBR =
    moveBlend > 0.01
      ? evalTigerQuadrupedLeg(
          baseCycle + offBR,
          duty,
          reachFront * 0.94,
          pushBack * 1.06,
          tuckB,
          absorb * 0.9,
          false,
          turnLeftBias,
        )
      : idleLegZero;

  // Idle natural: respiração torácica/abdominal, micro deslocamento de peso, orelhas e olhar atento
  const breath = Math.sin(elapsed * 2.35);
  const breathSubtle = Math.sin(elapsed * 1.18 + 0.7);
  const weightShift = Math.sin(elapsed * 0.65) * 0.032 * wIdle;
  const scanYaw =
    (Math.sin(elapsed * 0.95) * 0.12 + Math.sin(elapsed * 0.43 + 1.4) * 0.07) *
    wIdle;
  const scanPitch = Math.sin(elapsed * 0.72 + 0.5) * 0.035 * wIdle;
  const earTwitchGateL = Math.max(0, Math.sin(elapsed * 1.37) - 0.86) / 0.14;
  const earTwitchGateR = Math.max(0, Math.sin(elapsed * 1.11 + 2.1) - 0.88) / 0.12;
  const earTwitchL = Math.sin(elapsed * 28) * 0.14 * earTwitchGateL * wIdle;
  const earTwitchR = Math.sin(elapsed * 31) * 0.14 * earTwitchGateR * wIdle;

  // Dinâmica de coluna, pélvis e ombros por andamento
  const walkSway = Math.sin(loco.stridePhase) * 0.05 * mwWalk * moveBlend;
  const trotBounce = Math.sin(loco.stridePhase * 2) * 0.025 * mwTrot * moveBlend;
  // No galope (corrida/sprint), coluna encolhe quando patas traseiras avançam e estende no lançamento
  const gallopWave = Math.cos(loco.stridePhase);
  const gallopFlexAmp = (mwRun * 0.14 + mwSprint * 0.24) * moveBlend;
  const gallopSin = Math.sin(loco.stridePhase);

  // Parada e aceleração: inércia corporal ao arrancar ou frear
  const decelBrake = THREE.MathUtils.clamp(-loco.accel, 0, 1) * 0.55 + loco.stopSettle * 0.75;
  const accelSurge = THREE.MathUtils.clamp(loco.accel, 0, 1);

  const pelvisPitch =
    wIdle * (0.015 * breathSubtle) +
    walkSway * 0.35 +
    trotBounce * 0.4 +
    gallopWave * gallopFlexAmp * 0.95 -
    decelBrake * 0.09 +
    accelSurge * 0.08;
  const pelvisYaw =
    walkSway * 0.95 + gallopSin * 0.04 * (mwRun + mwSprint) * moveBlend - turn * 0.14;
  const pelvisRoll =
    weightShift * 0.55 + walkSway * 0.45 - turn * (0.08 + 0.12 * moveBlend);

  const spinePitch =
    wIdle * (-0.018 * breath) -
    gallopWave * gallopFlexAmp * 1.18 +
    decelBrake * 0.11 -
    accelSurge * 0.09;
  const spineYaw = -walkSway * 0.75 + turn * (0.16 + 0.14 * moveBlend);
  const spineRoll = -weightShift * 0.25 - turn * 0.06 * moveBlend;

  const chestPitch =
    wIdle * (0.028 * breath) +
    gallopWave * gallopFlexAmp * 0.45 +
    mwSprint * 0.06 * moveBlend +
    decelBrake * 0.14 -
    accelSurge * 0.1;
  const chestYaw = -walkSway * 0.45 + turn * (0.18 + 0.14 * moveBlend);
  const chestRoll = weightShift * 0.65 - walkSway * 0.5 - turn * 0.08 * moveBlend;

  // Estabilização da cabeça (absorve ~78% da oscilação da coluna para manter o foco estável)
  const spinePitchTotal = pelvisPitch + spinePitch + chestPitch;
  const neckPitch =
    -spinePitchTotal * 0.58 +
    wIdle * (-0.02 * breath + scanPitch * 0.5) +
    (mwRun * 0.05 + mwSprint * 0.11) * moveBlend +
    decelBrake * 0.06;
  const headPitch =
    -spinePitchTotal * 0.26 +
    wIdle * scanPitch * 0.7 -
    (mwRun * 0.04 + mwSprint * 0.08) * moveBlend;
  const neckYaw = scanYaw * 0.42 + turn * (0.2 + 0.12 * moveBlend);
  const headYaw = scanYaw * 0.58 + turn * (0.24 + 0.14 * moveBlend);
  const headRoll = turn * (0.08 + 0.08 * moveBlend) - (pelvisRoll + spineRoll + chestRoll) * 0.55;

  // Orelhas alertas em idle/trote, reclinadas aerodinamicamente no sprint
  const sprintLayBack = (mwRun * 0.12 + mwSprint * 0.34) * moveBlend;
  const earLX = sprintLayBack + earTwitchL;
  const earRX = sprintLayBack + earTwitchR;
  const earLZ = -sprintLayBack * 0.45 + earTwitchL * 0.5;
  const earRZ = sprintLayBack * 0.45 - earTwitchR * 0.5;

  // Cauda articulada (3 segmentos): anima orgânica no Idle + transição contínua para passada, galope e curvas
  const idleTail = solveTigerTailIdlePose(elapsed, loco.idleAlertness ?? 0.15);
  const tailMoveWeightSum = wIdle + moveBlend;
  const idleTailW = tailMoveWeightSum > 1e-4 ? wIdle / tailMoveWeightSum : 1;
  const moveTailW = tailMoveWeightSum > 1e-4 ? moveBlend / tailMoveWeightSum : 0;

  // Durante caminhada acompanha o ritmo das passadas; no galope segue a onda da coluna
  const walkStepScale = mwWalk * 0.11 + (mwTrot * 0.09 + mwRun * 0.08 + mwSprint * 0.07);
  const moveTailBaseY =
    Math.sin(loco.stridePhase) * walkStepScale - turn * 0.34;
  const moveTailMidY =
    Math.sin(loco.stridePhase - 0.68) * (walkStepScale * 1.35) - turn * 0.36;
  const moveTailTipY =
    Math.sin(loco.stridePhase - 1.38) * (walkStepScale * 1.75) - turn * 0.32;

  const moveTailBaseX =
    -0.06 * mwWalk -
    mwTrot * 0.08 -
    gallopWave * (mwRun * 0.18 + mwSprint * 0.26) +
    decelBrake * 0.16 -
    accelSurge * 0.12;
  const moveTailMidX =
    0.05 * mwWalk -
    gallopWave * (mwRun * 0.2 + mwSprint * 0.28) +
    decelBrake * 0.08;
  const moveTailTipX =
    0.12 * mwWalk -
    gallopWave * (mwRun * 0.22 + mwSprint * 0.28) +
    decelBrake * 0.1;

  const tailBaseY =
    idleTail.baseY * idleTailW + moveTailBaseY * moveTailW - turn * 0.18 * idleTailW;
  const tailMidY =
    idleTail.midY * idleTailW + moveTailMidY * moveTailW - turn * 0.2 * idleTailW;
  const tailTipY =
    idleTail.tipY * idleTailW + moveTailTipY * moveTailW - turn * 0.18 * idleTailW;

  const tailBaseX =
    idleTail.baseX * idleTailW + moveTailBaseX * moveTailW + decelBrake * 0.12 * idleTailW;
  const tailMidX = idleTail.midX * idleTailW + moveTailMidX * moveTailW;
  const tailTipX = idleTail.tipX * idleTailW + moveTailTipX * moveTailW;

  // Postura de parada (amortece apoio com leve flexão frontal e posterior)
  const stopFlex = loco.stopSettle * (1 - moveBlend * 0.7);
  const flUpper = legFL.upperX * moveBlend - stopFlex * 0.14 + weightShift * 0.45;
  const flLower = legFL.lowerX * moveBlend + stopFlex * 0.22;
  const flPaw = legFL.pawX * moveBlend - stopFlex * 0.08;

  const frUpper = legFR.upperX * moveBlend - stopFlex * 0.1 + weightShift * 0.45;
  const frLower = legFR.lowerX * moveBlend + stopFlex * 0.2;
  const frPaw = legFR.pawX * moveBlend - stopFlex * 0.1;

  // Mantém apoio simétrico no repouso com todas as 4 patas rentes ao solo (y = 0)
  const blUpper = legBL.upperX * moveBlend + stopFlex * 0.12;
  const blLower = legBL.lowerX * moveBlend + stopFlex * 0.16;
  const blPaw = legBL.pawX * moveBlend - stopFlex * 0.08;

  const brUpper = legBR.upperX * moveBlend + stopFlex * 0.1;
  const brLower = legBR.lowerX * moveBlend + stopFlex * 0.14;
  const brPaw = legBR.pawX * moveBlend - stopFlex * 0.08;

  const flStance = THREE.MathUtils.lerp(1, legFL.stanceWeight, moveBlend);
  const frStance = THREE.MathUtils.lerp(1, legFR.stanceWeight, moveBlend);
  const blStance = THREE.MathUtils.lerp(1, legBL.stanceWeight, moveBlend);
  const brStance = THREE.MathUtils.lerp(1, legBR.stanceWeight, moveBlend);

  return {
    pelvisPitch,
    pelvisYaw,
    pelvisRoll,
    spinePitch,
    spineYaw,
    spineRoll,
    chestPitch,
    chestYaw,
    chestRoll,
    neckPitch,
    neckYaw,
    headPitch,
    headYaw,
    headRoll,
    earLX,
    earRX,
    earLZ,
    earRZ,
    tailBaseX,
    tailBaseY,
    tailMidX,
    tailMidY,
    tailTipX,
    tailTipY,
    flUpper,
    flUpperZ: legFL.upperZ * moveBlend - turn * 0.05 * wIdle,
    flLower,
    flPaw,
    flStance,
    frUpper,
    frUpperZ: legFR.upperZ * moveBlend - turn * 0.05 * wIdle,
    frLower,
    frPaw,
    frStance,
    blUpper,
    blUpperZ: legBL.upperZ * moveBlend + turn * 0.04 * wIdle,
    blLower,
    blPaw,
    blStance,
    brUpper,
    brUpperZ: legBR.upperZ * moveBlend + turn * 0.04 * wIdle,
    brLower,
    brPaw,
    brStance,
    airLift:
      (mwRun * 0.065 + mwSprint * 0.14) *
      moveBlend *
      Math.max(0, 1 - Math.max(flStance, frStance, blStance, brStance)),
    rootZ: accelSurge * 0.04 - decelBrake * 0.06,
  };
}

export function applyMixamoHeroCombatAnimation(
  mp: MartinsAnimParts,
  character: CharacterId,
  params: {
    elapsed: number;
    walkPhase: number;
    runBlend: number;
    turnLean: number;
    boxerIdlePulse: number;
    attackProgress: number | null;
    comboStep: number;
    skillKind?: string | null;
    skillProgress?: number | null;
    skillVariant?: 'cast' | 'recast' | 'stepA' | 'stepB' | null;
    bielAxiomHold?: boolean;
    bielAxiomFinishing?: boolean;
    bielSlowWalk?: boolean;
    bielStateOverride?: BielAnimStateOverride | null;
    dashProgress?: number | null;
    hurtIntensity?: number;
    taigaTigerForm?: boolean;
    taigaGuardActive?: boolean;
    taigaRoarWindupProgress?: number | null;
    taigaLeapProgress?: number | null;
    taigaPredatorPhase?: 'pursuit' | 'slashes' | 'bite' | null;
    tigerLocomotion?: TigerLocomotionParams | null;
    tigerTailPhysics?: TigerTailPhysicsRuntime | null;
  },
): void {
  if (!mp.loaded) return;
  const {
    elapsed,
    walkPhase,
    runBlend,
    turnLean,
    boxerIdlePulse,
    attackProgress,
    comboStep,
    skillKind,
    skillProgress,
    skillVariant = null,
    bielAxiomHold = false,
    bielAxiomFinishing = false,
    bielSlowWalk = false,
    bielStateOverride = null,
    dashProgress,
    hurtIntensity = 0,
    taigaTigerForm = false,
    taigaGuardActive = false,
    taigaRoarWindupProgress = null,
    taigaLeapProgress = null,
    taigaPredatorPhase = null,
    tigerLocomotion = null,
    tigerTailPhysics = null,
  } = params;

  const idleFactor = 1 - runBlend;
  const isBiel = character === 'biel';
  const isAriana = character === 'ariana';
  const isBaldur = character === 'baldur';
  const isTaiga = character === 'taiga';
  const isHarley = character === 'harley';
  const isAnchie = character === 'anchie';
  const isTheo = character === 'theo';

  if (isTaiga && mp.taigaHumanRoot) {
    const showTiger = Boolean(taigaTigerForm && mp.taigaTiger);
    mp.taigaHumanRoot.visible = !showTiger;
    if (mp.taigaTiger) {
      mp.taigaTiger.root.visible = showTiger;
    }
  }
  if (isTaiga && mp.taigaGuardDome) {
    mp.taigaGuardDome.visible = !taigaTigerForm && Boolean(taigaGuardActive);
    if (mp.taigaGuardDome.visible) {
      const pulse = 1 + Math.sin(elapsed * 7.5) * 0.04;
      mp.taigaGuardDome.scale.setScalar(pulse);
      mp.taigaGuardDome.rotation.y = elapsed * 1.4;
    }
  }

  if (isTaiga && taigaTigerForm && mp.taigaTiger) {
    const tRig = mp.taigaTiger;
    const locoInput: TigerLocomotionParams = tigerLocomotion ?? {
      speedNorm: runBlend * 0.94,
      stridePhase: walkPhase,
      accel: 0,
      stopSettle: 0,
      turnRate: THREE.MathUtils.clamp(turnLean * 3.5, -1, 1),
    };
    const pose = solveTigerLocomotionBlendSpace(tRig, elapsed, locoInput);

    let extraRootY = 0;
    let rootZ = pose.rootZ;
    let pelvisPitch = pose.pelvisPitch;
    let pelvisYaw = pose.pelvisYaw;
    let pelvisRoll = pose.pelvisRoll;
    let spinePitch = pose.spinePitch;
    let spineYaw = pose.spineYaw;
    let spineRoll = pose.spineRoll;
    let chestPitch = pose.chestPitch;
    let chestYaw = pose.chestYaw;
    let chestRoll = pose.chestRoll;
    let neckPitch = pose.neckPitch;
    let neckYaw = pose.neckYaw;
    let headPitch = pose.headPitch;
    let headYaw = pose.headYaw;
    let headRoll = pose.headRoll;
    let earLX = pose.earLX;
    let earRX = pose.earRX;
    let earLZ = pose.earLZ;
    let earRZ = pose.earRZ;
    let tailBaseX = pose.tailBaseX;
    let tailBaseY = pose.tailBaseY;
    let tailMidX = pose.tailMidX;
    let tailMidY = pose.tailMidY;
    let tailTipX = pose.tailTipX;
    let tailTipY = pose.tailTipY;

    let flUpper = pose.flUpper;
    let flUpperZ = pose.flUpperZ;
    let flLower = pose.flLower;
    let flPaw = pose.flPaw;
    let frUpper = pose.frUpper;
    let frUpperZ = pose.frUpperZ;
    let frLower = pose.frLower;
    let frPaw = pose.frPaw;
    let blUpper = pose.blUpper;
    const blUpperZ = pose.blUpperZ;
    let blLower = pose.blLower;
    let blPaw = pose.blPaw;
    let brUpper = pose.brUpper;
    const brUpperZ = pose.brUpperZ;
    let brLower = pose.brLower;
    let brPaw = pose.brPaw;

    let flStance = pose.flStance;
    let frStance = pose.frStance;
    let blStance = pose.blStance;
    let brStance = pose.brStance;
    let isAirborneAction = false;

    if (taigaLeapProgress !== null && taigaLeapProgress !== undefined) {
      const p = Math.max(0, Math.min(1, taigaLeapProgress));
      isAirborneAction = true;
      extraRootY = Math.sin(p * Math.PI) * 1.65;
      const arch = p < 0.45 ? p / 0.45 : 1 - (p - 0.45) / 0.55;
      pelvisPitch = THREE.MathUtils.lerp(0.18, -0.32, arch);
      spinePitch = p < 0.45 ? -0.22 : 0.24;
      chestPitch = p < 0.45 ? -0.18 : 0.22;
      headPitch = p < 0.45 ? 0.12 : -0.14;
      earLX = 0.34;
      earRX = 0.34;
      flUpper = p < 0.5 ? -0.84 : 0.52;
      frUpper = p < 0.5 ? -0.82 : 0.5;
      flLower = p < 0.5 ? 0.18 : 0.65;
      frLower = p < 0.5 ? 0.18 : 0.65;
      blUpper = p < 0.5 ? 0.72 : -0.42;
      brUpper = p < 0.5 ? 0.72 : -0.42;
      blLower = p < 0.5 ? -0.25 : 0.85;
      brLower = p < 0.5 ? -0.25 : 0.85;
      tailBaseX = -0.26;
      tailMidX = -0.2;
      flStance = 0;
      frStance = 0;
      blStance = 0;
      brStance = 0;
    } else if (taigaRoarWindupProgress !== null && taigaRoarWindupProgress !== undefined) {
      const w = Math.max(0, Math.min(1, taigaRoarWindupProgress));
      pelvisPitch = THREE.MathUtils.lerp(pelvisPitch, 0.14, w);
      spinePitch = THREE.MathUtils.lerp(spinePitch, 0.16, w);
      chestPitch = THREE.MathUtils.lerp(chestPitch, 0.12, w);
      headPitch = THREE.MathUtils.lerp(headPitch, 0.18, w);
      earLX = THREE.MathUtils.lerp(earLX, 0.38, w);
      earRX = THREE.MathUtils.lerp(earRX, 0.38, w);
      flUpper = THREE.MathUtils.lerp(flUpper, -0.34, w);
      frUpper = THREE.MathUtils.lerp(frUpper, -0.34, w);
      flLower = THREE.MathUtils.lerp(flLower, 0.52, w);
      frLower = THREE.MathUtils.lerp(frLower, 0.52, w);
      blUpper = THREE.MathUtils.lerp(blUpper, 0.24, w);
      brUpper = THREE.MathUtils.lerp(brUpper, 0.24, w);
      blLower = THREE.MathUtils.lerp(blLower, 0.38, w);
      brLower = THREE.MathUtils.lerp(brLower, 0.38, w);
    } else if (taigaPredatorPhase) {
      if (taigaPredatorPhase === 'pursuit') {
        const sprintPose = solveTigerLocomotionBlendSpace(tRig, elapsed, {
          speedNorm: 1.32,
          stridePhase: (elapsed * 19.5) % (Math.PI * 2),
          accel: 0.65,
          stopSettle: 0,
          turnRate: locoInput.turnRate,
        });
        pelvisPitch = sprintPose.pelvisPitch;
        spinePitch = sprintPose.spinePitch;
        chestPitch = sprintPose.chestPitch;
        neckPitch = sprintPose.neckPitch;
        headPitch = sprintPose.headPitch;
        earLX = 0.4;
        earRX = 0.4;
        flUpper = sprintPose.flUpper;
        flLower = sprintPose.flLower;
        flPaw = sprintPose.flPaw;
        frUpper = sprintPose.frUpper;
        frLower = sprintPose.frLower;
        frPaw = sprintPose.frPaw;
        blUpper = sprintPose.blUpper;
        blLower = sprintPose.blLower;
        blPaw = sprintPose.blPaw;
        brUpper = sprintPose.brUpper;
        brLower = sprintPose.brLower;
        brPaw = sprintPose.brPaw;
        flStance = sprintPose.flStance;
        frStance = sprintPose.frStance;
        blStance = sprintPose.blStance;
        brStance = sprintPose.brStance;
        extraRootY = sprintPose.airLift;
      } else if (taigaPredatorPhase === 'slashes') {
        const swipe = Math.sin(elapsed * 26);
        rootZ += 0.14;
        chestYaw = swipe * 0.42;
        spineYaw = swipe * 0.24;
        headYaw = -swipe * 0.14;
        earLX = 0.34;
        earRX = 0.34;
        if (swipe > 0) {
          flUpper = -0.96;
          flLower = 0.45;
          flStance = 0;
          frUpper = 0.18;
          frStance = 1;
        } else {
          frUpper = -0.96;
          frLower = 0.45;
          frStance = 0;
          flUpper = 0.18;
          flStance = 1;
        }
      } else {
        rootZ += 0.24;
        pelvisPitch = 0.12;
        spinePitch = 0.12;
        chestPitch = 0.16;
        neckPitch = -0.18;
        headPitch = -0.22;
        earLX = 0.38;
        earRX = 0.38;
        flUpper = -0.74;
        flLower = 0.56;
        frUpper = -0.74;
        frLower = 0.56;
        flStance = 0;
        frStance = 0;
      }
    } else if (dashProgress !== null && dashProgress !== undefined) {
      const surge =
        dashProgress < 0.7
          ? Math.sin(((dashProgress / 0.7) * Math.PI) / 2)
          : 1 - (dashProgress - 0.7) / 0.3;
      isAirborneAction = true;
      extraRootY = 0.18 * Math.sin(dashProgress * Math.PI);
      rootZ += 0.2 * surge;
      pelvisPitch = 0.18 * surge;
      spinePitch = -0.18 * surge;
      chestPitch = -0.08 * surge;
      earLX = THREE.MathUtils.lerp(earLX, 0.36, surge);
      earRX = THREE.MathUtils.lerp(earRX, 0.36, surge);
      flUpper = -0.78 * surge;
      frUpper = -0.74 * surge;
      flLower = 0.35 * surge;
      frLower = 0.35 * surge;
      blUpper = 0.68 * surge;
      brUpper = 0.66 * surge;
      flStance = 0;
      frStance = 0;
      blStance = 0;
      brStance = 0;
    } else if (skillProgress !== null && skillProgress !== undefined && skillKind) {
      const p = skillProgress;
      if (skillKind === 'bolaDeFogo') {
        const env =
          p < 0.5 ? Math.sin(((p / 0.5) * Math.PI) / 2) : 1 - (p - 0.5) / 0.5;
        const isB = skillVariant === 'stepB';
        rootZ += 0.2 * env;
        chestYaw = THREE.MathUtils.lerp(chestYaw, (isB ? -0.46 : 0.46), env);
        spineYaw = THREE.MathUtils.lerp(spineYaw, (isB ? -0.22 : 0.22), env);
        chestPitch = THREE.MathUtils.lerp(chestPitch, 0.14, env);
        earLX = THREE.MathUtils.lerp(earLX, 0.32, env);
        earRX = THREE.MathUtils.lerp(earRX, 0.32, env);
        if (isB) {
          flUpper = THREE.MathUtils.lerp(flUpper, -1.04, env);
          flLower = THREE.MathUtils.lerp(flLower, 0.42, env);
          flPaw = THREE.MathUtils.lerp(flPaw, 0.35, env);
          flStance *= 1 - env;
        } else {
          frUpper = THREE.MathUtils.lerp(frUpper, -1.04, env);
          frLower = THREE.MathUtils.lerp(frLower, 0.42, env);
          frPaw = THREE.MathUtils.lerp(frPaw, 0.35, env);
          frStance *= 1 - env;
        }
      } else if (skillKind === 'estacaDeGelo') {
        const roarEnv =
          p < 0.4 ? Math.sin(((p / 0.4) * Math.PI) / 2) : 1 - (p - 0.4) / 0.6;
        pelvisPitch = THREE.MathUtils.lerp(pelvisPitch, -0.16, roarEnv);
        spinePitch = THREE.MathUtils.lerp(spinePitch, -0.18, roarEnv);
        chestPitch = THREE.MathUtils.lerp(chestPitch, -0.22, roarEnv);
        neckPitch = THREE.MathUtils.lerp(neckPitch, -0.26, roarEnv);
        headPitch = THREE.MathUtils.lerp(headPitch, -0.32, roarEnv);
        earLX = THREE.MathUtils.lerp(earLX, 0.42, roarEnv);
        earRX = THREE.MathUtils.lerp(earRX, 0.42, roarEnv);
        flUpper = THREE.MathUtils.lerp(flUpper, -0.45, roarEnv);
        frUpper = THREE.MathUtils.lerp(frUpper, -0.45, roarEnv);
        flLower = THREE.MathUtils.lerp(flLower, 0.48, roarEnv);
        frLower = THREE.MathUtils.lerp(frLower, 0.48, roarEnv);
        flStance *= 1 - roarEnv * 0.85;
        frStance *= 1 - roarEnv * 0.85;
      } else if (skillKind === 'laminaDeAgua') {
        isAirborneAction = true;
        extraRootY = Math.sin(p * Math.PI) * 1.45;
        pelvisPitch = p < 0.45 ? -0.26 : 0.24;
        spinePitch = p < 0.45 ? -0.18 : 0.2;
        flUpper = p < 0.5 ? -0.82 : 0.54;
        frUpper = p < 0.5 ? -0.82 : 0.54;
        blUpper = 0.68;
        brUpper = 0.68;
        flStance = 0;
        frStance = 0;
        blStance = 0;
        brStance = 0;
      } else {
        const lunge = Math.sin(p * Math.PI);
        rootZ += 0.24 * lunge;
        spinePitch = THREE.MathUtils.lerp(spinePitch, 0.16, lunge);
        chestPitch = THREE.MathUtils.lerp(chestPitch, 0.14, lunge);
        flUpper = THREE.MathUtils.lerp(flUpper, -0.94, lunge);
        frUpper = THREE.MathUtils.lerp(frUpper, -0.94, lunge);
        flStance *= 1 - lunge;
        frStance *= 1 - lunge;
      }
    } else if (attackProgress !== null) {
      const p = attackProgress;
      const env =
        p < 0.48 ? Math.sin(((p / 0.48) * Math.PI) / 2) : 1 - (p - 0.48) / 0.52;
      rootZ += 0.16 * env;
      earLX = THREE.MathUtils.lerp(earLX, 0.28, env);
      earRX = THREE.MathUtils.lerp(earRX, 0.28, env);
      if (comboStep === 0) {
        chestYaw = THREE.MathUtils.lerp(chestYaw, 0.42, env);
        spineYaw = THREE.MathUtils.lerp(spineYaw, 0.2, env);
        frUpper = THREE.MathUtils.lerp(frUpper, -1.0, env);
        frLower = THREE.MathUtils.lerp(frLower, 0.4, env);
        frPaw = THREE.MathUtils.lerp(frPaw, 0.34, env);
        frStance *= 1 - env;
      } else if (comboStep === 1) {
        chestYaw = THREE.MathUtils.lerp(chestYaw, -0.42, env);
        spineYaw = THREE.MathUtils.lerp(spineYaw, -0.2, env);
        flUpper = THREE.MathUtils.lerp(flUpper, -1.0, env);
        flLower = THREE.MathUtils.lerp(flLower, 0.4, env);
        flPaw = THREE.MathUtils.lerp(flPaw, 0.34, env);
        flStance *= 1 - env;
      } else {
        extraRootY += Math.sin(p * Math.PI) * 0.16;
        pelvisPitch = THREE.MathUtils.lerp(pelvisPitch, 0.14, env);
        chestPitch = THREE.MathUtils.lerp(chestPitch, 0.16, env);
        headPitch = THREE.MathUtils.lerp(headPitch, -0.22, env);
        flUpper = THREE.MathUtils.lerp(flUpper, -0.92, env);
        frUpper = THREE.MathUtils.lerp(frUpper, -0.92, env);
        flLower = THREE.MathUtils.lerp(flLower, 0.44, env);
        frLower = THREE.MathUtils.lerp(frLower, 0.44, env);
        flStance *= 1 - env;
        frStance *= 1 - env;
      }
    }

    if (hurtIntensity > 0.02) {
      const flinch = Math.min(1, hurtIntensity);
      spinePitch -= 0.16 * flinch;
      chestPitch -= 0.12 * flinch;
      headPitch -= 0.12 * flinch;
      earLX = Math.max(earLX, 0.36 * flinch);
      earRX = Math.max(earRX, 0.36 * flinch);
      rootZ -= 0.08 * flinch;
    }

    if (tigerTailPhysics) {
      const resolvedTail = stepTigerTailPhysics(
        tigerTailPhysics.state,
        {
          dt: tigerTailPhysics.dt,
          elapsed,
          yaw: tigerTailPhysics.yaw,
          vx: tigerTailPhysics.vx,
          vz: tigerTailPhysics.vz,
          turnRate: tigerTailPhysics.turnRate,
          speedNorm: tigerTailPhysics.speedNorm,
          verticalY: extraRootY + pose.airLift,
          isAirborne: isAirborneAction,
          basePose: {
            baseX: tailBaseX,
            baseY: tailBaseY,
            midX: tailMidX,
            midY: tailMidY,
            tipX: tailTipX,
            tipY: tailTipY,
          },
        },
        tigerTailPhysics.config,
      );
      tailBaseX = resolvedTail.baseX;
      tailBaseY = resolvedTail.baseY;
      tailMidX = resolvedTail.midX;
      tailMidY = resolvedTail.midY;
      tailTipX = resolvedTail.tipX;
      tailTipY = resolvedTail.tipY;
    }

    mp.modelRoot.position.set(0, 0, 0);
    mp.modelRoot.rotation.set(0, 0, 0);
    tRig.root.position.set(0, 0, rootZ);

    if (tRig.pelvis) tRig.pelvis.rotation.set(pelvisPitch, pelvisYaw, pelvisRoll);
    if (tRig.spine) tRig.spine.rotation.set(spinePitch, spineYaw, spineRoll);
    if (tRig.chest) tRig.chest.rotation.set(chestPitch, chestYaw, chestRoll);
    if (tRig.neck) tRig.neck.rotation.set(neckPitch, neckYaw, 0);
    if (tRig.head) tRig.head.rotation.set(headPitch, headYaw, headRoll);
    if (tRig.earL) tRig.earL.rotation.set(earLX, 0, earLZ);
    if (tRig.earR) tRig.earR.rotation.set(earRX, 0, earRZ);
    if (tRig.tailBase) tRig.tailBase.rotation.set(tailBaseX, tailBaseY, 0);
    if (tRig.tailMid) tRig.tailMid.rotation.set(tailMidX, tailMidY, 0);
    if (tRig.tailTip) tRig.tailTip.rotation.set(tailTipX, tailTipY, 0);

    if (tRig.shoulderL) tRig.shoulderL.rotation.set(flUpper, 0, flUpperZ);
    if (tRig.forearmL) tRig.forearmL.rotation.set(flLower, 0, 0);
    if (tRig.pawFL) tRig.pawFL.rotation.set(flPaw, 0, 0);
    if (tRig.shoulderR) tRig.shoulderR.rotation.set(frUpper, 0, frUpperZ);
    if (tRig.forearmR) tRig.forearmR.rotation.set(frLower, 0, 0);
    if (tRig.pawFR) tRig.pawFR.rotation.set(frPaw, 0, 0);

    if (tRig.hipL) tRig.hipL.rotation.set(blUpper, 0, blUpperZ);
    if (tRig.kneeL) tRig.kneeL.rotation.set(blLower, 0, 0);
    if (tRig.pawBL) tRig.pawBL.rotation.set(blPaw, 0, 0);
    if (tRig.hipR) tRig.hipR.rotation.set(brUpper, 0, brUpperZ);
    if (tRig.kneeR) tRig.kneeR.rotation.set(brLower, 0, 0);
    if (tRig.pawBR) tRig.pawBR.rotation.set(brPaw, 0, 0);

    // Fixação FK ao solo: garante que patas em apoio fiquem exatamente em y = 0 sem afundar ou flutuar
    tRig.root.updateMatrixWorld(true);
    const rootWorldY = tRig.root.matrixWorld.elements[13];
    const soleFL = tRig.pawFL
      ? tRig.pawFL.matrixWorld.elements[13] - rootWorldY - tRig.soleHeights.fl
      : 0;
    const soleFR = tRig.pawFR
      ? tRig.pawFR.matrixWorld.elements[13] - rootWorldY - tRig.soleHeights.fr
      : 0;
    const soleBL = tRig.pawBL
      ? tRig.pawBL.matrixWorld.elements[13] - rootWorldY - tRig.soleHeights.bl
      : 0;
    const soleBR = tRig.pawBR
      ? tRig.pawBR.matrixWorld.elements[13] - rootWorldY - tRig.soleHeights.br
      : 0;

    const minAnySole = Math.min(soleFL, soleFR, soleBL, soleBR);
    const antiClipY = Math.max(0, -minAnySole);
    let minStanceSole = Infinity;
    if (flStance > 0.15) minStanceSole = Math.min(minStanceSole, soleFL);
    if (frStance > 0.15) minStanceSole = Math.min(minStanceSole, soleFR);
    if (blStance > 0.15) minStanceSole = Math.min(minStanceSole, soleBL);
    if (brStance > 0.15) minStanceSole = Math.min(minStanceSole, soleBR);
    const maxStanceW = Math.max(flStance, frStance, blStance, brStance);

    let rootY = antiClipY;
    if (!isAirborneAction && Number.isFinite(minStanceSole)) {
      const plantedRootY = Math.max(antiClipY, -minStanceSole);
      rootY = THREE.MathUtils.lerp(
        antiClipY + pose.airLift,
        plantedRootY,
        THREE.MathUtils.clamp(maxStanceW, 0, 1),
      );
    }
    const finalRootOffsetY = rootY + extraRootY;
    tRig.root.position.y = finalRootOffsetY;

    // Colisão da cauda contra o solo: impede que qualquer segmento atravesse o chão
    const tailFloorClearance = 0.07;
    const tailBaseRelY = tRig.tailBase
      ? tRig.tailBase.matrixWorld.elements[13] - rootWorldY + finalRootOffsetY
      : 1;
    const tailMidRelY = tRig.tailMid
      ? tRig.tailMid.matrixWorld.elements[13] - rootWorldY + finalRootOffsetY
      : 1;
    const tailTipRelY = tRig.tailTip
      ? tRig.tailTip.matrixWorld.elements[13] - rootWorldY + finalRootOffsetY
      : 1;
    const minTailY = Math.min(tailBaseRelY, tailMidRelY, tailTipRelY);
    if (minTailY < tailFloorClearance) {
      const deficit = tailFloorClearance - minTailY;
      const liftAngle = Math.min(0.62, deficit * 3.4);
      if (tRig.tailBase) tRig.tailBase.rotation.x += liftAngle * 0.45;
      if (tRig.tailMid) tRig.tailMid.rotation.x += liftAngle * 0.65;
      if (tRig.tailTip) tRig.tailTip.rotation.x += liftAngle * 0.8;
      if (tigerTailPhysics) {
        for (let i = 0; i < 3; i++) {
          if (tigerTailPhysics.state.pitchVels[i] < 0) {
            tigerTailPhysics.state.pitchVels[i] *= 0.2;
          }
          if (tigerTailPhysics.state.pitchOffsets[i] < 0) {
            tigerTailPhysics.state.pitchOffsets[i] = Math.min(
              0,
              tigerTailPhysics.state.pitchOffsets[i] + liftAngle * 0.35,
            );
          }
        }
      }
    }

    tRig.auraRing.rotation.z = elapsed * 1.8;
    const auraScale = 1 + Math.sin(elapsed * 5) * 0.05;
    tRig.auraRing.scale.set(auraScale, auraScale, 1);
    return;
  }

  const swaySpeed = isBaldur ? 1.8 : isAriana ? 2.0 : isTaiga ? 2.6 : 2.25;
  const breath = boxerIdlePulse === 0 ? 0 : Math.sin(elapsed * swaySpeed);

  const rGait = sampleMartinsWalkLeg(walkPhase);
  const lGait = sampleMartinsWalkLeg(walkPhase + Math.PI);
  const phaseCos = Math.cos(walkPhase);
  const phaseSin = Math.sin(walkPhase);
  const strideAmp = isBaldur ? 0.86 : isAriana ? 0.94 : isTaiga ? 1.12 : 1.0;
  const walkComY = -0.022 * Math.cos(walkPhase * 2) - 0.01;

  let modelY =
    Math.abs(boxerIdlePulse) * 0.012 * idleFactor + walkComY * runBlend;
  let modelZ = 0;

  let hipPitch =
    (isTaiga ? 0.09 : isBaldur ? 0.05 : 0.03) * idleFactor +
    (isTaiga ? 0.08 : 0.04) * runBlend;
  let hipYaw =
    ((isAnchie ? -0.18 : isHarley ? -0.16 : isTaiga ? -0.1 : 0) +
      breath * 0.035) *
      idleFactor +
    0.08 * phaseCos * runBlend;
  let hipRoll =
    breath * 0.02 * idleFactor -
    0.035 * phaseSin * runBlend +
    turnLean * 0.45;

  let leftHipX =
    (isTaiga ? -0.2 : isBaldur ? -0.12 : -0.1) * idleFactor +
    lGait.hipX * strideAmp * runBlend;
  let leftHipY = 0.06 * idleFactor + 0.02 * runBlend;
  let leftHipZ = (isBaldur ? -0.05 : -0.02) * idleFactor - 0.02 * runBlend;
  let rightHipX =
    (isTaiga ? 0.14 : isBaldur ? 0.08 : 0.08) * idleFactor +
    rGait.hipX * strideAmp * runBlend;
  let rightHipY = -0.06 * idleFactor - 0.02 * runBlend;
  let rightHipZ = (isBaldur ? 0.05 : 0.02) * idleFactor + 0.02 * runBlend;

  let leftKneeX =
    (isTaiga ? 0.42 : isBaldur ? 0.24 : 0.22) * idleFactor +
    lGait.kneeX * runBlend;
  let rightKneeX =
    (isTaiga ? 0.34 : isBaldur ? 0.2 : 0.18) * idleFactor +
    rGait.kneeX * runBlend;

  let leftFootX = -0.14 * idleFactor + lGait.footX * runBlend;
  let rightFootX = -0.18 * idleFactor + rGait.footX * runBlend;
  let leftToeX = 0.04 * idleFactor + lGait.toeX * runBlend;
  let rightToeX = 0.08 * idleFactor + rGait.toeX * runBlend;

  let spinePitch =
    (isTaiga ? 0.14 : isBaldur ? 0.07 : isTheo ? 0.03 : 0.05) * idleFactor +
    (isTaiga ? 0.14 : 0.09) * runBlend;
  let spineYaw =
    ((isAnchie ? 0.16 : isHarley ? 0.14 : 0.08) + breath * 0.04) * idleFactor -
    0.13 * phaseCos * runBlend;
  let spineRoll =
    breath * 0.025 * idleFactor + 0.025 * phaseSin * runBlend + turnLean * 0.6;

  let neckPitch = -0.04 * idleFactor - 0.04 * runBlend;
  let headPitch =
    (isTaiga ? -0.08 : -0.04) * idleFactor - 0.05 * runBlend;
  let headYaw =
    ((isAnchie ? -0.12 : isHarley ? -0.1 : -0.05) - breath * 0.02) *
      idleFactor +
    0.07 * phaseCos * runBlend;
  let headRoll = -spineRoll * 0.45;

  // Braços por arquétipo em idle e balanço natural em corrida
  let lShoulderY = -0.06 * idleFactor - 0.05 * phaseCos * runBlend;
  let lShoulderZ = -0.03 * idleFactor;
  let lArmX =
    (isAnchie ? -0.14 : isBiel ? -0.02 + breath * 0.015 : -0.08) * idleFactor +
    (-0.46 * phaseCos + 0.02) * runBlend;
  let lArmY =
    (isAnchie
      ? -0.78
      : isBiel
        ? -0.06
        : isAriana
          ? -0.46
          : isTheo
            ? -0.42
            : isBaldur
              ? -0.34
              : isHarley
                ? -0.44
                : -0.38) *
      idleFactor -
    0.05 * phaseCos * runBlend;
  let lArmZ =
    (isAnchie
      ? -0.68
      : isBiel
        ? -1.34
        : isAriana
          ? -1.06
          : isTheo
            ? -1.04
            : isBaldur
              ? -1.02
              : isHarley
                ? -0.94
                : -0.98) *
      idleFactor -
    1.24 * runBlend;
  let lForeArmX = (isAnchie ? 0.16 : isBiel ? 0.04 : 0.24) * idleFactor;
  let lForeArmY =
    (isAnchie
      ? -0.52
      : isBiel
        ? -0.18
        : isAriana
          ? -1.08
          : isTheo
            ? -1.05
            : isBaldur
              ? -1.32
              : isHarley
                ? -1.48
                : -1.24) *
      idleFactor -
    (0.55 + 0.22 * phaseCos) * runBlend;
  let lForeArmZ = (isBiel ? 0.04 : 0.16) * idleFactor;
  let lHandX = (isBiel ? 0.03 : 0.06) * idleFactor;
  let lHandY = (isBiel ? -0.05 : -0.12) * idleFactor;
  let lHandZ = 0;

  let rShoulderY = 0.06 * idleFactor - 0.05 * phaseCos * runBlend;
  let rShoulderZ = 0.03 * idleFactor;
  let rArmX =
    (isAnchie ? -0.08 : isBiel ? -0.02 - breath * 0.015 : -0.06) * idleFactor +
    (0.46 * phaseCos + 0.02) * runBlend;
  let rArmY =
    (isAnchie
      ? 0.28
      : isBiel
        ? 0.06
        : isAriana
          ? 0.44
          : isTheo
            ? 0.42
            : isBaldur
              ? 0.34
              : isHarley
                ? 0.42
                : 0.38) *
      idleFactor -
    0.05 * phaseCos * runBlend;
  let rArmZ =
    (isAnchie
      ? 1.05
      : isBiel
        ? 1.34
        : isAriana
          ? 1.06
          : isTheo
            ? 1.04
            : isBaldur
              ? 1.02
              : isHarley
                ? 0.94
                : 0.98) *
      idleFactor +
    1.24 * runBlend;
  let rForeArmX = (isAnchie ? 0.26 : isBiel ? 0.04 : 0.24) * idleFactor;
  let rForeArmY =
    (isAnchie
      ? 1.48
      : isBiel
        ? 0.18
        : isAriana
          ? 1.08
          : isTheo
            ? 1.05
            : isBaldur
              ? 1.32
              : isHarley
                ? 1.52
                : 1.24) *
      idleFactor +
    (0.55 - 0.22 * phaseCos) * runBlend;
  let rForeArmZ = (isBiel ? -0.04 : -0.16) * idleFactor;
  let rHandX = (isBiel ? 0.03 : 0.06) * idleFactor;
  let rHandY = (isBiel ? 0.05 : 0.12) * idleFactor;
  let rHandZ = 0;

  let fistCurl = isAriana
    ? 0.18
    : isBiel
      ? 0.22
      : isTheo
        ? 0.28
        : isAnchie
          ? 0.46
          : isTaiga
            ? 0.58
            : 0.96;

  if (dashProgress !== null && dashProgress !== undefined) {
    const p = dashProgress;
    const surge =
      p < 0.72 ? Math.sin(((p / 0.72) * Math.PI) / 2) : 1 - (p - 0.72) / 0.28;
    modelY -= (isTaiga ? 0.15 : 0.12) * surge;
    modelZ += 0.12 * surge;
    hipPitch = THREE.MathUtils.lerp(hipPitch, 0.26, surge);
    leftHipX = THREE.MathUtils.lerp(leftHipX, -0.64, surge);
    leftKneeX = THREE.MathUtils.lerp(leftKneeX, 0.94, surge);
    leftFootX = THREE.MathUtils.lerp(leftFootX, -0.28, surge);
    rightHipX = THREE.MathUtils.lerp(rightHipX, 0.38, surge);
    rightKneeX = THREE.MathUtils.lerp(rightKneeX, 0.56, surge);
    rightFootX = THREE.MathUtils.lerp(rightFootX, -0.44, surge);
    spinePitch = THREE.MathUtils.lerp(spinePitch, 0.4, surge);
    headPitch = THREE.MathUtils.lerp(headPitch, -0.22, surge);
    if (isBaldur) {
      // Ombreada blindada
      lArmY = THREE.MathUtils.lerp(lArmY, -0.58, surge);
      lArmZ = THREE.MathUtils.lerp(lArmZ, -0.82, surge);
      lForeArmY = THREE.MathUtils.lerp(lForeArmY, -1.78, surge);
      rArmY = THREE.MathUtils.lerp(rArmY, 0.58, surge);
      rArmZ = THREE.MathUtils.lerp(rArmZ, 0.82, surge);
      rForeArmY = THREE.MathUtils.lerp(rForeArmY, 1.78, surge);
    } else {
      lArmX = THREE.MathUtils.lerp(lArmX, 0.52, surge);
      lArmZ = THREE.MathUtils.lerp(lArmZ, -1.16, surge);
      lForeArmY = THREE.MathUtils.lerp(lForeArmY, -0.42, surge);
      rArmX = THREE.MathUtils.lerp(rArmX, 0.52, surge);
      rArmZ = THREE.MathUtils.lerp(rArmZ, 1.16, surge);
      rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.42, surge);
    }
  } else if (
    skillProgress !== null &&
    skillProgress !== undefined &&
    skillKind
  ) {
    const p = skillProgress;
    if (isBiel) {
      // Biel: movimentos calculados de estudioso com grimório flutuante
      if (skillKind === 'bolaDeFogo') {
        if (skillVariant === 'recast') {
          // Q reativação: fecha os dedos apertando uma flor imaginária
          const env = p < 0.48 ? Math.sin(((p / 0.48) * Math.PI) / 2) : 1 - (p - 0.48) / 0.52;
          spineYaw = THREE.MathUtils.lerp(spineYaw, 0.22, env);
          rArmY = THREE.MathUtils.lerp(rArmY, 1.18, env);
          rArmZ = THREE.MathUtils.lerp(rArmZ, 0.16, env);
          rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.48, env);
        } else if (p < 0.42) {
          // Q início: aproxima a mão da página verde e puxa uma semente do desenho
          const pull = Math.sin(((p / 0.42) * Math.PI) / 2);
          spineYaw = THREE.MathUtils.lerp(spineYaw, -0.34, pull);
          headYaw = THREE.MathUtils.lerp(headYaw, -0.24, pull);
          headPitch = THREE.MathUtils.lerp(headPitch, 0.14, pull);
          rArmY = THREE.MathUtils.lerp(rArmY, 0.85, pull);
          rArmZ = THREE.MathUtils.lerp(rArmZ, 0.34, pull);
          rForeArmY = THREE.MathUtils.lerp(rForeArmY, 1.08, pull);
          lArmY = THREE.MathUtils.lerp(lArmY, -0.78, pull);
          lArmZ = THREE.MathUtils.lerp(lArmZ, -0.74, pull);
        } else {
          // Lança a semente com gesto fluido dos dedos
          const throwEase = 1 - Math.pow(1 - (p - 0.42) / 0.58, 2.2);
          const rec = p > 0.72 ? (p - 0.72) / 0.28 : 0;
          const blend = throwEase * (1 - rec * 0.65);
          spineYaw = THREE.MathUtils.lerp(-0.34, 0.28, blend);
          rArmY = THREE.MathUtils.lerp(0.85, 1.32, blend);
          rArmZ = THREE.MathUtils.lerp(0.34, 0.08, blend);
          rForeArmY = THREE.MathUtils.lerp(1.08, 0.12, blend);
        }
      } else if (skillKind === 'estacaDeGelo') {
        if (skillVariant === 'stepB') {
          // W2: desenha segundo símbolo coordenado no ar
          const draw = Math.sin(Math.min(1, p / 0.75) * Math.PI);
          spineYaw = THREE.MathUtils.lerp(spineYaw, 0.24 * Math.sin(p * Math.PI * 2), draw);
          rArmY = THREE.MathUtils.lerp(rArmY, 1.15 + Math.cos(p * Math.PI * 2) * 0.22, draw);
          rArmZ = THREE.MathUtils.lerp(rArmZ, -0.08 + Math.sin(p * Math.PI * 2) * 0.26, draw);
          rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.22, draw);
          lArmY = THREE.MathUtils.lerp(lArmY, -0.62, draw);
        } else {
          // W1: ergue a mão e desenha uma linha vertical nítida no ar
          const draw = p < 0.78 ? Math.sin(((p / 0.78) * Math.PI) / 2) : 1 - (p - 0.78) / 0.22;
          const sweepY = THREE.MathUtils.lerp(-0.38, 0.52, Math.min(1, p / 0.72));
          spinePitch = THREE.MathUtils.lerp(spinePitch, 0.04, draw);
          rArmX = THREE.MathUtils.lerp(rArmX, sweepY * 0.45, draw);
          rArmY = THREE.MathUtils.lerp(rArmY, 1.12, draw);
          rArmZ = THREE.MathUtils.lerp(rArmZ, sweepY, draw);
          rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.16, draw);
        }
      } else if (skillKind === 'laminaDeAgua') {
        if (skillVariant === 'recast') {
          // E reativação: estala os dedos para puxar de volta ao instante original
          const snapEnv = p < 0.42 ? Math.sin(((p / 0.42) * Math.PI) / 2) : 1 - (p - 0.42) / 0.58;
          spineYaw = THREE.MathUtils.lerp(spineYaw, 0.18, snapEnv);
          headPitch = THREE.MathUtils.lerp(headPitch, -0.08, snapEnv);
          rArmY = THREE.MathUtils.lerp(rArmY, 1.14, snapEnv);
          rArmZ = THREE.MathUtils.lerp(rArmZ, -0.18, snapEnv);
          rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.88, snapEnv);
        } else {
          // E início: ergue a mão e gira o dedo indicador no sentido anti-horário
          const circle = Math.sin(Math.min(1, p / 0.85) * Math.PI);
          const ccwAngle = -p * Math.PI * 2.2;
          rArmY = THREE.MathUtils.lerp(rArmY, 1.16 + Math.cos(ccwAngle) * 0.18, circle);
          rArmZ = THREE.MathUtils.lerp(rArmZ, -0.14 + Math.sin(ccwAngle) * 0.22, circle);
          rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.24, circle);
          rHandZ = Math.sin(ccwAngle) * 0.28 * circle;
        }
      } else {
        // R: Axioma da Realidade (início com mão erguida observando símbolos escapando)
        const raise = Math.sin(Math.min(1, p / 0.85) * Math.PI);
        spinePitch = THREE.MathUtils.lerp(spinePitch, -0.08, raise);
        headPitch = THREE.MathUtils.lerp(headPitch, -0.14, raise);
        lArmY = THREE.MathUtils.lerp(lArmY, -0.68, raise);
        lArmZ = THREE.MathUtils.lerp(lArmZ, -0.58, raise);
        rArmY = THREE.MathUtils.lerp(rArmY, 1.05, raise);
        rArmZ = THREE.MathUtils.lerp(rArmZ, -0.48, raise);
        rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.28, raise);
      }
    } else if (isTaiga) {
      if (skillKind === 'bolaDeFogo') {
        // Q — Corte Incandescente (giro circular com a foice dupla; reativação gira no sentido oposto)
        const dir = skillVariant === 'recast' ? -1 : 1;
        const env = p < 0.72 ? Math.sin(((p / 0.72) * Math.PI) / 2) : 1 - (p - 0.72) / 0.28;
        modelZ += 0.14 * env;
        hipYaw = dir * p * Math.PI * 2.0;
        spineYaw = dir * 0.42 * env;
        spinePitch = THREE.MathUtils.lerp(spinePitch, 0.2, env);
        rArmY = THREE.MathUtils.lerp(rArmY, 1.15, env);
        rArmZ = THREE.MathUtils.lerp(rArmZ, 0.42, env);
        rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.18, env);
        lArmY = THREE.MathUtils.lerp(lArmY, -0.82, env);
        lArmZ = THREE.MathUtils.lerp(lArmZ, -0.62, env);
      } else if (skillKind === 'estacaDeGelo') {
        // W — Bênção da Guardiã: ergue a foice dupla na frente do peito invocando o escudo divino
        const env = p < 0.5 ? Math.sin(((p / 0.5) * Math.PI) / 2) : 1 - (p - 0.5) / 0.5;
        spinePitch = THREE.MathUtils.lerp(spinePitch, -0.08, env);
        lArmY = THREE.MathUtils.lerp(lArmY, -1.04, env);
        lArmZ = THREE.MathUtils.lerp(lArmZ, -0.36, env);
        lForeArmY = THREE.MathUtils.lerp(lForeArmY, -1.18, env);
        rArmY = THREE.MathUtils.lerp(rArmY, 1.04, env);
        rArmZ = THREE.MathUtils.lerp(rArmZ, 0.36, env);
        rForeArmY = THREE.MathUtils.lerp(rForeArmY, 1.18, env);
      } else if (skillKind === 'laminaDeAgua') {
        // E — Investida Flamejante: avança inclinada segurando a foice dupla lateralmente
        const env = Math.sin(Math.min(1, p / 0.85) * Math.PI);
        modelY -= 0.14 * env;
        modelZ += 0.18 * env;
        spinePitch = THREE.MathUtils.lerp(spinePitch, 0.36, env);
        spineYaw = THREE.MathUtils.lerp(spineYaw, -0.34, env);
        rArmY = THREE.MathUtils.lerp(rArmY, -0.25, env);
        rArmZ = THREE.MathUtils.lerp(rArmZ, 0.88, env);
        rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.32, env);
        lArmY = THREE.MathUtils.lerp(lArmY, -0.68, env);
        lArmZ = THREE.MathUtils.lerp(lArmZ, -0.82, env);
      } else {
        // R — Julgamento Celestial: ergue a foice no alto com salto e golpeia o chão com força divina
        if (p < 0.42) {
          const rise = Math.sin(((p / 0.42) * Math.PI) / 2);
          modelY += 0.46 * rise;
          spinePitch = THREE.MathUtils.lerp(spinePitch, -0.22, rise);
          rArmY = THREE.MathUtils.lerp(rArmY, 0.55, rise);
          rArmZ = THREE.MathUtils.lerp(rArmZ, -0.68, rise);
          rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.25, rise);
          lArmY = THREE.MathUtils.lerp(lArmY, -0.55, rise);
          lArmZ = THREE.MathUtils.lerp(lArmZ, 0.68, rise);
        } else if (p < 0.72) {
          const slam = 1 - Math.pow(1 - (p - 0.42) / 0.3, 2.5);
          modelY += 0.46 * (1 - slam) - 0.12 * slam;
          modelZ += 0.2 * slam;
          spinePitch = THREE.MathUtils.lerp(-0.22, 0.44, slam);
          rArmY = THREE.MathUtils.lerp(0.55, 1.32, slam);
          rArmZ = THREE.MathUtils.lerp(-0.68, 0.28, slam);
          lArmY = THREE.MathUtils.lerp(-0.55, -1.24, slam);
          lArmZ = THREE.MathUtils.lerp(0.68, -0.28, slam);
        } else {
          const rec = 1 - (p - 0.72) / 0.28;
          modelY -= 0.12 * rec;
          spinePitch = THREE.MathUtils.lerp(spinePitch, 0.44, rec);
        }
      }
    } else if (skillKind === 'bolaDeFogo') {
      if (p < 0.28) {
        const ease = Math.sin(((p / 0.28) * Math.PI) / 2);
        modelY -= 0.07 * ease;
        spineYaw = THREE.MathUtils.lerp(spineYaw, -0.42, ease);
        rArmY = THREE.MathUtils.lerp(rArmY, -0.2, ease);
        rArmZ = THREE.MathUtils.lerp(rArmZ, 0.72, ease);
        rForeArmY = THREE.MathUtils.lerp(rForeArmY, 1.48, ease);
      } else if (p < 0.65) {
        const snap = 1 - Math.pow(1 - (p - 0.28) / 0.37, 2.4);
        modelZ += 0.14 * snap;
        spineYaw = THREE.MathUtils.lerp(-0.42, 0.45, snap);
        spinePitch = THREE.MathUtils.lerp(spinePitch, 0.24, snap);
        rArmY = THREE.MathUtils.lerp(-0.2, 1.28, snap);
        rArmZ = THREE.MathUtils.lerp(0.72, 0.12, snap);
        rForeArmY = THREE.MathUtils.lerp(1.48, 0.08, snap);
        fistCurl = 0.25;
      } else {
        const rec = 1 - Math.pow((p - 0.65) / 0.35, 0.72);
        modelZ += 0.14 * rec;
        rArmY = THREE.MathUtils.lerp(rArmY, 1.28, rec);
        rArmZ = THREE.MathUtils.lerp(rArmZ, 0.12, rec);
        rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.08, rec);
      }
    } else if (skillKind === 'estacaDeGelo') {
      if (p < 0.25) {
        const ease = Math.sin(((p / 0.25) * Math.PI) / 2);
        modelY -= 0.08 * ease;
        lArmZ = THREE.MathUtils.lerp(lArmZ, -0.78, ease);
        lForeArmY = THREE.MathUtils.lerp(lForeArmY, -1.45, ease);
        rArmZ = THREE.MathUtils.lerp(rArmZ, 0.78, ease);
        rForeArmY = THREE.MathUtils.lerp(rForeArmY, 1.45, ease);
      } else if (p < 0.62) {
        const thrust = 1 - Math.pow(1 - (p - 0.25) / 0.37, 2.4);
        modelZ += 0.15 * thrust;
        lArmY = THREE.MathUtils.lerp(lArmY, -1.28, thrust);
        lArmZ = THREE.MathUtils.lerp(-0.78, -0.12, thrust);
        lForeArmY = THREE.MathUtils.lerp(-1.45, -0.08, thrust);
        rArmY = THREE.MathUtils.lerp(rArmY, 1.28, thrust);
        rArmZ = THREE.MathUtils.lerp(0.78, 0.12, thrust);
        rForeArmY = THREE.MathUtils.lerp(1.45, 0.08, thrust);
        fistCurl = 0.2;
      } else {
        const rec = 1 - Math.pow((p - 0.62) / 0.38, 0.72);
        modelZ += 0.15 * rec;
        lArmY = THREE.MathUtils.lerp(lArmY, -1.28, rec);
        rArmY = THREE.MathUtils.lerp(rArmY, 1.28, rec);
      }
    } else if (skillKind === 'laminaDeAgua') {
      const spin = Math.sin(Math.min(1, p / 0.72) * Math.PI);
      hipYaw = THREE.MathUtils.lerp(hipYaw, 0.55, spin);
      spineYaw = THREE.MathUtils.lerp(spineYaw, 0.72, spin);
      lArmY = THREE.MathUtils.lerp(lArmY, -0.82, spin);
      lArmZ = THREE.MathUtils.lerp(lArmZ, -0.25, spin);
      lForeArmY = THREE.MathUtils.lerp(lForeArmY, -0.2, spin);
      rArmY = THREE.MathUtils.lerp(rArmY, 0.82, spin);
      rArmZ = THREE.MathUtils.lerp(rArmZ, 0.25, spin);
      rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.2, spin);
      fistCurl = 0.35;
    } else {
      // chuvaDePedras: elevação dupla e impacto no solo
      if (p < 0.36) {
        const ease = Math.sin(((p / 0.36) * Math.PI) / 2);
        modelY += 0.06 * ease;
        spinePitch = THREE.MathUtils.lerp(spinePitch, -0.14, ease);
        lArmZ = THREE.MathUtils.lerp(lArmZ, 0.58, ease);
        lForeArmY = THREE.MathUtils.lerp(lForeArmY, -0.25, ease);
        rArmZ = THREE.MathUtils.lerp(rArmZ, -0.58, ease);
        rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.25, ease);
      } else if (p < 0.68) {
        const slam = 1 - Math.pow(1 - (p - 0.36) / 0.32, 2.6);
        modelY -= 0.12 * slam;
        spinePitch = THREE.MathUtils.lerp(-0.14, 0.38, slam);
        lArmY = THREE.MathUtils.lerp(lArmY, -1.15, slam);
        lArmZ = THREE.MathUtils.lerp(0.58, -0.45, slam);
        rArmY = THREE.MathUtils.lerp(rArmY, 1.15, slam);
        rArmZ = THREE.MathUtils.lerp(-0.58, 0.45, slam);
      } else {
        const rec = 1 - Math.pow((p - 0.68) / 0.32, 0.72);
        modelY -= 0.12 * rec;
        spinePitch = THREE.MathUtils.lerp(spinePitch, 0.38, rec);
      }
    }
  } else if (attackProgress !== null) {
    const p = attackProgress;
    if (isAnchie) {
      // Atiradora Astral (2 passos à distância)
      if (comboStep === 0) {
        if (p < 0.34) {
          const draw = Math.sin(((p / 0.34) * Math.PI) / 2);
          hipYaw = THREE.MathUtils.lerp(hipYaw, -0.32, draw);
          spineYaw = THREE.MathUtils.lerp(spineYaw, -0.36, draw);
          lArmY = THREE.MathUtils.lerp(lArmY, -1.24, draw);
          lArmZ = THREE.MathUtils.lerp(lArmZ, -0.14, draw);
          lForeArmY = THREE.MathUtils.lerp(lForeArmY, -0.08, draw);
          rArmY = THREE.MathUtils.lerp(rArmY, 0.18, draw);
          rArmZ = THREE.MathUtils.lerp(rArmZ, 0.28, draw);
          rForeArmY = THREE.MathUtils.lerp(rForeArmY, 1.62, draw);
          headYaw = THREE.MathUtils.lerp(headYaw, 0.28, draw);
        } else if (p < 0.68) {
          const snap = 1 - Math.pow(1 - (p - 0.34) / 0.34, 2.4);
          modelZ -= 0.05 * snap;
          lArmY = THREE.MathUtils.lerp(-1.24, -1.1, snap);
          lArmZ = THREE.MathUtils.lerp(-0.14, -0.05, snap);
          rArmY = THREE.MathUtils.lerp(0.18, -0.34, snap);
          rArmZ = THREE.MathUtils.lerp(0.28, 0.56, snap);
          rForeArmY = THREE.MathUtils.lerp(1.62, 0.48, snap);
          fistCurl = THREE.MathUtils.lerp(0.55, 0.1, snap);
        } else {
          const rec = 1 - Math.pow((p - 0.68) / 0.32, 0.72);
          lArmY = THREE.MathUtils.lerp(lArmY, -1.1, rec);
          rArmZ = THREE.MathUtils.lerp(rArmZ, 0.56, rec);
        }
      } else {
        // Passo 2: Disparo duplo rápido com passo lateral
        const snap = p < 0.45 ? Math.sin(((p / 0.45) * Math.PI) / 2) : 1 - (p - 0.45) / 0.55;
        modelY += 0.05 * snap;
        spinePitch = THREE.MathUtils.lerp(spinePitch, 0.14, snap);
        lArmY = THREE.MathUtils.lerp(lArmY, -1.26, snap);
        lArmZ = THREE.MathUtils.lerp(lArmZ, -0.1, snap);
        lForeArmY = THREE.MathUtils.lerp(lForeArmY, -0.1, snap);
        rArmY = THREE.MathUtils.lerp(rArmY, 1.24, snap);
        rArmZ = THREE.MathUtils.lerp(rArmZ, 0.16, snap);
        rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.15, snap);
        fistCurl = 0.18;
      }
    } else if (isBiel) {
      // Biel Ataque Básico: aponta dois dedos de forma calma e precisa enquanto a esfera de tinta sai do grimório
      const aimEnv = p < 0.35 ? Math.sin(((p / 0.35) * Math.PI) / 2) : p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3;
      spineYaw = THREE.MathUtils.lerp(spineYaw, comboStep === 0 ? 0.18 : 0.24, aimEnv);
      spinePitch = THREE.MathUtils.lerp(spinePitch, 0.06, aimEnv);
      headYaw = THREE.MathUtils.lerp(headYaw, -0.12, aimEnv);
      lArmY = THREE.MathUtils.lerp(lArmY, -0.64, aimEnv);
      lArmZ = THREE.MathUtils.lerp(lArmZ, -0.82, aimEnv);
      lForeArmY = THREE.MathUtils.lerp(lForeArmY, -0.88, aimEnv);
      rArmY = THREE.MathUtils.lerp(rArmY, 1.32, aimEnv);
      rArmZ = THREE.MathUtils.lerp(rArmZ, 0.1, aimEnv);
      rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.1, aimEnv);
      fistCurl = 0.22;
    } else if (isAriana || isTheo) {
      // Conjuradores oníricos / tempestuosos (2 passos de magia)
      if (comboStep === 0) {
        if (p < 0.28) {
          const charge = Math.sin(((p / 0.28) * Math.PI) / 2);
          spineYaw = THREE.MathUtils.lerp(spineYaw, -0.3, charge);
          lArmY = THREE.MathUtils.lerp(lArmY, -0.78, charge);
          lArmZ = THREE.MathUtils.lerp(lArmZ, -0.72, charge);
          rArmY = THREE.MathUtils.lerp(rArmY, -0.16, charge);
          rArmZ = THREE.MathUtils.lerp(rArmZ, 0.62, charge);
          rForeArmY = THREE.MathUtils.lerp(rForeArmY, 1.42, charge);
        } else if (p < 0.64) {
          const cast = 1 - Math.pow(1 - (p - 0.28) / 0.36, 2.5);
          modelZ += 0.09 * cast;
          spineYaw = THREE.MathUtils.lerp(-0.3, 0.38, cast);
          spinePitch = THREE.MathUtils.lerp(spinePitch, 0.14, cast);
          lArmY = THREE.MathUtils.lerp(-0.78, -0.45, cast);
          lArmZ = THREE.MathUtils.lerp(-0.72, -0.92, cast);
          rArmY = THREE.MathUtils.lerp(-0.16, 1.28, cast);
          rArmZ = THREE.MathUtils.lerp(0.62, 0.08, cast);
          rForeArmY = THREE.MathUtils.lerp(1.42, 0.08, cast);
          fistCurl = 0.12;
        } else {
          const rec = 1 - Math.pow((p - 0.64) / 0.36, 0.72);
          rArmY = THREE.MathUtils.lerp(rArmY, 1.28, rec);
          rArmZ = THREE.MathUtils.lerp(rArmZ, 0.08, rec);
          rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.08, rec);
        }
      } else {
        const arc = p < 0.5 ? Math.sin(((p / 0.5) * Math.PI) / 2) : 1 - (p - 0.5) / 0.5;
        modelY += 0.04 * arc;
        spinePitch = THREE.MathUtils.lerp(spinePitch, 0.16, arc);
        lArmY = THREE.MathUtils.lerp(lArmY, -1.2, arc);
        lArmZ = THREE.MathUtils.lerp(lArmZ, -0.14, arc);
        lForeArmY = THREE.MathUtils.lerp(lForeArmY, -0.12, arc);
        rArmY = THREE.MathUtils.lerp(rArmY, 1.2, arc);
        rArmZ = THREE.MathUtils.lerp(rArmZ, 0.14, arc);
        rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.12, arc);
        fistCurl = 0.12;
      }
    } else if (isBaldur) {
      // Colosso Blindado (3 golpes pesados)
      if (comboStep === 0) {
        if (p < 0.32) {
          const wind = Math.sin(((p / 0.32) * Math.PI) / 2);
          spineYaw = THREE.MathUtils.lerp(spineYaw, -0.45, wind);
          rArmY = THREE.MathUtils.lerp(rArmY, -0.32, wind);
          rArmZ = THREE.MathUtils.lerp(rArmZ, 0.45, wind);
          rForeArmY = THREE.MathUtils.lerp(rForeArmY, 1.4, wind);
        } else if (p < 0.64) {
          const smash = 1 - Math.pow(1 - (p - 0.32) / 0.32, 2.3);
          modelZ += 0.16 * smash;
          spineYaw = THREE.MathUtils.lerp(-0.45, 0.52, smash);
          spinePitch = THREE.MathUtils.lerp(spinePitch, 0.24, smash);
          rArmY = THREE.MathUtils.lerp(-0.32, 1.32, smash);
          rArmZ = THREE.MathUtils.lerp(0.45, 0.18, smash);
          rForeArmY = THREE.MathUtils.lerp(1.4, 0.22, smash);
        } else {
          const rec = 1 - Math.pow((p - 0.64) / 0.36, 0.7);
          modelZ += 0.16 * rec;
          rArmY = THREE.MathUtils.lerp(rArmY, 1.32, rec);
        }
      } else if (comboStep === 1) {
        if (p < 0.3) {
          const wind = Math.sin(((p / 0.3) * Math.PI) / 2);
          spineYaw = THREE.MathUtils.lerp(spineYaw, 0.42, wind);
          lArmY = THREE.MathUtils.lerp(lArmY, 0.3, wind);
          lArmZ = THREE.MathUtils.lerp(lArmZ, -0.45, wind);
        } else if (p < 0.64) {
          const smash = 1 - Math.pow(1 - (p - 0.3) / 0.34, 2.3);
          modelZ += 0.18 * smash;
          spineYaw = THREE.MathUtils.lerp(0.42, -0.52, smash);
          lArmY = THREE.MathUtils.lerp(0.3, -1.32, smash);
          lArmZ = THREE.MathUtils.lerp(-0.45, -0.18, smash);
          lForeArmY = THREE.MathUtils.lerp(lForeArmY, -0.2, smash);
        } else {
          const rec = 1 - Math.pow((p - 0.64) / 0.36, 0.7);
          modelZ += 0.18 * rec;
          lArmY = THREE.MathUtils.lerp(lArmY, -1.32, rec);
        }
      } else {
        // Esmagamento duplo de colosso
        if (p < 0.35) {
          const raise = Math.sin(((p / 0.35) * Math.PI) / 2);
          modelY += 0.08 * raise;
          spinePitch = THREE.MathUtils.lerp(spinePitch, -0.18, raise);
          lArmZ = THREE.MathUtils.lerp(lArmZ, 0.65, raise);
          rArmZ = THREE.MathUtils.lerp(rArmZ, -0.65, raise);
        } else if (p < 0.68) {
          const slam = 1 - Math.pow(1 - (p - 0.35) / 0.33, 2.6);
          modelY -= 0.15 * slam;
          modelZ += 0.2 * slam;
          spinePitch = THREE.MathUtils.lerp(-0.18, 0.42, slam);
          lArmY = THREE.MathUtils.lerp(lArmY, -1.18, slam);
          lArmZ = THREE.MathUtils.lerp(0.65, -0.45, slam);
          rArmY = THREE.MathUtils.lerp(rArmY, 1.18, slam);
          rArmZ = THREE.MathUtils.lerp(-0.65, 0.45, slam);
        } else {
          const rec = 1 - Math.pow((p - 0.68) / 0.32, 0.72);
          modelY -= 0.15 * rec;
          spinePitch = THREE.MathUtils.lerp(spinePitch, 0.42, rec);
        }
      }
    } else if (isTaiga) {
      // Taiga Paladina — ataques amplos com a Foice Dupla
      if (comboStep === 0) {
        const snap = p < 0.48 ? Math.sin(((p / 0.48) * Math.PI) / 2) : 1 - (p - 0.48) / 0.52;
        modelZ += 0.14 * snap;
        hipYaw = THREE.MathUtils.lerp(hipYaw, 0.36, snap);
        spineYaw = THREE.MathUtils.lerp(spineYaw, 0.58, snap);
        spinePitch = THREE.MathUtils.lerp(spinePitch, 0.22, snap);
        rArmY = THREE.MathUtils.lerp(-0.35, 1.38, snap);
        rArmZ = THREE.MathUtils.lerp(0.62, 0.18, snap);
        rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.18, snap);
        lArmY = THREE.MathUtils.lerp(lArmY, -0.82, snap);
        lArmZ = THREE.MathUtils.lerp(lArmZ, -0.65, snap);
        fistCurl = 0.72;
      } else if (comboStep === 1) {
        const snap = p < 0.48 ? Math.sin(((p / 0.48) * Math.PI) / 2) : 1 - (p - 0.48) / 0.52;
        modelZ += 0.16 * snap;
        hipYaw = THREE.MathUtils.lerp(hipYaw, -0.36, snap);
        spineYaw = THREE.MathUtils.lerp(spineYaw, -0.54, snap);
        spinePitch = THREE.MathUtils.lerp(spinePitch, 0.24, snap);
        rArmY = THREE.MathUtils.lerp(1.2, -0.22, snap);
        rArmZ = THREE.MathUtils.lerp(0.18, 0.74, snap);
        rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.32, snap);
        lArmY = THREE.MathUtils.lerp(lArmY, -0.95, snap);
        fistCurl = 0.72;
      } else {
        // Giro de execução com as duas lâminas
        const spin = p < 0.55 ? Math.sin(((p / 0.55) * Math.PI) / 2) : 1 - (p - 0.55) / 0.45;
        modelY += Math.sin(spin * Math.PI) * 0.14;
        modelZ += 0.24 * spin;
        hipYaw = p * Math.PI * 1.85;
        spinePitch = THREE.MathUtils.lerp(spinePitch, 0.34, spin);
        rArmY = THREE.MathUtils.lerp(rArmY, 1.24, spin);
        rArmZ = THREE.MathUtils.lerp(rArmZ, 0.44, spin);
        rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.15, spin);
        lArmY = THREE.MathUtils.lerp(lArmY, -0.95, spin);
        fistCurl = 0.76;
      }
    } else {
      // Harley: Brawler ágil de 3 golpes
      if (comboStep === 0) {
        const snap = p < 0.48 ? Math.sin(((p / 0.48) * Math.PI) / 2) : 1 - (p - 0.48) / 0.52;
        modelZ += 0.12 * snap;
        spineYaw = THREE.MathUtils.lerp(spineYaw, -0.42, snap);
        lArmY = THREE.MathUtils.lerp(lArmY, -1.28, snap);
        lArmZ = THREE.MathUtils.lerp(lArmZ, -0.18, snap);
        lForeArmY = THREE.MathUtils.lerp(lForeArmY, -0.14, snap);
      } else if (comboStep === 1) {
        const snap = p < 0.5 ? Math.sin(((p / 0.5) * Math.PI) / 2) : 1 - (p - 0.5) / 0.5;
        modelZ += 0.15 * snap;
        spineYaw = THREE.MathUtils.lerp(spineYaw, 0.48, snap);
        rArmY = THREE.MathUtils.lerp(rArmY, 1.32, snap);
        rArmZ = THREE.MathUtils.lerp(rArmZ, 0.14, snap);
        rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.14, snap);
      } else {
        const upper = p < 0.55 ? Math.sin(((p / 0.55) * Math.PI) / 2) : 1 - (p - 0.55) / 0.45;
        modelY += Math.sin(upper * Math.PI) * 0.12;
        modelZ += 0.18 * upper;
        spinePitch = THREE.MathUtils.lerp(spinePitch, -0.12, upper);
        rArmY = THREE.MathUtils.lerp(rArmY, 1.05, upper);
        rArmZ = THREE.MathUtils.lerp(rArmZ, -0.58, upper);
        rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.85, upper);
      }
    }
  }

  let bielGesture: BielRightGesture = 'default';
  let bielPinchAmt = 0.85;

  if (isBiel) {
    // Caminhada calma vs Corrida inclinada para Biel quando não está em habilidade/override
    if (
      bielSlowWalk &&
      runBlend > 0.08 &&
      !bielStateOverride &&
      skillProgress == null &&
      attackProgress === null &&
      dashProgress == null
    ) {
      spinePitch = THREE.MathUtils.lerp(0.03, 0.06, runBlend);
      leftHipX *= 0.68;
      rightHipX *= 0.68;
      leftKneeX *= 0.72;
      rightKneeX *= 0.72;
      lArmY = -0.44;
      lArmZ = -0.84;
      lForeArmY = -0.86;
      rArmX = 0.18 * phaseCos;
      rArmY = 0.24;
      rArmZ = 1.08;
      rForeArmY = 0.55;
    } else if (
      runBlend > 0.45 &&
      !bielStateOverride &&
      skillProgress == null &&
      attackProgress === null &&
      dashProgress == null
    ) {
      // Correr: corpo inclinado para frente e braço livre equilibrando
      spinePitch = THREE.MathUtils.lerp(spinePitch, 0.24, runBlend);
      hipPitch = THREE.MathUtils.lerp(hipPitch, 0.09, runBlend);
      lArmY = -0.25;
      lArmZ = -1.05;
      lForeArmY = -0.95;
    }

    // Axioma da Realidade ativo (preparação & finalização em combate ou preview)
    if (bielAxiomHold && !bielStateOverride) {
      if (bielAxiomFinishing) {
        spinePitch = 0.12;
        headPitch = -0.05;
        rArmY = 1.24;
        rArmZ = 0.22;
        rForeArmY = 0.65;
        bielGesture = 'fist';
      } else {
        spinePitch = -0.06;
        headPitch = -0.14;
        lArmY = -0.64;
        lArmZ = -0.54;
        lForeArmY = -0.75;
        rArmY = 1.05;
        rArmZ = -0.44;
        rForeArmY = 0.25;
        bielGesture = 'open_write';
      }
    } else if (attackProgress !== null && !bielStateOverride) {
      bielGesture = 'two_finger_point';
    } else if (skillProgress != null && !bielStateOverride) {
      if (skillKind === 'bolaDeFogo') {
        if (skillVariant === 'recast') {
          bielGesture = 'pinch_squeeze';
          bielPinchAmt = THREE.MathUtils.lerp(0.15, 0.96, Math.min(1, skillProgress * 1.8));
        } else {
          bielGesture = skillProgress < 0.44 ? 'pinch_squeeze' : 'two_finger_point';
          bielPinchAmt = skillProgress < 0.25 ? 0.2 : 0.88;
        }
      } else if (skillKind === 'estacaDeGelo') {
        bielGesture = 'index_point';
      } else if (skillKind === 'laminaDeAgua') {
        if (skillVariant === 'recast') {
          bielGesture = skillProgress < 0.42 ? 'pinch_squeeze' : 'open_write';
          bielPinchAmt = 0.92;
        } else {
          bielGesture = 'index_point';
        }
      } else {
        bielGesture = 'open_write';
      }
    } else if (
      elapsed > 0.05 &&
      runBlend < 0.25 &&
      !(bielSlowWalk && runBlend > 0.08) &&
      dashProgress == null &&
      !bielStateOverride
    ) {
      // A cada 5s parado, Biel ergue a mão direita e ajeita os óculos
      const glassCycle = ((elapsed % 5.0) + 5.0) % 5.0;
      if (glassCycle >= 3.7 && glassCycle < 4.95) {
        const u = (glassCycle - 3.7) / 1.25;
        let glassWeight = 0;
        let glassNudge = 0;
        if (u < 0.3) {
          const k = u / 0.3;
          glassWeight = k * k * (3 - 2 * k);
        } else if (u <= 0.68) {
          glassWeight = 1;
          const m = (u - 0.3) / 0.38;
          glassNudge = Math.sin(m * Math.PI);
        } else {
          const k = 1 - (u - 0.68) / 0.32;
          glassWeight = k * k * (3 - 2 * k);
        }
        glassWeight *= Math.max(0, 1 - runBlend * 4);
        if (glassWeight > 0.001) {
          headPitch += 0.05 * glassWeight - 0.04 * glassNudge;
          headYaw += -0.04 * glassWeight;
          rShoulderY = THREE.MathUtils.lerp(rShoulderY, 0.14, glassWeight);
          rShoulderZ = THREE.MathUtils.lerp(rShoulderZ, -0.08, glassWeight);
          rArmX = THREE.MathUtils.lerp(rArmX, -0.32, glassWeight);
          rArmY = THREE.MathUtils.lerp(rArmY, 0.92, glassWeight);
          rArmZ = THREE.MathUtils.lerp(rArmZ, 0.36, glassWeight);
          rForeArmX = THREE.MathUtils.lerp(rForeArmX, 0.12, glassWeight);
          rForeArmY = THREE.MathUtils.lerp(
            rForeArmY,
            2.04 + glassNudge * 0.14,
            glassWeight,
          );
          rForeArmZ = THREE.MathUtils.lerp(rForeArmZ, -0.52, glassWeight);
          rHandX = THREE.MathUtils.lerp(rHandX, 0.14, glassWeight);
          rHandY = THREE.MathUtils.lerp(rHandY, 0.22, glassWeight);
          rHandZ = THREE.MathUtils.lerp(
            rHandZ,
            -0.18 + glassNudge * 0.12,
            glassWeight,
          );
          if (glassWeight > 0.15) {
            bielGesture = 'two_finger_point';
          }
        }
      }
    }

    // Overrides dos estados completos / Teste Dev
    if (bielStateOverride) {
      const { id, progress: ovP, elapsed: ovT } = bielStateOverride;
      if (id === 'caminhar') {
        const wPhase = ovT * 6.4;
        const wCos = Math.cos(wPhase);
        const wSin = Math.sin(wPhase);
        const rg = sampleMartinsWalkLeg(wPhase);
        const lg = sampleMartinsWalkLeg(wPhase + Math.PI);
        modelY = -0.015 * Math.cos(wPhase * 2);
        hipPitch = 0.03;
        hipYaw = 0.05 * wCos;
        hipRoll = -0.02 * wSin;
        leftHipX = lg.hipX * 0.65;
        rightHipX = rg.hipX * 0.65;
        leftKneeX = lg.kneeX * 0.7;
        rightKneeX = rg.kneeX * 0.7;
        leftFootX = lg.footX * 0.65;
        rightFootX = rg.footX * 0.65;
        spinePitch = 0.04;
        spineYaw = -0.08 * wCos;
        headPitch = -0.02;
        headYaw = 0.04;
        lArmX = -0.08;
        lArmY = -0.52;
        lArmZ = -0.82;
        lForeArmY = -0.92;
        rArmX = 0.22 * wCos;
        rArmY = 0.24;
        rArmZ = 1.08;
        rForeArmY = 0.56 - 0.14 * wCos;
      } else if (id === 'correr') {
        const wPhase = ovT * 11.4;
        const wCos = Math.cos(wPhase);
        const wSin = Math.sin(wPhase);
        const rg = sampleMartinsWalkLeg(wPhase);
        const lg = sampleMartinsWalkLeg(wPhase + Math.PI);
        modelY = -0.024 * Math.cos(wPhase * 2) - 0.01;
        hipPitch = 0.1;
        hipYaw = 0.09 * wCos;
        hipRoll = -0.035 * wSin;
        leftHipX = lg.hipX * 1.05;
        rightHipX = rg.hipX * 1.05;
        leftKneeX = lg.kneeX;
        rightKneeX = rg.kneeX;
        leftFootX = lg.footX;
        rightFootX = rg.footX;
        spinePitch = 0.25;
        spineYaw = -0.14 * wCos;
        headPitch = -0.12;
        lArmX = -0.25 * wCos;
        lArmY = -0.26;
        lArmZ = -1.04;
        lForeArmY = -0.92;
        rArmX = 0.52 * wCos;
        rArmY = -0.08 * wCos;
        rArmZ = 1.18;
        rForeArmY = 0.64 - 0.22 * wCos;
      } else if (id === 'r_completo') {
        if (ovP < 0.72) {
          const rise = Math.min(1, ovP / 0.22);
          spinePitch = THREE.MathUtils.lerp(spinePitch, -0.07, rise);
          headPitch = THREE.MathUtils.lerp(headPitch, -0.16, rise);
          lArmY = THREE.MathUtils.lerp(lArmY, -0.62, rise);
          lArmZ = THREE.MathUtils.lerp(lArmZ, -0.52, rise);
          lForeArmY = THREE.MathUtils.lerp(lForeArmY, -0.7, rise);
          rArmY = THREE.MathUtils.lerp(rArmY, 1.06, rise);
          rArmZ = THREE.MathUtils.lerp(rArmZ, -0.48 + Math.sin(ovT * 3) * 0.06, rise);
          rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.24, rise);
          bielGesture = 'open_write';
        } else {
          const slamP = (ovP - 0.72) / 0.28;
          const snap = slamP < 0.45 ? slamP / 0.45 : 1 - (slamP - 0.45) / 0.55;
          spinePitch = THREE.MathUtils.lerp(-0.07, 0.14, snap);
          headPitch = THREE.MathUtils.lerp(-0.16, 0.04, snap);
          rArmY = THREE.MathUtils.lerp(1.06, 1.24, snap);
          rArmZ = THREE.MathUtils.lerp(-0.48, 0.24, snap);
          rForeArmY = THREE.MathUtils.lerp(0.24, 0.72, snap);
          bielGesture = 'fist';
        }
      } else if (id === 'retorno') {
        if (ovP < 0.52) {
          // Abre o grimório na frente e escreve rapidamente
          const writeOsc = Math.sin(ovT * 26);
          const writeUp = Math.cos(ovT * 17);
          spinePitch = 0.08;
          headPitch = 0.2;
          lArmY = -0.82;
          lArmZ = -0.68;
          lForeArmY = -1.05;
          rArmY = 0.96 + writeOsc * 0.14;
          rArmZ = 0.26 + writeUp * 0.08;
          rForeArmY = 0.94 + writeOsc * 0.12;
          bielGesture = 'open_write';
        } else if (ovP < 0.68) {
          // Fecha o grimório
          const cl = (ovP - 0.52) / 0.16;
          spinePitch = THREE.MathUtils.lerp(0.08, 0.02, cl);
          headPitch = THREE.MathUtils.lerp(0.2, 0, cl);
          rArmY = THREE.MathUtils.lerp(0.96, 0.36, cl);
          rArmZ = THREE.MathUtils.lerp(0.26, 0.98, cl);
          rForeArmY = THREE.MathUtils.lerp(0.94, 0.85, cl);
        } else {
          // Dá um passo calmo para trás dentro do portal
          const stepT = (ovP - 0.68) / 0.32;
          const backPhase = stepT * Math.PI * 2;
          modelZ = -1.05 * stepT;
          leftHipX = Math.sin(backPhase) * 0.34;
          rightHipX = -Math.sin(backPhase) * 0.34;
          leftKneeX = Math.max(0.1, Math.cos(backPhase) * 0.35);
          rightKneeX = Math.max(0.1, -Math.cos(backPhase) * 0.35);
          spinePitch = -0.06;
          lArmY = -0.35;
          lArmZ = -0.95;
          rArmY = 0.35;
          rArmZ = 0.95;
        }
      } else if (id === 'dancar') {
        const beat = ovT * 5.6;
        const sway = Math.sin(beat);
        const bounce = Math.abs(Math.sin(beat * 2));
        modelY = bounce * 0.045;
        hipYaw = sway * 0.24;
        hipRoll = sway * 0.1;
        leftHipX = -0.14 + Math.max(0, sway) * 0.22;
        rightHipX = 0.1 + Math.max(0, -sway) * 0.22;
        leftKneeX = 0.28 + Math.max(0, sway) * 0.34;
        rightKneeX = 0.24 + Math.max(0, -sway) * 0.34;
        spineYaw = -sway * 0.18;
        spineRoll = -sway * 0.08;
        headRoll = sway * 0.14;
        headYaw = Math.sin(beat * 0.5) * 0.12;
        lArmY = -0.45 + sway * 0.2;
        lArmZ = -0.78 - bounce * 0.12;
        lForeArmY = -0.95;
        // Regendo com uma caneta mágica imaginária
        rArmY = 0.92 + Math.sin(beat * 1.5) * 0.34;
        rArmZ = -0.15 + Math.cos(beat * 2.0) * 0.35;
        rForeArmY = 0.55 + Math.sin(beat * 2.0) * 0.28;
        rHandZ = Math.cos(beat * 2.0) * 0.32;
        bielGesture = 'open_write';
      } else if (id === 'atordoado') {
        const wobble = Math.sin(ovT * 3.8);
        const jerk = Math.pow(Math.max(0, Math.sin(ovT * 7.5)), 8) * (Math.sin(ovT * 23) > 0 ? 1 : -1);
        modelY = -0.04;
        hipRoll = wobble * 0.14;
        spinePitch = 0.12 + Math.sin(ovT * 2.4) * 0.08;
        spineRoll = -wobble * 0.16;
        headPitch = 0.18 + Math.sin(ovT * 4.2) * 0.1 + jerk * 0.22;
        headYaw = wobble * 0.28 + jerk * 0.42;
        headRoll = jerk * 0.3;
        leftHipX = -0.16;
        rightHipX = 0.16;
        leftKneeX = 0.34;
        rightKneeX = 0.3;
        lArmY = -0.22;
        lArmZ = -0.45 + wobble * 0.18;
        lForeArmY = -0.58;
        rArmY = 0.22;
        rArmZ = 0.45 - wobble * 0.18;
        rForeArmY = 0.58;
      } else if (id === 'enraizado') {
        // Puxões tentando andar enquanto as raízes prendem os pés no lugar
        const tugCycle = (ovT * 1.45) % 2;
        const leftTry = tugCycle < 1 ? Math.sin(tugCycle * Math.PI) : 0;
        const rightTry = tugCycle >= 1 ? Math.sin((tugCycle - 1) * Math.PI) : 0;
        const pullBackL = tugCycle < 1 && tugCycle > 0.58 ? Math.sin(((tugCycle - 0.58) / 0.42) * Math.PI) : 0;
        const pullBackR = tugCycle >= 1 && tugCycle > 1.58 ? Math.sin(((tugCycle - 1.58) / 0.42) * Math.PI) : 0;
        modelY = -0.05;
        hipPitch = 0.08;
        leftHipX = -0.32 * leftTry + 0.12 * pullBackL;
        leftKneeX = 0.48 * leftTry + 0.28 * (1 - leftTry);
        rightHipX = -0.32 * rightTry + 0.12 * pullBackR;
        rightKneeX = 0.48 * rightTry + 0.28 * (1 - rightTry);
        spinePitch = 0.14 + (leftTry + rightTry) * 0.12 - (pullBackL + pullBackR) * 0.16;
        headPitch = 0.18;
        lArmY = -0.42;
        lArmZ = -0.74;
        lForeArmY = -0.9;
        rArmY = 0.48;
        rArmZ = 0.68;
        rForeArmY = 0.95;
      } else if (id === 'suprimido') {
        // Perde controle: correntes prendem braços/tronco, cabeça baixa, livro selado atrás
        const tremor = Math.sin(ovT * 18) * 0.015;
        modelY = -0.06;
        hipPitch = 0.1;
        spinePitch = 0.26;
        spineYaw = tremor;
        headPitch = 0.42;
        headYaw = Math.sin(ovT * 1.8) * 0.08;
        leftHipX = -0.14;
        rightHipX = 0.12;
        leftKneeX = 0.36;
        rightKneeX = 0.34;
        lArmX = 0.12;
        lArmY = 0.15;
        lArmZ = -1.24;
        lForeArmY = -1.35;
        rArmX = 0.12;
        rArmY = -0.15;
        rArmZ = 1.24;
        rForeArmY = 1.35;
        bielGesture = 'fist';
      }
    }
  }

  if (hurtIntensity > 0.02) {
    const flinch = Math.min(1, hurtIntensity);
    spinePitch -= 0.2 * flinch;
    headPitch -= 0.15 * flinch;
    lArmZ = THREE.MathUtils.lerp(lArmZ, -0.75, flinch * 0.45);
    rArmZ = THREE.MathUtils.lerp(rArmZ, 0.75, flinch * 0.45);
    modelZ -= 0.07 * flinch;
  }

  mp.modelRoot.position.set(0, modelY, modelZ);
  mp.modelRoot.rotation.set(0, 0, 0);

  poseMartinsBone(mp.hips, hipPitch, hipYaw, hipRoll);
  poseMartinsBone(mp.leftUpLeg, leftHipX, leftHipY, leftHipZ);
  poseMartinsBone(mp.rightUpLeg, rightHipX, rightHipY, rightHipZ);
  poseMartinsBone(mp.leftLeg, leftKneeX, 0, 0);
  poseMartinsBone(mp.rightLeg, rightKneeX, 0, 0);
  poseMartinsBone(mp.leftFoot, leftFootX, 0, 0);
  poseMartinsBone(mp.rightFoot, rightFootX, 0, 0);
  poseMartinsBone(mp.leftToeBase, leftToeX, 0, 0);
  poseMartinsBone(mp.rightToeBase, rightToeX, 0, 0);

  poseMartinsBone(mp.spine, spinePitch * 0.35, spineYaw * 0.35, spineRoll * 0.35);
  poseMartinsBone(mp.spine1, spinePitch * 0.3, spineYaw * 0.3, spineRoll * 0.3);
  poseMartinsBone(mp.spine2, spinePitch * 0.35, spineYaw * 0.35, spineRoll * 0.35);
  poseMartinsBone(mp.neck, neckPitch, headYaw * 0.35, headRoll * 0.35);
  poseMartinsBone(mp.head, headPitch, headYaw * 0.65, headRoll * 0.65);

  poseMartinsBone(mp.leftShoulder, 0, lShoulderY, lShoulderZ);
  poseMartinsBone(mp.leftArm, lArmX, lArmY, lArmZ);
  poseMartinsBone(mp.leftForeArm, lForeArmX, lForeArmY, lForeArmZ);
  poseMartinsBone(mp.leftHand, lHandX, lHandY, lHandZ);

  poseMartinsBone(mp.rightShoulder, 0, rShoulderY, rShoulderZ);
  poseMartinsBone(mp.rightArm, rArmX, rArmY, rArmZ);
  poseMartinsBone(mp.rightForeArm, rForeArmX, rForeArmY, rForeArmZ);
  poseMartinsBone(mp.rightHand, rHandX, rHandY, rHandZ);

  setMartinsFistCurl(mp, fistCurl);
  if (isBiel && bielGesture !== 'default') {
    setBielHandGesture(mp.rightFingers, 'Right', bielGesture, bielPinchAmt);
  }

  if (isTaiga && mp.taigaScytheBladeMats) {
    const attacking = attackProgress !== null;
    const casting = skillProgress !== null && skillProgress !== undefined;
    const flameBoost = attacking ? 2.4 : casting ? 3.0 : taigaGuardActive ? 2.1 : 1.35;
    for (const bm of mp.taigaScytheBladeMats) {
      bm.emissiveIntensity = flameBoost + Math.sin(elapsed * 6.5) * 0.22;
    }
  }

  // Coreografia flutuante do Grimório do Biel (totalmente independente dos ossos da mão)
  if (
    isBiel &&
    mp.bielGrimoire &&
    mp.grimoireBookPivot &&
    mp.grimoireCoverL &&
    mp.grimoireCoverR
  ) {
    const grim = mp.bielGrimoire;
    const piv = mp.grimoireBookPivot;
    const isCasting = skillProgress !== null && skillProgress !== undefined;
    const isAttacking = attackProgress !== null;
    const castEnv = isCasting ? Math.sin(Math.min(1, skillProgress) * Math.PI) : 0;
    const ovId = bielStateOverride?.id ?? null;
    const ovP = bielStateOverride?.progress ?? 0;
    const ovT = bielStateOverride?.elapsed ?? elapsed;

    let gx = -0.44;
    let gy = 1.16 + Math.sin(elapsed * 2.8) * 0.03;
    let gz = 0.24;
    let rx = 0.42;
    let ry = 0.44;
    let rz = Math.sin(elapsed * 2.1) * 0.05;
    let gScale = 1.0;
    let openAngle = THREE.MathUtils.lerp(0.86, 0.56, runBlend);
    let flipSpeed = 0;
    let periodicPageTurn = true;
    let glowHex = 0x38bdf8;
    let glowInt = 1.55;
    let pageHex = 0xfef3c7;
    let pageInt = 0.34;
    let showInkOrb = false;
    let inkOrbScale = 0.01;
    let inkOrbHex = 0x7dd3fc;

    if (bielAxiomHold || ovId === 'r_completo') {
      const closingNow =
        bielAxiomFinishing || (ovId === 'r_completo' && ovP >= 0.72);
      const scaleRise =
        ovId === 'r_completo' ? Math.min(1, ovP / 0.18) : 1;
      gx = 0;
      gy = 1.48 + Math.sin(elapsed * 3.6) * 0.04;
      gz = THREE.MathUtils.lerp(0.45, 1.18, scaleRise);
      rx = 0.36;
      ry = 0;
      rz = Math.sin(elapsed * 2.2) * 0.04;
      gScale = THREE.MathUtils.lerp(1.0, 2.25, scaleRise);
      glowHex = 0xa855f7;
      glowInt = 3.2;
      pageHex = 0xc084fc;
      pageInt = 0.78;
      periodicPageTurn = false;
      if (closingNow) {
        const closeT =
          ovId === 'r_completo'
            ? Math.min(1, (ovP - 0.72) / 0.16)
            : 1;
        openAngle = THREE.MathUtils.lerp(1.22, 0.04, closeT);
        flipSpeed = 0;
        glowHex = 0xfbbf24;
        glowInt = 4.2;
      } else {
        openAngle = 1.24;
        flipSpeed = 10.5;
      }
    } else if (ovId === 'retorno') {
      periodicPageTurn = false;
      if (ovP < 0.52) {
        gx = -0.14;
        gy = 1.16 + Math.sin(ovT * 3.2) * 0.02;
        gz = 0.46;
        rx = 0.62;
        ry = 0.18;
        openAngle = 1.05;
        flipSpeed = 3.4;
        glowHex = 0x38bdf8;
        pageHex = 0xfef3c7;
        pageInt = 0.55;
      } else if (ovP < 0.68) {
        const cl = (ovP - 0.52) / 0.16;
        gx = THREE.MathUtils.lerp(-0.14, -0.4, cl);
        gz = THREE.MathUtils.lerp(0.46, 0.2, cl);
        openAngle = THREE.MathUtils.lerp(1.05, 0.05, cl);
      } else {
        const stepT = (ovP - 0.68) / 0.32;
        gx = -0.4;
        gz = 0.2 - 1.05 * stepT;
        openAngle = 0.05;
      }
    } else if (ovId === 'dancar') {
      const beat = ovT * 5.6;
      gx = -0.46 + Math.sin(beat) * 0.08;
      gy = 1.24 + Math.abs(Math.sin(beat * 2)) * 0.12;
      gz = 0.32;
      rx = 0.32 + Math.sin(beat) * 0.12;
      ry = 0.45 + Math.cos(beat) * 0.18;
      rz = Math.sin(beat * 2) * 0.18;
      openAngle = 1.04;
      flipSpeed = 4.8;
      glowHex = 0x38bdf8;
      glowInt = 2.4;
      pageHex = 0xe0f2fe;
      pageInt = 0.52;
    } else if (ovId === 'atordoado') {
      const orbAng = ovT * 6.8;
      gx = Math.cos(orbAng) * 0.82;
      gy = 1.38 + Math.sin(ovT * 8.4) * 0.14;
      gz = Math.sin(orbAng) * 0.82;
      rx = 0.55 * Math.sin(ovT * 5.5);
      ry = -orbAng + Math.PI / 2;
      rz = Math.cos(ovT * 6.0) * 0.45;
      openAngle = 1.15;
      flipSpeed = 12.0;
      glowHex = 0xfbbf24;
      glowInt = 2.6;
    } else if (ovId === 'enraizado') {
      gx = -0.48;
      gy = 1.18 + Math.sin(ovT * 3.0) * 0.03;
      gz = 0.32;
      rx = 0.44;
      ry = 0.38;
      openAngle = 0.98;
      flipSpeed = 2.6;
      glowHex = 0x34d399;
      pageHex = 0x6ee7b7;
      pageInt = 0.52;
    } else if (ovId === 'suprimido') {
      gx = 0;
      gy = 1.16 + Math.sin(ovT * 6.0) * 0.015;
      gz = -0.42;
      rx = 1.52;
      ry = Math.PI;
      rz = 0;
      openAngle = 0.03;
      flipSpeed = 0;
      periodicPageTurn = false;
      glowHex = 0x9333ea;
      glowInt = 0.85;
      pageInt = 0.08;
    } else if (isCasting) {
      if (skillKind === 'bolaDeFogo') {
        if (skillVariant === 'recast') {
          gx = -0.4;
          gy = 1.2 + 0.08 * castEnv;
          gz = 0.36;
          openAngle = 1.16;
          flipSpeed = 5.5;
        } else {
          // Página verde aberta diante da mão direita para puxar a semente
          gx = -0.24;
          gy = 1.16 + 0.05 * castEnv;
          gz = 0.44;
          rx = 0.54;
          ry = 0.18;
          openAngle = 1.18;
          flipSpeed = skillProgress! < 0.22 ? 6.0 : 0;
          if (skillProgress! >= 0.14 && skillProgress! < 0.55) {
            showInkOrb = true;
            inkOrbHex = 0x34d399;
            inkOrbScale = Math.sin(((skillProgress! - 0.14) / 0.41) * Math.PI) * 1.15;
          }
        }
        glowHex = 0x10b981;
        glowInt = 2.9 + castEnv * 1.1;
        pageHex = 0x10b981;
        pageInt = 0.92;
      } else if (skillKind === 'estacaDeGelo') {
        // Gira suas páginas na direção dos portais
        const portalTwist = skillVariant === 'stepB' ? -0.42 : 0.08;
        gx = -0.42;
        gy = 1.24 + 0.08 * castEnv;
        gz = 0.36;
        rx = 0.32;
        ry = portalTwist;
        openAngle = 1.15;
        flipSpeed = 7.5;
        glowHex = skillVariant === 'stepB' ? 0xa855f7 : 0x38bdf8;
        glowInt = 2.9 + castEnv * 1.1;
        pageHex = skillVariant === 'stepB' ? 0xc084fc : 0x7dd3fc;
        pageInt = 0.72;
      } else if (skillKind === 'laminaDeAgua') {
        gx = -0.42;
        gy = 1.24 + 0.08 * castEnv;
        gz = 0.34;
        rx = 0.38;
        ry = 0.34;
        openAngle = 1.16;
        flipSpeed = skillVariant === 'recast' ? -8.5 : 4.2;
        glowHex = 0xf59e0b;
        glowInt = 2.9 + castEnv * 1.2;
        pageHex = 0xfbbf24;
        pageInt = 0.78;
      } else {
        gx = 0;
        gy = 1.42 + 0.1 * castEnv;
        gz = 0.95 * Math.min(1, (skillProgress ?? 0) * 2.2);
        gScale = 1.0 + 1.15 * Math.min(1, (skillProgress ?? 0) * 2.0);
        openAngle = 1.24;
        flipSpeed = 10.5;
        glowHex = 0xa855f7;
        glowInt = 3.2;
        pageHex = 0xc084fc;
        pageInt = 0.8;
      }
    } else if (isAttacking) {
      const p = attackProgress!;
      gx = -0.44;
      gy = 1.2 + Math.sin(p * Math.PI) * 0.04;
      gz = 0.36;
      rx = 0.44;
      ry = 0.28;
      openAngle = 1.08;
      flipSpeed = p < 0.42 ? 8.5 : 0;
      periodicPageTurn = false;
      glowHex = 0x38bdf8;
      glowInt = 2.65;
      pageHex = 0xbae6fd;
      pageInt = 0.6;
      if (p < 0.56) {
        showInkOrb = true;
        inkOrbHex = 0x7dd3fc;
        inkOrbScale = p < 0.38 ? (p / 0.38) * 1.2 : (1 - (p - 0.38) / 0.18) * 1.2;
      }
    } else if (ovId === 'correr' || (runBlend > 0.45 && !bielSlowWalk && !ovId)) {
      // Correr: voa um pouco à frente com páginas batendo
      gx = -0.28;
      gy = 1.24 + Math.sin(elapsed * 7.2) * 0.03;
      gz = 0.56;
      rx = 0.62;
      ry = 0.12;
      rz = Math.sin(elapsed * 5.2) * 0.08;
      openAngle = 0.76 + Math.sin(elapsed * 12) * 0.08;
      flipSpeed = 7.4;
      periodicPageTurn = false;
      glowHex = 0x38bdf8;
      glowInt = 1.95;
    } else if (ovId === 'caminhar' || (bielSlowWalk && runBlend > 0.08)) {
      gx = -0.46;
      gy = 1.15 + Math.sin(elapsed * 3.8) * 0.025;
      gz = 0.28;
      rx = 0.42;
      ry = 0.42;
      openAngle = 0.9;
    }

    grim.position.set(gx, gy, gz);
    grim.scale.setScalar(gScale);
    piv.position.set(0, 0, 0);
    piv.rotation.set(rx, ry, rz);
    mp.grimoireCoverL.rotation.z = openAngle;
    mp.grimoireCoverR.rotation.z = -openAngle;

    if (mp.grimoireGem) {
      mp.grimoireGem.visible = openAngle > 0.22;
      mp.grimoireGem.position.y =
        0.11 + Math.sin(elapsed * 4.2) * 0.014 + (isCasting ? 0.03 * castEnv : 0);
      mp.grimoireGem.rotation.y = elapsed * (isCasting || flipSpeed > 4 ? 4.4 : 1.6);
    }
    if (mp.grimoireGlowMat) {
      mp.grimoireGlowMat.emissive.setHex(glowHex);
      mp.grimoireGlowMat.emissiveIntensity = glowInt;
    }
    if (mp.grimoirePageMat) {
      mp.grimoirePageMat.emissive.setHex(pageHex);
      mp.grimoirePageMat.emissiveIntensity = pageInt;
    }
    if (mp.grimoireInkOrb) {
      mp.grimoireInkOrb.visible = showInkOrb && inkOrbScale > 0.05;
      if (mp.grimoireInkOrb.visible) {
        mp.grimoireInkOrb.scale.setScalar(Math.max(0.05, inkOrbScale));
        (mp.grimoireInkOrb.material as THREE.MeshBasicMaterial).color.setHex(inkOrbHex);
        mp.grimoireInkOrb.position.set(
          0,
          0.13 + Math.sin(elapsed * 14) * 0.01,
          0.03,
        );
      }
    }
    if (mp.grimoireFlipPages) {
      const fpCount = mp.grimoireFlipPages.length;
      if (Math.abs(flipSpeed) > 0.05 && openAngle > 0.25) {
        const span = Math.max(0.2, openAngle * 0.92);
        for (let i = 0; i < fpCount; i++) {
          const fp = mp.grimoireFlipPages[i];
          fp.visible = true;
          const phase = ((elapsed * Math.abs(flipSpeed) + i / fpCount) % 1 + 1) % 1;
          const dirPhase = flipSpeed < 0 ? 1 - phase : phase;
          fp.rotation.z = THREE.MathUtils.lerp(-span, span, dirPhase);
          const fm = fp.material as THREE.MeshStandardMaterial;
          fm.emissive.setHex(pageHex);
          fm.emissiveIntensity = pageInt + 0.18;
        }
      } else if (periodicPageTurn && openAngle > 0.35) {
        // Virada ocasional autônoma de página (~a cada 2,6s)
        const cycle = elapsed % 2.6;
        const turning = cycle < 0.42;
        for (let i = 0; i < fpCount; i++) {
          const fp = mp.grimoireFlipPages[i];
          fp.visible = turning && i === 0;
          if (fp.visible) {
            const pTurn = cycle / 0.42;
            const smooth = pTurn * pTurn * (3 - 2 * pTurn);
            const span = openAngle * 0.9;
            fp.rotation.z = THREE.MathUtils.lerp(-span, span, smooth);
            const fm = fp.material as THREE.MeshStandardMaterial;
            fm.emissive.setHex(pageHex);
            fm.emissiveIntensity = pageInt + 0.15;
          }
        }
      } else {
        for (let i = 0; i < fpCount; i++) {
          mp.grimoireFlipPages[i].visible = false;
        }
      }
    }
  } else if (mp.grimoireBookPivot && mp.grimoireCoverL && mp.grimoireCoverR) {
    const isCasting = skillProgress !== null && skillProgress !== undefined;
    const isAttacking = attackProgress !== null;
    const castEnv = isCasting ? Math.sin(Math.min(1, skillProgress) * Math.PI) : 0;
    const atkEnv = isAttacking ? Math.sin(Math.min(1, attackProgress) * Math.PI) : 0;
    const openTarget = isCasting
      ? 1.18
      : isAttacking
        ? 0.96
        : THREE.MathUtils.lerp(0.84, 0.34, runBlend);
    mp.grimoireCoverL.rotation.z = openTarget;
    mp.grimoireCoverR.rotation.z = -openTarget;
    const hoverY =
      (isCasting ? 0.08 * castEnv : isAttacking ? 0.03 * atkEnv : 0) +
      Math.sin(elapsed * 3.1) * 0.012 * idleFactor;
    mp.grimoireBookPivot.position.y = 0.055 + hoverY;
    mp.grimoireBookPivot.rotation.z = Math.sin(elapsed * 2.2) * 0.05 * idleFactor;
  }
}

export function applySkinnedHeroCombatAnimation(
  ep: ElyAnimParts,
  character: CharacterId,
  params: {
    elapsed: number;
    walkPhase: number;
    runBlend: number;
    turnLean: number;
    idlePulse: number;
    attackProgress: number | null;
    comboStep: number;
    skillKind?: string | null;
    skillProgress?: number | null;
    dashProgress?: number | null;
    hurtIntensity?: number;
  },
): void {
  if (!ep.loaded) return;
  const {
    elapsed,
    walkPhase,
    runBlend,
    turnLean,
    idlePulse,
    attackProgress,
    comboStep,
    skillKind,
    skillProgress,
    dashProgress,
    hurtIntensity = 0,
  } = params;
  const idleFactor = 1 - runBlend;
  const isSandra = character === 'sandra';
  const breath = idlePulse === 0 ? 0 : Math.sin(elapsed * (isSandra ? 2.1 : 2.8));

  const rGait = sampleMartinsWalkLeg(walkPhase);
  const lGait = sampleMartinsWalkLeg(walkPhase + Math.PI);
  const phaseCos = Math.cos(walkPhase);
  const phaseSin = Math.sin(walkPhase);
  const walkComY = -0.02 * Math.cos(walkPhase * 2) - 0.01;

  let modelY = idlePulse * 0.012 * idleFactor + walkComY * runBlend;
  let modelZ = 0;

  let hipPitch = (isSandra ? 0.03 : 0.06) * idleFactor + 0.06 * runBlend;
  let hipYaw =
    ((isSandra ? -0.08 : -0.16) + breath * 0.035) * idleFactor +
    0.1 * phaseCos * runBlend;
  let hipRoll =
    breath * 0.02 * idleFactor - 0.04 * phaseSin * runBlend + turnLean * 0.45;

  let leftHipX = (isSandra ? -0.06 : -0.14) * idleFactor + lGait.hipX * runBlend;
  let leftHipY = 0.04 * idleFactor + 0.02 * runBlend;
  let leftHipZ = -0.02 * runBlend;
  let rightHipX = (isSandra ? 0.06 : 0.1) * idleFactor + rGait.hipX * runBlend;
  let rightHipY = -0.04 * idleFactor - 0.02 * runBlend;
  let rightHipZ = 0.02 * runBlend;

  let leftKneeX = (isSandra ? 0.12 : 0.28) * idleFactor + lGait.kneeX * runBlend;
  let rightKneeX = (isSandra ? 0.1 : 0.22) * idleFactor + rGait.kneeX * runBlend;

  let leftFootX = -0.08 * idleFactor + lGait.footX * runBlend;
  let rightFootX = -0.1 * idleFactor + rGait.footX * runBlend;

  let spinePitch = (isSandra ? 0.04 : 0.08) * idleFactor + 0.14 * runBlend;
  let spineYaw =
    ((isSandra ? 0.08 : 0.16) + breath * 0.04) * idleFactor -
    0.16 * phaseCos * runBlend;
  let spineRoll =
    breath * 0.025 * idleFactor + 0.03 * phaseSin * runBlend + turnLean * 0.65;

  let headPitch = -0.04 * idleFactor - 0.08 * runBlend;
  let headYaw =
    ((isSandra ? -0.06 : -0.12) + breath * 0.025) * idleFactor +
    0.08 * phaseCos * runBlend;
  let headRoll = -spineRoll * 0.45;

  let lArmX = -0.08 * idleFactor + (-0.48 * phaseCos + 0.04) * runBlend;
  let lArmY =
    (isSandra ? -0.24 : -0.34) * idleFactor - 0.08 * phaseCos * runBlend;
  let lArmZ = (isSandra ? -1.12 : -1.06) * idleFactor - 1.24 * runBlend;
  let lForeArmX = 0.18 * idleFactor;
  let lForeArmY =
    (isSandra ? -0.82 : -1.18) * idleFactor -
    (0.58 + 0.24 * phaseCos) * runBlend;
  let lForeArmZ = 0.1 * idleFactor;

  let rArmX = -0.06 * idleFactor + (0.48 * phaseCos + 0.04) * runBlend;
  let rArmY =
    (isSandra ? 0.24 : 0.34) * idleFactor - 0.08 * phaseCos * runBlend;
  let rArmZ = (isSandra ? 1.12 : 1.06) * idleFactor + 1.24 * runBlend;
  let rForeArmX = 0.16 * idleFactor;
  let rForeArmY =
    (isSandra ? 0.82 : 1.18) * idleFactor +
    (0.58 - 0.24 * phaseCos) * runBlend;
  let rForeArmZ = -0.1 * idleFactor;

  if (dashProgress !== null && dashProgress !== undefined) {
    const p = dashProgress;
    const surge =
      p < 0.72 ? Math.sin(((p / 0.72) * Math.PI) / 2) : 1 - (p - 0.72) / 0.28;
    modelY -= 0.13 * surge;
    modelZ += 0.14 * surge;
    hipPitch = THREE.MathUtils.lerp(hipPitch, 0.26, surge);
    leftHipX = THREE.MathUtils.lerp(leftHipX, -0.62, surge);
    leftKneeX = THREE.MathUtils.lerp(leftKneeX, 0.92, surge);
    rightHipX = THREE.MathUtils.lerp(rightHipX, 0.36, surge);
    rightKneeX = THREE.MathUtils.lerp(rightKneeX, 0.56, surge);
    spinePitch = THREE.MathUtils.lerp(spinePitch, 0.4, surge);
    lArmX = THREE.MathUtils.lerp(lArmX, 0.54, surge);
    lArmZ = THREE.MathUtils.lerp(lArmZ, -1.16, surge);
    lForeArmY = THREE.MathUtils.lerp(lForeArmY, -0.42, surge);
    rArmX = THREE.MathUtils.lerp(rArmX, 0.54, surge);
    rArmZ = THREE.MathUtils.lerp(rArmZ, 1.16, surge);
    rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.42, surge);
  } else if (
    skillProgress !== null &&
    skillProgress !== undefined &&
    skillKind
  ) {
    const p = skillProgress;
    const arc = p < 0.5 ? Math.sin(((p / 0.5) * Math.PI) / 2) : 1 - (p - 0.5) / 0.5;
    modelZ += 0.12 * arc;
    spinePitch = THREE.MathUtils.lerp(spinePitch, 0.24, arc);
    lArmY = THREE.MathUtils.lerp(lArmY, -1.18, arc);
    lArmZ = THREE.MathUtils.lerp(lArmZ, -0.18, arc);
    lForeArmY = THREE.MathUtils.lerp(lForeArmY, -0.14, arc);
    rArmY = THREE.MathUtils.lerp(rArmY, 1.18, arc);
    rArmZ = THREE.MathUtils.lerp(rArmZ, 0.18, arc);
    rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.14, arc);
  } else if (attackProgress !== null) {
    const p = attackProgress;
    if (isSandra) {
      // Feiticeira Solar (2 passos à distância)
      if (comboStep === 0) {
        const snap = p < 0.48 ? Math.sin(((p / 0.48) * Math.PI) / 2) : 1 - (p - 0.48) / 0.52;
        modelZ += 0.08 * snap;
        spineYaw = THREE.MathUtils.lerp(spineYaw, 0.42, snap);
        rArmY = THREE.MathUtils.lerp(rArmY, 1.28, snap);
        rArmZ = THREE.MathUtils.lerp(rArmZ, 0.12, snap);
        rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.12, snap);
      } else {
        const flare = p < 0.5 ? Math.sin(((p / 0.5) * Math.PI) / 2) : 1 - (p - 0.5) / 0.5;
        modelY += 0.05 * flare;
        lArmY = THREE.MathUtils.lerp(lArmY, -1.24, flare);
        lArmZ = THREE.MathUtils.lerp(lArmZ, -0.15, flare);
        lForeArmY = THREE.MathUtils.lerp(lForeArmY, -0.1, flare);
        rArmY = THREE.MathUtils.lerp(rArmY, 1.24, flare);
        rArmZ = THREE.MathUtils.lerp(rArmZ, 0.15, flare);
        rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.1, flare);
      }
    } else {
      // Teka: Sombra Veloz (3 golpes ágeis)
      if (comboStep === 0) {
        const snap = p < 0.48 ? Math.sin(((p / 0.48) * Math.PI) / 2) : 1 - (p - 0.48) / 0.52;
        modelZ += 0.14 * snap;
        spineYaw = THREE.MathUtils.lerp(spineYaw, 0.52, snap);
        rArmY = THREE.MathUtils.lerp(rArmY, 1.36, snap);
        rArmZ = THREE.MathUtils.lerp(rArmZ, 0.24, snap);
        rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.18, snap);
      } else if (comboStep === 1) {
        const snap = p < 0.48 ? Math.sin(((p / 0.48) * Math.PI) / 2) : 1 - (p - 0.48) / 0.52;
        modelZ += 0.16 * snap;
        spineYaw = THREE.MathUtils.lerp(spineYaw, -0.52, snap);
        lArmY = THREE.MathUtils.lerp(lArmY, -1.36, snap);
        lArmZ = THREE.MathUtils.lerp(lArmZ, -0.24, snap);
        lForeArmY = THREE.MathUtils.lerp(lForeArmY, -0.18, snap);
      } else {
        const rush = p < 0.52 ? Math.sin(((p / 0.52) * Math.PI) / 2) : 1 - (p - 0.52) / 0.48;
        modelY += Math.sin(rush * Math.PI) * 0.12;
        modelZ += 0.22 * rush;
        spinePitch = THREE.MathUtils.lerp(spinePitch, 0.34, rush);
        lArmY = THREE.MathUtils.lerp(lArmY, -1.26, rush);
        lArmZ = THREE.MathUtils.lerp(lArmZ, -0.3, rush);
        lForeArmY = THREE.MathUtils.lerp(lForeArmY, -0.22, rush);
        rArmY = THREE.MathUtils.lerp(rArmY, 1.26, rush);
        rArmZ = THREE.MathUtils.lerp(rArmZ, 0.3, rush);
        rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.22, rush);
      }
    }
  }

  if (hurtIntensity > 0.02) {
    const flinch = Math.min(1, hurtIntensity);
    spinePitch -= 0.18 * flinch;
    headPitch -= 0.14 * flinch;
    lArmZ = THREE.MathUtils.lerp(lArmZ, -0.9, flinch * 0.4);
    rArmZ = THREE.MathUtils.lerp(rArmZ, 0.9, flinch * 0.4);
    modelZ -= 0.06 * flinch;
  }

  ep.modelRoot.position.set(0, modelY, modelZ);
  ep.modelRoot.rotation.set(0, 0, 0);
  poseMartinsBone(ep.hips, hipPitch, hipYaw, hipRoll);
  poseMartinsBone(ep.leftUpLeg, leftHipX, leftHipY, leftHipZ);
  poseMartinsBone(ep.rightUpLeg, rightHipX, rightHipY, rightHipZ);
  poseMartinsBone(ep.leftLeg, leftKneeX, 0, 0);
  poseMartinsBone(ep.rightLeg, rightKneeX, 0, 0);
  poseMartinsBone(ep.leftFoot, leftFootX, 0, 0);
  poseMartinsBone(ep.rightFoot, rightFootX, 0, 0);
  poseMartinsBone(ep.spine, spinePitch * 0.48, spineYaw * 0.48, spineRoll * 0.48);
  poseMartinsBone(ep.spine1, spinePitch * 0.52, spineYaw * 0.52, spineRoll * 0.52);
  poseMartinsBone(ep.head, headPitch, headYaw, headRoll);
  poseMartinsBone(ep.leftArm, lArmX, lArmY, lArmZ);
  poseMartinsBone(ep.leftForeArm, lForeArmX, lForeArmY, lForeArmZ);
  poseMartinsBone(ep.rightArm, rArmX, rArmY, rArmZ);
  poseMartinsBone(ep.rightForeArm, rForeArmX, rForeArmY, rForeArmZ);
}

function createBielGrimoirePagesTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, 512, 512);
  bg.addColorStop(0, '#f5ebd6');
  bg.addColorStop(0.5, '#efe0bf');
  bg.addColorStop(1, '#e6d0a6');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  // Moldura arcana
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 6;
  ctx.strokeRect(26, 26, 460, 460);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(42, 42, 428, 428);

  // Três anotações geométricas (Natureza, Espaço, Tempo)
  ctx.lineWidth = 5;
  // Semente (esmeralda)
  ctx.strokeStyle = '#059669';
  ctx.beginPath();
  ctx.ellipse(165, 165, 48, 72, 0.35, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(140, 220);
  ctx.quadraticCurveTo(165, 165, 192, 108);
  ctx.stroke();

  // Coordenada (ciano)
  ctx.strokeStyle = '#0284c7';
  ctx.beginPath();
  ctx.arc(345, 165, 58, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(275, 165);
  ctx.lineTo(415, 165);
  ctx.moveTo(345, 95);
  ctx.lineTo(345, 235);
  ctx.stroke();

  // Instante / Axioma (dourado & violeta)
  ctx.strokeStyle = '#d97706';
  ctx.beginPath();
  ctx.arc(256, 355, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#7c3aed';
  ctx.beginPath();
  ctx.moveTo(256, 286);
  ctx.lineTo(318, 392);
  ctx.lineTo(194, 392);
  ctx.closePath();
  ctx.stroke();

  // Linhas de manuscrito
  ctx.fillStyle = 'rgba(68, 44, 24, 0.45)';
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(68, 252 + i * 16, 84 - (i % 3) * 14, 5);
    ctx.fillRect(356, 252 + i * 16, 86 - ((i + 1) % 3) * 14, 5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createBielGrimoireMesh(): {
  root: THREE.Group;
  bookPivot: THREE.Group;
  coverL: THREE.Group;
  coverR: THREE.Group;
  gem: THREE.Mesh;
  glowMat: THREE.MeshStandardMaterial;
  pageMat: THREE.MeshStandardMaterial;
  flipPages: THREE.Mesh[];
  inkOrb: THREE.Mesh;
  hullMats: THREE.MeshStandardMaterial[];
} {
  const root = new THREE.Group();
  root.name = 'BielGrimoire';
  root.position.set(-0.44, 1.15, 0.24);

  const bookPivot = new THREE.Group();
  bookPivot.position.set(0, 0, 0);
  bookPivot.rotation.set(0.42, 0.44, -0.1);
  root.add(bookPivot);

  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x1e1b4b,
    roughness: 0.56,
    metalness: 0.14,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.28,
    metalness: 0.84,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.5,
    roughness: 0.18,
  });
  const pageTex = createBielGrimoirePagesTexture();
  const pageMat = new THREE.MeshStandardMaterial({
    map: pageTex,
    emissive: 0xfef3c7,
    emissiveMap: pageTex,
    emissiveIntensity: 0.38,
    roughness: 0.68,
  });

  // Lombada central dourada
  const spine = new THREE.Mesh(
    new THREE.BoxGeometry(0.042, 0.042, 0.38),
    goldMat,
  );
  bookPivot.add(spine);

  // Capa + bloco de páginas esquerdo (dobradiça em x = 0)
  const coverL = new THREE.Group();
  const lLeather = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.37), leatherMat);
  lLeather.position.set(-0.082, 0, 0);
  const lGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.026, 0.374), goldMat);
  lGoldTrim.position.set(-0.154, 0, 0);
  const lPages = new THREE.Mesh(new THREE.BoxGeometry(0.142, 0.03, 0.34), pageMat);
  lPages.position.set(-0.076, 0.02, 0);
  coverL.add(lLeather, lGoldTrim, lPages);
  coverL.rotation.z = 0.86;
  bookPivot.add(coverL);

  // Capa + bloco de páginas direito
  const coverR = new THREE.Group();
  const rLeather = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.37), leatherMat);
  rLeather.position.set(0.082, 0, 0);
  const rGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.026, 0.374), goldMat);
  rGoldTrim.position.set(0.154, 0, 0);
  const rPages = new THREE.Mesh(new THREE.BoxGeometry(0.142, 0.03, 0.34), pageMat);
  rPages.position.set(0.076, 0.02, 0);
  coverR.add(rLeather, rGoldTrim, rPages);
  coverR.rotation.z = -0.86;
  bookPivot.add(coverR);

  // Folhas articuladas que viram pela lombada central
  const flipPages: THREE.Mesh[] = [];
  const flipPageGeo = new THREE.PlaneGeometry(0.135, 0.325);
  flipPageGeo.rotateX(-Math.PI / 2);
  flipPageGeo.translate(0.068, 0.032, 0);
  for (let i = 0; i < 3; i++) {
    const flipMat = new THREE.MeshStandardMaterial({
      map: pageTex,
      emissive: 0x38bdf8,
      emissiveMap: pageTex,
      emissiveIntensity: 0.45,
      side: THREE.DoubleSide,
      roughness: 0.6,
    });
    const fp = new THREE.Mesh(flipPageGeo, flipMat);
    fp.visible = false;
    bookPivot.add(fp);
    flipPages.push(fp);
  }

  // Selo e cristal arcano flutuante acima das páginas abertas
  const sealRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.082, 0.009, 8, 22),
    glowMat,
  );
  sealRing.rotation.x = Math.PI / 2;
  sealRing.position.set(0, 0.075, 0);
  bookPivot.add(sealRing);

  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.038, 0),
    glowMat,
  );
  gem.position.set(0, 0.11, 0);
  bookPivot.add(gem);

  // Esfera de tinta luminosa formada sobre a página (Ataque Básico / Semente Q)
  const inkOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.056, 12, 12),
    new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  inkOrb.position.set(0, 0.125, 0.03);
  inkOrb.visible = false;
  bookPivot.add(inkOrb);

  return {
    root,
    bookPivot,
    coverL,
    coverR,
    gem,
    glowMat,
    pageMat,
    flipPages,
    inkOrb,
    hullMats: [leatherMat, goldMat],
  };
}

function createTaigaDoubleScytheMesh(): {
  scythe: THREE.Group;
  bladeMats: THREE.MeshStandardMaterial[];
} {
  const scythe = new THREE.Group();
  scythe.name = 'TaigaDoubleScythe';

  const shaftMat = new THREE.MeshStandardMaterial({
    color: 0x292524,
    roughness: 0.42,
    metalness: 0.72,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xb45309,
    emissiveIntensity: 0.35,
    roughness: 0.28,
    metalness: 0.85,
  });
  const gripMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    roughness: 0.72,
    metalness: 0.1,
  });
  const bladeCoreMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf97316,
    emissiveIntensity: 1.5,
    roughness: 0.2,
    metalness: 0.75,
  });
  const bladeEdgeMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xef4444,
    emissiveIntensity: 1.7,
    roughness: 0.16,
    metalness: 0.65,
  });

  // Haste longa balanceada no centro (y = 0)
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.017, 0.017, 1.72, 10),
    shaftMat,
  );
  const grip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.023, 0.023, 0.34, 10),
    gripMat,
  );
  scythe.add(shaft, grip);

  for (const cy of [-0.84, -0.19, 0.19, 0.84]) {
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.027, 0.027, 0.036, 10),
      goldMat,
    );
    collar.position.y = cy;
    scythe.add(collar);
  }

  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, 0);
  bladeShape.quadraticCurveTo(0.24, 0.16, 0.56, 0.03);
  bladeShape.quadraticCurveTo(0.76, -0.06, 0.9, -0.28);
  bladeShape.quadraticCurveTo(0.64, -0.02, 0.34, 0.04);
  bladeShape.quadraticCurveTo(0.14, 0.04, 0, -0.055);
  bladeShape.closePath();

  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  bladeGeo.translate(0, 0, -0.009);

  // Lâmina superior (+Y) e lâmina inferior oposta (-Y)
  for (const end of [1, -1]) {
    const head = new THREE.Group();
    head.position.y = end * 0.84;
    if (end === -1) {
      head.rotation.z = Math.PI;
    }
    const jewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.044, 0), bladeEdgeMat);
    jewel.position.set(0, 0.03, 0);
    const blade = new THREE.Mesh(bladeGeo, bladeCoreMat);
    const edgeGlow = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.009, 6, 18, Math.PI * 0.72),
      bladeEdgeMat,
    );
    edgeGlow.position.set(0.36, -0.11, 0);
    edgeGlow.rotation.z = 0.22;
    head.add(jewel, blade, edgeGlow);
    scythe.add(head);
  }

  return {
    scythe,
    bladeMats: [bladeCoreMat, bladeEdgeMat],
  };
}

function createFrancisHammerMesh(): {
  hammer: THREE.Group;
  runeMats: THREE.MeshStandardMaterial[];
} {
  const hammer = new THREE.Group();
  hammer.name = 'FrancisHammer';

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x5c311b,
    roughness: 0.78,
    metalness: 0.08,
  });
  const tanWrapMat = new THREE.MeshStandardMaterial({
    color: 0xd9b37c,
    roughness: 0.68,
    metalness: 0.06,
  });
  const redWrapMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    roughness: 0.72,
    metalness: 0.05,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.36,
    metalness: 0.78,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.3,
    metalness: 0.85,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x6b5a4e,
    roughness: 0.9,
    metalness: 0.08,
  });
  const darkStoneMat = new THREE.MeshStandardMaterial({
    color: 0x4b3f37,
    roughness: 0.92,
    metalness: 0.06,
  });
  const mossMat = new THREE.MeshStandardMaterial({
    color: 0x719b26,
    roughness: 0.88,
    metalness: 0.02,
  });
  const makeRuneMat = () =>
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf97316,
      emissiveIntensity: 1.5,
      roughness: 0.25,
      metalness: 0.15,
    });
  const emberCrackMat = makeRuneMat();
  const runeSideAMat = makeRuneMat();
  const runeSideBMat = makeRuneMat();
  const runeMats = [emberCrackMat, runeSideAMat, runeSideBMat];

  // 1. Cabo longo de madeira resistente (eixo +Y local, empunhadura em y=0)
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.017, 0.02, 0.68, 10),
    woodMat,
  );
  shaft.position.y = 0.1;
  hammer.add(shaft);

  // Faixas espiraladas bege e vermelhas ao longo do cabo
  const spiralPtsA: THREE.Vector3[] = [];
  const spiralPtsB: THREE.Vector3[] = [];
  const spiralSteps = 34;
  for (let i = 0; i <= spiralSteps; i++) {
    const t = i / spiralSteps;
    const y = THREE.MathUtils.lerp(-0.21, 0.39, t);
    const angle = t * Math.PI * 10.0;
    const r = 0.0205;
    spiralPtsA.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r));
    spiralPtsB.push(
      new THREE.Vector3(
        Math.cos(angle + Math.PI) * r,
        y,
        Math.sin(angle + Math.PI) * r,
      ),
    );
  }
  const tanWrap = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiralPtsA), 42, 0.0042, 5, false),
    tanWrapMat,
  );
  const redWrap = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiralPtsB), 42, 0.004, 5, false),
    redWrapMat,
  );
  hammer.add(tanWrap, redWrap);

  // Anéis metálicos rebitados espaçados ao longo do cabo
  for (const ry of [-0.22, -0.08, 0.07, 0.22, 0.36]) {
    const ring = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0235, 0.0235, 0.016, 10),
      bronzeMat,
    );
    ring.position.y = ry;
    hammer.add(ring);
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2;
      const rivet = new THREE.Mesh(
        new THREE.SphereGeometry(0.0045, 6, 5),
        goldMat,
      );
      rivet.position.set(Math.cos(a) * 0.024, ry, Math.sin(a) * 0.024);
      hammer.add(rivet);
    }
  }

  // 2. Pomo inferior (y = -0.245): tampa bronze rebitada, pano vermelho rasgado com símbolo e pingente âmbar
  const pommelCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.031, 0.028, 12),
    bronzeMat,
  );
  pommelCap.position.y = -0.246;
  hammer.add(pommelCap);
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3;
    const stud = new THREE.Mesh(new THREE.SphereGeometry(0.005, 6, 5), goldMat);
    stud.position.set(Math.cos(a) * 0.035, -0.246, Math.sin(a) * 0.035);
    hammer.add(stud);
  }

  // Argola lateral + corrente + pingente cristal âmbar
  const charmRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.015, 0.004, 6, 12),
    goldMat,
  );
  charmRing.position.set(0.036, -0.246, 0);
  const charmChain = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0032, 0.0032, 0.044, 6),
    bronzeMat,
  );
  charmChain.position.set(0.046, -0.278, 0);
  const charmGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.013, 0),
    emberCrackMat,
  );
  charmGem.scale.set(0.75, 1.55, 0.75);
  charmGem.position.set(0.046, -0.312, 0);
  hammer.add(charmRing, charmChain, charmGem);

  // Pano vermelho esfarrapado preso ao pomo com emblema dourado
  const bannerWrap = new THREE.Mesh(
    new THREE.SphereGeometry(0.034, 10, 8),
    redWrapMat,
  );
  bannerWrap.scale.set(1.15, 0.62, 0.95);
  bannerWrap.position.set(-0.012, -0.258, 0);
  hammer.add(bannerWrap);

  const bannerGroup = new THREE.Group();
  bannerGroup.position.set(-0.032, -0.255, 0);
  bannerGroup.rotation.z = -0.22;

  const bannerMain = new THREE.Mesh(
    new THREE.BoxGeometry(0.068, 0.145, 0.01),
    redWrapMat,
  );
  bannerMain.position.set(-0.02, 0.072, 0);
  const bannerTailA = new THREE.Mesh(
    new THREE.ConeGeometry(0.022, 0.085, 4),
    redWrapMat,
  );
  bannerTailA.position.set(-0.038, 0.155, 0.004);
  const bannerTailB = new THREE.Mesh(
    new THREE.ConeGeometry(0.018, 0.095, 4),
    redWrapMat,
  );
  bannerTailB.position.set(-0.008, 0.165, -0.004);

  // Emblema de chave/runa dourada no estandarte
  const bannerEmblemRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.012, 0.0032, 6, 12),
    goldMat,
  );
  bannerEmblemRing.position.set(-0.02, 0.065, 0.007);
  const bannerEmblemBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.005, 0.032, 0.004),
    goldMat,
  );
  bannerEmblemBar.position.set(-0.02, 0.092, 0.007);
  bannerGroup.add(
    bannerMain,
    bannerTailA,
    bannerTailB,
    bannerEmblemRing,
    bannerEmblemBar,
  );
  hammer.add(bannerGroup);

  // 3. Colar cônico de bronze conectando o cabo à cabeça de pedra
  const headCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.056, 0.026, 0.052, 8),
    bronzeMat,
  );
  headCollar.position.y = 0.42;
  hammer.add(headCollar);

  // 4. Cabeça maciça de pedra antiga com tiras de bronze, musgo e runa incandescente
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.51;

  const stoneCore = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.165, 0.155),
    stoneMat,
  );
  const stoneFaceL = new THREE.Mesh(
    new THREE.CylinderGeometry(0.072, 0.088, 0.042, 6),
    darkStoneMat,
  );
  stoneFaceL.rotation.z = Math.PI / 2;
  stoneFaceL.position.x = -0.128;
  const stoneFaceR = new THREE.Mesh(
    new THREE.CylinderGeometry(0.072, 0.088, 0.042, 6),
    darkStoneMat,
  );
  stoneFaceR.rotation.z = -Math.PI / 2;
  stoneFaceR.position.x = 0.128;

  // Chanfro rochoso superior/inferior
  const stoneRidge = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.115, 0),
    stoneMat,
  );
  stoneRidge.scale.set(1.12, 0.72, 0.72);
  headGroup.add(stoneCore, stoneFaceL, stoneFaceR, stoneRidge);

  // Tiras metálicas de bronze com rebites envolvendo o bloco de pedra
  for (const sx of [-0.068, 0.068]) {
    const strap = new THREE.Mesh(
      new THREE.BoxGeometry(0.028, 0.178, 0.168),
      bronzeMat,
    );
    strap.position.x = sx;
    headGroup.add(strap);
    for (const sz of [-0.084, 0.084]) {
      const boltTop = new THREE.Mesh(
        new THREE.SphereGeometry(0.006, 6, 5),
        goldMat,
      );
      boltTop.position.set(sx, 0.068, sz);
      const boltBot = boltTop.clone();
      boltBot.position.set(sx, -0.068, sz);
      headGroup.add(boltTop, boltBot);
    }
  }

  // Cantoneiras de bronze nas quinas inferiores
  for (const cx of [-0.112, 0.112]) {
    for (const cz of [-0.068, 0.068]) {
      const corner = new THREE.Mesh(
        new THREE.BoxGeometry(0.032, 0.045, 0.032),
        bronzeMat,
      );
      corner.position.set(cx, -0.068, cz);
      headGroup.add(corner);
    }
  }

  // Fendas de brasa incandescentes na parte frontal/inferior da pedra
  const emberCrackA = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.016, 0.162),
    emberCrackMat,
  );
  emberCrackA.position.set(0, -0.066, 0);
  headGroup.add(emberCrackA);

  // Runa incandescente de chave/sol nos dois lados largos da cabeça (eixo ±Z)
  for (const side of [-1, 1] as const) {
    const sideMat = side === -1 ? runeSideAMat : runeSideBMat;
    const runeRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.028, 0.0065, 6, 14),
      sideMat,
    );
    runeRing.position.set(0, 0.012, side * 0.082);
    const runeStem = new THREE.Mesh(
      new THREE.BoxGeometry(0.012, 0.056, 0.009),
      sideMat,
    );
    runeStem.position.set(0, -0.034, side * 0.082);
    headGroup.add(runeRing, runeStem);
  }

  // Tufos de musgo nos cantos superiores da cabeça de pedra
  for (const [mx, my, mz, ms] of [
    [-0.095, 0.082, 0.035, 1.0],
    [-0.115, 0.075, -0.025, 0.85],
    [0.098, 0.082, -0.03, 0.95],
    [0.115, 0.072, 0.035, 0.8],
  ] as const) {
    const moss = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.022 * ms, 0),
      mossMat,
    );
    moss.scale.set(1.25, 0.65, 1.1);
    moss.position.set(mx, my, mz);
    headGroup.add(moss);
  }

  hammer.add(headGroup);
  return { hammer, runeMats };
}

export function applyFrancisCombatAnimation(
  fp: FrancisAnimParts,
  params: {
    elapsed: number;
    walkPhase: number;
    runBlend: number;
    turnLean: number;
    breathPulse: number;
    attackProgress: number | null;
    comboStep: number;
    dashProgress?: number | null;
    hurtIntensity?: number;
    skillKind?: BielSkillId | null;
    skillProgress?: number | null;
    francisChannelingColossus?: boolean;
    isWalking?: boolean;
    mountainSkinActive?: boolean;
    francisStateOverride?: FrancisAnimationShowcaseId | null;
  },
): void {
  if (!fp.loaded) return;
  const {
    elapsed,
    walkPhase,
    runBlend,
    turnLean,
    breathPulse,
    attackProgress,
    comboStep,
    dashProgress,
    hurtIntensity = 0,
    skillKind = null,
    skillProgress = null,
    francisChannelingColossus = false,
    isWalking = false,
    mountainSkinActive = false,
    francisStateOverride = null,
  } = params;

  const isShoulderWalk =
    francisStateOverride === 'caminhar' ||
    (francisStateOverride === null && isWalking && runBlend > 0.05);
  const effectiveRunBlend =
    francisStateOverride === 'correr'
      ? 1
      : francisStateOverride === 'caminhar'
        ? 0.5
        : runBlend;
  const idleFactor = Math.max(0, 1 - Math.min(1, effectiveRunBlend * 1.4));
  const moveFactor = Math.min(1, Math.max(effectiveRunBlend, isShoulderWalk ? 0.55 : 0));
  const heavySway = breathPulse === 0 ? 0 : Math.sin(elapsed * 2.1);

  const rGait = sampleMartinsWalkLeg(walkPhase);
  const lGait = sampleMartinsWalkLeg(walkPhase + Math.PI);
  const phaseCos = Math.cos(walkPhase);
  const phaseSin = Math.sin(walkPhase);
  const walkComY = -0.036 * Math.cos(walkPhase * 2) - 0.018;

  let modelY =
    Math.abs(breathPulse) * 0.008 * idleFactor + walkComY * moveFactor;
  let modelZ = 0;
  let modelRotX = 0;
  let modelRotY = 0;
  let modelRotZ = 0;

  let hipPitch = 0.04 * idleFactor + 0.08 * moveFactor;
  let hipYaw =
    (-0.12 + heavySway * 0.025) * idleFactor + 0.08 * phaseCos * moveFactor;
  let hipRoll =
    heavySway * 0.018 * idleFactor -
    0.045 * phaseSin * moveFactor +
    turnLean * 0.38;

  // Base pesada e plantada do guardião em idle + passada firme no chão em movimento
  let leftHipX = -0.1 * idleFactor + lGait.hipX * moveFactor;
  let leftHipY = 0.06 * idleFactor + 0.02 * moveFactor;
  let leftHipZ = -0.04 * idleFactor - 0.035 * moveFactor;
  let rightHipX = 0.08 * idleFactor + rGait.hipX * moveFactor;
  let rightHipY = -0.06 * idleFactor - 0.02 * moveFactor;
  let rightHipZ = 0.04 * idleFactor + 0.035 * moveFactor;

  let leftKneeX = 0.22 * idleFactor + lGait.kneeX * moveFactor;
  let rightKneeX = 0.2 * idleFactor + rGait.kneeX * moveFactor;

  let leftFootX = -0.12 * idleFactor + lGait.footX * moveFactor;
  let rightFootX = -0.26 * idleFactor + rGait.footX * moveFactor;
  let leftToeX = 0.02 * idleFactor + lGait.toeX * moveFactor;
  let rightToeX = 0.16 * idleFactor + rGait.toeX * moveFactor;

  let spinePitch =
    (0.06 + breathPulse * 0.016) * idleFactor + 0.14 * moveFactor;
  let spineYaw =
    (0.1 + breathPulse * 0.02) * idleFactor - 0.11 * phaseCos * moveFactor;
  let spineRoll =
    heavySway * 0.02 * idleFactor +
    0.045 * phaseSin * moveFactor +
    turnLean * 0.55;

  let neckPitch = -0.03 * idleFactor - 0.04 * moveFactor;
  let headPitch = -0.04 * idleFactor - 0.05 * moveFactor;
  let headYaw = -0.06 * idleFactor + 0.05 * phaseCos * moveFactor;
  let headRoll = -spineRoll * 0.45;

  // Idle: postura firme; Caminhar: martelo apoiado sobre o ombro direito; Correr: duas mãos no martelo inclinado à frente
  let lShoulderY = -0.06 * idleFactor - 0.04 * phaseCos * moveFactor;
  let lShoulderZ = -0.04 * idleFactor;
  let lArmX =
    -0.06 * idleFactor + (-0.32 * phaseCos + 0.02) * moveFactor;
  let lArmY =
    (-0.26 + breathPulse * 0.025) * idleFactor - 0.06 * phaseCos * moveFactor;
  let lArmZ = -1.08 * idleFactor - 1.18 * moveFactor;
  let lForeArmX = 0.24 * idleFactor;
  let lForeArmY =
    -1.08 * idleFactor - (0.45 + 0.15 * phaseCos) * moveFactor;
  let lForeArmZ = 0.12 * idleFactor;
  let lHandX = 0.06 * idleFactor;
  let lHandY = -0.08 * idleFactor;
  let lHandZ = 0;

  let rShoulderY = 0.08 * idleFactor - 0.03 * phaseCos * moveFactor;
  let rShoulderZ = 0.04 * idleFactor;
  let rArmX =
    -0.04 * idleFactor + (0.24 * phaseCos + 0.04) * moveFactor;
  let rArmY =
    (0.32 - breathPulse * 0.025) * idleFactor + 0.08 * moveFactor;
  let rArmZ = 1.02 * idleFactor + 1.12 * moveFactor;
  let rForeArmX = 0.24 * idleFactor;
  let rForeArmY =
    1.16 * idleFactor + (0.64 - 0.12 * phaseCos) * moveFactor;
  let rForeArmZ = -0.14 * idleFactor;
  let rHandX = 0.14 * idleFactor + 0.06 * moveFactor;
  let rHandY = -0.1 * idleFactor;
  let rHandZ = -0.12 * idleFactor - 0.14 * moveFactor;

  if (isShoulderWalk && skillProgress === null && attackProgress === null && !dashProgress) {
    // Caminhar: passos firmes e pesados apoiando o martelo sobre o ombro direito
    const carryBlend = Math.min(1, moveFactor * 1.45);
    const weightBob = Math.sin(walkPhase) * 0.045;
    spineRoll += 0.04 * weightBob * carryBlend;
    rShoulderY = THREE.MathUtils.lerp(rShoulderY, -0.06, carryBlend);
    rShoulderZ = THREE.MathUtils.lerp(rShoulderZ, -0.12, carryBlend);
    rArmX = THREE.MathUtils.lerp(rArmX, -0.26, carryBlend);
    rArmY = THREE.MathUtils.lerp(rArmY, 0.36, carryBlend);
    rArmZ = THREE.MathUtils.lerp(rArmZ, -0.28 + weightBob * 0.6, carryBlend);
    rForeArmX = THREE.MathUtils.lerp(rForeArmX, 0.18, carryBlend);
    rForeArmY = THREE.MathUtils.lerp(rForeArmY, 1.92, carryBlend);
    rHandX = THREE.MathUtils.lerp(rHandX, 0.14, carryBlend);
    rHandZ = THREE.MathUtils.lerp(rHandZ, 0.34, carryBlend);
    // Braço esquerdo pesado balança livre como contrapeso
    lArmX = THREE.MathUtils.lerp(lArmX, -0.36 * phaseCos, carryBlend);
    lArmZ = THREE.MathUtils.lerp(lArmZ, -1.16, carryBlend);
    lForeArmY = THREE.MathUtils.lerp(lForeArmY, -0.42 - 0.18 * phaseCos, carryBlend);
  } else if (
    !isShoulderWalk &&
    effectiveRunBlend > 0.52 &&
    skillProgress === null &&
    attackProgress === null &&
    !dashProgress
  ) {
    // Correr: segura o martelo com as duas mãos, inclina o corpo para frente, passos rápidos e pesados
    const sprintBlend = Math.min(1, (effectiveRunBlend - 0.52) / 0.35);
    spinePitch = THREE.MathUtils.lerp(spinePitch, 0.32, sprintBlend);
    hipPitch = THREE.MathUtils.lerp(hipPitch, 0.14, sprintBlend);
    lArmX = THREE.MathUtils.lerp(lArmX, -0.12, sprintBlend);
    lArmY = THREE.MathUtils.lerp(lArmY, -0.78 + 0.08 * phaseSin, sprintBlend);
    lArmZ = THREE.MathUtils.lerp(lArmZ, -0.58, sprintBlend);
    lForeArmY = THREE.MathUtils.lerp(lForeArmY, -1.06, sprintBlend);
    rArmX = THREE.MathUtils.lerp(rArmX, -0.1, sprintBlend);
    rArmY = THREE.MathUtils.lerp(rArmY, 0.74 - 0.08 * phaseSin, sprintBlend);
    rArmZ = THREE.MathUtils.lerp(rArmZ, 0.56, sprintBlend);
    rForeArmY = THREE.MathUtils.lerp(rForeArmY, 1.04, sprintBlend);
    rHandZ = THREE.MathUtils.lerp(rHandZ, -0.36, sprintBlend);
  }

  let fistCurl = 1.0;
  let runeGlow = 0.55 + Math.sin(elapsed * 2.4) * 0.12;
  let hammerInHand = true;
  let armorPlateScale = mountainSkinActive ? 1.0 : 0;
  let armorCrackIntensity = mountainSkinActive ? 1.75 + Math.sin(elapsed * 5.2) * 0.9 : 0;

  if (francisStateOverride === 'retorno') {
    // Voltar para a base: bate o martelo no chão 3 vezes abrindo rachaduras douradas e depois sobe na estrutura de pedra
    const p = (elapsed % 3.2) / 3.2;
    if (p < 0.6) {
      const hitIdx = Math.floor((p / 0.6) * 3);
      const localP = ((p / 0.6) * 3) % 1;
      if (localP < 0.42) {
        const lift = Math.sin(((localP / 0.42) * Math.PI) / 2);
        spinePitch = THREE.MathUtils.lerp(0.06, -0.22, lift);
        rArmY = THREE.MathUtils.lerp(0.32, 0.42, lift);
        rArmZ = THREE.MathUtils.lerp(0.8, -0.78, lift);
        rForeArmY = THREE.MathUtils.lerp(0.8, 0.34, lift);
        lArmY = THREE.MathUtils.lerp(-0.4, -0.46, lift);
        lArmZ = THREE.MathUtils.lerp(-0.85, 0.72, lift);
        runeGlow = 1.8 + lift * 2.2;
      } else {
        const slam = Math.sin(Math.min(1, (localP - 0.42) / 0.36) * (Math.PI / 2));
        modelY -= 0.14 * slam;
        spinePitch = THREE.MathUtils.lerp(-0.22, 0.46, slam);
        leftKneeX = 0.62 * slam;
        rightKneeX = 0.54 * slam;
        rArmY = THREE.MathUtils.lerp(0.42, 0.74, slam);
        rArmZ = THREE.MathUtils.lerp(-0.78, 0.76, slam);
        lArmY = THREE.MathUtils.lerp(-0.46, -0.76, slam);
        lArmZ = THREE.MathUtils.lerp(0.72, -0.62, slam);
        rHandZ = -0.35;
        runeGlow = 3.2 + hitIdx * 0.85;
      }
    } else {
      const riseT = (p - 0.6) / 0.4;
      const easeRise = riseT < 0.25 ? 0 : Math.pow((riseT - 0.25) / 0.75, 1.3);
      modelY += easeRise * 1.18;
      spinePitch = -0.06;
      headPitch = -0.14;
      rArmY = 0.48;
      rArmZ = 0.82;
      rForeArmY = 0.48;
      lArmY = -0.38;
      lArmZ = -0.98;
      runeGlow = 4.6;
    }
  } else if (francisStateOverride === 'dancar') {
    // Dançar: movimentos engraçados com ombros e braços segurando o martelo como parceiro -> 2 pisadas -> giro desajeitado
    const p = (elapsed % 3.6) / 3.6;
    if (p < 0.42) {
      const groove = Math.sin((p / 0.42) * Math.PI * 4);
      const bob = Math.abs(Math.sin((p / 0.42) * Math.PI * 4));
      modelY -= 0.05 * bob;
      spineRoll = groove * 0.18;
      spineYaw = groove * 0.16;
      lShoulderZ = -0.12 + groove * 0.24;
      rShoulderZ = 0.12 + groove * 0.24;
      headRoll = -groove * 0.2;
      headYaw = groove * 0.24;
      // Segura o martelo verticalmente à frente como um par de dança
      rArmY = 0.78;
      rArmZ = 0.45 + groove * 0.12;
      rForeArmY = 0.92;
      rHandZ = -0.22;
      lArmY = -0.82;
      lArmZ = -0.45 + groove * 0.12;
      lForeArmY = -0.96;
      leftKneeX = 0.26 + bob * 0.18;
      rightKneeX = 0.26 + bob * 0.18;
    } else if (p < 0.7) {
      const stepPhase = ((p - 0.42) / 0.28) * 2;
      const which = stepPhase < 1 ? 0 : 1;
      const st = stepPhase % 1;
      const stomp = st < 0.5 ? Math.sin((st / 0.5) * Math.PI * 0.5) : 1 - Math.pow((st - 0.5) / 0.5, 2);
      if (which === 0) {
        leftHipX = -0.68 * stomp;
        leftKneeX = 1.15 * stomp;
      } else {
        rightHipX = -0.68 * stomp;
        rightKneeX = 1.15 * stomp;
      }
      modelY += st > 0.7 ? -0.06 : 0.03 * stomp;
      spineRoll = (which === 0 ? -0.14 : 0.14) * stomp;
      rArmY = 0.62;
      rArmZ = 0.58;
      rForeArmY = 0.85;
      lArmY = -0.62;
      lArmZ = -0.58;
      lForeArmY = -0.85;
    } else {
      const spinT = (p - 0.7) / 0.3;
      modelRotY = spinT * Math.PI * 2;
      modelRotZ = Math.sin(spinT * Math.PI * 3) * 0.09;
      spineRoll = Math.sin(spinT * Math.PI * 2) * 0.14;
      rArmY = 0.22;
      rArmZ = 0.25;
      rForeArmY = 0.45;
      lArmY = -0.25;
      lArmZ = -0.45;
      lForeArmY = -0.55;
      runeGlow = 1.4;
    }
  } else if (francisStateOverride === 'atordoado') {
    // Atordoado: corpo inclina para trás, cabeça balança, quase deixa o martelo cair
    const sway = Math.sin(elapsed * 3.1);
    const wobble = Math.cos(elapsed * 4.4);
    modelY = -0.03;
    spinePitch = -0.22 + wobble * 0.05;
    spineYaw = sway * 0.14;
    spineRoll = sway * 0.12;
    headPitch = -0.22 + wobble * 0.08;
    headYaw = sway * 0.32;
    headRoll = wobble * 0.22;
    leftKneeX = 0.32;
    rightKneeX = 0.28;
    rArmY = 0.18 + sway * 0.1;
    rArmZ = 1.18 + wobble * 0.08;
    rForeArmY = 0.32 + wobble * 0.12;
    rHandX = 0.42 + sway * 0.18;
    rHandZ = -0.48 + wobble * 0.14;
    lArmY = -0.15 - sway * 0.1;
    lArmZ = -1.16;
    lForeArmY = -0.35;
    fistCurl = 0.2;
    runeGlow = 0.22;
  } else if (francisStateOverride === 'enraizado') {
    // Enraizado: pés presos, tenta puxar uma perna e depois a outra sem sucesso enquanto tronco move e segura o martelo
    const tugPhase = (elapsed * 1.8) % 2;
    const tugLeft = tugPhase < 1;
    const tugPulse = Math.pow(Math.sin((tugPhase % 1) * Math.PI), 1.6);
    modelY = -0.04;
    spinePitch = 0.14 * tugPulse;
    spineYaw = (tugLeft ? -0.22 : 0.22) * tugPulse;
    spineRoll = (tugLeft ? 0.16 : -0.16) * tugPulse;
    headPitch = 0.12 * tugPulse;
    leftHipX = tugLeft ? -0.24 * tugPulse : -0.08;
    leftKneeX = tugLeft ? 0.44 * tugPulse : 0.24;
    rightHipX = !tugLeft ? -0.24 * tugPulse : 0.06;
    rightKneeX = !tugLeft ? 0.44 * tugPulse : 0.22;
    // Duas mãos seguram o martelo firme
    rArmY = 0.65;
    rArmZ = 0.56;
    rForeArmY = 0.92;
    lArmY = -0.72;
    lArmZ = -0.58;
    lForeArmY = -0.96;
  } else if (francisStateOverride === 'suprimido') {
    // Suprimido: correntes mágicas prendem corpo, martelo cai no chão e Francis fica imóvel com runas apagadas
    hammerInHand = false;
    modelY = -0.04;
    hipPitch = 0.08;
    spinePitch = 0.16;
    spineYaw = 0;
    spineRoll = 0;
    headPitch = 0.24;
    headYaw = 0;
    headRoll = 0;
    leftKneeX = 0.28;
    rightKneeX = 0.26;
    lArmY = -0.14;
    lArmZ = -1.24;
    lForeArmY = -0.24;
    rArmY = 0.14;
    rArmZ = 1.24;
    rForeArmY = 0.24;
    fistCurl = 0.25;
    runeGlow = 0;
    armorPlateScale = 0;
    armorCrackIntensity = 0;
  } else if (francisChannelingColossus && skillProgress === null) {
    // Canalização remota do Colosso: mão direita apoia o martelo fincado ao lado e mão esquerda estende luminosa na direção do Colosso
    const pulse = Math.sin(elapsed * 5.2);
    modelY = -0.05 + pulse * 0.01;
    hipPitch = 0.08;
    hipYaw = -0.12;
    hipRoll = 0;
    leftHipX = -0.18;
    leftKneeX = 0.34;
    leftFootX = -0.16;
    rightHipX = -0.12;
    rightKneeX = 0.28;
    rightFootX = -0.16;
    spinePitch = 0.08 + pulse * 0.02;
    spineYaw = -0.16;
    spineRoll = 0;
    headPitch = -0.12;
    headYaw = 0.12;
    // Mão esquerda estendida para frente na direção do Colosso
    lShoulderZ = 0.06;
    lArmX = 0.08;
    lArmY = -1.28;
    lArmZ = -0.18 + pulse * 0.04;
    lForeArmX = 0.04;
    lForeArmY = -0.12;
    lHandZ = 0.15;
    // Mão direita mantém o martelo fincado firme no chão
    rShoulderZ = -0.06;
    rArmX = 0.05;
    rArmY = 0.48;
    rArmZ = 0.74;
    rForeArmY = 0.38;
    rHandZ = -0.42;
    fistCurl = 0.35;
    runeGlow = 3.6 + pulse * 0.9;
  } else if (skillProgress !== null && skillKind !== null) {
    const p = Math.min(1, Math.max(0, skillProgress));
    if (skillKind === 'bolaDeFogo') {
      // Q — Impacto Sísmico: ergue o martelo acima da cabeça, inclina o corpo para trás e golpeia o chão com força
      runeGlow = p < 0.75 ? 4.8 : 2.2;
      if (p < 0.38) {
        const lift = Math.sin(((p / 0.38) * Math.PI) / 2);
        modelY += 0.11 * lift;
        spinePitch = THREE.MathUtils.lerp(spinePitch, -0.38, lift);
        lShoulderZ = THREE.MathUtils.lerp(lShoulderZ, 0.34, lift);
        lArmY = THREE.MathUtils.lerp(lArmY, -0.3, lift);
        lArmZ = THREE.MathUtils.lerp(lArmZ, 1.26, lift);
        lForeArmX = 0;
        lForeArmY = THREE.MathUtils.lerp(lForeArmY, -0.34, lift);
        rShoulderZ = THREE.MathUtils.lerp(rShoulderZ, -0.36, lift);
        rArmX = 0;
        rArmY = THREE.MathUtils.lerp(rArmY, 0.3, lift);
        rArmZ = THREE.MathUtils.lerp(rArmZ, -1.34, lift);
        rForeArmX = 0;
        rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.28, lift);
        rHandZ = THREE.MathUtils.lerp(rHandZ, 0.78, lift);
        headPitch = -0.26 * lift;
      } else if (p < 0.68) {
        const slam = Math.pow((p - 0.38) / 0.3, 1.75);
        modelY = THREE.MathUtils.lerp(0.11, -0.22, slam);
        modelZ += 0.2 * slam;
        hipPitch = THREE.MathUtils.lerp(hipPitch, 0.26, slam);
        spinePitch = THREE.MathUtils.lerp(-0.38, 0.62, slam);
        leftHipX = THREE.MathUtils.lerp(leftHipX, -0.62, slam);
        leftKneeX = THREE.MathUtils.lerp(leftKneeX, 1.04, slam);
        rightHipX = THREE.MathUtils.lerp(rightHipX, -0.46, slam);
        rightKneeX = THREE.MathUtils.lerp(rightKneeX, 0.9, slam);
        lArmY = THREE.MathUtils.lerp(-0.3, -0.84, slam);
        lArmZ = THREE.MathUtils.lerp(1.26, -0.6, slam);
        rArmY = THREE.MathUtils.lerp(0.3, 0.78, slam);
        rArmZ = THREE.MathUtils.lerp(-1.34, 0.84, slam);
        rHandX = 0.32 * slam;
        rHandZ = THREE.MathUtils.lerp(0.78, -0.4, slam);
        headPitch = THREE.MathUtils.lerp(-0.26, 0.2, slam);
      } else {
        const rec = 1 - Math.pow((p - 0.68) / 0.32, 0.7);
        modelY -= 0.22 * rec;
        modelZ += 0.2 * rec;
        spinePitch = THREE.MathUtils.lerp(spinePitch, 0.62, rec);
        rArmY = THREE.MathUtils.lerp(rArmY, 0.78, rec);
        rArmZ = THREE.MathUtils.lerp(rArmZ, 0.84, rec);
        lArmY = THREE.MathUtils.lerp(lArmY, -0.84, rec);
        lArmZ = THREE.MathUtils.lerp(lArmZ, -0.6, rec);
      }
    } else if (skillKind === 'estacaDeGelo') {
      // W — Pele da Montanha: bate o punho esquerdo contra o peito enquanto placas de pedra com brilho dourado se formam no corpo
      armorPlateScale = Math.min(1, Math.max(0.08, (p - 0.22) / 0.42));
      armorCrackIntensity = 2.8 + Math.sin(p * Math.PI) * 2.2;
      runeGlow = 2.6;
      if (p < 0.46) {
        const thump = Math.sin((p / 0.46) * Math.PI);
        spinePitch = THREE.MathUtils.lerp(spinePitch, -0.14, thump);
        lShoulderY = THREE.MathUtils.lerp(lShoulderY, -0.26, thump);
        lArmX = THREE.MathUtils.lerp(lArmX, -0.22, thump);
        lArmY = THREE.MathUtils.lerp(lArmY, -1.16, thump);
        lArmZ = THREE.MathUtils.lerp(lArmZ, -0.34, thump);
        lForeArmY = THREE.MathUtils.lerp(lForeArmY, -1.62, thump);
        // Martelo firme na mão direita ao lado
        rArmY = THREE.MathUtils.lerp(rArmY, 0.28, thump);
        rArmZ = THREE.MathUtils.lerp(rArmZ, 0.96, thump);
        rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.88, thump);
        headPitch = -0.12 * thump;
      } else {
        const roar = Math.sin(((p - 0.46) / 0.54) * Math.PI);
        modelY += 0.05 * roar;
        spinePitch = THREE.MathUtils.lerp(spinePitch, -0.24, roar);
        lArmY = THREE.MathUtils.lerp(lArmY, -0.28, roar);
        lArmZ = THREE.MathUtils.lerp(lArmZ, -0.58, roar);
        lForeArmY = THREE.MathUtils.lerp(lForeArmY, -0.78, roar);
        rArmY = THREE.MathUtils.lerp(rArmY, 0.36, roar);
        rArmZ = THREE.MathUtils.lerp(rArmZ, 0.54, roar);
        headPitch = -0.26 * roar;
      }
    } else if (skillKind === 'laminaDeAgua') {
      // E — Investida Tectônica: posiciona o martelo lateralmente, inclina o corpo para frente, corre pesado e dá ombrada no fim
      const surge = p < 0.8 ? Math.sin(((p / 0.8) * Math.PI) / 2) : 1 - (p - 0.8) / 0.2;
      const ram = p > 0.65 ? Math.sin(((p - 0.65) / 0.35) * Math.PI) : 0;
      const chargeStride = Math.sin(p * Math.PI * 4);
      modelY -= 0.14 * surge;
      modelZ += 0.18 * surge;
      hipPitch = THREE.MathUtils.lerp(hipPitch, 0.26, surge);
      hipYaw = THREE.MathUtils.lerp(hipYaw, -0.34, surge) + ram * 0.48;
      spinePitch = THREE.MathUtils.lerp(spinePitch, 0.48, surge);
      spineYaw = THREE.MathUtils.lerp(spineYaw, -0.32, surge) + ram * 0.52;
      leftHipX = THREE.MathUtils.lerp(leftHipX, -0.62 * chargeStride, surge);
      leftKneeX = THREE.MathUtils.lerp(leftKneeX, 0.92, surge);
      rightHipX = THREE.MathUtils.lerp(rightHipX, 0.62 * chargeStride, surge);
      rightKneeX = THREE.MathUtils.lerp(rightKneeX, 0.68, surge);
      // Martelo posicionado lateralmente ao lado direito
      rArmX = THREE.MathUtils.lerp(rArmX, 0.28, surge);
      rArmY = THREE.MathUtils.lerp(rArmY, -0.32, surge);
      rArmZ = THREE.MathUtils.lerp(rArmZ, 0.96, surge);
      rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.68, surge);
      rHandZ = THREE.MathUtils.lerp(rHandZ, -0.26, surge);
      // Ombro e braço esquerdo à frente para empurrar inimigos
      lShoulderZ = THREE.MathUtils.lerp(lShoulderZ, 0.24, ram);
      lArmY = THREE.MathUtils.lerp(lArmY, -0.68, surge);
      lArmZ = THREE.MathUtils.lerp(lArmZ, -0.82 + ram * 0.28, surge);
      lForeArmY = THREE.MathUtils.lerp(lForeArmY, -1.68, surge);
      runeGlow = 2.5 + ram * 1.4;
    } else {
      // R — Despertar do Colosso: finca o martelo no chão, runas brilham intensamente, estende a outra mão para o Colosso
      runeGlow = 2.4 + Math.sin(Math.min(1, p * 1.5) * Math.PI * 0.5) * 3.2;
      if (p < 0.42) {
        const plant = Math.sin(((p / 0.42) * Math.PI) / 2);
        modelY -= 0.14 * plant;
        spinePitch = THREE.MathUtils.lerp(spinePitch, 0.34, plant);
        rArmY = THREE.MathUtils.lerp(rArmY, 0.56, plant);
        rArmZ = THREE.MathUtils.lerp(rArmZ, 0.74, plant);
        rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.36, plant);
        rHandZ = THREE.MathUtils.lerp(rHandZ, -0.44, plant);
        lArmY = THREE.MathUtils.lerp(lArmY, -0.48, plant);
        lArmZ = THREE.MathUtils.lerp(lArmZ, -0.84, plant);
      } else {
        const open = Math.sin((((p - 0.42) / 0.58) * Math.PI) / 2);
        modelY -= 0.08;
        spinePitch = THREE.MathUtils.lerp(0.34, 0.06, open);
        spineYaw = THREE.MathUtils.lerp(0, -0.18, open);
        rArmY = THREE.MathUtils.lerp(0.56, 0.48, open);
        rArmZ = 0.74;
        rForeArmY = 0.38;
        rHandZ = -0.42;
        lArmX = 0.08 * open;
        lArmY = THREE.MathUtils.lerp(-0.48, -1.28, open);
        lArmZ = THREE.MathUtils.lerp(-0.84, -0.18, open);
        lForeArmY = THREE.MathUtils.lerp(-0.85, -0.12, open);
        headPitch = -0.14 * open;
      }
    }
  } else if (dashProgress !== null && dashProgress !== undefined) {
    // Investida pesada de ombro segurando o martelo lateralmente
    const p = dashProgress;
    const surge =
      p < 0.72 ? Math.sin(((p / 0.72) * Math.PI) / 2) : 1 - (p - 0.72) / 0.28;
    const ram = p > 0.55 ? Math.sin(((p - 0.55) / 0.45) * Math.PI) : 0;
    modelY -= 0.12 * surge;
    modelZ += 0.14 * surge;
    hipPitch = THREE.MathUtils.lerp(hipPitch, 0.24, surge);
    hipYaw = THREE.MathUtils.lerp(hipYaw, -0.34, surge) + ram * 0.42;
    leftHipX = THREE.MathUtils.lerp(leftHipX, -0.58, surge);
    leftKneeX = THREE.MathUtils.lerp(leftKneeX, 0.9, surge);
    rightHipX = THREE.MathUtils.lerp(rightHipX, 0.34, surge);
    rightKneeX = THREE.MathUtils.lerp(rightKneeX, 0.52, surge);
    spinePitch = THREE.MathUtils.lerp(spinePitch, 0.4, surge);
    spineYaw = THREE.MathUtils.lerp(spineYaw, -0.32, surge) + ram * 0.46;
    rArmX = THREE.MathUtils.lerp(rArmX, 0.26, surge);
    rArmY = THREE.MathUtils.lerp(rArmY, -0.26, surge);
    rArmZ = THREE.MathUtils.lerp(rArmZ, 0.96, surge);
    rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.78, surge);
    rHandZ = THREE.MathUtils.lerp(rHandZ, -0.25, surge);
    lShoulderZ = THREE.MathUtils.lerp(lShoulderZ, 0.22, ram);
    lArmY = THREE.MathUtils.lerp(lArmY, -0.58, surge);
    lArmZ = THREE.MathUtils.lerp(lArmZ, -0.92 + ram * 0.25, surge);
    lForeArmY = THREE.MathUtils.lerp(lForeArmY, -1.68, surge);
    runeGlow = 1.9 + surge * 1.1;
  } else if (attackProgress !== null) {
    // Ataque básico — Martelada: segura o martelo com as duas mãos e desfere golpe horizontal pesado com rotação de tronco
    const p = attackProgress;
    runeGlow = 1.4 + Math.sin(Math.min(1, p / 0.65) * Math.PI) * 3.1;
    if (comboStep % 2 === 0) {
      // Golpe Horizontal Pesado (Direita -> Esquerda) com as duas mãos
      if (p < 0.3) {
        const ease = Math.sin(((p / 0.3) * Math.PI) / 2);
        hipYaw = THREE.MathUtils.lerp(hipYaw, -0.38, ease);
        spineYaw = THREE.MathUtils.lerp(spineYaw, -0.48, ease);
        spinePitch = THREE.MathUtils.lerp(spinePitch, 0.08, ease);
        rShoulderY = THREE.MathUtils.lerp(rShoulderY, -0.14, ease);
        rArmY = THREE.MathUtils.lerp(rArmY, -0.28, ease);
        rArmZ = THREE.MathUtils.lerp(rArmZ, 0.48, ease);
        rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.58, ease);
        rHandX = THREE.MathUtils.lerp(rHandX, 0.14, ease);
        rHandZ = THREE.MathUtils.lerp(rHandZ, -0.26, ease);
        lArmY = THREE.MathUtils.lerp(lArmY, -0.94, ease);
        lArmZ = THREE.MathUtils.lerp(lArmZ, -0.46, ease);
        lForeArmY = THREE.MathUtils.lerp(lForeArmY, -0.82, ease);
        headYaw = 0.36 * ease;
      } else if (p < 0.64) {
        const snap = 1 - Math.pow(1 - (p - 0.3) / 0.34, 2.3);
        modelZ += 0.12 * snap;
        hipYaw = THREE.MathUtils.lerp(-0.38, 0.38, snap);
        spineYaw = THREE.MathUtils.lerp(-0.48, 0.48, snap);
        spinePitch = THREE.MathUtils.lerp(0.08, 0.24, snap);
        rShoulderY = THREE.MathUtils.lerp(-0.14, 0.18, snap);
        rArmX = 0;
        rArmY = THREE.MathUtils.lerp(-0.28, 0.92, snap);
        rArmZ = THREE.MathUtils.lerp(0.48, 0.28, snap);
        rForeArmX = 0;
        rForeArmY = THREE.MathUtils.lerp(0.58, 0.38, snap);
        rHandX = THREE.MathUtils.lerp(0.14, 0.22, snap);
        rHandZ = THREE.MathUtils.lerp(-0.26, -0.22, snap);
        lArmY = THREE.MathUtils.lerp(-0.94, -0.28, snap);
        lArmZ = THREE.MathUtils.lerp(-0.46, -0.62, snap);
        lForeArmY = THREE.MathUtils.lerp(-0.82, -0.68, snap);
        headYaw = THREE.MathUtils.lerp(0.36, -0.36, snap);
      } else {
        const rec = 1 - Math.pow((p - 0.64) / 0.36, 0.72);
        modelZ += 0.12 * rec;
        hipYaw = THREE.MathUtils.lerp(hipYaw, 0.38, rec);
        spineYaw = THREE.MathUtils.lerp(spineYaw, 0.48, rec);
        spinePitch = THREE.MathUtils.lerp(spinePitch, 0.24, rec);
        rShoulderY = THREE.MathUtils.lerp(rShoulderY, 0.18, rec);
        rArmY = THREE.MathUtils.lerp(rArmY, 0.92, rec);
        rArmZ = THREE.MathUtils.lerp(rArmZ, 0.28, rec);
        rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.38, rec);
        rHandX = THREE.MathUtils.lerp(rHandX, 0.22, rec);
        rHandZ = THREE.MathUtils.lerp(rHandZ, -0.22, rec);
        lArmY = THREE.MathUtils.lerp(lArmY, -0.28, rec);
        lArmZ = THREE.MathUtils.lerp(lArmZ, -0.62, rec);
        lForeArmY = THREE.MathUtils.lerp(lForeArmY, -0.68, rec);
        headYaw = THREE.MathUtils.lerp(headYaw, -0.36, rec);
      }
    } else {
      // Golpe Horizontal Pesado de Revés (Esquerda -> Direita) com as duas mãos
      if (p < 0.3) {
        const ease = Math.sin(((p / 0.3) * Math.PI) / 2);
        hipYaw = THREE.MathUtils.lerp(hipYaw, 0.36, ease);
        spineYaw = THREE.MathUtils.lerp(spineYaw, 0.46, ease);
        spinePitch = THREE.MathUtils.lerp(spinePitch, 0.08, ease);
        rShoulderY = THREE.MathUtils.lerp(rShoulderY, 0.18, ease);
        rArmY = THREE.MathUtils.lerp(rArmY, 0.9, ease);
        rArmZ = THREE.MathUtils.lerp(rArmZ, 0.3, ease);
        rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.56, ease);
        rHandX = THREE.MathUtils.lerp(rHandX, 0.18, ease);
        rHandZ = THREE.MathUtils.lerp(rHandZ, -0.24, ease);
        lArmY = THREE.MathUtils.lerp(lArmY, -0.28, ease);
        lArmZ = THREE.MathUtils.lerp(lArmZ, -0.64, ease);
        lForeArmY = THREE.MathUtils.lerp(lForeArmY, -0.66, ease);
        headYaw = -0.34 * ease;
      } else if (p < 0.64) {
        const snap = 1 - Math.pow(1 - (p - 0.3) / 0.34, 2.3);
        modelZ += 0.12 * snap;
        hipYaw = THREE.MathUtils.lerp(0.36, -0.38, snap);
        spineYaw = THREE.MathUtils.lerp(0.46, -0.48, snap);
        spinePitch = THREE.MathUtils.lerp(0.08, 0.24, snap);
        rShoulderY = THREE.MathUtils.lerp(0.18, -0.12, snap);
        rArmX = 0;
        rArmY = THREE.MathUtils.lerp(0.9, -0.24, snap);
        rArmZ = THREE.MathUtils.lerp(0.3, 0.52, snap);
        rForeArmX = 0;
        rForeArmY = THREE.MathUtils.lerp(0.56, 0.44, snap);
        rHandX = THREE.MathUtils.lerp(0.18, -0.06, snap);
        rHandZ = THREE.MathUtils.lerp(-0.24, -0.22, snap);
        lArmY = THREE.MathUtils.lerp(-0.28, -0.96, snap);
        lArmZ = THREE.MathUtils.lerp(-0.64, -0.46, snap);
        lForeArmY = THREE.MathUtils.lerp(-0.66, -0.88, snap);
        headYaw = THREE.MathUtils.lerp(-0.34, 0.36, snap);
      } else {
        const rec = 1 - Math.pow((p - 0.64) / 0.36, 0.72);
        modelZ += 0.12 * rec;
        hipYaw = THREE.MathUtils.lerp(hipYaw, -0.38, rec);
        spineYaw = THREE.MathUtils.lerp(spineYaw, -0.48, rec);
        spinePitch = THREE.MathUtils.lerp(spinePitch, 0.24, rec);
        rShoulderY = THREE.MathUtils.lerp(rShoulderY, -0.12, rec);
        rArmY = THREE.MathUtils.lerp(rArmY, -0.24, rec);
        rArmZ = THREE.MathUtils.lerp(rArmZ, 0.52, rec);
        rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.44, rec);
        rHandX = THREE.MathUtils.lerp(rHandX, -0.06, rec);
        rHandZ = THREE.MathUtils.lerp(rHandZ, -0.22, rec);
        lArmY = THREE.MathUtils.lerp(lArmY, -0.96, rec);
        lArmZ = THREE.MathUtils.lerp(lArmZ, -0.46, rec);
        lForeArmY = THREE.MathUtils.lerp(lForeArmY, -0.88, rec);
        headYaw = THREE.MathUtils.lerp(headYaw, 0.36, rec);
      }
    }
  }

  if (hurtIntensity > 0.02) {
    const flinch = Math.min(1, hurtIntensity);
    spinePitch -= 0.14 * flinch;
    neckPitch -= 0.12 * flinch;
    headPitch -= 0.12 * flinch;
  }

  if (fp.hammerGroup) fp.hammerGroup.visible = hammerInHand;
  if (fp.droppedHammer) fp.droppedHammer.visible = !hammerInHand;
  if (fp.hammerRuneMats) {
    for (const rm of fp.hammerRuneMats) {
      rm.emissiveIntensity = runeGlow;
    }
  }
  if (fp.mountainArmorPlates) {
    const showPlates = armorPlateScale > 0.02;
    for (const plate of fp.mountainArmorPlates) {
      plate.visible = showPlates;
      if (showPlates) plate.scale.setScalar(armorPlateScale);
    }
  }
  if (fp.mountainCrackMat) {
    fp.mountainCrackMat.emissiveIntensity = armorCrackIntensity;
  }

  fp.modelRoot.position.set(0, modelY, modelZ);
  fp.modelRoot.rotation.set(modelRotX, modelRotY, modelRotZ);
  poseMartinsBone(fp.hips, hipPitch, hipYaw, hipRoll);
  poseMartinsBone(fp.leftUpLeg, leftHipX, leftHipY, leftHipZ);
  poseMartinsBone(fp.rightUpLeg, rightHipX, rightHipY, rightHipZ);
  poseMartinsBone(fp.leftLeg, leftKneeX, 0, 0);
  poseMartinsBone(fp.rightLeg, rightKneeX, 0, 0);
  poseMartinsBone(fp.leftFoot, leftFootX, 0, 0);
  poseMartinsBone(fp.rightFoot, rightFootX, 0, 0);
  poseMartinsBone(fp.leftToeBase, leftToeX, 0, 0);
  poseMartinsBone(fp.rightToeBase, rightToeX, 0, 0);
  poseMartinsBone(
    fp.spine,
    spinePitch * 0.35,
    spineYaw * 0.35,
    spineRoll * 0.35,
  );
  poseMartinsBone(fp.spine1, spinePitch * 0.3, spineYaw * 0.3, spineRoll * 0.3);
  poseMartinsBone(
    fp.spine2,
    spinePitch * 0.35,
    spineYaw * 0.35,
    spineRoll * 0.35,
  );
  poseMartinsBone(fp.neck, neckPitch, headYaw * 0.35, headRoll * 0.35);
  poseMartinsBone(fp.head, headPitch, headYaw * 0.65, headRoll * 0.65);
  poseMartinsBone(fp.leftShoulder, 0, lShoulderY, lShoulderZ);
  poseMartinsBone(fp.leftArm, lArmX, lArmY, lArmZ);
  poseMartinsBone(fp.leftForeArm, lForeArmX, lForeArmY, lForeArmZ);
  poseMartinsBone(fp.leftHand, lHandX, lHandY, lHandZ);
  poseMartinsBone(fp.rightShoulder, 0, rShoulderY, rShoulderZ);
  poseMartinsBone(fp.rightArm, rArmX, rArmY, rArmZ);
  poseMartinsBone(fp.rightForeArm, rForeArmX, rForeArmY, rForeArmZ);
  poseMartinsBone(fp.rightHand, rHandX, rHandY, rHandZ);
  setMartinsFistCurl(fp, fistCurl);
}

export interface ElyAnimParts {
  modelRoot: THREE.Group;
  loaded: boolean;
  hips?: MartinsBoneHandle;
  spine?: MartinsBoneHandle;
  spine1?: MartinsBoneHandle;
  head?: MartinsBoneHandle;
  leftUpLeg?: MartinsBoneHandle;
  leftLeg?: MartinsBoneHandle;
  leftFoot?: MartinsBoneHandle;
  rightUpLeg?: MartinsBoneHandle;
  rightLeg?: MartinsBoneHandle;
  rightFoot?: MartinsBoneHandle;
  leftArm?: MartinsBoneHandle;
  leftForeArm?: MartinsBoneHandle;
  rightArm?: MartinsBoneHandle;
  rightForeArm?: MartinsBoneHandle;
  eyeMats?: THREE.MeshStandardMaterial[];
  fortressPlates?: Array<{
    mesh: THREE.Object3D;
    openPos: [number, number, number];
    closedPos: [number, number, number];
    openRot: [number, number, number];
    closedRot: [number, number, number];
  }>;
  colossusRuneCrackMat?: THREE.MeshStandardMaterial;
  materials: THREE.MeshStandardMaterial[];
}

export interface FrancisAnimParts {
  modelRoot: THREE.Group;
  loaded: boolean;
  hips?: MartinsBoneHandle;
  spine?: MartinsBoneHandle;
  spine1?: MartinsBoneHandle;
  spine2?: MartinsBoneHandle;
  neck?: MartinsBoneHandle;
  head?: MartinsBoneHandle;
  leftUpLeg?: MartinsBoneHandle;
  leftLeg?: MartinsBoneHandle;
  leftFoot?: MartinsBoneHandle;
  leftToeBase?: MartinsBoneHandle;
  rightUpLeg?: MartinsBoneHandle;
  rightLeg?: MartinsBoneHandle;
  rightFoot?: MartinsBoneHandle;
  rightToeBase?: MartinsBoneHandle;
  leftShoulder?: MartinsBoneHandle;
  leftArm?: MartinsBoneHandle;
  leftForeArm?: MartinsBoneHandle;
  leftHand?: MartinsBoneHandle;
  rightShoulder?: MartinsBoneHandle;
  rightArm?: MartinsBoneHandle;
  rightForeArm?: MartinsBoneHandle;
  rightHand?: MartinsBoneHandle;
  leftFingers: MartinsFingerBone[];
  rightFingers: MartinsFingerBone[];
  hammerGroup?: THREE.Group;
  droppedHammer?: THREE.Group;
  hammerRuneMats?: THREE.MeshStandardMaterial[];
  mountainArmorPlates?: THREE.Group[];
  mountainCrackMat?: THREE.MeshStandardMaterial;
  bodyMaterials?: THREE.MeshStandardMaterial[];
  materials: THREE.MeshStandardMaterial[];
}

export interface FrancisColossusRig {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  parts: ElyAnimParts;
  auraRing: THREE.Mesh;
  fortressDome: THREE.Mesh;
  hpBarGroup: THREE.Group;
  hpFill: THREE.Mesh;
  shieldFill: THREE.Mesh;
}

export interface CharacterRig {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  weaponPivot: THREE.Group;
  leftArmPivot?: THREE.Group;
  capeGroup?: THREE.Group;
  staffCrystal?: THREE.Object3D;
  staffRing?: THREE.Object3D;
  martinsParts?: MartinsAnimParts;
  elyParts?: ElyAnimParts;
  francisParts?: FrancisAnimParts;
  mixamoHeroParts?: MartinsAnimParts;
  skinnedHeroParts?: ElyAnimParts;
  auraRing: THREE.Mesh;
  martinsRodaGroup?: THREE.Group;
  martinsGuardMesh?: THREE.Group;
  primaryMat: THREE.MeshStandardMaterial;
}

export interface SlimeSoftBodyUniformBundle {
  uSlimeNodes: { value: THREE.Vector4[] };
  uSlimeBody: { value: THREE.Vector4 };
  uSlimeWave: { value: THREE.Vector4 };
  uSlimeFlow: { value: THREE.Vector4 };
}

export interface SlimeAnimParts {
  domeGroup: THREE.Group;
  softBodyUniforms: SlimeSoftBodyUniformBundle;
  puddleRing?: THREE.Mesh;
  sproutGroup?: THREE.Group;
  bubbles?: THREE.Object3D[];
}

function createSlimeSoftBodyUniformBundle(): SlimeSoftBodyUniformBundle {
  const nodes: THREE.Vector4[] = [];
  for (let i = 0; i < SLIME_NODE_COUNT; i++) {
    nodes.push(new THREE.Vector4(0, 0, 0, 0));
  }
  return {
    uSlimeNodes: { value: nodes },
    uSlimeBody: { value: new THREE.Vector4(1, 1, 0, 0) },
    uSlimeWave: { value: new THREE.Vector4(0, 0.4, 0.01, 1) },
    uSlimeFlow: { value: new THREE.Vector4(0.024, 0, 0, 0) },
  };
}

export function applySlimeSoftBodyPose(
  parts: SlimeAnimParts | undefined,
  frame: SlimeSoftBodyResolvedFrame,
): void {
  if (!parts) return;
  const u = parts.softBodyUniforms;
  const nodeVecs = u.uSlimeNodes.value;
  const count = Math.min(nodeVecs.length, frame.nodes.length);
  for (let i = 0; i < count; i++) {
    const [dx, dy, dz, swell] = frame.nodes[i];
    nodeVecs[i].set(dx, dy, dz, swell);
  }
  u.uSlimeBody.value.set(
    frame.squashY,
    frame.squashXZ,
    frame.shearX,
    frame.shearZ,
  );
  u.uSlimeWave.value.set(
    frame.elapsed,
    frame.waveIntensity,
    frame.rippleAmp,
    frame.surfaceTension,
  );
  u.uSlimeFlow.value.set(
    frame.dripAmount,
    frame.travelAngle,
    frame.deathMelt,
    frame.baseSpread,
  );
}

const SLIME_REST_POS_GLSL = SLIME_NODE_SPECS.map((s, idx) => {
  const sigma2 = idx === 0 ? 0.088 : s.region === 'lobes' ? 0.05 : 0.056;
  return `vec4(${s.restX.toFixed(4)}, ${s.restY.toFixed(4)}, ${s.restZ.toFixed(4)}, ${sigma2.toFixed(4)})`;
}).join(',\n  ');

function installSlimeSoftBodyShader(
  mat: THREE.MeshStandardMaterial,
  uniforms: SlimeSoftBodyUniformBundle,
): void {
  mat.customProgramCacheKey = () => 'slime-softbody-v1';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uSlimeNodes = uniforms.uSlimeNodes;
    shader.uniforms.uSlimeBody = uniforms.uSlimeBody;
    shader.uniforms.uSlimeWave = uniforms.uSlimeWave;
    shader.uniforms.uSlimeFlow = uniforms.uSlimeFlow;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
uniform vec4 uSlimeNodes[${SLIME_NODE_COUNT}];
uniform vec4 uSlimeBody;
uniform vec4 uSlimeWave;
uniform vec4 uSlimeFlow;

const vec4 SLIME_NODE_REST[${SLIME_NODE_COUNT}] = vec4[${SLIME_NODE_COUNT}](
  ${SLIME_REST_POS_GLSL}
);

vec3 deformSlimeSoftBodyVertex(vec3 p, vec3 nrm) {
  float h = clamp(p.y / 0.505, 0.0, 1.0);
  float baseWeight = 1.0 - smoothstep(0.0, 0.16, h);
  float topWeight = smoothstep(0.06, 0.72, h);

  float tensionNorm = clamp((uSlimeWave.w - 0.3) / 1.5, 0.0, 1.0);
  float sigmaScale = mix(0.84, 1.36, tensionNorm);

  vec3 nodeDisp = vec3(0.0);
  float nodeSwell = 0.0;
  float wSum = 0.0;

  for (int i = 0; i < ${SLIME_NODE_COUNT}; i++) {
    vec4 spec = SLIME_NODE_REST[i];
    vec3 delta = p - spec.xyz;
    float d2 = dot(delta, delta);
    float w = exp(-d2 / (spec.w * sigmaScale));
    nodeDisp += uSlimeNodes[i].xyz * w;
    nodeSwell += uSlimeNodes[i].w * w;
    wSum += w;
  }

  float invW = 1.0 / max(0.0001, wSum);
  float blendWeight = clamp(wSum * 1.15, 0.0, 1.0);
  nodeDisp *= invW * blendWeight;
  nodeSwell *= invW * blendWeight;

  float rLen = length(p.xz);
  vec2 rDir = rLen > 0.001 ? p.xz / rLen : vec2(0.0);

  vec3 outPos = p;
  float squashY = uSlimeBody.x;
  float squashXZ = uSlimeBody.y;
  float shearX = uSlimeBody.z;
  float shearZ = uSlimeBody.w;
  float deathMelt = uSlimeFlow.z;
  float baseSpread = uSlimeFlow.w;

  float xzScale = mix(squashXZ, max(squashXZ, 1.0 + baseSpread), baseWeight * 0.85)
    + deathMelt * 0.55 * (1.0 - 0.35 * h);
  outPos.xz *= xzScale;
  outPos.y *= squashY;

  outPos.xz += rDir * (nodeSwell * 0.45 * (1.0 - baseWeight * 0.35));
  outPos += nrm * (nodeSwell * 0.28);

  outPos.x += nodeDisp.x;
  outPos.z += nodeDisp.z;
  outPos.y += nodeDisp.y * (1.0 - deathMelt * 0.75);

  float shearCurve = pow(h, 1.15) * (1.0 - deathMelt * 0.8);
  outPos.x += shearX * shearCurve * 0.55;
  outPos.z += shearZ * shearCurve * 0.55;

  float t = uSlimeWave.x;
  float waveInt = uSlimeWave.y;
  float rippleAmp = uSlimeWave.z;
  float dripAmt = uSlimeFlow.x;
  float travelAng = uSlimeFlow.y;

  float dirProj = p.x * sin(travelAng) + p.z * cos(travelAng);
  float w1 = sin(p.y * 13.0 - t * 4.4 + dirProj * 5.0);
  float w2 = cos(p.x * 11.0 + p.z * 9.5 + t * 3.1 - p.y * 6.0);
  float w3 = sin(p.x * 9.0 - t * 2.3) * cos(p.z * 9.0 + t * 1.9);
  float waveSum = (w1 * 0.5 + w2 * 0.3 + w3 * 0.2) * rippleAmp * (0.28 + 0.72 * topWeight);
  outPos += nrm * waveSum;
  outPos.xz += rDir * (sin(p.y * 11.0 - t * 3.9) * rippleAmp * 0.45 * (0.3 + 0.7 * h));

  float overhang = smoothstep(-0.05, -0.55, nrm.y) * smoothstep(0.05, 0.22, p.y);
  float dripCycle = 0.5 + 0.5 * sin(t * 1.45 + p.x * 6.5 - p.z * 5.5);
  outPos.y -= overhang * dripAmt * (0.55 + 0.65 * dripCycle) * (1.0 - deathMelt);
  outPos.xz += rDir * (overhang * dripAmt * 0.35 * dripCycle * waveInt);

  if (outPos.y < 0.002) {
    float pen = 0.002 - outPos.y;
    outPos.y = 0.002;
    outPos.xz += rDir * min(0.08, pen * 0.65);
  }
  return outPos;
}
`,
      )
      .replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>
vec3 _slimeBasePos = deformSlimeSoftBodyVertex(position, objectNormal);
{
  vec3 _slimeUp = abs(objectNormal.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
  vec3 _slimeT1 = normalize(cross(_slimeUp, objectNormal));
  vec3 _slimeT2 = cross(objectNormal, _slimeT1);
  float _slimeEps = 0.015;
  vec3 _slimeP1 = deformSlimeSoftBodyVertex(position + _slimeT1 * _slimeEps, objectNormal);
  vec3 _slimeP2 = deformSlimeSoftBodyVertex(position + _slimeT2 * _slimeEps, objectNormal);
  vec3 _slimeRecalcN = cross(_slimeP1 - _slimeBasePos, _slimeP2 - _slimeBasePos);
  if (length(_slimeRecalcN) > 1e-6) {
    objectNormal = normalize(mix(objectNormal, normalize(_slimeRecalcN), 0.78));
  }
}
`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
transformed = _slimeBasePos;
`,
      );
  };
}

export interface GolemAnimParts {
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  upperBodyGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  headGroup: THREE.Group;
  chestCrystal: THREE.Mesh;
}

export interface TitanAnimParts {
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  upperBodyGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  headGroup: THREE.Group;
  coreRing: THREE.Mesh;
  heartCore: THREE.Mesh;
}

export interface SpecterAnimParts {
  cloakGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  orbitGroup: THREE.Group;
  shards: THREE.Mesh[];
  chestGem: THREE.Mesh;
}

export interface GuardianAnimParts {
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  upperBodyGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  headGroup: THREE.Group;
  core: THREE.Mesh;
}

export interface OverlordAnimParts {
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  upperBodyGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  headGroup: THREE.Group;
  capePivot: THREE.Group;
  abyssOrb: THREE.Mesh;
  core: THREE.Mesh;
}

export interface SpiderLegPart {
  pivot: THREE.Group;
  knee: THREE.Group;
  side: -1 | 1;
  index: number;
}

export interface SpiderAnimParts {
  thoraxGroup: THREE.Group;
  abdomenMesh: THREE.Mesh;
  leftMandible: THREE.Group;
  rightMandible: THREE.Group;
  legs: SpiderLegPart[];
}

export interface SentinelAnimParts {
  coreGroup: THREE.Group;
  outerRing: THREE.Group;
  innerRing: THREE.Group;
  leftBladePivot: THREE.Group;
  rightBladePivot: THREE.Group;
  eyeCore: THREE.Mesh;
}

export interface ColossusAnimParts {
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  upperBodyGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  headGroup: THREE.Group;
  furnaceCore: THREE.Mesh;
}

export interface MonarchAnimParts {
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  upperBodyGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftWingPivot: THREE.Group;
  rightWingPivot: THREE.Group;
  headGroup: THREE.Group;
  voidStar: THREE.Mesh;
  chestCore: THREE.Mesh;
}

export interface EnemyRig {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  flashMaterials: THREE.MeshStandardMaterial[];
  hpFill: THREE.Mesh;
  hpBarGroup: THREE.Group;
  orbitGroup?: THREE.Object3D;
  haloRing?: THREE.Object3D;
  slimeParts?: SlimeAnimParts;
  golemParts?: GolemAnimParts;
  titanParts?: TitanAnimParts;
  specterParts?: SpecterAnimParts;
  guardianParts?: GuardianAnimParts;
  overlordParts?: OverlordAnimParts;
  spiderParts?: SpiderAnimParts;
  sentinelParts?: SentinelAnimParts;
  colossusParts?: ColossusAnimParts;
  monarchParts?: MonarchAnimParts;
}

export function createContactShadow(
  shadowTex: THREE.Texture,
  radius: number,
): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.75,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.02;
  return mesh;
}

export function createPlayerTagSprite(
  name: string,
  platform: 'pc' | 'mobile',
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 72;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.fillRect(16, 12, 288, 48);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
  ctx.lineWidth = 2;
  ctx.strokeRect(16, 12, 288, 48);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const badge = platform === 'mobile' ? 'Celular' : 'PC';
  ctx.fillText(`${name} · ${badge}`, 160, 36);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.4, 0.54, 1);
  sprite.position.y = 3.05;
  return sprite;
}

export function createAltarArrowMesh(): THREE.Group {
  const group = new THREE.Group();

  const arrowMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.9,
    roughness: 0.2,
    metalness: 0.5,
  });

  // Haste da seta apontando para +Z local
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.44), arrowMat);
  shaft.position.set(0, 0, 0.05);

  // Ponta da seta (cone apontando para +Z)
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.36, 4), arrowMat);
  head.rotation.x = Math.PI / 2;
  head.rotation.y = Math.PI / 4;
  head.position.set(0, 0, 0.42);

  group.add(shaft, head);
  return group;
}

export function createCharacterMesh(
  character: CharacterId,
  shadowTex: THREE.Texture,
  colorOverride?: number,
): CharacterRig {
  const profile = CHARACTERS[character];
  const group = new THREE.Group();
  group.add(createContactShadow(shadowTex, 0.95));

  const auraColor =
    character === 'ariana'
      ? 0xe879f9
      : character === 'ely'
        ? 0xf43f5e
        : character === 'martins'
          ? 0xf59e0b
          : character === 'francis'
            ? 0xf97316
            : character === 'biel'
              ? 0x38bdf8
              : profile.primaryColor;

  const auraGeo = new THREE.RingGeometry(0.62, 0.78, 32);
  auraGeo.rotateX(-Math.PI / 2);
  const auraMat = new THREE.MeshBasicMaterial({
    color: auraColor,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const auraRing = new THREE.Mesh(auraGeo, auraMat);
  auraRing.position.y = 0.03;
  auraRing.visible = false;
  group.add(auraRing);

  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const primaryMat = new THREE.MeshStandardMaterial({
    color: colorOverride ?? profile.primaryColor,
    roughness: 0.84,
    metalness: 0.08,
  });

  const weaponPivot = new THREE.Group();
  bodyGroup.add(weaponPivot);

  let leftArmPivot: THREE.Group | undefined;
  let capeGroup: THREE.Group | undefined;
  let staffCrystal: THREE.Object3D | undefined;
  let staffRing: THREE.Object3D | undefined;
  let martinsParts: MartinsAnimParts | undefined;
  let elyParts: ElyAnimParts | undefined;
  let francisParts: FrancisAnimParts | undefined;
  let mixamoHeroParts: MartinsAnimParts | undefined;
  let skinnedHeroParts: ElyAnimParts | undefined;

  if (character === 'ely') {
    const modelRoot = new THREE.Group();
    bodyGroup.add(modelRoot);

    const parts: ElyAnimParts = {
      modelRoot,
      loaded: false,
      materials: [],
    };
    elyParts = parts;

    const rigPrimaryMatRef = { current: primaryMat };
    const attachTemplate = (tpl: CachedHeroGlbTemplate) => {
      const cloned = SkeletonUtils.clone(tpl.scene) as THREE.Group;
      cloned.scale.setScalar(tpl.scale);
      cloned.position.set(tpl.offsetX, tpl.offsetY, tpl.offsetZ);
      cloned.updateMatrixWorld(true);

      const deathPrepared = Boolean(group.userData.__deathOpacityPrepared);
      cloned.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.castShadow = true;
          m.receiveShadow = true;
          m.frustumCulled = false;
          if (Array.isArray(m.material)) {
            m.material = m.material.map((mat) => {
              const c = mat.clone();
              if (c instanceof THREE.MeshStandardMaterial) {
                parts.materials.push(c);
              }
              if (deathPrepared) {
                if (c.userData.__deathBaseOpacity === undefined) {
                  c.userData.__deathBaseOpacity = c.opacity;
                }
                c.transparent = true;
              }
              return c;
            });
          } else if (m.material) {
            const c = m.material.clone();
            m.material = c;
            if (c instanceof THREE.MeshStandardMaterial) {
              parts.materials.push(c);
            }
            if (deathPrepared) {
              if (c.userData.__deathBaseOpacity === undefined) {
                c.userData.__deathBaseOpacity = c.opacity;
              }
              c.transparent = true;
            }
          }
        }
      });

      modelRoot.add(cloned);
      parts.hips = captureMartinsBone(cloned, 'ElyHips');
      parts.spine = captureMartinsBone(cloned, 'ElySpine');
      parts.spine1 = captureMartinsBone(cloned, 'ElySpine1');
      parts.head = captureMartinsBone(cloned, 'ElyHead');
      parts.leftUpLeg = captureMartinsBone(cloned, 'ElyLeftUpLeg');
      parts.leftLeg = captureMartinsBone(cloned, 'ElyLeftLeg');
      parts.leftFoot = captureMartinsBone(cloned, 'ElyLeftFoot');
      parts.rightUpLeg = captureMartinsBone(cloned, 'ElyRightUpLeg');
      parts.rightLeg = captureMartinsBone(cloned, 'ElyRightLeg');
      parts.rightFoot = captureMartinsBone(cloned, 'ElyRightFoot');
      parts.leftArm = captureMartinsBone(cloned, 'ElyLeftArm');
      parts.leftForeArm = captureMartinsBone(cloned, 'ElyLeftForeArm');
      parts.rightArm = captureMartinsBone(cloned, 'ElyRightArm');
      parts.rightForeArm = captureMartinsBone(cloned, 'ElyRightForeArm');
      parts.loaded = true;
      if (parts.materials[0]) {
        rigPrimaryMatRef.current = parts.materials[0];
      }
      applyElyCombatAnimation(parts, {
        elapsed: 0,
        walkPhase: 0,
        runBlend: 0,
        turnLean: 0,
        idlePulse: 0,
        attackProgress: null,
        comboStep: 0,
      });
    };

    if (elyTemplateReady) {
      attachTemplate(elyTemplateReady);
    } else {
      void preloadElyModel()
        .then((tpl) => {
          attachTemplate(tpl);
        })
        .catch((err) => {
          console.error('Erro ao carregar Ely.glb:', err);
        });
    }

    const rigOut: CharacterRig = {
      group,
      bodyGroup,
      weaponPivot,
      leftArmPivot,
      capeGroup,
      staffCrystal,
      staffRing,
      martinsParts,
      elyParts,
      francisParts,
      auraRing,
      get primaryMat() {
        return rigPrimaryMatRef.current;
      },
      set primaryMat(v: THREE.MeshStandardMaterial) {
        rigPrimaryMatRef.current = v;
      },
    };
    return rigOut;
  } else if (character === 'martins') {
    const modelRoot = new THREE.Group();
    bodyGroup.add(modelRoot);

    const parts: MartinsAnimParts = {
      modelRoot,
      loaded: false,
      leftFingers: [],
      rightFingers: [],
      materials: [],
    };
    martinsParts = parts;

    const attachTemplate = (tpl: CachedHeroGlbTemplate) => {
      const cloned = SkeletonUtils.clone(tpl.scene) as THREE.Group;
      cloned.scale.setScalar(tpl.scale);
      cloned.position.set(tpl.offsetX, tpl.offsetY, tpl.offsetZ);
      cloned.updateMatrixWorld(true);

      const deathPrepared = Boolean(group.userData.__deathOpacityPrepared);
      cloned.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.castShadow = true;
          m.receiveShadow = true;
          m.frustumCulled = false;
          if (Array.isArray(m.material)) {
            m.material = m.material.map((mat) => {
              const c = mat.clone();
              if (c instanceof THREE.MeshStandardMaterial) {
                parts.materials.push(c);
              }
              if (deathPrepared) {
                if (c.userData.__deathBaseOpacity === undefined) {
                  c.userData.__deathBaseOpacity = c.opacity;
                }
                c.transparent = true;
              }
              return c;
            });
          } else if (m.material) {
            const c = m.material.clone();
            m.material = c;
            if (c instanceof THREE.MeshStandardMaterial) {
              parts.materials.push(c);
            }
            if (deathPrepared) {
              if (c.userData.__deathBaseOpacity === undefined) {
                c.userData.__deathBaseOpacity = c.opacity;
              }
              c.transparent = true;
            }
          }
        }
      });

      modelRoot.add(cloned);
      parts.hips = captureMartinsBone(cloned, 'Hips');
      parts.spine = captureMartinsBone(cloned, 'Spine');
      parts.spine1 = captureMartinsBone(cloned, 'Spine1');
      parts.spine2 = captureMartinsBone(cloned, 'Spine2');
      parts.neck = captureMartinsBone(cloned, 'Neck');
      parts.head = captureMartinsBone(cloned, 'Head');
      parts.leftUpLeg = captureMartinsBone(cloned, 'LeftUpLeg');
      parts.leftLeg = captureMartinsBone(cloned, 'LeftLeg');
      parts.leftFoot = captureMartinsBone(cloned, 'LeftFoot');
      parts.leftToeBase = captureMartinsBone(cloned, 'LeftToeBase');
      parts.rightUpLeg = captureMartinsBone(cloned, 'RightUpLeg');
      parts.rightLeg = captureMartinsBone(cloned, 'RightLeg');
      parts.rightFoot = captureMartinsBone(cloned, 'RightFoot');
      parts.rightToeBase = captureMartinsBone(cloned, 'RightToeBase');
      parts.leftShoulder = captureMartinsBone(cloned, 'LeftShoulder');
      parts.leftArm = captureMartinsBone(cloned, 'LeftArm');
      parts.leftForeArm = captureMartinsBone(cloned, 'LeftForeArm');
      parts.leftHand = captureMartinsBone(cloned, 'LeftHand');
      parts.rightShoulder = captureMartinsBone(cloned, 'RightShoulder');
      parts.rightArm = captureMartinsBone(cloned, 'RightArm');
      parts.rightForeArm = captureMartinsBone(cloned, 'RightForeArm');
      parts.rightHand = captureMartinsBone(cloned, 'RightHand');
      parts.leftFingers = captureMartinsFingers(cloned, 'Left');
      parts.rightFingers = captureMartinsFingers(cloned, 'Right');
      parts.loaded = true;

      if (parts.materials[0]) {
        rigPrimaryMatRef.current = parts.materials[0];
      }

      // Posição inicial imediata de combate (sem T-pose no primeiro frame)
      applyMartinsCombatAnimation(parts, {
        elapsed: 0,
        walkPhase: 0,
        runBlend: 0,
        turnLean: 0,
        boxerIdlePulse: 0,
        attackProgress: null,
        comboStep: 0,
      });
    };

    const rigPrimaryMatRef = { current: primaryMat };
    if (martinsTemplateReady) {
      attachTemplate(martinsTemplateReady);
    } else {
      void preloadMartinsModel()
        .then((tpl) => {
          attachTemplate(tpl);
        })
        .catch((err) => {
          console.error('Erro ao carregar Martins.glb:', err);
        });
    }

    const martinsRodaGroup = createMartinsRodaCircleMesh(3.8);
    martinsRodaGroup.visible = false;
    group.add(martinsRodaGroup);
    const martinsGuardMesh = createMartinsGuardShieldMesh();
    martinsGuardMesh.visible = false;
    group.add(martinsGuardMesh);

    const rigOut: CharacterRig = {
      group,
      bodyGroup,
      weaponPivot,
      leftArmPivot,
      capeGroup,
      staffCrystal,
      staffRing,
      martinsParts,
      elyParts,
      francisParts,
      auraRing,
      martinsRodaGroup,
      martinsGuardMesh,
      get primaryMat() {
        return rigPrimaryMatRef.current;
      },
      set primaryMat(v: THREE.MeshStandardMaterial) {
        rigPrimaryMatRef.current = v;
      },
    };
    return rigOut;
  } else if (character === 'francis') {
    const modelRoot = new THREE.Group();
    bodyGroup.add(modelRoot);

    const parts: FrancisAnimParts = {
      modelRoot,
      loaded: false,
      leftFingers: [],
      rightFingers: [],
      bodyMaterials: [],
      materials: [],
    };
    francisParts = parts;

    const rigPrimaryMatRef = { current: primaryMat };
    const attachTemplate = (tpl: CachedHeroGlbTemplate) => {
      const cloned = SkeletonUtils.clone(tpl.scene) as THREE.Group;
      cloned.scale.setScalar(tpl.scale);
      cloned.position.set(tpl.offsetX, tpl.offsetY, tpl.offsetZ);
      cloned.updateMatrixWorld(true);

      const deathPrepared = Boolean(group.userData.__deathOpacityPrepared);
      cloned.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.castShadow = true;
          m.receiveShadow = true;
          m.frustumCulled = false;
          if (Array.isArray(m.material)) {
            m.material = m.material.map((mat) => {
              const c = mat.clone();
              if (c instanceof THREE.MeshStandardMaterial) {
                parts.materials.push(c);
                parts.bodyMaterials?.push(c);
              }
              if (deathPrepared) {
                if (c.userData.__deathBaseOpacity === undefined) {
                  c.userData.__deathBaseOpacity = c.opacity;
                }
                c.transparent = true;
              }
              return c;
            });
          } else if (m.material) {
            const c = m.material.clone();
            m.material = c;
            if (c instanceof THREE.MeshStandardMaterial) {
              parts.materials.push(c);
              parts.bodyMaterials?.push(c);
            }
            if (deathPrepared) {
              if (c.userData.__deathBaseOpacity === undefined) {
                c.userData.__deathBaseOpacity = c.opacity;
              }
              c.transparent = true;
            }
          }
        }
      });

      modelRoot.add(cloned);
      parts.hips = captureMartinsBone(cloned, 'Hips');
      parts.spine = captureMartinsBone(cloned, 'Spine');
      parts.spine1 = captureMartinsBone(cloned, 'Spine1');
      parts.spine2 = captureMartinsBone(cloned, 'Spine2');
      parts.neck = captureMartinsBone(cloned, 'Neck');
      parts.head = captureMartinsBone(cloned, 'Head');
      parts.leftUpLeg = captureMartinsBone(cloned, 'LeftUpLeg');
      parts.leftLeg = captureMartinsBone(cloned, 'LeftLeg');
      parts.leftFoot = captureMartinsBone(cloned, 'LeftFoot');
      parts.leftToeBase = captureMartinsBone(cloned, 'LeftToeBase');
      parts.rightUpLeg = captureMartinsBone(cloned, 'RightUpLeg');
      parts.rightLeg = captureMartinsBone(cloned, 'RightLeg');
      parts.rightFoot = captureMartinsBone(cloned, 'RightFoot');
      parts.rightToeBase = captureMartinsBone(cloned, 'RightToeBase');
      parts.leftShoulder = captureMartinsBone(cloned, 'LeftShoulder');
      parts.leftArm = captureMartinsBone(cloned, 'LeftArm');
      parts.leftForeArm = captureMartinsBone(cloned, 'LeftForeArm');
      parts.leftHand = captureMartinsBone(cloned, 'LeftHand');
      parts.rightShoulder = captureMartinsBone(cloned, 'RightShoulder');
      parts.rightArm = captureMartinsBone(cloned, 'RightArm');
      parts.rightForeArm = captureMartinsBone(cloned, 'RightForeArm');
      parts.rightHand = captureMartinsBone(cloned, 'RightHand');
      parts.leftFingers = captureMartinsFingers(cloned, 'Left');
      parts.rightFingers = captureMartinsFingers(cloned, 'Right');

      const registerWeaponOpacity = (rootObj: THREE.Object3D, collectMat = true) => {
        rootObj.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const hm = obj as THREE.Mesh;
            hm.castShadow = true;
            hm.receiveShadow = true;
            const mats = Array.isArray(hm.material) ? hm.material : [hm.material];
            for (const mat of mats) {
              if (collectMat && mat instanceof THREE.MeshStandardMaterial) {
                parts.materials.push(mat);
              }
              if (deathPrepared && mat) {
                if (mat.userData.__deathBaseOpacity === undefined) {
                  mat.userData.__deathBaseOpacity = mat.opacity;
                }
                mat.transparent = true;
              }
            }
          }
        });
      };

      if (parts.rightHand) {
        const { hammer, runeMats } = createFrancisHammerMesh();
        for (const rm of runeMats) {
          rm.userData.__francisRuneMat = true;
        }
        // Alinha o cabo ao eixo de pegada da mão direita (+X local da RightHand)
        hammer.position.set(0.02, 0.038, 0.0);
        hammer.rotation.set(0, 0, -Math.PI / 2);
        hammer.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const hm = obj as THREE.Mesh;
            hm.castShadow = true;
            hm.receiveShadow = true;
            const mats = Array.isArray(hm.material) ? hm.material : [hm.material];
            for (const mat of mats) {
              if (
                mat instanceof THREE.MeshStandardMaterial &&
                !mat.userData.__francisRuneMat
              ) {
                parts.materials.push(mat);
              }
              if (deathPrepared && mat) {
                if (mat.userData.__deathBaseOpacity === undefined) {
                  mat.userData.__deathBaseOpacity = mat.opacity;
                }
                mat.transparent = true;
              }
            }
          }
        });
        parts.rightHand.bone.add(hammer);
        parts.hammerGroup = hammer;
        parts.hammerRuneMats = runeMats;

        // Martelo caído no chão (visível apenas quando Suprimido)
        const dropped = createFrancisHammerMesh();
        dropped.hammer.scale.setScalar(tpl.scale);
        dropped.hammer.position.set(0.56, 0.12, 0.28);
        dropped.hammer.rotation.set(Math.PI * 0.48, 0.42, 0.22);
        dropped.hammer.visible = false;
        for (const rm of dropped.runeMats) {
          rm.emissiveIntensity = 0;
        }
        registerWeaponOpacity(dropped.hammer, false);
        modelRoot.add(dropped.hammer);
        parts.droppedHammer = dropped.hammer;
      }

      // Placas de pedra com rachaduras douradas para W — Pele da Montanha
      const armorStoneMat = new THREE.MeshStandardMaterial({
        color: 0x57534e,
        roughness: 0.92,
        metalness: 0.12,
        flatShading: true,
      });
      const armorCrackMat = new THREE.MeshStandardMaterial({
        color: 0xfde68a,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.6,
        roughness: 0.25,
        metalness: 0.15,
      });
      parts.mountainCrackMat = armorCrackMat;
      parts.mountainArmorPlates = [];
      const attachStonePlate = (
        boneHandle: MartinsBoneHandle | undefined,
        sx: number,
        sy: number,
        sz: number,
        px: number,
        py: number,
        pz: number,
        rx = 0,
        ry = 0,
        rz = 0,
      ) => {
        if (!boneHandle) return;
        const plate = new THREE.Group();
        const slab = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), armorStoneMat);
        const crack = new THREE.Mesh(
          new THREE.BoxGeometry(sx * 0.88, sy * 0.22, sz * 1.06),
          armorCrackMat,
        );
        crack.rotation.z = 0.28;
        plate.add(slab, crack);
        plate.position.set(px, py, pz);
        plate.rotation.set(rx, ry, rz);
        plate.visible = false;
        registerWeaponOpacity(plate, false);
        boneHandle.bone.add(plate);
        parts.mountainArmorPlates!.push(plate);
      };
      attachStonePlate(parts.spine2, 0.34, 0.2, 0.26, 0, 0.04, 0.02);
      attachStonePlate(parts.leftArm, 0.16, 0.13, 0.16, -0.02, 0.02, 0, 0, 0, 0.2);
      attachStonePlate(parts.rightArm, 0.16, 0.13, 0.16, 0.02, 0.02, 0, 0, 0, -0.2);
      attachStonePlate(parts.leftForeArm, 0.13, 0.16, 0.14, 0, 0.08, 0);
      attachStonePlate(parts.rightForeArm, 0.13, 0.16, 0.14, 0, 0.08, 0);

      parts.loaded = true;

      if (parts.materials[0]) {
        rigPrimaryMatRef.current = parts.materials[0];
      }

      // Posição inicial imediata de combate (sem T-pose no primeiro frame)
      applyFrancisCombatAnimation(parts, {
        elapsed: 0,
        walkPhase: 0,
        runBlend: 0,
        turnLean: 0,
        breathPulse: 0,
        attackProgress: null,
        comboStep: 0,
      });
    };

    if (francisTemplateReady) {
      attachTemplate(francisTemplateReady);
    } else {
      void preloadFrancisModel()
        .then((tpl) => {
          attachTemplate(tpl);
        })
        .catch((err) => {
          console.error('Erro ao carregar Francis.glb:', err);
        });
    }

    const rigOut: CharacterRig = {
      group,
      bodyGroup,
      weaponPivot,
      leftArmPivot,
      capeGroup,
      staffCrystal,
      staffRing,
      martinsParts,
      elyParts,
      francisParts,
      auraRing,
      get primaryMat() {
        return rigPrimaryMatRef.current;
      },
      set primaryMat(v: THREE.MeshStandardMaterial) {
        rigPrimaryMatRef.current = v;
      },
    };
    return rigOut;
  } else if (
    character === 'biel' ||
    character === 'ariana' ||
    character === 'anchie' ||
    character === 'baldur' ||
    character === 'harley' ||
    character === 'taiga' ||
    character === 'theo'
  ) {
    const modelRoot = new THREE.Group();
    bodyGroup.add(modelRoot);

    const parts: MartinsAnimParts = {
      modelRoot,
      loaded: false,
      leftFingers: [],
      rightFingers: [],
      materials: [],
    };
    mixamoHeroParts = parts;

    const rigPrimaryMatRef = { current: primaryMat };
    const attachTemplate = (tpl: CachedHeroGlbTemplate) => {
      const cloned = SkeletonUtils.clone(tpl.scene) as THREE.Group;
      cloned.scale.setScalar(tpl.scale);
      cloned.position.set(tpl.offsetX, tpl.offsetY, tpl.offsetZ);
      cloned.updateMatrixWorld(true);

      const deathPrepared = Boolean(group.userData.__deathOpacityPrepared);
      cloned.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.castShadow = true;
          m.receiveShadow = true;
          m.frustumCulled = false;
          if (Array.isArray(m.material)) {
            m.material = m.material.map((mat) => {
              const c = mat.clone();
              if (c instanceof THREE.MeshStandardMaterial) {
                parts.materials.push(c);
              }
              if (deathPrepared) {
                if (c.userData.__deathBaseOpacity === undefined) {
                  c.userData.__deathBaseOpacity = c.opacity;
                }
                c.transparent = true;
              }
              return c;
            });
          } else if (m.material) {
            const c = m.material.clone();
            m.material = c;
            if (c instanceof THREE.MeshStandardMaterial) {
              parts.materials.push(c);
            }
            if (deathPrepared) {
              if (c.userData.__deathBaseOpacity === undefined) {
                c.userData.__deathBaseOpacity = c.opacity;
              }
              c.transparent = true;
            }
          }
        }
      });

      modelRoot.add(cloned);
      parts.hips = captureMartinsBone(cloned, 'Hips');
      parts.spine = captureMartinsBone(cloned, 'Spine');
      parts.spine1 = captureMartinsBone(cloned, 'Spine1');
      parts.spine2 = captureMartinsBone(cloned, 'Spine2');
      parts.neck = captureMartinsBone(cloned, 'Neck');
      parts.head = captureMartinsBone(cloned, 'Head');
      parts.leftUpLeg = captureMartinsBone(cloned, 'LeftUpLeg');
      parts.leftLeg = captureMartinsBone(cloned, 'LeftLeg');
      parts.leftFoot = captureMartinsBone(cloned, 'LeftFoot');
      parts.leftToeBase = captureMartinsBone(cloned, 'LeftToeBase');
      parts.rightUpLeg = captureMartinsBone(cloned, 'RightUpLeg');
      parts.rightLeg = captureMartinsBone(cloned, 'RightLeg');
      parts.rightFoot = captureMartinsBone(cloned, 'RightFoot');
      parts.rightToeBase = captureMartinsBone(cloned, 'RightToeBase');
      parts.leftShoulder = captureMartinsBone(cloned, 'LeftShoulder');
      parts.leftArm = captureMartinsBone(cloned, 'LeftArm');
      parts.leftForeArm = captureMartinsBone(cloned, 'LeftForeArm');
      parts.leftHand = captureMartinsBone(cloned, 'LeftHand');
      parts.rightShoulder = captureMartinsBone(cloned, 'RightShoulder');
      parts.rightArm = captureMartinsBone(cloned, 'RightArm');
      parts.rightForeArm = captureMartinsBone(cloned, 'RightForeArm');
      parts.rightHand = captureMartinsBone(cloned, 'RightHand');
      parts.leftFingers = captureMartinsFingers(cloned, 'Left');
      parts.rightFingers = captureMartinsFingers(cloned, 'Right');

      if (character === 'biel') {
        const grim = createBielGrimoireMesh();
        grim.root.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const gm = obj as THREE.Mesh;
            gm.castShadow = true;
            gm.receiveShadow = true;
            if (deathPrepared) {
              const mats = Array.isArray(gm.material) ? gm.material : [gm.material];
              for (const mat of mats) {
                if (!mat) continue;
                if (mat.userData.__deathBaseOpacity === undefined) {
                  mat.userData.__deathBaseOpacity = mat.opacity;
                }
                mat.transparent = true;
              }
            }
          }
        });
        for (const hm of grim.hullMats) {
          parts.materials.push(hm);
        }
        modelRoot.add(grim.root);
        parts.bielGrimoire = grim.root;
        parts.grimoireBookPivot = grim.bookPivot;
        parts.grimoireCoverL = grim.coverL;
        parts.grimoireCoverR = grim.coverR;
        parts.grimoireGem = grim.gem;
        parts.grimoireGlowMat = grim.glowMat;
        parts.grimoirePageMat = grim.pageMat;
        parts.grimoireFlipPages = grim.flipPages;
        parts.grimoireInkOrb = grim.inkOrb;
      }

      if (character === 'taiga') {
        parts.taigaHumanRoot = cloned;
        if (parts.rightHand) {
          const boneScaleVec = new THREE.Vector3(1, 1, 1);
          parts.rightHand.bone.getWorldScale(boneScaleVec);
          const invWs = 1 / Math.max(0.001, boneScaleVec.x);
          const { scythe, bladeMats } = createTaigaDoubleScytheMesh();
          for (const bm of bladeMats) {
            bm.userData.__taigaBladeMat = true;
          }
          scythe.scale.setScalar(invWs);
          scythe.position.set(0.025 * invWs, 0.036 * invWs, 0);
          scythe.rotation.set(0, 0, -Math.PI / 2);
          scythe.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              const sm = obj as THREE.Mesh;
              sm.castShadow = true;
              sm.receiveShadow = true;
              const mats = Array.isArray(sm.material) ? sm.material : [sm.material];
              for (const mat of mats) {
                if (
                  mat instanceof THREE.MeshStandardMaterial &&
                  !mat.userData.__taigaBladeMat
                ) {
                  parts.materials.push(mat);
                }
                if (deathPrepared && mat) {
                  if (mat.userData.__deathBaseOpacity === undefined) {
                    mat.userData.__deathBaseOpacity = mat.opacity;
                  }
                  mat.transparent = true;
                }
              }
            }
          });
          parts.rightHand.bone.add(scythe);
          parts.taigaScytheGroup = scythe;
          parts.taigaScytheBladeMats = bladeMats;
        }

        const guardMat = new THREE.MeshBasicMaterial({
          color: 0xfde047,
          transparent: true,
          opacity: 0.3,
          side: THREE.DoubleSide,
          depthWrite: false,
          wireframe: false,
        });
        const guardDome = new THREE.Mesh(
          new THREE.SphereGeometry(1.12, 18, 14),
          guardMat,
        );
        guardDome.position.y = 1.02;
        guardDome.visible = false;
        if (deathPrepared) {
          guardMat.userData.__deathBaseOpacity = guardMat.opacity;
        }
        modelRoot.add(guardDome);
        parts.taigaGuardDome = guardDome;

        const attachTigreTemplate = (tigreTpl: CachedHeroGlbTemplate) => {
          if (parts.taigaTiger) return;
          const tigerRoot = new THREE.Group();
          tigerRoot.name = 'TaigaTigerForm';
          tigerRoot.visible = false;

          const tigreModel = SkeletonUtils.clone(tigreTpl.scene) as THREE.Group;
          tigreModel.scale.setScalar(tigreTpl.scale);
          tigreModel.position.set(tigreTpl.offsetX, tigreTpl.offsetY, tigreTpl.offsetZ);
          tigreModel.updateMatrixWorld(true);

          tigreModel.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              const tm = obj as THREE.Mesh;
              tm.castShadow = true;
              tm.receiveShadow = true;
              tm.frustumCulled = false;
              const srcMats = Array.isArray(tm.material) ? tm.material : [tm.material];
              const clonedMats = srcMats.map((mat) => {
                const c = mat.clone();
                if (c instanceof THREE.MeshStandardMaterial) {
                  parts.materials.push(c);
                }
                if (deathPrepared && c) {
                  if (c.userData.__deathBaseOpacity === undefined) {
                    c.userData.__deathBaseOpacity = c.opacity;
                  }
                  c.transparent = true;
                }
                return c;
              });
              tm.material = Array.isArray(tm.material) ? clonedMats : clonedMats[0];
            }
          });

          const tigerAuraRing = new THREE.Mesh(
            new THREE.RingGeometry(0.75, 0.96, 32),
            new THREE.MeshBasicMaterial({
              color: 0xf59e0b,
              transparent: true,
              opacity: 0.46,
              side: THREE.DoubleSide,
              depthWrite: false,
            }),
          );
          tigerAuraRing.rotation.x = -Math.PI / 2;
          tigerAuraRing.position.y = 0.04;

          tigerRoot.add(tigreModel, tigerAuraRing);
          modelRoot.add(tigerRoot);

          const s = tigreTpl.scale;
          parts.taigaTiger = {
            root: tigerRoot,
            model: tigreModel,
            pelvis: tigreModel.getObjectByName('TigrePelvis') as THREE.Bone | undefined,
            spine: tigreModel.getObjectByName('TigreSpine') as THREE.Bone | undefined,
            chest: tigreModel.getObjectByName('TigreChest') as THREE.Bone | undefined,
            neck: tigreModel.getObjectByName('TigreNeck') as THREE.Bone | undefined,
            head: tigreModel.getObjectByName('TigreHead') as THREE.Bone | undefined,
            earL: tigreModel.getObjectByName('TigreEarL') as THREE.Bone | undefined,
            earR: tigreModel.getObjectByName('TigreEarR') as THREE.Bone | undefined,
            tailBase: tigreModel.getObjectByName('TigreTailBase') as THREE.Bone | undefined,
            tailMid: tigreModel.getObjectByName('TigreTailMid') as THREE.Bone | undefined,
            tailTip: tigreModel.getObjectByName('TigreTailTip') as THREE.Bone | undefined,
            shoulderL: tigreModel.getObjectByName('TigreShoulderL') as THREE.Bone | undefined,
            forearmL: tigreModel.getObjectByName('TigreForearmL') as THREE.Bone | undefined,
            pawFL: tigreModel.getObjectByName('TigrePawFL') as THREE.Bone | undefined,
            shoulderR: tigreModel.getObjectByName('TigreShoulderR') as THREE.Bone | undefined,
            forearmR: tigreModel.getObjectByName('TigreForearmR') as THREE.Bone | undefined,
            pawFR: tigreModel.getObjectByName('TigrePawFR') as THREE.Bone | undefined,
            hipL: tigreModel.getObjectByName('TigreHipL') as THREE.Bone | undefined,
            kneeL: tigreModel.getObjectByName('TigreKneeL') as THREE.Bone | undefined,
            pawBL: tigreModel.getObjectByName('TigrePawBL') as THREE.Bone | undefined,
            hipR: tigreModel.getObjectByName('TigreHipR') as THREE.Bone | undefined,
            kneeR: tigreModel.getObjectByName('TigreKneeR') as THREE.Bone | undefined,
            pawBR: tigreModel.getObjectByName('TigrePawBR') as THREE.Bone | undefined,
            soleHeights: {
              fl: 0.043 * s,
              fr: 0.043 * s,
              bl: 0.038 * s,
              br: 0.038 * s,
            },
            auraRing: tigerAuraRing,
          };
        };

        if (tigreTemplateReady) {
          attachTigreTemplate(tigreTemplateReady);
        } else {
          void preloadTigreModel()
            .then((tpl) => {
              attachTigreTemplate(tpl);
            })
            .catch((err) => {
              console.error('Erro ao carregar tigre.glb:', err);
            });
        }
      }

      parts.loaded = true;

      if (parts.materials[0]) {
        rigPrimaryMatRef.current = parts.materials[0];
      }

      applyMixamoHeroCombatAnimation(parts, character, {
        elapsed: 0,
        walkPhase: 0,
        runBlend: 0,
        turnLean: 0,
        boxerIdlePulse: 0,
        attackProgress: null,
        comboStep: 0,
      });
    };

    const ready =
      character === 'biel'
        ? bielTemplateReady
        : character === 'ariana'
          ? arianaTemplateReady
          : character === 'anchie'
            ? anchieTemplateReady
            : character === 'baldur'
              ? baldurTemplateReady
              : character === 'harley'
                ? harleyTemplateReady
                : character === 'taiga'
                  ? taigaTemplateReady
                  : theoTemplateReady;
    const loaderFn =
      character === 'biel'
        ? preloadBielModel
        : character === 'ariana'
          ? preloadArianaModel
          : character === 'anchie'
            ? preloadAnchieModel
            : character === 'baldur'
              ? preloadBaldurModel
              : character === 'harley'
                ? preloadHarleyModel
                : character === 'taiga'
                  ? preloadTaigaModel
                  : preloadTheoModel;

    if (ready) {
      attachTemplate(ready);
    } else {
      void loaderFn()
        .then((tpl) => {
          attachTemplate(tpl);
        })
        .catch((err) => {
          console.error(`Erro ao carregar ${character}:`, err);
        });
    }

    const rigOut: CharacterRig = {
      group,
      bodyGroup,
      weaponPivot,
      leftArmPivot,
      capeGroup,
      staffCrystal,
      staffRing,
      martinsParts,
      elyParts,
      francisParts,
      mixamoHeroParts,
      skinnedHeroParts,
      auraRing,
      get primaryMat() {
        return rigPrimaryMatRef.current;
      },
      set primaryMat(v: THREE.MeshStandardMaterial) {
        rigPrimaryMatRef.current = v;
      },
    };
    return rigOut;
  } else if (character === 'sandra' || character === 'teka') {
    const modelRoot = new THREE.Group();
    bodyGroup.add(modelRoot);

    const parts: ElyAnimParts = {
      modelRoot,
      loaded: false,
      materials: [],
    };
    skinnedHeroParts = parts;

    const rigPrimaryMatRef = { current: primaryMat };
    const attachTemplate = (tpl: CachedHeroGlbTemplate) => {
      const cloned = SkeletonUtils.clone(tpl.scene) as THREE.Group;
      cloned.scale.setScalar(tpl.scale);
      cloned.position.set(tpl.offsetX, tpl.offsetY, tpl.offsetZ);
      cloned.updateMatrixWorld(true);

      const deathPrepared = Boolean(group.userData.__deathOpacityPrepared);
      cloned.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.castShadow = true;
          m.receiveShadow = true;
          m.frustumCulled = false;
          if (Array.isArray(m.material)) {
            m.material = m.material.map((mat) => {
              const c = mat.clone();
              if (c instanceof THREE.MeshStandardMaterial) {
                parts.materials.push(c);
              }
              if (deathPrepared) {
                if (c.userData.__deathBaseOpacity === undefined) {
                  c.userData.__deathBaseOpacity = c.opacity;
                }
                c.transparent = true;
              }
              return c;
            });
          } else if (m.material) {
            const c = m.material.clone();
            m.material = c;
            if (c instanceof THREE.MeshStandardMaterial) {
              parts.materials.push(c);
            }
            if (deathPrepared) {
              if (c.userData.__deathBaseOpacity === undefined) {
                c.userData.__deathBaseOpacity = c.opacity;
              }
              c.transparent = true;
            }
          }
        }
      });

      modelRoot.add(cloned);
      parts.hips = captureMartinsBone(cloned, 'ElyHips');
      parts.spine = captureMartinsBone(cloned, 'ElySpine');
      parts.spine1 = captureMartinsBone(cloned, 'ElySpine1');
      parts.head = captureMartinsBone(cloned, 'ElyHead');
      parts.leftUpLeg = captureMartinsBone(cloned, 'ElyLeftUpLeg');
      parts.leftLeg = captureMartinsBone(cloned, 'ElyLeftLeg');
      parts.leftFoot = captureMartinsBone(cloned, 'ElyLeftFoot');
      parts.rightUpLeg = captureMartinsBone(cloned, 'ElyRightUpLeg');
      parts.rightLeg = captureMartinsBone(cloned, 'ElyRightLeg');
      parts.rightFoot = captureMartinsBone(cloned, 'ElyRightFoot');
      parts.leftArm = captureMartinsBone(cloned, 'ElyLeftArm');
      parts.leftForeArm = captureMartinsBone(cloned, 'ElyLeftForeArm');
      parts.rightArm = captureMartinsBone(cloned, 'ElyRightArm');
      parts.rightForeArm = captureMartinsBone(cloned, 'ElyRightForeArm');
      parts.loaded = true;
      if (parts.materials[0]) {
        rigPrimaryMatRef.current = parts.materials[0];
      }
      applySkinnedHeroCombatAnimation(parts, character, {
        elapsed: 0,
        walkPhase: 0,
        runBlend: 0,
        turnLean: 0,
        idlePulse: 0,
        attackProgress: null,
        comboStep: 0,
      });
    };

    const ready =
      character === 'sandra' ? sandraTemplateReady : tekaTemplateReady;
    const loaderFn =
      character === 'sandra' ? preloadSandraModel : preloadTekaModel;

    if (ready) {
      attachTemplate(ready);
    } else {
      void loaderFn()
        .then((tpl) => {
          attachTemplate(tpl);
        })
        .catch((err) => {
          console.error(`Erro ao carregar ${character}:`, err);
        });
    }

    const rigOut: CharacterRig = {
      group,
      bodyGroup,
      weaponPivot,
      leftArmPivot,
      capeGroup,
      staffCrystal,
      staffRing,
      martinsParts,
      elyParts,
      francisParts,
      mixamoHeroParts,
      skinnedHeroParts,
      auraRing,
      get primaryMat() {
        return rigPrimaryMatRef.current;
      },
      set primaryMat(v: THREE.MeshStandardMaterial) {
        rigPrimaryMatRef.current = v;
      },
    };
    return rigOut;
  }

  return {
    group,
    bodyGroup,
    weaponPivot,
    leftArmPivot,
    capeGroup,
    staffCrystal,
    staffRing,
    martinsParts,
    elyParts,
    francisParts,
    mixamoHeroParts,
    skinnedHeroParts,
    auraRing,
    primaryMat,
  };
}

export function applyFrancisColossusCombatAnimation(
  ep: ElyAnimParts,
  params: {
    elapsed: number;
    walkPhase: number;
    runBlend: number;
    turnLean: number;
    attackProgress: number | null;
    comboStep: number;
    skillKind?: BielSkillId | null;
    skillProgress?: number | null;
    fortalezaActive?: boolean;
    hurtIntensity?: number;
    awakenProgress?: number | null;
    colossusStateOverride?: FrancisAnimationShowcaseId | null;
  },
): void {
  if (!ep.loaded) return;
  const {
    elapsed,
    walkPhase,
    runBlend,
    turnLean,
    attackProgress,
    comboStep,
    skillKind = null,
    skillProgress = null,
    fortalezaActive = false,
    hurtIntensity = 0,
    awakenProgress = null,
    colossusStateOverride = null,
  } = params;

  const effectiveRunBlend =
    colossusStateOverride === 'col_correr'
      ? 1
      : colossusStateOverride === 'col_caminhar'
        ? 0.55
        : runBlend;
  const idleFactor = Math.max(0, 1 - Math.min(1, effectiveRunBlend * 1.25));
  const heavyBreath = Math.sin(elapsed * 1.25);

  const rGait = sampleMartinsWalkLeg(walkPhase);
  const lGait = sampleMartinsWalkLeg(walkPhase + Math.PI);
  const phaseCos = Math.cos(walkPhase);
  const phaseSin = Math.sin(walkPhase);
  const walkComY = -0.058 * Math.cos(walkPhase * 2) - 0.028;

  let modelY = heavyBreath * 0.01 * idleFactor + walkComY * effectiveRunBlend;
  let modelZ = 0;
  let modelRotX = 0;
  let modelRotY = 0;
  let modelRotZ = 0;

  let hipPitch = 0.04 * idleFactor + 0.1 * effectiveRunBlend;
  let hipYaw = (-0.05 + heavyBreath * 0.015) * idleFactor + 0.07 * phaseCos * effectiveRunBlend;
  let hipRoll = -0.04 * phaseSin * effectiveRunBlend + turnLean * 0.32;

  let leftHipX = -0.08 * idleFactor + lGait.hipX * effectiveRunBlend;
  let leftHipY = 0.08 * idleFactor;
  let leftHipZ = -0.04 * idleFactor;
  let rightHipX = 0.08 * idleFactor + rGait.hipX * effectiveRunBlend;
  let rightHipY = -0.08 * idleFactor;
  let rightHipZ = 0.04 * idleFactor;

  let leftKneeX = 0.18 * idleFactor + lGait.kneeX * effectiveRunBlend;
  let rightKneeX = 0.16 * idleFactor + rGait.kneeX * effectiveRunBlend;
  let leftFootX = -0.1 * idleFactor + lGait.footX * effectiveRunBlend;
  let rightFootX = -0.1 * idleFactor + rGait.footX * effectiveRunBlend;

  // Criatura antiga e quase sem emoção: cabeça permanece firme
  let spinePitch = 0.06 * idleFactor + (effectiveRunBlend > 0.65 ? 0.26 : 0.12) * effectiveRunBlend;
  let spineYaw = 0.05 * idleFactor - 0.08 * phaseCos * effectiveRunBlend;
  let spineRoll = 0.035 * phaseSin * effectiveRunBlend + turnLean * 0.42;
  let headPitch = -0.03;
  let headYaw = 0;
  let headRoll = 0;

  let lArmX = -0.04 * idleFactor + (-0.34 * phaseCos + 0.02) * effectiveRunBlend;
  let lArmY = (-0.18 + heavyBreath * 0.015) * idleFactor;
  let lArmZ = -1.04 * idleFactor - 1.1 * effectiveRunBlend;
  let lForeArmX = 0.2;
  let lForeArmY = -0.52 * idleFactor - (0.42 + 0.14 * phaseCos) * effectiveRunBlend;
  let lForeArmZ = 0.1;

  let rArmX = -0.04 * idleFactor + (0.34 * phaseCos + 0.02) * effectiveRunBlend;
  let rArmY = (0.18 - heavyBreath * 0.015) * idleFactor;
  let rArmZ = 1.04 * idleFactor + 1.1 * effectiveRunBlend;
  let rForeArmX = 0.2;
  let rForeArmY = 0.52 * idleFactor + (0.42 - 0.14 * phaseCos) * effectiveRunBlend;
  let rForeArmZ = -0.1;

  let eyeGlow = 2.4;
  let fortressClose = fortalezaActive ? 1 : 0;
  let runeCrackGlow = fortalezaActive ? 2.4 : 1.15;

  if (awakenProgress !== null && awakenProgress >= 0 && awakenProgress < 1) {
    // Sequência do Despertar: braços gigantes emergem primeiro -> tronco e cabeça se formam -> olhos dourados acendem
    const a = awakenProgress;
    if (a < 0.42) {
      const t = Math.sin(((a / 0.42) * Math.PI) / 2);
      modelY = THREE.MathUtils.lerp(-2.35, -1.25, t);
      lArmY = 0.15;
      lArmZ = THREE.MathUtils.lerp(1.18, 0.72, t);
      lForeArmY = -0.22;
      rArmY = -0.15;
      rArmZ = THREE.MathUtils.lerp(-1.18, -0.72, t);
      rForeArmY = 0.22;
      headPitch = 0.28;
      eyeGlow = 0;
      runeCrackGlow = 1.6 + t * 1.4;
    } else if (a < 0.78) {
      const t = 1 - Math.pow(1 - (a - 0.42) / 0.36, 2);
      modelY = THREE.MathUtils.lerp(-1.25, 0, t);
      spinePitch = THREE.MathUtils.lerp(0.28, 0.06, t);
      lArmZ = THREE.MathUtils.lerp(0.72, -1.04, t);
      lForeArmY = THREE.MathUtils.lerp(-0.22, -0.52, t);
      rArmZ = THREE.MathUtils.lerp(-0.72, 1.04, t);
      rForeArmY = THREE.MathUtils.lerp(0.22, 0.52, t);
      headPitch = THREE.MathUtils.lerp(0.28, -0.08, t);
      eyeGlow = Math.max(0, (t - 0.5) * 2) * 1.4;
      runeCrackGlow = 2.6;
    } else {
      const t = (a - 0.78) / 0.22;
      const flare = Math.sin(t * Math.PI);
      modelY = 0.02 * flare;
      headPitch = THREE.MathUtils.lerp(-0.08, -0.14, flare);
      eyeGlow = 2.4 + flare * 3.8;
      runeCrackGlow = 2.4 + flare * 1.6;
    }
  } else if (colossusStateOverride === 'col_atordoado') {
    const sway = Math.sin(elapsed * 2.4);
    const flicker = Math.sin(elapsed * 29) * Math.cos(elapsed * 17);
    modelY = -0.04;
    spinePitch = -0.12 + sway * 0.06;
    spineRoll = sway * 0.08;
    headPitch = -0.16;
    headYaw = sway * 0.36;
    headRoll = Math.cos(elapsed * 3.2) * 0.24;
    lArmZ = -1.16;
    rArmZ = 1.16;
    eyeGlow = flicker > -0.15 ? 3.8 : 0.1;
    runeCrackGlow = 0.65;
  } else if (colossusStateOverride === 'col_enraizado') {
    const tug = Math.pow(Math.abs(Math.sin(elapsed * 1.6)), 1.5);
    const side = Math.sin(elapsed * 1.6) >= 0 ? 1 : -1;
    spinePitch = 0.14 * tug;
    spineYaw = side * 0.18 * tug;
    leftHipX = side > 0 ? -0.22 * tug : -0.08;
    leftKneeX = side > 0 ? 0.38 * tug : 0.18;
    rightHipX = side < 0 ? -0.22 * tug : 0.08;
    rightKneeX = side < 0 ? 0.38 * tug : 0.18;
    eyeGlow = 2.1;
  } else if (colossusStateOverride === 'col_suprimido') {
    modelY = -0.04;
    spinePitch = 0.18;
    headPitch = 0.26;
    lArmZ = -1.24;
    lForeArmY = -0.22;
    rArmZ = 1.24;
    rForeArmY = 0.22;
    eyeGlow = 0;
    runeCrackGlow = 0.08;
  } else if (colossusStateOverride === 'col_morte') {
    const p = Math.min(1, (elapsed % 2.4) / 2.0);
    if (p < 0.35) {
      const t = p / 0.35;
      modelY = -0.14 * t;
      spinePitch = 0.18 * t;
      headPitch = 0.22 * t;
      eyeGlow = THREE.MathUtils.lerp(2.4, 0.8, t);
      runeCrackGlow = THREE.MathUtils.lerp(1.2, 0.35, t);
    } else {
      const fall = Math.pow((p - 0.35) / 0.65, 1.7);
      modelY = THREE.MathUtils.lerp(-0.14, -0.78, fall);
      modelRotX = THREE.MathUtils.lerp(0, 1.28, fall);
      modelRotZ = 0.12 * fall;
      lArmZ = THREE.MathUtils.lerp(-1.04, -0.35, fall);
      rArmZ = THREE.MathUtils.lerp(1.04, 0.35, fall);
      eyeGlow = Math.max(0, 0.8 * (1 - fall * 1.4));
      runeCrackGlow = Math.max(0, 0.35 * (1 - fall * 1.3));
    }
  } else if (fortalezaActive && skillProgress === null && attackProgress === null) {
    // Fortaleza Viva (W): cruza os braços defensivamente e fecha as placas de pedra no corpo
    modelY -= 0.08;
    spinePitch = 0.14;
    leftKneeX = Math.max(leftKneeX, 0.36);
    rightKneeX = Math.max(rightKneeX, 0.34);
    lArmY = -0.92;
    lArmZ = -0.4;
    lForeArmY = -1.46;
    rArmY = 0.92;
    rArmZ = 0.4;
    rForeArmY = 1.46;
    fortressClose = 1;
    runeCrackGlow = 2.6 + Math.sin(elapsed * 4.2) * 0.7;
    eyeGlow = 3.2;
  }

  if (skillProgress !== null && skillKind !== null) {
    const p = Math.min(1, Math.max(0, skillProgress));
    if (skillKind === 'bolaDeFogo') {
      // Punho da Ruína (Q): ergue os dois braços juntos e golpeia o chão ao mesmo tempo
      if (p < 0.38) {
        const lift = Math.sin(((p / 0.38) * Math.PI) / 2);
        modelY += 0.14 * lift;
        spinePitch = THREE.MathUtils.lerp(spinePitch, -0.32, lift);
        rArmY = THREE.MathUtils.lerp(rArmY, 0.24, lift);
        rArmZ = THREE.MathUtils.lerp(rArmZ, -1.32, lift);
        rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.26, lift);
        lArmY = THREE.MathUtils.lerp(lArmY, -0.24, lift);
        lArmZ = THREE.MathUtils.lerp(lArmZ, 1.32, lift);
        lForeArmY = THREE.MathUtils.lerp(lForeArmY, -0.26, lift);
        eyeGlow = 3.8;
      } else if (p < 0.72) {
        const smash = Math.pow((p - 0.38) / 0.34, 1.65);
        modelY = THREE.MathUtils.lerp(0.14, -0.24, smash);
        modelZ += 0.2 * smash;
        spinePitch = THREE.MathUtils.lerp(-0.32, 0.58, smash);
        rArmY = THREE.MathUtils.lerp(0.24, 0.94, smash);
        rArmZ = THREE.MathUtils.lerp(-1.32, 0.62, smash);
        lArmY = THREE.MathUtils.lerp(-0.24, -0.94, smash);
        lArmZ = THREE.MathUtils.lerp(1.32, -0.62, smash);
        runeCrackGlow = 3.4;
      } else {
        const rec = 1 - (p - 0.72) / 0.28;
        modelY -= 0.24 * rec;
        spinePitch = THREE.MathUtils.lerp(spinePitch, 0.58, rec);
        rArmY = THREE.MathUtils.lerp(rArmY, 0.94, rec);
        rArmZ = THREE.MathUtils.lerp(rArmZ, 0.62, rec);
        lArmY = THREE.MathUtils.lerp(lArmY, -0.94, rec);
        lArmZ = THREE.MathUtils.lerp(lArmZ, -0.62, rec);
      }
    } else if (skillKind === 'estacaDeGelo') {
      // Fortaleza Viva (W): cruza os braços e fecha as placas de pedra no corpo
      const brace = Math.sin(Math.min(1, p * 1.4) * Math.PI * 0.5);
      modelY -= 0.12 * brace;
      spinePitch = THREE.MathUtils.lerp(spinePitch, 0.16, brace);
      lArmY = THREE.MathUtils.lerp(lArmY, -0.95, brace);
      lArmZ = THREE.MathUtils.lerp(lArmZ, -0.38, brace);
      lForeArmY = THREE.MathUtils.lerp(lForeArmY, -1.48, brace);
      rArmY = THREE.MathUtils.lerp(rArmY, 0.95, brace);
      rArmZ = THREE.MathUtils.lerp(rArmZ, 0.38, brace);
      rForeArmY = THREE.MathUtils.lerp(rForeArmY, 1.48, brace);
      fortressClose = brace;
      runeCrackGlow = 1.6 + brace * 2.2;
      eyeGlow = 3.4;
    } else if (skillKind === 'laminaDeAgua') {
      // Passos da Montanha (E): inclina o corpo e avança com passos gigantescos
      const charge = p < 0.78 ? Math.sin(((p / 0.78) * Math.PI) / 2) : 1 - (p - 0.78) / 0.22;
      const giantStep = Math.sin(p * Math.PI * 3.5);
      modelY -= 0.12 * charge + Math.abs(giantStep) * 0.08 * charge;
      modelZ += 0.22 * charge;
      spinePitch = THREE.MathUtils.lerp(spinePitch, 0.44, charge);
      hipPitch = THREE.MathUtils.lerp(hipPitch, 0.2, charge);
      leftHipX = THREE.MathUtils.lerp(leftHipX, -0.72 * giantStep, charge);
      leftKneeX = THREE.MathUtils.lerp(leftKneeX, 0.98 * Math.max(0, giantStep), charge);
      rightHipX = THREE.MathUtils.lerp(rightHipX, 0.72 * giantStep, charge);
      rightKneeX = THREE.MathUtils.lerp(rightKneeX, 0.98 * Math.max(0, -giantStep), charge);
      lArmX = THREE.MathUtils.lerp(lArmX, 0.46 * giantStep, charge);
      rArmX = THREE.MathUtils.lerp(rArmX, -0.46 * giantStep, charge);
      lArmZ = THREE.MathUtils.lerp(lArmZ, -0.92, charge);
      rArmZ = THREE.MathUtils.lerp(rArmZ, 0.92, charge);
    }
  } else if (attackProgress !== null) {
    // Ataque básico: golpe lateral amplo alternando os punhos
    const p = attackProgress;
    const sweep = p < 0.34 ? -Math.sin(((p / 0.34) * Math.PI) / 2) * 0.35 : p < 0.66 ? Math.sin(((p - 0.34) / 0.32) * (Math.PI / 2)) : 1 - Math.pow((p - 0.66) / 0.34, 0.75);
    if (comboStep % 2 === 0) {
      // Soco lateral amplo direito (de fora para dentro)
      spineYaw = THREE.MathUtils.lerp(spineYaw, 0.56, Math.max(0, sweep)) - (sweep < 0 ? 0.35 : 0);
      spinePitch = THREE.MathUtils.lerp(spinePitch, 0.22, Math.max(0, sweep));
      rArmX = THREE.MathUtils.lerp(rArmX, -0.22, Math.abs(sweep));
      rArmY = sweep < 0 ? -0.58 : THREE.MathUtils.lerp(-0.35, 1.24, sweep);
      rArmZ = THREE.MathUtils.lerp(rArmZ, 0.18, Math.abs(sweep));
      rForeArmY = THREE.MathUtils.lerp(rForeArmY, 0.24, Math.abs(sweep));
      modelZ += 0.12 * Math.max(0, sweep);
    } else {
      // Soco lateral amplo esquerdo (de fora para dentro)
      spineYaw = THREE.MathUtils.lerp(spineYaw, -0.56, Math.max(0, sweep)) + (sweep < 0 ? 0.35 : 0);
      spinePitch = THREE.MathUtils.lerp(spinePitch, 0.22, Math.max(0, sweep));
      lArmX = THREE.MathUtils.lerp(lArmX, -0.22, Math.abs(sweep));
      lArmY = sweep < 0 ? 0.58 : THREE.MathUtils.lerp(0.35, -1.24, sweep);
      lArmZ = THREE.MathUtils.lerp(lArmZ, -0.18, Math.abs(sweep));
      lForeArmY = THREE.MathUtils.lerp(lForeArmY, -0.24, Math.abs(sweep));
      modelZ += 0.12 * Math.max(0, sweep);
    }
  }

  if (hurtIntensity > 0.02) {
    spinePitch -= 0.08 * Math.min(1, hurtIntensity);
  }

  if (ep.eyeMats) {
    for (const em of ep.eyeMats) {
      em.emissiveIntensity = eyeGlow;
    }
  }
  if (ep.colossusRuneCrackMat) {
    ep.colossusRuneCrackMat.emissiveIntensity = runeCrackGlow;
  }
  if (ep.fortressPlates) {
    for (const fp of ep.fortressPlates) {
      fp.mesh.position.set(
        THREE.MathUtils.lerp(fp.openPos[0], fp.closedPos[0], fortressClose),
        THREE.MathUtils.lerp(fp.openPos[1], fp.closedPos[1], fortressClose),
        THREE.MathUtils.lerp(fp.openPos[2], fp.closedPos[2], fortressClose),
      );
      fp.mesh.rotation.set(
        THREE.MathUtils.lerp(fp.openRot[0], fp.closedRot[0], fortressClose),
        THREE.MathUtils.lerp(fp.openRot[1], fp.closedRot[1], fortressClose),
        THREE.MathUtils.lerp(fp.openRot[2], fp.closedRot[2], fortressClose),
      );
    }
  }

  ep.modelRoot.position.set(0, modelY, modelZ);
  ep.modelRoot.rotation.set(modelRotX, modelRotY, modelRotZ);
  poseMartinsBone(ep.hips, hipPitch, hipYaw, hipRoll);
  poseMartinsBone(ep.leftUpLeg, leftHipX, leftHipY, leftHipZ);
  poseMartinsBone(ep.rightUpLeg, rightHipX, rightHipY, rightHipZ);
  poseMartinsBone(ep.leftLeg, leftKneeX, 0, 0);
  poseMartinsBone(ep.rightLeg, rightKneeX, 0, 0);
  poseMartinsBone(ep.leftFoot, leftFootX, 0, 0);
  poseMartinsBone(ep.rightFoot, rightFootX, 0, 0);
  poseMartinsBone(ep.spine, spinePitch * 0.45, spineYaw * 0.45, spineRoll * 0.45);
  poseMartinsBone(ep.spine1, spinePitch * 0.55, spineYaw * 0.55, spineRoll * 0.55);
  poseMartinsBone(ep.head, headPitch, headYaw, headRoll);
  poseMartinsBone(ep.leftArm, lArmX, lArmY, lArmZ);
  poseMartinsBone(ep.leftForeArm, lForeArmX, lForeArmY, lForeArmZ);
  poseMartinsBone(ep.rightArm, rArmX, rArmY, rArmZ);
  poseMartinsBone(ep.rightForeArm, rForeArmX, rForeArmY, rForeArmZ);
}

export function createFrancisColossusMesh(
  shadowTex: THREE.Texture,
): FrancisColossusRig {
  const group = new THREE.Group();
  group.add(createContactShadow(shadowTex, 1.55));

  const auraGeo = new THREE.RingGeometry(1.15, 1.48, 36);
  auraGeo.rotateX(-Math.PI / 2);
  const auraMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const auraRing = new THREE.Mesh(auraGeo, auraMat);
  auraRing.position.y = 0.05;
  group.add(auraRing);

  const fortressDome = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.85, 1),
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      wireframe: true,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    }),
  );
  fortressDome.position.y = 1.6;
  fortressDome.visible = false;
  group.add(fortressDome);

  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);
  const modelRoot = new THREE.Group();
  bodyGroup.add(modelRoot);

  const parts: ElyAnimParts = {
    modelRoot,
    loaded: false,
    materials: [],
  };

  const attachTemplate = (tpl: CachedHeroGlbTemplate) => {
    const cloned = SkeletonUtils.clone(tpl.scene) as THREE.Group;
    cloned.scale.setScalar(tpl.scale);
    cloned.position.set(tpl.offsetX, tpl.offsetY, tpl.offsetZ);
    cloned.updateMatrixWorld(true);
    cloned.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.castShadow = true;
        m.receiveShadow = true;
        m.frustumCulled = false;
        if (Array.isArray(m.material)) {
          m.material = m.material.map((mat) => {
            const c = mat.clone();
            if (c instanceof THREE.MeshStandardMaterial) parts.materials.push(c);
            return c;
          });
        } else if (m.material) {
          const c = m.material.clone();
          m.material = c;
          if (c instanceof THREE.MeshStandardMaterial) parts.materials.push(c);
        }
      }
    });
    modelRoot.add(cloned);
    parts.hips = captureMartinsBone(cloned, 'ElyHips');
    parts.spine = captureMartinsBone(cloned, 'ElySpine');
    parts.spine1 = captureMartinsBone(cloned, 'ElySpine1');
    parts.head = captureMartinsBone(cloned, 'ElyHead');
    parts.leftUpLeg = captureMartinsBone(cloned, 'ElyLeftUpLeg');
    parts.leftLeg = captureMartinsBone(cloned, 'ElyLeftLeg');
    parts.leftFoot = captureMartinsBone(cloned, 'ElyLeftFoot');
    parts.rightUpLeg = captureMartinsBone(cloned, 'ElyRightUpLeg');
    parts.rightLeg = captureMartinsBone(cloned, 'ElyRightLeg');
    parts.rightFoot = captureMartinsBone(cloned, 'ElyRightFoot');
    parts.leftArm = captureMartinsBone(cloned, 'ElyLeftArm');
    parts.leftForeArm = captureMartinsBone(cloned, 'ElyLeftForeArm');
    parts.rightArm = captureMartinsBone(cloned, 'ElyRightArm');
    parts.rightForeArm = captureMartinsBone(cloned, 'ElyRightForeArm');

    // Olhos dourados ancestrais ligados ao osso da cabeça do Colosso
    parts.eyeMats = [];
    if (parts.head) {
      for (const side of [-1, 1] as const) {
        const eyeMat = new THREE.MeshStandardMaterial({
          color: 0xfef08a,
          emissive: 0xfbbf24,
          emissiveIntensity: 2.4,
          roughness: 0.2,
          metalness: 0.1,
        });
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.011, 0.018), eyeMat);
        eye.position.set(side * 0.025, 0.022, 0.07);
        eye.rotation.z = -side * 0.12;
        parts.head.bone.add(eye);
        parts.eyeMats.push(eyeMat);
      }
    }

    // Placas de pedra móveis do corpo (fecham completamente em W — Fortaleza Viva)
    const fortStoneMat = new THREE.MeshStandardMaterial({
      color: 0x57534e,
      roughness: 0.92,
      metalness: 0.12,
      flatShading: true,
    });
    const fortCrackMat = new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.35,
      roughness: 0.25,
      metalness: 0.15,
    });
    parts.colossusRuneCrackMat = fortCrackMat;
    parts.fortressPlates = [];
    const addFortressPlate = (
      boneHandle: MartinsBoneHandle | undefined,
      size: [number, number, number],
      openPos: [number, number, number],
      closedPos: [number, number, number],
      openRot: [number, number, number],
      closedRot: [number, number, number],
    ) => {
      if (!boneHandle) return;
      const g = new THREE.Group();
      const slab = new THREE.Mesh(new THREE.BoxGeometry(size[0], size[1], size[2]), fortStoneMat);
      const seam = new THREE.Mesh(
        new THREE.BoxGeometry(size[0] * 0.85, size[1] * 0.2, size[2] * 1.08),
        fortCrackMat,
      );
      g.add(slab, seam);
      g.position.set(openPos[0], openPos[1], openPos[2]);
      g.rotation.set(openRot[0], openRot[1], openRot[2]);
      boneHandle.bone.add(g);
      parts.fortressPlates!.push({ mesh: g, openPos, closedPos, openRot, closedRot });
    };
    addFortressPlate(
      parts.spine1,
      [0.09, 0.13, 0.055],
      [-0.105, 0.02, 0.055],
      [-0.046, 0.02, 0.1],
      [0, 0.42, 0.08],
      [0, 0.04, 0],
    );
    addFortressPlate(
      parts.spine1,
      [0.09, 0.13, 0.055],
      [0.105, 0.02, 0.055],
      [0.046, 0.02, 0.1],
      [0, -0.42, -0.08],
      [0, -0.04, 0],
    );
    addFortressPlate(
      parts.leftArm,
      [0.08, 0.09, 0.09],
      [0.04, 0.02, 0.02],
      [0.02, 0.02, 0.055],
      [0, 0, -0.2],
      [0, 0, 0.06],
    );
    addFortressPlate(
      parts.rightArm,
      [0.08, 0.09, 0.09],
      [-0.04, 0.02, 0.02],
      [-0.02, 0.02, 0.055],
      [0, 0, 0.2],
      [0, 0, -0.06],
    );
    addFortressPlate(
      parts.leftForeArm,
      [0.08, 0.065, 0.085],
      [0.06, 0.0, 0.03],
      [0.06, 0.0, 0.068],
      [0, 0.2, 0],
      [0, 0, 0],
    );
    addFortressPlate(
      parts.rightForeArm,
      [0.08, 0.065, 0.085],
      [-0.06, 0.0, 0.03],
      [-0.06, 0.0, 0.068],
      [0, -0.2, 0],
      [0, 0, 0],
    );

    parts.loaded = true;
    applyFrancisColossusCombatAnimation(parts, {
      elapsed: 0,
      walkPhase: 0,
      runBlend: 0,
      turnLean: 0,
      attackProgress: null,
      comboStep: 0,
    });
  };

  if (colossoFrancisTemplateReady) {
    attachTemplate(colossoFrancisTemplateReady);
  } else {
    void preloadColossoFrancisModel()
      .then((tpl) => {
        attachTemplate(tpl);
      })
      .catch((err) => {
        console.error('Erro ao carregar Colosso Francis.glb:', err);
      });
  }

  // Barra de vida & escudo do Colosso
  const hpBarGroup = new THREE.Group();
  hpBarGroup.position.set(0, 3.65, 0);
  const bg = new THREE.Mesh(
    new THREE.PlaneGeometry(2.05, 0.24),
    new THREE.MeshBasicMaterial({
      color: 0x090d16,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    }),
  );
  const hpFillGeo = new THREE.PlaneGeometry(1.96, 0.14);
  hpFillGeo.translate(0.98, 0, 0);
  const hpFill = new THREE.Mesh(
    hpFillGeo,
    new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      side: THREE.DoubleSide,
    }),
  );
  hpFill.position.set(-0.98, 0.02, 0.01);

  const shieldFillGeo = new THREE.PlaneGeometry(1.96, 0.07);
  shieldFillGeo.translate(0.98, 0, 0);
  const shieldFill = new THREE.Mesh(
    shieldFillGeo,
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      side: THREE.DoubleSide,
    }),
  );
  shieldFill.position.set(-0.98, -0.07, 0.01);
  shieldFill.visible = false;

  hpBarGroup.add(bg, hpFill, shieldFill);
  group.add(hpBarGroup);

  return {
    group,
    bodyGroup,
    parts,
    auraRing,
    fortressDome,
    hpBarGroup,
    hpFill,
    shieldFill,
  };
}

export function createEnemyMesh(
  kind: EnemyKind,
  shadowTex: THREE.Texture,
): EnemyRig {
  const group = new THREE.Group();
  const isBoss =
    kind === 'TitaClareira' ||
    kind === 'SenhorObsidiana' ||
    kind === 'MonarcaAbissal';
  const shadowRadius = isBoss
    ? kind === 'MonarcaAbissal'
      ? 2.25
      : 2.1
    : kind === 'ColossoCarmesim'
      ? 1.32
      : kind === 'GuardiaoObsidiana'
        ? 1.25
        : kind === 'GolemBroto' || kind === 'SentinelaRunica'
          ? 1.0
          : kind === 'AranhaAbissal'
            ? 0.94
            : 0.82;
  group.add(createContactShadow(shadowTex, shadowRadius));

  if (isBoss) {
    const bossRingGeo = new THREE.RingGeometry(1.55, 1.82, 32);
    bossRingGeo.rotateX(-Math.PI / 2);
    const bossRing = new THREE.Mesh(
      bossRingGeo,
      new THREE.MeshBasicMaterial({
        color:
          kind === 'TitaClareira'
            ? 0xf59e0b
            : kind === 'MonarcaAbissal'
              ? 0xf43f5e
              : 0xe11d48,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    bossRing.position.y = 0.04;
    group.add(bossRing);
  }

  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);
  const flashMaterials: THREE.MeshStandardMaterial[] = [];
  let orbitGroup: THREE.Object3D | undefined;
  let haloRing: THREE.Object3D | undefined;
  let slimeParts: SlimeAnimParts | undefined;
  let golemParts: GolemAnimParts | undefined;
  let titanParts: TitanAnimParts | undefined;
  let specterParts: SpecterAnimParts | undefined;
  let guardianParts: GuardianAnimParts | undefined;
  let overlordParts: OverlordAnimParts | undefined;
  let spiderParts: SpiderAnimParts | undefined;
  let sentinelParts: SentinelAnimParts | undefined;
  let colossusParts: ColossusAnimParts | undefined;
  let monarchParts: MonarchAnimParts | undefined;

  if (kind === 'SlimeMusgo') {
    const domeGroup = new THREE.Group();
    domeGroup.name = 'SlimeGlbRoot';
    bodyGroup.add(domeGroup);
    const softBodyUniforms = createSlimeSoftBodyUniformBundle();

    const attachSlimeTemplate = (tpl: CachedHeroGlbTemplate) => {
      if (group.userData.__disposed || domeGroup.children.length > 0) return;
      const deathPrepared = Boolean(group.userData.__deathOpacityPrepared);
      const slimeModel = tpl.scene.clone(true);
      slimeModel.scale.setScalar(tpl.scale);
      slimeModel.position.set(tpl.offsetX, tpl.offsetY, tpl.offsetZ);
      slimeModel.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.castShadow = true;
          m.receiveShadow = true;
          m.frustumCulled = false;
          if (m.geometry) {
            m.geometry.userData.__sharedGlbAsset = true;
          }
          const srcMats = Array.isArray(m.material) ? m.material : [m.material];
          const clonedMats = srcMats.map((mat) => {
            const c = mat.clone();
            if (c instanceof THREE.MeshStandardMaterial) {
              installSlimeSoftBodyShader(c, softBodyUniforms);
              flashMaterials.push(c);
            }
            if (deathPrepared && c) {
              if (c.userData.__deathBaseOpacity === undefined) {
                c.userData.__deathBaseOpacity = c.opacity;
              }
              c.transparent = true;
            }
            return c;
          });
          m.material = Array.isArray(m.material) ? clonedMats : clonedMats[0];
        }
      });
      domeGroup.add(slimeModel);
    };

    if (slimeTemplateReady) {
      attachSlimeTemplate(slimeTemplateReady);
    } else {
      void preloadSlimeModel()
        .then(attachSlimeTemplate)
        .catch((err) => {
          console.error('Erro ao carregar Slime.glb:', err);
        });
    }

    slimeParts = {
      domeGroup,
      softBodyUniforms,
    };
  } else if (kind === 'GolemBroto') {
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x57534e,
      roughness: 0.88,
      metalness: 0.1,
    });
    const darkStoneMat = new THREE.MeshStandardMaterial({
      color: 0x3f3a36,
      roughness: 0.9,
      metalness: 0.12,
    });
    const mossMat = new THREE.MeshStandardMaterial({
      color: 0x4d7c0f,
      roughness: 0.92,
      metalness: 0.02,
    });
    const visorMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xd97706,
      emissiveIntensity: 2.0,
      roughness: 0.2,
    });
    flashMaterials.push(stoneMat, darkStoneMat, mossMat);

    // Pernas articuladas no quadril (pivô em y = 0.54)
    const createGolemLeg = (lx: number) => {
      const legPivot = new THREE.Group();
      legPivot.position.set(lx, 0.54, 0);

      const foot = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.18, 0.44),
        darkStoneMat,
      );
      foot.position.set(0, -0.45, 0.04);
      foot.castShadow = true;

      const shin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.19, 0.4, 7),
        stoneMat,
      );
      shin.position.set(0, -0.2, 0);
      shin.castShadow = true;

      const knee = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.14, 0),
        mossMat,
      );
      knee.position.set(0, -0.08, 0.15);

      legPivot.add(foot, shin, knee);
      bodyGroup.add(legPivot);
      return legPivot;
    };
    const leftLegPivot = createGolemLeg(-0.27);
    const rightLegPivot = createGolemLeg(0.27);

    // Pelve e cinturão de pedra
    const pelvis = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.36, 0.24, 8),
      darkStoneMat,
    );
    pelvis.position.y = 0.62;
    pelvis.castShadow = true;

    // Parte superior do corpo articulada na cintura (pivô em y = 0.62)
    const upperBodyGroup = new THREE.Group();
    upperBodyGroup.position.set(0, 0.62, 0);

    // Torso esculpido com placas peitorais
    const torso = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.64, 0),
      stoneMat,
    );
    torso.position.y = 0.42;
    torso.scale.set(1.12, 0.96, 0.86);
    torso.castShadow = true;

    const chestPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.84, 0.42, 0.22),
      darkStoneMat,
    );
    chestPlate.position.set(0, 0.43, 0.44);
    chestPlate.castShadow = true;

    const chestCrystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.14, 0),
      visorMat,
    );
    chestCrystal.position.set(0, 0.43, 0.56);

    // Cabeça articulada (pivô em y = 0.84 relativo à cintura -> 1.46 do chão)
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.84, 0.1);

    const head = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.36, 0.34, 7),
      stoneMat,
    );
    head.castShadow = true;

    const brow = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.12, 0.26),
      darkStoneMat,
    );
    brow.position.set(0, 0.1, 0.22);

    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.12, 0.14),
      visorMat,
    );
    visor.position.set(0, -0.01, 0.27);

    // Coroa de musgo e broto lateral
    const mossCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.48, 0.18, 8),
      mossMat,
    );
    mossCap.position.set(0, 0.2, -0.06);

    const quartzSpike = new THREE.Mesh(
      new THREE.ConeGeometry(0.09, 0.34, 5),
      visorMat,
    );
    quartzSpike.position.set(0.24, 0.32, -0.12);
    quartzSpike.rotation.z = -0.35;

    headGroup.add(head, brow, visor, mossCap, quartzSpike);

    // Braços articulados nos ombros (pivô em y = 0.70 relativo à cintura -> 1.32 do chão)
    const createGolemArm = (side: -1 | 1) => {
      const armPivot = new THREE.Group();
      armPivot.position.set(side * 0.68, 0.7, 0.02);

      const pauldron = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.28, 0),
        mossMat,
      );
      pauldron.scale.set(1.1, 0.85, 1.0);
      pauldron.castShadow = true;

      const upperArm = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.17, 0.42, 6),
        darkStoneMat,
      );
      upperArm.position.set(side * 0.08, -0.28, 0.04);
      upperArm.rotation.z = side * 0.22;

      const fist = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.26, 0),
        stoneMat,
      );
      fist.position.set(side * 0.16, -0.56, 0.2);
      fist.scale.set(0.95, 1.1, 1.15);
      fist.castShadow = true;

      armPivot.add(pauldron, upperArm, fist);
      upperBodyGroup.add(armPivot);
      return armPivot;
    };
    const leftArmPivot = createGolemArm(-1);
    const rightArmPivot = createGolemArm(1);

    upperBodyGroup.add(torso, chestPlate, chestCrystal, headGroup);
    bodyGroup.add(pelvis, upperBodyGroup);
    golemParts = {
      leftLegPivot,
      rightLegPivot,
      upperBodyGroup,
      leftArmPivot,
      rightArmPivot,
      headGroup,
      chestCrystal,
    };
  } else if (kind === 'EspectroAmetista') {
    const mantleMat = new THREE.MeshStandardMaterial({
      color: 0x3b0764,
      roughness: 0.76,
      metalness: 0.14,
      side: THREE.DoubleSide,
    });
    const trimArmorMat = new THREE.MeshStandardMaterial({
      color: 0x1e1b4b,
      roughness: 0.38,
      metalness: 0.72,
    });
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0xe9d5ff,
      emissive: 0xa855f7,
      emissiveIntensity: 2.0,
      roughness: 0.14,
      metalness: 0.3,
    });
    flashMaterials.push(mantleMat, trimArmorMat);

    // Corpo/manto articulado no centro (pivô em y = 1.0)
    const cloakGroup = new THREE.Group();
    cloakGroup.position.set(0, 1.0, 0);

    // Manto etéreo torneado em camadas
    const robePoints = [
      new THREE.Vector2(0.0, 0.28),
      new THREE.Vector2(0.62, 0.32),
      new THREE.Vector2(0.5, 0.65),
      new THREE.Vector2(0.34, 1.02),
      new THREE.Vector2(0.28, 1.28),
      new THREE.Vector2(0.0, 1.32),
    ];
    const skirt = new THREE.Mesh(
      new THREE.LatheGeometry(robePoints, 16),
      mantleMat,
    );
    skirt.position.y = -1.0;
    skirt.castShadow = true;

    // Peitoral metálico rúnico
    const collarArmor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.38, 0.34, 8),
      trimArmorMat,
    );
    collarArmor.position.y = 0.22;
    collarArmor.castShadow = true;

    const chestGem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.14, 0),
      crystalMat,
    );
    chestGem.position.set(0, 0.22, 0.32);

    // Cabeça e capuz articulados (pivô em y = 0.54 relativo ao manto -> 1.54 do chão)
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.54, 0.04);

    const hood = new THREE.Mesh(
      new THREE.ConeGeometry(0.36, 0.66, 8),
      mantleMat,
    );
    hood.position.set(0, 0.14, -0.06);
    hood.rotation.x = -0.18;
    hood.castShadow = true;

    const coreFace = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.22, 0),
      trimArmorMat,
    );
    coreFace.position.set(0, 0, 0.04);

    [-0.1, 0.1].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), crystalMat);
      eye.position.set(ex, 0.01, 0.21);
      headGroup.add(eye);
    });

    [-1, 1].forEach((side) => {
      const shardCrown = new THREE.Mesh(
        new THREE.ConeGeometry(0.06, 0.32, 5),
        crystalMat,
      );
      shardCrown.position.set(side * 0.22, 0.22, 0);
      shardCrown.rotation.z = -side * 0.42;
      headGroup.add(shardCrown);
    });
    headGroup.add(hood, coreFace);

    // Braços espectrais articulados nas ombreiras (pivô em y = 0.32 relativo ao manto -> 1.32 do chão)
    const createSpecterArm = (side: -1 | 1) => {
      const armPivot = new THREE.Group();
      armPivot.position.set(side * 0.44, 0.32, 0);

      const pauldron = new THREE.Mesh(
        new THREE.ConeGeometry(0.2, 0.42, 6),
        trimArmorMat,
      );
      pauldron.rotation.z = -side * 1.1;

      const clawArm = new THREE.Mesh(
        new THREE.ConeGeometry(0.11, 0.46, 5),
        crystalMat,
      );
      clawArm.position.set(side * 0.06, -0.3, 0.26);
      clawArm.rotation.x = Math.PI * 0.45;
      clawArm.rotation.z = side * 0.25;

      armPivot.add(pauldron, clawArm);
      cloakGroup.add(armPivot);
      return armPivot;
    };
    const leftArmPivot = createSpecterArm(-1);
    const rightArmPivot = createSpecterArm(1);

    cloakGroup.add(skirt, collarArmor, chestGem, headGroup);

    // Anel orbital com 4 fragmentos de ametista flutuantes
    const orbit = new THREE.Group();
    orbit.position.y = 0.98;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.68, 0.036, 8, 28),
      crystalMat,
    );
    ring.rotation.x = Math.PI / 2.6;
    orbit.add(ring);

    const shards: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const shard = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.13, 0),
        crystalMat,
      );
      shard.scale.set(0.75, 1.55, 0.75);
      shard.position.set(
        Math.cos(a) * 0.72,
        Math.sin(a * 2) * 0.14,
        Math.sin(a) * 0.72,
      );
      orbit.add(shard);
      shards.push(shard);
    }

    bodyGroup.add(cloakGroup, orbit);
    orbitGroup = orbit;
    specterParts = {
      cloakGroup,
      headGroup,
      leftArmPivot,
      rightArmPivot,
      orbitGroup: orbit,
      shards,
      chestGem,
    };
  } else if (kind === 'GuardiaoObsidiana') {
    const obsidianMat = new THREE.MeshStandardMaterial({
      color: 0x181426,
      roughness: 0.34,
      metalness: 0.74,
    });
    const steelTrimMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.3,
      metalness: 0.82,
    });
    const runeMat = new THREE.MeshStandardMaterial({
      color: 0xfb7185,
      emissive: 0xe11d48,
      emissiveIntensity: 2.2,
      roughness: 0.18,
    });
    flashMaterials.push(obsidianMat, steelTrimMat);

    // Pernas blindadas articuladas no quadril (pivô em y = 0.66)
    const createGuardianLeg = (lx: number) => {
      const legPivot = new THREE.Group();
      legPivot.position.set(lx, 0.66, 0);

      const boot = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.22, 0.5),
        obsidianMat,
      );
      boot.position.set(0, -0.55, 0.05);
      boot.castShadow = true;

      const greave = new THREE.Mesh(
        new THREE.CylinderGeometry(0.17, 0.2, 0.48, 8),
        obsidianMat,
      );
      greave.position.set(0, -0.22, 0);
      greave.castShadow = true;

      const kneeSpike = new THREE.Mesh(
        new THREE.ConeGeometry(0.11, 0.24, 5),
        steelTrimMat,
      );
      kneeSpike.rotation.x = Math.PI / 2.5;
      kneeSpike.position.set(0, -0.1, 0.22);

      legPivot.add(boot, greave, kneeSpike);
      bodyGroup.add(legPivot);
      return legPivot;
    };
    const leftLegPivot = createGuardianLeg(-0.33);
    const rightLegPivot = createGuardianLeg(0.33);

    // Cinturão / tasset
    const waist = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.52, 0.26, 8),
      steelTrimMat,
    );
    waist.position.y = 0.78;
    waist.castShadow = true;

    // Parte superior do corpo articulada na cintura (pivô em y = 0.78)
    const upperBodyGroup = new THREE.Group();
    upperBodyGroup.position.set(0, 0.78, 0);

    // Couraça angular facetada
    const chest = new THREE.Mesh(
      new THREE.CylinderGeometry(0.64, 0.48, 0.78, 6),
      obsidianMat,
    );
    chest.scale.set(1.06, 1.0, 0.78);
    chest.position.y = 0.46;
    chest.castShadow = true;

    const chestRib = new THREE.Mesh(
      new THREE.BoxGeometry(0.82, 0.22, 0.56),
      steelTrimMat,
    );
    chestRib.position.set(0, 0.6, 0.08);

    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.22, 0),
      runeMat,
    );
    core.position.set(0, 0.46, 0.46);

    // Elmo articulado (pivô em y = 1.10 relativo à cintura -> 1.88 do chão)
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.1, 0);

    const helm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.27, 0.34, 0.48, 6),
      obsidianMat,
    );
    helm.castShadow = true;

    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 0.09, 0.14),
      runeMat,
    );
    visor.position.set(0, 0, 0.28);

    const crest = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.22, 0.44),
      steelTrimMat,
    );
    crest.position.set(0, 0.28, -0.02);

    const hornGeo = new THREE.ConeGeometry(0.085, 0.46, 6);
    const lHorn = new THREE.Mesh(hornGeo, runeMat);
    lHorn.position.set(-0.27, 0.3, 0.02);
    lHorn.rotation.z = 0.38;
    const rHorn = new THREE.Mesh(hornGeo, runeMat);
    rHorn.position.set(0.27, 0.3, 0.02);
    rHorn.rotation.z = -0.38;

    headGroup.add(helm, visor, crest, lHorn, rHorn);

    // Braços articulados nos ombros (pivô em y = 0.76 relativo à cintura -> 1.54 do chão)
    const createGuardianArm = (side: -1 | 1) => {
      const armPivot = new THREE.Group();
      armPivot.position.set(side * 0.72, 0.76, 0);

      const pauldron = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.36, 0.3, 6),
        obsidianMat,
      );
      pauldron.rotation.z = -side * 0.35;
      pauldron.castShadow = true;

      const spike = new THREE.Mesh(
        new THREE.ConeGeometry(0.07, 0.28, 5),
        steelTrimMat,
      );
      spike.position.set(side * 0.14, 0.18, 0);
      spike.rotation.z = -side * 0.48;

      const arm = new THREE.Mesh(
        new THREE.CylinderGeometry(0.15, 0.17, 0.56, 6),
        steelTrimMat,
      );
      arm.position.set(side * 0.08, -0.39, 0.1);
      arm.castShadow = true;

      armPivot.add(pauldron, spike, arm);
      upperBodyGroup.add(armPivot);
      return armPivot;
    };
    const leftArmPivot = createGuardianArm(-1);
    const rightArmPivot = createGuardianArm(1);

    // Lâmina de obsidiana na mão direita
    const bladeGroup = new THREE.Group();
    bladeGroup.position.set(0.12, -0.62, 0.28);
    bladeGroup.rotation.x = 0.48;
    const hilt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 0.45, 8),
      steelTrimMat,
    );
    const crossguard = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.07, 0.1),
      steelTrimMat,
    );
    crossguard.position.y = 0.22;
    const blade = new THREE.Mesh(
      new THREE.ConeGeometry(0.11, 1.05, 4),
      obsidianMat,
    );
    blade.position.y = 0.74;
    blade.scale.set(0.6, 1, 1.35);
    const bladeRune = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 0.68, 0.16),
      runeMat,
    );
    bladeRune.position.y = 0.62;
    bladeGroup.add(hilt, crossguard, blade, bladeRune);
    rightArmPivot.add(bladeGroup);

    // Escudo pesado no braço esquerdo
    const shieldGroup = new THREE.Group();
    shieldGroup.position.set(-0.2, -0.42, 0.28);
    shieldGroup.rotation.y = -0.45;
    const shieldBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.44, 0.34, 0.12, 6),
      obsidianMat,
    );
    shieldBody.rotation.x = Math.PI / 2;
    shieldBody.scale.set(0.82, 1.0, 1.28);
    const shieldBoss = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.15, 0),
      runeMat,
    );
    shieldBoss.position.z = 0.08;
    shieldGroup.add(shieldBody, shieldBoss);
    leftArmPivot.add(shieldGroup);

    upperBodyGroup.add(chest, chestRib, core, headGroup);
    bodyGroup.add(waist, upperBodyGroup);
    guardianParts = {
      leftLegPivot,
      rightLegPivot,
      upperBodyGroup,
      leftArmPivot,
      rightArmPivot,
      headGroup,
      core,
    };
  } else if (kind === 'TitaClareira') {
    // Chefe Parte 1: Titã da Clareira
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x44403c,
      roughness: 0.88,
      metalness: 0.12,
    });
    const slateMat = new THREE.MeshStandardMaterial({
      color: 0x292524,
      roughness: 0.9,
      metalness: 0.15,
    });
    const mossMat = new THREE.MeshStandardMaterial({
      color: 0x4d7c0f,
      roughness: 0.92,
      metalness: 0.02,
    });
    const woodMat = new THREE.MeshStandardMaterial({
      color: 0x5c3a21,
      roughness: 0.85,
    });
    const bossCoreMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 2.3,
      roughness: 0.18,
    });
    flashMaterials.push(stoneMat, slateMat, mossMat, woodMat);

    // Pernas colossais articuladas no quadril (pivô em y = 0.96)
    const createTitanLeg = (lx: number) => {
      const legPivot = new THREE.Group();
      legPivot.position.set(lx, 0.96, 0);

      const foot = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.28, 0.86),
        slateMat,
      );
      foot.position.set(0, -0.82, 0.08);
      foot.castShadow = true;

      const leg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.3, 0.36, 0.8, 7),
        stoneMat,
      );
      leg.position.set(0, -0.34, 0);
      leg.castShadow = true;

      const kneeMoss = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.24, 0),
        mossMat,
      );
      kneeMoss.position.set(0, -0.14, 0.26);

      legPivot.add(foot, leg, kneeMoss);
      bodyGroup.add(legPivot);
      return legPivot;
    };
    const leftLegPivot = createTitanLeg(-0.56);
    const rightLegPivot = createTitanLeg(0.56);

    // Pelve e cinturão rúnico
    const pelvis = new THREE.Mesh(
      new THREE.CylinderGeometry(0.82, 0.72, 0.42, 8),
      slateMat,
    );
    pelvis.position.y = 1.12;
    pelvis.castShadow = true;

    // Parte superior do corpo articulada na cintura (pivô em y = 1.12)
    const upperBodyGroup = new THREE.Group();
    upperBodyGroup.position.set(0, 1.12, 0);

    // Torso monumental multifacetado
    const torso = new THREE.Mesh(
      new THREE.DodecahedronGeometry(1.18, 0),
      stoneMat,
    );
    torso.position.y = 0.82;
    torso.scale.set(1.18, 1.0, 0.88);
    torso.castShadow = true;

    const chestArmor = new THREE.Mesh(
      new THREE.BoxGeometry(1.62, 0.82, 0.45),
      slateMat,
    );
    chestArmor.position.set(0, 0.88, 0.74);
    chestArmor.castShadow = true;

    // Núcleo solar emoldurado por anel rúnico
    const coreRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.46, 0.08, 8, 20),
      mossMat,
    );
    coreRing.position.set(0, 0.86, 0.98);

    const heartCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.36, 0),
      bossCoreMat,
    );
    heartCore.position.set(0, 0.86, 1.04);

    // Cabeça-crânio articulada (pivô em y = 1.62 relativo à cintura -> 2.74 do chão)
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.62, 0.18);

    const head = new THREE.Mesh(
      new THREE.CylinderGeometry(0.48, 0.58, 0.56, 7),
      stoneMat,
    );
    head.castShadow = true;

    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.74, 0.16, 0.22),
      bossCoreMat,
    );
    visor.position.set(0, 0, 0.42);

    const mossCrown = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.76, 0.26, 10),
      mossMat,
    );
    mossCrown.position.set(0, 0.3, -0.06);

    // Galhada dupla ancestral com ramos e cristais solares presa à cabeça
    [-1, 1].forEach((side) => {
      const mainAntler = new THREE.Mesh(
        new THREE.ConeGeometry(0.16, 0.95, 6),
        woodMat,
      );
      mainAntler.position.set(side * 0.56, 0.64, -0.13);
      mainAntler.rotation.z = -side * 0.42;

      const subAntler = new THREE.Mesh(
        new THREE.ConeGeometry(0.09, 0.55, 5),
        woodMat,
      );
      subAntler.position.set(side * 0.84, 0.81, -0.06);
      subAntler.rotation.z = -side * 0.85;

      const tipCrystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.13, 0),
        bossCoreMat,
      );
      tipCrystal.position.set(side * 0.76, 1.08, -0.13);

      headGroup.add(mainAntler, subAntler, tipCrystal);
    });
    headGroup.add(head, visor, mossCrown);

    // Braços colossais articulados nos ombros (pivô em y = 1.26 relativo à cintura -> 2.38 do chão)
    const createTitanArm = (side: -1 | 1) => {
      const armPivot = new THREE.Group();
      armPivot.position.set(side * 1.28, 1.26, 0.04);

      const pauldron = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.54, 0),
        mossMat,
      );
      pauldron.scale.set(1.15, 0.85, 1.0);
      pauldron.castShadow = true;

      const upperArm = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.3, 0.82, 7),
        slateMat,
      );
      upperArm.position.set(side * 0.16, -0.5, 0.08);
      upperArm.rotation.z = side * 0.18;

      const fist = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.46, 0),
        stoneMat,
      );
      fist.position.set(side * 0.28, -1.06, 0.32);
      fist.scale.set(0.96, 1.12, 1.14);
      fist.castShadow = true;

      const knuckleGlow = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.16, 0.18),
        bossCoreMat,
      );
      knuckleGlow.position.set(side * 0.28, -1.14, 0.68);

      armPivot.add(pauldron, upperArm, fist, knuckleGlow);
      upperBodyGroup.add(armPivot);
      return armPivot;
    };
    const leftArmPivot = createTitanArm(-1);
    const rightArmPivot = createTitanArm(1);

    upperBodyGroup.add(
      torso,
      chestArmor,
      coreRing,
      heartCore,
      headGroup,
    );
    bodyGroup.add(pelvis, upperBodyGroup);
    orbitGroup = heartCore;
    titanParts = {
      leftLegPivot,
      rightLegPivot,
      upperBodyGroup,
      leftArmPivot,
      rightArmPivot,
      headGroup,
      coreRing,
      heartCore,
    };
  } else if (kind === 'SenhorObsidiana') {
    // Chefe Parte 2: Senhor de Obsidiana
    const obsidianMat = new THREE.MeshStandardMaterial({
      color: 0x0f0a1e,
      roughness: 0.28,
      metalness: 0.78,
    });
    const darkSteelMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.3,
      metalness: 0.85,
    });
    const capeMat = new THREE.MeshStandardMaterial({
      color: 0x2e1065,
      roughness: 0.84,
      metalness: 0.08,
      side: THREE.DoubleSide,
    });
    const crimsonMat = new THREE.MeshStandardMaterial({
      color: 0xfb7185,
      emissive: 0xe11d48,
      emissiveIntensity: 2.5,
      roughness: 0.15,
    });
    const amethystMat = new THREE.MeshStandardMaterial({
      color: 0xe9d5ff,
      emissive: 0x9333ea,
      emissiveIntensity: 2.0,
      roughness: 0.18,
    });
    flashMaterials.push(obsidianMat, darkSteelMat, capeMat);

    // Botas e grevas colossais articuladas no quadril (pivô em y = 1.04)
    const createOverlordLeg = (lx: number) => {
      const legPivot = new THREE.Group();
      legPivot.position.set(lx, 1.04, 0);

      const boot = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.34, 0.78),
        obsidianMat,
      );
      boot.position.set(0, -0.87, 0.08);
      boot.castShadow = true;

      const greave = new THREE.Mesh(
        new THREE.CylinderGeometry(0.27, 0.32, 0.78, 8),
        obsidianMat,
      );
      greave.position.set(0, -0.36, 0);
      greave.castShadow = true;

      const kneePlate = new THREE.Mesh(
        new THREE.ConeGeometry(0.18, 0.42, 5),
        darkSteelMat,
      );
      kneePlate.rotation.x = Math.PI / 2.6;
      kneePlate.position.set(0, -0.12, 0.32);

      legPivot.add(boot, greave, kneePlate);
      bodyGroup.add(legPivot);
      return legPivot;
    };
    const leftLegPivot = createOverlordLeg(-0.58);
    const rightLegPivot = createOverlordLeg(0.58);

    // Cinturão real e placa frontal
    const belt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.76, 0.86, 0.38, 8),
      darkSteelMat,
    );
    belt.position.y = 1.24;
    belt.castShadow = true;

    const tasset = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.64, 0.14),
      obsidianMat,
    );
    tasset.position.set(0, 1.04, 0.74);
    tasset.rotation.x = -0.18;

    // Parte superior do corpo articulada na cintura (pivô em y = 1.24)
    const upperBodyGroup = new THREE.Group();
    upperBodyGroup.position.set(0, 1.24, 0);

    // Couraça real em obsidiana e aço
    const chest = new THREE.Mesh(
      new THREE.CylinderGeometry(1.02, 0.78, 1.24, 6),
      obsidianMat,
    );
    chest.scale.set(1.12, 1.0, 0.78);
    chest.position.y = 0.74;
    chest.castShadow = true;

    const chestTrim = new THREE.Mesh(
      new THREE.TorusGeometry(0.44, 0.065, 8, 16),
      darkSteelMat,
    );
    chestTrim.position.set(0, 0.78, 0.74);

    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.34, 0),
      crimsonMat,
    );
    core.position.set(0, 0.78, 0.8);

    // Capa real dorsal articulada nos ombros (pivô em y = 1.24 relativo à cintura -> 2.48 do chão)
    const capePivot = new THREE.Group();
    capePivot.position.set(0, 1.24, -0.32);
    const cape = new THREE.Mesh(
      new THREE.CylinderGeometry(0.72, 1.28, 2.25, 10, 1, true, Math.PI * 0.68, Math.PI * 0.64),
      capeMat,
    );
    cape.position.set(0, -1.0, 0);
    cape.rotation.x = 0.12;
    capePivot.add(cape);

    // Elmo coroado articulado (pivô em y = 1.74 relativo à cintura -> 2.98 do chão)
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.74, 0);

    const helm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.52, 0.7, 6),
      obsidianMat,
    );
    helm.castShadow = true;

    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.14, 0.2),
      crimsonMat,
    );
    visor.position.set(0, 0, 0.44);

    const crownCrest = new THREE.Mesh(
      new THREE.ConeGeometry(0.16, 0.54, 5),
      darkSteelMat,
    );
    crownCrest.position.set(0, 0.54, 0.04);

    const hornGeo = new THREE.ConeGeometry(0.15, 0.92, 6);
    const lHorn = new THREE.Mesh(hornGeo, crimsonMat);
    lHorn.position.set(-0.5, 0.5, 0.04);
    lHorn.rotation.z = 0.42;
    const rHorn = new THREE.Mesh(hornGeo, crimsonMat);
    rHorn.position.set(0.5, 0.5, 0.04);
    rHorn.rotation.z = -0.42;

    headGroup.add(helm, visor, crownCrest, lHorn, rHorn);

    // Auréola rúnica dorsal de ametista presa ao tronco superior
    const haloGroup = new THREE.Group();
    haloGroup.position.set(0, 1.91, -0.42);
    const crownHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.075, 10, 28),
      amethystMat,
    );
    haloGroup.add(crownHalo);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const runeSpike = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.14, 0),
        crimsonMat,
      );
      runeSpike.position.set(Math.cos(a) * 1.05, Math.sin(a) * 1.05, 0);
      haloGroup.add(runeSpike);
    }

    // Ombreiras duplas e braços articulados nos ombros (pivô em y = 1.24 relativo à cintura -> 2.48 do chão)
    const createOverlordArm = (side: -1 | 1) => {
      const armPivot = new THREE.Group();
      armPivot.position.set(side * 1.18, 1.24, 0);

      const pauldron = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.56, 0.48, 6),
        obsidianMat,
      );
      pauldron.rotation.z = -side * 0.36;
      pauldron.castShadow = true;

      const spike1 = new THREE.Mesh(
        new THREE.ConeGeometry(0.11, 0.52, 5),
        amethystMat,
      );
      spike1.position.set(side * 0.2, 0.32, 0);
      spike1.rotation.z = -side * 0.52;

      const arm = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.28, 0.9, 6),
        darkSteelMat,
      );
      arm.position.set(side * 0.16, -0.63, 0.18);
      arm.castShadow = true;

      armPivot.add(pauldron, spike1, arm);
      upperBodyGroup.add(armPivot);
      return armPivot;
    };
    const leftArmPivot = createOverlordArm(-1);
    const rightArmPivot = createOverlordArm(1);

    // Grande Espada Abissal na mão direita
    const swordGroup = new THREE.Group();
    swordGroup.position.set(0.24, -1.0, 0.42);
    swordGroup.rotation.x = 0.52;
    const swordHilt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.07, 0.7, 8),
      darkSteelMat,
    );
    const swordGuard = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.12, 0.16),
      darkSteelMat,
    );
    swordGuard.position.y = 0.34;
    const swordBlade = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 1.95, 4),
      obsidianMat,
    );
    swordBlade.position.y = 1.34;
    swordBlade.scale.set(0.52, 1, 1.45);
    const swordGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 1.35, 0.24),
      crimsonMat,
    );
    swordGlow.position.y = 1.12;
    swordGroup.add(swordHilt, swordGuard, swordBlade, swordGlow);
    rightArmPivot.add(swordGroup);

    // Orbe abissal flutuante na mão esquerda
    const abyssOrb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.28, 0),
      amethystMat,
    );
    abyssOrb.position.set(-0.2, -1.06, 0.56);
    leftArmPivot.add(abyssOrb);

    upperBodyGroup.add(
      chest,
      chestTrim,
      core,
      capePivot,
      headGroup,
      haloGroup,
    );
    bodyGroup.add(belt, tasset, upperBodyGroup);
    haloRing = haloGroup;
    orbitGroup = core;
      overlordParts = {
      leftLegPivot,
      rightLegPivot,
      upperBodyGroup,
      leftArmPivot,
      rightArmPivot,
      headGroup,
      capePivot,
      abyssOrb,
      core,
    };
  } else if (kind === 'AranhaAbissal') {
    const carapaceMat = new THREE.MeshStandardMaterial({
      color: 0x18181b,
      roughness: 0.34,
      metalness: 0.65,
    });
    const chitinMat = new THREE.MeshStandardMaterial({
      color: 0x31102f,
      roughness: 0.48,
      metalness: 0.38,
    });
    const venomMat = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xe11d48,
      emissiveIntensity: 1.85,
      roughness: 0.22,
    });
    flashMaterials.push(carapaceMat, chitinMat);

    const thoraxGroup = new THREE.Group();
    thoraxGroup.position.set(0, 0.56, 0);

    // Cefalotórax achatado + placa dorsal
    const thorax = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 16, 12),
      carapaceMat,
    );
    thorax.scale.set(1.05, 0.72, 1.15);
    thorax.position.set(0, 0, 0.12);
    thorax.castShadow = true;

    const headPlate = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.36, 6),
      chitinMat,
    );
    headPlate.rotation.x = Math.PI / 2;
    headPlate.position.set(0, 0.04, 0.48);
    headPlate.castShadow = true;

    // 4 Olhos brilhantes frontais
    [-0.14, -0.055, 0.055, 0.14].forEach((ex, idx) => {
      const r = idx === 1 || idx === 2 ? 0.052 : 0.036;
      const eye = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 8), venomMat);
      eye.position.set(ex, idx === 1 || idx === 2 ? 0.08 : 0.05, 0.58);
      thoraxGroup.add(eye);
    });

    // Quelíceras / mandíbulas articuladas
    const buildMandible = (side: -1 | 1) => {
      const mPivot = new THREE.Group();
      mPivot.position.set(side * 0.16, -0.06, 0.56);
      const fangBase = new THREE.Mesh(
        new THREE.BoxGeometry(0.09, 0.09, 0.24),
        chitinMat,
      );
      fangBase.position.set(0, 0, 0.1);
      const fangTip = new THREE.Mesh(
        new THREE.ConeGeometry(0.05, 0.24, 6),
        venomMat,
      );
      fangTip.rotation.x = Math.PI / 2 + 0.35;
      fangTip.rotation.z = side * 0.25;
      fangTip.position.set(-side * 0.04, -0.03, 0.26);
      mPivot.add(fangBase, fangTip);
      thoraxGroup.add(mPivot);
      return mPivot;
    };
    const leftMandible = buildMandible(-1);
    const rightMandible = buildMandible(1);

    // Abdômen bioluminescente traseiro com espinhos
    const abdomenMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.52, 18, 14),
      venomMat,
    );
    abdomenMesh.scale.set(0.95, 0.85, 1.28);
    abdomenMesh.position.set(0, 0.14, -0.58);
    abdomenMesh.castShadow = true;

    const dorsalShell = new THREE.Mesh(
      new THREE.SphereGeometry(0.46, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
      carapaceMat,
    );
    dorsalShell.scale.set(0.96, 0.88, 1.24);
    dorsalShell.position.set(0, 0.18, -0.58);
    thoraxGroup.add(thorax, headPlate, abdomenMesh, dorsalShell);

    // 6 Patas articuladas (3 de cada lado)
    const legs: SpiderLegPart[] = [];
    const legZOffsets = [0.28, 0.0, -0.28];
    const legYawOffsets = [0.42, 0.0, -0.45];

    ([-1, 1] as const).forEach((side) => {
      for (let i = 0; i < 3; i++) {
        const pivot = new THREE.Group();
        pivot.position.set(side * 0.34, 0.56, legZOffsets[i]);
        pivot.rotation.y = side * legYawOffsets[i];

        const femur = new THREE.Mesh(
          new THREE.CylinderGeometry(0.05, 0.065, 0.56, 6),
          carapaceMat,
        );
        femur.rotation.z = side * -1.05;
        femur.position.set(side * 0.24, 0.16, 0);
        femur.castShadow = true;

        const knee = new THREE.Group();
        knee.position.set(side * 0.48, 0.3, 0);

        const joint = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.075, 0),
          venomMat,
        );
        const tibia = new THREE.Mesh(
          new THREE.ConeGeometry(0.055, 0.88, 6),
          chitinMat,
        );
        tibia.rotation.z = Math.PI + side * 0.24;
        tibia.position.set(side * 0.12, -0.42, 0);
        tibia.castShadow = true;

        knee.add(joint, tibia);
        pivot.add(femur, knee);
        bodyGroup.add(pivot);
        legs.push({ pivot, knee, side, index: i });
      }
    });

    bodyGroup.add(thoraxGroup);
    spiderParts = {
      thoraxGroup,
      abdomenMesh,
      leftMandible,
      rightMandible,
      legs,
    };
  } else if (kind === 'SentinelaRunica') {
    const obsidianMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.28,
      metalness: 0.72,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.28,
      metalness: 0.82,
    });
    const runeMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 2.2,
      roughness: 0.16,
    });
    flashMaterials.push(obsidianMat, goldMat);

    const coreGroup = new THREE.Group();
    coreGroup.position.y = 1.28;

    // Monólito central
    const monolith = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.48, 0),
      obsidianMat,
    );
    monolith.scale.set(0.92, 1.55, 0.92);
    monolith.castShadow = true;

    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.28, 0.26, 6),
      goldMat,
    );
    collar.position.y = 0.22;

    const eyeCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.22, 1),
      runeMat,
    );
    eyeCore.position.set(0, 0.05, 0.26);

    const crownShard = new THREE.Mesh(
      new THREE.ConeGeometry(0.16, 0.42, 4),
      runeMat,
    );
    crownShard.position.y = 0.88;

    coreGroup.add(monolith, collar, eyeCore, crownShard);

    // Anel externo com 4 nodos
    const outerRing = new THREE.Group();
    const outerTorus = new THREE.Mesh(
      new THREE.TorusGeometry(0.84, 0.055, 8, 28),
      goldMat,
    );
    outerRing.add(outerTorus);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const node = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.11, 0),
        runeMat,
      );
      node.position.set(Math.cos(a) * 0.84, Math.sin(a) * 0.84, 0);
      outerRing.add(node);
    }

    // Anel interno
    const innerRing = new THREE.Group();
    const innerTorus = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.04, 8, 24),
      runeMat,
    );
    innerRing.add(innerTorus);
    coreGroup.add(outerRing, innerRing);

    // Duas lâminas satélites laterais
    const buildWingBlade = (side: -1 | 1) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.96, 1.28, 0);
      const blade = new THREE.Mesh(
        new THREE.ConeGeometry(0.14, 0.92, 4),
        obsidianMat,
      );
      blade.scale.set(0.55, 1, 1.3);
      blade.rotation.z = side * -0.25;
      blade.castShadow = true;
      const edge = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 0.62, 0.16),
        runeMat,
      );
      edge.rotation.z = side * -0.25;
      pivot.add(blade, edge);
      bodyGroup.add(pivot);
      return pivot;
    };
    const leftBladePivot = buildWingBlade(-1);
    const rightBladePivot = buildWingBlade(1);

    bodyGroup.add(coreGroup);
    orbitGroup = outerRing;
    haloRing = innerRing;
    sentinelParts = {
      coreGroup,
      outerRing,
      innerRing,
      leftBladePivot,
      rightBladePivot,
      eyeCore,
    };
  } else if (kind === 'ColossoCarmesim') {
    const basaltMat = new THREE.MeshStandardMaterial({
      color: 0x292524,
      roughness: 0.82,
      metalness: 0.22,
    });
    const darkArmorMat = new THREE.MeshStandardMaterial({
      color: 0x1c1917,
      roughness: 0.45,
      metalness: 0.65,
    });
    const magmaMat = new THREE.MeshStandardMaterial({
      color: 0xfb923c,
      emissive: 0xea580c,
      emissiveIntensity: 2.1,
      roughness: 0.25,
    });
    const crimsonSteelMat = new THREE.MeshStandardMaterial({
      color: 0x991b1b,
      roughness: 0.35,
      metalness: 0.72,
    });
    flashMaterials.push(basaltMat, darkArmorMat, crimsonSteelMat);

    // Pernas de pilar maciço
    const buildLeg = (lx: number) => {
      const legPivot = new THREE.Group();
      legPivot.position.set(lx, 0.74, 0);
      const foot = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.24, 0.56),
        darkArmorMat,
      );
      foot.position.set(0, -0.62, 0.06);
      foot.castShadow = true;
      const shin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.26, 0.56, 8),
        basaltMat,
      );
      shin.position.set(0, -0.26, 0);
      shin.castShadow = true;
      const kneeGlow = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.12, 0.16),
        magmaMat,
      );
      kneeGlow.position.set(0, -0.14, 0.22);
      legPivot.add(foot, shin, kneeGlow);
      bodyGroup.add(legPivot);
      return legPivot;
    };
    const leftLegPivot = buildLeg(-0.38);
    const rightLegPivot = buildLeg(0.38);

    const upperBodyGroup = new THREE.Group();
    upperBodyGroup.position.set(0, 0.74, 0);

    const torso = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.46, 1.08, 8),
      basaltMat,
    );
    torso.position.y = 0.58;
    torso.castShadow = true;

    const chestPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.62, 0.56),
      darkArmorMat,
    );
    chestPlate.position.set(0, 0.68, 0.1);
    chestPlate.castShadow = true;

    const furnaceCore = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.24, 0),
      magmaMat,
    );
    furnaceCore.position.set(0, 0.68, 0.42);

    // Ombreiras com chaminés de magma
    [-0.74, 0.74].forEach((sx) => {
      const pauldron = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.36, 0),
        crimsonSteelMat,
      );
      pauldron.position.set(sx, 1.04, 0);
      pauldron.castShadow = true;
      const vent = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.14, 0.26, 6),
        magmaMat,
      );
      vent.position.set(sx * 1.05, 1.32, -0.06);
      vent.rotation.z = sx > 0 ? -0.32 : 0.32;
      upperBodyGroup.add(pauldron, vent);
    });

    // Cabeça com elmo e chifres curvados
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.24, 0.06);
    const helm = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.44, 0.46),
      darkArmorMat,
    );
    helm.castShadow = true;
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.09, 0.12),
      magmaMat,
    );
    visor.position.set(0, 0.04, 0.22);
    [-1, 1].forEach((side) => {
      const horn = new THREE.Mesh(
        new THREE.ConeGeometry(0.09, 0.48, 6),
        crimsonSteelMat,
      );
      horn.position.set(side * 0.28, 0.24, 0.04);
      horn.rotation.z = side * -0.68;
      horn.rotation.x = 0.35;
      headGroup.add(horn);
    });
    headGroup.add(helm, visor);

    // Braço esquerdo (manopla pesada)
    const leftArmPivot = new THREE.Group();
    leftArmPivot.position.set(-0.78, 0.94, 0);
    const lUpper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.2, 0.56, 7),
      basaltMat,
    );
    lUpper.position.y = -0.28;
    const lFist = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.42, 0.38),
      darkArmorMat,
    );
    lFist.position.set(0, -0.66, 0.06);
    lFist.castShadow = true;
    const lKnuckle = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.14, 0.14),
      magmaMat,
    );
    lKnuckle.position.set(0, -0.7, 0.24);
    leftArmPivot.add(lUpper, lFist, lKnuckle);

    // Braço direito (machado flamejante)
    const rightArmPivot = new THREE.Group();
    rightArmPivot.position.set(0.78, 0.94, 0);
    const rUpper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.2, 0.56, 7),
      basaltMat,
    );
    rUpper.position.y = -0.28;
    const rFist = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.36, 0.34),
      darkArmorMat,
    );
    rFist.position.set(0, -0.64, 0.04);

    const axeGroup = new THREE.Group();
    axeGroup.position.set(0, -0.68, 0.18);
    axeGroup.rotation.x = Math.PI / 2.2;
    const axeShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.07, 1.55, 8),
      darkArmorMat,
    );
    axeShaft.position.y = 0.58;
    const axeBlade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.24, 0.14, 6),
      crimsonSteelMat,
    );
    axeBlade.rotation.z = Math.PI / 2;
    axeBlade.scale.set(1.2, 1, 1.35);
    axeBlade.position.set(0, 1.15, 0.22);
    const axeEdge = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.56, 0.18),
      magmaMat,
    );
    axeEdge.position.set(0, 1.15, 0.44);
    axeGroup.add(axeShaft, axeBlade, axeEdge);

    rightArmPivot.add(rUpper, rFist, axeGroup);
    upperBodyGroup.add(
      torso,
      chestPlate,
      furnaceCore,
      headGroup,
      leftArmPivot,
      rightArmPivot,
    );
    bodyGroup.add(upperBodyGroup);
    orbitGroup = furnaceCore;
    colossusParts = {
      leftLegPivot,
      rightLegPivot,
      upperBodyGroup,
      leftArmPivot,
      rightArmPivot,
      headGroup,
      furnaceCore,
    };
  } else if (kind === 'MonarcaAbissal') {
    const abyssObsidianMat = new THREE.MeshStandardMaterial({
      color: 0x0b0f1c,
      roughness: 0.26,
      metalness: 0.82,
    });
    const royalGoldMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.22,
      metalness: 0.9,
    });
    const crimsonCrystalMat = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xe11d48,
      emissiveIntensity: 2.2,
      roughness: 0.16,
      metalness: 0.35,
    });
    const voidVioletMat = new THREE.MeshStandardMaterial({
      color: 0xc084fc,
      emissive: 0x9333ea,
      emissiveIntensity: 2.0,
      roughness: 0.18,
    });
    flashMaterials.push(abyssObsidianMat, royalGoldMat);

    const buildGreave = (lx: number) => {
      const legPivot = new THREE.Group();
      legPivot.position.set(lx, 1.15, 0);
      const shin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.14, 0.86, 8),
        abyssObsidianMat,
      );
      shin.position.y = -0.45;
      shin.castShadow = true;
      const boot = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.2, 0.48),
        royalGoldMat,
      );
      boot.position.set(0, -0.96, 0.08);
      boot.castShadow = true;
      const kneeSpur = new THREE.Mesh(
        new THREE.ConeGeometry(0.1, 0.28, 4),
        crimsonCrystalMat,
      );
      kneeSpur.rotation.x = 0.45;
      kneeSpur.position.set(0, -0.06, 0.18);
      legPivot.add(shin, boot, kneeSpur);
      bodyGroup.add(legPivot);
      return legPivot;
    };
    const leftLegPivot = buildGreave(-0.36);
    const rightLegPivot = buildGreave(0.36);

    const upperBodyGroup = new THREE.Group();
    upperBodyGroup.position.set(0, 1.24, 0);

    const chest = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.44, 1.24, 8),
      abyssObsidianMat,
    );
    chest.position.y = 0.66;
    chest.castShadow = true;

    const chestTrim = new THREE.Mesh(
      new THREE.TorusGeometry(0.58, 0.06, 8, 24),
      royalGoldMat,
    );
    chestTrim.rotation.x = Math.PI / 2;
    chestTrim.position.y = 1.06;

    const chestCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.28, 0),
      crimsonCrystalMat,
    );
    chestCore.position.set(0, 0.78, 0.56);

    // Ombreiras imperiais
    [-0.8, 0.8].forEach((sx) => {
      const pauldron = new THREE.Mesh(
        new THREE.ConeGeometry(0.34, 0.76, 6),
        abyssObsidianMat,
      );
      pauldron.position.set(sx, 1.22, 0);
      pauldron.rotation.z = sx > 0 ? -0.95 : 0.95;
      pauldron.castShadow = true;
      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.12, 0),
        crimsonCrystalMat,
      );
      gem.position.set(sx * 1.06, 1.38, 0.1);
      upperBodyGroup.add(pauldron, gem);
    });

    // Asas cristalinas articuladas
    const buildWing = (side: -1 | 1) => {
      const wPivot = new THREE.Group();
      wPivot.position.set(side * 0.42, 1.05, -0.34);
      const spar = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 0.08, 0.08),
        royalGoldMat,
      );
      spar.position.set(side * 0.58, 0.26, -0.06);
      spar.rotation.z = side * 0.42;

      for (let f = 0; f < 3; f++) {
        const feather = new THREE.Mesh(
          new THREE.ConeGeometry(0.14 - f * 0.02, 1.35 - f * 0.18, 4),
          f % 2 === 0 ? crimsonCrystalMat : voidVioletMat,
        );
        feather.scale.set(0.35, 1, 1.2);
        feather.position.set(side * (0.48 + f * 0.34), 0.34 - f * 0.24, -0.14);
        feather.rotation.z = side * (-0.55 - f * 0.22);
        feather.rotation.x = -0.25;
        wPivot.add(feather);
      }
      wPivot.add(spar);
      upperBodyGroup.add(wPivot);
      return wPivot;
    };
    const leftWingPivot = buildWing(-1);
    const rightWingPivot = buildWing(1);

    // Cabeça com coroa imperial
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.56, 0.04);
    const helm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.34, 0.5, 8),
      abyssObsidianMat,
    );
    helm.castShadow = true;
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.09, 0.16),
      crimsonCrystalMat,
    );
    visor.position.set(0, 0.02, 0.25);
    const crownBand = new THREE.Mesh(
      new THREE.TorusGeometry(0.31, 0.04, 6, 16),
      royalGoldMat,
    );
    crownBand.rotation.x = Math.PI / 2;
    crownBand.position.y = 0.22;
    [-0.18, 0, 0.18].forEach((cx, idx) => {
      const spike = new THREE.Mesh(
        new THREE.ConeGeometry(0.06, idx === 1 ? 0.52 : 0.36, 4),
        idx === 1 ? crimsonCrystalMat : royalGoldMat,
      );
      spike.position.set(cx, 0.42 + (idx === 1 ? 0.08 : 0), 0.04);
      spike.rotation.z = -cx * 0.8;
      headGroup.add(spike);
    });
    headGroup.add(helm, visor, crownBand);

    // Auréola dupla atrás da coroa
    const haloGroup = new THREE.Group();
    haloGroup.position.set(0, 1.68, -0.3);
    const haloOuter = new THREE.Mesh(
      new THREE.TorusGeometry(0.84, 0.045, 8, 28),
      royalGoldMat,
    );
    const haloInner = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.035, 8, 24),
      crimsonCrystalMat,
    );
    haloGroup.add(haloOuter, haloInner);

    // Braço esquerdo com Estrela do Vazio
    const leftArmPivot = new THREE.Group();
    leftArmPivot.position.set(-0.84, 1.12, 0);
    const lArm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.12, 0.78, 8),
      abyssObsidianMat,
    );
    lArm.position.y = -0.38;
    const voidStar = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.28, 0),
      voidVioletMat,
    );
    voidStar.position.set(-0.1, -0.96, 0.38);
    leftArmPivot.add(lArm, voidStar);

    // Braço direito com Foice Abissal
    const rightArmPivot = new THREE.Group();
    rightArmPivot.position.set(0.84, 1.12, 0);
    const rArm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.12, 0.78, 8),
      abyssObsidianMat,
    );
    rArm.position.y = -0.38;

    const scytheGroup = new THREE.Group();
    scytheGroup.position.set(0.06, -0.82, 0.2);
    scytheGroup.rotation.x = Math.PI / 2.3;
    const scythePole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.055, 2.55, 8),
      royalGoldMat,
    );
    scythePole.position.y = 0.88;
    const scytheHub = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.16, 0),
      abyssObsidianMat,
    );
    scytheHub.position.y = 2.08;
    const scytheBlade = new THREE.Mesh(
      new THREE.TorusGeometry(0.68, 0.09, 6, 18, Math.PI * 0.72),
      crimsonCrystalMat,
    );
    scytheBlade.position.set(0, 1.88, 0.42);
    scytheBlade.rotation.y = Math.PI / 2;
    scytheBlade.rotation.z = -0.35;
    scytheGroup.add(scythePole, scytheHub, scytheBlade);

    rightArmPivot.add(rArm, scytheGroup);
    upperBodyGroup.add(
      chest,
      chestTrim,
      chestCore,
      leftWingPivot,
      rightWingPivot,
      headGroup,
      haloGroup,
      leftArmPivot,
      rightArmPivot,
    );
    bodyGroup.add(upperBodyGroup);
    haloRing = haloGroup;
    orbitGroup = chestCore;
    monarchParts = {
      leftLegPivot,
      rightLegPivot,
      upperBodyGroup,
      leftArmPivot,
      rightArmPivot,
      leftWingPivot,
      rightWingPivot,
      headGroup,
      voidStar,
      chestCore,
    };
  }

  const hpBarGroup = new THREE.Group();
  hpBarGroup.position.y = isBoss
    ? kind === 'MonarcaAbissal'
      ? 4.65
      : 4.35
    : kind === 'ColossoCarmesim'
      ? 2.95
      : kind === 'GuardiaoObsidiana'
        ? 2.75
        : kind === 'SentinelaRunica'
          ? 2.55
          : kind === 'AranhaAbissal'
            ? 1.85
            : 2.05;
  const barWidth = isBoss ? 2.4 : 1.2;
  const fillWidth = isBoss ? 2.3 : 1.14;
  const bg = new THREE.Mesh(
    new THREE.PlaneGeometry(barWidth, isBoss ? 0.22 : 0.14),
    new THREE.MeshBasicMaterial({ color: 0x090d16, side: THREE.DoubleSide }),
  );
  const hpFill = new THREE.Mesh(
    new THREE.PlaneGeometry(fillWidth, isBoss ? 0.15 : 0.09),
    new THREE.MeshBasicMaterial({
      color: isBoss ? 0xf59e0b : 0xef4444,
      side: THREE.DoubleSide,
    }),
  );
  hpFill.position.z = 0.01;
  hpBarGroup.add(bg, hpFill);
  hpBarGroup.visible = isBoss;
  group.add(hpBarGroup);

  return {
    group,
    bodyGroup,
    flashMaterials,
    hpFill,
    hpBarGroup,
    orbitGroup,
    haloRing,
    slimeParts,
    golemParts,
    titanParts,
    specterParts,
    guardianParts,
    overlordParts,
    spiderParts,
    sentinelParts,
    colossusParts,
    monarchParts,
  };
}

export function createOrbMesh(
  kind: ArcaneOrb['kind'],
  visualVariant?: 'biel_ink',
): THREE.Group {
  const group = new THREE.Group();
  if (visualVariant === 'biel_ink') {
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 14, 14),
      new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        emissive: 0x38bdf8,
        emissiveIntensity: 3.1,
        roughness: 0.14,
      }),
    );
    const inkRim = new THREE.Mesh(
      new THREE.SphereGeometry(0.4, 14, 14),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.45,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    const quillRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.036, 8, 20),
      new THREE.MeshBasicMaterial({
        color: 0xa5f3fc,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    quillRing.rotation.x = Math.PI / 2.2;
    group.add(core, inkRim, quillRing);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const drop = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.085, 0),
        new THREE.MeshBasicMaterial({
          color: i === 1 ? 0x818cf8 : 0x38bdf8,
          transparent: true,
          opacity: 0.88,
          depthWrite: false,
        }),
      );
      drop.position.set(Math.cos(a) * 0.34, 0.04, Math.sin(a) * 0.34);
      group.add(drop);
    }
    return group;
  }

  if (kind === 'fireball') {
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.36, 14, 14),
      new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0xf97316,
        emissiveIntensity: 3.4,
        roughness: 0.12,
      }),
    );
    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(0.58, 14, 14),
      new THREE.MeshBasicMaterial({
        color: 0xfb923c,
        transparent: true,
        opacity: 0.48,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.66, 0.055, 8, 22),
      new THREE.MeshBasicMaterial({
        color: 0xef4444,
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    ring.rotation.x = Math.PI / 2.2;
    group.add(core, halo, ring);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.16, 0.46, 6),
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0xfbbf24 : 0xea580c,
          transparent: true,
          opacity: 0.88,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      flame.position.set(Math.cos(a) * 0.34, 0, Math.sin(a) * 0.34);
      flame.rotation.z = -Math.cos(a) * 0.9;
      flame.rotation.x = Math.sin(a) * 0.9;
      group.add(flame);
    }
    return group;
  }

  if (kind === 'ice_spike') {
    const lance = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 1.55, 6),
      new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        emissive: 0x0284c7,
        emissiveIntensity: 2.5,
        roughness: 0.08,
        metalness: 0.15,
      }),
    );
    lance.rotation.x = Math.PI / 2;
    lance.position.z = 0.18;
    const aura = new THREE.Mesh(
      new THREE.ConeGeometry(0.4, 1.85, 6),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.4,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    aura.rotation.x = Math.PI / 2;
    aura.position.z = 0.12;
    const frostRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.38, 0.045, 8, 18),
      new THREE.MeshBasicMaterial({
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.86,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    frostRing.position.z = -0.35;
    group.add(lance, aura, frostRing);
    return group;
  }

  if (kind === 'water_blade') {
    const outerBlade = new THREE.Mesh(
      new THREE.RingGeometry(0.68, 1.65, 22, 1, -Math.PI * 0.38, Math.PI * 0.76),
      new THREE.MeshBasicMaterial({
        color: 0x06b6d4,
        transparent: true,
        opacity: 0.86,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    outerBlade.rotation.x = -Math.PI / 2;
    outerBlade.rotation.z = Math.PI / 2;
    outerBlade.position.z = -0.35;
    const foamCrest = new THREE.Mesh(
      new THREE.RingGeometry(1.18, 1.72, 22, 1, -Math.PI * 0.32, Math.PI * 0.64),
      new THREE.MeshBasicMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    foamCrest.rotation.x = -Math.PI / 2;
    foamCrest.rotation.z = Math.PI / 2;
    foamCrest.position.set(0, 0.06, -0.32);
    const upperRipple = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.38, 18, 1, -Math.PI * 0.28, Math.PI * 0.56),
      new THREE.MeshBasicMaterial({
        color: 0x2dd4bf,
        transparent: true,
        opacity: 0.58,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    upperRipple.rotation.x = -Math.PI / 2;
    upperRipple.rotation.z = Math.PI / 2;
    upperRipple.position.set(0, 0.14, -0.24);
    group.add(outerBlade, foamCrest, upperRipple);
    return group;
  }

  if (kind === 'melee_wave') {
    const outerCrescent = new THREE.Mesh(
      new THREE.RingGeometry(0.62, 1.12, 20, 1, -Math.PI * 0.4, Math.PI * 0.8),
      new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    outerCrescent.rotation.x = -Math.PI / 2;
    outerCrescent.rotation.z = Math.PI / 2;
    outerCrescent.position.y = 0.72;
    const innerEdge = new THREE.Mesh(
      new THREE.RingGeometry(0.84, 1.16, 18, 1, -Math.PI * 0.34, Math.PI * 0.68),
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.94,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    innerEdge.rotation.x = -Math.PI / 2;
    innerEdge.rotation.z = Math.PI / 2;
    innerEdge.position.y = 0.78;
    const groundStreak = new THREE.Mesh(
      new THREE.RingGeometry(0.54, 0.96, 16, 1, -Math.PI * 0.32, Math.PI * 0.64),
      new THREE.MeshBasicMaterial({
        color: 0xfb7185,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    groundStreak.rotation.x = -Math.PI / 2;
    groundStreak.rotation.z = Math.PI / 2;
    groundStreak.position.y = 0.1;
    group.add(outerCrescent, innerEdge, groundStreak);
    return group;
  }

  if (kind === 'herbario_seed') {
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.26, 1),
      new THREE.MeshStandardMaterial({
        color: 0xd1fae5,
        emissive: 0x10b981,
        emissiveIntensity: 3.1,
        roughness: 0.16,
      }),
    );
    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(0.46, 14, 14),
      new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.54, 0.042, 8, 20),
      new THREE.MeshBasicMaterial({
        color: 0x6ee7b7,
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    ring.rotation.x = Math.PI / 2;
    group.add(core, halo, ring);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const petal = new THREE.Mesh(
        new THREE.ConeGeometry(0.11, 0.34, 5),
        new THREE.MeshBasicMaterial({
          color: 0x10b981,
          transparent: true,
          opacity: 0.85,
          depthWrite: false,
        }),
      );
      petal.position.set(Math.cos(a) * 0.28, 0.04, Math.sin(a) * 0.28);
      petal.rotation.z = -Math.cos(a) * 1.1;
      petal.rotation.x = Math.sin(a) * 1.1;
      group.add(petal);
    }
    return group;
  }

  const isDream = kind === 'dream';
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(isDream ? 0.28 : 0.24, 14, 14),
    new THREE.MeshStandardMaterial({
      color: isDream ? 0xfdf4ff : 0xe0f2fe,
      emissive: isDream ? 0xd946ef : 0x38bdf8,
      emissiveIntensity: 3.3,
      roughness: 0.1,
    }),
  );
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(isDream ? 0.48 : 0.42, 14, 14),
    new THREE.MeshBasicMaterial({
      color: isDream ? 0xc084fc : 0x0ea5e9,
      transparent: true,
      opacity: 0.44,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(isDream ? 0.52 : 0.44, 0.038, 8, 20),
    new THREE.MeshBasicMaterial({
      color: isDream ? 0xf5d0fe : 0x7dd3fc,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  ring.rotation.x = Math.PI / 2.4;
  group.add(core, halo, ring);
  return group;
}

function createAxiomPageTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1e1b4b';
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = 'rgba(245, 232, 199, 0.14)';
  ctx.fillRect(24, 24, 464, 464);

  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 8;
  ctx.strokeRect(28, 28, 456, 456);

  ctx.strokeStyle = '#c084fc';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(256, 256, 152, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 5;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const x = 256 + Math.cos(a) * 138;
    const y = 256 + Math.sin(a) * 138;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.stroke();

  ctx.strokeStyle = '#34d399';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(256, 256, 68, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

let cachedAxiomPageTex: THREE.CanvasTexture | null = null;

export function createBielPortalMesh(variant: 'A' | 'B' | 'pending'): THREE.Group {
  const group = new THREE.Group();
  const mainColor =
    variant === 'B' ? 0xa78bfa : variant === 'pending' ? 0x22d3ee : 0x38bdf8;
  const accentColor = variant === 'B' ? 0xc084fc : 0x818cf8;

  const groundRing = new THREE.Mesh(
    new THREE.RingGeometry(0.65, 1.15, 28),
    new THREE.MeshBasicMaterial({
      color: mainColor,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  groundRing.rotation.x = -Math.PI / 2;
  groundRing.position.y = 0.08;

  const coreDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.66, 24),
    new THREE.MeshBasicMaterial({
      color: accentColor,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  coreDisc.rotation.x = -Math.PI / 2;
  coreDisc.position.y = 0.07;

  const arch = new THREE.Mesh(
    new THREE.TorusGeometry(0.82, 0.075, 10, 28),
    new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: mainColor,
      emissiveIntensity: 2.2,
      roughness: 0.2,
    }),
  );
  arch.position.y = 1.1;
  arch.name = 'portalArch';

  const vortex = new THREE.Mesh(
    new THREE.CircleGeometry(0.76, 24),
    new THREE.MeshBasicMaterial({
      color: accentColor,
      transparent: true,
      opacity: variant === 'pending' ? 0.22 : 0.42,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  vortex.position.y = 1.1;
  vortex.name = 'portalVortex';

  const beacon = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.18, 0),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: mainColor,
      emissiveIntensity: 2.6,
    }),
  );
  beacon.position.y = 2.15;
  beacon.name = 'portalBeacon';

  group.add(groundRing, coreDisc, arch, vortex, beacon);
  if (variant === 'B') {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const mote = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.08, 0),
        new THREE.MeshBasicMaterial({
          color: 0xd8b4fe,
          transparent: true,
          opacity: 0.86,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      mote.position.set(Math.cos(a) * 0.95, 1.1 + Math.sin(a) * 0.85, 0);
      group.add(mote);
    }
  }
  return group;
}

export function createBielAxiomZoneMesh(radius: number): THREE.Group {
  const group = new THREE.Group();
  if (!cachedAxiomPageTex) {
    cachedAxiomPageTex = createAxiomPageTexture();
  }

  // Página gigante desenhada no chão (R — Preparação)
  const groundPage = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 1.95, radius * 1.95),
    new THREE.MeshBasicMaterial({
      map: cachedAxiomPageTex,
      color: 0xddd6fe,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  groundPage.rotation.x = -Math.PI / 2;
  groundPage.position.y = 0.08;
  groundPage.name = 'axiomGroundPage';

  // Três anéis de runas (verde, dourado, violeta) girando em direções opostas
  const runeViolet = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.88, radius, 42),
    new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  runeViolet.rotation.x = -Math.PI / 2;
  runeViolet.position.y = 0.1;
  runeViolet.name = 'axiomRuneViolet';

  const runeGold = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.62, radius * 0.74, 8),
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.84,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  runeGold.rotation.x = -Math.PI / 2;
  runeGold.position.y = 0.12;
  runeGold.name = 'axiomRuneGold';

  const runeGreen = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.34, radius * 0.45, 6),
    new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.84,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  runeGreen.rotation.x = -Math.PI / 2;
  runeGreen.position.y = 0.13;
  runeGreen.name = 'axiomRuneGreen';

  // Distorção espacial sutil como linhas redesenhando o cenário
  const distortFrame = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.94, 0.06, 6, 36),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      wireframe: true,
      transparent: true,
      opacity: 0.38,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  distortFrame.rotation.x = Math.PI / 2;
  distortFrame.position.y = 0.45;
  distortFrame.name = 'axiomDistort';

  // Anel de contagem regressiva / compressão inward final
  const chargeDisc = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 0.9, 36),
    new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  chargeDisc.rotation.x = -Math.PI / 2;
  chargeDisc.position.y = 0.11;
  chargeDisc.scale.setScalar(0.05);
  chargeDisc.name = 'axiomCharge';

  group.add(groundPage, runeViolet, runeGold, runeGreen, distortFrame, chargeDisc);
  return group;
}

export function createBielTemporalAnchorMesh(isBoss = false): THREE.Group {
  const group = new THREE.Group();
  const s = isBoss ? 1.42 : 1.0;

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.45 * s, 0.72 * s, 22),
    new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.09;

  // Silhueta dourada transparente representando a memória temporal do alvo
  const silMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const silhouette = new THREE.Group();
  silhouette.name = 'temporalSilhouette';
  silhouette.scale.setScalar(s);

  const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.72, 10), silMat);
  legs.position.y = 0.36;
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.66, 10), silMat);
  torso.position.y = 1.02;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), silMat);
  head.position.y = 1.52;
  const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.56, 8), silMat);
  armL.position.set(-0.3, 1.02, 0);
  armL.rotation.z = 0.22;
  const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.56, 8), silMat);
  armR.position.set(0.3, 1.02, 0);
  armR.rotation.z = -0.22;
  silhouette.add(legs, torso, head, armL, armR);

  group.add(ring, silhouette);
  return group;
}

export function createBielAnnotationBadgesGroup(): THREE.Group {
  const group = new THREE.Group();

  const seedBadge = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.13, 0),
    new THREE.MeshStandardMaterial({
      color: 0x86efac,
      emissive: 0x10b981,
      emissiveIntensity: 2.3,
    }),
  );
  seedBadge.position.set(-0.34, 0, 0);
  seedBadge.name = 'annSeed';
  seedBadge.visible = false;

  const coordBadge = new THREE.Mesh(
    new THREE.TorusGeometry(0.12, 0.032, 6, 14),
    new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: 0x0ea5e9,
      emissiveIntensity: 2.4,
    }),
  );
  coordBadge.position.set(0, 0.08, 0);
  coordBadge.name = 'annCoord';
  coordBadge.visible = false;

  const instantBadge = new THREE.Mesh(
    new THREE.ConeGeometry(0.11, 0.24, 4),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 2.4,
    }),
  );
  instantBadge.position.set(0.34, 0, 0);
  instantBadge.name = 'annInstant';
  instantBadge.visible = false;

  group.add(seedBadge, coordBadge, instantBadge);
  return group;
}

export function createBielWeaverVfx(
  kind:
    | 'seedGermination'
    | 'temporalCast'
    | 'temporalSnapback'
    | 'axiomRupture'
    | 'corr_jardim_impossivel'
    | 'corr_paradoxo_espacial'
    | 'corr_floracao_prematura'
    | 'corr_tese_completa',
  opts?: {
    radius?: number;
    dirX?: number;
    dirZ?: number;
    projected?: boolean;
    empowered?: boolean;
  },
): THREE.Group {
  const group = new THREE.Group();
  const radius = opts?.radius ?? 3.0;

  if (kind === 'seedGermination') {
    const ringColor = opts?.empowered ? 0x34d399 : 0x10b981;
    const baseRing = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.45, radius * 0.98, 28),
      new THREE.MeshBasicMaterial({
        color: ringColor,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    );
    baseRing.rotation.x = -Math.PI / 2;
    baseRing.position.y = 0.12;
    group.add(baseRing);

    // Linhas verdes luminosas rachando o chão
    const crackMat = new THREE.MeshBasicMaterial({
      color: 0x6ee7b7,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    for (let c = 0; c < 6; c++) {
      const ca = (c / 6) * Math.PI * 2 + 0.25;
      const crack = new THREE.Mesh(new THREE.PlaneGeometry(0.11, radius * 0.95), crackMat);
      crack.rotation.x = -Math.PI / 2;
      crack.rotation.z = ca;
      crack.position.set(Math.sin(ca) * radius * 0.46, 0.13, Math.cos(ca) * radius * 0.46);
      group.add(crack);
    }

    const rootMat = new THREE.MeshStandardMaterial({
      color: 0x065f46,
      emissive: 0x10b981,
      emissiveIntensity: 0.95,
      roughness: 0.68,
    });
    const flowerMat = new THREE.MeshBasicMaterial({
      color: 0xf9a8d4,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    const leafMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    const spikeCount = opts?.projected ? 9 : 8;
    const projYaw =
      opts?.projected && opts.dirX !== undefined && opts.dirZ !== undefined
        ? Math.atan2(opts.dirX, opts.dirZ)
        : 0;
    for (let i = 0; i < spikeCount; i++) {
      const mesh = new THREE.Mesh(
        new THREE.ConeGeometry(0.15, 1.1 + (i % 3) * 0.22, 6),
        rootMat,
      );
      let px = 0;
      let pz = 0;
      if (opts?.projected) {
        const dist = 0.65 + (i / spikeCount) * (radius * 1.7);
        const lateral = ((i % 3) - 1) * (radius * 0.24);
        const fwdX = Math.sin(projYaw);
        const fwdZ = Math.cos(projYaw);
        const sideX = Math.cos(projYaw);
        const sideZ = -Math.sin(projYaw);
        px = fwdX * dist + sideX * lateral;
        pz = fwdZ * dist + sideZ * lateral;
        mesh.position.set(px, 0.45, pz);
        mesh.rotation.x = fwdZ * 0.38;
        mesh.rotation.z = -fwdX * 0.38;
      } else {
        const ang = (i / spikeCount) * Math.PI * 2;
        const r = radius * (0.42 + (i % 2) * 0.32);
        px = Math.cos(ang) * r;
        pz = Math.sin(ang) * r;
        mesh.position.set(px, 0.48, pz);
        mesh.rotation.z = -Math.cos(ang) * 0.35;
        mesh.rotation.x = Math.sin(ang) * 0.35;
      }
      group.add(mesh);

      // Folhas e pequenas flores brotando ao redor das raízes
      const leaf = new THREE.Mesh(new THREE.CircleGeometry(0.2, 5), leafMat);
      leaf.position.set(px * 0.92, 0.26, pz * 0.92);
      leaf.rotation.x = -Math.PI / 3;
      leaf.rotation.z = i * 0.9;
      group.add(leaf);

      if (i % 2 === 0) {
        const blossom = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), flowerMat);
        blossom.position.set(px, 0.92, pz);
        group.add(blossom);
      }
    }
    return group;
  }

  if (kind === 'temporalCast') {
    const outer = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.84, radius, 36),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    );
    outer.rotation.x = -Math.PI / 2;
    outer.position.y = 0.12;
    const dial = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.24, radius * 0.36, 12),
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.8,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    );
    dial.rotation.x = -Math.PI / 2;
    dial.position.y = 0.14;
    group.add(outer, dial);

    // Marcadores das 12 horas e ponteiros do relógio no chão
    const markMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    for (let h = 0; h < 12; h++) {
      const a = (h / 12) * Math.PI * 2;
      const tick = new THREE.Mesh(
        new THREE.PlaneGeometry(0.08, h % 3 === 0 ? 0.42 : 0.24),
        markMat,
      );
      tick.rotation.x = -Math.PI / 2;
      tick.rotation.z = -a;
      tick.position.set(Math.sin(a) * radius * 0.72, 0.15, Math.cos(a) * radius * 0.72);
      group.add(tick);
    }
    const hourHand = new THREE.Mesh(new THREE.PlaneGeometry(0.11, radius * 0.46), markMat);
    hourHand.rotation.x = -Math.PI / 2;
    hourHand.position.set(0, 0.16, -radius * 0.22);
    const minHand = new THREE.Mesh(new THREE.PlaneGeometry(0.07, radius * 0.68), markMat);
    minHand.rotation.x = -Math.PI / 2;
    minHand.rotation.z = 1.25;
    minHand.position.set(radius * 0.28, 0.16, -radius * 0.1);
    group.add(hourHand, minHand);
    return group;
  }

  if (kind === 'temporalSnapback' || kind === 'corr_paradoxo_espacial') {
    const col = kind === 'temporalSnapback' ? 0xf59e0b : 0x38bdf8;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.08, 8, 24),
      new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.75;
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.65, 2.2, 14, 1, true),
      new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.46,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    pillar.position.y = 1.1;
    group.add(ring, pillar);
    return group;
  }

  if (kind === 'axiomRupture') {
    const shock = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.45, radius * 1.08, 36),
      new THREE.MeshBasicMaterial({
        color: 0xc084fc,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    );
    shock.rotation.x = -Math.PI / 2;
    shock.position.y = 0.16;
    const goldWave = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.18, radius * 0.58, 28),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    );
    goldWave.rotation.x = -Math.PI / 2;
    goldWave.position.y = 0.22;
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.46, 16, 12),
      new THREE.MeshBasicMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.62,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    dome.position.y = 0.95;
    group.add(shock, goldWave, dome);

    // Fragmentos de símbolos escapando da explosão de luz
    const shardColors = [0x10b981, 0xfbbf24, 0xc084fc, 0x38bdf8];
    for (let s = 0; s < 12; s++) {
      const a = (s / 12) * Math.PI * 2;
      const shard = new THREE.Mesh(
        new THREE.PlaneGeometry(0.32, 0.44),
        new THREE.MeshBasicMaterial({
          color: shardColors[s % shardColors.length],
          transparent: true,
          opacity: 0.9,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      shard.position.set(
        Math.cos(a) * radius * 0.52,
        0.7 + (s % 3) * 0.45,
        Math.sin(a) * radius * 0.52,
      );
      shard.rotation.set(s * 0.7, a, s * 0.5);
      group.add(shard);
    }
    return group;
  }

  if (kind === 'corr_jardim_impossivel') {
    const cageRing = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 1.35, 18),
      new THREE.MeshBasicMaterial({
        color: 0x22c55e,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    cageRing.rotation.x = -Math.PI / 2;
    cageRing.position.y = 0.15;
    group.add(cageRing);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const root = new THREE.Mesh(
        new THREE.ConeGeometry(0.14, 1.45, 5),
        new THREE.MeshStandardMaterial({
          color: 0x15803d,
          emissive: 0x34d399,
          emissiveIntensity: 1.2,
        }),
      );
      root.position.set(Math.cos(a) * 0.65, 0.65, Math.sin(a) * 0.65);
      root.rotation.z = Math.cos(a) * 0.45;
      root.rotation.x = -Math.sin(a) * 0.45;
      group.add(root);
    }
    return group;
  }

  if (kind === 'corr_floracao_prematura') {
    const blast = new THREE.Mesh(
      new THREE.RingGeometry(0.75, 2.35, 24),
      new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    blast.rotation.x = -Math.PI / 2;
    blast.position.y = 0.18;
    const spore = new THREE.Mesh(
      new THREE.SphereGeometry(0.85, 12, 12),
      new THREE.MeshBasicMaterial({
        color: 0xf472b6,
        transparent: true,
        opacity: 0.56,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    spore.position.y = 0.85;
    group.add(blast, spore);
    return group;
  }

  // corr_tese_completa
  const scaleBoost = opts?.empowered ? 1.45 : 1.0;
  const prisma = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.15 * scaleBoost, 0),
    new THREE.MeshBasicMaterial({
      color: 0xe879f9,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  prisma.position.y = 1.45;
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(1.4 * scaleBoost, 0.09, 8, 28),
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.94,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 1.2;
  const wave = new THREE.Mesh(
    new THREE.RingGeometry(0.95 * scaleBoost, 2.35 * scaleBoost, 28),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  wave.rotation.x = -Math.PI / 2;
  wave.position.y = 0.16;
  group.add(prisma, halo, wave);
  return group;
}

let cachedCalligraphicGlyphTex: THREE.CanvasTexture | null = null;
function getCalligraphicGlyphTexture(): THREE.CanvasTexture {
  if (cachedCalligraphicGlyphTex) return cachedCalligraphicGlyphTex;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);
  ctx.strokeStyle = '#7dd3fc';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(64, 56, 26, 0.2, Math.PI * 1.8);
  ctx.moveTo(42, 92);
  ctx.lineTo(86, 36);
  ctx.moveTo(44, 62);
  ctx.lineTo(84, 62);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cachedCalligraphicGlyphTex = tex;
  return tex;
}

export function createBielShowcaseVfx(
  kind:
    | 'inkImpact'
    | 'portalSliceA'
    | 'portalSliceB'
    | 'libraryPortal'
    | 'danceNotes'
    | 'stunOrbit'
    | 'rootBind'
    | 'suppressChains'
    | 'rebirthPages',
): THREE.Group {
  const group = new THREE.Group();

  if (kind === 'inkImpact') {
    const glyphTex = getCalligraphicGlyphTexture();
    const splash = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.64, 16),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    splash.rotation.x = -Math.PI / 2;
    splash.position.y = 0.85;
    group.add(splash);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.3;
      const card = new THREE.Mesh(
        new THREE.PlaneGeometry(0.32, 0.32),
        new THREE.MeshBasicMaterial({
          map: glyphTex,
          color: i % 2 === 0 ? 0x7dd3fc : 0xfbbf24,
          transparent: true,
          opacity: 0.94,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      card.position.set(Math.cos(a) * 0.42, 0.8 + i * 0.18, Math.sin(a) * 0.42);
      card.rotation.y = a;
      group.add(card);
    }
    return group;
  }

  if (kind === 'portalSliceA' || kind === 'portalSliceB') {
    const col = kind === 'portalSliceB' ? 0xa855f7 : 0x38bdf8;
    const slash = new THREE.Mesh(
      new THREE.PlaneGeometry(0.14, 1.85),
      new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.94,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    slash.position.y = 1.25;
    if (kind === 'portalSliceB') {
      slash.rotation.z = 0.65;
      const cross = slash.clone();
      cross.rotation.z = -0.65;
      group.add(cross);
    }
    const core = new THREE.Mesh(
      new THREE.RingGeometry(0.28, 0.72, 20),
      new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.68,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    core.position.y = 1.25;
    group.add(slash, core);
    return group;
  }

  if (kind === 'libraryPortal') {
    // Portal fantástico de biblioteca com livros e folhas flutuando atrás de Biel
    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(1.18, 0.09, 10, 28),
      new THREE.MeshStandardMaterial({
        color: 0xfde68a,
        emissive: 0xf59e0b,
        emissiveIntensity: 2.0,
      }),
    );
    arch.position.set(0, 1.35, -1.05);
    const backdrop = new THREE.Mesh(
      new THREE.CircleGeometry(1.12, 24),
      new THREE.MeshBasicMaterial({
        color: 0x312e81,
        transparent: true,
        opacity: 0.76,
        side: THREE.DoubleSide,
      }),
    );
    backdrop.position.set(0, 1.35, -1.08);
    const innerGlow = new THREE.Mesh(
      new THREE.CircleGeometry(0.92, 24),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.34,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    innerGlow.position.set(0, 1.35, -1.02);
    group.add(arch, backdrop, innerGlow);

    const bookCoverMat = new THREE.MeshStandardMaterial({
      color: 0x7c3aed,
      emissive: 0x4c1d95,
      emissiveIntensity: 0.8,
    });
    const pageMat = new THREE.MeshBasicMaterial({
      color: 0xfef3c7,
      side: THREE.DoubleSide,
    });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const miniBook = new THREE.Group();
      const bCover = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.3), bookCoverMat);
      const bPage = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.26), pageMat);
      bPage.rotation.x = -Math.PI / 2;
      bPage.position.y = 0.025;
      miniBook.add(bCover, bPage);
      miniBook.position.set(Math.cos(a) * 0.75, 1.35 + Math.sin(a) * 0.68, -0.95);
      miniBook.rotation.set(0.3, a, 0.25);
      miniBook.name = `libFloat_${i}`;
      group.add(miniBook);
    }
    return group;
  }

  if (kind === 'danceNotes') {
    const noteColors = [0x38bdf8, 0xfbbf24, 0xc084fc, 0x34d399];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const note = new THREE.Group();
      const mat = new THREE.MeshBasicMaterial({
        color: noteColors[i % noteColors.length],
        transparent: true,
        opacity: 0.92,
      });
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), mat);
      const stem = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.26, 0.028), mat);
      stem.position.set(0.055, 0.13, 0);
      const flag = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.04, 0.028), mat);
      flag.position.set(0.1, 0.24, 0);
      note.add(head, stem, flag);
      note.position.set(Math.cos(a) * 0.78, 1.45 + (i % 3) * 0.28, Math.sin(a) * 0.78);
      note.name = `note_${i}`;
      group.add(note);
    }
    return group;
  }

  if (kind === 'stunOrbit') {
    const glyphTex = getCalligraphicGlyphTexture();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const item =
        i % 2 === 0
          ? new THREE.Mesh(
              new THREE.OctahedronGeometry(0.11, 0),
              new THREE.MeshBasicMaterial({ color: 0xfbbf24 }),
            )
          : new THREE.Mesh(
              new THREE.PlaneGeometry(0.24, 0.24),
              new THREE.MeshBasicMaterial({
                map: glyphTex,
                color: 0x38bdf8,
                transparent: true,
                side: THREE.DoubleSide,
              }),
            );
      item.position.set(Math.cos(a) * 0.45, 2.05, Math.sin(a) * 0.45);
      item.name = `stunItem_${i}`;
      group.add(item);
    }
    return group;
  }

  if (kind === 'rootBind') {
    const rootMat = new THREE.MeshStandardMaterial({
      color: 0x166534,
      emissive: 0x10b981,
      emissiveIntensity: 1.1,
    });
    const groundRing = new THREE.Mesh(
      new THREE.RingGeometry(0.32, 0.78, 22),
      new THREE.MeshBasicMaterial({
        color: 0x10b981,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    groundRing.rotation.x = -Math.PI / 2;
    groundRing.position.y = 0.09;
    group.add(groundRing);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const vine = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.72, 5), rootMat);
      vine.position.set(Math.cos(a) * 0.28, 0.34, Math.sin(a) * 0.28);
      vine.rotation.z = Math.cos(a) * 0.42;
      vine.rotation.x = -Math.sin(a) * 0.42;
      group.add(vine);
    }
    return group;
  }

  if (kind === 'suppressChains') {
    const chainMat = new THREE.MeshStandardMaterial({
      color: 0x3b0764,
      emissive: 0xa855f7,
      emissiveIntensity: 1.8,
      roughness: 0.3,
    });
    const sealMat = new THREE.MeshBasicMaterial({
      color: 0xc084fc,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    // Selos no tronco + anéis prendendo o grimório selado atrás das costas
    const torsoBindA = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 8, 22), chainMat);
    torsoBindA.position.set(0, 1.08, 0);
    torsoBindA.rotation.x = Math.PI / 2 + 0.28;
    const torsoBindB = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.04, 8, 22), chainMat);
    torsoBindB.position.set(0, 1.18, 0);
    torsoBindB.rotation.x = Math.PI / 2 - 0.28;
    const bookLockRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.032, 8, 18), sealMat);
    bookLockRing.position.set(0, 1.16, -0.42);
    bookLockRing.name = 'suppressBookLock';
    const bookLockCross = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.032, 8, 18), sealMat);
    bookLockCross.position.set(0, 1.16, -0.42);
    bookLockCross.rotation.y = Math.PI / 2;
    bookLockCross.name = 'suppressBookLock2';
    group.add(torsoBindA, torsoBindB, bookLockRing, bookLockCross);
    return group;
  }

  // rebirthPages
  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.92, 2.6, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0.44,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  pillar.position.y = 1.3;
  pillar.name = 'rebirthLight';
  group.add(pillar);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const page = new THREE.Mesh(
      new THREE.PlaneGeometry(0.26, 0.34),
      new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xfef3c7 : 0xbae6fd,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    page.position.set(Math.cos(a) * 0.65, 0.25 + (i % 4) * 0.4, Math.sin(a) * 0.65);
    page.name = `rebirthPage_${i}`;
    group.add(page);
  }
  return group;
}

export function createBielSkillVfx(
  kind: 'fireExplosion' | 'stoneRainCircle' | 'fallingBoulder' | 'rockShockwave',
  radius = 3.6,
): THREE.Group {
  const group = new THREE.Group();
  if (kind === 'fireExplosion') {
    const flash = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.42, 14, 14),
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.82,
        depthWrite: false,
      }),
    );
    flash.position.y = 0.65;
    const wave = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.38, radius * 0.92, 28),
      new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    wave.rotation.x = -Math.PI / 2;
    wave.position.y = 0.18;
    const outer = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.82, radius * 1.05, 28),
      new THREE.MeshBasicMaterial({
        color: 0xef4444,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    outer.rotation.x = -Math.PI / 2;
    outer.position.y = 0.12;
    group.add(flash, wave, outer);
    return group;
  }

  if (kind === 'stoneRainCircle') {
    const outer = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.88, radius, 32),
      new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    outer.rotation.x = -Math.PI / 2;
    outer.position.y = 0.08;
    const inner = new THREE.Mesh(
      new THREE.CircleGeometry(radius * 0.88, 28),
      new THREE.MeshBasicMaterial({
        color: 0x78350f,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    inner.rotation.x = -Math.PI / 2;
    inner.position.y = 0.06;
    const rune = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.42, radius * 0.54, 6),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    rune.rotation.x = -Math.PI / 2;
    rune.position.y = 0.1;
    group.add(outer, inner, rune);
    return group;
  }

  if (kind === 'fallingBoulder') {
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.62, 0),
      new THREE.MeshStandardMaterial({
        color: 0x78716c,
        emissive: 0xb45309,
        emissiveIntensity: 0.45,
        roughness: 0.88,
        flatShading: true,
      }),
    );
    rock.scale.set(1.05, 0.92, 1.15);
    const trail = new THREE.Mesh(
      new THREE.ConeGeometry(0.45, 1.35, 8),
      new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
      }),
    );
    trail.position.y = 0.72;
    group.add(rock, trail);
    return group;
  }

  // rockShockwave
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.25, radius * 0.62, 22),
    new THREE.MeshBasicMaterial({
      color: 0xd97706,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.14;
  const crater = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 0.34, 16),
    new THREE.MeshBasicMaterial({
      color: 0x44403c,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  crater.rotation.x = -Math.PI / 2;
  crater.position.y = 0.09;
  group.add(ring, crater);
  return group;
}

export function createFrancisSkillVfx(
  kind:
    | 'seismicCone'
    | 'mountainShatter'
    | 'tectonicCrash'
    | 'colossusAwaken'
    | 'colossusQuake'
    | 'colossusFortress'
    | 'graniteBurst'
    | 'tectonicGroundCrack'
    | 'returnPlatform'
    | 'francisDanceNotes'
    | 'francisStunOrbit'
    | 'francisRootBind'
    | 'francisSuppressChains'
    | 'francisRebirthStones'
    | 'colossusRoots'
    | 'colossusChains'
    | 'colossusDeathBlocks',
  radius = 4.2,
): THREE.Group {
  const group = new THREE.Group();
  if (kind === 'seismicCone') {
    for (let i = 0; i < 3; i++) {
      const rIn = radius * (0.28 + i * 0.22);
      const rOut = rIn + radius * 0.18;
      const arc = new THREE.Mesh(
        new THREE.RingGeometry(rIn, rOut, 24, 1, -Math.PI * 0.28, Math.PI * 0.56),
        new THREE.MeshBasicMaterial({
          color: i === 0 ? 0xfbbf24 : i === 1 ? 0xf59e0b : 0xb45309,
          transparent: true,
          opacity: 0.9 - i * 0.14,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      arc.rotation.x = -Math.PI / 2;
      arc.rotation.z = -Math.PI / 2;
      arc.position.y = 0.12 + i * 0.02;
      group.add(arc);
    }
    // Rachaduras luminosas douradas no cone do Impacto Sísmico
    for (let f = -2; f <= 2; f++) {
      const angle = f * 0.22;
      const crack = new THREE.Mesh(
        new THREE.PlaneGeometry(0.14, radius * 0.88),
        new THREE.MeshBasicMaterial({
          color: 0xfef08a,
          transparent: true,
          opacity: 0.88,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      crack.rotation.x = -Math.PI / 2;
      crack.rotation.z = -angle;
      crack.position.set(Math.sin(angle) * radius * 0.48, 0.11, Math.cos(angle) * radius * 0.48);
      group.add(crack);
    }
    for (let s = 0; s < 5; s++) {
      const angle = ((s - 2) / 2.2) * 0.55;
      const dist = radius * (0.35 + (s % 2) * 0.26);
      const shard = new THREE.Mesh(
        new THREE.ConeGeometry(0.24, 0.72, 5),
        new THREE.MeshStandardMaterial({
          color: 0x78716c,
          emissive: 0xd97706,
          emissiveIntensity: 0.55,
          roughness: 0.85,
          flatShading: true,
        }),
      );
      shard.position.set(Math.sin(angle) * dist, 0.32, Math.cos(angle) * dist);
      shard.rotation.set(0.25, angle, 0.18 * (s % 2 === 0 ? 1 : -1));
      group.add(shard);
    }
    return group;
  }

  if (kind === 'tectonicGroundCrack') {
    for (let i = 0; i < 3; i++) {
      const fissure = new THREE.Mesh(
        new THREE.PlaneGeometry(0.16, 1.35),
        new THREE.MeshBasicMaterial({
          color: i === 1 ? 0xfbbf24 : 0x78350f,
          transparent: true,
          opacity: 0.86,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      fissure.rotation.x = -Math.PI / 2;
      fissure.rotation.z = (i - 1) * 0.35;
      fissure.position.set((i - 1) * 0.26, 0.08, -0.35);
      group.add(fissure);
    }
    for (let r = 0; r < 4; r++) {
      const pebble = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.16, 0),
        new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.9, flatShading: true }),
      );
      pebble.position.set((r - 1.5) * 0.34, 0.25 + (r % 2) * 0.18, -0.6 - r * 0.18);
      group.add(pebble);
    }
    return group;
  }

  if (kind === 'returnPlatform') {
    const slab = new THREE.Mesh(
      new THREE.CylinderGeometry(1.18, 1.38, 0.32, 7),
      new THREE.MeshStandardMaterial({
        color: 0x57534e,
        emissive: 0xd97706,
        emissiveIntensity: 0.4,
        roughness: 0.9,
        flatShading: true,
      }),
    );
    slab.position.y = -0.14;
    slab.name = 'returnStoneSlab';
    group.add(slab);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const crack = new THREE.Mesh(
        new THREE.PlaneGeometry(0.14, 1.65),
        new THREE.MeshBasicMaterial({
          color: 0xfef08a,
          transparent: true,
          opacity: 0.92,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      crack.rotation.x = -Math.PI / 2;
      crack.rotation.z = a;
      crack.position.set(Math.cos(a) * 0.72, 0.07, Math.sin(a) * 0.72);
      group.add(crack);
    }
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.55, 24),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.09;
    group.add(ring);
    return group;
  }

  if (kind === 'francisDanceNotes') {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spark = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.14, 0),
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0xfbbf24 : 0xfef08a,
          transparent: true,
          opacity: 0.85,
        }),
      );
      spark.position.set(Math.cos(a) * 1.1, 1.35 + (i % 3) * 0.35, Math.sin(a) * 1.1);
      group.add(spark);
    }
    return group;
  }

  if (kind === 'francisStunOrbit') {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const star = new THREE.Mesh(
        i % 2 === 0 ? new THREE.OctahedronGeometry(0.13, 0) : new THREE.DodecahedronGeometry(0.11, 0),
        new THREE.MeshStandardMaterial({
          color: i % 2 === 0 ? 0xfef08a : 0x78716c,
          emissive: i % 2 === 0 ? 0xfbbf24 : 0x000000,
          emissiveIntensity: i % 2 === 0 ? 1.8 : 0,
          roughness: 0.6,
          flatShading: true,
        }),
      );
      star.position.set(Math.cos(a) * 0.65, 2.15, Math.sin(a) * 0.65);
      group.add(star);
    }
    return group;
  }

  if (kind === 'francisRootBind' || kind === 'colossusRoots') {
    const scale = kind === 'colossusRoots' ? 1.65 : 1.0;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.24 * scale, 0),
        new THREE.MeshStandardMaterial({
          color: 0x57534e,
          roughness: 0.92,
          flatShading: true,
        }),
      );
      rock.position.set(Math.cos(a) * 0.42 * scale, 0.2 * scale, Math.sin(a) * 0.42 * scale);
      const root = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05 * scale, 0.09 * scale, 0.68 * scale, 6),
        new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 0.85 }),
      );
      root.position.set(Math.cos(a + 0.3) * 0.45 * scale, 0.3 * scale, Math.sin(a + 0.3) * 0.45 * scale);
      root.rotation.z = -Math.cos(a + 0.3) * 0.55;
      root.rotation.x = Math.sin(a + 0.3) * 0.55;
      group.add(rock, root);
    }
    return group;
  }

  if (kind === 'francisSuppressChains' || kind === 'colossusChains') {
    const sc = kind === 'colossusChains' ? 1.68 : 1.0;
    for (let i = 0; i < 3; i++) {
      const chain = new THREE.Mesh(
        new THREE.TorusGeometry((0.58 + (i === 1 ? 0.14 : 0)) * sc, 0.055 * sc, 8, 20),
        new THREE.MeshStandardMaterial({
          color: 0xc084fc,
          emissive: 0x9333ea,
          emissiveIntensity: 1.5,
          metalness: 0.7,
          roughness: 0.25,
        }),
      );
      chain.position.y = (0.45 + i * 0.48) * sc;
      chain.rotation.set(Math.PI / 2 + (i - 1) * 0.22, i * 0.4, 0);
      group.add(chain);
    }
    return group;
  }

  if (kind === 'francisRebirthStones') {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const stone = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.18, 0),
        new THREE.MeshStandardMaterial({
          color: 0x78716c,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.85,
          roughness: 0.8,
          flatShading: true,
        }),
      );
      stone.position.set(Math.cos(a) * 1.15, 0.35 + (i % 4) * 0.35, Math.sin(a) * 1.15);
      stone.name = `rebirthStone_${i}`;
      group.add(stone);
    }
    return group;
  }

  if (kind === 'colossusDeathBlocks') {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const block = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.42, 0.48),
        new THREE.MeshStandardMaterial({
          color: 0x57534e,
          roughness: 0.94,
          flatShading: true,
        }),
      );
      block.position.set(Math.cos(a) * 0.95, 0.24, Math.sin(a) * 0.95);
      block.rotation.set(a * 0.3, a, i * 0.4);
      group.add(block);
    }
    return group;
  }

  if (kind === 'mountainShatter' || kind === 'tectonicCrash' || kind === 'graniteBurst') {
    const colorMain = kind === 'graniteBurst' ? 0xfef08a : kind === 'tectonicCrash' ? 0xea580c : 0xfbbf24;
    const wave = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.35, radius * 0.92, 26),
      new THREE.MeshBasicMaterial({
        color: colorMain,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    wave.rotation.x = -Math.PI / 2;
    wave.position.y = 0.14;
    group.add(wave);

    const shardCount = kind === 'graniteBurst' ? 6 : 8;
    for (let i = 0; i < shardCount; i++) {
      const a = (i / shardCount) * Math.PI * 2;
      const shard = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.24, 0),
        new THREE.MeshStandardMaterial({
          color: 0x78716c,
          emissive: colorMain,
          emissiveIntensity: 0.5,
          roughness: 0.85,
          flatShading: true,
        }),
      );
      shard.position.set(Math.cos(a) * radius * 0.55, 0.45, Math.sin(a) * radius * 0.55);
      group.add(shard);
    }
    return group;
  }

  if (kind === 'colossusFortress') {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.65, radius * 0.95, 6),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.15;
    group.add(ring);
    return group;
  }

  // colossusAwaken or colossusQuake
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.3, radius, 28),
    new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.14;
  const inner = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 0.55, 20),
    new THREE.MeshBasicMaterial({
      color: 0x78350f,
      transparent: true,
      opacity: 0.48,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  inner.rotation.x = -Math.PI / 2;
  inner.position.y = 0.1;
  group.add(ring, inner);
  return group;
}

export function createMartinsRodaCircleMesh(radius = 3.8): THREE.Group {
  const group = new THREE.Group();
  const outerRing = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.9, radius, 40),
    new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.y = 0.08;

  const ivoryRing = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.72, radius * 0.79, 32),
    new THREE.MeshBasicMaterial({
      color: 0xfef3c7,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  ivoryRing.rotation.x = -Math.PI / 2;
  ivoryRing.position.y = 0.09;

  // Geometria afro-brasileira: octógono e estrela de losangos dourados/esmeralda
  const geoStarA = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.44, radius * 0.56, 4),
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  geoStarA.rotation.x = -Math.PI / 2;
  geoStarA.position.y = 0.1;

  const geoStarB = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.44, radius * 0.56, 4),
    new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.68,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  geoStarB.rotation.x = -Math.PI / 2;
  geoStarB.rotation.z = Math.PI / 4;
  geoStarB.position.y = 0.1;

  const groundGlow = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 0.9, 32),
    new THREE.MeshBasicMaterial({
      color: 0x78350f,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  groundGlow.rotation.x = -Math.PI / 2;
  groundGlow.position.y = 0.05;

  group.add(outerRing, ivoryRing, geoStarA, geoStarB, groundGlow);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const diamond = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.05, radius * 0.11, 4),
      new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xfef08a : 0xf97316,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    diamond.rotation.x = -Math.PI / 2;
    diamond.rotation.z = a;
    diamond.position.set(Math.cos(a) * radius * 0.84, 0.11, Math.sin(a) * radius * 0.84);
    group.add(diamond);
  }
  return group;
}

export function createMartinsGuardShieldMesh(): THREE.Group {
  const group = new THREE.Group();
  const arc = new THREE.Mesh(
    new THREE.CylinderGeometry(
      1.05,
      1.05,
      1.35,
      20,
      1,
      true,
      -Math.PI * 0.36,
      Math.PI * 0.72,
    ),
    new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  arc.position.y = 1.08;

  const rimTop = new THREE.Mesh(
    new THREE.TorusGeometry(1.06, 0.032, 8, 22, Math.PI * 0.72),
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    }),
  );
  rimTop.rotation.x = Math.PI / 2;
  rimTop.rotation.z = Math.PI * 0.5 - Math.PI * 0.36;
  rimTop.position.y = 1.65;

  const rimMid = new THREE.Mesh(
    new THREE.TorusGeometry(1.08, 0.04, 8, 22, Math.PI * 0.72),
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    }),
  );
  rimMid.rotation.x = Math.PI / 2;
  rimMid.rotation.z = Math.PI * 0.5 - Math.PI * 0.36;
  rimMid.position.y = 1.08;

  group.add(arc, rimTop, rimMid);
  return group;
}

export function createMartinsSkillVfx(
  kind:
    | 'capoeiraPunch'
    | 'capoeiraElbow'
    | 'capoeiraKick'
    | 'empoweredHit'
    | 'guardBlock'
    | 'guardCounter'
    | 'worldStepFlash'
    | 'worldStepWave'
    | 'rodaStep'
    | 'rodaFinal',
  radius = 3.2,
): THREE.Group {
  const group = new THREE.Group();
  if (kind === 'capoeiraPunch' || kind === 'rodaStep') {
    const slash = new THREE.Mesh(
      new THREE.RingGeometry(0.45, Math.max(1.2, radius * 0.8), 18, 1, -Math.PI * 0.28, Math.PI * 0.56),
      new THREE.MeshBasicMaterial({
        color: kind === 'rodaStep' ? 0xfbbf24 : 0xfef08a,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    slash.rotation.x = -Math.PI / 2;
    slash.rotation.z = -Math.PI / 2;
    slash.position.set(0, 1.05, 0.55);
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 10, 10),
      new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      }),
    );
    core.position.set(0, 1.05, 0.95);
    group.add(slash, core);
    return group;
  }

  if (kind === 'capoeiraElbow') {
    const spinArc = new THREE.Mesh(
      new THREE.RingGeometry(0.6, Math.max(1.45, radius * 0.82), 24, 1, 0, Math.PI * 1.45),
      new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    spinArc.rotation.x = -Math.PI / 2;
    spinArc.position.y = 1.1;
    const inner = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.95, 20),
      new THREE.MeshBasicMaterial({
        color: 0xfef3c7,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    inner.rotation.x = -Math.PI / 2;
    inner.position.y = 0.2;
    group.add(spinArc, inner);
    return group;
  }

  if (kind === 'capoeiraKick') {
    const sweep = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.45, radius, 26),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    sweep.rotation.x = -Math.PI / 2;
    sweep.position.y = 0.85;
    const groundWave = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.25, radius * 0.88, 26),
      new THREE.MeshBasicMaterial({
        color: 0x10b981,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    groundWave.rotation.x = -Math.PI / 2;
    groundWave.position.y = 0.14;
    group.add(sweep, groundWave);
    return group;
  }

  if (kind === 'empoweredHit') {
    const burstRing = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 1.95, 24),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.94,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    burstRing.rotation.x = -Math.PI / 2;
    burstRing.position.set(0, 1.0, 0.65);
    const solarCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.52, 12, 12),
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
      }),
    );
    solarCore.position.set(0, 1.05, 0.8);
    group.add(burstRing, solarCore);
    return group;
  }

  if (kind === 'guardBlock') {
    const flash = new THREE.Mesh(
      new THREE.CylinderGeometry(1.12, 1.12, 1.35, 18, 1, true, -Math.PI * 0.42, Math.PI * 0.84),
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.86,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    flash.position.y = 1.08;
    const shock = new THREE.Mesh(
      new THREE.RingGeometry(0.65, 1.55, 20),
      new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    shock.rotation.x = -Math.PI / 2;
    shock.position.set(0, 0.25, 0.85);
    group.add(flash, shock);
    return group;
  }

  if (kind === 'guardCounter') {
    const cone = new THREE.Mesh(
      new THREE.RingGeometry(0.5, radius * 0.96, 24, 1, -Math.PI * 0.32, Math.PI * 0.64),
      new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    cone.rotation.x = -Math.PI / 2;
    cone.rotation.z = -Math.PI / 2;
    cone.position.y = 0.88;
    const core = new THREE.Mesh(
      new THREE.RingGeometry(0.3, radius * 0.72, 22),
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    core.rotation.x = -Math.PI / 2;
    core.position.set(0, 0.16, 0.9);
    group.add(cone, core);
    return group;
  }

  if (kind === 'worldStepFlash') {
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.85, 2.8, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    pillar.position.y = 1.4;
    const goldHalo = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 1.45, 24),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    goldHalo.rotation.x = -Math.PI / 2;
    goldHalo.position.y = 0.15;
    group.add(pillar, goldHalo);
    return group;
  }

  if (kind === 'worldStepWave') {
    const outer = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.62, radius, 32),
      new THREE.MeshBasicMaterial({
        color: 0xfef3c7,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    outer.rotation.x = -Math.PI / 2;
    outer.position.y = 0.14;
    const inner = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.35, radius * 0.66, 28),
      new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    inner.rotation.x = -Math.PI / 2;
    inner.position.y = 0.18;
    group.add(outer, inner);
    return group;
  }

  // rodaFinal
  const outer = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.52, radius, 36),
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  outer.rotation.x = -Math.PI / 2;
  outer.position.y = 0.16;
  const star = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.25, radius * 0.68, 4),
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  star.rotation.x = -Math.PI / 2;
  star.position.y = 0.2;
  group.add(outer, star);
  return group;
}

export function createMeleeEffectMesh(
  kind:
    | 'punch'
    | 'claw'
    | 'hammer'
    | 'slimeSplash'
    | 'golemSlam'
    | 'titanSlam'
    | 'specterSlash'
    | 'guardianSlash'
    | 'overlordCleave'
    | 'spiderBite'
    | 'sentinelPulse'
    | 'colossusSmash'
    | 'monarchNova',
  opts?: { comboStep?: number; reach?: number; arcAngle?: number },
): THREE.Group {
  const group = new THREE.Group();
  const comboStep = Math.max(1, Math.min(3, Math.round(opts?.comboStep ?? 1)));
  const comboBoost = comboStep === 3 ? 1.28 : comboStep === 2 ? 1.12 : 1.0;
  if (kind === 'spiderBite') {
    [-1, 1].forEach((dir) => {
      const fangArc = new THREE.Mesh(
        new THREE.RingGeometry(0.45, 0.92, 18, 1, -Math.PI * 0.35, Math.PI * 0.7),
        new THREE.MeshBasicMaterial({
          color: 0xf43f5e,
          transparent: true,
          opacity: 0.92,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      fangArc.rotation.x = -Math.PI / 2;
      fangArc.rotation.y = dir * 0.42;
      fangArc.rotation.z = Math.PI / 2;
      fangArc.position.set(dir * 0.16, 0.62, 0.72);
      group.add(fangArc);
    });
    const venomPool = new THREE.Mesh(
      new THREE.RingGeometry(0.32, 0.78, 18),
      new THREE.MeshBasicMaterial({
        color: 0xe11d48,
        transparent: true,
        opacity: 0.68,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    venomPool.rotation.x = -Math.PI / 2;
    venomPool.position.set(0, 0.12, 0.82);
    group.add(venomPool);
    return group;
  }
  if (kind === 'sentinelPulse') {
    const outerPulse = new THREE.Mesh(
      new THREE.RingGeometry(0.62, 1.38, 24),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    outerPulse.rotation.x = -Math.PI / 2;
    outerPulse.position.set(0, 0.95, 0.85);
    const innerPulse = new THREE.Mesh(
      new THREE.RingGeometry(0.28, 0.74, 20),
      new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.86,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    innerPulse.rotation.x = -Math.PI / 2;
    innerPulse.position.set(0, 1.05, 0.85);
    group.add(outerPulse, innerPulse);
    return group;
  }
  if (kind === 'colossusSmash') {
    const magmaRing = new THREE.Mesh(
      new THREE.RingGeometry(0.8, 1.85, 24),
      new THREE.MeshBasicMaterial({
        color: 0xfb923c,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    magmaRing.rotation.x = -Math.PI / 2;
    magmaRing.position.set(0, 0.18, 1.15);
    const crater = new THREE.Mesh(
      new THREE.CircleGeometry(1.18, 20),
      new THREE.MeshBasicMaterial({
        color: 0x991b1b,
        transparent: true,
        opacity: 0.56,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    crater.rotation.x = -Math.PI / 2;
    crater.position.set(0, 0.1, 1.15);
    group.add(magmaRing, crater);
    return group;
  }
  if (kind === 'monarchNova') {
    const scytheArc = new THREE.Mesh(
      new THREE.RingGeometry(1.25, 2.55, 28, 1, -Math.PI * 0.55, Math.PI * 1.1),
      new THREE.MeshBasicMaterial({
        color: 0xf43f5e,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    scytheArc.rotation.x = -Math.PI / 2;
    scytheArc.rotation.y = 0.2;
    scytheArc.rotation.z = Math.PI / 2;
    scytheArc.position.set(0, 1.5, 1.05);

    const goldNova = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 2.45, 28),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.82,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    goldNova.rotation.x = -Math.PI / 2;
    goldNova.position.set(0, 0.22, 1.55);

    const voidDisc = new THREE.Mesh(
      new THREE.CircleGeometry(1.65, 24),
      new THREE.MeshBasicMaterial({
        color: 0x581c87,
        transparent: true,
        opacity: 0.48,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    voidDisc.rotation.x = -Math.PI / 2;
    voidDisc.position.set(0, 0.1, 1.55);
    group.add(scytheArc, goldNova, voidDisc);
    return group;
  }
  if (kind === 'overlordCleave') {
    const crimsonArc = new THREE.Mesh(
      new THREE.RingGeometry(
        1.15,
        2.35,
        28,
        1,
        -Math.PI * 0.48,
        Math.PI * 0.96,
      ),
      new THREE.MeshBasicMaterial({
        color: 0xe11d48,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    crimsonArc.rotation.x = -Math.PI / 2;
    crimsonArc.rotation.y = 0.22;
    crimsonArc.rotation.z = Math.PI / 2;
    crimsonArc.position.set(0, 1.45, 0.95);

    const amethystArc = new THREE.Mesh(
      new THREE.RingGeometry(
        1.35,
        1.95,
        26,
        1,
        -Math.PI * 0.42,
        Math.PI * 0.84,
      ),
      new THREE.MeshBasicMaterial({
        color: 0xa855f7,
        transparent: true,
        opacity: 0.86,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    amethystArc.rotation.x = -Math.PI / 2;
    amethystArc.rotation.y = -0.18;
    amethystArc.rotation.z = Math.PI / 2;
    amethystArc.position.set(0, 1.55, 1.0);

    const abyssShock = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 2.25, 26),
      new THREE.MeshBasicMaterial({
        color: 0xf43f5e,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    abyssShock.rotation.x = -Math.PI / 2;
    abyssShock.position.set(0, 0.2, 1.48);

    const crater = new THREE.Mesh(
      new THREE.CircleGeometry(1.55, 22),
      new THREE.MeshBasicMaterial({
        color: 0x3b0764,
        transparent: true,
        opacity: 0.52,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    crater.rotation.x = -Math.PI / 2;
    crater.position.set(0, 0.1, 1.48);

    group.add(crimsonArc, amethystArc, abyssShock, crater);
    return group;
  }
  if (kind === 'guardianSlash') {
    const slashArc = new THREE.Mesh(
      new THREE.RingGeometry(
        0.78,
        1.48,
        24,
        1,
        -Math.PI * 0.42,
        Math.PI * 0.84,
      ),
      new THREE.MeshBasicMaterial({
        color: 0xe11d48,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    slashArc.rotation.x = -Math.PI / 2;
    slashArc.rotation.y = 0.24;
    slashArc.rotation.z = Math.PI / 2;
    slashArc.position.set(0, 1.12, 0.72);

    const innerSlash = new THREE.Mesh(
      new THREE.RingGeometry(
        0.92,
        1.26,
        22,
        1,
        -Math.PI * 0.36,
        Math.PI * 0.72,
      ),
      new THREE.MeshBasicMaterial({
        color: 0xfb7185,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    innerSlash.rotation.x = -Math.PI / 2;
    innerSlash.rotation.y = 0.24;
    innerSlash.rotation.z = Math.PI / 2;
    innerSlash.position.set(0, 1.18, 0.76);

    const shockRing = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 1.12, 20),
      new THREE.MeshBasicMaterial({
        color: 0xf43f5e,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    shockRing.rotation.x = -Math.PI / 2;
    shockRing.position.set(0, 0.14, 1.08);
    group.add(slashArc, innerSlash, shockRing);
    return group;
  }
  if (kind === 'specterSlash') {
    const slashColors = [0xc084fc, 0xe879f9];
    [-1, 1].forEach((dir, idx) => {
      const arc = new THREE.Mesh(
        new THREE.RingGeometry(
          0.62,
          1.12,
          20,
          1,
          -Math.PI * 0.36,
          Math.PI * 0.72,
        ),
        new THREE.MeshBasicMaterial({
          color: slashColors[idx],
          transparent: true,
          opacity: 0.92,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      arc.rotation.x = -Math.PI / 2;
      arc.rotation.y = dir * 0.34;
      arc.rotation.z = Math.PI / 2;
      arc.position.set(0, 1.08, 0.68);
      group.add(arc);
    });

    const novaRing = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.95, 22),
      new THREE.MeshBasicMaterial({
        color: 0xa855f7,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    novaRing.rotation.x = -Math.PI / 2;
    novaRing.position.set(0, 0.22, 0.85);
    group.add(novaRing);
    return group;
  }
  if (kind === 'titanSlam') {
    const outerWave = new THREE.Mesh(
      new THREE.RingGeometry(1.05, 2.35, 28),
      new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    outerWave.rotation.x = -Math.PI / 2;
    outerWave.position.set(0, 0.18, 1.45);

    const innerWave = new THREE.Mesh(
      new THREE.RingGeometry(0.35, 0.92, 22),
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    innerWave.rotation.x = -Math.PI / 2;
    innerWave.position.set(0, 0.24, 1.45);

    const craterDisc = new THREE.Mesh(
      new THREE.CircleGeometry(1.65, 22),
      new THREE.MeshBasicMaterial({
        color: 0x78716c,
        transparent: true,
        opacity: 0.5,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    craterDisc.rotation.x = -Math.PI / 2;
    craterDisc.position.set(0, 0.08, 1.45);

    group.add(outerWave, innerWave, craterDisc);
    return group;
  }
  if (kind === 'golemSlam') {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 1.28, 20),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, 0.16, 0.92);

    const dustDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.85, 16),
      new THREE.MeshBasicMaterial({
        color: 0xa8a29e,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    dustDisc.rotation.x = -Math.PI / 2;
    dustDisc.position.set(0, 0.08, 0.92);
    group.add(ring, dustDisc);
    return group;
  }
  if (kind === 'slimeSplash') {
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.88, 22),
      ringMat,
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, 0.14, 0.65);

    const puddle = new THREE.Mesh(
      new THREE.CircleGeometry(0.55, 18),
      new THREE.MeshBasicMaterial({
        color: 0xa7f3d0,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    puddle.rotation.x = -Math.PI / 2;
    puddle.position.set(0, 0.08, 0.65);
    group.add(ring, puddle);
    return group;
  }
  if (kind === 'claw') {
    const reach = opts?.reach ?? 3.1;
    const arcAngle = opts?.arcAngle ?? Math.PI * 0.78;
    const mat = new THREE.MeshBasicMaterial({
      color: comboStep === 3 ? 0xf43f5e : comboStep === 2 ? 0xfda4af : 0xfb7185,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    for (let i = -1; i <= 1; i++) {
      const slash = new THREE.Mesh(
        new THREE.RingGeometry(0.95 * comboBoost, 1.34 * comboBoost, 18, 1, -Math.PI * 0.32, Math.PI * 0.64),
        mat.clone(),
      );
      slash.rotation.x = -Math.PI / 2;
      slash.rotation.z = Math.PI / 2 + i * 0.18 + (comboStep === 2 ? 0.2 : 0);
      slash.position.y = 1.05 + i * 0.14;
      group.add(slash);
    }
    const reachSector = new THREE.Mesh(
      new THREE.RingGeometry(reach * 0.38, reach * 0.92, 22, 1, -arcAngle * 0.5, arcAngle),
      new THREE.MeshBasicMaterial({
        color: comboStep === 3 ? 0xf43f5e : 0xfb7185,
        transparent: true,
        opacity: comboStep === 3 ? 0.34 : 0.2,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    reachSector.rotation.x = -Math.PI / 2;
    reachSector.rotation.z = Math.PI / 2;
    reachSector.position.y = 0.08;
    group.add(reachSector);
  } else if (kind === 'hammer') {
    const reach = opts?.reach ?? 3.6;
    const arcAngle = opts?.arcAngle ?? Math.PI * 0.94;
    const slamMat = new THREE.MeshBasicMaterial({
      color: comboStep === 3 ? 0xef4444 : 0xf97316,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const wave = new THREE.Mesh(
      new THREE.RingGeometry(0.65 * comboBoost, 1.85 * comboBoost, 24, 1, -Math.PI * 0.45, Math.PI * 0.9),
      slamMat,
    );
    wave.rotation.x = -Math.PI / 2;
    wave.rotation.z = Math.PI / 2;
    wave.position.set(0, 0.35, 1.0);
    const crater = new THREE.Mesh(
      new THREE.CircleGeometry(1.15 * comboBoost, 20),
      new THREE.MeshBasicMaterial({
        color: comboStep === 3 ? 0xfef08a : 0xfdba74,
        transparent: true,
        opacity: comboStep === 3 ? 0.62 : 0.48,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    crater.rotation.x = -Math.PI / 2;
    crater.position.set(0, 0.12, 1.7);
    const reachSector = new THREE.Mesh(
      new THREE.RingGeometry(reach * 0.32, reach * 0.94, 24, 1, -arcAngle * 0.5, arcAngle),
      new THREE.MeshBasicMaterial({
        color: comboStep === 3 ? 0xfbbf24 : 0xf97316,
        transparent: true,
        opacity: comboStep === 3 ? 0.36 : 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    reachSector.rotation.x = -Math.PI / 2;
    reachSector.rotation.z = Math.PI / 2;
    reachSector.position.y = 0.08;
    group.add(wave, crater, reachSector);
  } else {
    const reach = opts?.reach ?? 3.1;
    const arcAngle = opts?.arcAngle ?? Math.PI * 0.78;
    const shockMat = new THREE.MeshBasicMaterial({
      color: comboStep === 3 ? 0xf59e0b : 0xfbbf24,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const wave = new THREE.Mesh(
      new THREE.RingGeometry(0.55 * comboBoost, 1.18 * comboBoost, 20, 1, -Math.PI * 0.35, Math.PI * 0.7),
      shockMat,
    );
    wave.rotation.x = -Math.PI / 2;
    wave.rotation.z = Math.PI / 2 + (comboStep === 2 ? 0.22 : 0);
    wave.position.set(0, 1.05, 0.8);
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.32 * comboBoost, 12, 12),
      new THREE.MeshBasicMaterial({
        color: comboStep === 3 ? 0xfef9c3 : 0xfef08a,
        transparent: true,
        opacity: 0.78,
      }),
    );
    core.position.set(0, 1.05, 1.45);
    const reachSector = new THREE.Mesh(
      new THREE.RingGeometry(reach * 0.35, reach * 0.92, 22, 1, -arcAngle * 0.5, arcAngle),
      new THREE.MeshBasicMaterial({
        color: comboStep === 3 ? 0xf59e0b : 0xfbbf24,
        transparent: true,
        opacity: comboStep === 3 ? 0.34 : 0.2,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    reachSector.rotation.x = -Math.PI / 2;
    reachSector.rotation.z = Math.PI / 2;
    reachSector.position.y = 0.08;
    group.add(wave, core, reachSector);
  }
  return group;
}

export function createDropMesh(kind: DropKind): THREE.Group {
  const group = new THREE.Group();
  const colorHex = DROP_META[kind].color;

  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.32, 0),
    new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 1.45,
      roughness: 0.18,
      metalness: 0.35,
    }),
  );
  crystal.position.y = 0.48;
  crystal.castShadow = true;

  const ringGeo = new THREE.RingGeometry(0.38, 0.52, 24);
  ringGeo.rotateX(-Math.PI / 2);
  const ring = new THREE.Mesh(
    ringGeo,
    new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  ring.position.y = 0.04;

  group.add(crystal, ring);
  return group;
}

export function createAltarGroup(runeTex: THREE.Texture): {
  group: THREE.Group;
  obelisk: THREE.Mesh;
  runeDisc: THREE.Mesh;
  ringA: THREE.Mesh;
  ringB: THREE.Mesh;
} {
  const group = new THREE.Group();

  const darkSlateMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.82,
    metalness: 0.14,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.74,
    metalness: 0.16,
  });
  const carvedStoneMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.66,
    metalness: 0.2,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.45,
    metalness: 0.72,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.24,
    metalness: 0.88,
  });
  const emberGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.95,
    roughness: 0.2,
    metalness: 0.35,
  });
  const bannerMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    roughness: 0.78,
    metalness: 0.08,
  });

  // Plataforma octagonal escalonada com borda chanfrada
  const baseOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(3.85, 4.25, 0.24, 8),
    darkSlateMat,
  );
  baseOuter.position.y = 0.12;
  baseOuter.rotation.y = Math.PI / 8;
  baseOuter.receiveShadow = true;

  const outerCurbRing = new THREE.Mesh(
    new THREE.TorusGeometry(3.96, 0.09, 6, 8),
    stoneMat,
  );
  outerCurbRing.rotation.x = Math.PI / 2;
  outerCurbRing.rotation.z = Math.PI / 8;
  outerCurbRing.position.y = 0.21;

  // Soleiras cardinais rebaixadas indicando as 4 entradas da clareira
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const threshold = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 0.14, 0.62),
      carvedStoneMat,
    );
    threshold.position.set(Math.cos(a) * 3.88, 0.12, Math.sin(a) * 3.88);
    threshold.rotation.y = -a + Math.PI / 2;
    threshold.receiveShadow = true;
    group.add(threshold);
  }

  const baseInner = new THREE.Mesh(
    new THREE.CylinderGeometry(2.42, 2.72, 0.22, 8),
    stoneMat,
  );
  baseInner.position.y = 0.35;
  baseInner.rotation.y = Math.PI / 8;
  baseInner.receiveShadow = true;

  const innerBrassRim = new THREE.Mesh(
    new THREE.TorusGeometry(2.44, 0.045, 6, 8),
    goldMat,
  );
  innerBrassRim.rotation.x = Math.PI / 2;
  innerBrassRim.rotation.z = Math.PI / 8;
  innerBrassRim.position.y = 0.46;

  const runeMat = new THREE.MeshBasicMaterial({
    map: runeTex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const runeDisc = new THREE.Mesh(new THREE.CircleGeometry(3.58, 48), runeMat);
  runeDisc.rotation.x = -Math.PI / 2;
  runeDisc.position.y = 0.255;

  // Pedestal central da forja arcana com contrafortes e braseiro
  const pedestalBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.76, 0.94, 0.28, 8),
    darkSlateMat,
  );
  pedestalBase.position.y = 0.6;
  pedestalBase.rotation.y = Math.PI / 8;
  pedestalBase.castShadow = true;
  pedestalBase.receiveShadow = true;

  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.54, 0.7, 0.86, 8),
    carvedStoneMat,
  );
  pedestal.position.y = 1.12;
  pedestal.rotation.y = Math.PI / 8;
  pedestal.castShadow = true;

  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const rib = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.78, 0.38),
      darkSlateMat,
    );
    rib.position.set(Math.cos(a) * 0.68, 0.94, Math.sin(a) * 0.68);
    rib.rotation.y = -a + Math.PI / 2;
    rib.castShadow = true;

    const rivet = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.16), goldMat);
    rivet.position.set(Math.cos(a) * 0.73, 1.32, Math.sin(a) * 0.73);
    rivet.rotation.y = -a + Math.PI / 2;
    group.add(rib, rivet);
  }

  const brazierBowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.78, 0.56, 0.22, 8),
    goldMat,
  );
  brazierBowl.position.y = 1.62;
  brazierBowl.rotation.y = Math.PI / 8;
  brazierBowl.castShadow = true;

  const brazierCore = new THREE.Mesh(
    new THREE.CircleGeometry(0.62, 16),
    emberGlowMat,
  );
  brazierCore.rotation.x = -Math.PI / 2;
  brazierCore.position.y = 1.735;

  const trim = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.055, 8, 24), goldMat);
  trim.rotation.x = Math.PI / 2;
  trim.position.y = 1.54;

  const lowerTrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.79, 0.04, 6, 16),
    goldMat,
  );
  lowerTrim.rotation.x = Math.PI / 2;
  lowerTrim.position.y = 0.74;

  // Cristal obelisco central multifacetado com coroa e fragmentos orbitais filhos
  const obelisk = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.5, 0),
    new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.55,
      roughness: 0.16,
      metalness: 0.58,
    }),
  );
  obelisk.position.y = 2.55;
  obelisk.castShadow = true;

  const crystalCrown = new THREE.Mesh(
    new THREE.TorusGeometry(0.58, 0.032, 6, 16),
    goldMat,
  );
  crystalCrown.rotation.x = Math.PI / 2;
  obelisk.add(crystalCrown);

  for (let s = 0; s < 4; s++) {
    const sa = (s * Math.PI) / 2;
    const shard = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.1, 0),
      emberGlowMat,
    );
    shard.position.set(Math.cos(sa) * 0.7, 0.04 * (s % 2 === 0 ? 1 : -1), Math.sin(sa) * 0.7);
    shard.scale.set(0.7, 1.45, 0.7);
    obelisk.add(shard);
  }

  // Anéis rúnicos giratórios em torno do obelisco
  const ringA = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.042, 8, 24), goldMat);
  ringA.position.y = 2.55;
  const ringB = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.034, 8, 24), goldMat);
  ringB.position.y = 2.55;
  ringB.rotation.x = Math.PI / 3;

  // 4 Pilares diagonais com lanternas suspensas e estandartes
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const px = Math.cos(a) * 3.15;
    const pz = Math.sin(a) * 3.15;
    const inX = -Math.cos(a);
    const inZ = -Math.sin(a);

    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(0.66, 0.34, 0.66),
      darkSlateMat,
    );
    plinth.position.set(px, 0.36, pz);
    plinth.rotation.y = -a + Math.PI / 4;
    plinth.castShadow = true;
    plinth.receiveShadow = true;

    const baseCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.32, 0.16, 8),
      goldMat,
    );
    baseCollar.position.set(px, 0.58, pz);

    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.26, 1.82, 8),
      carvedStoneMat,
    );
    pillar.position.set(px, 1.54, pz);
    pillar.castShadow = true;

    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.18, 0.56),
      darkSlateMat,
    );
    cap.position.set(px, 2.52, pz);
    cap.rotation.y = -a + Math.PI / 4;
    cap.castShadow = true;

    const finial = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 0.34, 4),
      goldMat,
    );
    finial.position.set(px, 2.78, pz);
    finial.rotation.y = -a;

    // Braço de ferro forjado projetando a lanterna para dentro do altar
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.54), ironMat);
    arm.position.set(px + inX * 0.25, 2.52, pz + inZ * 0.25);
    arm.rotation.y = Math.atan2(inX, inZ);

    const cage = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.15, 0.3, 6, 1, true),
      ironMat,
    );
    cage.position.set(px + inX * 0.45, 2.26, pz + inZ * 0.45);

    const lantern = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.14, 0),
      emberGlowMat,
    );
    lantern.position.set(px + inX * 0.45, 2.26, pz + inZ * 0.45);

    const bannerBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.36, 6),
      goldMat,
    );
    bannerBar.rotation.z = Math.PI / 2;
    bannerBar.rotation.y = Math.atan2(inX, inZ);
    bannerBar.position.set(px + inX * 0.26, 2.02, pz + inZ * 0.26);

    const banner = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.7, 0.045),
      bannerMat,
    );
    banner.position.set(px + inX * 0.26, 1.66, pz + inZ * 0.26);
    banner.lookAt(0, 1.66, 0);

    group.add(
      plinth,
      baseCollar,
      pillar,
      cap,
      finial,
      arm,
      cage,
      lantern,
      bannerBar,
      banner,
    );
  }

  const altarLight = new THREE.PointLight(0xfbbf24, 3.4, 15, 1.55);
  altarLight.position.set(0, 3.25, 0);

  group.add(
    baseOuter,
    outerCurbRing,
    baseInner,
    innerBrassRim,
    runeDisc,
    pedestalBase,
    pedestal,
    brazierBowl,
    brazierCore,
    trim,
    lowerTrim,
    obelisk,
    ringA,
    ringB,
    altarLight,
  );
  return { group, obelisk, runeDisc, ringA, ringB };
}

export function createCitySanctuaryGroup(runeTex: THREE.Texture): {
  group: THREE.Group;
  crystal: THREE.Mesh;
  ringA: THREE.Mesh;
  ringB: THREE.Mesh;
  runeDisc: THREE.Mesh;
  beaconLight: THREE.PointLight;
} {
  const group = new THREE.Group();

  const marbleMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.38,
    metalness: 0.14,
  });
  const slateTrimMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.65,
    metalness: 0.25,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.42,
    metalness: 0.78,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.24,
    metalness: 0.88,
  });
  const bannerMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    roughness: 0.72,
    metalness: 0.1,
  });
  const azureGlowMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x0284c7,
    emissiveIntensity: 1.85,
    roughness: 0.18,
    metalness: 0.45,
  });

  // Plataforma monumental octagonal da Praça Real
  const baseOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(4.05, 4.5, 0.24, 8),
    slateTrimMat,
  );
  baseOuter.position.y = 0.12;
  baseOuter.rotation.y = Math.PI / 8;
  baseOuter.receiveShadow = true;

  const outerRim = new THREE.Mesh(
    new THREE.TorusGeometry(4.1, 0.075, 6, 8),
    brassMat,
  );
  outerRim.rotation.x = Math.PI / 2;
  outerRim.rotation.z = Math.PI / 8;
  outerRim.position.y = 0.23;

  // Degraus cardinais reais para acesso suave
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 0.15, 0.68),
      marbleMat,
    );
    step.position.set(Math.cos(a) * 4.18, 0.11, Math.sin(a) * 4.18);
    step.rotation.y = -a + Math.PI / 2;
    step.receiveShadow = true;
    group.add(step);
  }

  const baseInner = new THREE.Mesh(
    new THREE.CylinderGeometry(2.85, 3.25, 0.22, 8),
    marbleMat,
  );
  baseInner.position.y = 0.34;
  baseInner.rotation.y = Math.PI / 8;
  baseInner.receiveShadow = true;

  const innerGoldTrim = new THREE.Mesh(
    new THREE.TorusGeometry(2.86, 0.05, 6, 8),
    brassMat,
  );
  innerGoldTrim.rotation.x = Math.PI / 2;
  innerGoldTrim.rotation.z = Math.PI / 8;
  innerGoldTrim.position.y = 0.45;

  const runeMat = new THREE.MeshBasicMaterial({
    map: runeTex,
    color: 0x7dd3fc,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const runeDisc = new THREE.Mesh(new THREE.CircleGeometry(3.88, 48), runeMat);
  runeDisc.rotation.x = -Math.PI / 2;
  runeDisc.position.y = 0.245;

  // Pedestal central real com contrafortes de mármore e bacia arcana
  const pedestalBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.84, 1.02, 0.3, 8),
    slateTrimMat,
  );
  pedestalBase.position.y = 0.6;
  pedestalBase.rotation.y = Math.PI / 8;
  pedestalBase.castShadow = true;
  pedestalBase.receiveShadow = true;

  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.8, 0.94, 8),
    marbleMat,
  );
  pedestal.position.y = 1.18;
  pedestal.rotation.y = Math.PI / 8;
  pedestal.castShadow = true;

  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const buttress = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.88, 0.42),
      marbleMat,
    );
    buttress.position.set(Math.cos(a) * 0.74, 0.98, Math.sin(a) * 0.74);
    buttress.rotation.y = -a + Math.PI / 2;
    buttress.castShadow = true;

    const filigree = new THREE.Mesh(
      new THREE.BoxGeometry(0.27, 0.14, 0.18),
      brassMat,
    );
    filigree.position.set(Math.cos(a) * 0.79, 1.38, Math.sin(a) * 0.79);
    filigree.rotation.y = -a + Math.PI / 2;
    group.add(buttress, filigree);
  }

  const basin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.86, 0.64, 0.24, 8),
    brassMat,
  );
  basin.position.y = 1.72;
  basin.rotation.y = Math.PI / 8;
  basin.castShadow = true;

  const basinCore = new THREE.Mesh(
    new THREE.CircleGeometry(0.68, 20),
    azureGlowMat,
  );
  basinCore.rotation.x = -Math.PI / 2;
  basinCore.position.y = 1.845;

  const trim = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.06, 8, 24), brassMat);
  trim.rotation.x = Math.PI / 2;
  trim.position.y = 1.6;

  // Cristal celeste central com coroa e fragmentos orbitais filhos
  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.54, 0),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 1.65,
      roughness: 0.16,
      metalness: 0.55,
    }),
  );
  crystal.position.y = 2.68;
  crystal.castShadow = true;

  const crystalBelt = new THREE.Mesh(
    new THREE.TorusGeometry(0.64, 0.036, 8, 16),
    brassMat,
  );
  crystalBelt.rotation.x = Math.PI / 2;
  crystal.add(crystalBelt);

  for (let s = 0; s < 4; s++) {
    const sa = (s * Math.PI) / 2;
    const shard = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.11, 0),
      azureGlowMat,
    );
    shard.position.set(Math.cos(sa) * 0.76, 0.05 * (s % 2 === 0 ? 1 : -1), Math.sin(sa) * 0.76);
    shard.scale.set(0.68, 1.5, 0.68);
    crystal.add(shard);
  }

  const ringA = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.052, 8, 28), brassMat);
  ringA.position.y = 2.68;
  const ringB = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.042, 8, 28), brassMat);
  ringB.position.y = 2.68;
  ringB.rotation.x = Math.PI / 3;

  for (let n = 0; n < 4; n++) {
    const na = (n * Math.PI) / 2;
    const nodeA = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), azureGlowMat);
    nodeA.position.set(Math.cos(na) * 0.98, Math.sin(na) * 0.98, 0);
    ringA.add(nodeA);
  }

  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.95,
    roughness: 0.2,
  });

  // 4 Pilares monumentais de mármore, gaiolas de lanterna e estandartes reais
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const px = Math.cos(a) * 3.45;
    const pz = Math.sin(a) * 3.45;
    const inX = -Math.cos(a);
    const inZ = -Math.sin(a);

    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(0.74, 0.4, 0.74),
      slateTrimMat,
    );
    plinth.position.set(px, 0.38, pz);
    plinth.rotation.y = -a + Math.PI / 4;
    plinth.castShadow = true;
    plinth.receiveShadow = true;

    const baseCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.35, 0.18, 8),
      brassMat,
    );
    baseCollar.position.set(px, 0.66, pz);

    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.27, 2.2, 8),
      marbleMat,
    );
    pillar.position.set(px, 1.82, pz);
    pillar.castShadow = true;

    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.22, 0.64), brassMat);
    cap.position.set(px, 3.0, pz);
    cap.rotation.y = -a + Math.PI / 4;
    cap.castShadow = true;

    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.38, 4), brassMat);
    finial.position.set(px, 3.3, pz);
    finial.rotation.y = -a;

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.56), ironMat);
    arm.position.set(px + inX * 0.28, 3.0, pz + inZ * 0.28);
    arm.rotation.y = Math.atan2(inX, inZ);

    const cage = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.16, 0.34, 6, 1, true),
      ironMat,
    );
    cage.position.set(px + inX * 0.5, 2.72, pz + inZ * 0.5);

    const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), lanternMat);
    lantern.position.set(px + inX * 0.5, 2.72, pz + inZ * 0.5);

    const bannerBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 0.42, 6),
      brassMat,
    );
    bannerBar.rotation.z = Math.PI / 2;
    bannerBar.rotation.y = Math.atan2(inX, inZ);
    bannerBar.position.set(px + inX * 0.29, 2.52, pz + inZ * 0.29);

    const banner = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.92, 0.055), bannerMat);
    banner.position.set(px + inX * 0.29, 2.04, pz + inZ * 0.29);
    banner.lookAt(0, 2.04, 0);

    const bannerTrim = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.065), brassMat);
    bannerTrim.position.set(px + inX * 0.29, 1.58, pz + inZ * 0.29);
    bannerTrim.lookAt(0, 1.58, 0);

    group.add(
      plinth,
      baseCollar,
      pillar,
      cap,
      finial,
      arm,
      cage,
      lantern,
      bannerBar,
      banner,
      bannerTrim,
    );
  }

  const beaconLight = new THREE.PointLight(0xfde68a, 4.0, 22, 1.4);
  beaconLight.position.set(0, 3.7, 0);

  group.add(
    baseOuter,
    outerRim,
    baseInner,
    innerGoldTrim,
    runeDisc,
    pedestalBase,
    pedestal,
    basin,
    basinCore,
    trim,
    crystal,
    ringA,
    ringB,
    beaconLight,
  );
  return { group, crystal, ringA, ringB, runeDisc, beaconLight };
}

export function createBarrierGroup(options?: {
  accentColor?: number;
  emissiveColor?: number;
  shieldColor?: number;
  halfSpan?: number;
}): {
  group: THREE.Group;
  shield: THREE.Mesh;
  runeRing: THREE.Mesh;
} {
  const accentColor = options?.accentColor ?? 0xa855f7;
  const emissiveColor = options?.emissiveColor ?? 0x7e22ce;
  const shieldColor = options?.shieldColor ?? 0x9333ea;
  const halfSpan = options?.halfSpan ?? 3.85;

  const group = new THREE.Group();

  const pillarMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.72,
    metalness: 0.25,
  });
  const capMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: emissiveColor,
    emissiveIntensity: 1.8,
    roughness: 0.2,
    metalness: 0.4,
  });

  [-halfSpan, halfSpan].forEach((px) => {
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.56, 0.4, 8),
      pillarMat,
    );
    base.position.set(px, 0.2, 0);
    base.castShadow = true;

    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.36, 2.7, 8),
      pillarMat,
    );
    pillar.position.set(px, 1.55, 0);
    pillar.castShadow = true;

    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), capMat);
    gem.position.set(px, 3.18, 0);

    group.add(base, pillar, gem);
  });

  const shieldMat = new THREE.MeshBasicMaterial({
    color: shieldColor,
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const shield = new THREE.Mesh(
    new THREE.PlaneGeometry(halfSpan * 2 - 0.2, 2.8),
    shieldMat,
  );
  shield.position.set(0, 1.48, 0);

  const runeRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.88, 0.06, 10, 32),
    capMat,
  );
  runeRing.position.set(0, 1.55, 0);

  group.add(shield, runeRing);
  return { group, shield, runeRing };
}

export function createGrassTuftGeometry(
  bladeCount: number,
  baseHeight: number,
  bladeWidth: number,
  spreadRadius: number,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  // Cores lineares para gradiente raiz -> ponta (oclusão natural no solo)
  const rootColor = new THREE.Color(0x364d24);
  const midLowColor = new THREE.Color(0x5e8c38);
  const midHighColor = new THREE.Color(0x8bc34a);
  const tipColor = new THREE.Color(0xb8e66b);
  const segColors = [rootColor, midLowColor, midHighColor, tipColor];

  const heights = [0, 0.34, 0.7, 1.0];
  const widthFactors = [1.0, 0.78, 0.42];
  const bendFactors = [0.0, 0.14, 0.46, 1.0];

  let vertexOffset = 0;

  for (let b = 0; b < bladeCount; b++) {
    const angle =
      (b / bladeCount) * Math.PI * 2 + Math.sin(b * 12.7 + bladeCount) * 0.45;
    const radialDist =
      spreadRadius * (0.25 + ((b * 0.6180339887) % 1) * 0.75);
    const ox = Math.cos(angle) * radialDist;
    const oz = Math.sin(angle) * radialDist;

    const yaw = angle + Math.sin(b * 5.3) * 0.55;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);

    const h = baseHeight * (0.78 + ((b * 0.37) % 1) * 0.44);
    const w = bladeWidth * (0.85 + ((b * 0.53) % 1) * 0.32);
    const arch = h * (0.28 + ((b * 0.71) % 1) * 0.24);

    // 3 pares de vértices (base, meio-baixo, meio-alto) + 1 vértice de ponta
    for (let lvl = 0; lvl < 3; lvl++) {
      const halfW = w * 0.5 * widthFactors[lvl];
      const py = h * heights[lvl];
      const forward = arch * bendFactors[lvl];

      // Esquerda e direita no espaço local da folha, rotacionados por yaw
      const lxL = -halfW * cosY - forward * sinY + ox;
      const lzL = -halfW * sinY + forward * cosY + oz;
      const lxR = halfW * cosY - forward * sinY + ox;
      const lzR = halfW * sinY + forward * cosY + oz;

      positions.push(lxL, py, lzL);
      colors.push(segColors[lvl].r, segColors[lvl].g, segColors[lvl].b);

      positions.push(lxR, py, lzR);
      colors.push(segColors[lvl].r, segColors[lvl].g, segColors[lvl].b);
    }

    // Ponta da folha
    const tipForward = arch * bendFactors[3];
    const tx = -tipForward * sinY + ox;
    const tz = tipForward * cosY + oz;
    positions.push(tx, h, tz);
    colors.push(tipColor.r, tipColor.g, tipColor.b);

    // Quad 0 (nível 0 -> nível 1)
    indices.push(
      vertexOffset + 0,
      vertexOffset + 1,
      vertexOffset + 2,
      vertexOffset + 1,
      vertexOffset + 3,
      vertexOffset + 2,
    );
    // Quad 1 (nível 1 -> nível 2)
    indices.push(
      vertexOffset + 2,
      vertexOffset + 3,
      vertexOffset + 4,
      vertexOffset + 3,
      vertexOffset + 5,
      vertexOffset + 4,
    );
    // Triângulo da ponta (nível 2 -> ponta)
    indices.push(vertexOffset + 4, vertexOffset + 5, vertexOffset + 6);

    vertexOffset += 7;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

export interface NpcRig {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  propGroup: THREE.Group;
  markerGroup: THREE.Group;
  markerMat: THREE.MeshStandardMaterial;
  auraRing: THREE.Mesh;
  shadow: THREE.Mesh;
}

export function createNpcMesh(
  npcId: NpcId,
  shadowTex: THREE.Texture,
): NpcRig {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const shadow = createContactShadow(shadowTex, 0.92);
  group.add(shadow);

  const palette =
    npcId === 'npc_p1'
      ? {
          robe: 0x065f46,
          trim: 0x34d399,
          cape: 0x047857,
          skin: 0xf1c27d,
          metal: 0xd97706,
          accent: 0x34d399,
        }
      : npcId === 'npc_p2'
        ? {
            robe: 0x3b0764,
            trim: 0xc084fc,
            cape: 0x581c87,
            skin: 0xe9d5ff,
            metal: 0x94a3b8,
            accent: 0xc084fc,
          }
        : {
            robe: 0x450a0a,
            trim: 0xf43f5e,
            cape: 0x1e1b2e,
            skin: 0xd6d3d1,
            metal: 0x475569,
            accent: 0xf43f5e,
          };

  const auraMat = new THREE.MeshBasicMaterial({
    color: palette.accent,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
  });
  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.15, 28),
    auraMat,
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.03;
  group.add(auraRing);

  const robeMat = new THREE.MeshStandardMaterial({
    color: palette.robe,
    roughness: 0.65,
    metalness: 0.12,
  });
  const capeMat = new THREE.MeshStandardMaterial({
    color: palette.cape,
    roughness: 0.72,
    metalness: 0.08,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: palette.trim,
    emissive: palette.trim,
    emissiveIntensity: 0.55,
    roughness: 0.3,
    metalness: 0.35,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: palette.skin,
    roughness: 0.58,
    metalness: 0.05,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: palette.metal,
    roughness: 0.32,
    metalness: 0.72,
  });

  // Botas e túnica inferior ancoradas no solo (y = 0)
  const bootGeo = new THREE.BoxGeometry(0.24, 0.24, 0.34);
  const leftBoot = new THREE.Mesh(bootGeo, metalMat);
  leftBoot.position.set(-0.18, 0.12, 0.02);
  leftBoot.castShadow = true;
  const rightBoot = new THREE.Mesh(bootGeo, metalMat);
  rightBoot.position.set(0.18, 0.12, 0.02);
  rightBoot.castShadow = true;

  const skirt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.44, 0.78, 12),
    robeMat,
  );
  skirt.position.y = 0.52;
  skirt.castShadow = true;

  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.34, 0.58, 12),
    robeMat,
  );
  torso.position.y = 1.12;
  torso.castShadow = true;

  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.33, 0.33, 0.1, 12),
    trimMat,
  );
  belt.position.y = 0.88;

  const cape = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 1.05, 0.09),
    capeMat,
  );
  cape.position.set(0, 0.92, -0.32);
  cape.rotation.x = 0.14;
  cape.castShadow = true;

  // Cabeça articulada no pescoço (y = 1.4) + olhos luminosos
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.4, 0);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.26, 14, 12),
    skinMat,
  );
  head.position.y = 0.22;
  head.castShadow = true;

  const eyeGeo = new THREE.SphereGeometry(0.036, 8, 8);
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: palette.accent,
    emissiveIntensity: 1.4,
    roughness: 0.15,
  });
  const lEye = new THREE.Mesh(eyeGeo, eyeMat);
  lEye.position.set(-0.09, 0.24, 0.23);
  const rEye = new THREE.Mesh(eyeGeo, eyeMat);
  rEye.position.set(0.09, 0.24, 0.23);
  headGroup.add(head, lEye, rEye);

  // Adorno de cabeça e ombros exclusivo por bioma
  if (npcId === 'npc_p1') {
    const hood = new THREE.Mesh(
      new THREE.ConeGeometry(0.33, 0.48, 10),
      capeMat,
    );
    hood.position.set(0, 0.5, -0.02);
    hood.rotation.x = -0.15;
    hood.castShadow = true;
    const leafCrest = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.11, 0),
      trimMat,
    );
    leafCrest.scale.set(0.7, 1.5, 0.4);
    leafCrest.position.set(0.16, 0.55, 0.08);
    leafCrest.rotation.z = -0.4;
    headGroup.add(hood, leafCrest);
  } else if (npcId === 'npc_p2') {
    const circlet = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.035, 8, 18),
      metalMat,
    );
    circlet.rotation.x = Math.PI / 2;
    circlet.position.set(0, 0.38, 0);
    const crownGem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.09, 0),
      trimMat,
    );
    crownGem.position.set(0, 0.44, 0.24);
    headGroup.add(circlet, crownGem);
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.28, 0.22, 10),
      capeMat,
    );
    collar.position.set(0, 1.42, -0.06);
    bodyGroup.add(collar);
  } else {
    const helm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.29, 0.28, 8),
      metalMat,
    );
    helm.position.set(0, 0.38, 0);
    const hornGeo = new THREE.ConeGeometry(0.07, 0.34, 6);
    const lHorn = new THREE.Mesh(hornGeo, trimMat);
    lHorn.position.set(-0.24, 0.54, 0);
    lHorn.rotation.z = 0.55;
    const rHorn = new THREE.Mesh(hornGeo, trimMat);
    rHorn.position.set(0.24, 0.54, 0);
    rHorn.rotation.z = -0.55;
    headGroup.add(helm, lHorn, rHorn);
    const pauldronGeo = new THREE.BoxGeometry(0.26, 0.22, 0.3);
    const lPauldron = new THREE.Mesh(pauldronGeo, metalMat);
    lPauldron.position.set(-0.38, 1.32, 0);
    lPauldron.rotation.z = 0.22;
    const rPauldron = new THREE.Mesh(pauldronGeo, metalMat);
    rPauldron.position.set(0.38, 1.32, 0);
    rPauldron.rotation.z = -0.22;
    bodyGroup.add(lPauldron, rPauldron);
  }

  // Braços articulados nos ombros
  const armGeo = new THREE.CapsuleGeometry(0.085, 0.34, 4, 8);
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.38, 1.24, 0.02);
  const leftArm = new THREE.Mesh(armGeo, robeMat);
  leftArm.position.set(0, -0.18, 0.04);
  leftArm.rotation.z = 0.2;
  leftArmPivot.add(leftArm);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.38, 1.24, 0.02);
  const rightArm = new THREE.Mesh(armGeo, robeMat);
  rightArm.position.set(0, -0.14, 0.12);
  rightArm.rotation.x = -0.45;
  rightArm.rotation.z = -0.15;
  rightArmPivot.add(rightArm);

  // Objeto característico na mão direita do NPC
  const propGroup = new THREE.Group();
  propGroup.position.set(0.08, -0.28, 0.26);
  if (npcId === 'npc_p1') {
    const staff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.05, 1.7, 7),
      new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.85 }),
    );
    staff.position.y = 0.05;
    const lantern = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.16, 0),
      trimMat,
    );
    lantern.position.set(0, 0.92, 0.14);
    propGroup.add(staff, lantern);
  } else if (npcId === 'npc_p2') {
    const cover = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.08, 0.28),
      capeMat,
    );
    const pages = new THREE.Mesh(
      new THREE.BoxGeometry(0.31, 0.06, 0.23),
      new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0xa855f7,
        emissiveIntensity: 0.35,
      }),
    );
    pages.position.y = 0.03;
    const rune = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.1, 0),
      trimMat,
    );
    rune.position.y = 0.25;
    propGroup.add(cover, pages, rune);
  } else {
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.05, 2.05, 8),
      metalMat,
    );
    shaft.position.y = 0.15;
    const blade = new THREE.Mesh(
      new THREE.ConeGeometry(0.22, 0.56, 4),
      trimMat,
    );
    blade.position.y = 1.24;
    propGroup.add(shaft, blade);
  }
  rightArmPivot.add(propGroup);

  bodyGroup.add(
    leftBoot,
    rightBoot,
    skirt,
    torso,
    belt,
    cape,
    headGroup,
    leftArmPivot,
    rightArmPivot,
  );

  // Marcador flutuante de missão acima da cabeça (! / ?)
  const markerGroup = new THREE.Group();
  markerGroup.position.set(0, 2.55, 0);
  const markerMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.5,
    roughness: 0.2,
    metalness: 0.3,
  });
  const markerBar = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.16, 0),
    markerMat,
  );
  markerBar.scale.set(0.7, 1.5, 0.7);
  markerBar.position.y = 0.16;
  const markerDot = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.09, 0),
    markerMat,
  );
  markerDot.position.y = -0.14;
  markerGroup.add(markerBar, markerDot);
  group.add(markerGroup);

  return {
    group,
    bodyGroup,
    headGroup,
    leftArmPivot,
    rightArmPivot,
    propGroup,
    markerGroup,
    markerMat,
    auraRing,
    shadow,
  };
}

export function createEnemyProjectileMesh(
  kind: EnemyProjectile['kind'],
): THREE.Group {
  const group = new THREE.Group();
  const palette: Record<
    EnemyProjectile['kind'],
    { core: number; glow: number; radius: number }
  > = {
    amethyst: { core: 0xe879f9, glow: 0x9333ea, radius: 0.26 },
    runic: { core: 0x38bdf8, glow: 0xfacc15, radius: 0.28 },
    boss_void: { core: 0xf43f5e, glow: 0x7e22ce, radius: 0.36 },
    boss_crimson: { core: 0xfb7185, glow: 0xe11d48, radius: 0.38 },
    boss_emerald: { core: 0x4ade80, glow: 0xf59e0b, radius: 0.34 },
  };
  const cfg = palette[kind] ?? palette.amethyst;

  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(cfg.radius, 1),
    new THREE.MeshStandardMaterial({
      color: cfg.core,
      emissive: cfg.core,
      emissiveIntensity: 2.9,
      roughness: 0.14,
    }),
  );
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(cfg.radius * 1.75, 12, 12),
    new THREE.MeshBasicMaterial({
      color: cfg.glow,
      transparent: true,
      opacity: 0.46,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(cfg.radius * 1.45, cfg.radius * 0.14, 8, 18),
    new THREE.MeshBasicMaterial({
      color: cfg.core,
      transparent: true,
      opacity: 0.84,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const tail = new THREE.Mesh(
    new THREE.ConeGeometry(cfg.radius * 0.82, cfg.radius * 2.8, 8),
    new THREE.MeshBasicMaterial({
      color: cfg.glow,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  tail.rotation.x = -Math.PI / 2;
  tail.position.z = -cfg.radius * 1.4;

  group.add(core, halo, collar, tail);
  return group;
}

export function createEnemyTelegraphMesh(
  kind: EnemyTelegraph['kind'],
  radius: number,
  dx = 0,
  dz = 0,
): THREE.Group {
  const group = new THREE.Group();
  const colorMap: Record<EnemyTelegraph['kind'], { ring: number; fill: number }> = {
    slam: { ring: 0xf59e0b, fill: 0xf97316 },
    charge: { ring: 0xf43f5e, fill: 0xe11d48 },
    void_rupture: { ring: 0xc084fc, fill: 0x9333ea },
    abyssal_nova: { ring: 0xfb7185, fill: 0xbe123c },
  };
  const colors = colorMap[kind] ?? colorMap.slam;
  const safeRadius = Math.max(0.8, radius);

  const outerRing = new THREE.Mesh(
    new THREE.RingGeometry(safeRadius * 0.9, safeRadius, 40),
    new THREE.MeshBasicMaterial({
      color: colors.ring,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.y = 0.095;

  const telegraphMat = new THREE.ShaderMaterial({
    uniforms: {
      uProgress: { value: 0.05 },
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(colors.fill) },
      uRingColor: { value: new THREE.Color(colors.ring) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uProgress;
      uniform float uTime;
      uniform vec3 uColor;
      uniform vec3 uRingColor;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;
        float angle = atan(p.y, p.x);
        float ticks = smoothstep(0.75, 0.98, sin(angle * 12.0 + uTime * 3.5)) * smoothstep(0.84, 0.96, r);
        float fillWave = step(r, clamp(uProgress, 0.05, 1.0));
        float waveEdge = smoothstep(0.08, 0.0, abs(r - clamp(uProgress, 0.05, 1.0)));
        float borderGlow = smoothstep(0.78, 0.98, r);
        float baseAlpha = 0.14 + fillWave * (0.24 + 0.16 * uProgress) + waveEdge * 0.42 + borderGlow * 0.25 + ticks * 0.3;
        vec3 col = mix(uColor, uRingColor, clamp(borderGlow + waveEdge * 0.7, 0.0, 1.0));
        gl_FragColor = vec4(col, clamp(baseAlpha, 0.0, 0.85));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const shaderDisc = new THREE.Mesh(
    new THREE.PlaneGeometry(safeRadius * 1.94, safeRadius * 1.94),
    telegraphMat,
  );
  shaderDisc.rotation.x = -Math.PI / 2;
  shaderDisc.position.y = 0.085;
  group.userData.telegraphMat = telegraphMat;

  group.add(outerRing, shaderDisc);

  if (kind === 'charge' && (Math.abs(dx) > 0.001 || Math.abs(dz) > 0.001)) {
    const len = Math.max(3.2, safeRadius * 2.1);
    const lane = new THREE.Mesh(
      new THREE.PlaneGeometry(safeRadius * 1.15, len),
      new THREE.MeshBasicMaterial({
        color: colors.fill,
        transparent: true,
        opacity: 0.28,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    lane.rotation.x = -Math.PI / 2;
    lane.rotation.z = -Math.atan2(dx, dz);
    lane.position.set(
      Math.sin(Math.atan2(dx, dz)) * (len * 0.45),
      0.088,
      Math.cos(Math.atan2(dx, dz)) * (len * 0.45),
    );
    group.add(lane);
  }

  return group;
}

export function createTaigaSkillVfx(
  kind:
    | 'slash1'
    | 'slash2'
    | 'guardianCast'
    | 'guardianBlast'
    | 'flameDash'
    | 'celestialJudgement'
    | 'transformed'
    | 'tigerClaw1'
    | 'tigerClaw2'
    | 'roarWindup'
    | 'roarBlast'
    | 'hunterLeapStart'
    | 'hunterLeapImpact'
    | 'leapReset'
    | 'predatorImpact'
    | 'predatorClaw'
    | 'predatorBite'
    | 'huntMarkProc',
  radius = 3.2,
): THREE.Group {
  const group = new THREE.Group();
  const r = Math.max(0.9, radius);

  if (kind === 'slash1' || kind === 'slash2') {
    const rev = kind === 'slash2';
    const outer = new THREE.Mesh(
      new THREE.RingGeometry(r * 0.44, r, 32),
      new THREE.MeshBasicMaterial({
        color: rev ? 0xf97316 : 0xfbbf24,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    outer.rotation.x = -Math.PI / 2;
    outer.position.y = 0.88;
    const inner = new THREE.Mesh(
      new THREE.RingGeometry(r * 0.18, r * 0.56, 26),
      new THREE.MeshBasicMaterial({
        color: rev ? 0xfef08a : 0xfef3c7,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    inner.rotation.x = -Math.PI / 2;
    inner.position.y = 0.22;
    group.add(outer, inner);
    return group;
  }

  if (kind === 'guardianCast') {
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(0.75, 1.45, 24),
      new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.24;
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(1.18, 16, 12),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.36,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    dome.position.y = 1.0;
    group.add(halo, dome);
    return group;
  }

  if (kind === 'guardianBlast' || kind === 'celestialJudgement' || kind === 'roarBlast') {
    const colA =
      kind === 'roarBlast'
        ? 0xf59e0b
        : kind === 'celestialJudgement'
          ? 0xfef08a
          : 0xfbbf24;
    const colB =
      kind === 'roarBlast'
        ? 0xef4444
        : kind === 'celestialJudgement'
          ? 0xf97316
          : 0xfef08a;
    const wave = new THREE.Mesh(
      new THREE.RingGeometry(r * 0.45, r, 36),
      new THREE.MeshBasicMaterial({
        color: colA,
        transparent: true,
        opacity: 0.94,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    wave.rotation.x = -Math.PI / 2;
    wave.position.y = 0.2;
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(r * 0.65, 28),
      new THREE.MeshBasicMaterial({
        color: colB,
        transparent: true,
        opacity: 0.44,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.14;
    group.add(wave, disc);
    if (kind === 'celestialJudgement') {
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.95, 3.6, 16, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xfef08a,
          transparent: true,
          opacity: 0.65,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      pillar.position.y = 1.8;
      group.add(pillar);
    }
    return group;
  }

  if (kind === 'transformed') {
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 1.35, 4.2, 20, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    pillar.position.y = 2.0;
    const burst = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 3.2, 32),
      new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    burst.rotation.x = -Math.PI / 2;
    burst.position.y = 0.22;
    group.add(pillar, burst);
    return group;
  }

  if (kind === 'flameDash' || kind === 'hunterLeapStart') {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 1.55, 24),
      new THREE.MeshBasicMaterial({
        color: kind === 'flameDash' ? 0xf97316 : 0xfbbf24,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.18;
    group.add(ring);
    return group;
  }

  if (kind === 'tigerClaw1' || kind === 'tigerClaw2' || kind === 'predatorClaw') {
    const tilt = kind === 'tigerClaw2' ? -0.42 : 0.42;
    for (const offset of [-0.18, 0, 0.18]) {
      const arc = new THREE.Mesh(
        new THREE.RingGeometry(0.55, Math.max(1.3, r * 0.85), 18, 1, -Math.PI * 0.28, Math.PI * 0.56),
        new THREE.MeshBasicMaterial({
          color: kind === 'predatorClaw' ? 0xfef08a : 0xf97316,
          transparent: true,
          opacity: 0.94,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      arc.rotation.x = -Math.PI / 2;
      arc.rotation.y = tilt;
      arc.rotation.z = -Math.PI / 2;
      arc.position.set(offset, 0.82 + offset * 0.2, 0.52);
      group.add(arc);
    }
    return group;
  }

  if (kind === 'roarWindup') {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.55, r * 0.92, 28),
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.68,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.15;
    group.add(ring);
    return group;
  }

  if (kind === 'hunterLeapImpact' || kind === 'predatorImpact' || kind === 'leapReset') {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(r * 0.35, r, 28),
      new THREE.MeshBasicMaterial({
        color: kind === 'leapReset' ? 0x34d399 : 0xfbbf24,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.18;
    group.add(ring);
    return group;
  }

  // predatorBite | huntMarkProc
  const core = new THREE.Mesh(
    new THREE.RingGeometry(0.4, 1.55, 22),
    new THREE.MeshBasicMaterial({
      color: kind === 'predatorBite' ? 0xef4444 : 0xfbbf24,
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  core.rotation.x = -Math.PI / 2;
  core.position.y = 0.85;
  const flash = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 10, 8),
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
    }),
  );
  flash.position.y = 0.95;
  group.add(core, flash);
  return group;
}

export function createTaigaFireTrailMesh(radius = 1.65): THREE.Group {
  const group = new THREE.Group();
  const r = Math.max(0.8, radius);
  const pool = new THREE.Mesh(
    new THREE.CircleGeometry(r, 24),
    new THREE.MeshBasicMaterial({
      color: 0xea580c,
      transparent: true,
      opacity: 0.44,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = 0.08;

  const rim = new THREE.Mesh(
    new THREE.RingGeometry(r * 0.72, r, 24),
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  rim.rotation.x = -Math.PI / 2;
  rim.position.y = 0.11;
  group.add(pool, rim);
  return group;
}

export function createTaigaEnemyStatusGroup(): THREE.Group {
  const group = new THREE.Group();

  const huntMark = new THREE.Group();
  huntMark.name = 'huntMark';
  huntMark.visible = false;
  const fangMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xef4444,
    emissiveIntensity: 2.4,
  });
  for (const s of [-1, 1]) {
    const fang = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.34, 4), fangMat);
    fang.rotation.x = Math.PI;
    fang.rotation.z = s * 0.18;
    fang.position.set(s * 0.11, 0, 0);
    huntMark.add(fang);
  }
  const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), fangMat);
  crest.position.set(0, 0.22, 0);
  huntMark.add(crest);

  const stunRing = new THREE.Group();
  stunRing.name = 'stunRing';
  stunRing.visible = false;
  const starMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfbbf24,
    emissiveIntensity: 2.3,
  });
  for (let i = 0; i < 3; i++) {
    const ang = (i * Math.PI * 2) / 3;
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), starMat);
    star.position.set(Math.cos(ang) * 0.36, 0.26, Math.sin(ang) * 0.36);
    stunRing.add(star);
  }

  group.add(huntMark, stunRing);
  return group;
}





