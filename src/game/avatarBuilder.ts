import * as THREE from 'three';
import type { AuraId, AvatarSettings, EmoteId, HeadgearId } from '../types/game';

export interface AvatarRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  auraGroup: THREE.Group;
  auraRings: THREE.Mesh[];
  dispose: () => void;
}

const AURA_HEX: Record<AuraId, number> = {
  none: 0x000000,
  cyan: 0x06b6d4,
  gold: 0xf59e0b,
  crimson: 0xef4444,
  emerald: 0x10b981,
  violet: 0x8b5cf6,
};

function addHeadgear(
  head: THREE.Group,
  headgear: HeadgearId,
  hairMat: THREE.Material,
  accentMat: THREE.Material,
  metalMat: THREE.Material,
  yTop: number,
  radius: number,
  isBlocky: boolean,
): void {
  if (headgear === 'none') return;

  if (headgear === 'fade') {
    const cap = isBlocky
      ? new THREE.Mesh(new THREE.BoxGeometry(radius * 2.08, radius * 0.65, radius * 2.08), hairMat)
      : new THREE.Mesh(new THREE.SphereGeometry(radius * 1.06, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
    cap.position.y = isBlocky ? yTop * 0.72 : 0.04;
    cap.castShadow = true;
    head.add(cap);
    if (!isBlocky) {
      const tuft = new THREE.Mesh(new THREE.BoxGeometry(radius * 1.1, radius * 0.35, radius * 0.8), hairMat);
      tuft.position.set(0, yTop * 0.85, radius * 0.25);
      tuft.rotation.x = -0.25;
      head.add(tuft);
    }
  } else if (headgear === 'spiky') {
    const base = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 1.04, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      hairMat,
    );
    base.position.y = 0.02;
    head.add(base);
    for (let i = 0; i < 6; i += 1) {
      const ang = (i / 6) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.34, radius * 0.9, 6), hairMat);
      spike.position.set(Math.sin(ang) * radius * 0.52, yTop * 0.95, Math.cos(ang) * radius * 0.52);
      spike.rotation.z = -Math.sin(ang) * 0.45;
      spike.rotation.x = Math.cos(ang) * 0.45;
      spike.castShadow = true;
      head.add(spike);
    }
  } else if (headgear === 'visor') {
    const band = new THREE.Mesh(new THREE.BoxGeometry(radius * 2.15, radius * 0.36, radius * 2.1), metalMat);
    band.position.set(0, 0.05, 0.02);
    head.add(band);
    const lens = new THREE.Mesh(new THREE.BoxGeometry(radius * 1.9, radius * 0.34, 0.14), accentMat);
    lens.position.set(0, 0.05, radius * 1.04);
    head.add(lens);
  } else if (headgear === 'crown') {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.9, radius * 0.78, radius * 0.45, 8, 1, true), metalMat);
    ring.position.y = yTop * 1.02;
    head.add(ring);
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      metalness: 0.9,
      roughness: 0.18,
      emissive: 0xb45309,
      emissiveIntensity: 0.45,
    });
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;
      const point = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.22, radius * 0.55, 4), goldMat);
      point.position.set(Math.sin(a) * radius * 0.8, yTop * 1.32, Math.cos(a) * radius * 0.8);
      head.add(point);
    }
  } else if (headgear === 'helmet') {
    const shell = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.22, 18, 14), metalMat);
    shell.position.y = 0.04;
    shell.castShadow = true;
    head.add(shell);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(radius * 1.7, radius * 0.58, radius * 0.6), accentMat);
    visor.position.set(0, 0.03, radius * 0.92);
    head.add(visor);
    const crest = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.24, radius * 0.42, radius * 1.6), accentMat);
    crest.position.set(0, yTop * 1.06, -0.05);
    head.add(crest);
  } else if (headgear === 'cap') {
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.02, radius * 1.08, radius * 0.72, 14), accentMat);
    crown.position.y = yTop * 0.74;
    crown.castShadow = true;
    head.add(crown);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(radius * 1.65, 0.07, radius * 1.15), metalMat);
    brim.position.set(0, yTop * 0.42, radius * 0.95);
    head.add(brim);
  }
}

export function buildAvatarRig(settings: AvatarSettings, toonGradient?: THREE.DataTexture): AvatarRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const isBlocky = settings.style === 'blocky';
  const isTactical = settings.style === 'tactical';
  const isStylized = settings.style === 'stylized';

  const skinMat = new THREE.MeshStandardMaterial({
    color: settings.skinColor,
    roughness: isStylized ? 0.58 : 0.68,
    metalness: 0.02,
  });

  const primaryMat =
    isStylized && toonGradient
      ? new THREE.MeshToonMaterial({ color: settings.primaryColor, gradientMap: toonGradient })
      : new THREE.MeshStandardMaterial({
          color: settings.primaryColor,
          roughness: isTactical ? 0.42 : 0.65,
          metalness: isTactical ? 0.45 : 0.12,
        });

  const accentColor = new THREE.Color(settings.accentColor);
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    roughness: isTactical ? 0.22 : 0.3,
    metalness: isTactical ? 0.7 : 0.25,
    emissive: accentColor,
    emissiveIntensity: 0.4,
  });

  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.28,
    metalness: 0.78,
  });

  const hairMat = new THREE.MeshStandardMaterial({
    color: settings.hairColor,
    roughness: 0.85,
    metalness: 0.05,
  });

  const soleMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.55,
    metalness: 0.05,
  });

  const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

  const head = new THREE.Group();
  const leftArm = new THREE.Group();
  const rightArm = new THREE.Group();
  const leftLeg = new THREE.Group();
  const rightLeg = new THREE.Group();

  // Legs bottom-centered at y=0
  if (isBlocky) {
    // Classic blocky modular proportions
    const legGeo = new THREE.BoxGeometry(0.42, 0.86, 0.42);
    const lLegMesh = new THREE.Mesh(legGeo, metalMat);
    lLegMesh.position.y = -0.43;
    lLegMesh.castShadow = true;
    leftLeg.add(lLegMesh);
    const lShoe = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.16, 0.52), accentMat);
    lShoe.position.set(0, -0.78, 0.05);
    leftLeg.add(lShoe);

    const rLegMesh = new THREE.Mesh(legGeo, metalMat);
    rLegMesh.position.y = -0.43;
    rLegMesh.castShadow = true;
    rightLeg.add(rLegMesh);
    const rShoe = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.16, 0.52), accentMat);
    rShoe.position.set(0, -0.78, 0.05);
    rightLeg.add(rShoe);

    leftLeg.position.set(-0.24, 0.86, 0);
    rightLeg.position.set(0.24, 0.86, 0);

    // Blocky Torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.92, 0.52), primaryMat);
    torso.position.y = 1.32;
    torso.castShadow = true;
    bodyPivot.add(torso);

    const chestBadge = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.22, 0.56), accentMat);
    chestBadge.position.set(0, 1.48, 0.01);
    bodyPivot.add(chestBadge);

    const belt = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.12, 0.56), metalMat);
    belt.position.y = 0.92;
    bodyPivot.add(belt);

    // Blocky Arms
    const armGeo = new THREE.BoxGeometry(0.38, 0.84, 0.38);
    const la = new THREE.Mesh(armGeo, primaryMat);
    la.position.y = -0.34;
    la.castShadow = true;
    leftArm.add(la);
    const lHand = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, 0.34), skinMat);
    lHand.position.y = -0.78;
    leftArm.add(lHand);
    leftArm.position.set(-0.69, 1.68, 0);

    const ra = new THREE.Mesh(armGeo, primaryMat);
    ra.position.y = -0.34;
    ra.castShadow = true;
    rightArm.add(ra);
    const rHand = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, 0.34), skinMat);
    rHand.position.y = -0.78;
    rightArm.add(rHand);
    rightArm.position.set(0.69, 1.68, 0);

    // Blocky Head
    const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.72, 0.72), skinMat);
    headMesh.castShadow = true;
    head.add(headMesh);
    head.position.set(0, 2.18, 0);

    // Crisp retro face
    [-0.16, 0.16].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.13, 0.05), pupilMat);
      eye.position.set(ex, 0.06, 0.36);
      head.add(eye);
    });
    const smile = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.05), pupilMat);
    smile.position.set(0, -0.14, 0.36);
    head.add(smile);

    addHeadgear(head, settings.headgear, hairMat, accentMat, metalMat, 0.38, 0.39, true);
  } else {
    // Stylized Cartoon-Realistic, Sleek Tactical, or Custom proportions
    const torsoH = isTactical ? 0.96 : 0.88;
    const torsoW = isTactical ? 0.84 : 0.76;
    const legH = isTactical ? 0.98 : 0.88;
    const legRadius = isTactical ? 0.145 : 0.155;
    const headRadius = isTactical ? 0.3 : 0.34;

    // Legs
    const legGeo = new THREE.CapsuleGeometry(legRadius, legH - 0.36, 6, 12);
    [leftLeg, rightLeg].forEach((leg, idx) => {
      const lm = new THREE.Mesh(legGeo, isTactical ? metalMat : primaryMat);
      lm.position.y = -legH * 0.45;
      lm.castShadow = true;
      leg.add(lm);
      const sneaker = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.46), accentMat);
      sneaker.position.set(0, -legH + 0.12, 0.08);
      sneaker.castShadow = true;
      leg.add(sneaker);
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.07, 0.49), soleMat);
      sole.position.set(0, -legH + 0.035, 0.08);
      leg.add(sole);
      leg.position.set(idx === 0 ? -0.2 : 0.2, legH, 0);
    });

    // Torso (Jacket / Armored Vest)
    const torsoY = legH + torsoH * 0.48;
    const torso = new THREE.Mesh(
      new THREE.BoxGeometry(torsoW, torsoH, isTactical ? 0.46 : 0.44),
      primaryMat,
    );
    torso.position.y = torsoY;
    torso.castShadow = true;
    bodyPivot.add(torso);

    // Collar & chest trim accent
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.29, 0.18, 12),
      accentMat,
    );
    collar.position.y = legH + torsoH + 0.02;
    bodyPivot.add(collar);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.14, torsoH * 0.9, 0.48), accentMat);
    stripe.position.set(0, torsoY, 0.01);
    bodyPivot.add(stripe);

    // Tactical pauldrons & backpack
    if (isTactical) {
      [-0.5, 0.5].forEach((sx) => {
        const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), metalMat);
        pauldron.scale.set(1.1, 0.72, 1.0);
        pauldron.position.set(sx, legH + torsoH - 0.1, 0);
        pauldron.castShadow = true;
        bodyPivot.add(pauldron);
      });
      const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.46, 0.52), metalMat);
      chestPlate.position.set(0, torsoY + 0.14, 0.02);
      bodyPivot.add(chestPlate);
    }

    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.54, 0.24), metalMat);
    pack.position.set(0, torsoY + 0.05, -0.32);
    pack.castShadow = true;
    bodyPivot.add(pack);
    const packCore = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.06), accentMat);
    packCore.position.set(0, torsoY + 0.12, -0.44);
    bodyPivot.add(packCore);

    // Arms
    const armGeo = new THREE.CapsuleGeometry(0.12, 0.52, 6, 10);
    [leftArm, rightArm].forEach((arm, idx) => {
      const sleeve = new THREE.Mesh(armGeo, primaryMat);
      sleeve.position.y = -0.34;
      sleeve.castShadow = true;
      arm.add(sleeve);
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.12, 10), accentMat);
      cuff.position.y = -0.62;
      arm.add(cuff);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 10), skinMat);
      hand.position.y = -0.74;
      arm.add(hand);
      arm.position.set(idx === 0 ? -(torsoW * 0.5 + 0.15) : torsoW * 0.5 + 0.15, legH + torsoH - 0.1, 0);
    });

    // Head
    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(headRadius, 20, 16), skinMat);
    headMesh.scale.set(0.96, 1.06, 0.98);
    headMesh.castShadow = true;
    head.add(headMesh);
    head.position.set(0, legH + torsoH + headRadius + 0.12, 0);

    // Expressive eyes with catchlight sparkles & subtle eyebrows
    [-0.115, 0.115].forEach((ex, i) => {
      const white = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), eyeWhiteMat);
      white.position.set(ex, 0.04, headRadius * 0.85);
      white.scale.set(1, 1.15, 0.48);
      head.add(white);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.037, 10, 8), pupilMat);
      pupil.position.set(ex, 0.035, headRadius * 0.94);
      head.add(pupil);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 6), eyeWhiteMat);
      glint.position.set(ex + 0.014, 0.055, headRadius * 0.99);
      head.add(glint);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.028, 0.04), hairMat);
      brow.position.set(ex, 0.13, headRadius * 0.88);
      brow.rotation.z = i === 0 ? -0.14 : 0.14;
      head.add(brow);
    });

    addHeadgear(
      head,
      settings.headgear,
      hairMat,
      accentMat,
      metalMat,
      headRadius,
      headRadius,
      false,
    );
  }

  // Detailed multi-part futuristic blaster held in right hand
  const blaster = new THREE.Group();
  const gunBody = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.19, 0.52), metalMat);
  gunBody.position.set(0, 0.01, 0.18);
  blaster.add(gunBody);
  const gunRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.055, 0.42), accentMat);
  gunRail.position.set(0, 0.12, 0.18);
  blaster.add(gunRail);
  const gunScope = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.18, 10), metalMat);
  gunScope.rotation.x = Math.PI * 0.5;
  gunScope.position.set(0, 0.16, 0.16);
  blaster.add(gunScope);
  const gunBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 0.34, 10), accentMat);
  gunBarrel.rotation.x = Math.PI * 0.5;
  gunBarrel.position.set(0, 0.04, 0.54);
  blaster.add(gunBarrel);
  const gunGrip = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.18, 0.1), metalMat);
  gunGrip.position.set(0, -0.11, 0.04);
  gunGrip.rotation.x = 0.25;
  blaster.add(gunGrip);
  blaster.position.set(0, -0.76, 0.08);
  blaster.rotation.x = Math.PI * 0.5;
  rightArm.add(blaster);

  bodyPivot.add(leftLeg, rightLeg, leftArm, rightArm, head);

  // Apply height & build scaling
  bodyPivot.scale.set(settings.build, settings.height, settings.build);

  // Neon aura rings
  const auraGroup = new THREE.Group();
  const auraRings: THREE.Mesh[] = [];
  if (settings.aura !== 'none') {
    const hex = AURA_HEX[settings.aura];
    for (let i = 0; i < 2; i += 1) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.72 + i * 0.22, 0.032, 8, 32),
        new THREE.MeshBasicMaterial({
          color: hex,
          transparent: true,
          opacity: 0.72 - i * 0.22,
        }),
      );
      ring.rotation.x = Math.PI * 0.5;
      ring.position.y = 0.08 + i * 0.65;
      auraGroup.add(ring);
      auraRings.push(ring);
    }
  }
  root.add(auraGroup);

  const dispose = () => {
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material.dispose();
        }
      }
    });
  };

  return {
    root,
    bodyPivot,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    auraGroup,
    auraRings,
    dispose,
  };
}

export function animateAvatarRig(
  rig: AvatarRig,
  time: number,
  speedNorm: number,
  grounded: boolean,
  emote: EmoteId | null,
  emoteTimer: number,
  aiming = false,
  strafeTilt = 0,
  recoil = 0,
): void {
  // Aura animation
  rig.auraRings.forEach((ring, i) => {
    ring.rotation.z = time * (i === 0 ? 1.8 : -1.3);
    ring.position.y = 0.14 + i * 0.85 + Math.sin(time * 3 + i * 2) * 0.14;
  });

  // Reset pivot
  rig.bodyPivot.rotation.set(0, 0, 0);
  rig.bodyPivot.position.y = 0;

  if (emote) {
    if (emote === 'wave') {
      rig.leftArm.rotation.x = 0.15;
      rig.leftArm.rotation.z = 0.1;
      rig.rightArm.rotation.x = -0.3;
      rig.rightArm.rotation.z = -2.4 + Math.sin(time * 12) * 0.45;
      rig.head.rotation.z = Math.sin(time * 6) * 0.1;
      rig.leftLeg.rotation.x = 0;
      rig.rightLeg.rotation.x = 0;
    } else if (emote === 'dance') {
      rig.bodyPivot.position.y = Math.abs(Math.sin(time * 8)) * 0.22;
      rig.bodyPivot.rotation.y = Math.sin(time * 4) * 0.35;
      rig.leftArm.rotation.z = 1.4 + Math.sin(time * 8) * 0.65;
      rig.rightArm.rotation.z = -1.4 - Math.sin(time * 8) * 0.65;
      rig.leftArm.rotation.x = Math.cos(time * 8) * 0.4;
      rig.rightArm.rotation.x = -Math.cos(time * 8) * 0.4;
      rig.leftLeg.rotation.x = Math.sin(time * 8) * 0.35;
      rig.rightLeg.rotation.x = -Math.sin(time * 8) * 0.35;
    } else if (emote === 'backflip') {
      const p = Math.min(1, emoteTimer / 1.1);
      rig.bodyPivot.position.y = Math.sin(p * Math.PI) * 1.9;
      rig.bodyPivot.rotation.x = -p * Math.PI * 2;
      rig.leftArm.rotation.x = -2.5;
      rig.rightArm.rotation.x = -2.5;
      rig.leftLeg.rotation.x = 0.6;
      rig.rightLeg.rotation.x = 0.6;
    } else if (emote === 'salute') {
      rig.rightArm.rotation.x = -1.9;
      rig.rightArm.rotation.z = -0.45;
      rig.leftArm.rotation.x = 0;
      rig.leftArm.rotation.z = 0.08;
      rig.head.rotation.x = -0.08;
    }
    return;
  }

  rig.leftArm.rotation.z = 0.06;
  rig.rightArm.rotation.z = -0.06;
  rig.head.rotation.set(0, 0, 0);

  // Subtle lean into movement / strafe
  rig.bodyPivot.rotation.z = THREE.MathUtils.clamp(-strafeTilt * 0.12, -0.14, 0.14);
  if (speedNorm > 0.15) {
    rig.bodyPivot.rotation.x = Math.min(0.16, speedNorm * 0.11);
  }

  if (!grounded) {
    rig.leftLeg.rotation.x = 0.45;
    rig.rightLeg.rotation.x = -0.35;
    rig.leftArm.rotation.x = -0.9;
    rig.rightArm.rotation.x = aiming ? -1.45 : -0.4;
    return;
  }

  if (speedNorm > 0.06) {
    const freq = 9 + speedNorm * 6;
    const swing = 0.78 * Math.min(1, speedNorm);
    rig.leftLeg.rotation.x = Math.sin(time * freq) * swing;
    rig.rightLeg.rotation.x = -Math.sin(time * freq) * swing;
    rig.leftArm.rotation.x = aiming ? -1.05 : -Math.sin(time * freq) * swing * 0.85;
    rig.rightArm.rotation.x = aiming
      ? -1.48 - recoil * 2.2
      : Math.sin(time * freq) * swing * 0.42 - 0.35 - recoil * 2.0;
    rig.bodyPivot.position.y = Math.abs(Math.sin(time * freq * 2)) * 0.095 * speedNorm;
  } else {
    rig.leftLeg.rotation.x = THREE.MathUtils.lerp(rig.leftLeg.rotation.x, 0, 0.2);
    rig.rightLeg.rotation.x = THREE.MathUtils.lerp(rig.rightLeg.rotation.x, 0, 0.2);
    rig.leftArm.rotation.x = aiming ? -1.1 : Math.sin(time * 2) * 0.05;
    rig.rightArm.rotation.x = aiming
      ? -1.52 - recoil * 2.4
      : -0.25 + Math.cos(time * 2) * 0.04 - recoil * 1.8;
    rig.bodyPivot.position.y = Math.sin(time * 2.4) * 0.035;
  }
}
