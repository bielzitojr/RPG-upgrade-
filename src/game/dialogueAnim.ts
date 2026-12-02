import { CharacterRig, NpcRig, poseMartinsBone, setMartinsFistCurl } from './models';
import { CharacterId } from './types';

export function applyNpcTalkAnim(
  rig: NpcRig,
  elapsed: number,
  speaking = true,
): void {
  const amp = speaking ? 1.0 : 0.42;
  const breath = Math.sin(elapsed * 2.6);
  const nod =
    (Math.sin(elapsed * 5.8) * 0.085 + Math.sin(elapsed * 9.3) * 0.035) * amp;
  const headTurn = Math.sin(elapsed * 2.3) * 0.09 * amp;
  const headTilt = Math.cos(elapsed * 3.1) * 0.055 * amp;

  rig.bodyGroup.position.y = breath * 0.026;
  rig.bodyGroup.rotation.set(
    0.045 * amp + Math.sin(elapsed * 2.7) * 0.024 * amp,
    Math.sin(elapsed * 1.8) * 0.055 * amp,
    0,
  );

  rig.headGroup.rotation.set(0.05 + nod, headTurn, headTilt);

  rig.leftArmPivot.rotation.set(
    (-0.48 + Math.sin(elapsed * 4.4) * 0.24) * amp - 0.12,
    (0.18 + Math.sin(elapsed * 2.9) * 0.1) * amp,
    (-0.2 - Math.cos(elapsed * 3.5) * 0.12) * amp,
  );

  rig.rightArmPivot.rotation.set(
    (-0.14 + Math.sin(elapsed * 3.2 + 0.8) * 0.12) * amp,
    Math.sin(elapsed * 2.1) * 0.06 * amp,
    (0.06 + Math.cos(elapsed * 2.5) * 0.05) * amp,
  );

  rig.propGroup.rotation.y = Math.sin(elapsed * 2.4) * 0.12;
}

export function resetNpcTalkPose(rig: NpcRig): void {
  rig.bodyGroup.rotation.set(0, 0, 0);
  rig.headGroup.rotation.set(0, 0, 0);
  rig.leftArmPivot.rotation.set(0, 0, 0);
  rig.rightArmPivot.rotation.set(0, 0, 0);
}

export function applyHeroTalkAnim(
  rig: CharacterRig,
  character: CharacterId,
  elapsed: number,
  speaking = false,
): void {
  const amp = speaking ? 1.0 : 0.62;
  const breath = Math.sin(elapsed * 2.5);
  const nod =
    (Math.sin(elapsed * 4.6 + 0.7) * 0.065 +
      Math.sin(elapsed * 8.1) * 0.022) *
    amp;
  const headTurn = Math.sin(elapsed * 2.0 + 0.5) * 0.075 * amp;
  const headTilt = Math.cos(elapsed * 2.7) * 0.045 * amp;
  const gesture = Math.sin(elapsed * 3.8 + 0.4) * amp;
  const gestureAlt = Math.cos(elapsed * 3.0) * amp;

  if (character === 'martins' && rig.martinsParts) {
    const mp = rig.martinsParts;
    if (!mp.loaded) return;
    rig.bodyGroup.position.y = 0;
    mp.modelRoot.position.set(0, breath * 0.006, 0);
    mp.modelRoot.rotation.set(0, 0, 0);

    poseMartinsBone(mp.hips, 0.02, Math.sin(elapsed * 1.8) * 0.04, 0);
    poseMartinsBone(mp.leftUpLeg, -0.06, 0.05, 0);
    poseMartinsBone(mp.rightUpLeg, -0.04, -0.05, 0);
    poseMartinsBone(mp.leftLeg, 0.12, 0, 0);
    poseMartinsBone(mp.rightLeg, 0.1, 0, 0);
    poseMartinsBone(mp.leftFoot, -0.06, 0, 0);
    poseMartinsBone(mp.rightFoot, -0.06, 0, 0);
    poseMartinsBone(mp.leftToeBase, 0, 0, 0);
    poseMartinsBone(mp.rightToeBase, 0, 0, 0);

    const spinePitch = 0.03 + breath * 0.015;
    const spineYaw = Math.sin(elapsed * 1.9) * 0.055 * amp;
    poseMartinsBone(mp.spine, spinePitch * 0.35, spineYaw * 0.35, 0);
    poseMartinsBone(mp.spine1, spinePitch * 0.3, spineYaw * 0.3, 0);
    poseMartinsBone(mp.spine2, spinePitch * 0.35, spineYaw * 0.35, 0);
    poseMartinsBone(mp.neck, nod * 0.35, headTurn * 0.35, headTilt * 0.35);
    poseMartinsBone(mp.head, nod * 0.65, headTurn * 0.65, headTilt * 0.65);

    // Postura descontraída de conversa (braços abaixados e mãos relaxadas)
    poseMartinsBone(mp.leftShoulder, 0, -0.06 + gesture * 0.06, -0.04);
    poseMartinsBone(
      mp.leftArm,
      -0.06,
      -0.32 + gesture * 0.18,
      -1.22 - gestureAlt * 0.06,
    );
    poseMartinsBone(mp.leftForeArm, 0.22, -0.78 + gesture * 0.22, 0);
    poseMartinsBone(mp.leftHand, 0.05, -0.1, gestureAlt * 0.12);
    poseMartinsBone(mp.rightShoulder, 0, 0.06, 0.04);
    poseMartinsBone(
      mp.rightArm,
      -0.04,
      0.24 - gestureAlt * 0.09,
      1.24 + gesture * 0.05,
    );
    poseMartinsBone(mp.rightForeArm, 0.2, 0.65 + gestureAlt * 0.12, 0);
    poseMartinsBone(mp.rightHand, 0.05, 0.1, -gesture * 0.08);
    setMartinsFistCurl(mp, 0.22);
    return;
  }

  if (character === 'ely' && rig.elyParts) {
    const ep = rig.elyParts;
    if (!ep.loaded) return;
    rig.bodyGroup.position.y = 0;
    ep.modelRoot.position.set(0, breath * 0.006, 0);
    ep.modelRoot.rotation.set(0, 0, 0);

    poseMartinsBone(ep.hips, 0.02, Math.sin(elapsed * 1.6) * 0.04, 0);
    poseMartinsBone(ep.leftUpLeg, -0.05, 0.04, 0);
    poseMartinsBone(ep.rightUpLeg, -0.04, -0.04, 0);
    poseMartinsBone(ep.leftLeg, 0.1, 0, 0);
    poseMartinsBone(ep.rightLeg, 0.08, 0, 0);
    poseMartinsBone(ep.leftFoot, -0.05, 0, 0);
    poseMartinsBone(ep.rightFoot, -0.04, 0, 0);

    const spinePitch = 0.03 + breath * 0.015;
    const spineYaw = Math.sin(elapsed * 1.8) * 0.055 * amp;
    poseMartinsBone(ep.spine, spinePitch * 0.48, spineYaw * 0.48, 0);
    poseMartinsBone(ep.spine1, spinePitch * 0.52, spineYaw * 0.52, 0);
    poseMartinsBone(ep.head, nod, headTurn, headTilt);

    // Braços abaixados e gesto expressivo com o braço esquerdo
    poseMartinsBone(
      ep.leftArm,
      -0.06,
      -0.24 + gesture * 0.16,
      -1.2 - gestureAlt * 0.06,
    );
    poseMartinsBone(ep.leftForeArm, 0.18, -0.72 + gesture * 0.2, 0);
    poseMartinsBone(
      ep.rightArm,
      -0.04,
      0.18 - gestureAlt * 0.08,
      1.22 + gesture * 0.05,
    );
    poseMartinsBone(ep.rightForeArm, 0.16, 0.58 + gestureAlt * 0.12, 0);
    return;
  }

  if (character === 'francis' && rig.francisParts) {
    const fp = rig.francisParts;
    if (!fp.loaded) return;
    rig.bodyGroup.position.y = 0;
    fp.modelRoot.position.set(0, breath * 0.006, 0);
    fp.modelRoot.rotation.set(0, 0, 0);

    poseMartinsBone(fp.hips, 0.02, Math.sin(elapsed * 1.4) * 0.03, 0);
    poseMartinsBone(fp.leftUpLeg, -0.05, 0.04, -0.03);
    poseMartinsBone(fp.rightUpLeg, -0.04, -0.04, 0.03);
    poseMartinsBone(fp.leftLeg, 0.1, 0, 0);
    poseMartinsBone(fp.rightLeg, 0.09, 0, 0);
    poseMartinsBone(fp.leftFoot, -0.05, 0, 0);
    poseMartinsBone(fp.rightFoot, -0.05, 0, 0);
    poseMartinsBone(fp.leftToeBase, 0, 0, 0);
    poseMartinsBone(fp.rightToeBase, 0, 0, 0);

    const spinePitch = 0.03 + breath * 0.014;
    const spineYaw = Math.sin(elapsed * 1.5) * 0.045 * amp;
    poseMartinsBone(fp.spine, spinePitch * 0.35, spineYaw * 0.35, 0);
    poseMartinsBone(fp.spine1, spinePitch * 0.3, spineYaw * 0.3, 0);
    poseMartinsBone(fp.spine2, spinePitch * 0.35, spineYaw * 0.35, 0);
    poseMartinsBone(
      fp.neck,
      nod * 0.3,
      headTurn * 0.3,
      headTilt * 0.3,
    );
    poseMartinsBone(
      fp.head,
      nod * 0.6,
      headTurn * 0.6,
      headTilt * 0.6,
    );

    poseMartinsBone(fp.leftShoulder, 0, -0.04 + gesture * 0.05, -0.04);
    poseMartinsBone(
      fp.leftArm,
      -0.05,
      -0.22 + gesture * 0.15,
      -1.18 - gestureAlt * 0.05,
    );
    poseMartinsBone(fp.leftForeArm, 0.18, -0.68 + gesture * 0.18, 0);
    poseMartinsBone(fp.leftHand, 0.04, -0.08, gestureAlt * 0.1);
    poseMartinsBone(fp.rightShoulder, 0, 0.04, 0.04);
    poseMartinsBone(
      fp.rightArm,
      -0.04,
      0.24,
      1.08,
    );
    poseMartinsBone(fp.rightForeArm, 0.22, 0.96, 0);
    poseMartinsBone(fp.rightHand, 0.12, -0.08, -0.14);
    setMartinsFistCurl(fp, 0.92);
    return;
  }

  if (
    (character === 'biel' ||
      character === 'ariana' ||
      character === 'anchie' ||
      character === 'baldur' ||
      character === 'harley' ||
      character === 'taiga' ||
      character === 'theo') &&
    rig.mixamoHeroParts
  ) {
    const mp = rig.mixamoHeroParts;
    if (!mp.loaded) return;
    rig.bodyGroup.position.y = 0;
    mp.modelRoot.position.set(0, breath * 0.006, 0);
    mp.modelRoot.rotation.set(0, 0, 0);

    poseMartinsBone(mp.hips, 0.02, Math.sin(elapsed * 1.7) * 0.04, 0);
    poseMartinsBone(mp.leftUpLeg, -0.05, 0.04, 0);
    poseMartinsBone(mp.rightUpLeg, -0.04, -0.04, 0);
    poseMartinsBone(mp.leftLeg, 0.1, 0, 0);
    poseMartinsBone(mp.rightLeg, 0.09, 0, 0);
    poseMartinsBone(mp.leftFoot, -0.05, 0, 0);
    poseMartinsBone(mp.rightFoot, -0.05, 0, 0);
    poseMartinsBone(mp.leftToeBase, 0, 0, 0);
    poseMartinsBone(mp.rightToeBase, 0, 0, 0);

    const spinePitch = 0.03 + breath * 0.015;
    const spineYaw = Math.sin(elapsed * 1.8) * 0.05 * amp;
    poseMartinsBone(mp.spine, spinePitch * 0.35, spineYaw * 0.35, 0);
    poseMartinsBone(mp.spine1, spinePitch * 0.3, spineYaw * 0.3, 0);
    poseMartinsBone(mp.spine2, spinePitch * 0.35, spineYaw * 0.35, 0);
    poseMartinsBone(mp.neck, nod * 0.35, headTurn * 0.35, headTilt * 0.35);
    poseMartinsBone(mp.head, nod * 0.65, headTurn * 0.65, headTilt * 0.65);

    poseMartinsBone(mp.leftShoulder, 0, -0.05 + gesture * 0.05, -0.04);
    poseMartinsBone(
      mp.leftArm,
      -0.06,
      -0.28 + gesture * 0.18,
      -1.2 - gestureAlt * 0.06,
    );
    poseMartinsBone(mp.leftForeArm, 0.2, -0.74 + gesture * 0.22, 0);
    poseMartinsBone(mp.leftHand, 0.05, -0.1, gestureAlt * 0.12);
    poseMartinsBone(mp.rightShoulder, 0, 0.05, 0.04);
    poseMartinsBone(
      mp.rightArm,
      -0.04,
      0.22 - gestureAlt * 0.09,
      1.22 + gesture * 0.05,
    );
    poseMartinsBone(mp.rightForeArm, 0.18, 0.62 + gestureAlt * 0.12, 0);
    poseMartinsBone(mp.rightHand, 0.05, 0.1, -gesture * 0.08);
    setMartinsFistCurl(mp, 0.22);
    return;
  }

  if ((character === 'sandra' || character === 'teka') && rig.skinnedHeroParts) {
    const ep = rig.skinnedHeroParts;
    if (!ep.loaded) return;
    rig.bodyGroup.position.y = 0;
    ep.modelRoot.position.set(0, breath * 0.006, 0);
    ep.modelRoot.rotation.set(0, 0, 0);

    poseMartinsBone(ep.hips, 0.02, Math.sin(elapsed * 1.6) * 0.04, 0);
    poseMartinsBone(ep.leftUpLeg, -0.05, 0.04, 0);
    poseMartinsBone(ep.rightUpLeg, -0.04, -0.04, 0);
    poseMartinsBone(ep.leftLeg, 0.1, 0, 0);
    poseMartinsBone(ep.rightLeg, 0.08, 0, 0);
    poseMartinsBone(ep.leftFoot, -0.05, 0, 0);
    poseMartinsBone(ep.rightFoot, -0.04, 0, 0);

    const spinePitch = 0.03 + breath * 0.015;
    const spineYaw = Math.sin(elapsed * 1.8) * 0.055 * amp;
    poseMartinsBone(ep.spine, spinePitch * 0.48, spineYaw * 0.48, 0);
    poseMartinsBone(ep.spine1, spinePitch * 0.52, spineYaw * 0.52, 0);
    poseMartinsBone(ep.head, nod, headTurn, headTilt);

    poseMartinsBone(
      ep.leftArm,
      -0.06,
      -0.24 + gesture * 0.16,
      -1.2 - gestureAlt * 0.06,
    );
    poseMartinsBone(ep.leftForeArm, 0.18, -0.72 + gesture * 0.2, 0);
    poseMartinsBone(
      ep.rightArm,
      -0.04,
      0.18 - gestureAlt * 0.08,
      1.22 + gesture * 0.05,
    );
    poseMartinsBone(ep.rightForeArm, 0.16, 0.58 + gestureAlt * 0.12, 0);
  }
}
