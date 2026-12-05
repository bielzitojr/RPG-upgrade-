import * as THREE from 'three';
import { SLIME_SOFT_BODY_GLSL_COMMON } from './slimeSoftBody';

interface SlimeSoftBodyUniformRefs {
  uSlimeNodes: { value: THREE.Vector4[] };
  uSlimeBody: { value: THREE.Vector4 };
  uSlimeWave: { value: THREE.Vector4 };
  uSlimeFlow: { value: THREE.Vector4 };
}

export type ProPixelizerPalette = 'fantasia32' | 'retro16' | 'portatil';

export interface ProPixelizerSettings {
  enabled: boolean;
  blockSize: 2 | 3 | 4 | 5 | 6;
  outlineEnabled: boolean;
  ditheringEnabled: boolean;
  palette: ProPixelizerPalette;
}

export interface ProPixelizerSnapConfig {
  stepX: number;
  stepZ: number;
}

export const DEFAULT_PRO_PIXELIZER_SETTINGS: ProPixelizerSettings = {
  enabled: true,
  blockSize: 2,
  outlineEnabled: true,
  ditheringEnabled: true,
  palette: 'fantasia32',
};

// Paleta Fantasia 32 Cores (inspirada em paletas RPG 16/32-bit de alto contraste)
const PALETTE_FANTASIA_32: number[] = [
  0x0b0f19, 0x181425, 0x262b44, 0x3a4466,
  0x5a6988, 0x8b9bb4, 0xc0cbdc, 0xffffff,
  0x3e2731, 0x733e39, 0xb86f50, 0xe4a672,
  0xfef3c0, 0x63c74d, 0x38b764, 0x257179,
  0x193c3e, 0x29366f, 0x3b5dc9, 0x41a6f6,
  0x73eff7, 0x285cc4, 0x5d275d, 0xb13e53,
  0xe43b44, 0xf77622, 0xfeae34, 0xfee761,
  0x68386c, 0xb55088, 0xf6757a, 0x9e2835,
];

// Paleta 16-Bit Retrô (16 cores clássicas)
const PALETTE_RETRO_16: number[] = [
  0x140c1c, 0x442434, 0x30346d, 0x4e4a4e,
  0x854c30, 0x346524, 0xd04648, 0x757161,
  0x597dce, 0xd27d2c, 0x8595a1, 0x6daa2c,
  0xd2aa99, 0x6dc2ca, 0xdad45e, 0xdeeed6,
];

// Paleta Portátil (4 tons nostálgicos + 2 acentos sutis)
const PALETTE_PORTATIL: number[] = [
  0x0f380f, 0x306230, 0x8bac0f, 0x9bbc0f,
];

function hexListToVec3Array(hexes: number[]): THREE.Vector3[] {
  const arr: THREE.Vector3[] = [];
  const c = new THREE.Color();
  for (let i = 0; i < 32; i++) {
    const hex = hexes[i % hexes.length];
    c.setHex(hex, THREE.SRGBColorSpace);
    // Guardamos em sRGB [0..1] para comparação direta pós-dithering
    const r = ((hex >> 16) & 0xff) / 255;
    const g = ((hex >> 8) & 0xff) / 255;
    const b = (hex & 0xff) / 255;
    arr.push(new THREE.Vector3(r, g, b));
  }
  return arr;
}

const VEC3_PALETTES: Record<ProPixelizerPalette, { colors: THREE.Vector3[]; count: number }> = {
  fantasia32: { colors: hexListToVec3Array(PALETTE_FANTASIA_32), count: 32 },
  retro16: { colors: hexListToVec3Array(PALETTE_RETRO_16), count: 16 },
  portatil: { colors: hexListToVec3Array(PALETTE_PORTATIL), count: 4 },
};

const OBJECT_ID_VERT = /* glsl */ `
  #include <common>
  #include <skinning_pars_vertex>
  void main() {
    #include <skinbase_vertex>
    vec3 transformed = vec3(position);
    #include <skinning_vertex>
    vec4 mvPosition = vec4(transformed, 1.0);
    #ifdef USE_INSTANCING
      mvPosition = instanceMatrix * mvPosition;
    #endif
    gl_Position = projectionMatrix * modelViewMatrix * mvPosition;
  }
`;

const OBJECT_ID_SLIME_VERT = /* glsl */ `
  #include <common>
  ${SLIME_SOFT_BODY_GLSL_COMMON}
  void main() {
    vec3 safeAttrNrm = length(normal) > 1e-5 ? normalize(normal) : vec3(0.0, 1.0, 0.0);
    vec3 transformed = deformSlimeSoftBodyVertex(position, safeAttrNrm);
    vec4 mvPosition = vec4(transformed, 1.0);
    #ifdef USE_INSTANCING
      mvPosition = instanceMatrix * mvPosition;
    #endif
    gl_Position = projectionMatrix * modelViewMatrix * mvPosition;
  }
`;

const OBJECT_ID_FRAG = /* glsl */ `
  uniform vec3 uEncodedId;
  void main() {
    gl_FragColor = vec4(uEncodedId, 1.0);
  }
`;

const PRO_PIXELIZER_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const PRO_PIXELIZER_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D tColor;
  uniform sampler2D tMetadata;
  uniform sampler2D tDepth;
  uniform vec2 uResolution;
  uniform vec2 uGridOffset;
  uniform float uBlockSize;
  uniform float uOutlineEnabled;
  uniform float uDitheringEnabled;
  uniform float uNear;
  uniform float uFar;
  uniform vec3 uPalette[32];
  uniform int uPaletteCount;

  varying vec2 vUv;

  float readLinearDepth(vec2 uv) {
    float z = texture2D(tDepth, clamp(uv, 0.0, 1.0)).x;
    float ndc = z * 2.0 - 1.0;
    return (2.0 * uNear * uFar) / max(0.0001, uFar + uNear - ndc * (uFar - uNear));
  }

  float decodeId(vec4 meta) {
    if (meta.a < 0.5) return 0.0;
    return floor(meta.r * 255.0 + 0.5) + floor(meta.g * 255.0 + 0.5) * 256.0;
  }

  // Matriz Bayer 4x4 sem indexação dinâmica de array para compatibilidade WebGL total
  float bayer4x4(vec2 blockCoord) {
    vec2 p = mod(floor(blockCoord), 4.0);
    float x = p.x;
    float y = p.y;
    float row0 = (x < 0.5) ? 0.0 : (x < 1.5) ? 8.0 : (x < 2.5) ? 2.0 : 10.0;
    float row1 = (x < 0.5) ? 12.0 : (x < 1.5) ? 4.0 : (x < 2.5) ? 14.0 : 6.0;
    float row2 = (x < 0.5) ? 3.0 : (x < 1.5) ? 11.0 : (x < 2.5) ? 1.0 : 9.0;
    float row3 = (x < 0.5) ? 15.0 : (x < 1.5) ? 7.0 : (x < 2.5) ? 13.0 : 5.0;
    float val = (y < 0.5) ? row0 : (y < 1.5) ? row1 : (y < 2.5) ? row2 : row3;
    return (val + 0.5) / 16.0;
  }

  vec3 acesToneMap(vec3 x) {
    float a = 2.51;
    float b = 0.03;
    float c = 2.43;
    float d = 0.59;
    float e = 0.14;
    return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
  }

  vec3 quantizeRetroPalette(vec3 srgb) {
    vec3 best = uPalette[0];
    float bestDist = 1e9;
    // Pesos perceptuais (luminância + crominância) para manter matizes fiéis
    vec3 weights = vec3(0.299, 0.587, 0.114);
    for (int i = 0; i < 32; i++) {
      if (i >= uPaletteCount) break;
      vec3 diff = srgb - uPalette[i];
      float d = dot(diff * diff, vec3(0.85, 1.15, 0.75)) + pow(dot(diff, weights), 2.0) * 0.45;
      if (d < bestDist) {
        bestDist = d;
        best = uPalette[i];
      }
    }
    return best;
  }

  // Etapa 1: Encontra Object-ID, prioridade e profundidade dominantes dentro do bloco N x N (5 pontos + histerese)
  void sampleBlockMeta(vec2 blockOriginPx, out float outId, out float outPrio, out float outDepth) {
    vec2 invRes = 1.0 / uResolution;
    vec2 centerUv = clamp((blockOriginPx + vec2(0.5 * uBlockSize)) * invRes, 0.0, 1.0);
    vec4 centerMeta = texture2D(tMetadata, centerUv);

    outId = decodeId(centerMeta);
    outPrio = centerMeta.b;
    outDepth = readLinearDepth(centerUv);

    float bestScore = outDepth - outPrio * 0.85;

    for (int iy = 0; iy < 2; iy++) {
      for (int ix = 0; ix < 2; ix++) {
        vec2 fracOffset = vec2(
          (float(ix) * 0.5 + 0.25) * uBlockSize,
          (float(iy) * 0.5 + 0.25) * uBlockSize
        );
        vec2 sampleUv = clamp((blockOriginPx + fracOffset) * invRes, 0.0, 1.0);
        vec4 m = texture2D(tMetadata, sampleUv);
        float mId = decodeId(m);
        float mPrio = m.b;
        float mDepth = readLinearDepth(sampleUv);

        float score = mDepth - mPrio * 0.85;
        if (mId > 0.0 && (outId < 0.5 || score + 0.16 < bestScore)) {
          bestScore = score;
          outId = mId;
          outPrio = mPrio;
          outDepth = mDepth;
        }
      }
    }
  }

  // Etapa 2: Média espacial 4x4 mascarada por Object-ID dentro do bloco central (elimina chiado de textura sem vazar bordas)
  vec3 sampleFilteredBlockColor(vec2 blockOriginPx, float targetId) {
    vec2 invRes = 1.0 / uResolution;
    vec3 accum = vec3(0.0);
    float count = 0.0;

    for (int iy = 0; iy < 4; iy++) {
      for (int ix = 0; ix < 4; ix++) {
        vec2 fracOffset = vec2(
          (float(ix) + 0.5) * 0.25 * uBlockSize,
          (float(iy) + 0.5) * 0.25 * uBlockSize
        );
        vec2 sampleUv = clamp((blockOriginPx + fracOffset) * invRes, 0.0, 1.0);
        float mId = decodeId(texture2D(tMetadata, sampleUv));
        bool matches = (targetId < 0.5) ? (mId < 0.5) : (abs(mId - targetId) < 0.5);
        if (matches) {
          accum += texture2D(tColor, sampleUv).rgb;
          count += 1.0;
        }
      }
    }

    if (count > 0.5) {
      return accum / count;
    }
    vec2 fallbackUv = clamp((blockOriginPx + vec2(0.5 * uBlockSize)) * invRes, 0.0, 1.0);
    return texture2D(tColor, fallbackUv).rgb;
  }

  void main() {
    vec2 fragPx = vUv * uResolution;
    vec2 blockCoord = floor(fragPx / uBlockSize);
    vec2 blockOrigin = blockCoord * uBlockSize;

    float centerId;
    float centerPrio;
    float centerDepth;
    sampleBlockMeta(blockOrigin, centerId, centerPrio, centerDepth);

    vec3 linearCol = sampleFilteredBlockColor(blockOrigin, centerId);
    vec3 mapped = acesToneMap(linearCol * 1.08);
    vec3 srgb = pow(mapped, vec3(1.0 / 2.2));

    // Contorno (Outline) baseado no Mapa de Metadados (Object-ID + Profundidade)
    float outlineMask = 0.0;
    if (uOutlineEnabled > 0.5 && centerId > 0.5) {
      vec2 stepOffsets[4];
      stepOffsets[0] = vec2(uBlockSize, 0.0);
      stepOffsets[1] = vec2(-uBlockSize, 0.0);
      stepOffsets[2] = vec2(0.0, uBlockSize);
      stepOffsets[3] = vec2(0.0, -uBlockSize);

      for (int i = 0; i < 4; i++) {
        float nId;
        float nPrio;
        float nDepth;
        sampleBlockMeta(blockOrigin + stepOffsets[i], nId, nPrio, nDepth);

        if (abs(nId - centerId) > 0.5) {
          // Desenha contorno apenas na borda do objeto em primeiro plano (evita halo duplo)
          bool bothTerrain = (centerPrio < 0.35 && nPrio < 0.35);
          if (!bothTerrain) {
            if (nId < 0.5 || centerDepth <= nDepth + 0.18 || centerPrio > nPrio + 0.15) {
              outlineMask = 1.0;
            }
          } else if (nDepth - centerDepth > 1.8) {
            outlineMask = max(outlineMask, 0.75);
          }
        } else if (centerPrio >= 0.45) {
          // Vinco interno suavizado para evitar piscar em bordas diagonais
          float crease = smoothstep(1.35, 1.95, nDepth - centerDepth) * 0.55;
          outlineMask = max(outlineMask, crease);
        }
      }
    }

    vec3 finalCol = srgb;

    if (uDitheringEnabled > 0.5) {
      float bayer = bayer4x4(blockCoord + uGridOffset) - 0.5;
      float ditherSpread = (uPaletteCount <= 4) ? 0.18 : (uPaletteCount <= 16) ? 0.085 : 0.052;
      vec3 dithered = clamp(srgb + vec3(bayer * ditherSpread), 0.0, 1.0);
      finalCol = quantizeRetroPalette(dithered);
    }

    if (outlineMask > 0.01) {
      vec3 inkColor = mix(finalCol * 0.22, vec3(0.04, 0.05, 0.09), 0.76);
      if (uDitheringEnabled > 0.5) {
        inkColor = quantizeRetroPalette(inkColor);
      }
      finalCol = mix(finalCol, inkColor, outlineMask);
    }

    gl_FragColor = vec4(finalCol, 1.0);
  }
`;

export class ProPixelizerEffect {
  private renderer: THREE.WebGLRenderer;
  private width = 1;
  private height = 1;

  private colorTarget: THREE.WebGLRenderTarget | null = null;
  private metadataTarget: THREE.WebGLRenderTarget | null = null;
  private postScene: THREE.Scene | null = null;
  private postCamera: THREE.OrthographicCamera | null = null;
  private postMaterial: THREE.ShaderMaterial | null = null;
  private postQuad: THREE.Mesh | null = null;

  private idMaterialCache = new Map<string, THREE.ShaderMaterial>();
  private slimeIdMaterialCache = new WeakMap<THREE.Mesh, THREE.ShaderMaterial>();
  private slimeIdMaterials: THREE.ShaderMaterial[] = [];
  private savedMaterials: Array<{ mesh: THREE.Mesh; material: THREE.Material | THREE.Material[] }> = [];
  private hiddenObjects: THREE.Object3D[] = [];
  private _savedCamPos = new THREE.Vector3();
  private _prevClearColor = new THREE.Color();

  constructor(renderer: THREE.WebGLRenderer, width: number, height: number) {
    this.renderer = renderer;
    this.width = Math.max(1, Math.floor(width));
    this.height = Math.max(1, Math.floor(height));
  }

  public getHeight(): number {
    return this.height;
  }

  private ensureResources(): void {
    if (this.colorTarget && this.metadataTarget && this.postMaterial) return;

    const gl = this.renderer.getContext();
    const supportsHalfFloat =
      this.renderer.capabilities.isWebGL2 &&
      Boolean(
        gl.getExtension('EXT_color_buffer_half_float') ||
          gl.getExtension('EXT_color_buffer_float'),
      );

    const depthTex = new THREE.DepthTexture(this.width, this.height);
    depthTex.format = THREE.DepthFormat;
    depthTex.type = THREE.UnsignedIntType;
    depthTex.minFilter = THREE.NearestFilter;
    depthTex.magFilter = THREE.NearestFilter;

    this.colorTarget = new THREE.WebGLRenderTarget(this.width, this.height, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      format: THREE.RGBAFormat,
      type: supportsHalfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType,
      depthBuffer: true,
      depthTexture: depthTex,
    });

    this.metadataTarget = new THREE.WebGLRenderTarget(this.width, this.height, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
      depthBuffer: true,
    });

    this.postScene = new THREE.Scene();
    this.postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const initialPalette = VEC3_PALETTES.fantasia32;
    this.postMaterial = new THREE.ShaderMaterial({
      uniforms: {
        tColor: { value: this.colorTarget.texture },
        tMetadata: { value: this.metadataTarget.texture },
        tDepth: { value: depthTex },
        uResolution: { value: new THREE.Vector2(this.width, this.height) },
        uGridOffset: { value: new THREE.Vector2(0, 0) },
        uBlockSize: { value: 4.0 },
        uOutlineEnabled: { value: 1.0 },
        uDitheringEnabled: { value: 1.0 },
        uNear: { value: 0.2 },
        uFar: { value: 440.0 },
        uPalette: { value: initialPalette.colors },
        uPaletteCount: { value: initialPalette.count },
      },
      vertexShader: PRO_PIXELIZER_VERT,
      fragmentShader: PRO_PIXELIZER_FRAG,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });

    this.postQuad = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      this.postMaterial,
    );
    this.postQuad.frustumCulled = false;
    this.postScene.add(this.postQuad);
  }

  public setSize(width: number, height: number): void {
    const rw = Math.max(1, Math.floor(width));
    const rh = Math.max(1, Math.floor(height));
    if (rw === this.width && rh === this.height) return;
    this.width = rw;
    this.height = rh;

    if (this.colorTarget) {
      this.colorTarget.setSize(rw, rh);
    }
    if (this.metadataTarget) {
      this.metadataTarget.setSize(rw, rh);
    }
    if (this.postMaterial) {
      this.postMaterial.uniforms.uResolution.value.set(rw, rh);
    }
  }

  private getIdMaterial(
    objectId: number,
    priority: number,
    side: THREE.Side = THREE.FrontSide,
  ): THREE.ShaderMaterial {
    const prioByte = Math.round(Math.max(0, Math.min(1, priority)) * 255);
    const cacheKey = `${objectId}_${prioByte}_${side}`;
    let mat = this.idMaterialCache.get(cacheKey);
    if (!mat) {
      const r = (objectId & 0xff) / 255;
      const g = ((objectId >> 8) & 0xff) / 255;
      const b = prioByte / 255;
      mat = new THREE.ShaderMaterial({
        uniforms: {
          uEncodedId: { value: new THREE.Vector3(r, g, b) },
        },
        vertexShader: OBJECT_ID_VERT,
        fragmentShader: OBJECT_ID_FRAG,
        side,
        toneMapped: false,
      });
      this.idMaterialCache.set(cacheKey, mat);
    }
    return mat;
  }

  private getSlimeIdMaterial(
    mesh: THREE.Mesh,
    uniformsBundle: SlimeSoftBodyUniformRefs,
    objectId: number,
    priority: number,
    side: THREE.Side,
  ): THREE.ShaderMaterial {
    const prioByte = Math.round(Math.max(0, Math.min(1, priority)) * 255);
    const r = (objectId & 0xff) / 255;
    const g = ((objectId >> 8) & 0xff) / 255;
    const b = prioByte / 255;

    let mat = this.slimeIdMaterialCache.get(mesh);
    if (!mat) {
      mat = new THREE.ShaderMaterial({
        uniforms: {
          uEncodedId: { value: new THREE.Vector3(r, g, b) },
          uSlimeNodes: uniformsBundle.uSlimeNodes,
          uSlimeBody: uniformsBundle.uSlimeBody,
          uSlimeWave: uniformsBundle.uSlimeWave,
          uSlimeFlow: uniformsBundle.uSlimeFlow,
        },
        vertexShader: OBJECT_ID_SLIME_VERT,
        fragmentShader: OBJECT_ID_FRAG,
        side,
        toneMapped: false,
      });
      this.slimeIdMaterialCache.set(mesh, mat);
      this.slimeIdMaterials.push(mat);
    } else {
      (mat.uniforms.uEncodedId.value as THREE.Vector3).set(r, g, b);
      mat.uniforms.uSlimeNodes = uniformsBundle.uSlimeNodes;
      mat.uniforms.uSlimeBody = uniformsBundle.uSlimeBody;
      mat.uniforms.uSlimeWave = uniformsBundle.uSlimeWave;
      mat.uniforms.uSlimeFlow = uniformsBundle.uSlimeFlow;
      if (mat.side !== side) {
        mat.side = side;
        mat.needsUpdate = true;
      }
    }
    return mat;
  }

  private isTransparentOverlay(mat: THREE.Material | THREE.Material[]): boolean {
    const first = Array.isArray(mat) ? mat[0] : mat;
    if (!first) return false;
    if (first.transparent && first.opacity <= 0.02) return true;
    return Boolean(first.transparent && !first.alphaTest && !first.depthWrite);
  }

  private assignNodeIdsRecursive(
    node: THREE.Object3D,
    inheritedId: number,
    inheritedPrio: number,
    nextIdRef: { val: number },
  ): void {
    if (!node.visible) return;
    if (node.userData.ppSkipMetadata) {
      this.hiddenObjects.push(node);
      node.visible = false;
      return;
    }

    if ((node as THREE.Sprite).isSprite) {
      this.hiddenObjects.push(node);
      node.visible = false;
      return;
    }

    let currentId = inheritedId;
    let currentPrio = inheritedPrio;

    if (typeof node.userData.ppObjectId === 'number') {
      currentId = node.userData.ppObjectId;
    } else if (currentId === 0) {
      if (node.userData.ppCategory === 'terrain') {
        currentId = 1;
        currentPrio = 0.2;
      } else if (!node.userData.ppSplitChildren) {
        currentId = nextIdRef.val++;
        if (node.userData.ppCategory === 'actor') {
          currentPrio = 1.0;
        } else if (node.userData.ppCategory === 'prop') {
          currentPrio = 0.7;
        } else {
          currentPrio = 0.75;
        }
      }
    }

    if (typeof node.userData.ppPriority === 'number') {
      currentPrio = node.userData.ppPriority;
    } else if (node.userData.ppCategory === 'terrain') {
      currentPrio = 0.2;
    } else if (node.userData.ppCategory === 'actor') {
      currentPrio = 1.0;
    } else if (node.userData.ppCategory === 'prop') {
      currentPrio = 0.7;
    }

    if ((node as THREE.Mesh).isMesh) {
      const mesh = node as THREE.Mesh;
      if (this.isTransparentOverlay(mesh.material)) {
        this.hiddenObjects.push(mesh);
        mesh.visible = false;
        return;
      }
      const effId = currentId > 0 ? currentId : nextIdRef.val++;
      const effPrio = currentPrio > 0 ? currentPrio : 0.65;
      const firstMat = Array.isArray(mesh.material)
        ? mesh.material[0]
        : mesh.material;
      const side = firstMat?.side ?? THREE.FrontSide;
      const slimeUniforms = mesh.userData.slimeSoftBodyUniforms as
        | SlimeSoftBodyUniformRefs
        | undefined;
      this.savedMaterials.push({ mesh, material: mesh.material });
      mesh.material = slimeUniforms
        ? this.getSlimeIdMaterial(mesh, slimeUniforms, effId, effPrio, side)
        : this.getIdMaterial(effId, effPrio, side);
    }

    for (let i = 0; i < node.children.length; i++) {
      this.assignNodeIdsRecursive(
        node.children[i],
        currentId,
        currentPrio,
        nextIdRef,
      );
    }
  }

  public render(
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    settings: ProPixelizerSettings,
    snapConfig?: ProPixelizerSnapConfig,
  ): void {
    this.ensureResources();
    if (
      !this.colorTarget ||
      !this.metadataTarget ||
      !this.postScene ||
      !this.postCamera ||
      !this.postMaterial
    ) {
      this.renderer.render(scene, camera);
      return;
    }

    // Estabilização sub-pixel (World-Grid Camera Snapping + trava de dithering Bayer)
    let didSnap = false;
    let gridX = 0;
    let gridZ = 0;
    if (snapConfig && snapConfig.stepX > 0 && snapConfig.stepZ > 0) {
      this._savedCamPos.copy(camera.position);
      gridX = Math.round(camera.position.x / snapConfig.stepX);
      gridZ = Math.round(camera.position.z / snapConfig.stepZ);
      camera.position.x = gridX * snapConfig.stepX;
      camera.position.z = gridZ * snapConfig.stepZ;
      camera.updateMatrixWorld(true);
      didSnap = true;
    }

    // 1. Passo principal de cor + profundidade
    this.renderer.setRenderTarget(this.colorTarget);
    this.renderer.clear(true, true, false);
    this.renderer.render(scene, camera);

    // 2. Passo de Mapa de Metadados por Objeto (Object-ID)
    const prevBg = scene.background;
    const prevFog = scene.fog;
    const prevEnv = scene.environment;
    this.renderer.getClearColor(this._prevClearColor);
    const prevClearAlpha = this.renderer.getClearAlpha();

    scene.background = null;
    scene.fog = null;
    scene.environment = null;

    this.savedMaterials.length = 0;
    this.hiddenObjects.length = 0;
    const nextIdRef = { val: 10 };
    for (let i = 0; i < scene.children.length; i++) {
      this.assignNodeIdsRecursive(scene.children[i], 0, 0, nextIdRef);
    }

    this.renderer.setRenderTarget(this.metadataTarget);
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.clear(true, true, false);
    this.renderer.render(scene, camera);

    // Restaura posição contínua da câmera antes do próximo quadro
    if (didSnap) {
      camera.position.copy(this._savedCamPos);
      camera.updateMatrixWorld(true);
    }

    // Restaura materiais, visibilidade e ambiente originais da cena
    for (let i = 0; i < this.savedMaterials.length; i++) {
      const entry = this.savedMaterials[i];
      entry.mesh.material = entry.material;
    }
    for (let i = 0; i < this.hiddenObjects.length; i++) {
      this.hiddenObjects[i].visible = true;
    }
    this.savedMaterials.length = 0;
    this.hiddenObjects.length = 0;

    scene.background = prevBg;
    scene.fog = prevFog;
    scene.environment = prevEnv;
    this.renderer.setClearColor(this._prevClearColor, prevClearAlpha);

    // 3. Passo final ProPixelizer (Filtragem por ID + Contorno + Dithering travado no mundo)
    const pal = VEC3_PALETTES[settings.palette];
    if (didSnap) {
      const offX = ((gridX % 4) + 4) % 4;
      const offY = (((-gridZ) % 4) + 4) % 4;
      this.postMaterial.uniforms.uGridOffset.value.set(offX, offY);
    } else {
      this.postMaterial.uniforms.uGridOffset.value.set(0, 0);
    }
    this.postMaterial.uniforms.uBlockSize.value = settings.blockSize;
    this.postMaterial.uniforms.uOutlineEnabled.value = settings.outlineEnabled ? 1.0 : 0.0;
    this.postMaterial.uniforms.uDitheringEnabled.value = settings.ditheringEnabled ? 1.0 : 0.0;
    this.postMaterial.uniforms.uNear.value = camera.near;
    this.postMaterial.uniforms.uFar.value = camera.far;
    this.postMaterial.uniforms.uPalette.value = pal.colors;
    this.postMaterial.uniforms.uPaletteCount.value = pal.count;

    this.renderer.setRenderTarget(null);
    this.renderer.render(this.postScene, this.postCamera);
  }

  public dispose(): void {
    this.colorTarget?.depthTexture?.dispose();
    this.colorTarget?.dispose();
    this.metadataTarget?.dispose();
    this.postQuad?.geometry.dispose();
    this.postMaterial?.dispose();
    for (const mat of this.idMaterialCache.values()) {
      mat.dispose();
    }
    this.idMaterialCache.clear();
    for (const mat of this.slimeIdMaterials) {
      mat.dispose();
    }
    this.slimeIdMaterials.length = 0;
    this.colorTarget = null;
    this.metadataTarget = null;
    this.postScene = null;
    this.postCamera = null;
    this.postMaterial = null;
    this.postQuad = null;
  }
}
