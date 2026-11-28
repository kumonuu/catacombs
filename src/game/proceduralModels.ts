/**
 * Procedural 3D Mesh and Texture Generator for Catacombs.
 * Expanded to support all new enemy archetypes, emotions, destructible webs,
 * interactive chests, environmental puddles, mushrooms, and diverse bosses.
 */

import * as THREE from 'three';

/**
 * Creates procedural dungeon floor cobblestone texture
 */
export function createCobblestoneTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#141216';
  ctx.fillRect(0, 0, 512, 512);

  const tileSize = 64;
  for (let y = 0; y < 512; y += tileSize) {
    for (let x = 0; x < 512; x += tileSize) {
      const offsetX = (Math.floor(y / tileSize) % 2 === 0 ? 0 : tileSize / 2);
      const px = (x + offsetX) % 512;
      const py = y;

      const stoneWidth = tileSize - 6;
      const stoneHeight = tileSize - 6;

      const lum = 24 + Math.floor(Math.random() * 22);
      ctx.fillStyle = `rgb(${lum + 3}, ${lum}, ${lum + 8})`;
      ctx.beginPath();
      ctx.roundRect(px + 3, py + 3, stoneWidth, stoneHeight, [8, 6, 8, 5]);
      ctx.fill();

      // Stone highlight bevel
      ctx.strokeStyle = `rgba(255, 255, 255, 0.08)`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px + 4, py + stoneHeight + 2);
      ctx.lineTo(px + 4, py + 4);
      ctx.lineTo(px + stoneWidth + 2, py + 4);
      ctx.stroke();

      // Stone shadow groove
      ctx.strokeStyle = `rgba(0, 0, 0, 0.45)`;
      ctx.beginPath();
      ctx.moveTo(px + stoneWidth + 2, py + 4);
      ctx.lineTo(px + stoneWidth + 2, py + stoneHeight + 2);
      ctx.lineTo(px + 4, py + stoneHeight + 2);
      ctx.stroke();
    }
  }

  // Grime splatters
  for (let i = 0; i < 40; i++) {
    const gx = Math.random() * 512;
    const gy = Math.random() * 512;
    const rad = 10 + Math.random() * 25;
    const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, rad);
    grad.addColorStop(0, 'rgba(8, 6, 10, 0.4)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(gx, gy, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Creates procedural wall masonry texture with ancient crypt brickwork
 */
export function createWallTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0d0b0f';
  ctx.fillRect(0, 0, 512, 512);

  const rowHeight = 32;
  const brickWidth = 64;

  for (let y = 0; y < 512; y += rowHeight) {
    const isOdd = Math.floor(y / rowHeight) % 2 === 1;
    const offset = isOdd ? brickWidth / 2 : 0;
    for (let x = -brickWidth; x < 512 + brickWidth; x += brickWidth) {
      const bx = x + offset;
      const shade = 28 + Math.floor(Math.random() * 20);
      ctx.fillStyle = `rgb(${shade}, ${shade - 2}, ${shade + 4})`;
      ctx.fillRect(bx + 2, y + 2, brickWidth - 4, rowHeight - 4);

      ctx.strokeStyle = '#050406';
      ctx.lineWidth = 2;
      ctx.strokeRect(bx + 1, y + 1, brickWidth - 2, rowHeight - 2);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Creates a soft radial contact shadow disc
 */
export function createContactShadow(radius: number = 0.8): THREE.Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.7)');
  grad.addColorStop(0.5, 'rgba(0, 0, 0, 0.35)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.02;
  mesh.renderOrder = 1;
  return mesh;
}

/**
 * Composite Botfly Larva 3D model
 */
export function createBotflyLarvaModel(): {
  group: THREE.Group;
  segments: THREE.Mesh[];
  mouthHooks: THREE.Mesh[];
  gutGlow: THREE.PointLight;
} {
  const group = new THREE.Group();
  group.name = 'BotflyLarva';

  const shadow = createContactShadow(0.7);
  group.add(shadow);

  const cuticleMat = new THREE.MeshStandardMaterial({
    color: 0xe6e1cc,
    roughness: 0.35,
    metalness: 0.05,
    bumpScale: 0.02,
  });

  const mouthHookMat = new THREE.MeshStandardMaterial({
    color: 0x1a120c,
    roughness: 0.2,
    metalness: 0.6,
  });

  const gutMat = new THREE.MeshStandardMaterial({
    color: 0xffaa33,
    emissive: 0xaa5500,
    emissiveIntensity: 0.6,
    roughness: 0.5,
  });

  const segments: THREE.Mesh[] = [];
  const numSegments = 7;
  const totalLength = 1.6;

  for (let i = 0; i < numSegments; i++) {
    const t = i / (numSegments - 1);
    const radius = 0.32 * Math.sin(t * Math.PI * 0.85 + 0.25);
    const segLength = totalLength / numSegments;

    const geo = new THREE.CylinderGeometry(radius * 0.95, radius, segLength, 14);
    geo.rotateZ(Math.PI / 2);

    const segMesh = new THREE.Mesh(geo, cuticleMat);
    segMesh.position.set((i - numSegments / 2) * (segLength * 0.85), radius * 0.9, 0);
    segMesh.castShadow = true;
    segMesh.receiveShadow = true;
    group.add(segMesh);
    segments.push(segMesh);

    if (i > 1 && i < numSegments - 1) {
      const ridgeGeo = new THREE.ConeGeometry(0.04, 0.12, 6);
      ridgeGeo.rotateX(Math.PI);
      const ridge1 = new THREE.Mesh(ridgeGeo, mouthHookMat);
      ridge1.position.set(0, radius * 0.85, radius * 0.5);
      segMesh.add(ridge1);

      const ridge2 = new THREE.Mesh(ridgeGeo, mouthHookMat);
      ridge2.position.set(0, radius * 0.85, -radius * 0.5);
      segMesh.add(ridge2);
    }
  }

  const gutGeo = new THREE.SphereGeometry(0.18, 8, 8);
  const gutMesh = new THREE.Mesh(gutGeo, gutMat);
  gutMesh.position.set(0, 0.28, 0);
  group.add(gutMesh);

  const gutGlow = new THREE.PointLight(0xff8822, 0.8, 2.5);
  gutGlow.position.set(0, 0.35, 0);
  group.add(gutGlow);

  const mouthHooks: THREE.Mesh[] = [];
  const hookGeo = new THREE.ConeGeometry(0.06, 0.25, 8);
  hookGeo.rotateZ(-Math.PI / 3);

  const leftHook = new THREE.Mesh(hookGeo, mouthHookMat);
  leftHook.position.set(-0.85, 0.2, 0.08);
  leftHook.castShadow = true;
  group.add(leftHook);
  mouthHooks.push(leftHook);

  const rightHook = new THREE.Mesh(hookGeo, mouthHookMat);
  rightHook.position.set(-0.85, 0.2, -0.08);
  rightHook.rotation.y = Math.PI;
  rightHook.castShadow = true;
  group.add(rightHook);
  mouthHooks.push(rightHook);

  group.rotation.y = -Math.PI / 2;
  return { group, segments, mouthHooks, gutGlow };
}

/**
 * Bone Mech Robot Suit ("Ossature Exosuit")
 */
export function createBoneMechModel(): {
  group: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  eyeLight: THREE.PointLight;
} {
  const group = new THREE.Group();
  group.name = 'BoneMechExosuit';

  const shadow = createContactShadow(1.2);
  group.add(shadow);

  const boneMat = new THREE.MeshStandardMaterial({
    color: 0xd4ceb6,
    roughness: 0.65,
    metalness: 0.1,
  });

  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x3a383d,
    roughness: 0.3,
    metalness: 0.85,
  });

  const glowEyeMat = new THREE.MeshStandardMaterial({
    color: 0xff2200,
    emissive: 0xff1100,
    emissiveIntensity: 1.5,
  });

  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 1.4, 0);
  group.add(torsoGroup);

  const spineGeo = new THREE.CylinderGeometry(0.12, 0.15, 1.1, 8);
  const spineMesh = new THREE.Mesh(spineGeo, boneMat);
  torsoGroup.add(spineMesh);

  for (let r = 0; r < 4; r++) {
    const ribGeo = new THREE.TorusGeometry(0.55 - r * 0.05, 0.06, 6, 12, Math.PI * 1.1);
    ribGeo.rotateX(Math.PI / 2);
    const ribMesh = new THREE.Mesh(ribGeo, boneMat);
    ribMesh.position.set(0, 0.35 - r * 0.22, 0);
    ribMesh.castShadow = true;
    torsoGroup.add(ribMesh);
  }

  const coreGeo = new THREE.CylinderGeometry(0.22, 0.24, 0.5, 10);
  const coreMesh = new THREE.Mesh(coreGeo, ironMat);
  coreMesh.position.set(0, -0.05, 0);
  torsoGroup.add(coreMesh);

  const skullGeo = new THREE.SphereGeometry(0.35, 10, 10);
  skullGeo.scale(1, 1.1, 1.2);
  const skullMesh = new THREE.Mesh(skullGeo, boneMat);
  skullMesh.position.set(0, 0.8, 0.1);
  skullMesh.castShadow = true;
  torsoGroup.add(skullMesh);

  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), glowEyeMat);
  leftEye.position.set(-0.14, 0.85, 0.42);
  torsoGroup.add(leftEye);

  const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), glowEyeMat);
  rightEye.position.set(0.14, 0.85, 0.42);
  torsoGroup.add(rightEye);

  const eyeLight = new THREE.PointLight(0xff2200, 1.2, 4.0);
  eyeLight.position.set(0, 2.2, 0.5);
  group.add(eyeLight);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.75, 1.6, 0);
  group.add(rightArm);

  const rShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), ironMat);
  rightArm.add(rShoulder);

  const rHumerus = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.7, 8), boneMat);
  rHumerus.position.set(0.15, -0.35, 0);
  rightArm.add(rHumerus);

  const clawGeo = new THREE.ConeGeometry(0.12, 0.5, 6);
  clawGeo.rotateX(Math.PI / 4);
  const pincer1 = new THREE.Mesh(clawGeo, ironMat);
  pincer1.position.set(0.18, -0.85, 0.1);
  rightArm.add(pincer1);

  const pincer2 = new THREE.Mesh(clawGeo, ironMat);
  pincer2.position.set(0.18, -0.85, -0.1);
  pincer2.rotation.y = Math.PI;
  rightArm.add(pincer2);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.75, 1.6, 0);
  group.add(leftArm);

  const lShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), ironMat);
  leftArm.add(lShoulder);

  const cannonGeo = new THREE.CylinderGeometry(0.16, 0.18, 0.9, 10);
  cannonGeo.rotateX(Math.PI / 2);
  const cannonMesh = new THREE.Mesh(cannonGeo, ironMat);
  cannonMesh.position.set(-0.15, -0.35, 0.3);
  leftArm.add(cannonMesh);

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.4, 0.9, 0);
  group.add(leftLeg);

  const lFemur = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.75, 8), boneMat);
  lFemur.position.set(0, -0.35, 0);
  leftLeg.add(lFemur);

  const lFoot = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.12, 0.45), ironMat);
  lFoot.position.set(0, -0.82, 0.1);
  leftLeg.add(lFoot);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.4, 0.9, 0);
  group.add(rightLeg);

  const rFemur = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.75, 8), boneMat);
  rFemur.position.set(0, -0.35, 0);
  rightLeg.add(rFemur);

  const rFoot = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.12, 0.45), ironMat);
  rFoot.position.set(0, -0.82, 0.1);
  rightLeg.add(rFoot);

  return { group, leftArm, rightArm, leftLeg, rightLeg, eyeLight };
}

/**
 * Souls with wide emotional palette:
 * - Vengeful (Crimson/Fiery Orange)
 * - Sorrowful (Deep Sapphire/Weeping Blue)
 * - Frenzied (Electric Neon Magenta/Violet)
 * - Serene (Golden Radiance)
 */
export function createSoulModel(emotion: 'vengeful' | 'sorrowful' | 'frenzied' | 'serene'): {
  group: THREE.Group;
  shroud: THREE.Mesh;
  halo: THREE.PointLight;
} {
  const group = new THREE.Group();
  group.name = `Soul_${emotion}`;

  const shadow = createContactShadow(0.5);
  shadow.scale.set(0.8, 0.8, 0.8);
  group.add(shadow);

  let mainColor = 0xff3322;
  let emissiveColor = 0xcc2200;
  let lightColor = 0xff4422;

  if (emotion === 'sorrowful') {
    mainColor = 0x2288ff;
    emissiveColor = 0x1144aa;
    lightColor = 0x33aaff;
  } else if (emotion === 'frenzied') {
    mainColor = 0xcc22ff;
    emissiveColor = 0x8800cc;
    lightColor = 0xee44ff;
  } else if (emotion === 'serene') {
    mainColor = 0xffcc33;
    emissiveColor = 0xbb8800;
    lightColor = 0xffdd55;
  }

  const spectralMat = new THREE.MeshStandardMaterial({
    color: mainColor,
    emissive: emissiveColor,
    emissiveIntensity: 1.1,
    transparent: true,
    opacity: 0.75,
    roughness: 0.2,
  });

  const skullMat = new THREE.MeshStandardMaterial({
    color: 0xeeeedd,
    emissive: emissiveColor,
    emissiveIntensity: 0.35,
    roughness: 0.3,
  });

  const shroudGeo = new THREE.ConeGeometry(0.48, 1.4, 12, 1, true);
  shroudGeo.rotateX(Math.PI);
  const shroud = new THREE.Mesh(shroudGeo, spectralMat);
  shroud.position.set(0, 0.85, 0);
  group.add(shroud);

  const headGeo = new THREE.SphereGeometry(0.24, 8, 8);
  const head = new THREE.Mesh(headGeo, skullMat);
  head.position.set(0, 1.5, 0);
  group.add(head);

  // Soul wisps
  const armGeo = new THREE.CylinderGeometry(0.04, 0.12, 0.6, 6);
  armGeo.rotateZ(Math.PI / 4);
  const leftArm = new THREE.Mesh(armGeo, spectralMat);
  leftArm.position.set(-0.45, 1.25, 0.1);
  group.add(leftArm);

  const rightArm = new THREE.Mesh(armGeo, spectralMat);
  rightArm.position.set(0.45, 1.25, 0.1);
  rightArm.rotation.z = -Math.PI / 2;
  group.add(rightArm);

  // Serene halo ring crown
  if (emotion === 'serene') {
    const haloGeo = new THREE.TorusGeometry(0.3, 0.04, 6, 16);
    haloGeo.rotateX(Math.PI / 2);
    const haloMesh = new THREE.Mesh(haloGeo, spectralMat);
    haloMesh.position.set(0, 1.85, 0);
    group.add(haloMesh);
  }

  const halo = new THREE.PointLight(lightColor, 1.1, 4.0);
  halo.position.set(0, 1.5, 0);
  group.add(halo);

  return { group, shroud, halo };
}

/**
 * Spiders: Grave Spider (black/red) or Weaver Spider (toxic emerald / spinnerets)
 */
export function createSpiderModel(type: 'grave' | 'weaver' = 'grave'): {
  group: THREE.Group;
  legs: THREE.Group[];
  eyes: THREE.Mesh;
} {
  const group = new THREE.Group();
  group.name = `Spider_${type}`;

  const shadow = createContactShadow(0.65);
  group.add(shadow);

  const isWeaver = type === 'weaver';
  const bodyMat = new THREE.MeshStandardMaterial({
    color: isWeaver ? 0x1a3320 : 0x18151c,
    roughness: 0.45,
    metalness: 0.1,
  });

  const abdomenMat = new THREE.MeshStandardMaterial({
    color: isWeaver ? 0x228833 : 0x18151c,
    emissive: isWeaver ? 0x115522 : 0x000000,
    emissiveIntensity: isWeaver ? 0.4 : 0,
    roughness: 0.35,
  });

  const eyeColor = isWeaver ? 0x44ffaa : 0xff0044;
  const eyeMat = new THREE.MeshStandardMaterial({
    color: eyeColor,
    emissive: eyeColor,
    emissiveIntensity: 1.3,
  });

  const headGeo = new THREE.SphereGeometry(0.25, 8, 8);
  headGeo.scale(1, 0.7, 1.2);
  const headMesh = new THREE.Mesh(headGeo, bodyMat);
  headMesh.position.set(0, 0.35, 0.2);
  headMesh.castShadow = true;
  group.add(headMesh);

  const abdomenGeo = new THREE.SphereGeometry(0.44, 10, 10);
  abdomenGeo.scale(1, 0.85, 1.35);
  const abdomenMesh = new THREE.Mesh(abdomenGeo, abdomenMat);
  abdomenMesh.position.set(0, 0.45, -0.45);
  abdomenMesh.castShadow = true;
  group.add(abdomenMesh);

  // Spinneret nozzles on Weaver Spider
  if (isWeaver) {
    const spinGeo = new THREE.ConeGeometry(0.06, 0.18, 6);
    spinGeo.rotateX(-Math.PI / 2);
    const spinMesh = new THREE.Mesh(spinGeo, bodyMat);
    spinMesh.position.set(0, 0.45, -0.9);
    group.add(spinMesh);
  }

  const eyeCluster = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), eyeMat);
  eyeCluster.position.set(0, 0.45, 0.45);
  group.add(eyeCluster);

  const legs: THREE.Group[] = [];
  for (let i = 0; i < 4; i++) {
    const zOffset = (i - 1.5) * 0.18;
    const leftLegGroup = new THREE.Group();
    leftLegGroup.position.set(-0.25, 0.35, zOffset);
    const lFemur = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.03, 0.5, 6), bodyMat);
    lFemur.position.set(-0.25, 0.15, 0);
    lFemur.rotation.z = Math.PI / 3;
    leftLegGroup.add(lFemur);

    const lTibia = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.02, 0.55, 6), bodyMat);
    lTibia.position.set(-0.55, -0.15, 0);
    lTibia.rotation.z = -Math.PI / 4;
    leftLegGroup.add(lTibia);
    group.add(leftLegGroup);
    legs.push(leftLegGroup);

    const rightLegGroup = new THREE.Group();
    rightLegGroup.position.set(0.25, 0.35, zOffset);
    const rFemur = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.03, 0.5, 6), bodyMat);
    rFemur.position.set(0.25, 0.15, 0);
    rFemur.rotation.z = -Math.PI / 3;
    rightLegGroup.add(rFemur);

    const rTibia = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.02, 0.55, 6), bodyMat);
    rTibia.position.set(0.55, -0.15, 0);
    rTibia.rotation.z = Math.PI / 4;
    rightLegGroup.add(rTibia);
    group.add(rightLegGroup);
    legs.push(rightLegGroup);
  }

  return { group, legs, eyes: eyeCluster };
}

/**
 * Procedural Scorpion: Armored claws, segmented body, arched tail with stinger
 */
export function createScorpionModel(): {
  group: THREE.Group;
  tailGroup: THREE.Group;
  leftClaw: THREE.Group;
  rightClaw: THREE.Group;
} {
  const group = new THREE.Group();
  group.name = 'Scorpion';

  const shadow = createContactShadow(0.9);
  group.add(shadow);

  const chitinMat = new THREE.MeshStandardMaterial({
    color: 0x2b2216,
    roughness: 0.4,
    metalness: 0.3,
  });

  const venomMat = new THREE.MeshStandardMaterial({
    color: 0x33ff55,
    emissive: 0x22cc44,
    emissiveIntensity: 1.5,
  });

  // Flat armored mesosoma body
  const bodyGeo = new THREE.BoxGeometry(0.7, 0.25, 1.1);
  const bodyMesh = new THREE.Mesh(bodyGeo, chitinMat);
  bodyMesh.position.set(0, 0.3, 0);
  bodyMesh.castShadow = true;
  group.add(bodyMesh);

  // Articulated Pincer Claws
  const createClaw = (isLeft: boolean) => {
    const clawGroup = new THREE.Group();
    const side = isLeft ? -1 : 1;
    clawGroup.position.set(side * 0.45, 0.3, 0.4);

    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.5, 6), chitinMat);
    arm.rotation.z = side * Math.PI / 4;
    arm.position.set(side * 0.2, 0.1, 0.2);
    clawGroup.add(arm);

    const pincer = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.45, 6), chitinMat);
    pincer.rotation.x = -Math.PI / 3;
    pincer.position.set(side * 0.35, 0.15, 0.5);
    clawGroup.add(pincer);

    group.add(clawGroup);
    return clawGroup;
  };

  const leftClaw = createClaw(true);
  const rightClaw = createClaw(false);

  // Arched Stinger Tail
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.35, -0.55);
  for (let s = 0; s < 5; s++) {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.08 - s * 0.01, 0.09 - s * 0.01, 0.3, 6), chitinMat);
    seg.position.set(0, s * 0.22, -s * 0.15);
    seg.rotation.x = Math.PI / 4 + s * 0.15;
    tailGroup.add(seg);
  }

  // Venomous bulb & stinger needle
  const stingerBulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), venomMat);
  stingerBulb.position.set(0, 1.25, -0.3);
  tailGroup.add(stingerBulb);

  const needle = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.25, 6), chitinMat);
  needle.rotation.x = -Math.PI / 2;
  needle.position.set(0, 1.25, -0.15);
  tailGroup.add(needle);

  group.add(tailGroup);

  return { group, tailGroup, leftClaw, rightClaw };
}

/**
 * Glowworm: Bioluminescent subterranean larva (acts as a living beacon in Dark Abyss)
 */
export function createGlowwormModel(): {
  group: THREE.Group;
  light: THREE.PointLight;
  halo: THREE.Mesh;
  tailSegments: THREE.Mesh[];
} {
  const group = new THREE.Group();
  group.name = 'Glowworm';

  const shadow = createContactShadow(0.45);
  group.add(shadow);

  const wormMat = new THREE.MeshStandardMaterial({
    color: 0x1f382b,
    roughness: 0.5,
  });

  // fog: false ensures bioluminescence cuts through thick Dark Abyss fog
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0x66ffbb,
    emissive: 0x33ff99,
    emissiveIntensity: 3.4,
    roughness: 0.2,
    fog: false,
  });

  const tailSegments: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const rad = 0.18 - i * 0.02;
    const isTail = i >= 2;
    const seg = new THREE.Mesh(
      new THREE.SphereGeometry(rad, 8, 8),
      isTail ? glowMat : wormMat
    );
    seg.position.set(0, rad + 0.06, (i - 2) * 0.24);
    group.add(seg);
    if (isTail) tailSegments.push(seg);
  }

  // Additive outer bioluminescent aura so players can spot glowworms through darkness
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0x33ffaa,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.68, 12, 12), haloMat);
  halo.position.set(0, 0.28, 0.26);
  group.add(halo);

  // Strong local pool of teal light that illuminates nearby walls & floors for navigation
  const light = new THREE.PointLight(0x44ffaa, 4.2, 11.5, 1.4);
  light.position.set(0, 0.65, 0.25);
  group.add(light);

  return { group, light, halo, tailSegments };
}

/**
 * Diverse Skeleton Models: Swordsman, Archer, Mage, Juggernaut
 */
export function createSkeletonModel(type: 'swordsman' | 'archer' | 'mage' | 'juggernaut' = 'swordsman'): {
  group: THREE.Group;
  weapon: THREE.Mesh | THREE.Group;
} {
  const group = new THREE.Group();
  group.name = `Skeleton_${type}`;

  const isJuggernaut = type === 'juggernaut';
  const isMage = type === 'mage';
  const isArcher = type === 'archer';

  const scale = isJuggernaut ? 1.4 : 1.0;
  const shadow = createContactShadow(0.6 * scale);
  group.add(shadow);

  const boneMat = new THREE.MeshStandardMaterial({
    color: isMage ? 0x887799 : isJuggernaut ? 0xb5aa94 : 0xcdc5ab,
    roughness: 0.7,
    metalness: 0.05,
  });

  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x3d3540,
    roughness: 0.4,
    metalness: 0.8,
  });

  const purpleClothMat = new THREE.MeshStandardMaterial({
    color: 0x3b184d,
    emissive: 0x240e30,
    emissiveIntensity: 0.3,
    roughness: 0.85,
  });

  const magicOrbMat = new THREE.MeshStandardMaterial({
    color: 0xaa44ff,
    emissive: 0x8822ee,
    emissiveIntensity: 1.8,
  });

  // Skull
  const skullGeo = new THREE.SphereGeometry(0.22 * scale, 8, 8);
  const skull = new THREE.Mesh(skullGeo, boneMat);
  skull.position.set(0, 1.6 * scale, 0);
  skull.castShadow = true;
  group.add(skull);

  // Mage Hood / Cowl
  if (isMage) {
    const cowlGeo = new THREE.ConeGeometry(0.35, 0.8, 8);
    cowlGeo.rotateX(-0.2);
    const cowl = new THREE.Mesh(cowlGeo, purpleClothMat);
    cowl.position.set(0, 1.85, -0.05);
    group.add(cowl);
  }

  // Ribcage / Chest
  const ribGeo = new THREE.CylinderGeometry(0.24 * scale, 0.18 * scale, 0.5 * scale, 8);
  const ribMesh = new THREE.Mesh(ribGeo, isJuggernaut ? metalMat : isMage ? purpleClothMat : boneMat);
  ribMesh.position.set(0, 1.15 * scale, 0);
  ribMesh.castShadow = true;
  group.add(ribMesh);

  // Pelvis
  const pelvisGeo = new THREE.BoxGeometry(0.35 * scale, 0.15 * scale, 0.2 * scale);
  const pelvis = new THREE.Mesh(pelvisGeo, boneMat);
  pelvis.position.set(0, 0.8 * scale, 0);
  group.add(pelvis);

  // Legs
  const lLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * scale, 0.04 * scale, 0.75 * scale, 6), boneMat);
  lLeg.position.set(-0.15 * scale, 0.4 * scale, 0);
  lLeg.castShadow = true;
  group.add(lLeg);

  const rLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * scale, 0.04 * scale, 0.75 * scale, 6), boneMat);
  rLeg.position.set(0.15 * scale, 0.4 * scale, 0);
  rLeg.castShadow = true;
  group.add(rLeg);

  let weaponMesh: THREE.Mesh | THREE.Group;

  if (isArcher) {
    // Bone Recurve Bow
    const bowGroup = new THREE.Group();
    const bowCurve = new THREE.TorusGeometry(0.45, 0.03, 6, 12, Math.PI);
    bowCurve.rotateZ(Math.PI / 2);
    const bowWood = new THREE.Mesh(bowCurve, boneMat);
    bowGroup.add(bowWood);

    bowGroup.position.set(0.35, 1.2, 0.4);
    bowGroup.rotation.y = -Math.PI / 3;
    group.add(bowGroup);
    weaponMesh = bowGroup;
  } else if (isMage) {
    // Necromancer Bone Staff with glowing amethyst crystal
    const staffGroup = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.8, 6), boneMat);
    staffGroup.add(shaft);

    const orb = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18), magicOrbMat);
    orb.position.y = 1.0;
    staffGroup.add(orb);

    const staffLight = new THREE.PointLight(0xaa44ff, 1.2, 4);
    staffLight.position.y = 1.0;
    staffGroup.add(staffLight);

    staffGroup.position.set(0.4, 1.1, 0.3);
    group.add(staffGroup);
    weaponMesh = staffGroup;
  } else if (isJuggernaut) {
    // Colossal Two-Handed Spiked Greatclub
    const clubGeo = new THREE.CylinderGeometry(0.15, 0.06, 1.6, 8);
    const club = new THREE.Mesh(clubGeo, metalMat);
    club.position.set(0.45, 1.3, 0.3);
    club.rotation.x = Math.PI / 4;
    club.castShadow = true;
    group.add(club);
    weaponMesh = club;
  } else {
    // Swordsman: Ancient Rusted Gladius
    const bladeGeo = new THREE.BoxGeometry(0.08, 0.8, 0.02);
    const blade = new THREE.Mesh(bladeGeo, metalMat);
    blade.position.set(0.42, 1.25, 0.5);
    blade.rotation.x = Math.PI / 4;
    blade.castShadow = true;
    group.add(blade);
    weaponMesh = blade;
  }

  return { group, weapon: weaponMesh };
}

/**
 * Boss: The Ossuary Goliath
 */
export function createBossGoliathModel(): {
  group: THREE.Group;
  maceArm: THREE.Group;
  soulLight: THREE.PointLight;
} {
  const group = new THREE.Group();
  group.name = 'OssuaryGoliath';

  const shadow = createContactShadow(1.8);
  group.add(shadow);

  const darkBoneMat = new THREE.MeshStandardMaterial({
    color: 0x9e9581,
    roughness: 0.7,
    metalness: 0.1,
  });

  const soulCageMat = new THREE.MeshStandardMaterial({
    color: 0x44ffaa,
    emissive: 0x22cc77,
    emissiveIntensity: 1.2,
  });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.8, 1.0), darkBoneMat);
  torso.position.set(0, 2.4, 0);
  torso.castShadow = true;
  group.add(torso);

  const soulCore = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 8), soulCageMat);
  soulCore.position.set(0, 2.3, 0.35);
  group.add(soulCore);

  const soulLight = new THREE.PointLight(0x33ffaa, 2.0, 7.0);
  soulLight.position.set(0, 2.4, 0.6);
  group.add(soulLight);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 10), darkBoneMat);
  skull.position.set(0, 3.6, 0.2);
  skull.castShadow = true;
  group.add(skull);

  const hornGeo = new THREE.ConeGeometry(0.12, 0.8, 6);
  hornGeo.rotateZ(Math.PI / 3);
  const lHorn = new THREE.Mesh(hornGeo, darkBoneMat);
  lHorn.position.set(-0.6, 4.0, 0.2);
  group.add(lHorn);

  const rHorn = new THREE.Mesh(hornGeo, darkBoneMat);
  rHorn.position.set(0.6, 4.0, 0.2);
  rHorn.rotation.y = Math.PI;
  group.add(rHorn);

  const maceArm = new THREE.Group();
  maceArm.position.set(1.2, 2.6, 0);
  const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.22, 1.2, 8), darkBoneMat);
  upperArm.position.set(0, -0.6, 0);
  maceArm.add(upperArm);

  const maceHead = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55), darkBoneMat);
  maceHead.position.set(0, -1.5, 0.2);
  maceHead.castShadow = true;
  maceArm.add(maceHead);
  group.add(maceArm);

  const lArm = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 1.4, 8), darkBoneMat);
  lArm.position.set(-1.1, 2.0, 0);
  group.add(lArm);

  const lLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.35, 1.6, 8), darkBoneMat);
  lLeg.position.set(-0.55, 0.8, 0);
  lLeg.castShadow = true;
  group.add(lLeg);

  const rLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.35, 1.6, 8), darkBoneMat);
  rLeg.position.set(0.55, 0.8, 0);
  rLeg.castShadow = true;
  group.add(rLeg);

  return { group, maceArm, soulLight };
}

/**
 * Boss: Vampiric Dreadbat ("Vesper the Flayed Monarch")
 * Flying melee boss with flapping leathery bat wings and razor talons
 */
export function createBossDreadbatModel(): {
  group: THREE.Group;
  leftWing: THREE.Group;
  rightWing: THREE.Group;
} {
  const group = new THREE.Group();
  group.name = 'BossDreadbat';

  const shadow = createContactShadow(1.6);
  group.add(shadow);

  const batMat = new THREE.MeshStandardMaterial({
    color: 0x221a24,
    roughness: 0.6,
  });

  const wingMat = new THREE.MeshStandardMaterial({
    color: 0x471d2b,
    transparent: true,
    opacity: 0.85,
    roughness: 0.5,
    side: THREE.DoubleSide,
  });

  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xff0033,
    emissive: 0xdd0022,
    emissiveIntensity: 1.5,
  });

  // Torso
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.45, 0.9, 8, 8), batMat);
  body.position.set(0, 2.2, 0);
  group.add(body);

  // Gargoyle Bat Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 8), batMat);
  head.position.set(0, 2.8, 0.35);
  group.add(head);

  // Pointed Bat Ears
  const earGeo = new THREE.ConeGeometry(0.12, 0.45, 6);
  const lEar = new THREE.Mesh(earGeo, batMat);
  lEar.position.set(-0.25, 3.2, 0.3);
  lEar.rotation.z = -0.3;
  group.add(lEar);

  const rEar = new THREE.Mesh(earGeo, batMat);
  rEar.position.set(0.25, 3.2, 0.3);
  rEar.rotation.z = 0.3;
  group.add(rEar);

  // Glowing eyes
  const eyes = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), eyeMat);
  eyes.position.set(0, 2.9, 0.65);
  group.add(eyes);

  // Wings
  const createBatWing = (isLeft: boolean) => {
    const wingGroup = new THREE.Group();
    const side = isLeft ? -1 : 1;
    wingGroup.position.set(side * 0.4, 2.4, 0);

    const bone = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.05, 1.6, 6), batMat);
    bone.rotation.z = side * Math.PI / 3;
    bone.position.set(side * 0.7, 0.3, 0);
    wingGroup.add(bone);

    const wingPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.2), wingMat);
    wingPlane.position.set(side * 0.8, -0.3, 0);
    wingGroup.add(wingPlane);

    group.add(wingGroup);
    return wingGroup;
  };

  const leftWing = createBatWing(true);
  const rightWing = createBatWing(false);

  return { group, leftWing, rightWing };
}

/**
 * Boss: The Abyssal Olm ("Blind Sovereign of the Deep")
 * Subterranean blind amphibian that dives into ponds and summons water/magic torrents
 */
export function createBossOlmModel(): {
  group: THREE.Group;
  segments: THREE.Mesh[];
  gills: THREE.Group;
} {
  const group = new THREE.Group();
  group.name = 'BossOlm';

  const shadow = createContactShadow(1.8);
  group.add(shadow);

  // Pale pinkish-white subterranean skin
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xf5dcdc,
    roughness: 0.25,
    metalness: 0.05,
  });

  const gillMat = new THREE.MeshStandardMaterial({
    color: 0xee3355,
    emissive: 0xaa1133,
    emissiveIntensity: 0.6,
  });

  const segments: THREE.Mesh[] = [];
  const count = 10;
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const radius = (0.42 - t * 0.22) * (1 - Math.pow(t - 0.3, 2) * 0.6);
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.05, 0.45, 10), skinMat);
    seg.rotateZ(Math.PI / 2);
    seg.position.set(0, 0.4, (i - count / 2) * 0.42);
    seg.castShadow = true;
    group.add(seg);
    segments.push(seg);
  }

  // Eyeless snout head
  const headGeo = new THREE.ConeGeometry(0.38, 0.8, 8);
  headGeo.rotateX(-Math.PI / 2);
  const head = new THREE.Mesh(headGeo, skinMat);
  head.position.set(0, 0.4, -count * 0.22 - 0.3);
  group.add(head);

  // Frilled external red branchial gills
  const gills = new THREE.Group();
  gills.position.set(0, 0.4, -count * 0.22);
  for (let g = 0; g < 6; g++) {
    const side = g % 2 === 0 ? -1 : 1;
    const branch = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.35, 6), gillMat);
    branch.position.set(side * 0.35, 0.15 + (g * 0.08), 0);
    branch.rotation.z = side * Math.PI / 3;
    gills.add(branch);
  }
  group.add(gills);

  return { group, segments, gills };
}

/**
 * Boss: The Great Velvet Worm ("Peripatus the Ancient")
 * Really long multi-segmented white cave worm (14 segments)
 */
export function createBossVelvetWormModel(): {
  group: THREE.Group;
  segments: THREE.Mesh[];
} {
  const group = new THREE.Group();
  group.name = 'BossVelvetWorm';

  const shadow = createContactShadow(2.2);
  group.add(shadow);

  const velvetMat = new THREE.MeshStandardMaterial({
    color: 0xded8cc,
    roughness: 0.9,
    metalness: 0.0,
  });

  const papillaeMat = new THREE.MeshStandardMaterial({
    color: 0x55ccff,
    emissive: 0x2288cc,
    emissiveIntensity: 1.2,
  });

  const segments: THREE.Mesh[] = [];
  const count = 14;
  for (let i = 0; i < count; i++) {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.52, 0.55, 10), velvetMat);
    seg.rotateZ(Math.PI / 2);
    seg.position.set(0, 0.45, (i - count / 2) * 0.52);
    seg.castShadow = true;
    group.add(seg);
    segments.push(seg);

    // Conical slime nozzles at head
    if (i === 0) {
      const leftNozzle = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.35, 6), papillaeMat);
      leftNozzle.position.set(-0.35, 0.15, -0.25);
      leftNozzle.rotation.x = -Math.PI / 3;
      seg.add(leftNozzle);

      const rightNozzle = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.35, 6), papillaeMat);
      rightNozzle.position.set(0.35, 0.15, -0.25);
      rightNozzle.rotation.x = -Math.PI / 3;
      seg.add(rightNozzle);
    }
  }

  return { group, segments };
}

/**
 * Destructible Spider Web Mesh
 */
export function createSpiderWebMesh(radius: number = 2.0): THREE.Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(230, 240, 255, 0.65)';
  ctx.lineWidth = 2.5;

  // Radial spokes
  const spokes = 12;
  for (let i = 0; i < spokes; i++) {
    const angle = (i / spokes) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(128, 128);
    ctx.lineTo(128 + Math.cos(angle) * 120, 128 + Math.sin(angle) * 120);
    ctx.stroke();
  }

  // Spiral rings
  for (let r = 20; r <= 120; r += 20) {
    ctx.beginPath();
    for (let i = 0; i <= spokes; i++) {
      const angle = (i / spokes) * Math.PI * 2;
      const x = 128 + Math.cos(angle) * r;
      const y = 128 + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    transparent: true,
    opacity: 0.85,
    roughness: 0.4,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.03;
  return mesh;
}

/**
 * Ancient Sarcophagus Chest (Interactive Loot Box)
 */
export function createTreasureChest(): {
  group: THREE.Group;
  lid: THREE.Mesh;
} {
  const group = new THREE.Group();
  group.name = 'Chest';

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x2e2733,
    roughness: 0.75,
  });

  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x4a3f54,
    roughness: 0.35,
    metalness: 0.7,
  });

  const runeMat = new THREE.MeshStandardMaterial({
    color: 0xffaa33,
    emissive: 0xee7711,
    emissiveIntensity: 1.5,
  });

  // Base box
  const boxGeo = new THREE.BoxGeometry(1.2, 0.6, 0.8);
  const boxMesh = new THREE.Mesh(boxGeo, stoneMat);
  boxMesh.position.y = 0.3;
  boxMesh.castShadow = true;
  group.add(boxMesh);

  // Banding straps
  const strap1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.62, 0.82), ironMat);
  strap1.position.set(-0.35, 0.3, 0);
  group.add(strap1);

  const strap2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.62, 0.82), ironMat);
  strap2.position.set(0.35, 0.3, 0);
  group.add(strap2);

  // Hinged Lid
  const lidGeo = new THREE.CylinderGeometry(0.42, 0.42, 1.22, 12, 1, false, 0, Math.PI);
  lidGeo.rotateZ(Math.PI / 2);
  const lid = new THREE.Mesh(lidGeo, stoneMat);
  lid.position.set(0, 0.6, 0);
  lid.castShadow = true;
  group.add(lid);

  // Glowing rune lock
  const lock = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.08), runeMat);
  lock.position.set(0, 0.45, 0.42);
  group.add(lock);

  return { group, lid };
}

/**
 * Environmental Water Puddle (For Leaking / Flooded Rooms)
 */
export function createPuddleMesh(w: number = 4, d: number = 4): THREE.Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 60);
  grad.addColorStop(0, 'rgba(40, 160, 220, 0.7)');
  grad.addColorStop(0.7, 'rgba(20, 80, 140, 0.4)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(64, 64, 60, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  const geo = new THREE.PlaneGeometry(w, d);
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    transparent: true,
    opacity: 0.8,
    roughness: 0.05,
    metalness: 0.2,
    depthWrite: false,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.025;
  return mesh;
}

/**
 * Fungal Mushroom Cluster (For Fungal Bloom Rooms)
 */
export function createMushroomCluster(): THREE.Group {
  const group = new THREE.Group();

  const stemMat = new THREE.MeshStandardMaterial({
    color: 0xddddcc,
    roughness: 0.6,
  });

  const capColors = [0x33ffee, 0xaa44ff, 0xffaa22];
  for (let i = 0; i < 4; i++) {
    const color = capColors[i % capColors.length];
    const capMat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 1.2,
    });

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.4 + i * 0.1, 6), stemMat);
    stem.position.set((Math.random() - 0.5) * 0.4, 0.2, (Math.random() - 0.5) * 0.4);
    group.add(stem);

    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.15 + i * 0.04, 8, 8, 0, Math.PI * 2, 0, Math.PI / 2), capMat);
    cap.position.copy(stem.position);
    cap.position.y += 0.2 + i * 0.05;
    group.add(cap);
  }

  return group;
}

/**
 * Architectural Pillars
 */
export function createPillar(): THREE.Group {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0x221e26,
    roughness: 0.85,
    metalness: 0.05,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.4, 1.2), mat);
  base.position.y = 0.2;
  group.add(base);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 4.0, 10), mat);
  shaft.position.y = 2.4;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  group.add(shaft);

  const capital = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.4, 1.2), mat);
  capital.position.y = 4.4;
  group.add(capital);

  return group;
}

/**
 * Wall Sconce with animated torch flame
 */
export function createTorchSconce(): {
  group: THREE.Group;
  light: THREE.PointLight;
  flameMesh: THREE.Mesh;
} {
  const group = new THREE.Group();
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x26232b,
    roughness: 0.4,
    metalness: 0.8,
  });

  const bracket = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 6), ironMat);
  bracket.rotation.x = Math.PI / 4;
  group.add(bracket);

  const flameMat = new THREE.MeshStandardMaterial({
    color: 0xffaa22,
    emissive: 0xff5500,
    emissiveIntensity: 2.0,
  });
  const flameGeo = new THREE.ConeGeometry(0.12, 0.35, 6);
  const flameMesh = new THREE.Mesh(flameGeo, flameMat);
  flameMesh.position.set(0, 0.35, 0.22);
  group.add(flameMesh);

  const light = new THREE.PointLight(0xff7722, 1.5, 6.0);
  light.position.set(0, 0.45, 0.3);
  group.add(light);

  return { group, light, flameMesh };
}

/**
 * Elite Tier Enemy Crown / Aura Ring (attached to bigger, buffer Elite variants)
 */
export function createEliteAuraMesh(): {
  group: THREE.Group;
  ring: THREE.Mesh;
  pips: THREE.Mesh[];
} {
  const group = new THREE.Group();
  group.name = 'EliteAura';

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xffaa22,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    fog: false,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.65, 0.86, 20), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  group.add(ring);

  const pipMat = new THREE.MeshStandardMaterial({
    color: 0xff3344,
    emissive: 0xff6600,
    emissiveIntensity: 2.2,
    fog: false,
  });

  const pips: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2;
    const pip = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), pipMat);
    pip.position.set(Math.cos(angle) * 0.82, 1.55, Math.sin(angle) * 0.82);
    group.add(pip);
    pips.push(pip);
  }

  return { group, ring, pips };
}

/**
 * Environmental Hazard 1: Acid Spore Vent
 */
export function createAcidVentHazardMesh(radius: number = 1.65): {
  group: THREE.Group;
  telegraphRing: THREE.Mesh;
  plume: THREE.Mesh;
} {
  const group = new THREE.Group();
  group.name = 'Hazard_AcidVent';

  const rimMat = new THREE.MeshStandardMaterial({
    color: 0x262922,
    roughness: 0.9,
  });
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.65, radius * 0.82, 0.18, 12), rimMat);
  rim.position.y = 0.09;
  group.add(rim);

  const poolMat = new THREE.MeshStandardMaterial({
    color: 0x44ff44,
    emissive: 0x1fcc33,
    emissiveIntensity: 1.3,
    roughness: 0.25,
  });
  const pool = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.52, radius * 0.52, 0.2, 12), poolMat);
  pool.position.y = 0.1;
  group.add(pool);

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x77ff44,
    transparent: true,
    opacity: 0.35,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const telegraphRing = new THREE.Mesh(new THREE.RingGeometry(radius * 0.85, radius, 24), ringMat);
  telegraphRing.rotation.x = -Math.PI / 2;
  telegraphRing.position.y = 0.04;
  group.add(telegraphRing);

  const plumeMat = new THREE.MeshBasicMaterial({
    color: 0x55ff55,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const plume = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.8, radius * 0.35, 2.2, 12), plumeMat);
  plume.position.y = 1.1;
  group.add(plume);

  return { group, telegraphRing, plume };
}

/**
 * Environmental Hazard 2: Retractable Bone Spike Plate
 */
export function createBoneSpikesHazardMesh(radius: number = 1.65): {
  group: THREE.Group;
  telegraphRing: THREE.Mesh;
  spikesGroup: THREE.Group;
} {
  const group = new THREE.Group();
  group.name = 'Hazard_BoneSpikes';

  const plateMat = new THREE.MeshStandardMaterial({
    color: 0x2d262b,
    roughness: 0.75,
    metalness: 0.4,
  });
  const plate = new THREE.Mesh(new THREE.BoxGeometry(radius * 1.45, 0.08, radius * 1.45), plateMat);
  plate.position.y = 0.04;
  group.add(plate);

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xef4444,
    transparent: true,
    opacity: 0.35,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const telegraphRing = new THREE.Mesh(new THREE.RingGeometry(radius * 0.82, radius, 4), ringMat);
  telegraphRing.rotation.x = -Math.PI / 2;
  telegraphRing.rotation.z = Math.PI / 4;
  telegraphRing.position.y = 0.05;
  group.add(telegraphRing);

  const spikesGroup = new THREE.Group();
  const boneMat = new THREE.MeshStandardMaterial({
    color: 0xe7dec8,
    roughness: 0.5,
  });
  const offsets = [
    [-0.5, -0.5], [0.5, -0.5], [0, 0], [-0.5, 0.5], [0.5, 0.5],
    [0, -0.7], [0, 0.7], [-0.7, 0], [0.7, 0],
  ];
  for (const [ox, oz] of offsets) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.35, 6), boneMat);
    spike.position.set(ox, -0.4, oz);
    spikesGroup.add(spike);
  }
  group.add(spikesGroup);

  return { group, telegraphRing, spikesGroup };
}

/**
 * Environmental Hazard 3: Destructible Necrotic Sigil Rune
 */
export function createNecroticRuneHazardMesh(radius: number = 1.9): {
  group: THREE.Group;
  telegraphRing: THREE.Mesh;
  crystal: THREE.Mesh;
} {
  const group = new THREE.Group();
  group.name = 'Hazard_NecroticRune';

  const runeMat = new THREE.MeshBasicMaterial({
    color: 0xa855f7,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide,
    depthWrite: false,
    fog: false,
  });
  const telegraphRing = new THREE.Mesh(new THREE.RingGeometry(radius * 0.78, radius, 6), runeMat);
  telegraphRing.rotation.x = -Math.PI / 2;
  telegraphRing.position.y = 0.04;
  group.add(telegraphRing);

  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: 0x7e22ce,
    emissiveIntensity: 2.1,
    roughness: 0.2,
    fog: false,
  });
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), crystalMat);
  crystal.position.y = 0.85;
  group.add(crystal);

  return { group, telegraphRing, crystal };
}

