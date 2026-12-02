import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { CHARACTERS } from '../game/characters';
import { getCityNpcProfile } from '../game/cityNpcInteractions';
import {
  CITY_NPC_SPECS,
  CityNpcRig,
  CityNpcSpawnSpec,
  applyCityNpcTalkAnim,
  createCityNpcMesh,
} from '../game/cityNpcs';
import { applyHeroTalkAnim, applyNpcTalkAnim } from '../game/dialogueAnim';
import {
  CharacterRig,
  NpcRig,
  createCharacterMesh,
  createNpcMesh,
} from '../game/models';
import {
  DEFAULT_PRO_PIXELIZER_SETTINGS,
  ProPixelizerEffect,
  ProPixelizerSettings,
} from '../game/proPixelizer';
import { NPC_DEFINITIONS } from '../game/quests';
import { createContactShadowTexture } from '../game/textures';
import { CharacterId, NpcId } from '../game/types';

export type PortraitSubject =
  | { kind: 'hero'; character: CharacterId }
  | { kind: 'npc'; npcId: NpcId }
  | { kind: 'cityNpc'; cityNpcId: string };

interface DialoguePortrait3DProps {
  subject: PortraitSubject;
  speaking?: boolean;
  facing?: 'left' | 'right';
  proPixelizer?: ProPixelizerSettings;
  className?: string;
}

function disposeGroup(scene: THREE.Scene, group: THREE.Group): void {
  scene.remove(group);
  group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      if (!m.geometry?.userData?.__sharedGlbAsset) {
        m.geometry?.dispose();
      }
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const mat of mats) {
        if (!mat) continue;
        const std = mat as THREE.MeshStandardMaterial;
        if (std.map && !std.map.userData?.__sharedGlbAsset) std.map.dispose();
        mat.dispose();
      }
    }
  });
}

function getHeroPortraitFraming(character: CharacterId): {
  camY: number;
  targetY: number;
  dist: number;
} {
  switch (character) {
    case 'biel':
      return { camY: 1.62, targetY: 1.52, dist: 1.9 };
    case 'francis':
      return { camY: 1.68, targetY: 1.56, dist: 2.0 };
    case 'ariana':
      return { camY: 1.58, targetY: 1.48, dist: 1.88 };
    case 'ely':
      return { camY: 1.56, targetY: 1.46, dist: 1.85 };
    case 'baldur':
      return { camY: 1.68, targetY: 1.56, dist: 2.02 };
    case 'theo':
      return { camY: 1.62, targetY: 1.52, dist: 1.92 };
    case 'taiga':
      return { camY: 1.6, targetY: 1.5, dist: 1.9 };
    case 'sandra':
      return { camY: 1.58, targetY: 1.48, dist: 1.88 };
    case 'harley':
      return { camY: 1.58, targetY: 1.48, dist: 1.88 };
    case 'anchie':
      return { camY: 1.56, targetY: 1.46, dist: 1.85 };
    case 'teka':
      return { camY: 1.54, targetY: 1.44, dist: 1.84 };
    case 'martins':
    default:
      return { camY: 1.6, targetY: 1.5, dist: 1.88 };
  }
}

export function DialoguePortrait3D({
  subject,
  speaking = false,
  facing = 'right',
  proPixelizer = DEFAULT_PRO_PIXELIZER_SETTINGS,
  className = '',
}: DialoguePortrait3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const speakingRef = useRef(speaking);
  speakingRef.current = speaking;
  const facingRef = useRef(facing);
  facingRef.current = facing;
  const proPixelizerRef = useRef(proPixelizer);
  proPixelizerRef.current = proPixelizer;

  const subjectKey =
    subject.kind === 'hero'
      ? `hero:${subject.character}`
      : subject.kind === 'npc'
        ? `npc:${subject.npcId}`
        : `cityNpc:${subject.cityNpcId}`;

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

    const width = Math.max(80, container.clientWidth);
    const height = Math.max(80, container.clientHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const citySpec: CityNpcSpawnSpec | undefined =
      subject.kind === 'cityNpc'
        ? CITY_NPC_SPECS.find((s) => s.id === subject.cityNpcId) ?? CITY_NPC_SPECS[0]
        : undefined;

    const accentHex =
      subject.kind === 'hero'
        ? CHARACTERS[subject.character].accentHex
        : subject.kind === 'npc'
          ? NPC_DEFINITIONS[subject.npcId].accentHex
          : Number.parseInt(
              getCityNpcProfile(subject.cityNpcId).accentColor.replace('#', ''),
              16,
            ) || 0x60a5fa;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1326);

    const cityScale = citySpec?.visual.scale ?? 1.0;
    const framing =
      subject.kind === 'hero'
        ? getHeroPortraitFraming(subject.character)
        : subject.kind === 'cityNpc'
          ? {
              camY: 1.56 * cityScale,
              targetY: 1.44 * cityScale,
              dist: 1.92 * cityScale,
            }
          : { camY: 1.62, targetY: 1.52, dist: 1.95 };

    const camera = new THREE.PerspectiveCamera(30, width / height, 0.1, 20);
    camera.position.set(0, framing.camY, framing.dist);
    camera.lookAt(0, framing.targetY, 0);

    const hemi = new THREE.HemisphereLight(0xf8fafc, 0x1e293b, 1.55);
    const keyLight = new THREE.DirectionalLight(0xfffbeb, 2.05);
    keyLight.position.set(1.6, 2.8, 2.4);
    const fillLight = new THREE.DirectionalLight(0xbae6fd, 0.9);
    fillLight.position.set(-2.0, 1.6, 1.8);
    const rimLight = new THREE.DirectionalLight(accentHex, 1.35);
    rimLight.position.set(0, 2.2, -2.5);
    scene.add(hemi, keyLight, fillLight, rimLight);

    // Moldura luminosa de fundo sutil estilo retrato RPG
    const backdropDisc = new THREE.Mesh(
      new THREE.CircleGeometry(1.15, 28),
      new THREE.MeshBasicMaterial({
        color: accentHex,
        transparent: true,
        opacity: 0.12,
      }),
    );
    backdropDisc.position.set(0, framing.targetY, -1.1);
    backdropDisc.userData.ppSkipMetadata = true;
    scene.add(backdropDisc);

    const shadowTex = createContactShadowTexture();
    let heroRig: CharacterRig | null = null;
    let npcRig: NpcRig | null = null;
    let cityNpcRig: CityNpcRig | null = null;

    if (subject.kind === 'hero') {
      heroRig = createCharacterMesh(subject.character, shadowTex);
      heroRig.auraRing.visible = false;
      for (const child of heroRig.group.children) {
        if (child !== heroRig.bodyGroup) {
          child.visible = false;
        }
      }
      heroRig.group.userData.ppCategory = 'actor';
      scene.add(heroRig.group);
    } else if (subject.kind === 'npc') {
      npcRig = createNpcMesh(subject.npcId, shadowTex);
      npcRig.markerGroup.visible = false;
      npcRig.auraRing.visible = false;
      npcRig.shadow.visible = false;
      npcRig.group.userData.ppCategory = 'actor';
      scene.add(npcRig.group);
    } else if (citySpec) {
      cityNpcRig = createCityNpcMesh(citySpec.visual, shadowTex);
      for (const child of cityNpcRig.group.children) {
        if (child !== cityNpcRig.bodyGroup) {
          child.visible = false;
        }
      }
      cityNpcRig.group.userData.ppCategory = 'actor';
      scene.add(cityNpcRig.group);
    }

    const drawSize = new THREE.Vector2();
    renderer.getDrawingBufferSize(drawSize);
    const pixelizer = new ProPixelizerEffect(
      renderer,
      Math.max(1, drawSize.x),
      Math.max(1, drawSize.y),
    );

    const onResize = () => {
      if (!container) return;
      const w = Math.max(80, container.clientWidth);
      const h = Math.max(80, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.getDrawingBufferSize(drawSize);
      pixelizer.setSize(Math.max(1, drawSize.x), Math.max(1, drawSize.y));
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    let rafId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;

    const animate = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      const baseYaw = facingRef.current === 'right' ? 0.34 : -0.34;

      if (heroRig && subject.kind === 'hero') {
        heroRig.group.rotation.y =
          baseYaw + Math.sin(elapsed * 1.4) * 0.035;
        applyHeroTalkAnim(
          heroRig,
          subject.character,
          elapsed,
          speakingRef.current,
        );
      } else if (npcRig && subject.kind === 'npc') {
        npcRig.group.rotation.y =
          baseYaw + Math.sin(elapsed * 1.5 + 0.8) * 0.04;
        applyNpcTalkAnim(npcRig, elapsed, speakingRef.current);
      } else if (cityNpcRig && citySpec) {
        cityNpcRig.group.rotation.y =
          baseYaw + Math.sin(elapsed * 1.5 + 0.6) * 0.04;
        applyCityNpcTalkAnim(
          cityNpcRig,
          citySpec.visual,
          elapsed,
          speakingRef.current,
        );
      }

      const px = proPixelizerRef.current;
      if (px.enabled) {
        pixelizer.render(scene, camera, px);
      } else {
        renderer.render(scene, camera);
      }

      rafId = window.requestAnimationFrame(animate);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      pixelizer.dispose();
      if (heroRig) disposeGroup(scene, heroRig.group);
      if (npcRig) disposeGroup(scene, npcRig.group);
      // City NPCs compartilham geometrias/materiais cacheados com a cena principal
      if (cityNpcRig) scene.remove(cityNpcRig.group);
      backdropDisc.geometry.dispose();
      (backdropDisc.material as THREE.Material).dispose();
      shadowTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [subjectKey]);

  return (
    <div
      ref={mountRef}
      className={`relative overflow-hidden select-none ${className}`}
    />
  );
}
