import * as THREE from 'three';
import {
  PVA_DETECTION_LEVEL_LABELS,
  PvaAgentSnapshot,
  PvaDebugHudSummary,
  PvaEnvironmentState,
} from './pvaTypes';
import { getSpeciesProfile } from './pvaConfig';
import { PvaEngine } from './pvaSystem';

const MAX_RAYS = 24;
const MAX_MEMORIES = 12;
const ARC_SEGMENTS = 24;

function buildWedgePositions(
  originX: number,
  originY: number,
  originZ: number,
  gazeYaw: number,
  halfAngleRad: number,
  radius: number,
  outArray: Float32Array,
): number {
  let idx = 0;
  const startYaw = gazeYaw - halfAngleRad;
  const endYaw = gazeYaw + halfAngleRad;

  // Borda esquerda
  outArray[idx++] = originX;
  outArray[idx++] = originY;
  outArray[idx++] = originZ;
  outArray[idx++] = originX + Math.sin(startYaw) * radius;
  outArray[idx++] = originY;
  outArray[idx++] = originZ + Math.cos(startYaw) * radius;

  // Arco externo
  for (let i = 0; i < ARC_SEGMENTS; i++) {
    const a0 = startYaw + (i / ARC_SEGMENTS) * (endYaw - startYaw);
    const a1 = startYaw + ((i + 1) / ARC_SEGMENTS) * (endYaw - startYaw);
    outArray[idx++] = originX + Math.sin(a0) * radius;
    outArray[idx++] = originY;
    outArray[idx++] = originZ + Math.cos(a0) * radius;
    outArray[idx++] = originX + Math.sin(a1) * radius;
    outArray[idx++] = originY;
    outArray[idx++] = originZ + Math.cos(a1) * radius;
  }

  // Borda direita
  outArray[idx++] = originX + Math.sin(endYaw) * radius;
  outArray[idx++] = originY;
  outArray[idx++] = originZ + Math.cos(endYaw) * radius;
  outArray[idx++] = originX;
  outArray[idx++] = originY;
  outArray[idx++] = originZ;

  return idx / 3;
}

function buildRingPositions(
  originX: number,
  originY: number,
  originZ: number,
  radius: number,
  outArray: Float32Array,
): number {
  let idx = 0;
  for (let i = 0; i < ARC_SEGMENTS; i++) {
    const a0 = (i / ARC_SEGMENTS) * Math.PI * 2;
    const a1 = ((i + 1) / ARC_SEGMENTS) * Math.PI * 2;
    outArray[idx++] = originX + Math.sin(a0) * radius;
    outArray[idx++] = originY;
    outArray[idx++] = originZ + Math.cos(a0) * radius;
    outArray[idx++] = originX + Math.sin(a1) * radius;
    outArray[idx++] = originY;
    outArray[idx++] = originZ + Math.cos(a1) * radius;
  }
  return idx / 3;
}

export class PvaDebugVisualizer3D {
  public readonly group = new THREE.Group();
  private enabled = false;

  private centralBuf = new Float32Array((ARC_SEGMENTS + 2) * 2 * 3);
  private centralGeo = new THREE.BufferGeometry();
  private centralLines: THREE.LineSegments;

  private periphBuf = new Float32Array((ARC_SEGMENTS + 2) * 2 * 3);
  private periphGeo = new THREE.BufferGeometry();
  private periphLines: THREE.LineSegments;

  private rangeRingBuf = new Float32Array(ARC_SEGMENTS * 2 * 3);
  private rangeRingGeo = new THREE.BufferGeometry();
  private rangeRingLines: THREE.LineSegments;

  private clearRayBuf = new Float32Array(MAX_RAYS * 2 * 3);
  private clearRayGeo = new THREE.BufferGeometry();
  private clearRayLines: THREE.LineSegments;

  private partialRayBuf = new Float32Array(MAX_RAYS * 2 * 3);
  private partialRayGeo = new THREE.BufferGeometry();
  private partialRayLines: THREE.LineSegments;

  private occludedRayBuf = new Float32Array(MAX_RAYS * 2 * 3);
  private occludedRayGeo = new THREE.BufferGeometry();
  private occludedRayLines: THREE.LineSegments;

  private memoryMarkers: THREE.Mesh[] = [];
  private memoryGeo = new THREE.OctahedronGeometry(0.28, 0);
  private memoryMat = new THREE.MeshBasicMaterial({
    color: 0xc084fc,
    wireframe: true,
    transparent: true,
    opacity: 0.85,
  });

  private attentionMarker: THREE.Mesh;

  constructor(scene: THREE.Object3D) {
    this.group.visible = false;
    this.group.userData.ppSkipMetadata = true;

    const makeLines = (
      buf: Float32Array,
      geo: THREE.BufferGeometry,
      color: number,
      opacity: number,
    ): THREE.LineSegments => {
      geo.setAttribute('position', new THREE.BufferAttribute(buf, 3));
      const mat = new THREE.LineBasicMaterial({
        color,
        transparent: true,
        opacity,
        depthWrite: false,
      });
      const lines = new THREE.LineSegments(geo, mat);
      lines.frustumCulled = false;
      lines.userData.ppSkipMetadata = true;
      return lines;
    };

    this.centralLines = makeLines(this.centralBuf, this.centralGeo, 0x22d3ee, 0.85);
    this.periphLines = makeLines(this.periphBuf, this.periphGeo, 0xf59e0b, 0.65);
    this.rangeRingLines = makeLines(this.rangeRingBuf, this.rangeRingGeo, 0x38bdf8, 0.35);
    this.clearRayLines = makeLines(this.clearRayBuf, this.clearRayGeo, 0x22c55e, 0.9);
    this.partialRayLines = makeLines(this.partialRayBuf, this.partialRayGeo, 0xfacc15, 0.9);
    this.occludedRayLines = makeLines(this.occludedRayBuf, this.occludedRayGeo, 0xef4444, 0.78);

    this.attentionMarker = new THREE.Mesh(
      new THREE.RingGeometry(0.48, 0.62, 24),
      new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      }),
    );
    this.attentionMarker.rotation.x = -Math.PI / 2;
    this.attentionMarker.visible = false;
    this.attentionMarker.userData.ppSkipMetadata = true;

    for (let i = 0; i < MAX_MEMORIES; i++) {
      const m = new THREE.Mesh(this.memoryGeo, this.memoryMat);
      m.visible = false;
      m.userData.ppSkipMetadata = true;
      this.memoryMarkers.push(m);
      this.group.add(m);
    }

    this.group.add(
      this.centralLines,
      this.periphLines,
      this.rangeRingLines,
      this.clearRayLines,
      this.partialRayLines,
      this.occludedRayLines,
      this.attentionMarker,
    );
    scene.add(this.group);
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.group.visible = enabled;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public update(snapshot: PvaAgentSnapshot | null): void {
    if (!this.enabled || !snapshot) {
      this.group.visible = false;
      return;
    }
    this.group.visible = true;

    const { eyeOrigin, gazeYaw, config, perceived, memories, attention } = snapshot;
    const coneY = 0.14;
    const centralHalfRad = ((config.centralVisionAngle * 0.5) * Math.PI) / 180;
    const periphHalfRad = ((config.peripheralVisionAngle * 0.5) * Math.PI) / 180;

    // 1. Cones horizontal central e periférico (faixa média limitada para clareza visual no mapa)
    const displayRange = Math.min(26, config.mediumRange);
    const cCount = buildWedgePositions(
      eyeOrigin.x,
      coneY,
      eyeOrigin.z,
      gazeYaw,
      centralHalfRad,
      displayRange,
      this.centralBuf,
    );
    this.centralGeo.setDrawRange(0, cCount);
    (this.centralGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;

    const pCount = buildWedgePositions(
      eyeOrigin.x,
      coneY + 0.02,
      eyeOrigin.z,
      gazeYaw,
      periphHalfRad,
      displayRange * 0.85,
      this.periphBuf,
    );
    this.periphGeo.setDrawRange(0, pCount);
    (this.periphGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;

    const rCount = buildRingPositions(
      eyeOrigin.x,
      coneY,
      eyeOrigin.z,
      config.shortRange,
      this.rangeRingBuf,
    );
    this.rangeRingGeo.setDrawRange(0, rCount);
    (this.rangeRingGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;

    // 2. Raios visuais coloridos por estado (livre, parcial, obstruído)
    let clearIdx = 0;
    let partialIdx = 0;
    let occIdx = 0;
    let clearVerts = 0;
    let partialVerts = 0;
    let occVerts = 0;

    for (let i = 0; i < perceived.length; i++) {
      const p = perceived[i];
      for (let j = 0; j < p.samplePoints.length; j++) {
        const sp = p.samplePoints[j];
        if (!sp.visible) {
          if (occVerts + 2 <= MAX_RAYS * 2) {
            this.occludedRayBuf[occIdx++] = eyeOrigin.x;
            this.occludedRayBuf[occIdx++] = eyeOrigin.y;
            this.occludedRayBuf[occIdx++] = eyeOrigin.z;
            this.occludedRayBuf[occIdx++] = sp.x;
            this.occludedRayBuf[occIdx++] = sp.y;
            this.occludedRayBuf[occIdx++] = sp.z;
            occVerts += 2;
          }
        } else if (p.exposure < 0.72) {
          if (partialVerts + 2 <= MAX_RAYS * 2) {
            this.partialRayBuf[partialIdx++] = eyeOrigin.x;
            this.partialRayBuf[partialIdx++] = eyeOrigin.y;
            this.partialRayBuf[partialIdx++] = eyeOrigin.z;
            this.partialRayBuf[partialIdx++] = sp.x;
            this.partialRayBuf[partialIdx++] = sp.y;
            this.partialRayBuf[partialIdx++] = sp.z;
            partialVerts += 2;
          }
        } else if (clearVerts + 2 <= MAX_RAYS * 2) {
          this.clearRayBuf[clearIdx++] = eyeOrigin.x;
          this.clearRayBuf[clearIdx++] = eyeOrigin.y;
          this.clearRayBuf[clearIdx++] = eyeOrigin.z;
          this.clearRayBuf[clearIdx++] = sp.x;
          this.clearRayBuf[clearIdx++] = sp.y;
          this.clearRayBuf[clearIdx++] = sp.z;
          clearVerts += 2;
        }
      }
    }

    this.clearRayGeo.setDrawRange(0, clearVerts);
    (this.clearRayGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    this.partialRayGeo.setDrawRange(0, partialVerts);
    (this.partialRayGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    this.occludedRayGeo.setDrawRange(0, occVerts);
    (this.occludedRayGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;

    // 3. Marcador do alvo em foco de atenção
    if (attention.targetPos) {
      this.attentionMarker.visible = true;
      this.attentionMarker.position.set(
        attention.targetPos.x,
        0.16,
        attention.targetPos.z,
      );
    } else {
      this.attentionMarker.visible = false;
    }

    // 4. Marcadores das últimas posições conhecidas na memória visual
    for (let i = 0; i < MAX_MEMORIES; i++) {
      const m = this.memoryMarkers[i];
      if (i < memories.length && !memories[i].stillVisible) {
        const rec = memories[i];
        m.visible = true;
        m.position.set(
          rec.lastKnownPosition.x,
          1.15,
          rec.lastKnownPosition.z,
        );
        m.rotation.y += 0.04;
      } else {
        m.visible = false;
      }
    }
  }

  public dispose(): void {
    this.centralGeo.dispose();
    this.periphGeo.dispose();
    this.rangeRingGeo.dispose();
    this.clearRayGeo.dispose();
    this.partialRayGeo.dispose();
    this.occludedRayGeo.dispose();
    this.memoryGeo.dispose();
    this.memoryMat.dispose();
    (this.centralLines.material as THREE.Material).dispose();
    (this.periphLines.material as THREE.Material).dispose();
    (this.rangeRingLines.material as THREE.Material).dispose();
    (this.clearRayLines.material as THREE.Material).dispose();
    (this.partialRayLines.material as THREE.Material).dispose();
    (this.occludedRayLines.material as THREE.Material).dispose();
    this.attentionMarker.geometry.dispose();
    (this.attentionMarker.material as THREE.Material).dispose();
  }
}

export function buildPvaDebugHudSummary(
  enabled: boolean,
  engine: PvaEngine,
  inspectedAgentId: string | null,
  env: PvaEnvironmentState,
): PvaDebugHudSummary | undefined {
  if (!enabled) return undefined;
  const stats = engine.getStepStats();
  const snap = inspectedAgentId ? engine.getAgentSnapshot(inspectedAgentId) : null;
  return {
    enabled: true,
    dayPhase: env.dayPhase,
    ambientLight: env.ambientLight,
    fogDensity: env.fogDensity,
    rainIntensity: env.rainIntensity,
    totalAgents: engine.getAgentCount(),
    activeRaychecksLastStep: stats.rayChecksPerformed,
    inspectedAgent: snap
      ? {
          id: snap.id,
          name: snap.name,
          speciesLabel: getSpeciesProfile(snap.speciesId).label,
          temperament: snap.temperament,
          behaviorIntent: snap.behavior.intent,
          behaviorReason: snap.behavior.reason,
          emotionalState: snap.behavior.emotionalState,
          vigilance: snap.attention.vigilance,
          distraction: snap.attention.distraction,
          attentionTargetId: snap.attention.targetId,
          perceivedCount: snap.perceived.filter((p) => p.visible).length,
          memoryCount: snap.memories.length,
          topPerceived: [...snap.perceived]
            .sort((a, b) => b.confidence - a.confidence)
            .slice(0, 4)
            .map((p) => ({
              entityId: p.entityId,
              label:
                p.confirmedIdentity ??
                p.suspectedIdentity ??
                p.perceivedCategory ??
                p.entityId,
              level: p.detectionLevel,
              levelLabel: PVA_DETECTION_LEVEL_LABELS[p.detectionLevel],
              confidence: p.confidence,
              distance: p.distance,
              zone: p.zone,
              exposure: p.exposure,
              effectiveLight: p.effectiveLight,
              misidentifiedAs: p.misidentifiedAs,
            })),
          topMemories: [...snap.memories]
            .sort((a, b) => b.confidence - a.confidence)
            .slice(0, 4)
            .map((m) => ({
              entityId: m.entityId,
              identity:
                m.confirmedIdentity ??
                m.probableIdentity ??
                m.perceivedCategory ??
                'Presença desconhecida',
              confidence: m.confidence,
              timeSinceLastSeen: m.timeSinceLastSeen,
              emotionalState: m.emotionalState,
              lastKnownPos: { ...m.lastKnownPosition },
            })),
        }
      : null,
  };
}
