import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { soundEngine } from '../audio/soundEngine';
import { INGREDIENTS, MONSTERS } from '../data/gameData';
import {
  DishSpec,
  GameSettings,
  IngredientId,
  MonsterId,
  MonsterReactionType,
  PotionId,
  ShiftEventType,
} from '../types/game';
import {
  animateDishMesh,
  createDishMesh,
  createIngredientMesh,
  createMonsterRig,
  createMonsterTrashCan,
  createPotionBottleMesh,
  MonsterRig,
  resetMonsterRig,
  triggerMonsterReaction,
  updateMonsterRig,
} from './proceduralModels';

export type HoverTarget =
  | { kind: 'ingredient'; id: IngredientId }
  | { kind: 'potion'; id: PotionId }
  | { kind: 'trash' }
  | { kind: 'bell' }
  | null;

export interface KitchenCallbacks {
  onHoverTarget: (target: HoverTarget) => void;
  onIngredientAdded: (id: IngredientId) => void;
  onStirProgress: (progress: number, speed: number) => void;
  onBellClicked: () => void;
  onTrashClicked: () => void;
  onPotionClicked: (id: PotionId) => void;
  onCauldronScreenPos?: (pos: { x: number; y: number }) => void;
}

interface FlyingIngredient {
  mesh: THREE.Group;
  startPos: THREE.Vector3;
  endPos: THREE.Vector3;
  t: number;
  duration: number;
  id: IngredientId;
}

interface Particle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

const _vec3 = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _mouse = new THREE.Vector2();
const _stirPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.05);

function detectSoftwareWebGL(): boolean {
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

function createNightWindowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#0b1026');
  grad.addColorStop(1, '#1e3a8a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = '#fef08a';
  for (let i = 0; i < 28; i++) {
    const x = ((i * 73) % 230) + 12;
    const y = ((i * 41) % 190) + 12;
    const r = (i % 3) + 1;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(190, 56, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(198, 50, 17, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class KitchenScene {
  private container: HTMLElement;
  private callbacks: KitchenCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;

  // Game & interactive state
  private settings: GameSettings;
  private canInteract = false;
  private potIngredients: IngredientId[] = [];
  private stirProgress = 0;
  private potHeat = 0;
  private isOverheating = false;
  private activeEvent: ShiftEventType = 'none';
  private activeMonsterId: MonsterId = 'octopus_chef';
  private viewMode: 'title' | 'play' = 'title';

  // Lights for dynamic blackout / fever transitions
  private hemiLight!: THREE.HemisphereLight;
  private keyLight!: THREE.DirectionalLight;
  private rimLight!: THREE.DirectionalLight;
  private lanternLights: THREE.PointLight[] = [];

  // Scene objects
  private monsterRigs = new Map<MonsterId, MonsterRig>();
  private bowlItems = new Map<
    IngredientId,
    { group: THREE.Group; baseY: number; hoverAmount: number; proxy: THREE.Mesh }
  >();
  private potionItems = new Map<
    PotionId,
    { group: THREE.Group; baseY: number; hoverAmount: number; proxy: THREE.Mesh; available: boolean }
  >();
  private trashRig!: { group: THREE.Group; lid: THREE.Group };
  private trashProxy!: THREE.Mesh;
  private trashChomp = 0;

  private bellMesh!: THREE.Group;
  private bellProxy!: THREE.Mesh;
  private bellPress = 0;

  private cauldronGroup!: THREE.Group;
  private cauldronIronMat!: THREE.MeshStandardMaterial;
  private soupMesh!: THREE.Mesh;
  private soupMat!: THREE.MeshStandardMaterial;
  private soupLight!: THREE.PointLight;
  private targetSoupColor = new THREE.Color(0x9333ea);
  private currentSoupColor = new THREE.Color(0x9333ea);

  private ladleGroup!: THREE.Group;
  private ladleOrbit = new THREE.Group();
  private stirAngle = 0.5;
  private stirAngularVel = 0;
  private isDraggingStir = false;
  private prevPointerAngle: number | null = null;
  private lastRaycastAt = 0;
  private hoveredKey: string | null = null;

  private potChunksGroup = new THREE.Group();
  private flyingItems: FlyingIngredient[] = [];
  private particles: Particle[] = [];
  private particleGeo = new THREE.IcosahedronGeometry(0.055, 0);
  private servedDishGroup: THREE.Group | null = null;
  private servedDishTarget = new THREE.Vector3();
  private servedDishProgress = 0;
  private servedDishLifetime = 0;

  private pointerNdc = new THREE.Vector2(0, 0);
  private camPosCurrent = new THREE.Vector3(0, 2.55, 3.7);
  private camLookCurrent = new THREE.Vector3(0, 1.32, -1.1);
  private camPosTarget = new THREE.Vector3(0, 2.55, 3.7);
  private camLookTarget = new THREE.Vector3(0, 1.32, -1.1);
  private cauldronWorldAnchor = new THREE.Vector3(0, 1.9, 0.35);
  private lastCauldronScreenX = -1;
  private lastCauldronScreenY = -1;
  private hoveredIngredientId: IngredientId | null = null;

  constructor(
    container: HTMLElement,
    initialSettings: GameSettings,
    callbacks: KitchenCallbacks,
  ) {
    this.container = container;
    this.settings = initialSettings;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x181326);
    this.scene.fog = new THREE.FogExp2(0x181326, 0.035);

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(this.computeFov(w / h), w / h, 0.1, 60);
    this.camera.position.copy(this.camPosCurrent);
    this.camera.lookAt(this.camLookCurrent);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(w, h);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.applyQuality(initialSettings.quality);

    container.appendChild(this.renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.buildLighting();
    this.buildTavernEnvironment();
    this.buildCounterAndCauldron();
    this.buildIngredientStations();
    this.buildTrashAndPotions();
    this.buildMonsters();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.startLoop();
  }

  private computeFov(aspect: number): number {
    if (aspect >= 1.45) return 48;
    return Math.min(72, Math.max(48, 48 * (1.45 / Math.max(0.65, aspect))));
  }

  private buildLighting() {
    this.hemiLight = new THREE.HemisphereLight(0x8fa8ff, 0x4a2c18, 0.72);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xffe5b8, 1.55);
    this.keyLight.position.set(3.5, 6.8, 4.2);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 20;
    this.keyLight.shadow.camera.left = -5.5;
    this.keyLight.shadow.camera.right = 5.5;
    this.keyLight.shadow.camera.top = 5.5;
    this.keyLight.shadow.camera.bottom = -5.5;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x7c3aed, 0.65);
    this.rimLight.position.set(-4, 4, -5);
    this.scene.add(this.rimLight);

    this.soupLight = new THREE.PointLight(0xa855f7, 2.3, 5.2, 1.4);
    this.soupLight.position.set(0, 1.45, 0.25);
    this.scene.add(this.soupLight);
  }

  private buildTavernEnvironment() {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.85, flatShading: true });
    const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x452815, roughness: 0.88, flatShading: true });
    const redWallMat = new THREE.MeshStandardMaterial({ color: 0x993535, roughness: 0.8, flatShading: true });
    const tealWallMat = new THREE.MeshStandardMaterial({ color: 0x26658c, roughness: 0.8, flatShading: true });

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 20),
      new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.9, flatShading: true }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(16, 6.5, 0.3), redWallMat);
    backWall.position.set(0, 3.25, -5.8);
    backWall.receiveShadow = true;
    this.scene.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 6.5, 13), tealWallMat);
    leftWall.position.set(-7.8, 3.25, 0);
    this.scene.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 6.5, 13), tealWallMat);
    rightWall.position.set(7.8, 3.25, 0);
    this.scene.add(rightWall);

    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(18, 14), darkWoodMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = 6.2;
    this.scene.add(ceiling);

    for (let x = -5; x <= 5; x += 2.5) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.35, 12), darkWoodMat);
      beam.position.set(x, 5.9, -0.5);
      this.scene.add(beam);
    }

    const windowTex = createNightWindowTexture();
    const glassMat = new THREE.MeshStandardMaterial({
      map: windowTex,
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.35,
      roughness: 0.2,
    });
    [-3.6, 3.6].forEach((wx) => {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.7, 0.14), woodMat);
      frame.position.set(wx, 3.4, -5.62);
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.4), glassMat);
      pane.position.set(wx, 3.4, -5.54);
      const barV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.4, 0.16), woodMat);
      barV.position.set(wx, 3.4, -5.53);
      const barH = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 0.16), woodMat);
      barH.position.set(wx, 3.4, -5.53);
      this.scene.add(frame, pane, barV, barH);
    });

    const lanternMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    });
    [-3.2, 0, 3.2].forEach((lx) => {
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.4, 5), darkWoodMat);
      chain.position.set(lx, 5.1, -2.5);
      const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.38, 6), lanternMat);
      cage.position.set(lx, 4.3, -2.5);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.18, 6), darkWoodMat);
      cap.position.set(lx, 4.55, -2.5);
      this.scene.add(chain, cage, cap);

      const pLight = new THREE.PointLight(0xffb347, 1.35, 8, 1.6);
      pLight.position.set(lx, 4.1, -2.3);
      this.scene.add(pLight);
      this.lanternLights.push(pLight);
    });

    const bottleColors = [0xa855f7, 0x22d3ee, 0x4ade80, 0xf97316, 0xf43f5e];
    [-6.3, 6.3].forEach((sx, sideIdx) => {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.12, 2.8), woodMat);
      shelf.position.set(sx, 2.9, -3.4);
      this.scene.add(shelf);
      for (let i = 0; i < 4; i++) {
        const bMat = new THREE.MeshStandardMaterial({
          color: bottleColors[(i + sideIdx * 2) % bottleColors.length],
          roughness: 0.2,
          emissive: bottleColors[(i + sideIdx * 2) % bottleColors.length],
          emissiveIntensity: 0.35,
        });
        const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.38, 6), bMat);
        bottle.position.set(sx, 3.16, -4.3 + i * 0.55);
        this.scene.add(bottle);
      }
    });
  }

  private buildCounterAndCauldron() {
    const redCounterMat = new THREE.MeshStandardMaterial({ color: 0xe24943, roughness: 0.48, flatShading: true });
    const tealBaseMat = new THREE.MeshStandardMaterial({ color: 0x1d4e73, roughness: 0.65, flatShading: true });
    const woodTrimMat = new THREE.MeshStandardMaterial({ color: 0xc2854c, roughness: 0.72, flatShading: true });

    const barBase = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.9, 1.1), tealBaseMat);
    barBase.position.set(0, 0.45, -1.25);
    barBase.receiveShadow = true;
    const barTop = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.14, 1.25), redCounterMat);
    barTop.position.set(0, 0.97, -1.25);
    barTop.receiveShadow = true;
    barTop.castShadow = true;
    this.scene.add(barBase, barTop);

    [-2.55, 2.55].forEach((wx) => {
      const wingBase = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.88, 3.0), woodTrimMat);
      wingBase.position.set(wx, 0.44, 0.65);
      wingBase.receiveShadow = true;
      const wingTop = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 3.1), redCounterMat);
      wingTop.position.set(wx, 0.94, 0.65);
      wingTop.receiveShadow = true;
      wingTop.castShadow = true;
      this.scene.add(wingBase, wingTop);

      const tier = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.16, 1.6), woodTrimMat);
      tier.position.set(wx + (wx < 0 ? -0.25 : 0.25), 1.06, 0.2);
      tier.receiveShadow = true;
      this.scene.add(tier);
    });

    const stove = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.72, 1.55),
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.45, metalness: 0.35, flatShading: true }),
    );
    stove.position.set(0, 0.36, 0.35);
    stove.receiveShadow = true;
    this.scene.add(stove);

    const burner = new THREE.Mesh(
      new THREE.TorusGeometry(0.45, 0.05, 6, 12),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 1.6,
        roughness: 0.2,
      }),
    );
    burner.rotation.x = Math.PI / 2;
    burner.position.set(0, 0.75, 0.35);
    this.scene.add(burner);

    this.cauldronGroup = new THREE.Group();
    this.cauldronGroup.position.set(0, 0.74, 0.35);

    this.cauldronIronMat = new THREE.MeshStandardMaterial({
      color: 0x2d3039,
      roughness: 0.55,
      metalness: 0.45,
      emissive: 0x000000,
      emissiveIntensity: 0,
      flatShading: true,
    });
    const potBody = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.52, 0.68, 12), this.cauldronIronMat);
    potBody.position.y = 0.34;
    potBody.castShadow = true;
    potBody.receiveShadow = true;
    this.cauldronGroup.add(potBody);

    const potRim = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.075, 6, 12), this.cauldronIronMat);
    potRim.rotation.x = Math.PI / 2;
    potRim.position.y = 0.68;
    this.cauldronGroup.add(potRim);

    [-1, 1].forEach((dir) => {
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.035, 5, 8), this.cauldronIronMat);
      handle.position.set(dir * 0.72, 0.5, 0);
      handle.rotation.y = Math.PI / 2;
      this.cauldronGroup.add(handle);
    });

    this.soupMat = new THREE.MeshStandardMaterial({
      color: 0x9333ea,
      emissive: 0x6b21a8,
      emissiveIntensity: 0.55,
      roughness: 0.16,
      flatShading: true,
    });
    this.soupMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.61, 0.61, 0.08, 12), this.soupMat);
    this.soupMesh.position.y = 0.56;
    this.cauldronGroup.add(this.soupMesh);

    this.potChunksGroup.position.y = 0.59;
    this.cauldronGroup.add(this.potChunksGroup);

    this.ladleOrbit.position.y = 0.58;
    this.ladleGroup = new THREE.Group();
    const ladleWood = new THREE.MeshStandardMaterial({ color: 0xb4733d, roughness: 0.72, flatShading: true });
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 1.05, 6), ladleWood);
    stick.position.set(0, 0.45, 0);
    const scoop = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.09, 0.12, 7), ladleWood);
    scoop.position.set(0, -0.05, 0);
    this.ladleGroup.add(stick, scoop);
    this.ladleGroup.position.set(0.32, 0, 0);
    this.ladleGroup.rotation.z = -0.32;
    this.ladleGroup.rotation.x = 0.12;
    this.ladleOrbit.add(this.ladleGroup);
    this.cauldronGroup.add(this.ladleOrbit);

    this.scene.add(this.cauldronGroup);

    this.bellMesh = new THREE.Group();
    const bellBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.25, 0.06, 10),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.6, flatShading: true }),
    );
    bellBase.position.y = 0.03;
    const bellDome = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.2, 0.13, 10),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.25, metalness: 0.35, flatShading: true }),
    );
    bellDome.position.y = 0.12;
    const bellBtn = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 0.04, 8),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.2, metalness: 0.85 }),
    );
    bellBtn.position.y = 0.2;
    this.bellMesh.add(bellBase, bellDome, bellBtn);
    this.bellMesh.position.set(2.3, 1.04, -0.95);
    this.scene.add(this.bellMesh);

    this.bellProxy = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 0.5, 0.6),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    this.bellProxy.position.set(2.3, 1.2, -0.95);
    this.bellProxy.layers.set(1);
    this.bellProxy.userData.propKind = 'bell';
    this.scene.add(this.bellProxy);
  }

  private buildIngredientStations() {
    const bowlMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35, flatShading: true });
    const crateMat = new THREE.MeshStandardMaterial({ color: 0xa1622e, roughness: 0.82, flatShading: true });

    const placements: Array<{ id: IngredientId; x: number; y: number; z: number; isCrate?: boolean }> = [
      { id: 'tentacle_fruit', x: -2.95, y: 1.14, z: -0.25 },
      { id: 'crystal_mushroom', x: -2.25, y: 1.0, z: -0.45 },
      { id: 'jelly_eyeball', x: -2.7, y: 1.14, z: 0.72 },
      { id: 'toothpaste', x: -1.95, y: 1.0, z: 0.88 },
      { id: 'devil_fruit', x: 1.95, y: 1.0, z: 0.88 },
      { id: 'worm_can', x: 2.25, y: 1.0, z: -0.45 },
      { id: 'flame_chili', x: 2.95, y: 1.14, z: -0.25 },
      { id: 'aa_battery', x: 2.7, y: 1.14, z: 0.72, isCrate: true },
    ];

    placements.forEach((p) => {
      if (p.isCrate) {
        const crate = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.58), crateMat);
        crate.position.set(p.x, p.y + 0.08, p.z);
        crate.receiveShadow = true;
        crate.castShadow = true;
        this.scene.add(crate);
      } else {
        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.21, 0.16, 10), bowlMat);
        bowl.position.set(p.x, p.y + 0.08, p.z);
        bowl.receiveShadow = true;
        bowl.castShadow = true;
        this.scene.add(bowl);
      }

      const itemGroup = createIngredientMesh(p.id, 1.05);
      const baseY = p.y + 0.11;
      itemGroup.position.set(p.x, baseY, p.z);
      this.scene.add(itemGroup);

      const proxy = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.72, 0.76),
        new THREE.MeshBasicMaterial({ visible: false }),
      );
      proxy.position.set(p.x, baseY + 0.22, p.z);
      proxy.layers.set(1);
      proxy.userData.propKind = 'ingredient';
      proxy.userData.ingredientId = p.id;
      this.scene.add(proxy);

      this.bowlItems.set(p.id, {
        group: itemGroup,
        baseY,
        hoverAmount: 0,
        proxy,
      });
    });
  }

  private buildTrashAndPotions() {
    // Chomping Monster Trash Can on left corner of front counter
    this.trashRig = createMonsterTrashCan();
    this.trashRig.group.position.set(-1.18, 0.55, 0.85);
    this.trashRig.group.rotation.y = 0.45;
    this.scene.add(this.trashRig.group);

    this.trashProxy = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.72, 0.68),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    this.trashProxy.position.set(-1.18, 0.88, 0.85);
    this.trashProxy.layers.set(1);
    this.trashProxy.userData.propKind = 'trash';
    this.scene.add(this.trashProxy);

    // 2 Secret Potion Bottles on right-front counter edge
    const potionConfigs: Array<{ id: PotionId; x: number; y: number; z: number }> = [
      { id: 'giant_potion', x: 1.12, y: 0.78, z: 0.92 },
      { id: 'rainbow_dust', x: 1.48, y: 0.78, z: 0.78 },
    ];
    potionConfigs.forEach((pc) => {
      const bottle = createPotionBottleMesh(pc.id);
      bottle.position.set(pc.x, pc.y, pc.z);
      this.scene.add(bottle);

      const proxy = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.6, 0.42),
        new THREE.MeshBasicMaterial({ visible: false }),
      );
      proxy.position.set(pc.x, pc.y + 0.22, pc.z);
      proxy.layers.set(1);
      proxy.userData.propKind = 'potion';
      proxy.userData.potionId = pc.id;
      this.scene.add(proxy);

      this.potionItems.set(pc.id, {
        group: bottle,
        baseY: pc.y,
        hoverAmount: 0,
        proxy,
        available: true,
      });
    });
  }

  private buildMonsters() {
    (['purple_fuzz', 'octopus_chef', 'treant'] as MonsterId[]).forEach((id) => {
      const rig = createMonsterRig(id);
      const meta = MONSTERS[id];
      rig.group.position.set(meta.seatX, 0.9, -2.25);
      rig.group.rotation.y = meta.seatX < 0 ? 0.22 : meta.seatX > 0 ? -0.22 : 0;
      this.scene.add(rig.group);
      this.monsterRigs.set(id, rig);
    });
  }

  // ============================================================================
  // PUBLIC API FOR REACT GAME CONTROLLER
  // ============================================================================
  public updateSettings(next: GameSettings) {
    const prevQuality = this.settings.quality;
    this.settings = next;
    if (prevQuality !== next.quality) {
      this.applyQuality(next.quality);
    }
    this.updateLadleHandedness();
  }

  private updateLadleHandedness() {
    if (!this.ladleGroup) return;
    if (this.stirProgress === 0 && !this.isDraggingStir) {
      this.stirAngle = this.settings.handedness === 'right' ? 0.35 : Math.PI - 0.35;
      this.ladleOrbit.rotation.y = this.stirAngle;
    }
  }

  private applyQuality(q: GameSettings['quality']) {
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      return;
    }
    if (q === 'performance') {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
    } else if (q === 'lowpoly') {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      this.renderer.shadowMap.enabled = true;
    } else {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.shadowMap.enabled = true;
    }
  }

  public setMode(mode: 'title' | 'play', activeMonster?: MonsterId) {
    this.viewMode = mode;
    if (activeMonster) {
      this.activeMonsterId = activeMonster;
    }
    this.canInteract = mode === 'play';

    if (mode === 'title') {
      this.camPosTarget.set(0, 2.3, 4.1);
      this.camLookTarget.set(0, 1.55, -1.6);
      this.monsterRigs.forEach((rig) => resetMonsterRig(rig));
      this.clearServedDish();
      this.setEventMode('none');
    } else {
      this.camPosTarget.set(0, 2.6, 3.7);
      this.camLookTarget.set(0, 1.28, -1.05);
    }
  }

  public setActiveMonster(monsterId: MonsterId) {
    this.activeMonsterId = monsterId;
    this.syncMonsterHoverHints();
  }

  private syncMonsterHoverHints() {
    const monster = MONSTERS[this.activeMonsterId];
    const ingId = this.hoveredIngredientId;
    this.monsterRigs.forEach((rig, id) => {
      if (id !== this.activeMonsterId || !ingId || !this.canInteract) {
        rig.hoverHint = 'none';
        return;
      }
      const prevHint = rig.hoverHint;
      if (monster.likes.includes(ingId)) {
        rig.hoverHint = 'like';
      } else if (monster.forbidden.includes(ingId)) {
        rig.hoverHint = 'dislike';
      } else {
        rig.hoverHint = 'none';
      }
      if (rig.hoverHint !== 'none' && rig.hoverHint !== prevHint) {
        soundEngine.playMonsterHintSfx(this.activeMonsterId, rig.hoverHint);
      }
    });
  }

  public setPotionsStock(availablePotions: Record<PotionId, boolean>) {
    (['giant_potion', 'rainbow_dust'] as PotionId[]).forEach((pid) => {
      const p = this.potionItems.get(pid);
      if (p) {
        p.available = availablePotions[pid];
        p.group.visible = availablePotions[pid];
      }
    });
  }

  public setPotDanger(heat: number, isOverheating: boolean) {
    this.potHeat = heat;
    this.isOverheating = isOverheating;
  }

  public setEventMode(event: ShiftEventType) {
    this.activeEvent = event;
  }

  public triggerCoolBurst() {
    soundEngine.playCoolHiss();
    this.spawnParticles(new THREE.Vector3(0, 1.45, 0.35), 0x67e8f9, 18, 2.0);
  }

  public triggerExplosion() {
    soundEngine.playExplosion();
    this.spawnParticles(new THREE.Vector3(0, 1.45, 0.35), 0xff4500, 28, 3.2);
    this.spawnParticles(new THREE.Vector3(0, 1.45, 0.35), 0x27272a, 18, 2.5);
    this.resetPot();
  }

  public triggerTrashDump() {
    soundEngine.playTrashChomp();
    this.trashChomp = 1;
    this.resetPot();
  }

  public triggerPotionSprinkle(id: PotionId) {
    soundEngine.playPotionSparkle();
    const hex = id === 'giant_potion' ? 0xf472b6 : 0x38bdf8;
    this.spawnParticles(new THREE.Vector3(0, 1.45, 0.35), hex, 20, 1.9);
  }

  public resetPot() {
    this.potIngredients = [];
    this.stirProgress = 0;
    this.stirAngularVel = 0;
    this.potHeat = 0;
    this.isOverheating = false;
    this.isDraggingStir = false;
    this.prevPointerAngle = null;
    this.targetSoupColor.setHex(0x9333ea);
    this.soupLight.color.setHex(0xa855f7);
    this.updateLadleHandedness();

    while (this.potChunksGroup.children.length > 0) {
      this.potChunksGroup.remove(this.potChunksGroup.children[0]);
    }
  }

  private clearServedDish() {
    if (this.servedDishGroup) {
      this.scene.remove(this.servedDishGroup);
      this.servedDishGroup = null;
    }
  }

  private launchIngredient(id: IngredientId) {
    const bowl = this.bowlItems.get(id);
    if (!bowl || this.potIngredients.length >= 3) return;

    soundEngine.playThrow();
    const clone = createIngredientMesh(id, 0.88);
    const startPos = bowl.group.position.clone().add(new THREE.Vector3(0, 0.25, 0));
    const endPos = new THREE.Vector3(
      (Math.random() - 0.5) * 0.35,
      1.3,
      0.35 + (Math.random() - 0.5) * 0.35,
    );
    clone.position.copy(startPos);
    this.scene.add(clone);

    this.flyingItems.push({
      mesh: clone,
      startPos,
      endPos,
      t: 0,
      duration: 0.32,
      id,
    });

    this.potIngredients.push(id);
    this.callbacks.onIngredientAdded(id);
  }

  private onIngredientLanded(id: IngredientId) {
    soundEngine.playPlop();
    const meta = INGREDIENTS[id];

    const nextColor = new THREE.Color(meta.soupHex);
    if (this.potIngredients.length === 1) {
      this.targetSoupColor.copy(nextColor);
    } else {
      this.targetSoupColor.lerp(nextColor, 0.52);
    }
    this.soupLight.color.copy(this.targetSoupColor);

    const chunk = createIngredientMesh(id, 0.45);
    const idx = this.potChunksGroup.children.length;
    const angle = (idx / 3) * Math.PI * 2;
    chunk.position.set(Math.cos(angle) * 0.26, 0.02, Math.sin(angle) * 0.26);
    this.potChunksGroup.add(chunk);

    this.spawnParticles(new THREE.Vector3(0, 1.38, 0.35), meta.soupHex, 12, 1.8);
  }

  public serveDish(dish: DishSpec, monsterId: MonsterId, reaction: MonsterReactionType) {
    this.bellPress = 1;
    soundEngine.playBell();

    this.clearServedDish();
    const dishMesh = createDishMesh(dish);
    dishMesh.position.set(0, 1.35, 0.35);
    this.scene.add(dishMesh);
    this.servedDishGroup = dishMesh;
    this.servedDishTarget.set(MONSTERS[monsterId].seatX, 1.05, -1.25);
    this.servedDishProgress = 0;
    this.servedDishLifetime = 1.65;

    const rig = this.monsterRigs.get(monsterId);
    if (rig) {
      rig.reaction = 'eating';
      rig.reactionTimer = 0;
      window.setTimeout(() => {
        if (this.disposed) return;
        soundEngine.playMonsterChew(monsterId);
      }, 150);
      window.setTimeout(() => {
        if (this.disposed) return;
        triggerMonsterReaction(rig, reaction);
        soundEngine.playMonsterReaction(monsterId, reaction);
      }, 480);
      window.setTimeout(() => {
        if (this.disposed) return;
        resetMonsterRig(rig);
      }, 1820);
    }
  }

  private spawnParticles(origin: THREE.Vector3, hex: number, count: number, speedScale = 1) {
    const maxCount = this.settings.quality === 'performance' ? Math.ceil(count * 0.5) : count;
    const pMat = new THREE.MeshStandardMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: 0.8,
      roughness: 0.25,
      flatShading: true,
    });
    for (let i = 0; i < maxCount; i++) {
      const m = new THREE.Mesh(this.particleGeo, pMat);
      m.position.copy(origin);
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.4 + Math.random() * 1.1) * speedScale;
      const vel = new THREE.Vector3(
        Math.cos(ang) * spd,
        (1.2 + Math.random() * 1.8) * speedScale,
        Math.sin(ang) * spd,
      );
      this.scene.add(m);
      this.particles.push({ mesh: m, vel, life: 0, maxLife: 0.5 + Math.random() * 0.35 });
    }
  }

  // ============================================================================
  // POINTER & TOUCH INTERACTION
  // ============================================================================
  private bindEvents() {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('resize', this.onResize);
  }

  private updatePointer(e: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.pointerNdc.copy(_mouse);
  }

  private getCauldronPlanePoint(): THREE.Vector3 | null {
    _raycaster.layers.set(0);
    _raycaster.setFromCamera(_mouse, this.camera);
    const hit = new THREE.Vector3();
    if (_raycaster.ray.intersectPlane(_stirPlane, hit)) {
      return hit;
    }
    return null;
  }

  private getInteractiveProxies(): THREE.Object3D[] {
    const proxies: THREE.Object3D[] = [this.bellProxy, this.trashProxy];
    this.bowlItems.forEach((b) => proxies.push(b.proxy));
    this.potionItems.forEach((p) => {
      if (p.available) proxies.push(p.proxy);
    });
    return proxies;
  }

  private onPointerDown = (e: PointerEvent) => {
    soundEngine.unlock();
    this.updatePointer(e);
    if (!this.canInteract) return;

    _raycaster.layers.set(1);
    _raycaster.setFromCamera(_mouse, this.camera);
    const hits = _raycaster.intersectObjects(this.getInteractiveProxies(), false);

    if (hits.length > 0) {
      const obj = hits[0].object;
      const kind = obj.userData.propKind;
      if (kind === 'bell') {
        this.bellPress = 1;
        this.callbacks.onBellClicked();
        return;
      }
      if (kind === 'trash') {
        this.callbacks.onTrashClicked();
        return;
      }
      if (kind === 'potion') {
        this.callbacks.onPotionClicked(obj.userData.potionId as PotionId);
        return;
      }
      if (kind === 'ingredient') {
        this.launchIngredient(obj.userData.ingredientId as IngredientId);
        return;
      }
    }

    const planePt = this.getCauldronPlanePoint();
    if (planePt) {
      const dx = planePt.x;
      const dz = planePt.z - 0.35;
      if (Math.hypot(dx, dz) < 1.35 && this.potIngredients.length > 0) {
        this.isDraggingStir = true;
        this.prevPointerAngle = Math.atan2(dz, dx);
      }
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    this.updatePointer(e);

    if (this.isDraggingStir && this.canInteract) {
      const planePt = this.getCauldronPlanePoint();
      if (planePt) {
        const dx = planePt.x;
        const dz = planePt.z - 0.35;
        const ang = Math.atan2(dz, dx);
        if (this.prevPointerAngle !== null) {
          let delta = ang - this.prevPointerAngle;
          while (delta > Math.PI) delta -= Math.PI * 2;
          while (delta < -Math.PI) delta += Math.PI * 2;

          const absDelta = Math.abs(delta);
          if (absDelta > 0.015 && absDelta < 1.4) {
            this.stirAngle += delta;
            this.stirAngularVel = Math.min(14, this.stirAngularVel + absDelta * 18);

            const rushSpeed = this.activeEvent === 'rush' ? 1.45 : 1.0;
            const rate = (this.potIngredients.length >= 3 ? 0.068 : 0.024) * rushSpeed;
            this.stirProgress = Math.min(1, this.stirProgress + absDelta * rate);
            this.callbacks.onStirProgress(this.stirProgress, this.stirAngularVel);
            soundEngine.playStirTick(this.stirAngularVel / 10);
          }
        }
        this.prevPointerAngle = ang;
      }
      return;
    }

    if (!this.canInteract) {
      if (this.hoveredKey !== null) {
        this.hoveredKey = null;
        this.hoveredIngredientId = null;
        this.syncMonsterHoverHints();
        this.callbacks.onHoverTarget(null);
        this.renderer.domElement.style.cursor = 'default';
      }
      return;
    }

    const now = performance.now();
    if (now - this.lastRaycastAt < 45) return;
    this.lastRaycastAt = now;

    _raycaster.layers.set(1);
    _raycaster.setFromCamera(_mouse, this.camera);
    const hits = _raycaster.intersectObjects(this.getInteractiveProxies(), false);

    if (hits.length > 0) {
      const obj = hits[0].object;
      const kind = obj.userData.propKind as string;
      let key = kind;
      let target: HoverTarget = null;
      let nextHoveredIng: IngredientId | null = null;

      if (kind === 'ingredient') {
        const id = obj.userData.ingredientId as IngredientId;
        key = `ing:${id}`;
        target = { kind: 'ingredient', id };
        nextHoveredIng = id;
      } else if (kind === 'potion') {
        const id = obj.userData.potionId as PotionId;
        key = `pot:${id}`;
        target = { kind: 'potion', id };
      } else if (kind === 'trash') {
        target = { kind: 'trash' };
      } else if (kind === 'bell') {
        target = { kind: 'bell' };
      }

      if (key !== this.hoveredKey) {
        this.hoveredKey = key;
        this.hoveredIngredientId = nextHoveredIng;
        this.syncMonsterHoverHints();
        this.callbacks.onHoverTarget(target);
        soundEngine.playHover();
      }
      this.renderer.domElement.style.cursor = 'pointer';
    } else {
      if (this.hoveredKey !== null) {
        this.hoveredKey = null;
        this.hoveredIngredientId = null;
        this.syncMonsterHoverHints();
        this.callbacks.onHoverTarget(null);
      }
      const pt = this.getCauldronPlanePoint();
      if (pt && Math.hypot(pt.x, pt.z - 0.35) < 0.9 && this.potIngredients.length > 0) {
        this.renderer.domElement.style.cursor = 'grab';
      } else {
        this.renderer.domElement.style.cursor = 'default';
      }
    }
  };

  private onPointerUp = () => {
    this.isDraggingStir = false;
    this.prevPointerAngle = null;
  };

  private onResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const aspect = w / h;
    this.camera.fov = this.computeFov(aspect);
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  // ============================================================================
  // ANIMATION LOOP
  // ============================================================================
  private startLoop() {
    const afterDraw = (cb: () => void) => {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (this.disposed) return;
      const dt = Math.min(0.05, this.clock.getDelta());
      const elapsed = this.clock.getElapsedTime();

      this.updateScene(dt, elapsed);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) afterDraw(tick);
      else this.frameId = requestAnimationFrame(tick);
    };

    tick();
  }

  private updateScene(dt: number, elapsed: number) {
    // 1. Camera smooth damping
    const swayX = this.settings.cameraMode === 'smooth' ? this.pointerNdc.x * 0.25 : 0;
    const swayY = this.settings.cameraMode === 'smooth' ? this.pointerNdc.y * 0.12 : 0;

    this.camPosCurrent.x = THREE.MathUtils.damp(this.camPosCurrent.x, this.camPosTarget.x + swayX * 0.45, 6, dt);
    this.camPosCurrent.y = THREE.MathUtils.damp(this.camPosCurrent.y, this.camPosTarget.y + swayY * 0.35, 6, dt);
    this.camPosCurrent.z = THREE.MathUtils.damp(this.camPosCurrent.z, this.camPosTarget.z, 6, dt);

    this.camLookCurrent.x = THREE.MathUtils.damp(this.camLookCurrent.x, this.camLookTarget.x + swayX, 6, dt);
    this.camLookCurrent.y = THREE.MathUtils.damp(this.camLookCurrent.y, this.camLookTarget.y + swayY, 6, dt);
    this.camLookCurrent.z = THREE.MathUtils.damp(this.camLookCurrent.z, this.camLookTarget.z, 6, dt);

    this.camera.position.copy(this.camPosCurrent);
    this.camera.lookAt(this.camLookCurrent);

    // Project cauldron bubble anchor to viewport % for floating ingredient bubbles
    if (this.callbacks.onCauldronScreenPos) {
      _vec3.copy(this.cauldronWorldAnchor).project(this.camera);
      const xPct = (_vec3.x * 0.5 + 0.5) * 100;
      const yPct = (-_vec3.y * 0.5 + 0.5) * 100;
      if (
        Math.abs(xPct - this.lastCauldronScreenX) >= 0.35 ||
        Math.abs(yPct - this.lastCauldronScreenY) >= 0.35
      ) {
        this.lastCauldronScreenX = xPct;
        this.lastCauldronScreenY = yPct;
        this.callbacks.onCauldronScreenPos({ x: xPct, y: yPct });
      }
    }

    // 2. Event lighting (Blackout vs Warm Golden Rush Party vs Normal)
    const targetHemi = this.activeEvent === 'blackout' ? 0.12 : this.activeEvent === 'rush' ? 1.05 : 0.72;
    const targetKey = this.activeEvent === 'blackout' ? 0.08 : this.activeEvent === 'rush' ? 1.85 : 1.55;
    const targetLantern = this.activeEvent === 'blackout' ? 0.04 : this.activeEvent === 'rush' ? 2.35 : 1.3;

    this.hemiLight.intensity = THREE.MathUtils.damp(this.hemiLight.intensity, targetHemi, 6, dt);
    this.keyLight.intensity = THREE.MathUtils.damp(this.keyLight.intensity, targetKey, 6, dt);

    const goldPartyPalette = [0xfbbf24, 0xfde047, 0xf59e0b, 0xfb923c];
    if (this.activeEvent === 'rush') {
      this.hemiLight.color.setHex(0xffe599);
      this.keyLight.color.setHex(0xffdf85);
      const goldIdx = Math.floor(elapsed * 3.5) % goldPartyPalette.length;
      this.rimLight.color.setHex(goldPartyPalette[goldIdx]);
      this.rimLight.intensity = 1.45;
    } else {
      this.hemiLight.color.setHex(0x8fa8ff);
      this.keyLight.color.setHex(0xffe5b8);
      this.rimLight.color.setHex(0x7c3aed);
      this.rimLight.intensity = 0.65;
    }
    this.lanternLights.forEach((l, idx) => {
      if (this.activeEvent === 'rush') {
        const flashIdx = (Math.floor(elapsed * 4) + idx) % goldPartyPalette.length;
        l.color.setHex(goldPartyPalette[flashIdx]);
        l.intensity = targetLantern + Math.sin(elapsed * 9 + idx * 1.7) * 0.42;
      } else {
        const target = targetLantern + (this.activeEvent === 'blackout' ? 0 : Math.sin(elapsed * 3.5 + idx * 2) * 0.12);
        l.intensity = THREE.MathUtils.damp(l.intensity, target, 6, dt);
        l.color.setHex(0xffb347);
      }
    });

    // 3. Monster animations
    this.monsterRigs.forEach((rig, id) => {
      updateMonsterRig(rig, dt, elapsed, this.viewMode !== 'title' && id === this.activeMonsterId);
    });

    // 4. Ingredient & Potion hover float
    this.bowlItems.forEach((b, id) => {
      const targetHover = this.hoveredKey === `ing:${id}` ? 1 : 0;
      b.hoverAmount = THREE.MathUtils.damp(b.hoverAmount, targetHover, 14, dt);
      b.group.position.y = b.baseY + b.hoverAmount * 0.16 + Math.sin(elapsed * 2.5 + b.baseY) * 0.015;
      b.group.rotation.y = b.hoverAmount * Math.sin(elapsed * 4) * 0.15;
      b.group.scale.setScalar(1.05 + b.hoverAmount * 0.1);
    });

    this.potionItems.forEach((p, id) => {
      if (!p.available) return;
      const targetHover = this.hoveredKey === `pot:${id}` ? 1 : 0;
      p.hoverAmount = THREE.MathUtils.damp(p.hoverAmount, targetHover, 14, dt);
      p.group.position.y = p.baseY + p.hoverAmount * 0.14 + Math.sin(elapsed * 3.2) * 0.02;
      p.group.rotation.y += dt * (0.8 + p.hoverAmount * 2);
    });

    // 5. Trash Can chomp animation
    if (this.trashChomp > 0) {
      this.trashChomp = Math.max(0, this.trashChomp - dt * 2.8);
      this.trashRig.lid.rotation.x = -Math.sin(this.trashChomp * Math.PI) * 0.85;
    } else {
      this.trashRig.lid.rotation.x = this.hoveredKey === 'trash' ? -0.28 : 0;
    }

    // 6. Flying ingredients parabola
    for (let i = this.flyingItems.length - 1; i >= 0; i--) {
      const f = this.flyingItems[i];
      f.t += dt / f.duration;
      if (f.t >= 1) {
        this.scene.remove(f.mesh);
        this.onIngredientLanded(f.id);
        this.flyingItems.splice(i, 1);
      } else {
        const p = f.t;
        _vec3.lerpVectors(f.startPos, f.endPos, p);
        _vec3.y += Math.sin(p * Math.PI) * 1.15;
        f.mesh.position.copy(_vec3);
        f.mesh.rotation.x += dt * 9;
        f.mesh.rotation.y += dt * 7;
      }
    }

    // 7. Cauldron soup, overheat red warning glow & shake
    this.currentSoupColor.lerp(this.targetSoupColor, Math.min(1, dt * 4));
    this.soupMat.color.copy(this.currentSoupColor);
    this.soupMat.emissive.copy(this.currentSoupColor).multiplyScalar(this.activeEvent === 'blackout' ? 1.1 : 0.58);
    this.soupMesh.position.y = 0.56 + Math.sin(elapsed * 5) * 0.012;

    if (this.isOverheating) {
      const flash = 0.5 + 0.5 * Math.sin(elapsed * 18);
      this.cauldronIronMat.emissive.setHex(0xef4444);
      this.cauldronIronMat.emissiveIntensity = 0.4 + flash * 0.9;
      this.soupLight.color.setHex(0xef4444);
      this.soupLight.intensity = 3.2 + flash * 1.5;
    } else {
      this.cauldronIronMat.emissiveIntensity = THREE.MathUtils.damp(this.cauldronIronMat.emissiveIntensity, 0, 8, dt);
      this.soupLight.color.copy(this.currentSoupColor);
      this.soupLight.intensity = this.activeEvent === 'blackout' ? 3.5 : 2.3;
    }

    this.stirAngularVel = Math.max(0, this.stirAngularVel - dt * 10);
    const dangerShake = this.isOverheating ? 0.032 : this.potHeat > 0.6 ? 0.01 : 0;

    if (this.stirAngularVel > 0.2 || dangerShake > 0) {
      if (this.stirAngularVel > 0.2) {
        this.ladleOrbit.rotation.y = THREE.MathUtils.damp(this.ladleOrbit.rotation.y, this.stirAngle, 18, dt);
        this.potChunksGroup.rotation.y += dt * (1.2 + this.stirAngularVel * 0.8);
      }
      const shake = Math.min(0.035, this.stirAngularVel * 0.0025 + dangerShake);
      this.cauldronGroup.position.x = Math.sin(elapsed * 48) * shake;
      this.cauldronGroup.position.z = 0.35 + Math.cos(elapsed * 43) * shake;

      if (Math.random() < (this.isOverheating ? 0.45 : 0.25)) {
        this.spawnParticles(
          new THREE.Vector3((Math.random() - 0.5) * 0.6, 1.38, 0.35 + (Math.random() - 0.5) * 0.6),
          this.isOverheating ? 0xff4500 : this.targetSoupColor.getHex(),
          1,
          0.75,
        );
      }
    } else {
      this.potChunksGroup.rotation.y += dt * 0.5;
      this.cauldronGroup.position.x = THREE.MathUtils.damp(this.cauldronGroup.position.x, 0, 12, dt);
      this.cauldronGroup.position.z = THREE.MathUtils.damp(this.cauldronGroup.position.z, 0.35, 12, dt);
      if (Math.random() < 0.06) {
        this.spawnParticles(
          new THREE.Vector3((Math.random() - 0.5) * 0.55, 1.34, 0.35 + (Math.random() - 0.5) * 0.55),
          this.targetSoupColor.getHex(),
          1,
          0.45,
        );
      }
    }

    // 8. Bell bounce
    if (this.bellPress > 0) {
      this.bellPress = Math.max(0, this.bellPress - dt * 4);
      this.bellMesh.scale.y = 1 - Math.sin(this.bellPress * Math.PI) * 0.22;
    }

    // 9. Served dish slide & auto-clear after monster eats
    if (this.servedDishGroup) {
      if (this.servedDishProgress < 1) {
        this.servedDishProgress = Math.min(1, this.servedDishProgress + dt * 2.8);
        const ease = 1 - Math.pow(1 - this.servedDishProgress, 3);
        this.servedDishGroup.position.x = THREE.MathUtils.lerp(0, this.servedDishTarget.x, ease);
        this.servedDishGroup.position.z = THREE.MathUtils.lerp(0.35, this.servedDishTarget.z, ease);
        this.servedDishGroup.position.y =
          THREE.MathUtils.lerp(1.35, this.servedDishTarget.y, ease) + Math.sin(ease * Math.PI) * 0.45;
      } else {
        animateDishMesh(this.servedDishGroup, elapsed);
        this.servedDishLifetime -= dt;
        if (this.servedDishLifetime <= 0) {
          this.clearServedDish();
        }
      }
    }

    // 10. Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
      } else {
        p.vel.y -= dt * 4.5;
        p.mesh.position.addScaledVector(p.vel, dt);
        const s = 1 - p.life / p.maxLife;
        p.mesh.scale.setScalar(Math.max(0.01, s));
      }
    }
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('resize', this.onResize);

    this.scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      if (mesh.material) {
        if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
        else mesh.material.dispose();
      }
    });
    this.renderer.dispose();
    if (dom.parentNode) dom.parentNode.removeChild(dom);
  }
}
