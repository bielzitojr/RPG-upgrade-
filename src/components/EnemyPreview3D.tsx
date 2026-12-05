import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  applySlimeSoftBodyPose,
  createEnemyMesh,
  EnemyRig,
  preloadSlimeModel,
} from '../game/models';
import {
  DEFAULT_PRO_PIXELIZER_SETTINGS,
  ProPixelizerEffect,
  ProPixelizerSettings,
} from '../game/proPixelizer';
import {
  createSlimeSoftBodyState,
  DEFAULT_SLIME_SOFT_BODY_CONFIG,
  evaluateSlimeAttackCycle,
  evaluateSlimeMoveCycle,
  resetSlimeSoftBodyState,
  SlimeAttackPhase,
  SlimeSoftBodyState,
  stepSlimeSoftBodyPhysics,
} from '../game/slimeSoftBody';
import { createContactShadowTexture } from '../game/textures';
import { EnemyKind } from '../game/types';

export type EnemyAnimMode = 'parado' | 'movimento' | 'ataque' | 'morte';

export const ENEMIES_WITH_DEATH_ANIM: readonly EnemyKind[] = [
  'SlimeMusgo',
  'GolemBroto',
  'TitaClareira',
  'EspectroAmetista',
  'GuardiaoObsidiana',
  'SenhorObsidiana',
  'AranhaAbissal',
  'SentinelaRunica',
  'ColossoCarmesim',
  'MonarcaAbissal',
];

interface EnemyPreview3DProps {
  enemyKind: EnemyKind;
  isBoss: boolean;
  animMode?: EnemyAnimMode;
  proPixelizer?: ProPixelizerSettings;
}

function getCameraFraming(kind: EnemyKind): {
  dist: number;
  targetY: number;
  camY: number;
} {
  switch (kind) {
    case 'SlimeMusgo':
      return { dist: 2.9, targetY: 0.55, camY: 1.45 };
    case 'GolemBroto':
      return { dist: 3.6, targetY: 0.95, camY: 1.9 };
    case 'EspectroAmetista':
      return { dist: 3.7, targetY: 1.15, camY: 2.0 };
    case 'GuardiaoObsidiana':
      return { dist: 4.1, targetY: 1.2, camY: 2.2 };
    case 'TitaClareira':
      return { dist: 6.2, targetY: 1.85, camY: 3.1 };
    case 'SenhorObsidiana':
      return { dist: 6.5, targetY: 1.95, camY: 3.25 };
    case 'AranhaAbissal':
      return { dist: 3.5, targetY: 0.72, camY: 1.75 };
    case 'SentinelaRunica':
      return { dist: 4.0, targetY: 1.25, camY: 2.05 };
    case 'ColossoCarmesim':
      return { dist: 4.5, targetY: 1.35, camY: 2.35 };
    case 'MonarcaAbissal':
      return { dist: 6.9, targetY: 2.1, camY: 3.45 };
  }
}

function disposeRigObject(scene: THREE.Scene, rig: EnemyRig): void {
  rig.group.userData.__disposed = true;
  scene.remove(rig.group);
  rig.group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      if (!m.geometry?.userData?.__sharedGlbAsset) {
        m.geometry?.dispose();
      }
      if (Array.isArray(m.material)) {
        m.material.forEach((mt) => mt.dispose());
      } else {
        m.material?.dispose();
      }
    }
  });
}

function prepareRigOpacity(rig: EnemyRig): void {
  rig.group.userData.__deathOpacityPrepared = true;
  rig.group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const mat of mats) {
        if (!mat) continue;
        if (mat.userData.__deathBaseOpacity === undefined) {
          mat.userData.__deathBaseOpacity = mat.opacity;
        }
        mat.transparent = true;
      }
    }
  });
}

function setRigDeathOpacity(rig: EnemyRig, alpha: number): void {
  const clamped = Math.max(0, Math.min(1, alpha));
  rig.group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const mat of mats) {
        if (!mat) continue;
        const base =
          typeof mat.userData.__deathBaseOpacity === 'number'
            ? mat.userData.__deathBaseOpacity
            : 1;
        mat.opacity = base * clamped;
      }
    }
  });
}

export function EnemyPreview3D({
  enemyKind,
  isBoss,
  animMode = 'parado',
  proPixelizer = DEFAULT_PRO_PIXELIZER_SETTINGS,
}: EnemyPreview3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const rigRef = useRef<EnemyRig | null>(null);
  const framingRef = useRef(getCameraFraming(enemyKind));
  const sceneRef = useRef<THREE.Scene | null>(null);
  const shadowTexRef = useRef<THREE.Texture | null>(null);
  const kindRef = useRef<EnemyKind>(enemyKind);
  const animModeRef = useRef<EnemyAnimMode>(animMode);
  const proPixelizerRef = useRef<ProPixelizerSettings>(proPixelizer);
  const elapsedRef = useRef(0);
  const slimeClockRef = useRef(0);
  const slimeTravelDistRef = useRef(0);
  const slimePrevMoveLandedRef = useRef(false);
  const slimePrevAtkImpactRef = useRef(false);
  const slimePrevDeathShockRef = useRef(false);
  const slimeSoftBodyRef = useRef<SlimeSoftBodyState>(createSlimeSoftBodyState());
  const yawRef = useRef(0.45);
  const deathLoopCountRef = useRef(0);
  const prevKindRef = useRef<EnemyKind>(enemyKind);

  useEffect(() => {
    proPixelizerRef.current = proPixelizer;
  }, [proPixelizer]);

  useEffect(() => {
    const kindChanged = prevKindRef.current !== enemyKind;
    prevKindRef.current = enemyKind;
    kindRef.current = enemyKind;
    animModeRef.current = animMode;
    framingRef.current = getCameraFraming(enemyKind);
    elapsedRef.current = 0;
    slimeClockRef.current = 0;
    slimeTravelDistRef.current = 0;
    slimePrevMoveLandedRef.current = false;
    slimePrevAtkImpactRef.current = false;
    slimePrevDeathShockRef.current = false;
    resetSlimeSoftBodyState(slimeSoftBodyRef.current);
    deathLoopCountRef.current = 0;
    if (kindChanged) {
      yawRef.current = 0.45;
    }

    const scene = sceneRef.current;
    const shadowTex = shadowTexRef.current;
    if (!scene || !shadowTex) return;

    if (rigRef.current) {
      disposeRigObject(scene, rigRef.current);
      rigRef.current = null;
    }

    const nextRig = createEnemyMesh(enemyKind, shadowTex);
    nextRig.hpBarGroup.visible = false;
    nextRig.group.position.set(0, 0, 0);
    nextRig.group.userData.ppCategory = 'actor';
    if (animMode === 'morte') {
      prepareRigOpacity(nextRig);
    }
    scene.add(nextRig.group);
    rigRef.current = nextRig;
  }, [enemyKind, animMode]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(
      Math.max(1, container.clientWidth),
      Math.max(1, container.clientHeight),
    );
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x09101f);
    sceneRef.current = scene;

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x1e293b, 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.0);
    keyLight.position.set(4.5, 8.0, 5.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(512, 512);
    keyLight.shadow.camera.left = -3.5;
    keyLight.shadow.camera.right = 3.5;
    keyLight.shadow.camera.top = 4.5;
    keyLight.shadow.camera.bottom = -3.5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.75);
    rimLight.position.set(-5.0, 4.0, -5.0);
    scene.add(rimLight);

    const drawSize = new THREE.Vector2();
    renderer.getDrawingBufferSize(drawSize);
    const ppEffect = new ProPixelizerEffect(renderer, drawSize.x, drawSize.y);

    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(2.05, 2.35, 0.24, 32),
      new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.78,
        metalness: 0.2,
      }),
    );
    plinth.position.y = -0.12;
    plinth.receiveShadow = true;
    plinth.userData.ppCategory = 'terrain';
    scene.add(plinth);

    const plinthRing = new THREE.Mesh(
      new THREE.RingGeometry(1.92, 2.02, 36),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide,
      }),
    );
    plinthRing.rotation.x = -Math.PI / 2;
    plinthRing.position.y = 0.005;
    plinthRing.userData.ppSkipMetadata = true;
    scene.add(plinthRing);

    const shadowTex = createContactShadowTexture();
    shadowTexRef.current = shadowTex;

    void preloadSlimeModel();
    const initialRig = createEnemyMesh(kindRef.current, shadowTex);
    initialRig.hpBarGroup.visible = false;
    initialRig.group.userData.ppCategory = 'actor';
    if (animModeRef.current === 'morte') {
      prepareRigOpacity(initialRig);
    }
    scene.add(initialRig.group);
    rigRef.current = initialRig;

    const initialFraming = framingRef.current;
    const camera = new THREE.PerspectiveCamera(
      40,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      50,
    );
    let curDist = initialFraming.dist;
    let curTargetY = initialFraming.targetY;
    let curCamY = initialFraming.camY;
    let dragging = false;
    let lastPointerX = 0;

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      lastPointerX = e.clientX;
      renderer.domElement.setPointerCapture?.(e.pointerId);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastPointerX;
      lastPointerX = e.clientX;
      yawRef.current += dx * 0.012;
    };
    const onPointerUp = () => {
      dragging = false;
    };

    const canvas = renderer.domElement;
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const resize = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.getDrawingBufferSize(drawSize);
      ppEffect.setSize(drawSize.x, drawSize.y);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const mode = animModeRef.current;
      const kind = kindRef.current;

      if (mode !== 'parado') {
        elapsedRef.current += dt;
      }
      slimeClockRef.current += dt;
      const elapsed = elapsedRef.current;

      if (!dragging && (mode === 'movimento' || mode === 'ataque')) {
        yawRef.current += dt * 0.55;
      }

      const targetFraming = framingRef.current;
      curDist = THREE.MathUtils.damp(curDist, targetFraming.dist, 7, dt);
      curTargetY = THREE.MathUtils.damp(curTargetY, targetFraming.targetY, 7, dt);
      curCamY = THREE.MathUtils.damp(curCamY, targetFraming.camY, 7, dt);

      let activeRig = rigRef.current;
      if (activeRig) {
        activeRig.group.rotation.y = yawRef.current;

        if (mode === 'morte' && ENEMIES_WITH_DEATH_ANIM.includes(kind)) {
          const duration =
            kind === 'SlimeMusgo'
              ? 0.78
              : kind === 'GolemBroto'
                ? 0.98
                : kind === 'TitaClareira'
                  ? 1.38
                  : kind === 'EspectroAmetista'
                    ? 0.92
                    : kind === 'GuardiaoObsidiana'
                      ? 1.04
                      : kind === 'SenhorObsidiana'
                        ? 1.45
                        : kind === 'AranhaAbissal'
                          ? 0.9
                          : kind === 'SentinelaRunica'
                            ? 1.02
                            : kind === 'ColossoCarmesim'
                              ? 1.12
                              : 1.65;
          const loopPeriod = duration + 0.95;
          const loopIndex = Math.floor(elapsed / loopPeriod);
          if (loopIndex !== deathLoopCountRef.current) {
            deathLoopCountRef.current = loopIndex;
            slimePrevDeathShockRef.current = false;
            resetSlimeSoftBodyState(slimeSoftBodyRef.current);
            disposeRigObject(scene, activeRig);
            const freshRig = createEnemyMesh(kind, shadowTex);
            freshRig.hpBarGroup.visible = false;
            freshRig.group.userData.ppCategory = 'actor';
            freshRig.group.rotation.y = yawRef.current;
            prepareRigOpacity(freshRig);
            scene.add(freshRig.group);
            rigRef.current = freshRig;
            activeRig = freshRig;
          }

          const localT = elapsed % loopPeriod;
          const p = Math.min(1, localT / duration);

          if (kind === 'SlimeMusgo' && activeRig.slimeParts) {
            const { domeGroup, puddleRing } = activeRig.slimeParts;
            let fade = 1;
            let hopY = 0;
            let deathMelt = 0;
            let externalImpact = 0;
            if (p < 0.22) {
              const t = p / 0.22;
              const ease = Math.sin((t * Math.PI) / 2);
              hopY = Math.sin(t * Math.PI) * 0.08;
              deathMelt = 0.22 * ease;
              if (!slimePrevDeathShockRef.current) {
                slimePrevDeathShockRef.current = true;
                externalImpact = 1.25;
              }
              puddleRing?.scale.set(1 + 0.16 * ease, 1, 1 + 0.16 * ease);
            } else if (p < 0.72) {
              const t = (p - 0.22) / 0.5;
              const melt = 1 - Math.pow(1 - t, 2);
              deathMelt = THREE.MathUtils.lerp(0.22, 0.9, melt);
              puddleRing?.scale.set(
                THREE.MathUtils.lerp(1.16, 1.72, melt),
                THREE.MathUtils.lerp(1, 0.45, melt),
                THREE.MathUtils.lerp(1.16, 1.72, melt),
              );
            } else {
              const t = (p - 0.72) / 0.28;
              fade = 1 - t;
              deathMelt = THREE.MathUtils.lerp(0.9, 1.0, t);
              puddleRing?.scale.set(1.72 + 0.16 * t, 0.35, 1.72 + 0.16 * t);
            }
            activeRig.bodyGroup.position.y = hopY;
            domeGroup.scale.set(1, 1, 1);
            domeGroup.position.set(0, 0, 0);
            domeGroup.rotation.set(0, 0, 0);
            const frame = stepSlimeSoftBodyPhysics(
              slimeSoftBodyRef.current,
              {
                dt,
                elapsed: slimeClockRef.current,
                worldX: 0,
                worldZ: 0,
                yaw: yawRef.current,
                verticalY: hopY,
                isAirborne: hopY > 0.03,
                externalImpact,
                deathMelt,
              },
              DEFAULT_SLIME_SOFT_BODY_CONFIG,
            );
            applySlimeSoftBodyPose(activeRig.slimeParts, frame);
            setRigDeathOpacity(activeRig, localT >= duration ? 0 : fade);
          } else if (kind === 'GolemBroto' && activeRig.golemParts) {
            const {
              leftLegPivot,
              rightLegPivot,
              upperBodyGroup,
              leftArmPivot,
              rightArmPivot,
              headGroup,
              chestCrystal,
            } = activeRig.golemParts;
            let fade = 1;
            if (p < 0.26) {
              const t = p / 0.26;
              const ease = Math.sin((t * Math.PI) / 2);
              const tremor = Math.sin(t * Math.PI * 6) * 0.09 * (1 - t * 0.4);
              activeRig.bodyGroup.position.y = 0;
              upperBodyGroup.position.set(0, 0.62 - 0.04 * ease, -0.06 * ease);
              upperBodyGroup.rotation.set(-0.26 * ease, tremor, tremor * 0.8);
              headGroup.rotation.set(-0.18 * ease, tremor * 1.4, tremor);
              leftArmPivot.rotation.set(-0.25 * ease, 0, -0.45 * ease);
              rightArmPivot.rotation.set(-0.25 * ease, 0, 0.45 * ease);
              leftLegPivot.rotation.x = -0.14 * ease;
              rightLegPivot.rotation.x = 0.16 * ease;
              chestCrystal.scale.setScalar(
                Math.max(0.15, 1 - 0.65 * ease + Math.sin(t * 28) * 0.16),
              );
            } else if (p < 0.72) {
              const t = (p - 0.26) / 0.46;
              const fall = t * t;
              const rebound =
                t > 0.82 ? Math.sin(((t - 0.82) / 0.18) * Math.PI) * 0.06 : 0;
              activeRig.bodyGroup.position.y = -0.34 * fall + rebound;
              upperBodyGroup.position.set(0, 0.58 - 0.16 * fall, 0.24 * fall);
              upperBodyGroup.rotation.set(
                THREE.MathUtils.lerp(-0.26, 1.38, fall) - rebound * 0.8,
                0.08 * fall,
                0.14 * fall,
              );
              headGroup.rotation.set(0.32 * fall, 0.12 * fall, 0.1 * fall);
              leftArmPivot.rotation.set(
                THREE.MathUtils.lerp(-0.25, 0.92, fall),
                0,
                THREE.MathUtils.lerp(-0.45, -0.28, fall),
              );
              rightArmPivot.rotation.set(
                THREE.MathUtils.lerp(-0.25, 1.04, fall),
                0,
                THREE.MathUtils.lerp(0.45, 0.26, fall),
              );
              leftLegPivot.rotation.x = THREE.MathUtils.lerp(-0.14, 0.78, fall);
              rightLegPivot.rotation.x = THREE.MathUtils.lerp(0.16, 0.56, fall);
              chestCrystal.scale.setScalar(Math.max(0.02, 0.35 * (1 - fall)));
            } else {
              const t = (p - 0.72) / 0.28;
              fade = 1 - t;
              activeRig.bodyGroup.position.y = -0.34 - 0.16 * t;
              upperBodyGroup.position.set(0, 0.42, 0.24);
              upperBodyGroup.rotation.set(1.38, 0.08, 0.14);
              leftArmPivot.rotation.set(0.92, 0, -0.28);
              rightArmPivot.rotation.set(1.04, 0, 0.26);
              leftLegPivot.rotation.x = 0.78;
              rightLegPivot.rotation.x = 0.56;
              chestCrystal.scale.setScalar(0.02);
            }
            setRigDeathOpacity(activeRig, localT >= duration ? 0 : fade);
          } else if (kind === 'TitaClareira' && activeRig.titanParts) {
            const {
              leftLegPivot,
              rightLegPivot,
              upperBodyGroup,
              leftArmPivot,
              rightArmPivot,
              headGroup,
              coreRing,
              heartCore,
            } = activeRig.titanParts;
            let fade = 1;
            if (p < 0.32) {
              const t = p / 0.32;
              const ease = Math.sin((t * Math.PI) / 2);
              const shake = Math.sin(t * Math.PI * 8) * 0.08;
              activeRig.bodyGroup.position.y = -0.08 * ease;
              upperBodyGroup.position.set(0, 1.12 - 0.08 * ease, -0.1 * ease);
              upperBodyGroup.rotation.set(-0.28 * ease, shake, shake * 0.9);
              headGroup.rotation.set(-0.34 * ease, -shake * 1.4, 0);
              leftArmPivot.rotation.set(-0.45 * ease, 0, -0.52 * ease);
              rightArmPivot.rotation.set(-0.45 * ease, 0, 0.52 * ease);
              leftLegPivot.rotation.x = 0.22 * ease;
              rightLegPivot.rotation.x = -0.18 * ease;
              coreRing.rotation.z += dt * 11;
              heartCore.scale.setScalar(
                1 + 0.52 * ease + Math.sin(t * 36) * 0.2,
              );
            } else if (p < 0.76) {
              const t = (p - 0.32) / 0.44;
              const fall = Math.pow(t, 1.85);
              const bounce =
                t > 0.8 ? Math.sin(((t - 0.8) / 0.2) * Math.PI) * 0.1 : 0;
              activeRig.bodyGroup.position.y =
                THREE.MathUtils.lerp(-0.08, -0.68, fall) + bounce;
              upperBodyGroup.position.set(
                0,
                THREE.MathUtils.lerp(1.04, 0.72, fall),
                THREE.MathUtils.lerp(-0.1, 0.46, fall),
              );
              upperBodyGroup.rotation.set(
                THREE.MathUtils.lerp(-0.28, 1.46, fall) - bounce * 0.7,
                THREE.MathUtils.lerp(0, -0.1, fall),
                THREE.MathUtils.lerp(0, -0.16, fall),
              );
              headGroup.rotation.set(
                THREE.MathUtils.lerp(-0.34, 0.36, fall),
                -0.12 * fall,
                -0.08 * fall,
              );
              leftArmPivot.rotation.set(
                THREE.MathUtils.lerp(-0.45, 0.96, fall),
                0,
                THREE.MathUtils.lerp(-0.52, -0.34, fall),
              );
              rightArmPivot.rotation.set(
                THREE.MathUtils.lerp(-0.45, 1.12, fall),
                0,
                THREE.MathUtils.lerp(0.52, 0.34, fall),
              );
              leftLegPivot.rotation.x = THREE.MathUtils.lerp(0.22, 1.04, fall);
              rightLegPivot.rotation.x = THREE.MathUtils.lerp(-0.18, 0.86, fall);
              coreRing.rotation.z += dt * 4 * (1 - fall);
              heartCore.scale.setScalar(
                Math.max(0.02, 1.4 * (1 - fall * 1.15)),
              );
            } else {
              const t = (p - 0.76) / 0.24;
              fade = 1 - t;
              activeRig.bodyGroup.position.y = -0.68 - 0.24 * t;
              upperBodyGroup.position.set(0, 0.72, 0.46);
              upperBodyGroup.rotation.set(1.46, -0.1, -0.16);
              leftArmPivot.rotation.set(0.96, 0, -0.34);
              rightArmPivot.rotation.set(1.12, 0, 0.34);
              leftLegPivot.rotation.x = 1.04;
              rightLegPivot.rotation.x = 0.86;
              heartCore.scale.setScalar(0.02);
            }
            setRigDeathOpacity(activeRig, localT >= duration ? 0 : fade);
          } else if (kind === 'EspectroAmetista' && activeRig.specterParts) {
            const {
              cloakGroup,
              headGroup,
              leftArmPivot,
              rightArmPivot,
              orbitGroup: specterOrbit,
              shards,
              chestGem,
            } = activeRig.specterParts;
            let fade = 1;
            if (p < 0.28) {
              const t = p / 0.28;
              const ease = Math.sin((t * Math.PI) / 2);
              const tremor = Math.sin(t * Math.PI * 7) * 0.12;
              activeRig.bodyGroup.position.y = 0.24 + 0.22 * ease;
              cloakGroup.position.set(0, 1.0, 0);
              cloakGroup.rotation.set(-0.34 * ease, tremor, tremor * 0.8);
              headGroup.rotation.set(-0.28 * ease, -tremor * 1.4, 0);
              leftArmPivot.rotation.set(-0.95 * ease, 0, -0.75 * ease);
              rightArmPivot.rotation.set(-0.95 * ease, 0, 0.75 * ease);
              specterOrbit.rotation.y += dt * 9;
              const spread = 0.72 + 0.52 * ease;
              for (let sIdx = 0; sIdx < shards.length; sIdx++) {
                const a = (sIdx * Math.PI) / 2;
                shards[sIdx].position.set(
                  Math.cos(a) * spread,
                  Math.sin(a * 2 + localT * 5) * 0.16,
                  Math.sin(a) * spread,
                );
              }
              chestGem.scale.setScalar(1 + 0.45 * ease + Math.sin(t * 32) * 0.18);
            } else if (p < 0.74) {
              const t = (p - 0.28) / 0.46;
              const drop = Math.pow(t, 1.5);
              activeRig.bodyGroup.position.y = THREE.MathUtils.lerp(
                0.46,
                0.0,
                drop,
              );
              cloakGroup.position.set(
                0,
                THREE.MathUtils.lerp(1.0, 0.22, drop),
                0,
              );
              cloakGroup.scale.set(
                1 + 0.35 * drop,
                Math.max(0.18, 1 - 0.78 * drop),
                1 + 0.35 * drop,
              );
              cloakGroup.rotation.set(
                THREE.MathUtils.lerp(-0.34, 0.42, drop),
                0.35 * drop,
                0.18 * drop,
              );
              headGroup.rotation.set(
                THREE.MathUtils.lerp(-0.28, 0.65, drop),
                0.22 * drop,
                0,
              );
              leftArmPivot.rotation.set(
                THREE.MathUtils.lerp(-0.95, 0.48, drop),
                0,
                THREE.MathUtils.lerp(-0.75, -0.22, drop),
              );
              rightArmPivot.rotation.set(
                THREE.MathUtils.lerp(-0.95, 0.48, drop),
                0,
                THREE.MathUtils.lerp(0.75, 0.22, drop),
              );
              specterOrbit.position.y = THREE.MathUtils.lerp(0.98, 0.18, drop);
              specterOrbit.rotation.y += dt * (9 - 6 * drop);
              const spread = THREE.MathUtils.lerp(1.24, 1.85, drop);
              const shardScale = Math.max(0.05, 1 - drop * 0.9);
              for (let sIdx = 0; sIdx < shards.length; sIdx++) {
                const a = (sIdx * Math.PI) / 2;
                shards[sIdx].position.set(
                  Math.cos(a) * spread,
                  0.08 * (1 - drop),
                  Math.sin(a) * spread,
                );
                shards[sIdx].scale.set(
                  0.75 * shardScale,
                  1.55 * shardScale,
                  0.75 * shardScale,
                );
              }
              chestGem.scale.setScalar(
                Math.max(0.02, 1.45 * (1 - drop * 1.1)),
              );
            } else {
              const t = (p - 0.74) / 0.26;
              fade = 1 - t;
              cloakGroup.scale.set(
                1.35 + 0.25 * t,
                Math.max(0.04, 0.22 * (1 - t)),
                1.35 + 0.25 * t,
              );
              chestGem.scale.setScalar(0.02);
            }
            setRigDeathOpacity(activeRig, localT >= duration ? 0 : fade);
          } else if (kind === 'GuardiaoObsidiana' && activeRig.guardianParts) {
            const {
              leftLegPivot,
              rightLegPivot,
              upperBodyGroup,
              leftArmPivot,
              rightArmPivot,
              headGroup,
              core,
            } = activeRig.guardianParts;
            let fade = 1;
            if (p < 0.26) {
              const t = p / 0.26;
              const ease = Math.sin((t * Math.PI) / 2);
              const tremor = Math.sin(t * Math.PI * 6) * 0.08 * (1 - t * 0.35);
              activeRig.bodyGroup.position.y = 0;
              upperBodyGroup.position.set(0, 0.78 - 0.05 * ease, -0.08 * ease);
              upperBodyGroup.rotation.set(-0.28 * ease, tremor, tremor * 0.8);
              headGroup.rotation.set(-0.22 * ease, -tremor * 1.3, 0);
              leftArmPivot.rotation.set(
                -0.45 * ease,
                -0.25 * ease,
                -0.42 * ease,
              );
              rightArmPivot.rotation.set(-0.55 * ease, 0, 0.45 * ease);
              leftLegPivot.rotation.x = -0.18 * ease;
              rightLegPivot.rotation.x = 0.2 * ease;
              core.scale.setScalar(
                Math.max(0.12, 1 - 0.5 * ease + Math.sin(t * 30) * 0.18),
              );
            } else if (p < 0.72) {
              const t = (p - 0.26) / 0.46;
              const fall = t * t;
              const rebound =
                t > 0.82 ? Math.sin(((t - 0.82) / 0.18) * Math.PI) * 0.05 : 0;
              activeRig.bodyGroup.position.y = -0.44 * fall + rebound;
              upperBodyGroup.position.set(0, 0.73 - 0.2 * fall, 0.26 * fall);
              upperBodyGroup.rotation.set(
                THREE.MathUtils.lerp(-0.28, 1.32, fall) - rebound * 0.7,
                -0.22 * fall,
                -0.26 * fall,
              );
              headGroup.rotation.set(0.36 * fall, -0.16 * fall, -0.12 * fall);
              leftArmPivot.rotation.set(
                THREE.MathUtils.lerp(-0.45, 0.88, fall),
                -0.25,
                THREE.MathUtils.lerp(-0.42, -0.65, fall),
              );
              rightArmPivot.rotation.set(
                THREE.MathUtils.lerp(-0.55, 1.05, fall),
                0,
                THREE.MathUtils.lerp(0.45, 0.58, fall),
              );
              leftLegPivot.rotation.x = THREE.MathUtils.lerp(-0.18, 0.86, fall);
              rightLegPivot.rotation.x = THREE.MathUtils.lerp(0.2, 0.64, fall);
              core.scale.setScalar(Math.max(0.02, 0.5 * (1 - fall)));
            } else {
              const t = (p - 0.72) / 0.28;
              fade = 1 - t;
              activeRig.bodyGroup.position.y = -0.44 - 0.16 * t;
              upperBodyGroup.position.set(0, 0.53, 0.26);
              upperBodyGroup.rotation.set(1.32, -0.22, -0.26);
              leftArmPivot.rotation.set(0.88, -0.25, -0.65);
              rightArmPivot.rotation.set(1.05, 0, 0.58);
              leftLegPivot.rotation.x = 0.86;
              rightLegPivot.rotation.x = 0.64;
              core.scale.setScalar(0.02);
            }
            setRigDeathOpacity(activeRig, localT >= duration ? 0 : fade);
          } else if (kind === 'SenhorObsidiana' && activeRig.overlordParts) {
            const {
              leftLegPivot,
              rightLegPivot,
              upperBodyGroup,
              leftArmPivot,
              rightArmPivot,
              headGroup,
              capePivot,
              abyssOrb,
              core,
            } = activeRig.overlordParts;
            let fade = 1;
            if (p < 0.34) {
              const t = p / 0.34;
              const ease = Math.sin((t * Math.PI) / 2);
              const shake = Math.sin(t * Math.PI * 8) * 0.09;
              activeRig.bodyGroup.position.y = -0.06 * ease;
              upperBodyGroup.position.set(0, 1.24 - 0.1 * ease, -0.14 * ease);
              upperBodyGroup.rotation.set(-0.32 * ease, shake, shake * 0.85);
              headGroup.rotation.set(-0.36 * ease, -shake * 1.4, 0);
              leftArmPivot.rotation.set(-0.68 * ease, 0, -0.58 * ease);
              rightArmPivot.rotation.set(-0.68 * ease, 0, 0.58 * ease);
              leftLegPivot.rotation.x = 0.24 * ease;
              rightLegPivot.rotation.x = -0.2 * ease;
              capePivot.rotation.x = 0.42 * ease;
              abyssOrb.scale.setScalar(
                1 + 0.65 * ease + Math.sin(t * 34) * 0.22,
              );
              core.scale.setScalar(1 + 0.55 * ease + Math.sin(t * 38) * 0.2);
              if (activeRig.haloRing) {
                activeRig.haloRing.rotation.z += dt * 12;
              }
            } else if (p < 0.76) {
              const t = (p - 0.34) / 0.42;
              const fall = Math.pow(t, 1.85);
              const bounce =
                t > 0.8 ? Math.sin(((t - 0.8) / 0.2) * Math.PI) * 0.1 : 0;
              activeRig.bodyGroup.position.y =
                THREE.MathUtils.lerp(-0.06, -0.82, fall) + bounce;
              upperBodyGroup.position.set(
                0,
                THREE.MathUtils.lerp(1.14, 0.78, fall),
                THREE.MathUtils.lerp(-0.14, 0.52, fall),
              );
              upperBodyGroup.rotation.set(
                THREE.MathUtils.lerp(-0.32, 1.44, fall) - bounce * 0.65,
                0.12 * fall,
                0.18 * fall,
              );
              headGroup.rotation.set(
                THREE.MathUtils.lerp(-0.36, 0.38, fall),
                0.14 * fall,
                0.1 * fall,
              );
              leftArmPivot.rotation.set(
                THREE.MathUtils.lerp(-0.68, 0.94, fall),
                0,
                THREE.MathUtils.lerp(-0.58, -0.38, fall),
              );
              rightArmPivot.rotation.set(
                THREE.MathUtils.lerp(-0.68, 1.12, fall),
                0,
                THREE.MathUtils.lerp(0.58, 0.36, fall),
              );
              leftLegPivot.rotation.x = THREE.MathUtils.lerp(0.24, 1.06, fall);
              rightLegPivot.rotation.x = THREE.MathUtils.lerp(-0.2, 0.88, fall);
              capePivot.rotation.x = THREE.MathUtils.lerp(0.42, 0.08, fall);
              abyssOrb.scale.setScalar(
                Math.max(0.02, 1.65 * (1 - fall * 1.2)),
              );
              core.scale.setScalar(Math.max(0.02, 1.55 * (1 - fall * 1.2)));
              if (activeRig.haloRing) {
                activeRig.haloRing.rotation.z += dt * 4 * (1 - fall);
                activeRig.haloRing.scale.setScalar(
                  Math.max(0.15, 1 - fall * 0.85),
                );
              }
            } else {
              const t = (p - 0.76) / 0.24;
              fade = 1 - t;
              activeRig.bodyGroup.position.y = -0.82 - 0.24 * t;
              upperBodyGroup.position.set(0, 0.78, 0.52);
              upperBodyGroup.rotation.set(1.44, 0.12, 0.18);
              leftArmPivot.rotation.set(0.94, 0, -0.38);
              rightArmPivot.rotation.set(1.12, 0, 0.36);
              leftLegPivot.rotation.x = 1.06;
              rightLegPivot.rotation.x = 0.88;
              abyssOrb.scale.setScalar(0.02);
              core.scale.setScalar(0.02);
            }
            setRigDeathOpacity(activeRig, localT >= duration ? 0 : fade);
          } else if (kind === 'AranhaAbissal' && activeRig.spiderParts) {
            const {
              thoraxGroup,
              abdomenMesh,
              leftMandible,
              rightMandible,
              legs,
            } = activeRig.spiderParts;
            const legYawOffsets = [0.42, 0.0, -0.45];
            let fade = 1;
            if (p < 0.3) {
              const t = p / 0.3;
              const ease = Math.sin((t * Math.PI) / 2);
              const jitter = Math.sin(t * Math.PI * 6) * 0.12;
              activeRig.bodyGroup.position.y = 0.16 * ease;
              activeRig.bodyGroup.rotation.set(0, 0, jitter);
              thoraxGroup.position.set(0, 0.56 + 0.08 * ease, -0.06 * ease);
              thoraxGroup.rotation.x = -0.35 * ease;
              leftMandible.rotation.y = -0.68 * ease;
              rightMandible.rotation.y = 0.68 * ease;
              const pulse = 1 + 0.32 * ease + Math.sin(t * 28) * 0.1;
              abdomenMesh.scale.set(
                0.95 * pulse,
                0.85 * pulse,
                1.28 * (1 + 0.24 * ease),
              );
              for (const leg of legs) {
                leg.pivot.rotation.y =
                  leg.side * legYawOffsets[leg.index] +
                  Math.sin(t * 24 + leg.index) * 0.14;
                leg.pivot.rotation.z =
                  leg.side * (0.38 * ease + Math.sin(t * 30 + leg.index) * 0.1);
                leg.knee.rotation.z = -leg.side * 0.3 * ease;
              }
            } else if (p < 0.72) {
              const t = (p - 0.3) / 0.42;
              const collapse = Math.pow(t, 1.65);
              const bounce =
                t > 0.78 ? Math.sin(((t - 0.78) / 0.22) * Math.PI) * 0.08 : 0;
              activeRig.bodyGroup.position.y =
                THREE.MathUtils.lerp(0.16, 0.84, collapse) + bounce;
              activeRig.bodyGroup.rotation.set(
                0.18 * collapse,
                0,
                THREE.MathUtils.lerp(0, 2.68, collapse),
              );
              thoraxGroup.position.set(
                0,
                THREE.MathUtils.lerp(0.64, 0.56, collapse),
                THREE.MathUtils.lerp(-0.06, 0, collapse),
              );
              thoraxGroup.rotation.x = THREE.MathUtils.lerp(
                -0.35,
                0.16,
                collapse,
              );
              leftMandible.rotation.y = THREE.MathUtils.lerp(
                -0.68,
                0.08,
                collapse,
              );
              rightMandible.rotation.y = THREE.MathUtils.lerp(
                0.68,
                -0.08,
                collapse,
              );
              const shrink = 1.32 - 0.55 * collapse;
              abdomenMesh.scale.set(
                0.95 * shrink,
                0.85 * shrink,
                1.28 * (1.24 - 0.46 * collapse),
              );
              for (const leg of legs) {
                leg.pivot.rotation.y = leg.side * legYawOffsets[leg.index];
                leg.pivot.rotation.z =
                  leg.side * THREE.MathUtils.lerp(0.38, 0.58, collapse);
                leg.knee.rotation.z =
                  -leg.side * THREE.MathUtils.lerp(0.3, 0.98, collapse);
              }
            } else {
              const t = (p - 0.72) / 0.28;
              fade = 1 - t;
              activeRig.bodyGroup.position.y = 0.84 - 0.16 * t;
              activeRig.bodyGroup.rotation.set(0.18, 0, 2.68);
              abdomenMesh.scale.set(0.95 * 0.77, 0.85 * 0.77, 1.28 * 0.78);
            }
            setRigDeathOpacity(activeRig, localT >= duration ? 0 : fade);
          } else if (kind === 'SentinelaRunica' && activeRig.sentinelParts) {
            const {
              coreGroup,
              outerRing,
              innerRing,
              leftBladePivot,
              rightBladePivot,
              eyeCore,
            } = activeRig.sentinelParts;
            let fade = 1;
            if (p < 0.34) {
              const t = p / 0.34;
              const ease = Math.sin((t * Math.PI) / 2);
              activeRig.bodyGroup.position.y =
                0.22 * ease + Math.sin(t * Math.PI * 7) * 0.05;
              coreGroup.rotation.set(
                -0.28 * ease,
                Math.sin(t * 26) * 0.14,
                Math.sin(t * 22) * 0.1,
              );
              outerRing.rotation.z += dt * 15;
              outerRing.rotation.x += dt * 7;
              innerRing.rotation.y -= dt * 18;
              innerRing.rotation.x = Math.PI / 3;
              leftBladePivot.position.set(
                -0.96 - 0.46 * ease,
                1.28 + 0.14 * ease,
                -0.18 * ease,
              );
              rightBladePivot.position.set(
                0.96 + 0.46 * ease,
                1.28 + 0.14 * ease,
                -0.18 * ease,
              );
              leftBladePivot.rotation.set(-0.4 * ease, 0, 0.45 * ease);
              rightBladePivot.rotation.set(-0.4 * ease, 0, -0.45 * ease);
              eyeCore.scale.setScalar(
                1 + 0.75 * ease + Math.sin(t * 34) * 0.22,
              );
            } else if (p < 0.74) {
              const t = (p - 0.34) / 0.4;
              const drop = Math.pow(t, 1.9);
              const bounce =
                t > 0.8 ? Math.sin(((t - 0.8) / 0.2) * Math.PI) * 0.08 : 0;
              activeRig.bodyGroup.position.y =
                THREE.MathUtils.lerp(0.22, -0.88, drop) + bounce;
              coreGroup.rotation.set(
                THREE.MathUtils.lerp(-0.28, 1.22, drop),
                0.35 * drop,
                0.28 * drop,
              );
              outerRing.rotation.z += dt * 15 * (1 - drop);
              innerRing.rotation.y -= dt * 18 * (1 - drop);
              outerRing.scale.setScalar(1 - 0.18 * drop);
              innerRing.scale.setScalar(Math.max(0.15, 1 - 0.7 * drop));
              leftBladePivot.position.set(
                THREE.MathUtils.lerp(-1.42, -0.78, drop),
                THREE.MathUtils.lerp(1.42, 0.98, drop),
                0.22 * drop,
              );
              rightBladePivot.position.set(
                THREE.MathUtils.lerp(1.42, 0.78, drop),
                THREE.MathUtils.lerp(1.42, 0.98, drop),
                0.22 * drop,
              );
              leftBladePivot.rotation.set(
                THREE.MathUtils.lerp(-0.4, 1.38, drop),
                0,
                THREE.MathUtils.lerp(0.45, 0.92, drop),
              );
              rightBladePivot.rotation.set(
                THREE.MathUtils.lerp(-0.4, 1.24, drop),
                0,
                THREE.MathUtils.lerp(-0.45, -0.88, drop),
              );
              eyeCore.scale.setScalar(
                Math.max(0.02, 1.75 * (1 - drop * 1.18)),
              );
            } else {
              const t = (p - 0.74) / 0.26;
              fade = 1 - t;
              activeRig.bodyGroup.position.y = -0.88 - 0.22 * t;
              coreGroup.rotation.set(1.22, 0.35, 0.28);
              outerRing.scale.setScalar(0.82);
              innerRing.scale.setScalar(0.3);
              leftBladePivot.position.set(-0.78, 0.98, 0.22);
              rightBladePivot.position.set(0.78, 0.98, 0.22);
              leftBladePivot.rotation.set(1.38, 0, 0.92);
              rightBladePivot.rotation.set(1.24, 0, -0.88);
              eyeCore.scale.setScalar(0.02);
            }
            setRigDeathOpacity(activeRig, localT >= duration ? 0 : fade);
          } else if (kind === 'ColossoCarmesim' && activeRig.colossusParts) {
            const {
              leftLegPivot,
              rightLegPivot,
              upperBodyGroup,
              leftArmPivot,
              rightArmPivot,
              headGroup,
              furnaceCore,
            } = activeRig.colossusParts;
            let fade = 1;
            if (p < 0.34) {
              const t = p / 0.34;
              const ease = Math.sin((t * Math.PI) / 2);
              const shake = Math.sin(t * Math.PI * 7) * 0.09;
              activeRig.bodyGroup.position.y = -0.05 * ease;
              upperBodyGroup.position.set(0, 0.74 - 0.06 * ease, -0.1 * ease);
              upperBodyGroup.rotation.set(-0.28 * ease, shake, shake * 0.9);
              headGroup.rotation.set(-0.3 * ease, -shake * 1.3, 0);
              leftArmPivot.rotation.set(-0.55 * ease, 0, -0.42 * ease);
              rightArmPivot.rotation.set(-0.62 * ease, 0, 0.44 * ease);
              leftLegPivot.rotation.x = 0.2 * ease;
              rightLegPivot.rotation.x = -0.18 * ease;
              furnaceCore.scale.setScalar(
                1 + 0.62 * ease + Math.sin(t * 32) * 0.2,
              );
            } else if (p < 0.76) {
              const t = (p - 0.34) / 0.42;
              const fall = Math.pow(t, 1.85);
              const bounce =
                t > 0.8 ? Math.sin(((t - 0.8) / 0.2) * Math.PI) * 0.09 : 0;
              activeRig.bodyGroup.position.y =
                THREE.MathUtils.lerp(-0.05, -0.62, fall) + bounce;
              upperBodyGroup.position.set(
                0,
                THREE.MathUtils.lerp(0.68, 0.44, fall),
                THREE.MathUtils.lerp(-0.1, 0.38, fall),
              );
              upperBodyGroup.rotation.set(
                THREE.MathUtils.lerp(-0.28, 1.38, fall) - bounce * 0.6,
                0.14 * fall,
                0.22 * fall,
              );
              headGroup.rotation.set(
                THREE.MathUtils.lerp(-0.3, 0.35, fall),
                0.16 * fall,
                0.1 * fall,
              );
              leftArmPivot.rotation.set(
                THREE.MathUtils.lerp(-0.55, 0.96, fall),
                0,
                THREE.MathUtils.lerp(-0.42, -0.52, fall),
              );
              rightArmPivot.rotation.set(
                THREE.MathUtils.lerp(-0.62, 1.15, fall),
                0,
                THREE.MathUtils.lerp(0.44, 0.48, fall),
              );
              leftLegPivot.rotation.x = THREE.MathUtils.lerp(0.2, 0.96, fall);
              rightLegPivot.rotation.x = THREE.MathUtils.lerp(-0.18, 0.78, fall);
              furnaceCore.scale.setScalar(
                Math.max(0.02, 1.62 * (1 - fall * 1.2)),
              );
            } else {
              const t = (p - 0.76) / 0.24;
              fade = 1 - t;
              activeRig.bodyGroup.position.y = -0.62 - 0.22 * t;
              upperBodyGroup.position.set(0, 0.44, 0.38);
              upperBodyGroup.rotation.set(1.38, 0.14, 0.22);
              leftArmPivot.rotation.set(0.96, 0, -0.52);
              rightArmPivot.rotation.set(1.15, 0, 0.48);
              leftLegPivot.rotation.x = 0.96;
              rightLegPivot.rotation.x = 0.78;
              furnaceCore.scale.setScalar(0.02);
            }
            setRigDeathOpacity(activeRig, localT >= duration ? 0 : fade);
          } else if (kind === 'MonarcaAbissal' && activeRig.monarchParts) {
            const {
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
            } = activeRig.monarchParts;
            let fade = 1;
            if (p < 0.34) {
              const t = p / 0.34;
              const ease = Math.sin((t * Math.PI) / 2);
              const shake = Math.sin(t * Math.PI * 8) * 0.095;
              activeRig.bodyGroup.position.y = THREE.MathUtils.lerp(
                0.14,
                0.42,
                ease,
              );
              upperBodyGroup.position.set(0, 1.24, -0.14 * ease);
              upperBodyGroup.rotation.set(-0.34 * ease, shake, shake * 0.9);
              headGroup.rotation.set(-0.38 * ease, -shake * 1.3, 0);
              leftArmPivot.rotation.set(-0.82 * ease, 0, -0.68 * ease);
              rightArmPivot.rotation.set(-0.78 * ease, 0, 0.65 * ease);
              leftLegPivot.rotation.x = 0.26 * ease;
              rightLegPivot.rotation.x = -0.22 * ease;
              leftWingPivot.rotation.set(
                -0.18 * ease,
                0.26 - 0.62 * ease,
                -0.22 * ease,
              );
              rightWingPivot.rotation.set(
                -0.18 * ease,
                -0.26 + 0.62 * ease,
                0.22 * ease,
              );
              voidStar.scale.setScalar(
                1 + 0.72 * ease + Math.sin(t * 36) * 0.24,
              );
              voidStar.rotation.y += dt * 9;
              voidStar.rotation.x += dt * 6;
              chestCore.scale.setScalar(
                1 + 0.6 * ease + Math.sin(t * 40) * 0.22,
              );
              if (activeRig.haloRing) {
                activeRig.haloRing.rotation.z += dt * 14;
              }
            } else if (p < 0.78) {
              const t = (p - 0.34) / 0.44;
              const fall = Math.pow(t, 1.9);
              const bounce =
                t > 0.8 ? Math.sin(((t - 0.8) / 0.2) * Math.PI) * 0.11 : 0;
              activeRig.bodyGroup.position.y =
                THREE.MathUtils.lerp(0.42, -0.84, fall) + bounce;
              upperBodyGroup.position.set(
                0,
                THREE.MathUtils.lerp(1.24, 0.74, fall),
                THREE.MathUtils.lerp(-0.14, 0.56, fall),
              );
              upperBodyGroup.rotation.set(
                THREE.MathUtils.lerp(-0.34, 1.48, fall) - bounce * 0.65,
                0.14 * fall,
                0.16 * fall,
              );
              headGroup.rotation.set(
                THREE.MathUtils.lerp(-0.38, 0.36, fall),
                0.16 * fall,
                0.12 * fall,
              );
              leftArmPivot.rotation.set(
                THREE.MathUtils.lerp(-0.82, 0.96, fall),
                0,
                THREE.MathUtils.lerp(-0.68, -0.42, fall),
              );
              rightArmPivot.rotation.set(
                THREE.MathUtils.lerp(-0.78, 1.18, fall),
                0,
                THREE.MathUtils.lerp(0.65, 0.38, fall),
              );
              leftLegPivot.rotation.x = THREE.MathUtils.lerp(0.26, 1.08, fall);
              rightLegPivot.rotation.x = THREE.MathUtils.lerp(
                -0.22,
                0.86,
                fall,
              );
              leftWingPivot.rotation.set(
                THREE.MathUtils.lerp(-0.18, 0.58, fall),
                THREE.MathUtils.lerp(-0.36, 0.62, fall),
                THREE.MathUtils.lerp(-0.22, 0.48, fall),
              );
              rightWingPivot.rotation.set(
                THREE.MathUtils.lerp(-0.18, 0.58, fall),
                THREE.MathUtils.lerp(0.36, -0.62, fall),
                THREE.MathUtils.lerp(0.22, -0.48, fall),
              );
              voidStar.scale.setScalar(
                Math.max(0.02, 1.72 * (1 - fall * 1.25)),
              );
              chestCore.scale.setScalar(
                Math.max(0.02, 1.6 * (1 - fall * 1.25)),
              );
              if (activeRig.haloRing) {
                activeRig.haloRing.rotation.z += dt * 4 * (1 - fall);
                activeRig.haloRing.scale.setScalar(
                  Math.max(0.12, 1 - fall * 0.88),
                );
              }
            } else {
              const t = (p - 0.78) / 0.22;
              fade = 1 - t;
              activeRig.bodyGroup.position.y = -0.84 - 0.24 * t;
              upperBodyGroup.position.set(0, 0.74, 0.56);
              upperBodyGroup.rotation.set(1.48, 0.14, 0.16);
              leftArmPivot.rotation.set(0.96, 0, -0.42);
              rightArmPivot.rotation.set(1.18, 0, 0.38);
              leftLegPivot.rotation.x = 1.08;
              rightLegPivot.rotation.x = 0.86;
              leftWingPivot.rotation.set(0.58, 0.62, 0.48);
              rightWingPivot.rotation.set(0.58, -0.62, -0.48);
              voidStar.scale.setScalar(0.02);
              chestCore.scale.setScalar(0.02);
              if (activeRig.haloRing) {
                activeRig.haloRing.scale.setScalar(0.12);
              }
            }
            setRigDeathOpacity(activeRig, localT >= duration ? 0 : fade);
          }
        } else if (mode === 'parado' && kind === 'SlimeMusgo' && activeRig.slimeParts) {
          const frame = stepSlimeSoftBodyPhysics(
            slimeSoftBodyRef.current,
            {
              dt,
              elapsed: slimeClockRef.current,
              worldX: 0,
              worldZ: 0,
              yaw: yawRef.current,
              verticalY: 0,
              isAirborne: false,
              deathMelt: 0,
            },
            DEFAULT_SLIME_SOFT_BODY_CONFIG,
          );
          applySlimeSoftBodyPose(activeRig.slimeParts, frame);
          activeRig.bodyGroup.position.y = 0;
          activeRig.slimeParts.domeGroup.scale.set(1, 1, 1);
          activeRig.slimeParts.domeGroup.position.set(0, 0, 0);
          activeRig.slimeParts.domeGroup.rotation.set(0, 0, 0);
        } else if (mode !== 'parado') {
          if (kind === 'SlimeMusgo' && activeRig.slimeParts) {
            let hopY = 0;
            let lungeZ = 0;
            let pitchX = 0;
            let rollZ = 0;
            let prepCompression = 0;
            let isAirborne = false;
            let externalImpact = 0;
            let attackPhase: SlimeAttackPhase = 'none';
            let attackProgress = 0;
            let virtualX = 0;
            let virtualZ = 0;

            if (mode === 'movimento') {
              const totalPhase = elapsed * 0.92;
              const movePose = evaluateSlimeMoveCycle(totalPhase, 1.0);
              hopY = movePose.hopY;
              lungeZ = movePose.strideZOffset;
              pitchX = movePose.pitchX;
              rollZ = movePose.rollZ;
              prepCompression = movePose.prepCompression;
              isAirborne = movePose.isAirborne;
              if (
                movePose.shouldTriggerLandingImpact &&
                !slimePrevMoveLandedRef.current
              ) {
                externalImpact = 0.55;
              }
              slimePrevMoveLandedRef.current =
                movePose.shouldTriggerLandingImpact;

              slimeTravelDistRef.current +=
                dt * 2.1 * movePose.virtualSpeedMultiplier;
              const virtualDist = slimeTravelDistRef.current + lungeZ;
              virtualX = Math.sin(yawRef.current) * virtualDist;
              virtualZ = Math.cos(yawRef.current) * virtualDist;
            } else {
              const cycle = elapsed % 1.3;
              if (cycle < 0.72) {
                const p = cycle / 0.72;
                const atkPose = evaluateSlimeAttackCycle(p);
                hopY = atkPose.hopY;
                lungeZ = atkPose.lungeZ;
                pitchX = atkPose.pitchX;
                rollZ = atkPose.rollZ;
                prepCompression = atkPose.prepCompression;
                isAirborne = atkPose.isAirborne;
                attackPhase = atkPose.phase;
                attackProgress = atkPose.phaseProgress;

                if (
                  atkPose.shouldTriggerImpact &&
                  !slimePrevAtkImpactRef.current
                ) {
                  slimePrevAtkImpactRef.current = true;
                  externalImpact = 1.05;
                } else if (!atkPose.shouldTriggerImpact) {
                  slimePrevAtkImpactRef.current = false;
                }
              } else {
                slimePrevAtkImpactRef.current = false;
              }
              virtualX = Math.sin(yawRef.current) * lungeZ;
              virtualZ = Math.cos(yawRef.current) * lungeZ;
            }

            const frame = stepSlimeSoftBodyPhysics(
              slimeSoftBodyRef.current,
              {
                dt,
                elapsed: slimeClockRef.current,
                worldX: virtualX,
                worldZ: virtualZ,
                yaw: yawRef.current,
                verticalY: hopY,
                isAirborne,
                externalImpact,
                deathMelt: 0,
                prepCompression,
                attackPhase,
                attackProgress,
              },
              DEFAULT_SLIME_SOFT_BODY_CONFIG,
            );
            applySlimeSoftBodyPose(activeRig.slimeParts, frame);

            activeRig.bodyGroup.position.y = hopY;
            const { domeGroup, puddleRing } = activeRig.slimeParts;
            domeGroup.scale.set(1, 1, 1);
            domeGroup.position.z = lungeZ;
            domeGroup.rotation.set(pitchX, 0, rollZ);

            const puddleScale =
              frame.squashXZ * (1 - Math.min(0.35, hopY * 0.65));
            if (puddleRing) {
              puddleRing.scale.set(puddleScale, 1, puddleScale);
              puddleRing.position.z = lungeZ * 0.6;
            }
          } else if (kind === 'GolemBroto' && activeRig.golemParts) {
            let bodyY = 0;
            let leftLegRotX = 0;
            let rightLegRotX = 0;
            let upperY = 0.62;
            let upperZ = 0;
            let upperPitch = 0;
            let upperYaw = 0;
            let upperRoll = 0;
            let leftArmRotX = 0;
            let rightArmRotX = 0;
            let leftArmRotZ = 0;
            let rightArmRotZ = 0;
            let headYaw = 0;

            if (mode === 'movimento') {
              const walkPhase = elapsed * 4.8;
              const stride = Math.sin(walkPhase);
              const sway = Math.cos(walkPhase);
              leftLegRotX = stride * 0.38;
              rightLegRotX = -stride * 0.38;
              leftArmRotX = -stride * 0.34;
              rightArmRotX = stride * 0.34;
              bodyY = Math.abs(stride) * 0.07;
              upperYaw = stride * 0.13;
              upperPitch = 0.08;
              upperRoll = sway * 0.06;
              headYaw = -stride * 0.07;
            } else {
              const cycle = elapsed % 1.65;
              const p = Math.min(1, cycle / 1.3);
              if (p < 0.3) {
                const t = p / 0.3;
                const ease = Math.sin((t * Math.PI) / 2);
                leftArmRotX = -2.1 * ease;
                rightArmRotX = -2.1 * ease;
                leftArmRotZ = -0.24 * ease;
                rightArmRotZ = 0.24 * ease;
                upperPitch = -0.26 * ease;
                upperY = 0.62 - 0.05 * ease;
                leftLegRotX = -0.14 * ease;
                rightLegRotX = 0.14 * ease;
              } else if (p < 0.56) {
                const t = (p - 0.3) / 0.26;
                const smash = t * t;
                const armX = THREE.MathUtils.lerp(-2.1, 0.9, smash);
                const armZ = THREE.MathUtils.lerp(0.24, -0.06, smash);
                leftArmRotX = armX;
                rightArmRotX = armX;
                leftArmRotZ = -armZ;
                rightArmRotZ = armZ;
                upperPitch = THREE.MathUtils.lerp(-0.26, 0.42, smash);
                upperY = THREE.MathUtils.lerp(0.57, 0.54, smash);
                upperZ = 0.2 * smash;
                bodyY = Math.sin(t * Math.PI) * 0.16;
                leftLegRotX = 0.22 * smash;
                rightLegRotX = -0.2 * smash;
              } else {
                const t = (p - 0.56) / 0.44;
                const recover = 1 - Math.pow(t, 0.7);
                leftArmRotX = 0.9 * recover;
                rightArmRotX = 0.9 * recover;
                leftArmRotZ = 0.06 * recover;
                rightArmRotZ = -0.06 * recover;
                upperPitch = 0.42 * recover;
                upperY = 0.62 - 0.08 * recover;
                upperZ = 0.2 * recover;
                leftLegRotX = 0.22 * recover;
                rightLegRotX = -0.2 * recover;
              }
            }

            activeRig.bodyGroup.position.y = bodyY;
            const {
              leftLegPivot,
              rightLegPivot,
              upperBodyGroup,
              leftArmPivot,
              rightArmPivot,
              headGroup,
              chestCrystal,
            } = activeRig.golemParts;

            leftLegPivot.rotation.x = leftLegRotX;
            rightLegPivot.rotation.x = rightLegRotX;
            upperBodyGroup.position.set(0, upperY, upperZ);
            upperBodyGroup.rotation.set(upperPitch, upperYaw, upperRoll);
            leftArmPivot.rotation.set(leftArmRotX, 0, leftArmRotZ);
            rightArmPivot.rotation.set(rightArmRotX, 0, rightArmRotZ);
            headGroup.rotation.y = headYaw;
            chestCrystal.rotation.y = elapsed * 2.0;
          } else if (kind === 'TitaClareira' && activeRig.titanParts) {
            let bodyY = 0;
            let leftLegRotX = 0;
            let rightLegRotX = 0;
            let upperY = 1.12;
            let upperZ = 0;
            let upperPitch = 0;
            let upperYaw = 0;
            let upperRoll = 0;
            let leftArmRotX = 0;
            let rightArmRotX = 0;
            let leftArmRotZ = -0.05;
            let rightArmRotZ = 0.05;
            let headYaw = 0;
            let headPitch = 0;
            let coreScale = 1 + Math.sin(elapsed * 2.6) * 0.07;

            if (mode === 'movimento') {
              const walkPhase = elapsed * 4.2;
              const stride = Math.sin(walkPhase);
              const sway = Math.cos(walkPhase);
              leftLegRotX = stride * 0.34;
              rightLegRotX = -stride * 0.34;
              leftArmRotX = -stride * 0.32;
              rightArmRotX = stride * 0.32;
              leftArmRotZ = -0.06;
              rightArmRotZ = 0.06;
              bodyY = Math.abs(stride) * 0.1;
              upperYaw = stride * 0.14;
              upperPitch = 0.08;
              upperRoll = sway * 0.065;
              headYaw = -stride * 0.07;
              headPitch = Math.abs(stride) * 0.04;
            } else {
              const cycle = elapsed % 1.85;
              const p = Math.min(1, cycle / 1.5);
              if (p < 0.34) {
                const t = p / 0.34;
                const ease = Math.sin((t * Math.PI) / 2);
                leftArmRotX = -2.25 * ease;
                rightArmRotX = -2.25 * ease;
                leftArmRotZ = -0.05 - 0.28 * ease;
                rightArmRotZ = 0.05 + 0.28 * ease;
                upperPitch = -0.3 * ease;
                upperY = 1.12 - 0.09 * ease;
                headPitch = -0.25 * ease;
                leftLegRotX = -0.16 * ease;
                rightLegRotX = 0.16 * ease;
                coreScale = 1 + 0.35 * ease;
              } else if (p < 0.58) {
                const t = (p - 0.34) / 0.24;
                const smash = t * t;
                const armX = THREE.MathUtils.lerp(-2.25, 1.0, smash);
                const armZ = THREE.MathUtils.lerp(0.33, -0.08, smash);
                leftArmRotX = armX;
                rightArmRotX = armX;
                leftArmRotZ = -armZ;
                rightArmRotZ = armZ;
                upperPitch = THREE.MathUtils.lerp(-0.3, 0.45, smash);
                upperY = THREE.MathUtils.lerp(1.03, 0.98, smash);
                upperZ = 0.28 * smash;
                headPitch = THREE.MathUtils.lerp(-0.25, 0.24, smash);
                bodyY = Math.sin(t * Math.PI) * 0.22;
                leftLegRotX = 0.26 * smash;
                rightLegRotX = -0.22 * smash;
                coreScale = 1.35 - 0.14 * smash;
              } else {
                const t = (p - 0.58) / 0.42;
                const recover = 1 - Math.pow(t, 0.72);
                leftArmRotX = 1.0 * recover;
                rightArmRotX = 1.0 * recover;
                leftArmRotZ = -0.05 + 0.13 * recover;
                rightArmRotZ = 0.05 - 0.13 * recover;
                upperPitch = 0.45 * recover;
                upperY = 1.12 - 0.14 * recover;
                upperZ = 0.28 * recover;
                headPitch = 0.24 * recover;
                leftLegRotX = 0.26 * recover;
                rightLegRotX = -0.22 * recover;
                coreScale = 1 + 0.21 * recover;
              }
            }

            activeRig.bodyGroup.position.y = bodyY;
            const {
              leftLegPivot,
              rightLegPivot,
              upperBodyGroup,
              leftArmPivot,
              rightArmPivot,
              headGroup,
              coreRing,
              heartCore,
            } = activeRig.titanParts;

            leftLegPivot.rotation.x = leftLegRotX;
            rightLegPivot.rotation.x = rightLegRotX;
            upperBodyGroup.position.set(0, upperY, upperZ);
            upperBodyGroup.rotation.set(upperPitch, upperYaw, upperRoll);
            leftArmPivot.rotation.set(leftArmRotX, 0, leftArmRotZ);
            rightArmPivot.rotation.set(rightArmRotX, 0, rightArmRotZ);
            headGroup.rotation.set(headPitch, headYaw, 0);
            coreRing.rotation.z = elapsed * 0.9;
            heartCore.scale.setScalar(coreScale);
          } else if (kind === 'EspectroAmetista' && activeRig.specterParts) {
            let bodyY = 0.24 + Math.sin(elapsed * 2.8) * 0.1;
            let cloakZ = 0;
            let cloakPitch = 0;
            let cloakYaw = 0;
            let cloakRoll = 0;
            let headYaw = 0;
            let headPitch = 0;
            let leftArmRotX = 0;
            let rightArmRotX = 0;
            let leftArmRotZ = 0;
            let rightArmRotZ = 0;
            let orbitTiltX = 0;
            let shardSpread = 0.72;
            let orbitSpin = elapsed * 2.4;
            let gemScale = 1 + Math.sin(elapsed * 3.4) * 0.1;

            if (mode === 'movimento') {
              const glidePhase = elapsed * 5.2;
              const sway = Math.sin(glidePhase);
              const bank = Math.cos(glidePhase);
              bodyY = 0.26 + Math.sin(glidePhase * 1.4) * 0.1;
              cloakPitch = 0.22 + Math.sin(glidePhase * 2) * 0.04;
              cloakRoll = sway * 0.13;
              cloakYaw = bank * 0.09;
              headPitch = -cloakPitch * 0.65;
              headYaw = -cloakYaw * 0.7;
              leftArmRotX = 0.32 + sway * 0.12;
              rightArmRotX = 0.32 - sway * 0.12;
              leftArmRotZ = -0.16;
              rightArmRotZ = 0.16;
              orbitTiltX = 0.24;
            } else {
              const cycle = elapsed % 1.65;
              const p = Math.min(1, cycle / 1.3);
              if (p < 0.26) {
                const t = p / 0.26;
                const ease = Math.sin((t * Math.PI) / 2);
                bodyY += 0.11 * ease;
                cloakZ = -0.2 * ease;
                cloakPitch = -0.22 * ease;
                headPitch = 0.16 * ease;
                leftArmRotX = -0.8 * ease;
                rightArmRotX = -0.8 * ease;
                leftArmRotZ = -0.6 * ease;
                rightArmRotZ = 0.6 * ease;
                shardSpread = 0.72 + 0.24 * ease;
                orbitSpin += ease * 2.2;
                gemScale = 1.24;
              } else if (p < 0.54) {
                const t = (p - 0.26) / 0.28;
                const strike = Math.sin((t * Math.PI) / 2);
                bodyY += 0.16 * Math.sin(t * Math.PI);
                cloakZ = THREE.MathUtils.lerp(-0.2, 0.44, strike);
                cloakPitch = THREE.MathUtils.lerp(-0.22, 0.32, strike);
                headPitch = -0.16 * strike;
                leftArmRotX = THREE.MathUtils.lerp(-0.8, 0.68, strike);
                rightArmRotX = THREE.MathUtils.lerp(-0.8, 0.68, strike);
                leftArmRotZ = THREE.MathUtils.lerp(-0.6, 0.4, strike);
                rightArmRotZ = THREE.MathUtils.lerp(0.6, -0.4, strike);
                orbitTiltX = 0.35 * strike;
                shardSpread = THREE.MathUtils.lerp(0.96, 0.84, strike);
                orbitSpin += 2.2 + strike * 3.5;
                gemScale = 1.35;
              } else {
                const t = (p - 0.54) / 0.46;
                const recover = 1 - Math.pow(t, 0.7);
                cloakZ = 0.44 * recover;
                cloakPitch = 0.32 * recover;
                headPitch = -0.16 * recover;
                leftArmRotX = 0.68 * recover;
                rightArmRotX = 0.68 * recover;
                leftArmRotZ = 0.4 * recover;
                rightArmRotZ = -0.4 * recover;
                orbitTiltX = 0.35 * recover;
                shardSpread = 0.72 + 0.12 * recover;
                orbitSpin += 5.7;
                gemScale = 1 + 0.26 * recover;
              }
            }

            activeRig.bodyGroup.position.y = bodyY;
            const {
              cloakGroup,
              headGroup,
              leftArmPivot,
              rightArmPivot,
              orbitGroup: specterOrbit,
              shards,
              chestGem,
            } = activeRig.specterParts;

            cloakGroup.position.set(0, 1.0, cloakZ);
            cloakGroup.rotation.set(cloakPitch, cloakYaw, cloakRoll);
            headGroup.rotation.set(headPitch, headYaw, 0);
            leftArmPivot.rotation.set(leftArmRotX, 0, leftArmRotZ);
            rightArmPivot.rotation.set(rightArmRotX, 0, rightArmRotZ);

            specterOrbit.position.z = cloakZ * 0.5;
            specterOrbit.rotation.set(orbitTiltX, orbitSpin, 0);
            for (let i = 0; i < shards.length; i++) {
              const a = (i * Math.PI) / 2;
              shards[i].position.set(
                Math.cos(a) * shardSpread,
                Math.sin(a * 2 + elapsed * 3.4) * 0.14,
                Math.sin(a) * shardSpread,
              );
              shards[i].rotation.y = elapsed * 2.6 + i;
            }
            chestGem.scale.setScalar(gemScale);
            chestGem.rotation.y = elapsed * 2.4;
          } else if (kind === 'GuardiaoObsidiana' && activeRig.guardianParts) {
            let bodyY = 0;
            let leftLegRotX = 0;
            let rightLegRotX = 0;
            const upperY = 0.78;
            let upperZ = 0;
            let upperPitch = 0;
            let upperYaw = 0;
            let upperRoll = 0;
            let leftArmRotX = -0.22;
            let leftArmRotY = 0.18;
            let rightArmRotX = 0;
            let rightArmRotY = 0;
            let rightArmRotZ = -0.05;
            let headYaw = 0;
            let coreScale = 1 + Math.sin(elapsed * 2.8) * 0.08;

            if (mode === 'movimento') {
              const walkPhase = elapsed * 4.8;
              const stride = Math.sin(walkPhase);
              const sway = Math.cos(walkPhase);
              leftLegRotX = stride * 0.38;
              rightLegRotX = -stride * 0.38;
              leftArmRotX = -0.3 - stride * 0.14;
              leftArmRotY = 0.2;
              rightArmRotX = stride * 0.32;
              rightArmRotZ = -0.08;
              bodyY = Math.abs(stride) * 0.07;
              upperYaw = stride * 0.13;
              upperPitch = 0.07;
              upperRoll = sway * 0.055;
              headYaw = -stride * 0.07;
            } else {
              const cycle = elapsed % 1.65;
              const p = Math.min(1, cycle / 1.3);
              if (p < 0.28) {
                const t = p / 0.28;
                const ease = Math.sin((t * Math.PI) / 2);
                upperYaw = -0.4 * ease;
                upperPitch = -0.16 * ease;
                leftArmRotX = -0.22 - 0.38 * ease;
                leftArmRotY = 0.18 + 0.16 * ease;
                rightArmRotX = -1.9 * ease;
                rightArmRotZ = -0.05 - 0.2 * ease;
                leftLegRotX = -0.12 * ease;
                rightLegRotX = 0.12 * ease;
                coreScale = 1 + 0.24 * ease;
              } else if (p < 0.56) {
                const t = (p - 0.28) / 0.28;
                const slash = Math.sin((t * Math.PI) / 2);
                bodyY = Math.sin(t * Math.PI) * 0.11;
                upperZ = 0.22 * slash;
                upperPitch = THREE.MathUtils.lerp(-0.16, 0.32, slash);
                upperYaw = THREE.MathUtils.lerp(-0.4, 0.48, slash);
                leftArmRotX = THREE.MathUtils.lerp(-0.6, 0.16, slash);
                leftArmRotY = THREE.MathUtils.lerp(0.34, 0.08, slash);
                rightArmRotX = THREE.MathUtils.lerp(-1.9, 0.94, slash);
                rightArmRotY = -0.24 * slash;
                rightArmRotZ = THREE.MathUtils.lerp(-0.25, 0.34, slash);
                leftLegRotX = 0.24 * slash;
                rightLegRotX = -0.2 * slash;
                coreScale = 1.24 + 0.1 * slash;
              } else {
                const t = (p - 0.56) / 0.44;
                const recover = 1 - Math.pow(t, 0.7);
                upperZ = 0.22 * recover;
                upperPitch = 0.32 * recover;
                upperYaw = 0.48 * recover;
                leftArmRotX = THREE.MathUtils.lerp(-0.22, 0.16, recover);
                leftArmRotY = THREE.MathUtils.lerp(0.18, 0.08, recover);
                rightArmRotX = 0.94 * recover;
                rightArmRotY = -0.24 * recover;
                rightArmRotZ = -0.05 + 0.39 * recover;
                leftLegRotX = 0.24 * recover;
                rightLegRotX = -0.2 * recover;
                coreScale = 1 + 0.26 * recover;
              }
            }

            activeRig.bodyGroup.position.y = bodyY;
            const {
              leftLegPivot,
              rightLegPivot,
              upperBodyGroup,
              leftArmPivot,
              rightArmPivot,
              headGroup,
              core,
            } = activeRig.guardianParts;

            leftLegPivot.rotation.x = leftLegRotX;
            rightLegPivot.rotation.x = rightLegRotX;
            upperBodyGroup.position.set(0, upperY, upperZ);
            upperBodyGroup.rotation.set(upperPitch, upperYaw, upperRoll);
            leftArmPivot.rotation.set(leftArmRotX, leftArmRotY, 0);
            rightArmPivot.rotation.set(rightArmRotX, rightArmRotY, rightArmRotZ);
            headGroup.rotation.y = headYaw;
            core.rotation.y = elapsed * 2.2;
            core.scale.setScalar(coreScale);
          } else if (kind === 'SenhorObsidiana' && activeRig.overlordParts) {
            let bodyY = 0;
            let leftLegRotX = 0;
            let rightLegRotX = 0;
            let upperY = 1.24;
            let upperZ = 0;
            let upperPitch = 0;
            let upperYaw = 0;
            let upperRoll = 0;
            let leftArmRotX = -0.22;
            let leftArmRotZ = 0.06;
            let rightArmRotX = 0;
            let rightArmRotY = 0;
            let rightArmRotZ = -0.05;
            let headYaw = 0;
            let headPitch = 0;
            let capeRotX = 0.04 + Math.sin(elapsed * 2.1) * 0.04;
            let orbScale = 1 + Math.sin(elapsed * 3.2) * 0.12;
            let coreScale = 1 + Math.sin(elapsed * 2.5) * 0.08;

            if (mode === 'movimento') {
              const walkPhase = elapsed * 4.3;
              const stride = Math.sin(walkPhase);
              const sway = Math.cos(walkPhase);
              leftLegRotX = stride * 0.34;
              rightLegRotX = -stride * 0.34;
              leftArmRotX = -0.34 - stride * 0.16;
              leftArmRotZ = 0.1;
              rightArmRotX = stride * 0.3;
              rightArmRotZ = -0.06;
              bodyY = Math.abs(stride) * 0.09;
              upperYaw = stride * 0.14;
              upperPitch = 0.08;
              upperRoll = sway * 0.06;
              headYaw = -stride * 0.07;
              capeRotX = 0.18 + Math.abs(stride) * 0.1;
            } else {
              const cycle = elapsed % 1.85;
              const p = Math.min(1, cycle / 1.5);
              if (p < 0.34) {
                const t = p / 0.34;
                const ease = Math.sin((t * Math.PI) / 2);
                upperYaw = -0.48 * ease;
                upperPitch = -0.24 * ease;
                upperY = 1.24 - 0.08 * ease;
                headPitch = -0.14 * ease;
                leftArmRotX = -0.22 - 0.7 * ease;
                leftArmRotZ = 0.06 + 0.26 * ease;
                rightArmRotX = -2.2 * ease;
                rightArmRotZ = -0.05 - 0.28 * ease;
                leftLegRotX = -0.15 * ease;
                rightLegRotX = 0.15 * ease;
                capeRotX = 0.36 * ease;
                orbScale = 1 + 0.52 * ease;
                coreScale = 1 + 0.36 * ease;
              } else if (p < 0.58) {
                const t = (p - 0.34) / 0.24;
                const cleave = Math.sin((t * Math.PI) / 2);
                bodyY = Math.sin(t * Math.PI) * 0.22;
                upperZ = 0.34 * cleave;
                upperPitch = THREE.MathUtils.lerp(-0.24, 0.44, cleave);
                upperYaw = THREE.MathUtils.lerp(-0.48, 0.58, cleave);
                headPitch = THREE.MathUtils.lerp(-0.14, 0.2, cleave);
                leftArmRotX = THREE.MathUtils.lerp(-0.92, 0.24, cleave);
                leftArmRotZ = THREE.MathUtils.lerp(0.32, 0.14, cleave);
                rightArmRotX = THREE.MathUtils.lerp(-2.2, 1.08, cleave);
                rightArmRotY = -0.3 * cleave;
                rightArmRotZ = THREE.MathUtils.lerp(-0.33, 0.42, cleave);
                leftLegRotX = 0.26 * cleave;
                rightLegRotX = -0.22 * cleave;
                capeRotX = 0.5 * cleave;
                orbScale = 1.52 - 0.18 * cleave;
                coreScale = 1.36 - 0.1 * cleave;
              } else {
                const t = (p - 0.58) / 0.42;
                const recover = 1 - Math.pow(t, 0.72);
                upperZ = 0.34 * recover;
                upperPitch = 0.44 * recover;
                upperYaw = 0.58 * recover;
                upperY = 1.24 - 0.1 * recover;
                headPitch = 0.2 * recover;
                leftArmRotX = THREE.MathUtils.lerp(-0.22, 0.24, recover);
                leftArmRotZ = 0.06 + 0.08 * recover;
                rightArmRotX = 1.08 * recover;
                rightArmRotY = -0.3 * recover;
                rightArmRotZ = -0.05 + 0.47 * recover;
                leftLegRotX = 0.26 * recover;
                rightLegRotX = -0.22 * recover;
                capeRotX = 0.04 + 0.46 * recover;
                orbScale = 1 + 0.34 * recover;
                coreScale = 1 + 0.26 * recover;
              }
            }

            activeRig.bodyGroup.position.y = bodyY;
            const {
              leftLegPivot,
              rightLegPivot,
              upperBodyGroup,
              leftArmPivot,
              rightArmPivot,
              headGroup,
              capePivot,
              abyssOrb,
              core,
            } = activeRig.overlordParts;

            leftLegPivot.rotation.x = leftLegRotX;
            rightLegPivot.rotation.x = rightLegRotX;
            upperBodyGroup.position.set(0, upperY, upperZ);
            upperBodyGroup.rotation.set(upperPitch, upperYaw, upperRoll);
            leftArmPivot.rotation.set(leftArmRotX, 0, leftArmRotZ);
            rightArmPivot.rotation.set(rightArmRotX, rightArmRotY, rightArmRotZ);
            headGroup.rotation.set(headPitch, headYaw, 0);
            capePivot.rotation.x = capeRotX;

            abyssOrb.position.y = -1.06 + Math.sin(elapsed * 3.6) * 0.08;
            abyssOrb.rotation.y = elapsed * 2.5;
            abyssOrb.rotation.x = elapsed * 1.4;
            abyssOrb.scale.setScalar(orbScale);
            core.scale.setScalar(coreScale);
          } else if (kind === 'AranhaAbissal' && activeRig.spiderParts) {
            let bodyY = 0;
            let thoraxZ = 0;
            let thoraxPitch = 0;
            let mandibleSpread = 0.12;
            const abdomenScale = 1 + Math.sin(elapsed * 4.2) * 0.06;
            let scuttleFactor = 1;

            if (mode === 'movimento') {
              const ph = elapsed * 11.5;
              bodyY = Math.abs(Math.sin(ph * 2)) * 0.055;
              thoraxPitch = 0.08;
              mandibleSpread = 0.14 + Math.sin(elapsed * 9.0) * 0.07;
            } else {
              scuttleFactor = 0.25;
              const cycle = elapsed % 1.55;
              const p = Math.min(1, cycle / 1.2);
              if (p < 0.28) {
                const t = p / 0.28;
                thoraxZ = -0.16 * t;
                thoraxPitch = -0.2 * t;
                mandibleSpread = 0.12 + 0.5 * t;
              } else if (p < 0.58) {
                const t = (p - 0.28) / 0.3;
                const lunge = Math.sin((t * Math.PI) / 2);
                bodyY = Math.sin(t * Math.PI) * 0.2;
                thoraxZ = THREE.MathUtils.lerp(-0.16, 0.4, lunge);
                thoraxPitch = THREE.MathUtils.lerp(-0.2, 0.24, lunge);
                mandibleSpread = THREE.MathUtils.lerp(0.62, -0.1, lunge);
              } else {
                const t = (p - 0.58) / 0.42;
                const recover = 1 - Math.pow(t, 0.7);
                thoraxZ = 0.4 * recover;
                thoraxPitch = 0.24 * recover;
                mandibleSpread = 0.12 - 0.22 * recover;
              }
            }

            activeRig.bodyGroup.position.y = bodyY;
            const {
              thoraxGroup,
              abdomenMesh,
              leftMandible,
              rightMandible,
              legs,
            } = activeRig.spiderParts;
            thoraxGroup.position.set(0, 0.56, thoraxZ);
            thoraxGroup.rotation.x = thoraxPitch;
            abdomenMesh.scale.set(
              0.95 * abdomenScale,
              0.85 * abdomenScale,
              1.28 * abdomenScale,
            );
            leftMandible.rotation.y = -mandibleSpread;
            rightMandible.rotation.y = mandibleSpread;
            const legYawOffsets = [0.42, 0.0, -0.45];
            const scuttlePhase = elapsed * 11.5;
            for (const leg of legs) {
              const tripod =
                (leg.side === -1 ? 0 : Math.PI) + (leg.index % 2) * Math.PI;
              const step =
                Math.sin(scuttlePhase + tripod) * 0.3 * scuttleFactor;
              const lift =
                Math.max(0, Math.cos(scuttlePhase + tripod)) *
                0.24 *
                scuttleFactor;
              leg.pivot.rotation.y = leg.side * legYawOffsets[leg.index] + step;
              leg.pivot.rotation.z = leg.side * lift;
              leg.knee.rotation.z = -leg.side * lift * 0.65;
            }
          } else if (kind === 'SentinelaRunica' && activeRig.sentinelParts) {
            let bodyY = Math.sin(elapsed * 2.8) * 0.12;
            let tiltX = mode === 'movimento' ? 0.16 : 0.06;
            let bladeSpread = 0.96;
            let bladeForward = 0;
            let bladePitch = 0;
            let ringBoost = 1;
            let eyeScale = 1 + Math.sin(elapsed * 3.6) * 0.12;

            if (mode === 'ataque') {
              const cycle = elapsed % 1.65;
              const p = Math.min(1, cycle / 1.3);
              if (p < 0.32) {
                const t = p / 0.32;
                const ease = Math.sin((t * Math.PI) / 2);
                bodyY += 0.18 * ease;
                tiltX = -0.2 * ease;
                bladeSpread = 0.96 + 0.4 * ease;
                bladeForward = -0.2 * ease;
                bladePitch = -0.48 * ease;
                ringBoost = 2.8;
                eyeScale = 1.4;
              } else if (p < 0.58) {
                const t = (p - 0.32) / 0.26;
                const strike = Math.sin((t * Math.PI) / 2);
                tiltX = THREE.MathUtils.lerp(-0.2, 0.28, strike);
                bladeSpread = THREE.MathUtils.lerp(1.36, 0.7, strike);
                bladeForward = THREE.MathUtils.lerp(-0.2, 0.55, strike);
                bladePitch = THREE.MathUtils.lerp(-0.48, 0.95, strike);
                ringBoost = 4.6;
                eyeScale = 1.6;
              } else {
                const t = (p - 0.58) / 0.42;
                const recover = 1 - Math.pow(t, 0.7);
                tiltX = 0.28 * recover;
                bladeSpread = 0.96 - 0.26 * recover;
                bladeForward = 0.55 * recover;
                bladePitch = 0.95 * recover;
                ringBoost = 1 + 2.2 * recover;
                eyeScale = 1 + 0.42 * recover;
              }
            }

            activeRig.bodyGroup.position.y = bodyY;
            const {
              coreGroup,
              outerRing,
              innerRing,
              leftBladePivot,
              rightBladePivot,
              eyeCore,
            } = activeRig.sentinelParts;
            coreGroup.rotation.x = tiltX;
            outerRing.rotation.z = elapsed * 1.4 * ringBoost;
            outerRing.rotation.x = Math.sin(elapsed * 1.8) * 0.35;
            innerRing.rotation.y = -elapsed * 2.2 * ringBoost;
            innerRing.rotation.x = Math.PI / 3;
            leftBladePivot.position.set(
              -bladeSpread,
              1.28 + Math.sin(elapsed * 3.5) * 0.08,
              bladeForward,
            );
            rightBladePivot.position.set(
              bladeSpread,
              1.28 + Math.cos(elapsed * 3.5) * 0.08,
              bladeForward,
            );
            leftBladePivot.rotation.x = bladePitch;
            rightBladePivot.rotation.x = bladePitch;
            eyeCore.scale.setScalar(eyeScale);
            eyeCore.rotation.y = elapsed * 2.4;
          } else if (kind === 'ColossoCarmesim' && activeRig.colossusParts) {
            let bodyY = 0;
            let leftLegRotX = 0;
            let rightLegRotX = 0;
            const upperY = 0.74;
            let upperZ = 0;
            let upperPitch = 0;
            let upperYaw = 0;
            let upperRoll = 0;
            let leftArmRotX = 0;
            let rightArmRotX = 0;
            let headYaw = 0;
            let coreScale = 1 + Math.sin(elapsed * 2.8) * 0.08;

            if (mode === 'movimento') {
              const wp = elapsed * 4.4;
              const stride = Math.sin(wp);
              const sway = Math.cos(wp);
              leftLegRotX = stride * 0.36;
              rightLegRotX = -stride * 0.36;
              leftArmRotX = -stride * 0.32;
              rightArmRotX = stride * 0.32;
              bodyY = Math.abs(stride) * 0.08;
              upperYaw = stride * 0.13;
              upperPitch = 0.1;
              upperRoll = sway * 0.07;
              headYaw = -stride * 0.07;
            } else {
              const cycle = elapsed % 1.75;
              const p = Math.min(1, cycle / 1.4);
              if (p < 0.34) {
                const t = p / 0.34;
                const ease = Math.sin((t * Math.PI) / 2);
                upperPitch = -0.26 * ease;
                upperYaw = -0.38 * ease;
                rightArmRotX = -2.1 * ease;
                leftArmRotX = -0.75 * ease;
                coreScale = 1 + 0.32 * ease;
              } else if (p < 0.58) {
                const t = (p - 0.34) / 0.24;
                const smash = t * t;
                bodyY = Math.sin(t * Math.PI) * 0.16;
                upperZ = 0.26 * smash;
                upperPitch = THREE.MathUtils.lerp(-0.26, 0.42, smash);
                upperYaw = THREE.MathUtils.lerp(-0.38, 0.42, smash);
                rightArmRotX = THREE.MathUtils.lerp(-2.1, 1.0, smash);
                leftArmRotX = THREE.MathUtils.lerp(-0.75, 0.32, smash);
                leftLegRotX = 0.22 * smash;
                rightLegRotX = -0.2 * smash;
                coreScale = 1.32;
              } else {
                const t = (p - 0.58) / 0.42;
                const recover = 1 - Math.pow(t, 0.7);
                upperZ = 0.26 * recover;
                upperPitch = 0.42 * recover;
                upperYaw = 0.42 * recover;
                rightArmRotX = 1.0 * recover;
                leftArmRotX = 0.32 * recover;
                leftLegRotX = 0.22 * recover;
                rightLegRotX = -0.2 * recover;
                coreScale = 1 + 0.24 * recover;
              }
            }

            activeRig.bodyGroup.position.y = bodyY;
            const {
              leftLegPivot,
              rightLegPivot,
              upperBodyGroup,
              leftArmPivot,
              rightArmPivot,
              headGroup,
              furnaceCore,
            } = activeRig.colossusParts;
            leftLegPivot.rotation.x = leftLegRotX;
            rightLegPivot.rotation.x = rightLegRotX;
            upperBodyGroup.position.set(0, upperY, upperZ);
            upperBodyGroup.rotation.set(upperPitch, upperYaw, upperRoll);
            leftArmPivot.rotation.set(leftArmRotX, 0, -0.06);
            rightArmPivot.rotation.set(rightArmRotX, 0, 0.06);
            headGroup.rotation.y = headYaw;
            furnaceCore.scale.setScalar(coreScale);
            furnaceCore.rotation.y = elapsed * 2.0;
          } else if (kind === 'MonarcaAbissal' && activeRig.monarchParts) {
            let bodyY = 0.14 + Math.sin(elapsed * 3.0) * 0.09;
            let leftLegRotX = 0.12;
            let rightLegRotX = -0.12;
            const upperY = 1.24;
            let upperZ = 0;
            let upperPitch = 0.08;
            let upperYaw = 0;
            let upperRoll = 0;
            let leftArmRotX = -0.28;
            let leftArmRotZ = 0.12;
            let rightArmRotX = -0.15;
            let rightArmRotY = 0;
            let rightArmRotZ = -0.08;
            let wingFlap = Math.sin(elapsed * 3.2) * 0.2;
            let starScale = 1 + Math.sin(elapsed * 3.4) * 0.14;
            let coreScale = 1 + Math.sin(elapsed * 2.8) * 0.1;

            if (mode === 'movimento') {
              const gp = elapsed * 4.2;
              const stride = Math.sin(gp);
              leftLegRotX = 0.16 + stride * 0.22;
              rightLegRotX = 0.16 - stride * 0.22;
              upperRoll = Math.cos(gp) * 0.065;
              upperYaw = stride * 0.12;
              leftArmRotX = -0.34 - stride * 0.14;
              rightArmRotX = -0.15 + stride * 0.2;
            } else {
              const cycle = elapsed % 1.95;
              const p = Math.min(1, cycle / 1.6);
              if (p < 0.34) {
                const t = p / 0.34;
                const ease = Math.sin((t * Math.PI) / 2);
                bodyY += 0.2 * ease;
                upperYaw = -0.52 * ease;
                upperPitch = -0.24 * ease;
                rightArmRotX = -2.15 * ease;
                rightArmRotZ = -0.36 * ease;
                leftArmRotX = -0.9 * ease;
                leftArmRotZ = 0.4 * ease;
                wingFlap = -0.55 * ease;
                starScale = 1 + 0.55 * ease;
                coreScale = 1 + 0.4 * ease;
              } else if (p < 0.6) {
                const t = (p - 0.34) / 0.26;
                const cleave = Math.sin((t * Math.PI) / 2);
                bodyY += 0.22 * Math.sin(t * Math.PI);
                upperZ = 0.38 * cleave;
                upperPitch = THREE.MathUtils.lerp(-0.24, 0.4, cleave);
                upperYaw = THREE.MathUtils.lerp(-0.52, 0.62, cleave);
                rightArmRotX = THREE.MathUtils.lerp(-2.15, 1.02, cleave);
                rightArmRotY = -0.32 * cleave;
                rightArmRotZ = THREE.MathUtils.lerp(-0.36, 0.42, cleave);
                leftArmRotX = THREE.MathUtils.lerp(-0.9, 0.24, cleave);
                wingFlap = THREE.MathUtils.lerp(-0.55, 0.4, cleave);
                starScale = 1.55;
                coreScale = 1.4;
              } else {
                const t = (p - 0.6) / 0.4;
                const recover = 1 - Math.pow(t, 0.72);
                upperZ = 0.38 * recover;
                upperPitch = 0.4 * recover;
                upperYaw = 0.62 * recover;
                rightArmRotX = THREE.MathUtils.lerp(-0.15, 1.02, recover);
                rightArmRotY = -0.32 * recover;
                rightArmRotZ = -0.08 + 0.5 * recover;
                leftArmRotX = THREE.MathUtils.lerp(-0.28, 0.24, recover);
                wingFlap = 0.4 * recover;
                starScale = 1 + 0.36 * recover;
                coreScale = 1 + 0.28 * recover;
              }
            }

            activeRig.bodyGroup.position.y = bodyY;
            const {
              leftLegPivot,
              rightLegPivot,
              upperBodyGroup,
              leftArmPivot,
              rightArmPivot,
              leftWingPivot,
              rightWingPivot,
              voidStar,
              chestCore,
            } = activeRig.monarchParts;
            leftLegPivot.rotation.x = leftLegRotX;
            rightLegPivot.rotation.x = rightLegRotX;
            upperBodyGroup.position.set(0, upperY, upperZ);
            upperBodyGroup.rotation.set(upperPitch, upperYaw, upperRoll);
            leftArmPivot.rotation.set(leftArmRotX, 0, leftArmRotZ);
            rightArmPivot.rotation.set(rightArmRotX, rightArmRotY, rightArmRotZ);
            leftWingPivot.rotation.y = 0.26 + wingFlap;
            rightWingPivot.rotation.y = -0.26 - wingFlap;
            voidStar.rotation.y = elapsed * 2.6;
            voidStar.rotation.x = elapsed * 1.5;
            voidStar.scale.setScalar(starScale);
            chestCore.scale.setScalar(coreScale);
          } else {
            activeRig.bodyGroup.position.y = Math.sin(elapsed * 2.4) * 0.03;
          }

          if (
            activeRig.orbitGroup &&
            !activeRig.specterParts &&
            !activeRig.sentinelParts
          ) {
            activeRig.orbitGroup.rotation.y = elapsed * 1.8;
          }
          if (activeRig.haloRing && !activeRig.sentinelParts) {
            activeRig.haloRing.rotation.z = elapsed * 1.1;
          }
        }
      }

      camera.position.set(0, curCamY, curDist);
      camera.lookAt(0, curTargetY, 0);

      const pp = proPixelizerRef.current;
      if (pp.enabled) {
        ppEffect.render(scene, camera, pp);
      } else {
        renderer.render(scene, camera);
      }
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      frameId = window.setTimeout(tick, 16);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          if (!m.geometry?.userData?.__sharedGlbAsset) {
            m.geometry?.dispose();
          }
          if (Array.isArray(m.material)) {
            m.material.forEach((mt) => mt.dispose());
          } else {
            m.material?.dispose();
          }
        }
      });
      ppEffect.dispose();
      shadowTex.dispose();
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
      sceneRef.current = null;
      rigRef.current = null;
      shadowTexRef.current = null;
    };
  }, []);

  return (
    <div className="relative w-full h-full rounded-xl overflow-hidden border border-slate-800 bg-slate-950 select-none">
      <div
        ref={mountRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
      />
      <div className="pointer-events-none absolute top-2 left-2.5 flex items-center gap-1.5">
        <span className="rounded bg-slate-950/85 border border-slate-800 px-2 py-0.5 text-[10px] font-medium text-slate-300">
          Arraste para girar
        </span>
        {isBoss && (
          <span className="rounded bg-amber-950/85 border border-amber-500/40 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
            Chefe
          </span>
        )}
      </div>
    </div>
  );
}
