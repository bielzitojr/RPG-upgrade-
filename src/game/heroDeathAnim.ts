import * as THREE from 'three';
import { CharacterRig, poseMartinsBone, setMartinsFistCurl } from './models';
import { CharacterId } from './types';

export function getHeroDeathDuration(character: CharacterId): number {
  switch (character) {
    case 'francis':
      return 1.15;
    case 'biel':
      return 1.05;
    case 'ariana':
      return 1.05;
    case 'martins':
      return 0.98;
    case 'ely':
      return 0.96;
    case 'baldur':
      return 1.12;
    case 'theo':
      return 1.02;
    case 'sandra':
      return 1.0;
    case 'anchie':
      return 0.98;
    case 'taiga':
      return 0.98;
    case 'harley':
      return 0.96;
    case 'teka':
      return 0.94;
  }
}

export function prepareCharacterOpacity(rig: CharacterRig): void {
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
        if (mat.userData.__deathBaseTransparent === undefined) {
          mat.userData.__deathBaseTransparent = mat.transparent;
        }
        mat.transparent = true;
      }
    }
  });
}

export function restoreCharacterOpacity(rig: CharacterRig): void {
  delete rig.group.userData.__bielGrimoireFade;
  rig.group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const mat of mats) {
        if (!mat) continue;
        if (typeof mat.userData.__deathBaseOpacity === 'number') {
          mat.opacity = mat.userData.__deathBaseOpacity;
        } else {
          mat.opacity = 1;
        }
        if (typeof mat.userData.__deathBaseTransparent === 'boolean') {
          mat.transparent = mat.userData.__deathBaseTransparent;
        }
      }
    }
  });
}

export function setCharacterDeathOpacity(rig: CharacterRig, alpha: number): void {
  const clamped = Math.max(0, Math.min(1, alpha));
  const grimoireFade =
    clamped <= 0
      ? 0
      : typeof rig.group.userData.__bielGrimoireFade === 'number'
        ? Math.max(0, Math.min(1, rig.group.userData.__bielGrimoireFade))
        : null;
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
  if (grimoireFade !== null && rig.mixamoHeroParts?.bielGrimoire) {
    rig.mixamoHeroParts.bielGrimoire.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        for (const mat of mats) {
          if (!mat) continue;
          const base =
            typeof mat.userData.__deathBaseOpacity === 'number'
              ? mat.userData.__deathBaseOpacity
              : 1;
          mat.opacity = base * grimoireFade;
        }
      }
    });
  }
}

export function applyHeroDeathPose(
  rig: CharacterRig,
  character: CharacterId,
  p: number,
  dt: number,
): number {
  let fade = 1;
  rig.auraRing.scale.setScalar(Math.max(0.05, 1 - p * 0.95));

  if (character === 'ely' && rig.elyParts) {
    const ep = rig.elyParts;
    if (!ep.loaded) {
      return p < 0.72 ? 1 : Math.max(0, 1 - (p - 0.72) / 0.28);
    }
    rig.bodyGroup.position.set(0, 0, 0);
    if (p < 0.28) {
      const t = p / 0.28;
      const ease = Math.sin((t * Math.PI) / 2);
      const shake = Math.sin(t * Math.PI * 6) * 0.08;
      ep.modelRoot.position.set(0, -0.1 * ease, 0);
      ep.modelRoot.rotation.set(-0.14 * ease, shake, 0);
      poseMartinsBone(ep.hips, 0.04, 0, 0);
      poseMartinsBone(ep.leftUpLeg, -0.32 * ease, 0, 0);
      poseMartinsBone(ep.rightUpLeg, -0.16 * ease, 0, 0);
      poseMartinsBone(ep.leftLeg, 0.58 * ease, 0, 0);
      poseMartinsBone(ep.rightLeg, 0.34 * ease, 0, 0);
      poseMartinsBone(ep.leftFoot, -0.22 * ease, 0, 0);
      poseMartinsBone(ep.rightFoot, -0.16 * ease, 0, 0);
      poseMartinsBone(ep.spine, -0.08 * ease, -shake * 0.35, shake * 0.25);
      poseMartinsBone(ep.spine1, -0.08 * ease, -shake * 0.35, shake * 0.25);
      poseMartinsBone(ep.head, -0.18 * ease, shake * 0.9, 0);
      poseMartinsBone(
        ep.leftArm,
        0,
        THREE.MathUtils.lerp(-0.28, -0.12, ease),
        THREE.MathUtils.lerp(-1.14, -0.82, ease),
      );
      poseMartinsBone(
        ep.leftForeArm,
        0.14,
        THREE.MathUtils.lerp(-0.78, -0.4, ease),
        0,
      );
      poseMartinsBone(
        ep.rightArm,
        0,
        THREE.MathUtils.lerp(0.24, 0.12, ease),
        THREE.MathUtils.lerp(1.14, 0.82, ease),
      );
      poseMartinsBone(
        ep.rightForeArm,
        0.14,
        THREE.MathUtils.lerp(0.72, 0.4, ease),
        0,
      );
    } else if (p < 0.72) {
      const t = (p - 0.28) / 0.44;
      const fall = Math.pow(t, 1.75);
      const bounce =
        t > 0.8 ? Math.sin(((t - 0.8) / 0.2) * Math.PI) * 0.05 : 0;
      ep.modelRoot.position.set(
        0,
        THREE.MathUtils.lerp(-0.1, 0.14, fall) + bounce,
        -0.2 * fall,
      );
      ep.modelRoot.rotation.set(
        THREE.MathUtils.lerp(-0.14, -1.42, fall) + bounce * 0.45,
        0.16 * fall,
        0.24 * fall,
      );
      poseMartinsBone(ep.hips, 0.04, 0, 0);
      poseMartinsBone(
        ep.leftUpLeg,
        THREE.MathUtils.lerp(-0.32, 0.12, fall),
        0,
        0,
      );
      poseMartinsBone(
        ep.rightUpLeg,
        THREE.MathUtils.lerp(-0.16, 0.06, fall),
        0,
        0,
      );
      poseMartinsBone(ep.leftLeg, THREE.MathUtils.lerp(0.58, 0.18, fall), 0, 0);
      poseMartinsBone(ep.rightLeg, THREE.MathUtils.lerp(0.34, 0.12, fall), 0, 0);
      poseMartinsBone(ep.leftFoot, THREE.MathUtils.lerp(-0.22, 0.14, fall), 0, 0);
      poseMartinsBone(ep.rightFoot, THREE.MathUtils.lerp(-0.16, 0.14, fall), 0, 0);
      poseMartinsBone(ep.spine, -0.04, 0, 0.04 * fall);
      poseMartinsBone(ep.spine1, -0.04, 0, 0.04 * fall);
      poseMartinsBone(
        ep.head,
        THREE.MathUtils.lerp(-0.18, 0.12, fall),
        -0.16 * fall,
        0.14 * fall,
      );
      poseMartinsBone(
        ep.leftArm,
        0,
        THREE.MathUtils.lerp(-0.12, -0.04, fall),
        THREE.MathUtils.lerp(-0.82, -0.45, fall),
      );
      poseMartinsBone(
        ep.leftForeArm,
        0.08,
        THREE.MathUtils.lerp(-0.4, -0.15, fall),
        0,
      );
      poseMartinsBone(
        ep.rightArm,
        0,
        THREE.MathUtils.lerp(0.12, 0.04, fall),
        THREE.MathUtils.lerp(0.82, 0.45, fall),
      );
      poseMartinsBone(
        ep.rightForeArm,
        0.08,
        THREE.MathUtils.lerp(0.4, 0.15, fall),
        0,
      );
    } else {
      const t = (p - 0.72) / 0.28;
      fade = 1 - t;
      ep.modelRoot.position.set(0, 0.14 - 0.12 * t, -0.2);
      ep.modelRoot.rotation.set(-1.42, 0.16, 0.24);
    }
  } else if (character === 'martins' && rig.martinsParts) {
    const mp = rig.martinsParts;
    if (!mp.loaded) {
      return p < 0.74 ? 1 : Math.max(0, 1 - (p - 0.74) / 0.26);
    }
    rig.bodyGroup.position.set(0, 0, 0);
    if (p < 0.3) {
      const t = p / 0.3;
      const ease = Math.sin((t * Math.PI) / 2);
      const shake = Math.sin(t * Math.PI * 6) * 0.08;
      mp.modelRoot.position.set(0, -0.1 * ease, 0);
      mp.modelRoot.rotation.set(-0.14 * ease, shake, 0);
      poseMartinsBone(mp.hips, 0.04, 0, 0);
      poseMartinsBone(mp.leftUpLeg, -0.3 * ease, 0, 0);
      poseMartinsBone(mp.rightUpLeg, -0.16 * ease, 0, 0);
      poseMartinsBone(mp.leftLeg, 0.55 * ease, 0, 0);
      poseMartinsBone(mp.rightLeg, 0.32 * ease, 0, 0);
      poseMartinsBone(mp.leftFoot, -0.22 * ease, 0, 0);
      poseMartinsBone(mp.rightFoot, -0.16 * ease, 0, 0);
      poseMartinsBone(mp.leftToeBase, 0, 0, 0);
      poseMartinsBone(mp.rightToeBase, 0, 0, 0);
      poseMartinsBone(mp.spine, -0.08 * ease, -shake * 0.4, shake * 0.3);
      poseMartinsBone(mp.spine1, -0.08 * ease, -shake * 0.4, shake * 0.3);
      poseMartinsBone(mp.spine2, -0.08 * ease, -shake * 0.4, shake * 0.3);
      poseMartinsBone(mp.neck, -0.12 * ease, shake * 0.5, 0);
      poseMartinsBone(mp.head, -0.18 * ease, shake * 1.1, 0);
      poseMartinsBone(mp.leftShoulder, 0, -0.05, 0);
      poseMartinsBone(
        mp.leftArm,
        0,
        THREE.MathUtils.lerp(-0.48, -0.22, ease),
        THREE.MathUtils.lerp(-0.82, -0.82, ease),
      );
      poseMartinsBone(
        mp.leftForeArm,
        0.2,
        THREE.MathUtils.lerp(-1.85, -0.55, ease),
        0,
      );
      poseMartinsBone(mp.leftHand, 0, 0, 0);
      poseMartinsBone(mp.rightShoulder, 0, 0.05, 0);
      poseMartinsBone(
        mp.rightArm,
        0,
        THREE.MathUtils.lerp(0.46, 0.22, ease),
        THREE.MathUtils.lerp(0.84, 0.82, ease),
      );
      poseMartinsBone(
        mp.rightForeArm,
        0.2,
        THREE.MathUtils.lerp(1.92, 0.55, ease),
        0,
      );
      poseMartinsBone(mp.rightHand, 0, 0, 0);
      setMartinsFistCurl(mp, THREE.MathUtils.lerp(1.0, 0.5, ease));
    } else if (p < 0.74) {
      const t = (p - 0.3) / 0.44;
      const fall = Math.pow(t, 1.8);
      const bounce =
        t > 0.8 ? Math.sin(((t - 0.8) / 0.2) * Math.PI) * 0.055 : 0;
      mp.modelRoot.position.set(
        0,
        THREE.MathUtils.lerp(-0.1, 0.16, fall) + bounce,
        -0.22 * fall,
      );
      mp.modelRoot.rotation.set(
        THREE.MathUtils.lerp(-0.14, -1.42, fall) + bounce * 0.45,
        -0.12 * fall,
        0.16 * fall,
      );
      poseMartinsBone(mp.hips, 0.04, 0, 0);
      poseMartinsBone(
        mp.leftUpLeg,
        THREE.MathUtils.lerp(-0.3, 0.15, fall),
        0,
        0,
      );
      poseMartinsBone(
        mp.rightUpLeg,
        THREE.MathUtils.lerp(-0.16, 0.08, fall),
        0,
        0,
      );
      poseMartinsBone(mp.leftLeg, THREE.MathUtils.lerp(0.55, 0.2, fall), 0, 0);
      poseMartinsBone(mp.rightLeg, THREE.MathUtils.lerp(0.32, 0.14, fall), 0, 0);
      poseMartinsBone(mp.leftFoot, THREE.MathUtils.lerp(-0.22, 0.15, fall), 0, 0);
      poseMartinsBone(mp.rightFoot, THREE.MathUtils.lerp(-0.16, 0.15, fall), 0, 0);
      poseMartinsBone(mp.spine, -0.05, 0, 0.04 * fall);
      poseMartinsBone(mp.spine1, -0.05, 0, 0.04 * fall);
      poseMartinsBone(mp.spine2, -0.04, 0, 0.04 * fall);
      poseMartinsBone(mp.neck, THREE.MathUtils.lerp(-0.12, 0.08, fall), -0.08 * fall, 0);
      poseMartinsBone(
        mp.head,
        THREE.MathUtils.lerp(-0.18, 0.14, fall),
        -0.18 * fall,
        0.15 * fall,
      );
      poseMartinsBone(
        mp.leftArm,
        0,
        THREE.MathUtils.lerp(-0.22, -0.05, fall),
        THREE.MathUtils.lerp(-0.82, -0.35, fall),
      );
      poseMartinsBone(
        mp.leftForeArm,
        0.08,
        THREE.MathUtils.lerp(-0.55, -0.15, fall),
        0,
      );
      poseMartinsBone(
        mp.rightArm,
        0,
        THREE.MathUtils.lerp(0.22, 0.05, fall),
        THREE.MathUtils.lerp(0.82, 0.35, fall),
      );
      poseMartinsBone(
        mp.rightForeArm,
        0.08,
        THREE.MathUtils.lerp(0.55, 0.15, fall),
        0,
      );
      setMartinsFistCurl(mp, THREE.MathUtils.lerp(0.5, 0.18, fall));
    } else {
      const t = (p - 0.74) / 0.26;
      fade = 1 - t;
      mp.modelRoot.position.set(0, 0.16 - 0.14 * t, -0.22);
      mp.modelRoot.rotation.set(-1.42, -0.12, 0.16);
      setMartinsFistCurl(mp, 0.18);
    }
  } else if (character === 'francis' && rig.francisParts) {
    const fp = rig.francisParts;
    if (!fp.loaded) {
      return p < 0.76 ? 1 : Math.max(0, 1 - (p - 0.76) / 0.24);
    }
    rig.bodyGroup.position.set(0, 0, 0);
    if (p < 0.32) {
      const t = p / 0.32;
      const ease = Math.sin((t * Math.PI) / 2);
      const shake = Math.sin(t * Math.PI * 5) * 0.06;
      fp.modelRoot.position.set(0, -0.12 * ease, 0);
      fp.modelRoot.rotation.set(0.16 * ease, shake, 0);
      poseMartinsBone(fp.hips, 0.05, 0, 0);
      poseMartinsBone(fp.leftUpLeg, -0.34 * ease, 0, -0.03);
      poseMartinsBone(fp.rightUpLeg, -0.14 * ease, 0, 0.03);
      poseMartinsBone(fp.leftLeg, 0.62 * ease, 0, 0);
      poseMartinsBone(fp.rightLeg, 0.3 * ease, 0, 0);
      poseMartinsBone(fp.leftFoot, -0.24 * ease, 0, 0);
      poseMartinsBone(fp.rightFoot, -0.16 * ease, 0, 0);
      poseMartinsBone(fp.spine, 0.08 * ease, -shake * 0.4, shake * 0.3);
      poseMartinsBone(fp.spine1, 0.08 * ease, -shake * 0.4, shake * 0.3);
      poseMartinsBone(fp.spine2, 0.08 * ease, -shake * 0.4, shake * 0.3);
      poseMartinsBone(fp.neck, 0.1 * ease, shake * 0.4, 0);
      poseMartinsBone(fp.head, 0.14 * ease, shake * 0.8, 0);
      poseMartinsBone(fp.leftShoulder, 0, -0.05, 0);
      poseMartinsBone(
        fp.leftArm,
        0,
        THREE.MathUtils.lerp(-0.28, -0.12, ease),
        THREE.MathUtils.lerp(-1.04, -0.78, ease),
      );
      poseMartinsBone(
        fp.leftForeArm,
        0.18,
        THREE.MathUtils.lerp(-1.26, -0.45, ease),
        0,
      );
      poseMartinsBone(fp.rightShoulder, 0, 0.05, 0);
      poseMartinsBone(
        fp.rightArm,
        0,
        THREE.MathUtils.lerp(0.28, 0.12, ease),
        THREE.MathUtils.lerp(1.04, 0.78, ease),
      );
      poseMartinsBone(
        fp.rightForeArm,
        0.18,
        THREE.MathUtils.lerp(1.28, 0.45, ease),
        0,
      );
      setMartinsFistCurl(fp, THREE.MathUtils.lerp(1.0, 0.82, ease));
    } else if (p < 0.76) {
      const t = (p - 0.32) / 0.44;
      const fall = Math.pow(t, 1.88);
      const bounce =
        t > 0.8 ? Math.sin(((t - 0.8) / 0.2) * Math.PI) * 0.075 : 0;
      fp.modelRoot.position.set(
        0,
        THREE.MathUtils.lerp(-0.12, 0.18, fall) + bounce,
        0.2 * fall,
      );
      fp.modelRoot.rotation.set(
        THREE.MathUtils.lerp(0.16, 1.44, fall) - bounce * 0.5,
        0.1 * fall,
        0.14 * fall,
      );
      poseMartinsBone(fp.hips, 0.04, 0, 0);
      poseMartinsBone(
        fp.leftUpLeg,
        THREE.MathUtils.lerp(-0.34, -0.12, fall),
        0,
        -0.03,
      );
      poseMartinsBone(
        fp.rightUpLeg,
        THREE.MathUtils.lerp(-0.14, -0.06, fall),
        0,
        0.03,
      );
      poseMartinsBone(fp.leftLeg, THREE.MathUtils.lerp(0.62, 0.24, fall), 0, 0);
      poseMartinsBone(fp.rightLeg, THREE.MathUtils.lerp(0.3, 0.16, fall), 0, 0);
      poseMartinsBone(fp.leftFoot, THREE.MathUtils.lerp(-0.24, 0.12, fall), 0, 0);
      poseMartinsBone(fp.rightFoot, THREE.MathUtils.lerp(-0.16, 0.12, fall), 0, 0);
      poseMartinsBone(fp.spine, 0.04, 0, 0.03 * fall);
      poseMartinsBone(fp.spine1, 0.04, 0, 0.03 * fall);
      poseMartinsBone(fp.spine2, 0.04, 0, 0.03 * fall);
      poseMartinsBone(
        fp.neck,
        THREE.MathUtils.lerp(0.1, -0.06, fall),
        0.08 * fall,
        0,
      );
      poseMartinsBone(
        fp.head,
        THREE.MathUtils.lerp(0.14, -0.1, fall),
        0.16 * fall,
        0.1 * fall,
      );
      poseMartinsBone(
        fp.leftArm,
        0,
        THREE.MathUtils.lerp(-0.12, 0.12, fall),
        THREE.MathUtils.lerp(-0.78, -0.35, fall),
      );
      poseMartinsBone(
        fp.leftForeArm,
        0.1,
        THREE.MathUtils.lerp(-0.45, -0.15, fall),
        0,
      );
      poseMartinsBone(
        fp.rightArm,
        0,
        THREE.MathUtils.lerp(0.12, -0.12, fall),
        THREE.MathUtils.lerp(0.78, 0.35, fall),
      );
      poseMartinsBone(
        fp.rightForeArm,
        0.1,
        THREE.MathUtils.lerp(0.45, 0.15, fall),
        0,
      );
      setMartinsFistCurl(fp, THREE.MathUtils.lerp(0.82, 0.72, fall));
    } else {
      const t = (p - 0.76) / 0.24;
      fade = 1 - t;
      fp.modelRoot.position.set(0, 0.18 - 0.12 * t, 0.2);
      fp.modelRoot.rotation.set(1.44, 0.1, 0.14);
      setMartinsFistCurl(fp, 0.72);
    }
  } else if (character === 'biel' && rig.mixamoHeroParts) {
    const mp = rig.mixamoHeroParts;
    if (!mp.loaded) {
      return p < 0.72 ? 1 : Math.max(0, 1 - (p - 0.72) / 0.28);
    }
    rig.bodyGroup.position.set(0, 0, 0);
    let grimoireFade = 1;

    if (p < 0.34) {
      // Cai de joelhos tentando alcançar o grimório que tomba ao lado dele
      const t = p / 0.34;
      const kneel = Math.sin((t * Math.PI) / 2);
      mp.modelRoot.position.set(0, -0.42 * kneel, 0);
      mp.modelRoot.rotation.set(0.18 * kneel, -0.14 * kneel, 0);
      poseMartinsBone(mp.hips, 0.1 * kneel, 0, 0);
      poseMartinsBone(mp.leftUpLeg, -0.62 * kneel, 0, 0);
      poseMartinsBone(mp.rightUpLeg, -0.56 * kneel, 0, 0);
      poseMartinsBone(mp.leftLeg, 1.38 * kneel, 0, 0);
      poseMartinsBone(mp.rightLeg, 1.32 * kneel, 0, 0);
      poseMartinsBone(mp.leftFoot, 0.25 * kneel, 0, 0);
      poseMartinsBone(mp.rightFoot, 0.25 * kneel, 0, 0);
      poseMartinsBone(mp.spine, 0.14 * kneel, -0.06 * kneel, 0);
      poseMartinsBone(mp.spine1, 0.12 * kneel, -0.06 * kneel, 0);
      poseMartinsBone(mp.spine2, 0.12 * kneel, -0.06 * kneel, 0);
      poseMartinsBone(mp.head, 0.22 * kneel, -0.22 * kneel, 0);
      poseMartinsBone(mp.leftArm, 0, -0.28, THREE.MathUtils.lerp(-0.98, -0.62, kneel));
      poseMartinsBone(mp.leftForeArm, 0.15, THREE.MathUtils.lerp(-0.9, -0.35, kneel), 0);
      // Braço direito estende tentando alcançar o grimório à frente/direita
      poseMartinsBone(mp.rightArm, 0, THREE.MathUtils.lerp(0.28, 1.15, kneel), THREE.MathUtils.lerp(0.98, 0.44, kneel));
      poseMartinsBone(mp.rightForeArm, 0.18, THREE.MathUtils.lerp(0.88, 0.18, kneel), 0);
      setMartinsFistCurl(mp, THREE.MathUtils.lerp(0.4, 0.08, kneel));

      if (mp.bielGrimoire && mp.grimoireBookPivot && mp.grimoireCoverL && mp.grimoireCoverR) {
        const dropEase = Math.pow(t, 1.45);
        mp.bielGrimoire.position.set(
          THREE.MathUtils.lerp(-0.44, 0.42, dropEase),
          THREE.MathUtils.lerp(1.16, 0.09, dropEase),
          THREE.MathUtils.lerp(0.24, 0.34, dropEase),
        );
        mp.bielGrimoire.scale.setScalar(1);
        mp.grimoireBookPivot.rotation.set(
          THREE.MathUtils.lerp(0.42, 0.06, dropEase),
          THREE.MathUtils.lerp(0.44, -0.38, dropEase),
          THREE.MathUtils.lerp(0, 0.12 * Math.sin(t * Math.PI), dropEase),
        );
        const open = THREE.MathUtils.lerp(0.86, 1.14, dropEase);
        mp.grimoireCoverL.rotation.z = open;
        mp.grimoireCoverR.rotation.z = -open;
      }
    } else if (p < 0.78) {
      // Livro abre uma última página no chão enquanto o corpo se desintegra em tinta, folhas e ouro
      const t = (p - 0.34) / 0.44;
      fade = Math.max(0, 1 - Math.pow(t, 0.95));
      mp.modelRoot.position.set(0, -0.42 - 0.08 * t, 0.08 * t);
      mp.modelRoot.rotation.set(0.18 + 0.34 * t, -0.14, 0.06 * t);
      poseMartinsBone(mp.hips, 0.12, 0, 0);
      poseMartinsBone(mp.leftUpLeg, -0.62, 0, 0);
      poseMartinsBone(mp.rightUpLeg, -0.56, 0, 0);
      poseMartinsBone(mp.leftLeg, 1.38, 0, 0);
      poseMartinsBone(mp.rightLeg, 1.32, 0, 0);
      poseMartinsBone(mp.spine, 0.2 + 0.14 * t, -0.06, 0);
      poseMartinsBone(mp.spine1, 0.18 + 0.12 * t, -0.06, 0);
      poseMartinsBone(mp.head, 0.28 + 0.12 * t, -0.22, 0);
      poseMartinsBone(mp.rightArm, 0, 1.15, THREE.MathUtils.lerp(0.44, 0.68, t));
      poseMartinsBone(mp.rightForeArm, 0.18, 0.18, 0);

      if (mp.bielGrimoire && mp.grimoireBookPivot && mp.grimoireCoverL && mp.grimoireCoverR) {
        mp.bielGrimoire.position.set(0.42, 0.09, 0.34);
        mp.bielGrimoire.scale.setScalar(1);
        mp.grimoireBookPivot.rotation.set(0.06, -0.38, 0);
        mp.grimoireCoverL.rotation.z = 1.14;
        mp.grimoireCoverR.rotation.z = -1.14;
        if (mp.grimoireFlipPages && mp.grimoireFlipPages.length > 0) {
          const fp = mp.grimoireFlipPages[0];
          fp.visible = t < 0.72;
          fp.rotation.z = THREE.MathUtils.lerp(-0.98, 0.98, Math.min(1, t / 0.72));
        }
        if (mp.grimoirePageMat) {
          mp.grimoirePageMat.emissive.setHex(0xfef08a);
          mp.grimoirePageMat.emissiveIntensity = 0.75 * (1 - t * 0.45);
        }
        if (mp.grimoireGlowMat) {
          mp.grimoireGlowMat.emissive.setHex(0x38bdf8);
          mp.grimoireGlowMat.emissiveIntensity = 2.0 * (1 - t * 0.4);
        }
        if (mp.grimoireGem) {
          mp.grimoireGem.visible = true;
          mp.grimoireGem.position.y = 0.13 + Math.sin(t * Math.PI) * 0.04;
        }
      }
    } else {
      // Corpo já desintegrado; grimório fecha suas capas lentamente no final
      const t = (p - 0.78) / 0.22;
      fade = 0;
      const closeEase = Math.sin(Math.min(1, t / 0.65) * (Math.PI / 2));
      grimoireFade = t < 0.55 ? 1 : Math.max(0, 1 - (t - 0.55) / 0.45);
      if (mp.bielGrimoire && mp.grimoireBookPivot && mp.grimoireCoverL && mp.grimoireCoverR) {
        mp.bielGrimoire.position.set(0.42, 0.09, 0.34);
        mp.bielGrimoire.scale.setScalar(1);
        mp.grimoireBookPivot.rotation.set(0.06, -0.38, 0);
        const open = THREE.MathUtils.lerp(1.14, 0.03, closeEase);
        mp.grimoireCoverL.rotation.z = open;
        mp.grimoireCoverR.rotation.z = -open;
        if (mp.grimoireFlipPages) {
          for (const fp of mp.grimoireFlipPages) fp.visible = false;
        }
        if (mp.grimoireGem) mp.grimoireGem.visible = open > 0.25;
      }
    }

    rig.group.userData.__bielGrimoireFade = grimoireFade;
    return fade;
  } else if (rig.mixamoHeroParts) {
    const mp = rig.mixamoHeroParts;
    if (!mp.loaded) {
      return p < 0.74 ? 1 : Math.max(0, 1 - (p - 0.74) / 0.26);
    }
    rig.bodyGroup.position.set(0, 0, 0);
    if (p < 0.3) {
      const t = p / 0.3;
      const ease = Math.sin((t * Math.PI) / 2);
      const shake = Math.sin(t * Math.PI * 6) * 0.08;
      mp.modelRoot.position.set(0, -0.1 * ease, 0);
      mp.modelRoot.rotation.set(-0.14 * ease, shake, 0);
      poseMartinsBone(mp.hips, 0.04, 0, 0);
      poseMartinsBone(mp.leftUpLeg, -0.3 * ease, 0, 0);
      poseMartinsBone(mp.rightUpLeg, -0.16 * ease, 0, 0);
      poseMartinsBone(mp.leftLeg, 0.55 * ease, 0, 0);
      poseMartinsBone(mp.rightLeg, 0.32 * ease, 0, 0);
      poseMartinsBone(mp.leftFoot, -0.22 * ease, 0, 0);
      poseMartinsBone(mp.rightFoot, -0.16 * ease, 0, 0);
      poseMartinsBone(mp.spine, -0.08 * ease, -shake * 0.4, shake * 0.3);
      poseMartinsBone(mp.spine1, -0.08 * ease, -shake * 0.4, shake * 0.3);
      poseMartinsBone(mp.spine2, -0.08 * ease, -shake * 0.4, shake * 0.3);
      poseMartinsBone(mp.neck, -0.12 * ease, shake * 0.5, 0);
      poseMartinsBone(mp.head, -0.18 * ease, shake * 1.1, 0);
      poseMartinsBone(mp.leftArm, 0, -0.22 * ease, -0.82);
      poseMartinsBone(mp.leftForeArm, 0.2, THREE.MathUtils.lerp(-1.2, -0.45, ease), 0);
      poseMartinsBone(mp.rightArm, 0, 0.22 * ease, 0.82);
      poseMartinsBone(mp.rightForeArm, 0.2, THREE.MathUtils.lerp(1.2, 0.45, ease), 0);
      setMartinsFistCurl(mp, THREE.MathUtils.lerp(0.8, 0.4, ease));
    } else if (p < 0.74) {
      const t = (p - 0.3) / 0.44;
      const fall = Math.pow(t, 1.8);
      const bounce =
        t > 0.8 ? Math.sin(((t - 0.8) / 0.2) * Math.PI) * 0.055 : 0;
      mp.modelRoot.position.set(
        0,
        THREE.MathUtils.lerp(-0.1, 0.16, fall) + bounce,
        -0.22 * fall,
      );
      mp.modelRoot.rotation.set(
        THREE.MathUtils.lerp(-0.14, -1.42, fall) + bounce * 0.45,
        -0.12 * fall,
        0.16 * fall,
      );
      poseMartinsBone(mp.hips, 0.04, 0, 0);
      poseMartinsBone(mp.leftUpLeg, THREE.MathUtils.lerp(-0.3, 0.15, fall), 0, 0);
      poseMartinsBone(mp.rightUpLeg, THREE.MathUtils.lerp(-0.16, 0.08, fall), 0, 0);
      poseMartinsBone(mp.leftLeg, THREE.MathUtils.lerp(0.55, 0.2, fall), 0, 0);
      poseMartinsBone(mp.rightLeg, THREE.MathUtils.lerp(0.32, 0.14, fall), 0, 0);
      poseMartinsBone(mp.leftFoot, THREE.MathUtils.lerp(-0.22, 0.15, fall), 0, 0);
      poseMartinsBone(mp.rightFoot, THREE.MathUtils.lerp(-0.16, 0.15, fall), 0, 0);
      poseMartinsBone(mp.spine, -0.05, 0, 0.04 * fall);
      poseMartinsBone(mp.spine1, -0.05, 0, 0.04 * fall);
      poseMartinsBone(mp.spine2, -0.04, 0, 0.04 * fall);
      poseMartinsBone(mp.head, THREE.MathUtils.lerp(-0.18, 0.14, fall), -0.18 * fall, 0.15 * fall);
      poseMartinsBone(mp.leftArm, 0, THREE.MathUtils.lerp(-0.22, -0.05, fall), THREE.MathUtils.lerp(-0.82, -0.35, fall));
      poseMartinsBone(mp.leftForeArm, 0.08, THREE.MathUtils.lerp(-0.45, -0.15, fall), 0);
      poseMartinsBone(mp.rightArm, 0, THREE.MathUtils.lerp(0.22, 0.05, fall), THREE.MathUtils.lerp(0.82, 0.35, fall));
      poseMartinsBone(mp.rightForeArm, 0.08, THREE.MathUtils.lerp(0.45, 0.15, fall), 0);
      setMartinsFistCurl(mp, THREE.MathUtils.lerp(0.4, 0.18, fall));
    } else {
      const t = (p - 0.74) / 0.26;
      fade = 1 - t;
      mp.modelRoot.position.set(0, 0.16 - 0.14 * t, -0.22);
      mp.modelRoot.rotation.set(-1.42, -0.12, 0.16);
      setMartinsFistCurl(mp, 0.18);
    }
  } else if (rig.skinnedHeroParts) {
    const ep = rig.skinnedHeroParts;
    if (!ep.loaded) {
      return p < 0.72 ? 1 : Math.max(0, 1 - (p - 0.72) / 0.28);
    }
    rig.bodyGroup.position.set(0, 0, 0);
    if (p < 0.28) {
      const t = p / 0.28;
      const ease = Math.sin((t * Math.PI) / 2);
      const shake = Math.sin(t * Math.PI * 6) * 0.08;
      ep.modelRoot.position.set(0, -0.1 * ease, 0);
      ep.modelRoot.rotation.set(-0.14 * ease, shake, 0);
      poseMartinsBone(ep.hips, 0.04, 0, 0);
      poseMartinsBone(ep.leftUpLeg, -0.32 * ease, 0, 0);
      poseMartinsBone(ep.rightUpLeg, -0.16 * ease, 0, 0);
      poseMartinsBone(ep.leftLeg, 0.58 * ease, 0, 0);
      poseMartinsBone(ep.rightLeg, 0.34 * ease, 0, 0);
      poseMartinsBone(ep.leftFoot, -0.22 * ease, 0, 0);
      poseMartinsBone(ep.rightFoot, -0.16 * ease, 0, 0);
      poseMartinsBone(ep.spine, -0.08 * ease, -shake * 0.35, shake * 0.25);
      poseMartinsBone(ep.spine1, -0.08 * ease, -shake * 0.35, shake * 0.25);
      poseMartinsBone(ep.head, -0.18 * ease, shake * 0.9, 0);
      poseMartinsBone(ep.leftArm, 0, THREE.MathUtils.lerp(-0.28, -0.12, ease), THREE.MathUtils.lerp(-1.14, -0.82, ease));
      poseMartinsBone(ep.leftForeArm, 0.14, THREE.MathUtils.lerp(-0.78, -0.4, ease), 0);
      poseMartinsBone(ep.rightArm, 0, THREE.MathUtils.lerp(0.24, 0.12, ease), THREE.MathUtils.lerp(1.14, 0.82, ease));
      poseMartinsBone(ep.rightForeArm, 0.14, THREE.MathUtils.lerp(0.72, 0.4, ease), 0);
    } else if (p < 0.72) {
      const t = (p - 0.28) / 0.44;
      const fall = Math.pow(t, 1.75);
      const bounce =
        t > 0.8 ? Math.sin(((t - 0.8) / 0.2) * Math.PI) * 0.05 : 0;
      ep.modelRoot.position.set(
        0,
        THREE.MathUtils.lerp(-0.1, 0.14, fall) + bounce,
        -0.2 * fall,
      );
      ep.modelRoot.rotation.set(
        THREE.MathUtils.lerp(-0.14, -1.42, fall) + bounce * 0.45,
        0.16 * fall,
        0.24 * fall,
      );
      poseMartinsBone(ep.hips, 0.04, 0, 0);
      poseMartinsBone(ep.leftUpLeg, THREE.MathUtils.lerp(-0.32, 0.12, fall), 0, 0);
      poseMartinsBone(ep.rightUpLeg, THREE.MathUtils.lerp(-0.16, 0.06, fall), 0, 0);
      poseMartinsBone(ep.leftLeg, THREE.MathUtils.lerp(0.58, 0.18, fall), 0, 0);
      poseMartinsBone(ep.rightLeg, THREE.MathUtils.lerp(0.34, 0.12, fall), 0, 0);
      poseMartinsBone(ep.leftFoot, THREE.MathUtils.lerp(-0.22, 0.14, fall), 0, 0);
      poseMartinsBone(ep.rightFoot, THREE.MathUtils.lerp(-0.16, 0.14, fall), 0, 0);
      poseMartinsBone(ep.spine, -0.04, 0, 0.04 * fall);
      poseMartinsBone(ep.spine1, -0.04, 0, 0.04 * fall);
      poseMartinsBone(ep.head, THREE.MathUtils.lerp(-0.18, 0.12, fall), -0.16 * fall, 0.14 * fall);
      poseMartinsBone(ep.leftArm, 0, THREE.MathUtils.lerp(-0.12, -0.04, fall), THREE.MathUtils.lerp(-0.82, -0.45, fall));
      poseMartinsBone(ep.leftForeArm, 0.08, THREE.MathUtils.lerp(-0.4, -0.15, fall), 0);
      poseMartinsBone(ep.rightArm, 0, THREE.MathUtils.lerp(0.12, 0.04, fall), THREE.MathUtils.lerp(0.82, 0.45, fall));
      poseMartinsBone(ep.rightForeArm, 0.08, THREE.MathUtils.lerp(0.4, 0.15, fall), 0);
    } else {
      const t = (p - 0.72) / 0.28;
      fade = 1 - t;
      ep.modelRoot.position.set(0, 0.14 - 0.12 * t, -0.2);
      ep.modelRoot.rotation.set(-1.42, 0.16, 0.24);
    }
  }

  return fade;
}

export function applyBielRebirthPose(
  rig: CharacterRig,
  p: number,
  elapsed: number,
): number {
  const mp = rig.mixamoHeroParts;
  if (!mp || !mp.loaded) {
    return THREE.MathUtils.clamp((p - 0.28) / 0.44, 0, 1);
  }
  rig.bodyGroup.position.set(0, 0, 0);

  let bodyAlpha = 0;
  let grimoireAlpha = 1;
  let openAngle = 0.04;
  let gx = 0.42;
  let gy = 0.09;
  let gz = 0.34;
  let rx = 0.06;
  let ry = -0.38;
  let rz = 0;
  let glowInt = 1.4;
  let pageInt = 0.35;
  let flipActive = false;

  if (p < 0.28) {
    // Partículas da morte convergem no grimório fechado no chão
    const t = p / 0.28;
    grimoireAlpha = Math.min(1, t / 0.4);
    glowInt = 1.0 + Math.sin(t * Math.PI * 3) * 1.1;
    bodyAlpha = 0;
  } else if (p < 0.46) {
    // O livro abre com força, iluminando toda a área
    const t = (p - 0.28) / 0.18;
    const burst = Math.sin((t * Math.PI) / 2);
    openAngle = THREE.MathUtils.lerp(0.04, 1.24, burst);
    gy = THREE.MathUtils.lerp(0.09, 0.34, burst);
    glowInt = THREE.MathUtils.lerp(1.4, 4.4, burst);
    pageInt = THREE.MathUtils.lerp(0.35, 1.15, burst);
    flipActive = true;
    bodyAlpha = Math.max(0, (p - 0.34) / 0.12) * 0.25;
  } else if (p < 0.72) {
    // O corpo se reconstrói subindo a partir das páginas luminosas
    const t = (p - 0.46) / 0.26;
    const rise = 1 - Math.pow(1 - t, 2);
    bodyAlpha = THREE.MathUtils.lerp(0.25, 1, rise);
    openAngle = 1.16;
    gy = THREE.MathUtils.lerp(0.34, 0.72, rise);
    glowInt = THREE.MathUtils.lerp(4.0, 2.2, rise);
    pageInt = THREE.MathUtils.lerp(1.0, 0.55, rise);
    flipActive = true;

    mp.modelRoot.position.set(0, THREE.MathUtils.lerp(-0.34, 0, rise), 0);
    mp.modelRoot.rotation.set(0, 0, 0);
    poseMartinsBone(mp.hips, 0.03, 0, 0);
    poseMartinsBone(mp.leftUpLeg, THREE.MathUtils.lerp(-0.48, -0.08, rise), 0, 0);
    poseMartinsBone(mp.rightUpLeg, THREE.MathUtils.lerp(-0.42, 0.06, rise), 0, 0);
    poseMartinsBone(mp.leftLeg, THREE.MathUtils.lerp(1.12, 0.18, rise), 0, 0);
    poseMartinsBone(mp.rightLeg, THREE.MathUtils.lerp(1.04, 0.16, rise), 0, 0);
    poseMartinsBone(mp.leftFoot, THREE.MathUtils.lerp(0.18, -0.1, rise), 0, 0);
    poseMartinsBone(mp.rightFoot, THREE.MathUtils.lerp(0.18, -0.12, rise), 0, 0);
    poseMartinsBone(mp.spine, THREE.MathUtils.lerp(0.14, 0.03, rise), 0, 0);
    poseMartinsBone(mp.spine1, THREE.MathUtils.lerp(0.12, 0.02, rise), 0, 0);
    poseMartinsBone(mp.head, THREE.MathUtils.lerp(0.18, -0.03, rise), 0, 0);
    poseMartinsBone(mp.leftArm, 0, -0.25, THREE.MathUtils.lerp(-0.72, -0.96, rise));
    poseMartinsBone(mp.leftForeArm, 0.1, -0.75, 0);
    poseMartinsBone(mp.rightArm, 0, 0.25, THREE.MathUtils.lerp(0.72, 0.96, rise));
    poseMartinsBone(mp.rightForeArm, 0.1, 0.75, 0);
    setMartinsFistCurl(mp, 0.28);
  } else if (p < 0.88) {
    // Dá uma leve ajeitada na roupa/gola
    const t = (p - 0.72) / 0.16;
    const brush = Math.sin(t * Math.PI * 2);
    const env = Math.sin(t * Math.PI);
    bodyAlpha = 1;
    openAngle = 1.02;
    gx = THREE.MathUtils.lerp(0.42, -0.12, t * 0.45);
    gy = THREE.MathUtils.lerp(0.72, 1.05, t);
    gz = THREE.MathUtils.lerp(0.34, 0.28, t);
    rx = THREE.MathUtils.lerp(0.06, 0.34, t);
    ry = THREE.MathUtils.lerp(-0.38, 0.25, t);
    mp.modelRoot.position.set(0, 0, 0);
    mp.modelRoot.rotation.set(0, 0, 0);
    poseMartinsBone(mp.hips, 0.03, 0, 0);
    poseMartinsBone(mp.leftUpLeg, -0.08, 0, 0);
    poseMartinsBone(mp.rightUpLeg, 0.06, 0, 0);
    poseMartinsBone(mp.leftLeg, 0.18, 0, 0);
    poseMartinsBone(mp.rightLeg, 0.16, 0, 0);
    poseMartinsBone(mp.spine, 0.04, brush * 0.05, 0);
    poseMartinsBone(mp.spine1, 0.03, brush * 0.04, 0);
    poseMartinsBone(mp.head, 0.06 * env, -0.1 * env, 0);
    poseMartinsBone(mp.leftArm, 0, THREE.MathUtils.lerp(-0.24, -0.42, env), -0.92);
    poseMartinsBone(mp.leftForeArm, 0.15, THREE.MathUtils.lerp(-0.82, -1.12, env), 0);
    poseMartinsBone(mp.rightArm, 0, THREE.MathUtils.lerp(0.24, 0.78, env), THREE.MathUtils.lerp(0.96, 0.42, env));
    poseMartinsBone(mp.rightForeArm, 0.2, THREE.MathUtils.lerp(0.84, 1.38 + brush * 0.16, env), 0);
    setMartinsFistCurl(mp, 0.25);
  } else {
    // Retoma o grimório calmamente ao seu lado
    const t = (p - 0.88) / 0.12;
    const ease = Math.sin((t * Math.PI) / 2);
    bodyAlpha = 1;
    openAngle = THREE.MathUtils.lerp(1.02, 0.86, ease);
    gx = THREE.MathUtils.lerp(0.18, -0.44, ease);
    gy = THREE.MathUtils.lerp(1.05, 1.16, ease);
    gz = THREE.MathUtils.lerp(0.28, 0.24, ease);
    rx = THREE.MathUtils.lerp(0.34, 0.42, ease);
    ry = THREE.MathUtils.lerp(0.25, 0.44, ease);
    mp.modelRoot.position.set(0, 0, 0);
    mp.modelRoot.rotation.set(0, 0, 0);
    poseMartinsBone(mp.hips, 0.03, 0, 0);
    poseMartinsBone(mp.leftUpLeg, -0.08, 0, 0);
    poseMartinsBone(mp.rightUpLeg, 0.06, 0, 0);
    poseMartinsBone(mp.leftLeg, 0.18, 0, 0);
    poseMartinsBone(mp.rightLeg, 0.16, 0, 0);
    poseMartinsBone(mp.spine, 0.03, 0, 0);
    poseMartinsBone(mp.head, -0.03, 0, 0);
    poseMartinsBone(mp.leftArm, 0, -0.34, -0.96);
    poseMartinsBone(mp.leftForeArm, 0.15, -0.86, 0);
    poseMartinsBone(mp.rightArm, 0, 0.22, 1.0);
    poseMartinsBone(mp.rightForeArm, 0.15, 0.78, 0);
    setMartinsFistCurl(mp, 0.28);
  }

  if (mp.bielGrimoire && mp.grimoireBookPivot && mp.grimoireCoverL && mp.grimoireCoverR) {
    mp.bielGrimoire.position.set(gx, gy, gz);
    mp.bielGrimoire.scale.setScalar(1);
    mp.grimoireBookPivot.rotation.set(rx, ry, rz);
    mp.grimoireCoverL.rotation.z = openAngle;
    mp.grimoireCoverR.rotation.z = -openAngle;
    if (mp.grimoireGem) {
      mp.grimoireGem.visible = openAngle > 0.22;
      mp.grimoireGem.position.y = 0.12 + Math.sin(elapsed * 5) * 0.02;
      mp.grimoireGem.rotation.y = elapsed * 3.8;
    }
    if (mp.grimoireGlowMat) {
      mp.grimoireGlowMat.emissive.setHex(p < 0.55 ? 0xfbbf24 : 0x38bdf8);
      mp.grimoireGlowMat.emissiveIntensity = glowInt;
    }
    if (mp.grimoirePageMat) {
      mp.grimoirePageMat.emissive.setHex(p < 0.55 ? 0xfef08a : 0xfef3c7);
      mp.grimoirePageMat.emissiveIntensity = pageInt;
    }
    if (mp.grimoireFlipPages) {
      const fpCount = mp.grimoireFlipPages.length;
      for (let i = 0; i < fpCount; i++) {
        const fp = mp.grimoireFlipPages[i];
        fp.visible = flipActive;
        if (flipActive) {
          const ph = (elapsed * 7.5 + i / fpCount) % 1;
          fp.rotation.z = THREE.MathUtils.lerp(-openAngle * 0.9, openAngle * 0.9, ph);
        }
      }
    }
  }

  rig.group.userData.__bielGrimoireFade = grimoireAlpha;
  return bodyAlpha;
}

