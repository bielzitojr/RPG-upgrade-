import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CHARACTERS } from '../game/characters';
import {
  applyHeroDeathPose,
  getHeroDeathDuration,
  prepareCharacterOpacity,
  setCharacterDeathOpacity,
} from '../game/heroDeathAnim';
import {
  CharacterRig,
  applyElyCombatAnimation,
  applyFrancisCombatAnimation,
  applyMartinsCombatAnimation,
  applyMixamoHeroCombatAnimation,
  applySkinnedHeroCombatAnimation,
  createCharacterMesh,
  preloadAllNewHeroModels,
  preloadArianaModel,
  preloadBielModel,
  preloadElyModel,
  preloadFrancisModel,
  preloadMartinsModel,
} from '../game/models';
import {
  DEFAULT_PRO_PIXELIZER_SETTINGS,
  ProPixelizerEffect,
  ProPixelizerSettings,
} from '../game/proPixelizer';
import { createContactShadowTexture } from '../game/textures';
import { CharacterId } from '../game/types';

export type HeroAnimMode = 'parado' | 'movimento' | 'ataque' | 'morte';

function disposeHeroRig(scene: THREE.Scene, rig: CharacterRig): void {
  scene.remove(rig.group);
  rig.group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      if (!m.geometry?.userData?.__sharedGlbAsset) {
        m.geometry?.dispose();
      }
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const mat of mats) {
        mat?.dispose();
      }
    }
  });
}

interface HeroPreview3DProps {
  character: CharacterId;
  animMode?: HeroAnimMode;
  proPixelizer?: ProPixelizerSettings;
}

function getHeroFraming(character: CharacterId): {
  dist: number;
  targetY: number;
  camY: number;
} {
  switch (character) {
    case 'francis':
      return { dist: 3.85, targetY: 1.05, camY: 1.95 };
    case 'martins':
      return { dist: 3.45, targetY: 0.98, camY: 1.82 };
    case 'ely':
      return { dist: 3.5, targetY: 0.98, camY: 1.85 };
    case 'ariana':
      return { dist: 3.5, targetY: 0.97, camY: 1.83 };
    case 'baldur':
      return { dist: 3.85, targetY: 1.05, camY: 1.95 };
    case 'theo':
      return { dist: 3.6, targetY: 1.0, camY: 1.88 };
    case 'taiga':
      return { dist: 3.55, targetY: 0.99, camY: 1.86 };
    case 'sandra':
      return { dist: 3.5, targetY: 0.98, camY: 1.85 };
    case 'harley':
      return { dist: 3.5, targetY: 0.98, camY: 1.84 };
    case 'anchie':
      return { dist: 3.45, targetY: 0.96, camY: 1.82 };
    case 'teka':
      return { dist: 3.45, targetY: 0.96, camY: 1.82 };
    case 'biel':
    default:
      return { dist: 3.55, targetY: 0.99, camY: 1.86 };
  }
}

export function HeroPreview3D({
  character,
  animMode = 'parado',
  proPixelizer = DEFAULT_PRO_PIXELIZER_SETTINGS,
}: HeroPreview3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const rigRef = useRef<CharacterRig | null>(null);
  const framingRef = useRef(getHeroFraming(character));
  const sceneRef = useRef<THREE.Scene | null>(null);
  const shadowTexRef = useRef<THREE.Texture | null>(null);
  const plinthRingRef = useRef<THREE.Mesh | null>(null);
  const characterRef = useRef<CharacterId>(character);
  const animModeRef = useRef<HeroAnimMode>(animMode);
  const proPixelizerRef = useRef<ProPixelizerSettings>(proPixelizer);
  const elapsedRef = useRef(0);
  const yawRef = useRef(0.42);
  const prevCharRef = useRef<CharacterId>(character);
  const deathLoopCountRef = useRef(-1);

  useEffect(() => {
    proPixelizerRef.current = proPixelizer;
  }, [proPixelizer]);

  useEffect(() => {
    const charChanged = prevCharRef.current !== character;
    prevCharRef.current = character;
    characterRef.current = character;
    animModeRef.current = animMode;
    framingRef.current = getHeroFraming(character);
    elapsedRef.current = 0;
    deathLoopCountRef.current = -1;
    if (charChanged) {
      yawRef.current = 0.42;
    }

    const scene = sceneRef.current;
    const shadowTex = shadowTexRef.current;
    if (!scene || !shadowTex) return;

    if (rigRef.current) {
      disposeHeroRig(scene, rigRef.current);
      rigRef.current = null;
    }

    const nextRig = createCharacterMesh(character, shadowTex);
    nextRig.group.position.set(0, 0, 0);
    nextRig.group.userData.ppCategory = 'actor';
    nextRig.auraRing.userData.ppSkipMetadata = true;
    prepareCharacterOpacity(nextRig);
    scene.add(nextRig.group);
    rigRef.current = nextRig;

    if (plinthRingRef.current) {
      (plinthRingRef.current.material as THREE.MeshBasicMaterial).color.set(
        CHARACTERS[character].accentHex,
      );
    }
  }, [character, animMode]);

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

    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x1e293b, 0.9);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.05);
    keyLight.position.set(4.2, 7.8, 5.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(512, 512);
    keyLight.shadow.camera.left = -3.0;
    keyLight.shadow.camera.right = 3.0;
    keyLight.shadow.camera.top = 4.0;
    keyLight.shadow.camera.bottom = -3.0;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.8);
    rimLight.position.set(-4.5, 4.0, -4.5);
    scene.add(rimLight);

    const drawSize = new THREE.Vector2();
    renderer.getDrawingBufferSize(drawSize);
    const ppEffect = new ProPixelizerEffect(renderer, drawSize.x, drawSize.y);

    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(1.55, 1.82, 0.22, 32),
      new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.76,
        metalness: 0.22,
      }),
    );
    plinth.position.y = -0.11;
    plinth.receiveShadow = true;
    plinth.userData.ppCategory = 'terrain';
    scene.add(plinth);

    const plinthRing = new THREE.Mesh(
      new THREE.RingGeometry(1.42, 1.52, 36),
      new THREE.MeshBasicMaterial({
        color: CHARACTERS[characterRef.current].accentHex,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
      }),
    );
    plinthRing.rotation.x = -Math.PI / 2;
    plinthRing.position.y = 0.006;
    plinthRing.userData.ppSkipMetadata = true;
    scene.add(plinthRing);
    plinthRingRef.current = plinthRing;

    void preloadBielModel();
    void preloadArianaModel();
    void preloadMartinsModel();
    void preloadElyModel();
    void preloadFrancisModel();
    void preloadAllNewHeroModels();
    const shadowTex = createContactShadowTexture();
    shadowTexRef.current = shadowTex;

    const initialRig = createCharacterMesh(characterRef.current, shadowTex);
    initialRig.group.userData.ppCategory = 'actor';
    initialRig.auraRing.userData.ppSkipMetadata = true;
    prepareCharacterOpacity(initialRig);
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
      if (mode !== 'parado') {
        elapsedRef.current += dt;
      }
      const elapsed = elapsedRef.current;

      if (!dragging && (mode === 'movimento' || mode === 'ataque')) {
        yawRef.current += dt * 0.55;
      }

      const targetFraming = framingRef.current;
      curDist = THREE.MathUtils.damp(curDist, targetFraming.dist, 7, dt);
      curTargetY = THREE.MathUtils.damp(curTargetY, targetFraming.targetY, 7, dt);
      curCamY = THREE.MathUtils.damp(curCamY, targetFraming.camY, 7, dt);

      let rig = rigRef.current;
      const charId = characterRef.current;
      if (rig) {
        rig.group.rotation.y = yawRef.current;
        if (mode === 'movimento' || mode === 'ataque') {
          rig.auraRing.rotation.z = elapsed * 0.85;
        }

        const isMoving = mode === 'movimento';
        const isAttack = mode === 'ataque';
        const runBlend = isMoving ? 1 : 0;
        const idleFactor = 1 - runBlend;
        const walkPhase = elapsed * 11.4;

        if (mode === 'morte') {
          const duration = getHeroDeathDuration(charId);
          const loopPeriod = duration + 0.95;
          const loopIndex = Math.floor(elapsed / loopPeriod);
          if (loopIndex !== deathLoopCountRef.current) {
            deathLoopCountRef.current = loopIndex;
            disposeHeroRig(scene, rig);
            const freshRig = createCharacterMesh(charId, shadowTex);
            freshRig.group.position.set(0, 0, 0);
            freshRig.group.userData.ppCategory = 'actor';
            freshRig.auraRing.userData.ppSkipMetadata = true;
            freshRig.group.rotation.y = yawRef.current;
            prepareCharacterOpacity(freshRig);
            scene.add(freshRig.group);
            rigRef.current = freshRig;
            rig = freshRig;
          }
          const localT = elapsed % loopPeriod;
          const p = Math.min(1, localT / duration);
          const fade = applyHeroDeathPose(rig, charId, p, dt);
          setCharacterDeathOpacity(rig, localT >= duration ? 0 : fade);
        } else if (charId === 'martins' && rig.martinsParts) {
          rig.bodyGroup.position.y = 0;
          applyMartinsCombatAnimation(rig.martinsParts, {
            elapsed,
            walkPhase,
            runBlend,
            turnLean: 0,
            boxerIdlePulse: mode === 'parado' ? 0 : Math.sin(elapsed * 4.8),
            attackProgress: isAttack
              ? Math.min(1, (elapsed % 0.85) / 0.68)
              : null,
            comboStep: isAttack ? Math.floor(elapsed / 0.85) % 3 : 0,
            dashProgress: null,
            hurtIntensity: 0,
          });
        } else if (charId === 'ely' && rig.elyParts) {
          rig.bodyGroup.position.y = 0;
          applyElyCombatAnimation(rig.elyParts, {
            elapsed,
            walkPhase,
            runBlend,
            turnLean: 0,
            idlePulse: mode === 'parado' ? 0 : Math.sin(elapsed * 3.6),
            attackProgress: isAttack
              ? Math.min(1, (elapsed % 0.85) / 0.68)
              : null,
            comboStep: isAttack ? Math.floor(elapsed / 0.85) % 3 : 0,
            dashProgress: null,
            hurtIntensity: 0,
          });
        } else if (charId === 'francis' && rig.francisParts) {
          rig.bodyGroup.position.y = 0;
          applyFrancisCombatAnimation(rig.francisParts, {
            elapsed,
            walkPhase,
            runBlend,
            turnLean: 0,
            breathPulse: mode === 'parado' ? 0 : Math.sin(elapsed * 2.2),
            attackProgress: isAttack
              ? Math.min(1, (elapsed % 0.95) / 0.76)
              : null,
            comboStep: isAttack ? Math.floor(elapsed / 0.95) % 3 : 0,
            dashProgress: null,
            hurtIntensity: 0,
          });
        } else if (rig.mixamoHeroParts) {
          const isRangedCombo =
            charId === 'biel' ||
            charId === 'ariana' ||
            charId === 'anchie' ||
            charId === 'theo';
          const cycle = isRangedCombo ? 0.9 : 0.85;
          rig.bodyGroup.position.y = 0;
          applyMixamoHeroCombatAnimation(rig.mixamoHeroParts, charId, {
            elapsed,
            walkPhase,
            runBlend,
            turnLean: 0,
            boxerIdlePulse: mode === 'parado' ? 0 : Math.sin(elapsed * 3.8),
            attackProgress: isAttack
              ? Math.min(1, (elapsed % cycle) / (cycle * 0.8))
              : null,
            comboStep: isAttack
              ? Math.floor(elapsed / cycle) % (isRangedCombo ? 2 : 3)
              : 0,
            dashProgress: null,
            hurtIntensity: 0,
          });
        } else if (rig.skinnedHeroParts) {
          const isRangedCombo = charId === 'sandra';
          const cycle = isRangedCombo ? 0.9 : 0.82;
          rig.bodyGroup.position.y = 0;
          applySkinnedHeroCombatAnimation(rig.skinnedHeroParts, charId, {
            elapsed,
            walkPhase,
            runBlend,
            turnLean: 0,
            idlePulse: mode === 'parado' ? 0 : Math.sin(elapsed * 3.4),
            attackProgress: isAttack
              ? Math.min(1, (elapsed % cycle) / (cycle * 0.8))
              : null,
            comboStep: isAttack
              ? Math.floor(elapsed / cycle) % (isRangedCombo ? 2 : 3)
              : 0,
            dashProgress: null,
            hurtIntensity: 0,
          });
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
      plinthRingRef.current = null;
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
      </div>
    </div>
  );
}
