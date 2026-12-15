import * as THREE from 'three';
import {
  DishSpec,
  IngredientId,
  MonsterHoverHint,
  MonsterId,
  MonsterReactionType,
  PotionId,
} from '../types/game';

function mat(
  color: number,
  opts: {
    roughness?: number;
    metalness?: number;
    emissive?: number;
    emissiveIntensity?: number;
    transparent?: boolean;
    opacity?: number;
    flatShading?: boolean;
    map?: THREE.Texture;
  } = {},
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.65,
    metalness: opts.metalness ?? 0.05,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
    flatShading: opts.flatShading ?? true,
    map: opts.map,
  });
}

function createCheckeredBibTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const step = 16;
  for (let y = 0; y < 128; y += step) {
    for (let x = 0; x < 128; x += step) {
      const even = ((x / step) + (y / step)) % 2 === 0;
      ctx.fillStyle = even ? '#f8fafc' : '#ef4444';
      ctx.fillRect(x, y, step, step);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBatteryTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 128, 44);
  // Lightning bolt graphic (zero text!)
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.moveTo(68, 52);
  ctx.lineTo(48, 84);
  ctx.lineTo(64, 84);
  ctx.lineTo(56, 114);
  ctx.lineTo(82, 76);
  ctx.lineTo(66, 76);
  ctx.closePath();
  ctx.fill();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

let cachedBibTex: THREE.CanvasTexture | null = null;
let cachedBatteryTex: THREE.CanvasTexture | null = null;

function getBibTexture() {
  if (!cachedBibTex) cachedBibTex = createCheckeredBibTexture();
  return cachedBibTex;
}

function getBatteryTexture() {
  if (!cachedBatteryTex) cachedBatteryTex = createBatteryTexture();
  return cachedBatteryTex;
}

// ============================================================================
// 8 ZERO-TEXT LOW-POLY INGREDIENTS
// ============================================================================
export function createIngredientMesh(id: IngredientId, scale = 1): THREE.Group {
  const group = new THREE.Group();
  group.name = `ingredient_${id}`;

  switch (id) {
    case 'tentacle_fruit': {
      // Glowing cyan bulb with curling tentacles
      const bulb = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.2, 0),
        mat(0x0ea5e9, { roughness: 0.35, emissive: 0x0284c7, emissiveIntensity: 0.45 }),
      );
      bulb.position.y = 0.2;
      bulb.scale.set(1, 1.15, 1);
      group.add(bulb);

      const spotMat = mat(0x67e8f9, { roughness: 0.2, emissive: 0x22d3ee, emissiveIntensity: 0.85 });
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(Math.cos(ang) * 0.08, 0.35, Math.sin(ang) * 0.08),
          new THREE.Vector3(Math.cos(ang) * 0.2, 0.5, Math.sin(ang) * 0.2),
          new THREE.Vector3(Math.cos(ang + 0.4) * 0.28, 0.44, Math.sin(ang + 0.4) * 0.28),
        ]);
        const tentacle = new THREE.Mesh(new THREE.TubeGeometry(curve, 6, 0.032, 5, false), spotMat);
        group.add(tentacle);

        const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), spotMat);
        tip.position.set(Math.cos(ang + 0.4) * 0.28, 0.44, Math.sin(ang + 0.4) * 0.28);
        group.add(tip);
      }
      break;
    }

    case 'crystal_mushroom': {
      const stemMat = mat(0xe9d5ff, { roughness: 0.78 });
      const capMat = mat(0xa855f7, {
        roughness: 0.22,
        metalness: 0.15,
        emissive: 0x7e22ce,
        emissiveIntensity: 0.4,
      });
      const configs = [
        { x: 0, z: 0, h: 0.28, r: 0.17 },
        { x: -0.14, z: 0.09, h: 0.2, r: 0.11 },
        { x: 0.14, z: 0.06, h: 0.22, r: 0.12 },
      ];
      configs.forEach((c) => {
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, c.h, 6), stemMat);
        stem.position.set(c.x, c.h * 0.5, c.z);
        group.add(stem);

        const cap = new THREE.Mesh(new THREE.ConeGeometry(c.r, c.r * 1.45, 6), capMat);
        cap.position.set(c.x, c.h + c.r * 0.5, c.z);
        group.add(cap);
      });
      break;
    }

    case 'jelly_eyeball': {
      // Cluster of 3 glossy eyeballs in translucent lime jelly
      const jellyBase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.27, 0.12, 8),
        mat(0x84cc16, { roughness: 0.18, transparent: true, opacity: 0.78, emissive: 0x4d7c0f, emissiveIntensity: 0.2 }),
      );
      jellyBase.position.y = 0.06;
      group.add(jellyBase);

      const scleraMat = mat(0xf8fafc, { roughness: 0.2, metalness: 0.05 });
      const irisMat = mat(0x22c55e, { roughness: 0.25, emissive: 0x16a34a, emissiveIntensity: 0.35 });
      const pupilMat = mat(0x0f172a, { roughness: 0.1 });

      const offsets = [
        { x: -0.1, y: 0.17, z: 0.07, rx: -0.3, ry: -0.2 },
        { x: 0.1, y: 0.17, z: 0.07, rx: -0.3, ry: 0.2 },
        { x: 0, y: 0.23, z: -0.07, rx: -0.45, ry: 0 },
      ];
      offsets.forEach((o) => {
        const eye = new THREE.Group();
        const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.105, 1), scleraMat);
        const iris = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 8), irisMat);
        iris.rotation.x = Math.PI / 2;
        iris.position.z = 0.092;
        const pupil = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.035, 6), pupilMat);
        pupil.rotation.x = Math.PI / 2;
        pupil.position.z = 0.096;
        eye.add(ball, iris, pupil);
        eye.position.set(o.x, o.y, o.z);
        eye.rotation.set(o.rx, o.ry, 0);
        group.add(eye);
      });
      break;
    }

    case 'toothpaste': {
      // Squeezed cyan tube + swirly mint paste mound (zero text)
      const pasteMat = mat(0x2dd4bf, { roughness: 0.3, emissive: 0x0d9488, emissiveIntensity: 0.25 });
      const swirl1 = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.05, 6, 10), pasteMat);
      swirl1.rotation.x = Math.PI / 2;
      swirl1.position.set(0, 0.06, 0.06);
      group.add(swirl1);

      const swirl2 = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.13, 7), pasteMat);
      swirl2.position.set(0, 0.14, 0.06);
      group.add(swirl2);

      const tube = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085, 0.12, 0.34, 6),
        mat(0x06b6d4, { roughness: 0.4, metalness: 0.15 }),
      );
      tube.rotation.set(0.6, 0.2, -0.75);
      tube.position.set(-0.08, 0.24, -0.04);
      group.add(tube);

      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.038, 0.045, 0.07, 6),
        mat(0xf8fafc, { roughness: 0.5 }),
      );
      cap.rotation.copy(tube.rotation);
      cap.position.set(0.06, 0.14, 0.02);
      group.add(cap);
      break;
    }

    case 'devil_fruit': {
      // Red-orange faceted fruit with gold spiral crest & twin horns
      const body = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.2, 0),
        mat(0xef4444, { roughness: 0.45, emissive: 0x991b1b, emissiveIntensity: 0.25 }),
      );
      body.position.y = 0.2;
      body.scale.set(1, 1.1, 1);
      group.add(body);

      const hornMat = mat(0xfacc15, { roughness: 0.3, metalness: 0.2, emissive: 0xd97706, emissiveIntensity: 0.2 });
      [-1, 1].forEach((dir) => {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.18, 5), hornMat);
        horn.position.set(dir * 0.12, 0.38, 0);
        horn.rotation.z = -dir * 0.45;
        group.add(horn);
      });

      const swirl = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.022, 5, 10, Math.PI * 1.5), hornMat);
      swirl.position.set(0, 0.2, 0.18);
      group.add(swirl);

      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.035, 0.1, 5),
        mat(0x22c55e, { roughness: 0.65 }),
      );
      stem.position.y = 0.41;
      group.add(stem);
      break;
    }

    case 'worm_can': {
      // Pile of pink wriggling low-poly worms
      const wormMat = mat(0xfb7185, { roughness: 0.38, emissive: 0xbe123c, emissiveIntensity: 0.15 });
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const r = 0.1;
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(Math.cos(ang) * r, 0.06, Math.sin(ang) * r),
          new THREE.Vector3(Math.cos(ang + 0.8) * 0.15, 0.18 + (i % 2) * 0.07, Math.sin(ang + 0.8) * 0.15),
          new THREE.Vector3(Math.cos(ang + 1.6) * 0.06, 0.11, Math.sin(ang + 1.6) * 0.06),
        ]);
        const worm = new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.036, 5, false), wormMat);
        group.add(worm);
      }
      break;
    }

    case 'flame_chili': {
      // Fiery red chilies with angry eyes & stems
      const chiliMat = mat(0xef4444, { roughness: 0.32, emissive: 0xdc2626, emissiveIntensity: 0.35 });
      const stemMat = mat(0x16a34a, { roughness: 0.7 });
      const eyeMat = mat(0xfef08a, { roughness: 0.2, emissive: 0xfacc15, emissiveIntensity: 0.7 });

      const positions = [
        { x: -0.09, y: 0.17, z: 0.04, rz: 0.25 },
        { x: 0.09, y: 0.18, z: -0.04, rz: -0.3 },
        { x: 0, y: 0.24, z: 0.09, rz: 0.08 },
      ];
      positions.forEach((p) => {
        const podGroup = new THREE.Group();
        const pod = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.28, 6), chiliMat);
        pod.rotation.x = Math.PI;
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.025, 0.08, 5), stemMat);
        stem.position.y = 0.16;
        const e1 = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.018, 0.02), eyeMat);
        e1.position.set(-0.028, 0.04, 0.062);
        e1.rotation.z = -0.3;
        const e2 = e1.clone();
        e2.position.x = 0.028;
        e2.rotation.z = 0.3;
        podGroup.add(pod, stem, e1, e2);
        podGroup.position.set(p.x, p.y, p.z);
        podGroup.rotation.z = p.rz;
        group.add(podGroup);
      });
      break;
    }

    case 'aa_battery': {
      // Cluster of 3 AA batteries with lightning texture & copper tips
      const bodyMat = mat(0xffffff, {
        roughness: 0.3,
        metalness: 0.55,
        map: getBatteryTexture(),
      });
      const tipMat = mat(0xfbbf24, { roughness: 0.2, metalness: 0.85 });

      const coords = [
        { x: -0.11, z: 0.05, r: 0.1 },
        { x: 0.11, z: 0.05, r: -0.15 },
        { x: 0, z: -0.1, r: 0.05 },
      ];
      coords.forEach((c) => {
        const cell = new THREE.Group();
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.28, 8), bodyMat);
        cyl.position.y = 0.14;
        const nub = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.035, 8), tipMat);
        nub.position.y = 0.295;
        cell.add(cyl, nub);
        cell.position.set(c.x, 0, c.z);
        cell.rotation.z = c.r;
        group.add(cell);
      });
      break;
    }
  }

  group.scale.setScalar(scale);
  group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  return group;
}

// ============================================================================
// ARTICULATED MONSTER CUSTOMERS (3-12+ part groups with reaction animations)
// ============================================================================
export interface MonsterRig {
  group: THREE.Group;
  head: THREE.Group;
  eyes: THREE.Object3D[];
  eyeShines: THREE.Object3D[];
  mouth: THREE.Object3D;
  droolGroup: THREE.Group;
  coverHands: THREE.Group;
  arms: THREE.Object3D[];
  accessory: THREE.Object3D;
  fxGroup: THREE.Group;
  baseMaterials: Map<THREE.Mesh, THREE.Material>;
  petrifyMat: THREE.MeshStandardMaterial;
  reaction: MonsterReactionType | 'idle' | 'eating';
  reactionTimer: number;
  hoverHint: MonsterHoverHint;
}

export function createMonsterRig(id: MonsterId): MonsterRig {
  const group = new THREE.Group();
  const head = new THREE.Group();
  const eyes: THREE.Object3D[] = [];
  const eyeShines: THREE.Object3D[] = [];
  const arms: THREE.Object3D[] = [];
  const fxGroup = new THREE.Group();
  fxGroup.position.set(0, 1.35, 0.55);
  group.add(fxGroup);

  const baseMaterials = new Map<THREE.Mesh, THREE.Material>();
  const petrifyMat = mat(0x94a3b8, { roughness: 0.9, metalness: 0.05 });

  let mouth: THREE.Object3D = new THREE.Group();
  let accessory: THREE.Object3D = new THREE.Group();

  if (id === 'octopus_chef') {
    const skinMat = mat(0x22c55e, { roughness: 0.55 });
    const bellyMat = mat(0x86efac, { roughness: 0.65 });
    const hatMat = mat(0xf8fafc, { roughness: 0.82 });
    const eyeWhite = mat(0xfef9c3, { roughness: 0.25 });
    const pupilMat = mat(0x111827, { roughness: 0.1 });

    // Body / head dome
    const dome = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 1), skinMat);
    dome.position.y = 0.85;
    dome.scale.set(1, 1.15, 0.95);
    head.add(dome);

    // Tall chef hat
    const hatGroup = new THREE.Group();
    const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.34, 0.22, 8), hatMat);
    const hatPuff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), hatMat);
    hatPuff.position.y = 0.24;
    hatPuff.scale.set(1, 0.85, 1);
    hatGroup.add(hatBand, hatPuff);
    hatGroup.position.set(0, 1.56, -0.05);
    hatGroup.rotation.z = -0.1;
    head.add(hatGroup);
    accessory = hatGroup;

    // Expressive eyes
    [-0.24, 0.24].forEach((ex) => {
      const eWrap = new THREE.Group();
      const white = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.12, 8), eyeWhite);
      white.rotation.x = Math.PI / 2;
      const pupil = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.14, 8), pupilMat);
      pupil.rotation.x = Math.PI / 2;
      pupil.position.z = 0.015;
      eWrap.add(white, pupil);
      eWrap.position.set(ex, 0.85, 0.54);
      head.add(eWrap);
      eyes.push(eWrap);
    });

    // Cute open mouth
    mouth = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.1), mat(0x1e293b, { roughness: 0.4 }));
    mouth.position.set(0, 0.62, 0.56);
    head.add(mouth);

    group.add(head);

    // 6 curling low-poly tentacles resting on counter
    for (let i = 0; i < 6; i++) {
      const side = i < 3 ? -1 : 1;
      const idx = i % 3;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.25, 0.35, 0.1),
        new THREE.Vector3(side * (0.45 + idx * 0.16), 0.18, 0.32 + idx * 0.08),
        new THREE.Vector3(side * (0.62 + idx * 0.18), 0.08, 0.55 - idx * 0.1),
      ]);
      const tent = new THREE.Mesh(new THREE.TubeGeometry(curve, 7, 0.11 - idx * 0.015, 6, false), skinMat);
      const suction = new THREE.Mesh(new THREE.SphereGeometry(0.06, 5, 5), bellyMat);
      suction.position.set(side * (0.62 + idx * 0.18), 0.08, 0.55 - idx * 0.1);
      const armWrap = new THREE.Group();
      armWrap.add(tent, suction);
      group.add(armWrap);
      arms.push(armWrap);
    }

    // Fork held in right tentacle!
    const forkGroup = new THREE.Group();
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.55, 6), mat(0xcbd5e1, { metalness: 0.85, roughness: 0.2 }));
    const headFork = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.03), mat(0xcbd5e1, { metalness: 0.85, roughness: 0.2 }));
    headFork.position.y = 0.3;
    forkGroup.add(handle, headFork);
    forkGroup.position.set(0.75, 0.55, 0.5);
    forkGroup.rotation.z = -0.35;
    group.add(forkGroup);
    arms.push(forkGroup);
  } else if (id === 'purple_fuzz') {
    const furMat = mat(0x9333ea, { roughness: 0.72 });
    const hornMat = mat(0xe2e8f0, { roughness: 0.35 });
    const bibMat = mat(0xffffff, { roughness: 0.85, map: getBibTexture() });
    const eyeWhite = mat(0xfef9c3, { roughness: 0.2 });
    const pupilMat = mat(0x0f172a, { roughness: 0.1 });

    // Chunky round body
    const body = new THREE.Mesh(new THREE.DodecahedronGeometry(0.78, 1), furMat);
    body.position.y = 0.75;
    body.scale.set(1.12, 0.98, 0.95);
    head.add(body);

    // Checkered bib
    const bib = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.58, 0.45, 7, 1, false, -0.7, 1.4), bibMat);
    bib.position.set(0, 0.32, 0.26);
    head.add(bib);

    // Horns & antennae ears
    [-1, 1].forEach((dir) => {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.3, 5), hornMat);
      horn.position.set(dir * 0.42, 1.38, 0.05);
      horn.rotation.z = -dir * 0.3;
      head.add(horn);

      const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.28, 6), furMat);
      ear.position.set(dir * 0.7, 1.05, 0);
      ear.rotation.z = -dir * 0.8;
      head.add(ear);
    });
    const centerHorn = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 5), hornMat);
    centerHorn.position.set(0, 1.5, 0.05);
    head.add(centerHorn);
    accessory = centerHorn;

    // 3 Eyes!
    const eyePos = [
      { x: -0.26, y: 0.88, z: 0.66, s: 1 },
      { x: 0.26, y: 0.88, z: 0.66, s: 1 },
      { x: 0, y: 1.13, z: 0.62, s: 0.92 },
    ];
    eyePos.forEach((ep) => {
      const eWrap = new THREE.Group();
      const white = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13 * ep.s, 1), eyeWhite);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.065 * ep.s, 6, 6), pupilMat);
      pupil.position.z = 0.09 * ep.s;
      eWrap.add(white, pupil);
      eWrap.position.set(ep.x, ep.y, ep.z);
      head.add(eWrap);
      eyes.push(eWrap);
    });

    // Wide toothy mouth with pink tongue
    const mouthWrap = new THREE.Group();
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.22, 0.14), mat(0x3b0764, { roughness: 0.4 }));
    const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.16), mat(0xfb7185, { roughness: 0.35 }));
    tongue.position.set(0.12, -0.09, 0.06);
    tongue.rotation.x = 0.35;
    [-0.18, 0.18].forEach((tx) => {
      const fang = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.11, 4), hornMat);
      fang.position.set(tx, -0.05, 0.07);
      mouthWrap.add(fang);
    });
    mouthWrap.add(jaw, tongue);
    mouthWrap.position.set(0, 0.56, 0.68);
    head.add(mouthWrap);
    mouth = mouthWrap;
    group.add(head);

    // Two chunky arms resting on bar
    [-1, 1].forEach((dir) => {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.55, 6), furMat);
      arm.position.set(dir * 0.72, 0.3, 0.35);
      arm.rotation.set(0.85, 0, -dir * 0.4);
      group.add(arm);
      arms.push(arm);
    });
  } else {
    // Treant (古木樹精)
    const barkMat = mat(0x7c4a2d, { roughness: 0.88 });
    const innerBarkMat = mat(0x4a2a18, { roughness: 0.92 });
    const leafMat = mat(0x4ade80, { roughness: 0.65 });
    const glowEyeMat = mat(0xfef08a, {
      roughness: 0.15,
      emissive: 0xfacc15,
      emissiveIntensity: 1.4,
    });

    // Faceted stump trunk
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.74, 1.35, 8), barkMat);
    trunk.position.y = 0.68;
    head.add(trunk);

    const topHollow = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.12, 8), innerBarkMat);
    topHollow.position.y = 1.32;
    head.add(topHollow);

    // Branch horns + leaves
    const branchGroup = new THREE.Group();
    [-1, 1].forEach((dir) => {
      const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 0.55, 5), barkMat);
      branch.position.set(dir * 0.52, 1.48, 0);
      branch.rotation.z = -dir * 0.55;
      branchGroup.add(branch);

      const leaf1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), leafMat);
      leaf1.scale.set(1.3, 0.5, 0.9);
      leaf1.position.set(dir * 0.72, 1.72, 0.05);
      branchGroup.add(leaf1);

      const leaf2 = leaf1.clone();
      leaf2.position.set(dir * 0.48, 1.78, -0.08);
      branchGroup.add(leaf2);
    });
    head.add(branchGroup);
    accessory = branchGroup;

    // Glowing amber eyes
    [-0.22, 0.22].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), glowEyeMat);
      eye.position.set(ex, 0.78, 0.57);
      eye.scale.set(1.1, 0.85, 0.5);
      head.add(eye);
      eyes.push(eye);
    });

    // Jagged carved mouth
    mouth = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.12), innerBarkMat);
    mouth.position.set(0, 0.48, 0.58);
    head.add(mouth);
    group.add(head);

    // Wooden branch arms
    [-1, 1].forEach((dir) => {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.65, 5), barkMat);
      arm.position.set(dir * 0.68, 0.35, 0.32);
      arm.rotation.set(0.85, 0, -dir * 0.45);
      group.add(arm);
      arms.push(arm);
    });
  }

  // Expressive hover-hint props: eye sparkles, drool, and mouth-covering hands
  const shineMat = mat(0xfef08a, {
    roughness: 0.15,
    emissive: 0xfacc15,
    emissiveIntensity: 1.4,
  });
  eyes.forEach((eyeObj) => {
    const star = new THREE.Group();
    const sA = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), shineMat);
    sA.scale.set(1.5, 0.35, 0.35);
    const sB = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), shineMat);
    sB.scale.set(0.35, 1.5, 0.35);
    star.add(sA, sB);
    star.position.set(0, 0, 0.12);
    star.visible = false;
    eyeObj.add(star);
    eyeShines.push(star);
  });

  const droolGroup = new THREE.Group();
  const droolMat = mat(0x67e8f9, {
    roughness: 0.12,
    transparent: true,
    opacity: 0.88,
    emissive: 0x22d3ee,
    emissiveIntensity: 0.45,
  });
  const droolStrand = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.16, 6), droolMat);
  droolStrand.position.y = -0.06;
  const droolDrop = new THREE.Mesh(new THREE.DodecahedronGeometry(0.055, 0), droolMat);
  droolDrop.position.y = -0.16;
  droolGroup.add(droolStrand, droolDrop);
  droolGroup.position.set(
    mouth.position.x + 0.11,
    mouth.position.y - 0.04,
    mouth.position.z + 0.09,
  );
  droolGroup.visible = false;
  head.add(droolGroup);

  const coverHands = new THREE.Group();
  const handColor = id === 'octopus_chef' ? 0x22c55e : id === 'purple_fuzz' ? 0x9333ea : 0x7c4a2d;
  const handMat = mat(handColor, { roughness: 0.68 });
  [-1, 1].forEach((dir) => {
    const paw = new THREE.Mesh(new THREE.DodecahedronGeometry(0.115, 0), handMat);
    paw.scale.set(1.15, 0.88, 0.65);
    paw.position.set(dir * 0.1, 0, 0);
    paw.rotation.z = dir * 0.35;
    coverHands.add(paw);
  });
  coverHands.position.set(0, mouth.position.y + 0.02, mouth.position.z + 0.14);
  coverHands.visible = false;
  head.add(coverHands);

  group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      m.castShadow = true;
      m.receiveShadow = true;
      baseMaterials.set(m, m.material as THREE.Material);
    }
  });

  return {
    group,
    head,
    eyes,
    eyeShines,
    mouth,
    droolGroup,
    coverHands,
    arms,
    accessory,
    fxGroup,
    baseMaterials,
    petrifyMat,
    reaction: 'idle',
    reactionTimer: 0,
    hoverHint: 'none',
  };
}

export function triggerMonsterReaction(rig: MonsterRig, reaction: MonsterReactionType) {
  rig.reaction = reaction;
  rig.reactionTimer = 0;

  // Clear previous reaction props
  while (rig.fxGroup.children.length > 0) {
    rig.fxGroup.remove(rig.fxGroup.children[0]);
  }

  // Restore base materials in case petrify was active
  rig.baseMaterials.forEach((origMat, mesh) => {
    mesh.material = origMat;
  });

  if (reaction === 'love') {
    // Floating 3D hearts
    const heartMat = mat(0xf43f5e, { roughness: 0.25, emissive: 0xe11d48, emissiveIntensity: 0.65 });
    for (let i = 0; i < 4; i++) {
      const h = new THREE.Group();
      const s1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), heartMat);
      s1.position.x = -0.07;
      const s2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), heartMat);
      s2.position.x = 0.07;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.22, 4), heartMat);
      tip.rotation.x = Math.PI;
      tip.rotation.y = Math.PI / 4;
      tip.position.y = -0.1;
      h.add(s1, s2, tip);
      h.position.set((i - 1.5) * 0.35, 0.1 + (i % 2) * 0.25, 0);
      h.userData.phase = i * 1.4;
      rig.fxGroup.add(h);
    }
  } else if (reaction === 'fire') {
    const flameMat = mat(0xff5722, { roughness: 0.3, emissive: 0xff3d00, emissiveIntensity: 1.1 });
    const coreMat = mat(0xfde047, { roughness: 0.2, emissive: 0xfacc15, emissiveIntensity: 1.2 });
    for (let i = 0; i < 5; i++) {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(0.14 + i * 0.04, 0.45, 5),
        i % 2 === 0 ? flameMat : coreMat,
      );
      cone.rotation.x = Math.PI / 2;
      cone.position.set((Math.random() - 0.5) * 0.18, -0.5 + (Math.random() - 0.5) * 0.12, 0.2 + i * 0.24);
      cone.userData.phase = i * 0.9;
      rig.fxGroup.add(cone);
    }
  } else if (reaction === 'shock') {
    const boltMat = mat(0xfacc15, { roughness: 0.2, emissive: 0xfef08a, emissiveIntensity: 1.3 });
    for (let i = 0; i < 4; i++) {
      const bolt = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), boltMat);
      bolt.scale.set(0.4, 1.8, 0.4);
      const ang = (i / 4) * Math.PI * 2;
      bolt.position.set(Math.cos(ang) * 0.65, 0.2, Math.sin(ang) * 0.3);
      bolt.rotation.z = ang;
      bolt.userData.phase = i;
      rig.fxGroup.add(bolt);
    }
  } else if (reaction === 'petrify') {
    rig.baseMaterials.forEach((_, mesh) => {
      mesh.material = rig.petrifyMat;
    });
  } else if (reaction === 'eyeroll') {
    const starMat = mat(0xfbbf24, { roughness: 0.2, emissive: 0xf59e0b, emissiveIntensity: 0.9 });
    for (let i = 0; i < 3; i++) {
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), starMat);
      const ang = (i / 3) * Math.PI * 2;
      star.position.set(Math.cos(ang) * 0.5, 0.35, Math.sin(ang) * 0.5);
      star.userData.angle = ang;
      rig.fxGroup.add(star);
    }
  }
}

export function resetMonsterRig(rig: MonsterRig) {
  rig.reaction = 'idle';
  rig.reactionTimer = 0;
  rig.hoverHint = 'none';
  rig.head.position.set(0, 0, 0);
  rig.head.rotation.set(0, 0, 0);
  rig.head.scale.set(1, 1, 1);
  rig.eyes.forEach((e) => {
    e.scale.set(1, 1, 1);
    e.rotation.z = 0;
  });
  rig.eyeShines.forEach((s) => {
    s.visible = false;
  });
  rig.droolGroup.visible = false;
  rig.coverHands.visible = false;
  while (rig.fxGroup.children.length > 0) {
    rig.fxGroup.remove(rig.fxGroup.children[0]);
  }
  rig.baseMaterials.forEach((origMat, mesh) => {
    mesh.material = origMat;
  });
}

export function updateMonsterRig(rig: MonsterRig, dt: number, elapsed: number, isActiveCustomer: boolean) {
  rig.reactionTimer += dt;
  const bob = Math.sin(elapsed * 2.4 + (isActiveCustomer ? 0 : 1.5)) * 0.035;

  if (rig.reaction === 'idle') {
    const hint = isActiveCustomer ? rig.hoverHint : 'none';

    if (hint === 'like') {
      // Sparkling glowing eyes + excited drooling + eager forward lean
      rig.eyeShines.forEach((s, idx) => {
        s.visible = true;
        s.rotation.z = elapsed * 4.5 + idx;
        const pulse = 0.85 + Math.sin(elapsed * 11 + idx) * 0.28;
        s.scale.setScalar(pulse);
      });
      rig.eyes.forEach((e) => e.scale.setScalar(1.22));
      rig.droolGroup.visible = true;
      rig.droolGroup.scale.y = 0.9 + Math.abs(Math.sin(elapsed * 4.2)) * 0.55;
      rig.droolGroup.position.y = rig.mouth.position.y - 0.03 - Math.abs(Math.sin(elapsed * 4.2)) * 0.03;
      rig.coverHands.visible = false;

      rig.head.position.x = 0;
      rig.head.position.y = bob + Math.abs(Math.sin(elapsed * 6.5)) * 0.07;
      rig.head.rotation.z = Math.sin(elapsed * 5.2) * 0.07;
      rig.head.rotation.y = Math.sin(elapsed * 3.0) * 0.08;
      rig.head.rotation.x = 0.14;
      rig.mouth.scale.set(1.15, 1.45 + Math.abs(Math.sin(elapsed * 7)) * 0.35, 1);
      rig.arms.forEach((arm, idx) => {
        arm.rotation.x = Math.sin(elapsed * 8 + idx * 1.1) * 0.22;
      });
    } else if (hint === 'dislike') {
      // Cover mouth + shiver + vigorous head shake
      rig.eyeShines.forEach((s) => {
        s.visible = false;
      });
      rig.eyes.forEach((e) => e.scale.set(1.08, 0.42, 1));
      rig.droolGroup.visible = false;
      rig.coverHands.visible = true;
      rig.coverHands.position.x = Math.sin(elapsed * 50) * 0.025;
      rig.coverHands.position.y = rig.mouth.position.y + 0.02 + Math.cos(elapsed * 45) * 0.015;

      rig.head.position.x = Math.sin(elapsed * 54) * 0.045;
      rig.head.position.y = bob + Math.cos(elapsed * 48) * 0.02;
      rig.head.rotation.y = Math.sin(elapsed * 18) * 0.36;
      rig.head.rotation.z = Math.sin(elapsed * 22) * 0.09;
      rig.head.rotation.x = -0.11;
      rig.mouth.scale.set(0.8, 0.65, 1);
      rig.arms.forEach((arm, idx) => {
        arm.rotation.x = -0.35 + Math.sin(elapsed * 32 + idx) * 0.12;
      });
    } else {
      // Gentle relaxed waiting animation (no rush pressure!)
      rig.eyeShines.forEach((s) => {
        s.visible = false;
      });
      rig.eyes.forEach((e) => e.scale.set(1, 1, 1));
      rig.droolGroup.visible = false;
      rig.coverHands.visible = false;

      const curiousLook = isActiveCustomer ? Math.sin(elapsed * 1.1) * 0.16 : Math.sin(elapsed * 0.7) * 0.06;
      const happySway = Math.sin(elapsed * 2.1 + (isActiveCustomer ? 0 : 1.2)) * (isActiveCustomer ? 0.06 : 0.025);
      rig.head.position.x = 0;
      rig.head.position.y = bob + (isActiveCustomer ? Math.abs(Math.sin(elapsed * 2.4)) * 0.04 : 0);
      rig.head.rotation.z = happySway;
      rig.head.rotation.y = curiousLook;
      rig.head.rotation.x = isActiveCustomer ? 0.05 + Math.sin(elapsed * 1.6) * 0.04 : 0;
      rig.mouth.scale.set(1, isActiveCustomer ? 1.05 + Math.abs(Math.sin(elapsed * 4.5)) * 0.35 : 0.85, 1);
      rig.arms.forEach((arm, idx) => {
        arm.rotation.x = Math.sin(elapsed * 2.6 + idx * 1.1) * (isActiveCustomer ? 0.14 : 0.04);
      });
    }
  } else {
    rig.eyeShines.forEach((s) => {
      s.visible = false;
    });
    rig.droolGroup.visible = false;
    rig.coverHands.visible = false;
    rig.eyes.forEach((e) => e.scale.set(1, 1, 1));
    rig.head.position.x = 0;

    if (rig.reaction === 'eating') {
      rig.head.position.y = Math.abs(Math.sin(elapsed * 10)) * 0.08;
      rig.mouth.scale.y = 0.6 + Math.abs(Math.sin(elapsed * 12)) * 1.0;
    } else if (rig.reaction === 'love') {
      rig.head.position.y = Math.abs(Math.sin(elapsed * 5.5)) * 0.14;
      rig.head.rotation.z = Math.sin(elapsed * 4) * 0.08;
      rig.fxGroup.children.forEach((c, idx) => {
        c.position.y = 0.15 + ((rig.reactionTimer * 0.8 + idx * 0.25) % 0.85);
        c.rotation.y += dt * 2.4;
      });
    } else if (rig.reaction === 'fire') {
      rig.head.rotation.x = -0.18 + Math.sin(elapsed * 14) * 0.05;
      rig.mouth.scale.set(1.3, 1.8, 1);
      rig.fxGroup.children.forEach((c, idx) => {
        const pulse = 0.8 + Math.sin(elapsed * 18 + idx) * 0.35;
        c.scale.set(pulse, pulse, pulse * 1.2);
      });
    } else if (rig.reaction === 'shock') {
      rig.head.position.x = (Math.random() - 0.5) * 0.08;
      rig.head.position.y = (Math.random() - 0.5) * 0.06;
      rig.fxGroup.children.forEach((c, idx) => {
        c.rotation.z += dt * 9;
        c.scale.y = 1.2 + Math.sin(elapsed * 25 + idx) * 0.6;
      });
    } else if (rig.reaction === 'petrify') {
      rig.head.rotation.z = 0.06;
    } else if (rig.reaction === 'eyeroll') {
      rig.head.rotation.z = Math.sin(elapsed * 3) * 0.15;
      rig.eyes.forEach((e) => {
        e.rotation.z += dt * 6;
      });
      rig.fxGroup.children.forEach((c, idx) => {
        const a = (c.userData.angle || 0) + elapsed * 3.5;
        c.position.set(Math.cos(a) * 0.55, 0.35 + Math.sin(elapsed * 4 + idx) * 0.08, Math.sin(a) * 0.55);
        c.rotation.y += dt * 4;
      });
    }
  }
}

// ============================================================================
// DYNAMIC 3D SYNTHESIZED DISH BUILDER (Used on serving plate & 3D Codex!)
// ============================================================================
export function createDishMesh(dish: DishSpec): THREE.Group {
  const group = new THREE.Group();
  group.name = `dish_${dish.id}`;

  // Ceramic / Cast-iron serving plate or bowl
  const plateMat = mat(0xf8fafc, { roughness: 0.25, metalness: 0.08 });
  const rimMat = mat(dish.secondaryHex, { roughness: 0.35 });

  if (dish.shape === 'cauldron_soup' || dish.shape === 'volcano_stew' || dish.shape === 'spark_ramen') {
    // Deep stylized bowl
    const bowlOuter = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.26, 0.24, 10),
      mat(0x27272a, { roughness: 0.55, metalness: 0.35 }),
    );
    bowlOuter.position.y = 0.12;
    group.add(bowlOuter);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.032, 6, 10), rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.24;
    group.add(rim);

    // Glowing broth surface
    const broth = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.38, 0.05, 10),
      mat(dish.primaryHex, {
        roughness: 0.18,
        emissive: dish.emissiveHex,
        emissiveIntensity: 0.45,
      }),
    );
    broth.position.y = 0.21;
    group.add(broth);

    if (dish.shape === 'volcano_stew') {
      const peak = new THREE.Mesh(
        new THREE.ConeGeometry(0.22, 0.28, 7),
        mat(dish.secondaryHex, { roughness: 0.45, emissive: dish.emissiveHex, emissiveIntensity: 0.6 }),
      );
      peak.position.y = 0.32;
      group.add(peak);
    }

    if (dish.shape === 'spark_ramen') {
      // Noodle spirals + electric arcs
      const noodleMat = mat(0xfef08a, { roughness: 0.5 });
      for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18 - i * 0.04, 0.025, 5, 10), noodleMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.24 + i * 0.02;
        group.add(ring);
      }
    }
  } else {
    // Flat rimmed plate for pudding, skewer platter, or mosaic creature
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.34, 0.06, 12), plateMat);
    plate.position.y = 0.03;
    group.add(plate);

    const trim = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.022, 5, 12), rimMat);
    trim.rotation.x = Math.PI / 2;
    trim.position.y = 0.055;
    group.add(trim);

    if (dish.shape === 'jelly_pudding') {
      const dome = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.31, 0.28, 10),
        mat(dish.primaryHex, {
          roughness: 0.16,
          transparent: true,
          opacity: 0.88,
          emissive: dish.emissiveHex,
          emissiveIntensity: 0.3,
        }),
      );
      dome.position.y = 0.18;
      dome.userData.jiggle = true;
      group.add(dome);

      const glaze = new THREE.Mesh(
        new THREE.CylinderGeometry(0.23, 0.23, 0.05, 10),
        mat(dish.secondaryHex, { roughness: 0.2 }),
      );
      glaze.position.y = 0.32;
      group.add(glaze);
    } else if (dish.shape === 'skewer_platter') {
      // Twin skewers across the plate
      const stickMat = mat(0xd97706, { roughness: 0.8 });
      [-0.1, 0.1].forEach((zOff) => {
        const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.72, 5), stickMat);
        stick.rotation.z = Math.PI / 2;
        stick.position.set(0, 0.15, zOff);
        group.add(stick);
      });
    } else if (dish.shape === 'mosaic_cube') {
      // Bouncing Mystery Mosaic Creature!
      const creature = new THREE.Group();
      creature.userData.mosaicBounce = true;
      const cubeColors = [dish.primaryHex, dish.secondaryHex, 0xfacc15, 0x22d3ee, 0xe879f9];
      for (let i = 0; i < 8; i++) {
        const cube = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 0.14, 0.14),
          mat(cubeColors[i % cubeColors.length], {
            roughness: 0.3,
            emissive: cubeColors[(i + 1) % cubeColors.length],
            emissiveIntensity: 0.35,
          }),
        );
        cube.position.set(
          ((i % 2) - 0.5) * 0.16 + (Math.random() - 0.5) * 0.04,
          0.12 + Math.floor(i / 2) * 0.09,
          (((i >> 1) % 2) - 0.5) * 0.16,
        );
        creature.add(cube);
      }
      // Googly eyes on the mosaic creature!
      [-0.08, 0.08].forEach((ex) => {
        const ew = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.04), mat(0xffffff, { roughness: 0.2 }));
        ew.position.set(ex, 0.32, 0.14);
        const ep = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.05), mat(0x0f172a));
        ep.position.set(ex, 0.32, 0.155);
        creature.add(ew, ep);
      });
      group.add(creature);
    }
  }

  // Add miniature 3D garnishes of the 3 actual ingredients used!
  const garnishCount = dish.ingredients.length;
  dish.ingredients.forEach((ingId, idx) => {
    const ang = (idx / garnishCount) * Math.PI * 2 + 0.4;
    const garnish = createIngredientMesh(ingId, 0.52);
    const radius = dish.shape === 'skewer_platter' ? 0.18 : 0.16;
    const baseY =
      dish.shape === 'jelly_pudding'
        ? 0.31
        : dish.shape === 'mosaic_cube'
          ? 0.06
          : dish.shape === 'skewer_platter'
            ? 0.12
            : 0.21;
    garnish.position.set(Math.cos(ang) * radius, baseY, Math.sin(ang) * radius);
    garnish.rotation.y = ang;
    group.add(garnish);
  });

  // Effect accents (floating sparks / flames / bubbles / charcoal smoke)
  const fxHolder = new THREE.Group();
  fxHolder.userData.dishEffect = dish.effect;
  if (dish.effect === 'charcoal') {
    const sootMat = mat(0x27272a, { roughness: 0.95, emissive: 0x7f1d1d, emissiveIntensity: 0.3 });
    for (let i = 0; i < 4; i++) {
      const lump = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11 - i * 0.015, 0), sootMat);
      lump.position.set((i - 1.5) * 0.1, 0.25 + (i % 2) * 0.07, (i % 2 - 0.5) * 0.12);
      fxHolder.add(lump);
    }
  } else if (dish.effect === 'electric') {
    const boltMat = mat(0xfacc15, { emissive: 0xfef08a, emissiveIntensity: 1.2 });
    for (let i = 0; i < 4; i++) {
      const bolt = new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), boltMat);
      bolt.scale.set(0.4, 1.9, 0.4);
      const a = (i / 4) * Math.PI * 2;
      bolt.position.set(Math.cos(a) * 0.28, 0.38, Math.sin(a) * 0.28);
      fxHolder.add(bolt);
    }
  } else if (dish.effect === 'fire') {
    const fireMat = mat(0xff5722, { emissive: 0xff3d00, emissiveIntensity: 1.1 });
    for (let i = 0; i < 4; i++) {
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 5), fireMat);
      const a = (i / 4) * Math.PI * 2;
      f.position.set(Math.cos(a) * 0.18, 0.38, Math.sin(a) * 0.18);
      fxHolder.add(f);
    }
  } else {
    const orbMat = mat(dish.secondaryHex, {
      roughness: 0.2,
      emissive: dish.emissiveHex,
      emissiveIntensity: 0.8,
      transparent: true,
      opacity: 0.85,
    });
    for (let i = 0; i < 4; i++) {
      const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.045, 0), orbMat);
      const a = (i / 4) * Math.PI * 2;
      orb.position.set(Math.cos(a) * 0.24, 0.38 + (i % 2) * 0.1, Math.sin(a) * 0.24);
      fxHolder.add(orb);
    }
  }
  if (dish.potionBoosted) {
    const aura = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.02, 5, 16),
      mat(0xf472b6, { emissive: 0xf472b6, emissiveIntensity: 1.2 }),
    );
    aura.rotation.x = Math.PI / 2;
    aura.position.y = 0.28;
    fxHolder.add(aura);
  }
  group.add(fxHolder);

  group.scale.setScalar(dish.scale);
  group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  return group;
}

export function animateDishMesh(dishGroup: THREE.Group, elapsed: number) {
  dishGroup.children.forEach((child) => {
    if (child.userData.jiggle) {
      const s = 1 + Math.sin(elapsed * 6.5) * 0.06;
      child.scale.set(s, 1 / s, s);
    }
    if (child.userData.mosaicBounce) {
      child.position.y = Math.abs(Math.sin(elapsed * 5.2)) * 0.1;
      child.rotation.y = Math.sin(elapsed * 2.5) * 0.25;
    }
    if (child.userData.dishEffect) {
      child.rotation.y = elapsed * 1.4;
      child.children.forEach((p, idx) => {
        if ((p as THREE.Mesh).geometry?.type !== 'TorusGeometry') {
          p.position.y = 0.38 + Math.sin(elapsed * 4 + idx * 1.5) * 0.08;
        }
      });
    }
  });
}

// ============================================================================
// MONSTER TRASH CAN & SECRET POTIONS
// ============================================================================
export function createMonsterTrashCan(): { group: THREE.Group; lid: THREE.Group } {
  const group = new THREE.Group();
  const bodyMat = mat(0x3f6212, { roughness: 0.7 });
  const rimMat = mat(0x65a30d, { roughness: 0.45, metalness: 0.2 });
  const toothMat = mat(0xf8fafc, { roughness: 0.3 });

  const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.48, 8), bodyMat);
  bin.position.y = 0.24;
  group.add(bin);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.035, 5, 8), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.48;
  group.add(rim);

  // Sharp cartoon teeth along front rim
  for (let i = -2; i <= 2; i++) {
    const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.07, 4), toothMat);
    tooth.position.set(i * 0.07, 0.46, 0.25);
    tooth.rotation.x = Math.PI;
    group.add(tooth);
  }

  // Hinged lid with googly eyes
  const lid = new THREE.Group();
  lid.position.set(0, 0.49, -0.2);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.08, 8), rimMat);
  cap.position.set(0, 0.04, 0.2);
  lid.add(cap);

  [-0.1, 0.1].forEach((ex) => {
    const ew = new THREE.Mesh(new THREE.IcosahedronGeometry(0.07, 0), mat(0xfef9c3, { roughness: 0.2 }));
    ew.position.set(ex, 0.1, 0.3);
    const ep = new THREE.Mesh(new THREE.SphereGeometry(0.035, 5, 5), mat(0x0f172a));
    ep.position.set(ex, 0.1, 0.35);
    lid.add(ew, ep);
  });

  group.add(lid);
  group.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return { group, lid };
}

export function createPotionBottleMesh(id: PotionId): THREE.Group {
  const group = new THREE.Group();
  const isGiant = id === 'giant_potion';
  const liquidHex = isGiant ? 0xec4899 : 0x38bdf8;
  const emissiveHex = isGiant ? 0xdb2777 : 0xa855f7;

  const flask = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.16, 0),
    mat(liquidHex, {
      roughness: 0.18,
      metalness: 0.15,
      emissive: emissiveHex,
      emissiveIntensity: 0.75,
    }),
  );
  flask.position.y = 0.15;
  flask.scale.set(1, 1.15, 1);
  group.add(flask);

  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.07, 0.12, 6),
    mat(0xe2e8f0, { roughness: 0.2, transparent: true, opacity: 0.7 }),
  );
  neck.position.y = 0.32;
  group.add(neck);

  const cork = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.038, 0.07, 6),
    mat(0xb45309, { roughness: 0.85 }),
  );
  cork.position.y = 0.4;
  group.add(cork);

  group.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
    }
  });
  return group;
}

