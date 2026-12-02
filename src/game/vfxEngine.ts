import * as THREE from 'three';
import { ZoneId } from './types';

const MAX_SPARKS = 240;
const MAX_PUFFS = 140;
const MAX_SHOCKWAVES = 28;
const MAX_GHOSTS = 18;
const MAX_AMBIENT_MOTES = 85;
const MAX_RAIN_STREAKS = 140;

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();
const _moteColor = new THREE.Color();
const _quat = new THREE.Quaternion();
const _up = new THREE.Vector3(0, 1, 0);
const _dir = new THREE.Vector3();

interface SparkItem {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  gravity: number;
  drag: number;
  life: number;
  maxLife: number;
  scale0: number;
  scale1: number;
  alignVel: boolean;
  r: number;
  g: number;
  b: number;
}

interface PuffItem {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale0: number;
  scale1: number;
  r: number;
  g: number;
  b: number;
}

interface ShockwaveItem {
  mesh: THREE.Mesh;
  mat: THREE.ShaderMaterial;
  active: boolean;
  life: number;
  maxLife: number;
  radius0: number;
  radius1: number;
}

interface DashGhostItem {
  group: THREE.Group;
  ringMat: THREE.MeshBasicMaterial;
  pillarMat: THREE.MeshBasicMaterial;
  active: boolean;
  life: number;
  maxLife: number;
}

interface AmbientMote {
  x: number;
  y: number;
  z: number;
  vy: number;
  phase: number;
  scale: number;
}

interface RainStreak {
  x: number;
  y: number;
  z: number;
  speed: number;
  len: number;
}

export interface VfxUpdateContext {
  dt: number;
  elapsed: number;
  camera: THREE.Camera;
  focusX: number;
  focusZ: number;
  zone: ZoneId;
  isNight: boolean;
  rainIntensity: number;
  inSewer: boolean;
  inInterior: boolean;
}

function createSoftGlowTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  grad.addColorStop(0.28, 'rgba(255, 255, 255, 0.82)');
  grad.addColorStop(0.62, 'rgba(255, 255, 255, 0.24)');
  grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createShockwaveMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uProgress: { value: 0 },
      uColor: { value: new THREE.Color(0x38bdf8) },
      uOpacity: { value: 1.0 },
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
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0 || r < 0.22) discard;
        float rim = smoothstep(0.45, 0.92, r) * (1.0 - smoothstep(0.92, 1.0, r));
        float inner = smoothstep(0.22, 0.86, r) * 0.35;
        float fade = pow(1.0 - clamp(uProgress, 0.0, 1.0), 1.35);
        float alpha = (rim * 1.15 + inner) * fade * uOpacity;
        vec3 col = mix(uColor, vec3(1.0), rim * 0.45);
        gl_FragColor = vec4(col, alpha);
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
}

export class VfxEngine {
  private combatGroup: THREE.Group;
  private outdoorGroup: THREE.Group;

  private softGlowTex: THREE.CanvasTexture;
  private sparkGeo: THREE.OctahedronGeometry;
  private sparkMat: THREE.MeshBasicMaterial;
  private sparkMesh: THREE.InstancedMesh;
  private sparks: SparkItem[] = [];
  private sparkCursor = 0;

  private puffGeo: THREE.PlaneGeometry;
  private puffMat: THREE.MeshBasicMaterial;
  private puffMesh: THREE.InstancedMesh;
  private puffs: PuffItem[] = [];
  private puffCursor = 0;

  private shockwaveGeo: THREE.PlaneGeometry;
  private shockwaves: ShockwaveItem[] = [];
  private shockwaveCursor = 0;

  private ghostRingGeo: THREE.RingGeometry;
  private ghostPillarGeo: THREE.CylinderGeometry;
  private ghosts: DashGhostItem[] = [];
  private ghostCursor = 0;

  private ambientGeo: THREE.PlaneGeometry;
  private ambientMat: THREE.MeshBasicMaterial;
  private ambientMesh: THREE.InstancedMesh;
  private ambientMotes: AmbientMote[] = [];

  private rainGeo: THREE.PlaneGeometry;
  private rainMat: THREE.MeshBasicMaterial;
  private rainMesh: THREE.InstancedMesh;
  private rainStreaks: RainStreak[] = [];

  private trailAccum = 0;
  private auraAccum = 0;

  constructor(combatGroup: THREE.Group, outdoorGroup: THREE.Group) {
    this.combatGroup = combatGroup;
    this.outdoorGroup = outdoorGroup;
    this.softGlowTex = createSoftGlowTexture();

    // 1. Instanced Sparks
    this.sparkGeo = new THREE.OctahedronGeometry(0.11, 0);
    this.sparkMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.94,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.sparkMesh = new THREE.InstancedMesh(
      this.sparkGeo,
      this.sparkMat,
      MAX_SPARKS,
    );
    this.sparkMesh.frustumCulled = false;
    this.sparkMesh.userData.ppSkipMetadata = true;
    this.sparkMesh.count = 0;
    this.combatGroup.add(this.sparkMesh);
    for (let i = 0; i < MAX_SPARKS; i++) {
      this.sparks.push({
        active: false,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        gravity: 9.8,
        drag: 0.96,
        life: 0,
        maxLife: 0.4,
        scale0: 1,
        scale1: 0,
        alignVel: false,
        r: 1,
        g: 1,
        b: 1,
      });
    }

    // 2. Instanced Soft Glow Puffs
    this.puffGeo = new THREE.PlaneGeometry(1, 1);
    this.puffMat = new THREE.MeshBasicMaterial({
      map: this.softGlowTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.puffMesh = new THREE.InstancedMesh(
      this.puffGeo,
      this.puffMat,
      MAX_PUFFS,
    );
    this.puffMesh.frustumCulled = false;
    this.puffMesh.userData.ppSkipMetadata = true;
    this.puffMesh.count = 0;
    this.combatGroup.add(this.puffMesh);
    for (let i = 0; i < MAX_PUFFS; i++) {
      this.puffs.push({
        active: false,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.4,
        scale0: 0.6,
        scale1: 1.6,
        r: 1,
        g: 1,
        b: 1,
      });
    }

    // 3. Pooled Ground Shockwaves (ShaderMaterial)
    this.shockwaveGeo = new THREE.PlaneGeometry(2, 2);
    this.shockwaveGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < MAX_SHOCKWAVES; i++) {
      const mat = createShockwaveMaterial();
      const mesh = new THREE.Mesh(this.shockwaveGeo, mat);
      mesh.visible = false;
      mesh.userData.ppSkipMetadata = true;
      this.combatGroup.add(mesh);
      this.shockwaves.push({
        mesh,
        mat,
        active: false,
        life: 0,
        maxLife: 0.4,
        radius0: 0.4,
        radius1: 3.0,
      });
    }

    // 4. Pooled Dash Afterimages
    this.ghostRingGeo = new THREE.RingGeometry(0.45, 0.72, 24);
    this.ghostRingGeo.rotateX(-Math.PI / 2);
    this.ghostPillarGeo = new THREE.CylinderGeometry(0.32, 0.48, 1.65, 12, 1, true);
    for (let i = 0; i < MAX_GHOSTS; i++) {
      const group = new THREE.Group();
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.75,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(this.ghostRingGeo, ringMat);
      ring.position.y = 0.09;

      const pillarMat = new THREE.MeshBasicMaterial({
        color: 0x67e8f9,
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const pillar = new THREE.Mesh(this.ghostPillarGeo, pillarMat);
      pillar.position.y = 0.88;

      group.add(ring, pillar);
      group.visible = false;
      group.userData.ppSkipMetadata = true;
      this.combatGroup.add(group);
      this.ghosts.push({
        group,
        ringMat,
        pillarMat,
        active: false,
        life: 0,
        maxLife: 0.3,
      });
    }

    // 5. Ambient World Motes (Outdoor)
    this.ambientGeo = new THREE.PlaneGeometry(0.42, 0.42);
    this.ambientMat = new THREE.MeshBasicMaterial({
      map: this.softGlowTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.ambientMesh = new THREE.InstancedMesh(
      this.ambientGeo,
      this.ambientMat,
      MAX_AMBIENT_MOTES,
    );
    this.ambientMesh.frustumCulled = false;
    this.ambientMesh.userData.ppSkipMetadata = true;
    this.outdoorGroup.add(this.ambientMesh);
    for (let i = 0; i < MAX_AMBIENT_MOTES; i++) {
      this.ambientMotes.push({
        x: (Math.random() - 0.5) * 34,
        y: 0.4 + Math.random() * 4.2,
        z: (Math.random() - 0.5) * 34,
        vy: 0.28 + Math.random() * 0.42,
        phase: Math.random() * Math.PI * 2,
        scale: 0.55 + Math.random() * 0.85,
      });
    }

    // 6. Storm Rain Streaks (Outdoor)
    this.rainGeo = new THREE.PlaneGeometry(0.035, 0.95);
    this.rainMat = new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.rainMesh = new THREE.InstancedMesh(
      this.rainGeo,
      this.rainMat,
      MAX_RAIN_STREAKS,
    );
    this.rainMesh.frustumCulled = false;
    this.rainMesh.userData.ppSkipMetadata = true;
    this.rainMesh.visible = false;
    this.outdoorGroup.add(this.rainMesh);
    for (let i = 0; i < MAX_RAIN_STREAKS; i++) {
      this.rainStreaks.push({
        x: (Math.random() - 0.5) * 36,
        y: Math.random() * 14,
        z: (Math.random() - 0.5) * 36,
        speed: 19 + Math.random() * 7,
        len: 0.8 + Math.random() * 0.65,
      });
    }
  }

  public clear(): void {
    for (const s of this.sparks) s.active = false;
    for (const p of this.puffs) p.active = false;
    for (const sw of this.shockwaves) {
      sw.active = false;
      sw.mesh.visible = false;
    }
    for (const g of this.ghosts) {
      g.active = false;
      g.group.visible = false;
    }
    this.sparkMesh.count = 0;
    this.puffMesh.count = 0;
  }

  public emitBurst(
    x: number,
    y: number,
    z: number,
    colorHex: number,
    count: number,
    opts?: {
      speed?: number;
      upward?: number;
      gravity?: number;
      life?: number;
      scale?: number;
      withPuff?: boolean;
    },
  ): void {
    _color.setHex(colorHex);
    const spdBase = opts?.speed ?? 2.4;
    const upBase = opts?.upward ?? 2.2;
    const grav = opts?.gravity ?? 9.2;
    const life = opts?.life ?? 0.46;
    const sc = opts?.scale ?? 1.0;

    for (let i = 0; i < count; i++) {
      const s = this.sparks[this.sparkCursor];
      this.sparkCursor = (this.sparkCursor + 1) % MAX_SPARKS;
      const a = Math.random() * Math.PI * 2;
      const spd = spdBase * (0.65 + Math.random() * 1.15);
      s.active = true;
      s.x = x;
      s.y = y;
      s.z = z;
      s.vx = Math.cos(a) * spd;
      s.vy = upBase * (0.45 + Math.random() * 0.95);
      s.vz = Math.sin(a) * spd;
      s.gravity = grav;
      s.drag = 0.96;
      s.life = life * (0.8 + Math.random() * 0.35);
      s.maxLife = s.life;
      s.scale0 = (0.85 + Math.random() * 0.55) * sc;
      s.scale1 = 0.05;
      s.alignVel = true;
      s.r = _color.r;
      s.g = _color.g;
      s.b = _color.b;
    }

    if (opts?.withPuff !== false && count >= 6) {
      this.emitPuff(x, y, z, colorHex, 0.85 * sc, 2.05 * sc, life * 0.85);
    }
  }

  public emitDirectionalBurst(
    x: number,
    y: number,
    z: number,
    yaw: number,
    colorHex: number,
    count: number,
    spread = 0.75,
    speed = 6.2,
  ): void {
    _color.setHex(colorHex);
    for (let i = 0; i < count; i++) {
      const s = this.sparks[this.sparkCursor];
      this.sparkCursor = (this.sparkCursor + 1) % MAX_SPARKS;
      const a = yaw + (Math.random() - 0.5) * spread * 2;
      const spd = speed * (0.65 + Math.random() * 0.7);
      s.active = true;
      s.x = x;
      s.y = y;
      s.z = z;
      s.vx = Math.sin(a) * spd;
      s.vy = 0.8 + Math.random() * 2.1;
      s.vz = Math.cos(a) * spd;
      s.gravity = 5.5;
      s.drag = 0.93;
      s.life = 0.28 + Math.random() * 0.14;
      s.maxLife = s.life;
      s.scale0 = 0.95 + Math.random() * 0.45;
      s.scale1 = 0.05;
      s.alignVel = true;
      s.r = _color.r;
      s.g = _color.g;
      s.b = _color.b;
    }
  }

  public emitRisingSpiral(
    x: number,
    y: number,
    z: number,
    colorHex: number,
    count = 16,
    radius = 0.95,
  ): void {
    _color.setHex(colorHex);
    for (let i = 0; i < count; i++) {
      const s = this.sparks[this.sparkCursor];
      this.sparkCursor = (this.sparkCursor + 1) % MAX_SPARKS;
      const a = (i / Math.max(1, count)) * Math.PI * 2 + Math.random() * 0.3;
      const r = radius * (0.4 + Math.random() * 0.6);
      s.active = true;
      s.x = x + Math.cos(a) * r;
      s.y = y + Math.random() * 0.35;
      s.z = z + Math.sin(a) * r;
      s.vx = -Math.sin(a) * 1.9;
      s.vy = 2.8 + Math.random() * 2.2;
      s.vz = Math.cos(a) * 1.9;
      s.gravity = -1.6;
      s.drag = 0.97;
      s.life = 0.55 + Math.random() * 0.25;
      s.maxLife = s.life;
      s.scale0 = 1.05;
      s.scale1 = 0.08;
      s.alignVel = true;
      s.r = _color.r;
      s.g = _color.g;
      s.b = _color.b;
    }
    this.emitPuff(x, y + 0.4, z, colorHex, 0.9, 2.5, 0.5);
  }

  public emitPuff(
    x: number,
    y: number,
    z: number,
    colorHex: number,
    scale0 = 0.7,
    scale1 = 1.9,
    life = 0.38,
    vy = 0.45,
  ): void {
    _color.setHex(colorHex);
    const p = this.puffs[this.puffCursor];
    this.puffCursor = (this.puffCursor + 1) % MAX_PUFFS;
    p.active = true;
    p.x = x;
    p.y = y;
    p.z = z;
    p.vx = (Math.random() - 0.5) * 0.6;
    p.vy = vy;
    p.vz = (Math.random() - 0.5) * 0.6;
    p.life = life;
    p.maxLife = life;
    p.scale0 = scale0;
    p.scale1 = scale1;
    p.r = _color.r;
    p.g = _color.g;
    p.b = _color.b;
  }

  public emitTrail(
    x: number,
    y: number,
    z: number,
    vx: number,
    vz: number,
    colorHex: number,
    scale = 0.72,
    withPuff = false,
  ): void {
    _color.setHex(colorHex);
    const s = this.sparks[this.sparkCursor];
    this.sparkCursor = (this.sparkCursor + 1) % MAX_SPARKS;
    s.active = true;
    s.x = x + (Math.random() - 0.5) * 0.18;
    s.y = y + (Math.random() - 0.5) * 0.14;
    s.z = z + (Math.random() - 0.5) * 0.18;
    s.vx = -vx * 0.14 + (Math.random() - 0.5) * 0.9;
    s.vy = 0.35 + Math.random() * 0.6;
    s.vz = -vz * 0.14 + (Math.random() - 0.5) * 0.9;
    s.gravity = 0.8;
    s.drag = 0.94;
    s.life = 0.22 + Math.random() * 0.08;
    s.maxLife = s.life;
    s.scale0 = scale;
    s.scale1 = 0.05;
    s.alignVel = true;
    s.r = _color.r;
    s.g = _color.g;
    s.b = _color.b;

    if (withPuff) {
      this.emitPuff(x, y, z, colorHex, scale * 0.85, scale * 1.55, 0.22, 0.25);
    }
  }

  public emitShockwave(
    x: number,
    z: number,
    colorHex: number,
    radius1 = 3.2,
    duration = 0.36,
    y = 0.12,
    radius0 = 0.4,
  ): void {
    const sw = this.shockwaves[this.shockwaveCursor];
    this.shockwaveCursor = (this.shockwaveCursor + 1) % MAX_SHOCKWAVES;
    sw.active = true;
    sw.life = duration;
    sw.maxLife = duration;
    sw.radius0 = radius0;
    sw.radius1 = radius1;
    sw.mat.uniforms.uColor.value.setHex(colorHex);
    sw.mat.uniforms.uProgress.value = 0;
    sw.mat.uniforms.uOpacity.value = 1.0;
    sw.mesh.position.set(x, y, z);
    sw.mesh.scale.setScalar(radius0);
    sw.mesh.visible = true;
  }

  public emitDashGhost(
    x: number,
    z: number,
    yaw: number,
    colorHex = 0x38bdf8,
  ): void {
    const g = this.ghosts[this.ghostCursor];
    this.ghostCursor = (this.ghostCursor + 1) % MAX_GHOSTS;
    g.active = true;
    g.life = 0.3;
    g.maxLife = 0.3;
    g.group.position.set(x, 0, z);
    g.group.rotation.y = yaw;
    g.group.scale.setScalar(1);
    g.ringMat.color.setHex(colorHex);
    g.pillarMat.color.setHex(colorHex);
    g.ringMat.opacity = 0.78;
    g.pillarMat.opacity = 0.34;
    g.group.visible = true;
  }

  public shouldEmitTrail(dt: number): boolean {
    if (dt <= 0) return false;
    this.trailAccum += dt;
    if (this.trailAccum >= 0.028) {
      this.trailAccum %= 0.028;
      return true;
    }
    return false;
  }

  public shouldEmitAura(dt: number): boolean {
    if (dt <= 0) return false;
    this.auraAccum += dt;
    if (this.auraAccum >= 0.09) {
      this.auraAccum %= 0.09;
      return true;
    }
    return false;
  }

  public update(ctx: VfxUpdateContext): void {
    const { dt, elapsed, camera, focusX, focusZ, zone, isNight, rainIntensity, inSewer, inInterior } = ctx;

    // 1. Update Instanced Sparks
    let sparkCount = 0;
    for (let i = 0; i < MAX_SPARKS; i++) {
      const s = this.sparks[i];
      if (!s.active) continue;
      s.life -= dt;
      if (s.life <= 0) {
        s.active = false;
        continue;
      }
      const dragPow = Math.pow(s.drag, dt * 60);
      s.vx *= dragPow;
      s.vz *= dragPow;
      s.vy -= s.gravity * dt;
      s.x += s.vx * dt;
      s.y = Math.max(0.06, s.y + s.vy * dt);
      s.z += s.vz * dt;

      const t = 1 - s.life / s.maxLife;
      const sc = THREE.MathUtils.lerp(s.scale0, s.scale1, t);
      _dummy.position.set(s.x, s.y, s.z);
      if (s.alignVel) {
        _dir.set(s.vx, s.vy, s.vz);
        if (_dir.lengthSq() > 0.001) {
          _dir.normalize();
          _quat.setFromUnitVectors(_up, _dir);
          _dummy.quaternion.copy(_quat);
        }
        _dummy.scale.set(sc * 0.72, sc * 1.9, sc * 0.72);
      } else {
        _dummy.rotation.set(elapsed * 4 + i, elapsed * 3, 0);
        _dummy.scale.setScalar(sc);
      }
      _dummy.updateMatrix();
      this.sparkMesh.setMatrixAt(sparkCount, _dummy.matrix);
      _color.setRGB(s.r * (1 - t * 0.35), s.g * (1 - t * 0.35), s.b * (1 - t * 0.35));
      this.sparkMesh.setColorAt(sparkCount, _color);
      sparkCount += 1;
    }
    this.sparkMesh.count = sparkCount;
    this.sparkMesh.instanceMatrix.needsUpdate = true;
    if (this.sparkMesh.instanceColor) {
      this.sparkMesh.instanceColor.needsUpdate = true;
    }

    // 2. Update Instanced Glow Puffs (billboarded to camera)
    let puffCount = 0;
    for (let i = 0; i < MAX_PUFFS; i++) {
      const p = this.puffs[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;

      const t = 1 - p.life / p.maxLife;
      const sc = THREE.MathUtils.lerp(p.scale0, p.scale1, t);
      const fade = Math.pow(1 - t, 1.3);
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.quaternion.copy(camera.quaternion);
      _dummy.scale.setScalar(sc);
      _dummy.updateMatrix();
      this.puffMesh.setMatrixAt(puffCount, _dummy.matrix);
      _color.setRGB(p.r * fade, p.g * fade, p.b * fade);
      this.puffMesh.setColorAt(puffCount, _color);
      puffCount += 1;
    }
    this.puffMesh.count = puffCount;
    this.puffMesh.instanceMatrix.needsUpdate = true;
    if (this.puffMesh.instanceColor) {
      this.puffMesh.instanceColor.needsUpdate = true;
    }

    // 3. Update Expanding Shockwaves
    for (const sw of this.shockwaves) {
      if (!sw.active) continue;
      sw.life -= dt;
      if (sw.life <= 0) {
        sw.active = false;
        sw.mesh.visible = false;
      } else {
        const progress = 1 - sw.life / sw.maxLife;
        const eased = 1 - Math.pow(1 - progress, 2.2);
        const radius = THREE.MathUtils.lerp(sw.radius0, sw.radius1, eased);
        sw.mesh.scale.setScalar(radius);
        sw.mat.uniforms.uProgress.value = progress;
      }
    }

    // 4. Update Dash Ghosts
    for (const g of this.ghosts) {
      if (!g.active) continue;
      g.life -= dt;
      if (g.life <= 0) {
        g.active = false;
        g.group.visible = false;
      } else {
        const fade = g.life / g.maxLife;
        g.ringMat.opacity = 0.78 * fade;
        g.pillarMat.opacity = 0.34 * fade;
        g.group.scale.set(1 + (1 - fade) * 0.18, 0.8 + fade * 0.25, 1 + (1 - fade) * 0.18);
      }
    }

    // 5. Outdoor Ambient Motes & Rain
    if (inInterior || inSewer) {
      this.ambientMesh.visible = false;
      this.rainMesh.visible = false;
      return;
    }

    this.ambientMesh.visible = true;
    if (zone === 3) {
      // Cidadela Abissal: brasas carmesim-violeta
      _color.setHex(0xf43f5e);
    } else if (zone === 2) {
      // Ruínas: poeira arcana ametista
      _color.setHex(0xc084fc);
    } else if (isNight) {
      // Noite: vagalumes/wisps lunares ciano-índigo
      _color.setHex(0x67e8f9);
    } else if (zone === 4) {
      // Cidade: partículas douradas suaves
      _color.setHex(0xfde68a);
    } else {
      // Clareira / Florestas: pólen e vagalumes esmeralda-dourado
      _color.setHex(0xa3e635);
    }

    for (let i = 0; i < MAX_AMBIENT_MOTES; i++) {
      const m = this.ambientMotes[i];
      m.y += m.vy * dt;
      const wx = focusX + m.x + Math.sin(elapsed * 0.85 + m.phase) * 0.9;
      const wz = focusZ + m.z + Math.cos(elapsed * 0.72 + m.phase) * 0.9;
      if (m.y > 5.0) {
        m.y = 0.35;
        m.x = (Math.random() - 0.5) * 34;
        m.z = (Math.random() - 0.5) * 34;
      }
      const pulse = 0.45 + 0.55 * Math.sin(elapsed * 2.4 + m.phase);
      _dummy.position.set(wx, m.y, wz);
      _dummy.quaternion.copy(camera.quaternion);
      _dummy.scale.setScalar(m.scale * (0.65 + pulse * 0.45));
      _dummy.updateMatrix();
      this.ambientMesh.setMatrixAt(i, _dummy.matrix);
      _moteColor.copy(_color).multiplyScalar(0.45 + pulse * 0.55);
      this.ambientMesh.setColorAt(i, _moteColor);
    }
    this.ambientMesh.count = MAX_AMBIENT_MOTES;
    this.ambientMesh.instanceMatrix.needsUpdate = true;
    if (this.ambientMesh.instanceColor) {
      this.ambientMesh.instanceColor.needsUpdate = true;
    }

    if (rainIntensity > 0.05) {
      this.rainMesh.visible = true;
      const activeRain = Math.min(
        MAX_RAIN_STREAKS,
        Math.max(40, Math.round(MAX_RAIN_STREAKS * rainIntensity)),
      );
      for (let i = 0; i < activeRain; i++) {
        const r = this.rainStreaks[i];
        r.y -= r.speed * dt;
        r.x -= r.speed * 0.14 * dt;
        if (r.y < 0.2) {
          r.y = 12 + Math.random() * 4;
          r.x = (Math.random() - 0.5) * 36;
          r.z = (Math.random() - 0.5) * 36;
        }
        _dummy.position.set(focusX + r.x, r.y, focusZ + r.z);
        _dummy.quaternion.copy(camera.quaternion);
        _dummy.rotateZ(0.14);
        _dummy.scale.set(1, r.len, 1);
        _dummy.updateMatrix();
        this.rainMesh.setMatrixAt(i, _dummy.matrix);
      }
      this.rainMesh.count = activeRain;
      this.rainMesh.instanceMatrix.needsUpdate = true;
    } else {
      this.rainMesh.visible = false;
    }
  }

  public dispose(): void {
    this.combatGroup.remove(this.sparkMesh);
    this.combatGroup.remove(this.puffMesh);
    for (const sw of this.shockwaves) {
      this.combatGroup.remove(sw.mesh);
      sw.mat.dispose();
    }
    for (const g of this.ghosts) {
      this.combatGroup.remove(g.group);
      g.ringMat.dispose();
      g.pillarMat.dispose();
    }
    this.outdoorGroup.remove(this.ambientMesh);
    this.outdoorGroup.remove(this.rainMesh);

    this.sparkGeo.dispose();
    this.sparkMat.dispose();
    this.puffGeo.dispose();
    this.puffMat.dispose();
    this.shockwaveGeo.dispose();
    this.ghostRingGeo.dispose();
    this.ghostPillarGeo.dispose();
    this.ambientGeo.dispose();
    this.ambientMat.dispose();
    this.rainGeo.dispose();
    this.rainMat.dispose();
    this.softGlowTex.dispose();
  }
}
