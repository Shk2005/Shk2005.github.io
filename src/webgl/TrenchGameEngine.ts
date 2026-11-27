import * as THREE from 'three';
import trenchSkyVert from './shaders/trenchSky.vert.glsl?raw';
import trenchSkyFrag from './shaders/trenchSky.frag.glsl?raw';
import { FLIGHT_GATES } from '../data/site';
import type { SoundEngine } from '../audio/soundEngine';
import type { SceneTelemetry } from './HeroScene';

export type GameMode = 'autopilot' | 'playing' | 'gameover';

export interface GameHudState {
  mode: GameMode;
  score: number;
  bestScore: number;
  sector: number;
  gatesCleared: number;
  combo: number;
  speedKts: number;
  boosting: boolean;
  elapsedSec: number;
  nextGateLabel: string;
  bannerText: string;
  bannerTone: 'neutral' | 'pass' | 'defect';
}

interface GateEntity {
  label: string;
  targetX: number;
  targetY: number;
  z: number;
  rotZ: number;
  passed: boolean;
}

interface HazardEntity {
  x: number;
  y: number;
  z: number;
  baseX: number;
  baseY: number;
  moveAmpX: number;
  moveAmpY: number;
  moveFreq: number;
  phase: number;
  rot: number;
  kind: 'cube' | 'beam';
  width: number;
  height: number;
}

interface OrbEntity {
  x: number;
  y: number;
  z: number;
  rot: number;
  collected: boolean;
}

interface ShatterShard {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  life: number;
}

const BEST_SCORE_KEY = 'srinath-orbital-trench-best-v3';

/**
 * Endless Leveled 60fps 3D Orbital Trench Run ("Preflight Orbital Trench").
 * - Star-Wars-inspired deep-space ringed-planet horizon shader + instanced superstructure canyon & overhead gantry arches
 * - Endless escalating Sectors (Level 01 -> 02 -> 03 -> ...) with sweeping laser barriers, combo multipliers, and hyper-boost
 * - Real arcade stakes: keeps looping and escalating until you clip a hazard -> shatter burst + Game Over + saved Personal Best
 * - Strictly < 25 draw calls via GPU instancing, DPR <= 2, IntersectionObserver pausing, and zero scroll hijacking
 */
export class TrenchGameEngine {
  private container: HTMLElement;
  private sound: SoundEngine;
  private onHudUpdate: (state: GameHudState) => void;

  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private skyMat: THREE.ShaderMaterial | null = null;

  private shipGroup: THREE.Group | null = null;
  private thrusterLeft: THREE.Mesh | null = null;
  private thrusterRight: THREE.Mesh | null = null;
  private shipShadow: THREE.Mesh | null = null;

  // Instanced architectural world (strictly <= 21 draw calls total!)
  private wallInstances: THREE.InstancedMesh | null = null;
  private ribLightInstances: THREE.InstancedMesh | null = null;
  private archInstances: THREE.InstancedMesh | null = null;
  private gateCoreInstances: THREE.InstancedMesh | null = null;
  private gateHaloInstances: THREE.InstancedMesh | null = null;
  private hazardCubeInstances: THREE.InstancedMesh | null = null;
  private hazardBeamInstances: THREE.InstancedMesh | null = null;
  private orbInstances: THREE.InstancedMesh | null = null;
  private shardInstances: THREE.InstancedMesh | null = null;

  private readonly colGateCoreActive = new THREE.Color(0x008ba2);
  private readonly colGateHaloActive = new THREE.Color(0x37cce3);
  private readonly colGatePassed = new THREE.Color(0x2cc896);
  private floorGrid: THREE.LineSegments | null = null;
  private speedLines: THREE.LineSegments | null = null;
  private speedLinesMat: THREE.LineBasicMaterial | null = null;
  private pulseRing: THREE.Mesh | null = null;
  private pulseRingMat: THREE.MeshBasicMaterial | null = null;
  private pulseScale = 0;

  private gates: GateEntity[] = [];
  private hazards: HazardEntity[] = [];
  private orbs: OrbEntity[] = [];
  private shards: ShatterShard[] = [];

  private geometries: THREE.BufferGeometry[] = [];
  private materials: THREE.Material[] = [];

  private mode: GameMode = 'autopilot';
  private score = 0;
  private bestScore = 0;
  private sector = 1;
  private gatesCleared = 0;
  private combo = 1;
  private runTime = 0;
  private boosting = false;
  private waveCounter = 0;

  // Ship physical state
  private shipX = 0;
  private shipY = 0.25;
  private shipVelX = 0;
  private shipVelY = 0;
  private targetX = 0;
  private targetY = 0.25;
  private shakeAmp = 0;
  private scrollDistance = 0;
  private elapsed = 0;

  // Input
  private keys = new Set<string>();
  private pointerActive = false;
  private pointerNormX = 0;
  private pointerNormY = 0;

  // Status banner
  private bannerText = 'Autopilot orbiting Sector 01. Launch flight to take the stick.';
  private bannerTone: 'neutral' | 'pass' | 'defect' = 'neutral';

  private rafId: number | null = null;
  private isVisible = false;
  private isTabVisible = true;
  private isDisposed = false;
  private reducedMotion = false;
  private isWebGL = false;
  private clock = new THREE.Clock();
  private hudEmitAccum = 0;

  private resizeObserver: ResizeObserver | null = null;
  private intersectionObserver: IntersectionObserver | null = null;

  private readonly PILLAR_COUNT = 64;
  private readonly ARCH_COUNT = 10;
  private readonly TRENCH_LENGTH = 176;
  private readonly GATE_POOL_SIZE = 5;
  private readonly GATE_SPACING = 34;
  private readonly CUBE_POOL_SIZE = 6;
  private readonly BEAM_POOL_SIZE = 4;
  private readonly ORB_POOL_SIZE = 5;
  private readonly SHARD_COUNT = 18;

  private pillarData: { x: number; z: number; h: number; w: number; d: number }[] = [];
  private archZs: number[] = [];
  private dummy = new THREE.Object3D();

  constructor(
    container: HTMLElement,
    sound: SoundEngine,
    onHudUpdate: (state: GameHudState) => void,
    onUnavailable?: () => void
  ) {
    this.container = container;
    this.sound = sound;
    this.onHudUpdate = onHudUpdate;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.bestScore = Number(window.localStorage.getItem(BEST_SCORE_KEY) || '0') || 0;

    if (!this.initWebGL()) {
      this.isWebGL = false;
      onUnavailable?.();
      this.emitHud();
      return;
    }

    this.isWebGL = true;
    this.buildLighting();
    this.buildOrbitalSkyAndTrench();
    this.buildStarfighter();
    this.buildEndlessEntities();
    this.bindEvents();
    this.handleResize();

    this.renderFrame(0.016);
    this.emitHud();
  }

  public startMission(): void {
    this.mode = 'playing';
    this.score = 0;
    this.sector = 1;
    this.gatesCleared = 0;
    this.combo = 1;
    this.runTime = 0;
    this.boosting = false;
    this.waveCounter = 0;
    this.shipX = 0;
    this.shipY = 0.25;
    this.shipVelX = 0;
    this.shipVelY = 0;
    this.targetX = 0;
    this.targetY = 0.25;
    this.shakeAmp = 0;
    this.shards = [];
    this.updateShardInstances();

    if (this.shipGroup) this.shipGroup.visible = true;
    if (this.shipShadow) this.shipShadow.visible = true;

    this.bannerText = 'Sector 01 live. Thread gates, dodge red barriers. One hit ends the run.';
    this.bannerTone = 'neutral';

    this.resetEndlessCourse();
    this.container.classList.add('is-playing');
    this.sound.setFlightMode(true);
    this.sound.playClick(580);
    this.emitHud();

    if (!this.reducedMotion && this.isVisible && this.isTabVisible) {
      this.clock.getDelta();
      this.startLoop();
    } else if (this.reducedMotion) {
      this.renderFrame(0.016);
    }
  }

  public exitToAutopilot(): void {
    this.mode = 'autopilot';
    this.boosting = false;
    this.keys.clear();
    this.pointerActive = false;
    if (this.shipGroup) this.shipGroup.visible = true;
    if (this.shipShadow) this.shipShadow.visible = true;
    this.container.classList.remove('is-playing');
    this.sound.setFlightMode(false);
    this.bannerText = 'Autopilot orbiting Sector 01. Launch flight to take the stick.';
    this.bannerTone = 'neutral';
    this.resetEndlessCourse();
    this.emitHud();
  }

  public getMode(): GameMode {
    return this.mode;
  }

  public getTelemetry(): SceneTelemetry {
    const info = this.renderer?.info.render;
    return {
      isWebGL: this.isWebGL,
      drawCalls: info?.calls ?? 0,
      triangles: info?.triangles ?? 0,
      reducedMotion: this.reducedMotion,
      paused: this.rafId === null,
      dpr: this.renderer?.getPixelRatio() ?? 1,
    };
  }

  public dispose(): void {
    if (this.isDisposed) return;
    this.isDisposed = true;
    this.stopLoop();
    this.unbindEvents();
    this.sound.setFlightMode(false);

    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
    this.geometries = [];
    this.materials = [];

    if (this.renderer) {
      const dom = this.renderer.domElement;
      this.renderer.dispose();
      if (dom.parentElement === this.container) this.container.removeChild(dom);
      this.renderer = null;
    }
  }

  private initWebGL(): boolean {
    try {
      const c = document.createElement('canvas');
      if (!c.getContext('webgl2') && !c.getContext('webgl')) return false;

      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
        stencil: false,
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setClearColor(0x060a0f, 1);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.domElement.className = 'trench-canvas';
      renderer.domElement.setAttribute('aria-label', 'Playable endless 3D Orbital Trench Run viewport');

      this.container.appendChild(renderer.domElement);
      this.renderer = renderer;

      this.scene = new THREE.Scene();
      this.scene.fog = new THREE.FogExp2(0x071017, 0.0115);

      const w = Math.max(this.container.clientWidth, 1);
      const h = Math.max(this.container.clientHeight, 1);
      this.camera = new THREE.PerspectiveCamera(48, w / h, 0.1, 260);
      this.camera.position.set(0, 2.25, 8.2);
      this.camera.lookAt(0, 0.45, -20);
      return true;
    } catch {
      return false;
    }
  }

  private buildLighting(): void {
    if (!this.scene) return;
    const hemi = new THREE.HemisphereLight(0xdff7fc, 0x0b121a, 0.95);
    const sunKey = new THREE.DirectionalLight(0xfaf5eb, 1.75);
    sunKey.position.set(12, 16, 10);
    const tealRim = new THREE.DirectionalLight(0x37cce3, 1.45);
    tealRim.position.set(-10, 5, -14);
    this.scene.add(hemi, sunKey, tealRim);
  }

  private buildOrbitalSkyAndTrench(): void {
    if (!this.scene) return;

    // 1. Custom GLSL Deep-Space Orbital Horizon Dome rendered last with depthTest for early-Z savings (1 draw call!)
    const skyGeo = new THREE.SphereGeometry(210, 20, 14);
    const skyMat = new THREE.ShaderMaterial({
      vertexShader: trenchSkyVert,
      fragmentShader: trenchSkyFrag,
      uniforms: {
        uTime: { value: 0 },
        uSector: { value: 1.0 },
        uBoost: { value: 0.0 },
      },
      side: THREE.BackSide,
      depthTest: true,
      depthWrite: false,
      fog: false,
    });
    this.geometries.push(skyGeo);
    this.materials.push(skyMat);
    this.skyMat = skyMat;
    const skyMesh = new THREE.Mesh(skyGeo, skyMat);
    skyMesh.renderOrder = 100;
    this.scene.add(skyMesh);

    // 2. Sculpted Obsidian Trench Floor (1 draw call)
    const floorGeo = new THREE.PlaneGeometry(32, 200);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x0a1017,
      roughness: 0.72,
      metalness: 0.35,
    });
    this.geometries.push(floorGeo);
    this.materials.push(floorMat);
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI * 0.5;
    floor.position.set(0, -1.75, -80);
    this.scene.add(floor);

    // 3. Vector Targeting-Computer Trench Floor Grid (1 draw call)
    const gridPts: number[] = [];
    const halfW = 9.4;
    for (let x = -halfW; x <= halfW; x += 2.35) {
      gridPts.push(x, -1.71, 14, x, -1.71, -162);
    }
    for (let z = 14; z >= -162; z -= 4) {
      gridPts.push(-halfW, -1.71, z, halfW, -1.71, z);
    }
    const gridGeo = new THREE.BufferGeometry();
    gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(gridPts, 3));
    const gridMat = new THREE.LineBasicMaterial({
      color: 0x1e8ba0,
      transparent: true,
      opacity: 0.38,
    });
    this.geometries.push(gridGeo);
    this.materials.push(gridMat);
    this.floorGrid = new THREE.LineSegments(gridGeo, gridMat);
    this.scene.add(this.floorGrid);

    // 4. Instanced Stepped Megastructure Trench Walls (1 draw call for 64 superstructure monoliths!)
    const pillarGeo = new THREE.BoxGeometry(1, 1, 1);
    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0x111a24,
      roughness: 0.42,
      metalness: 0.52,
    });
    this.geometries.push(pillarGeo);
    this.materials.push(pillarMat);
    this.wallInstances = new THREE.InstancedMesh(pillarGeo, pillarMat, this.PILLAR_COUNT);

    // 5. Instanced Luminous Architectural Light Ribs embedded on the trench walls (1 draw call!)
    const ribGeo = new THREE.BoxGeometry(0.14, 1, 0.35);
    const ribMat = new THREE.MeshBasicMaterial({
      color: 0x249cb2,
      transparent: true,
      opacity: 0.52,
    });
    this.geometries.push(ribGeo);
    this.materials.push(ribMat);
    this.ribLightInstances = new THREE.InstancedMesh(ribGeo, ribMat, this.PILLAR_COUNT);

    for (let i = 0; i < this.PILLAR_COUNT; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const tier = Math.floor(i / 2);
      const z = -tier * (this.TRENCH_LENGTH / (this.PILLAR_COUNT / 2)) + 10;
      const h = 4.6 + ((tier * 7) % 5) * 1.35;
      const w = 2.6 + ((tier * 3) % 3) * 0.7;
      const d = 4.1;
      const x = side * (9.2 + w * 0.5 + (tier % 2) * 0.45);
      this.pillarData.push({ x, z, h, w, d });
    }
    this.scene.add(this.wallInstances, this.ribLightInstances);

    // 6. Instanced Overhead Orbital Gantry Span Bridges streaking high overhead (1 draw call!)
    const archGeo = new THREE.BoxGeometry(22.5, 0.52, 1.3);
    const archMat = new THREE.MeshStandardMaterial({
      color: 0x152230,
      roughness: 0.38,
      metalness: 0.6,
    });
    this.geometries.push(archGeo);
    this.materials.push(archMat);
    this.archInstances = new THREE.InstancedMesh(archGeo, archMat, this.ARCH_COUNT);
    for (let i = 0; i < this.ARCH_COUNT; i++) {
      this.archZs.push(-i * (this.TRENCH_LENGTH / this.ARCH_COUNT) - 6);
    }
    this.scene.add(this.archInstances);

    this.updateTrenchArchitecture();

    // 7. Outer Peripheral Hyper-Speed Streaks (1 draw call, intensifies on boost / high sectors)
    const streakPts: number[] = [];
    for (let i = 0; i < 24; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const sx = side * (6.2 + ((i * 1.7) % 2.4));
      const sy = -0.3 + ((i * 2.3) % 4.4);
      const sz = -((i * 7.5) % 130);
      streakPts.push(sx, sy, sz, sx, sy, sz - 5.5);
    }
    const streakGeo = new THREE.BufferGeometry();
    streakGeo.setAttribute('position', new THREE.Float32BufferAttribute(streakPts, 3));
    this.speedLinesMat = new THREE.LineBasicMaterial({
      color: 0x37cce3,
      transparent: true,
      opacity: 0.16,
    });
    this.geometries.push(streakGeo);
    this.materials.push(this.speedLinesMat);
    this.speedLines = new THREE.LineSegments(streakGeo, this.speedLinesMat);
    this.scene.add(this.speedLines);

    // 8. Expanding gate-clear feedback ring (1 draw call)
    const ringGeo = new THREE.RingGeometry(1.55, 1.78, 32);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x2cc896,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
    });
    this.geometries.push(ringGeo);
    this.materials.push(ringMat);
    this.pulseRingMat = ringMat;
    this.pulseRing = new THREE.Mesh(ringGeo, ringMat);
    this.pulseRing.visible = false;
    this.scene.add(this.pulseRing);
  }

  /**
   * Sculpted tactile Folded S-Ribbon Orbital Starfighter (Warm Alabaster ceramic + Signal Teal crystal wings).
   */
  private buildStarfighter(): void {
    if (!this.scene) return;

    const ship = new THREE.Group();
    this.shipGroup = ship;

    const ceramicMat = new THREE.MeshStandardMaterial({
      color: 0xf5f2eb,
      roughness: 0.22,
      metalness: 0.18,
    });
    const tealMat = new THREE.MeshStandardMaterial({
      color: 0x008ba3,
      emissive: 0x053a47,
      emissiveIntensity: 0.72,
      roughness: 0.14,
      metalness: 0.42,
    });
    const canopyMat = new THREE.MeshStandardMaterial({
      color: 0x0c141c,
      emissive: 0x0b2a35,
      roughness: 0.08,
      metalness: 0.9,
    });
    const engineMat = new THREE.MeshBasicMaterial({
      color: 0x37cce3,
      transparent: true,
      opacity: 0.92,
    });
    this.materials.push(ceramicMat, tealMat, canopyMat, engineMat);

    // Sleek sculpted nose fuselage
    const hullGeo = new THREE.ConeGeometry(0.42, 2.2, 6);
    hullGeo.rotateX(-Math.PI * 0.5);
    hullGeo.scale(1.18, 0.52, 1.0);
    this.geometries.push(hullGeo);
    const hull = new THREE.Mesh(hullGeo, ceramicMat);
    hull.position.set(0, 0, -0.15);
    ship.add(hull);

    // Swept tactical S-Ribbon delta wings
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0.62);
    wingShape.lineTo(1.78, -0.32);
    wingShape.lineTo(1.56, -0.72);
    wingShape.lineTo(0.42, -0.28);
    wingShape.lineTo(-0.42, -0.28);
    wingShape.lineTo(-1.56, -0.72);
    wingShape.lineTo(-1.78, -0.32);
    wingShape.closePath();

    const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: 0.02,
      bevelThickness: 0.02,
    });
    wingGeo.rotateX(Math.PI * 0.5);
    this.geometries.push(wingGeo);
    const wings = new THREE.Mesh(wingGeo, tealMat);
    wings.position.set(0, 0.02, 0.14);
    ship.add(wings);

    // Dorsal Obsidian Glass cockpit canopy + vertical stabilizer
    const canopyGeo = new THREE.SphereGeometry(0.28, 16, 12);
    canopyGeo.scale(0.92, 0.54, 1.85);
    this.geometries.push(canopyGeo);
    const canopy = new THREE.Mesh(canopyGeo, canopyMat);
    canopy.position.set(0, 0.17, -0.06);
    ship.add(canopy);

    const finGeo = new THREE.BoxGeometry(0.06, 0.44, 0.64);
    this.geometries.push(finGeo);
    const fin = new THREE.Mesh(finGeo, ceramicMat);
    fin.position.set(0, 0.28, 0.5);
    fin.rotation.x = -0.38;
    ship.add(fin);

    // Twin cyan ion thrusters
    const coneGeo = new THREE.ConeGeometry(0.11, 0.68, 10);
    coneGeo.rotateX(Math.PI * 0.5);
    this.geometries.push(coneGeo);
    const tL = new THREE.Mesh(coneGeo, engineMat);
    tL.position.set(-0.34, -0.02, 1.02);
    const tR = new THREE.Mesh(coneGeo, engineMat);
    tR.position.set(0.34, -0.02, 1.02);
    this.thrusterLeft = tL;
    this.thrusterRight = tR;
    ship.add(tL, tR);

    // Grounded contact shadow on trench floor
    const shadowGeo = new THREE.CircleGeometry(1.2, 24);
    shadowGeo.rotateX(-Math.PI * 0.5);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x04151b,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
    });
    this.geometries.push(shadowGeo);
    this.materials.push(shadowMat);
    this.shipShadow = new THREE.Mesh(shadowGeo, shadowMat);
    this.shipShadow.position.set(0, -1.7, 0);
    this.scene.add(this.shipShadow);

    ship.position.set(0, 0.25, 0);
    this.scene.add(ship);
  }

  /**
   * Pooled endless loop entities: 5 instanced recycling gates (2 draw calls total), instanced cube + beam hazards, instanced orbs, and shatter shards.
   */
  private buildEndlessEntities(): void {
    if (!this.scene) return;

    const gateCoreGeo = new THREE.TorusGeometry(2.05, 0.09, 6, 8);
    gateCoreGeo.rotateZ(Math.PI / 8);
    const gateHaloGeo = new THREE.TorusGeometry(2.22, 0.028, 4, 8);
    gateHaloGeo.rotateZ(Math.PI / 8);

    // Base color MUST be white so per-instance colors multiply accurately
    const gateCoreMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.78 });
    const gateHaloMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 });
    this.geometries.push(gateCoreGeo, gateHaloGeo);
    this.materials.push(gateCoreMat, gateHaloMat);

    this.gateCoreInstances = new THREE.InstancedMesh(gateCoreGeo, gateCoreMat, this.GATE_POOL_SIZE);
    this.gateHaloInstances = new THREE.InstancedMesh(gateHaloGeo, gateHaloMat, this.GATE_POOL_SIZE);
    this.scene.add(this.gateCoreInstances, this.gateHaloInstances);

    for (let i = 0; i < this.GATE_POOL_SIZE; i++) {
      this.gates.push({
        label: FLIGHT_GATES[i % FLIGHT_GATES.length].code,
        targetX: 0,
        targetY: 0.3,
        z: -34 - i * this.GATE_SPACING,
        rotZ: 0,
        passed: false,
      });
    }

    // Instanced Signal Rust Hazard Octahedra (1 draw call)
    const cubeGeo = new THREE.OctahedronGeometry(0.84, 0);
    const cubeMat = new THREE.MeshStandardMaterial({
      color: 0xd4584a,
      emissive: 0x4f130d,
      emissiveIntensity: 0.75,
      roughness: 0.28,
      metalness: 0.3,
    });
    this.geometries.push(cubeGeo);
    this.materials.push(cubeMat);
    this.hazardCubeInstances = new THREE.InstancedMesh(cubeGeo, cubeMat, this.CUBE_POOL_SIZE);
    this.scene.add(this.hazardCubeInstances);

    // Instanced Sweeping Laser Trench Barriers (Sector 02+, 1 draw call)
    const beamGeo = new THREE.BoxGeometry(4.2, 0.36, 0.42);
    const beamMat = new THREE.MeshStandardMaterial({
      color: 0xd4584a,
      emissive: 0x8f2217,
      emissiveIntensity: 0.9,
      roughness: 0.2,
      metalness: 0.4,
    });
    this.geometries.push(beamGeo);
    this.materials.push(beamMat);
    this.hazardBeamInstances = new THREE.InstancedMesh(beamGeo, beamMat, this.BEAM_POOL_SIZE);
    this.scene.add(this.hazardBeamInstances);

    // Instanced Verified Pine Boost Orbs (1 draw call)
    const orbGeo = new THREE.OctahedronGeometry(0.38, 1);
    const orbMat = new THREE.MeshBasicMaterial({ color: 0x2cc896, transparent: true, opacity: 0.94 });
    this.geometries.push(orbGeo);
    this.materials.push(orbMat);
    this.orbInstances = new THREE.InstancedMesh(orbGeo, orbMat, this.ORB_POOL_SIZE);
    this.scene.add(this.orbInstances);

    // Instanced Game Over Shatter Shards (1 draw call)
    const shardGeo = new THREE.TetrahedronGeometry(0.24, 0);
    const shardMat = new THREE.MeshStandardMaterial({
      color: 0x37cce3,
      emissive: 0x165e6b,
      roughness: 0.25,
    });
    this.geometries.push(shardGeo);
    this.materials.push(shardMat);
    this.shardInstances = new THREE.InstancedMesh(shardGeo, shardMat, this.SHARD_COUNT);
    this.scene.add(this.shardInstances);

    for (let i = 0; i < this.CUBE_POOL_SIZE; i++) {
      this.hazards.push({
        x: 0, y: 0, z: -50 - i * 28, baseX: 0, baseY: 0,
        moveAmpX: 0, moveAmpY: 0, moveFreq: 1.5, phase: i, rot: 0,
        kind: 'cube', width: 1.05, height: 1.05,
      });
    }
    for (let i = 0; i < this.BEAM_POOL_SIZE; i++) {
      this.hazards.push({
        x: 0, y: -50, z: -64 - i * 42, baseX: 0, baseY: 0.2,
        moveAmpX: 2.2, moveAmpY: 0, moveFreq: 1.7, phase: i * 1.4, rot: 0,
        kind: 'beam', width: 2.15, height: 0.42,
      });
    }
    for (let i = 0; i < this.ORB_POOL_SIZE; i++) {
      this.orbs.push({ x: 0, y: 0.4, z: -20 - i * this.GATE_SPACING, rot: i, collected: false });
    }

    this.resetEndlessCourse();
    this.updateShardInstances();
  }

  private getWaveCoordinates(waveIdx: number): [number, number] {
    const patterns: [number, number][] = [
      [0.0, 0.3],
      [-2.8, 0.8],
      [2.8, 0.2],
      [-2.1, 1.35],
      [2.4, 1.0],
      [-3.1, 0.3],
      [1.8, 1.45],
      [0.0, 0.55],
    ];
    return patterns[waveIdx % patterns.length];
  }

  private configureGate(gate: GateEntity, z: number, waveIdx: number): void {
    const [gx, gy] = this.getWaveCoordinates(waveIdx);
    const spec = FLIGHT_GATES[waveIdx % FLIGHT_GATES.length];
    gate.label = `${spec.index} ${spec.code}`;
    gate.targetX = gx;
    gate.targetY = gy;
    gate.z = z;
    gate.rotZ = 0;
    gate.passed = false;
  }

  private configureHazard(h: HazardEntity, z: number, waveIdx: number): void {
    const [gx, gy] = this.getWaveCoordinates(waveIdx);
    h.z = z;
    h.phase = waveIdx * 1.15;

    if (h.kind === 'cube') {
      // Positioned cleanly offset from the gate aperture so a sharp weave is always fair
      h.baseX = gx >= 0 ? -2.3 - (waveIdx % 2) * 0.7 : 2.3 + (waveIdx % 2) * 0.7;
      h.baseY = gy > 0.75 ? -0.1 : 1.05;
      h.moveAmpX = this.sector >= 2 ? Math.min(1.8, 0.65 + (this.sector - 2) * 0.35) : 0;
      h.moveAmpY = this.sector >= 3 ? 0.45 : 0;
      h.moveFreq = 1.35 + this.sector * 0.22;
      h.x = h.baseX;
      h.y = h.baseY;
    } else {
      // Horizontal laser barrier activates from Sector 02 onward; tucked away cleanly in Sector 01
      if (this.sector < 2 && this.mode === 'playing') {
        h.baseY = -40;
        h.y = -40;
      } else {
        h.baseX = gx >= 0 ? -2.1 : 2.1;
        h.baseY = waveIdx % 2 === 0 ? -0.35 : 1.55;
        h.moveAmpX = 1.6 + Math.min(1.2, (this.sector - 1) * 0.28);
        h.moveAmpY = 0;
        h.moveFreq = 1.2 + this.sector * 0.18;
        h.x = h.baseX;
        h.y = h.baseY;
      }
    }
  }

  private resetEndlessCourse(): void {
    this.waveCounter = 0;
    this.gates.forEach((g, i) => {
      this.configureGate(g, -34 - i * this.GATE_SPACING, this.waveCounter++);
    });

    let cubeIdx = 0;
    let beamIdx = 0;
    this.hazards.forEach((h) => {
      if (h.kind === 'cube') {
        this.configureHazard(h, -51 - cubeIdx * 28, cubeIdx);
        cubeIdx++;
      } else {
        this.configureHazard(h, -66 - beamIdx * 42, beamIdx + 2);
        beamIdx++;
      }
    });

    this.orbs.forEach((orb, i) => {
      const [gx, gy] = this.getWaveCoordinates(i);
      orb.x = gx * 0.7;
      orb.y = gy + 0.12;
      orb.z = -20 - i * this.GATE_SPACING;
      orb.collected = false;
    });

    this.updateEntityInstances();
  }

  private updateTrenchArchitecture(): void {
    if (this.wallInstances && this.ribLightInstances) {
      for (let i = 0; i < this.PILLAR_COUNT; i++) {
        const p = this.pillarData[i];
        this.dummy.position.set(p.x, -1.75 + p.h * 0.5, p.z);
        this.dummy.rotation.set(0, 0, 0);
        this.dummy.scale.set(p.w, p.h, p.d);
        this.dummy.updateMatrix();
        this.wallInstances.setMatrixAt(i, this.dummy.matrix);

        // Luminous inner rim strip on inner trench face
        const innerX = p.x > 0 ? p.x - p.w * 0.5 - 0.04 : p.x + p.w * 0.5 + 0.04;
        this.dummy.position.set(innerX, -1.75 + p.h * 0.52, p.z);
        this.dummy.scale.set(1, p.h * 0.78, 1);
        this.dummy.updateMatrix();
        this.ribLightInstances.setMatrixAt(i, this.dummy.matrix);
      }
      this.wallInstances.instanceMatrix.needsUpdate = true;
      this.ribLightInstances.instanceMatrix.needsUpdate = true;
    }

    if (this.archInstances) {
      for (let i = 0; i < this.ARCH_COUNT; i++) {
        this.dummy.position.set(0, 6.8 + (i % 2) * 1.15, this.archZs[i]);
        this.dummy.rotation.set(0, 0, 0);
        this.dummy.scale.set(1, 1, 1);
        this.dummy.updateMatrix();
        this.archInstances.setMatrixAt(i, this.dummy.matrix);
      }
      this.archInstances.instanceMatrix.needsUpdate = true;
    }
  }

  private updateEntityInstances(): void {
    if (this.gateCoreInstances && this.gateHaloInstances) {
      for (let i = 0; i < this.gates.length; i++) {
        const g = this.gates[i];
        this.dummy.position.set(g.targetX, g.targetY, g.z);
        this.dummy.rotation.set(0, 0, g.rotZ);
        this.dummy.scale.setScalar(1);
        this.dummy.updateMatrix();
        this.gateCoreInstances.setMatrixAt(i, this.dummy.matrix);
        this.gateHaloInstances.setMatrixAt(i, this.dummy.matrix);
        this.gateCoreInstances.setColorAt(i, g.passed ? this.colGatePassed : this.colGateCoreActive);
        this.gateHaloInstances.setColorAt(i, g.passed ? this.colGatePassed : this.colGateHaloActive);
      }
      this.gateCoreInstances.instanceMatrix.needsUpdate = true;
      this.gateHaloInstances.instanceMatrix.needsUpdate = true;
      if (this.gateCoreInstances.instanceColor) this.gateCoreInstances.instanceColor.needsUpdate = true;
      if (this.gateHaloInstances.instanceColor) this.gateHaloInstances.instanceColor.needsUpdate = true;
    }

    let ci = 0;
    let bi = 0;
    for (const h of this.hazards) {
      if (h.kind === 'cube' && this.hazardCubeInstances) {
        this.dummy.position.set(h.x, h.y, h.z);
        this.dummy.rotation.set(h.rot, h.rot * 0.75, 0);
        this.dummy.scale.setScalar(1);
        this.dummy.updateMatrix();
        this.hazardCubeInstances.setMatrixAt(ci++, this.dummy.matrix);
      } else if (h.kind === 'beam' && this.hazardBeamInstances) {
        if (h.y < -15) {
          this.dummy.position.set(0, -100, 0);
          this.dummy.scale.setScalar(0.001);
        } else {
          this.dummy.position.set(h.x, h.y, h.z);
          this.dummy.rotation.set(0, 0, 0);
          this.dummy.scale.set(1, 1, 1);
        }
        this.dummy.updateMatrix();
        this.hazardBeamInstances.setMatrixAt(bi++, this.dummy.matrix);
      }
    }
    if (this.hazardCubeInstances) this.hazardCubeInstances.instanceMatrix.needsUpdate = true;
    if (this.hazardBeamInstances) this.hazardBeamInstances.instanceMatrix.needsUpdate = true;

    if (this.orbInstances) {
      this.orbs.forEach((orb, i) => {
        if (orb.collected) {
          this.dummy.position.set(0, -100, 0);
          this.dummy.scale.setScalar(0.001);
        } else {
          this.dummy.position.set(orb.x, orb.y, orb.z);
          this.dummy.rotation.set(0, orb.rot, 0);
          this.dummy.scale.setScalar(1);
        }
        this.dummy.updateMatrix();
        this.orbInstances!.setMatrixAt(i, this.dummy.matrix);
      });
      this.orbInstances.instanceMatrix.needsUpdate = true;
    }
    this.dummy.rotation.set(0, 0, 0);
    this.dummy.scale.setScalar(1);
  }

  private spawnShatterBurst(x: number, y: number): void {
    this.shards = [];
    for (let i = 0; i < this.SHARD_COUNT; i++) {
      const a = (i / this.SHARD_COUNT) * Math.PI * 2;
      const spd = 2.8 + (i % 5) * 1.4;
      this.shards.push({
        x,
        y,
        z: 0,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd + 1.5,
        vz: (Math.random() - 0.5) * 6,
        rx: i,
        ry: i * 0.7,
        life: 1.0,
      });
    }
  }

  private updateShardInstances(dt = 0): void {
    if (!this.shardInstances) return;
    for (let i = 0; i < this.SHARD_COUNT; i++) {
      const s = this.shards[i];
      if (!s || s.life <= 0) {
        this.dummy.position.set(0, -100, 0);
        this.dummy.scale.setScalar(0.001);
      } else {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.z += s.vz * dt;
        s.vy -= 5.2 * dt;
        s.rx += 5.5 * dt;
        s.ry += 4.2 * dt;
        s.life = Math.max(0, s.life - dt * 1.1);
        this.dummy.position.set(s.x, s.y, s.z);
        this.dummy.rotation.set(s.rx, s.ry, 0);
        this.dummy.scale.setScalar(s.life);
      }
      this.dummy.updateMatrix();
      this.shardInstances.setMatrixAt(i, this.dummy.matrix);
    }
    this.shardInstances.instanceMatrix.needsUpdate = true;
  }

  private triggerGameOver(reason: string): void {
    this.mode = 'gameover';
    this.boosting = false;
    this.shakeAmp = 0.65;
    if (this.shipGroup) this.shipGroup.visible = false;
    if (this.shipShadow) this.shipShadow.visible = false;
    this.spawnShatterBurst(this.shipX, this.shipY);

    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      window.localStorage.setItem(BEST_SCORE_KEY, String(this.bestScore));
    }

    this.container.classList.remove('is-playing');
    this.sound.setFlightMode(false);
    this.sound.playGameOverImpact();
    const sectorCode = String(this.sector).padStart(2, '0');
    this.bannerText = `${reason} Final score ${this.score} in Sector ${sectorCode}.`;
    this.bannerTone = 'defect';
    this.emitHud();
  }

  private triggerGateRing(x: number, y: number): void {
    if (!this.pulseRing || !this.pulseRingMat) return;
    this.pulseRing.position.set(x, y, -0.6);
    this.pulseScale = 0.65;
    this.pulseRing.scale.setScalar(this.pulseScale);
    this.pulseRingMat.opacity = 0.92;
    this.pulseRing.visible = true;
  }

  private renderFrame(dt: number): void {
    if (!this.renderer || !this.scene || !this.camera || !this.shipGroup) return;
    const cdt = Math.min(dt, 0.05);
    if (!this.reducedMotion) this.elapsed += cdt;

    const activePlay = this.mode === 'playing';
    const isBoost = activePlay && this.boosting;

    // Escalating forward speed per Sector level
    const sectorBaseSpeed = 24 + (this.sector - 1) * 5.2;
    const forwardSpeed = this.reducedMotion
      ? 0
      : this.mode === 'autopilot'
        ? 19
        : this.mode === 'gameover'
          ? 6
          : Math.min(58, sectorBaseSpeed + (isBoost ? 14 : 0));

    if (activePlay) {
      this.runTime += cdt;
      this.score += Math.round(forwardSpeed * cdt * 0.45 * this.combo);
    }

    if (this.skyMat) {
      this.skyMat.uniforms.uTime.value = this.elapsed;
      this.skyMat.uniforms.uSector.value = this.sector;
      this.skyMat.uniforms.uBoost.value = isBoost ? 1.0 : 0.0;
    }

    // 1. Flight steering
    if (this.mode === 'autopilot') {
      const upcoming = this.gates
        .filter((g) => !g.passed && g.z < 1)
        .sort((a, b) => b.z - a.z)[0];
      if (upcoming) {
        this.targetX = upcoming.targetX;
        this.targetY = upcoming.targetY;
      }
    } else if (activePlay) {
      const kbSpeed = 6.8;
      let kx = 0;
      let ky = 0;
      if (this.keys.has('arrowleft') || this.keys.has('a')) kx -= 1;
      if (this.keys.has('arrowright') || this.keys.has('d')) kx += 1;
      if (this.keys.has('arrowup') || this.keys.has('w')) ky += 1;
      if (this.keys.has('arrowdown') || this.keys.has('s')) ky -= 1;

      if (kx !== 0 || ky !== 0) {
        this.pointerActive = false;
        this.targetX += kx * kbSpeed * cdt;
        this.targetY += ky * kbSpeed * cdt;
      } else if (this.pointerActive) {
        this.targetX = this.pointerNormX * 4.7;
        this.targetY = 0.55 + this.pointerNormY * 1.55;
      }
      this.targetX = Math.max(-4.8, Math.min(4.8, this.targetX));
      this.targetY = Math.max(-0.65, Math.min(2.25, this.targetY));
    }

    // 2. Spring banking kinematics
    const k = activePlay ? 48 : 16;
    const damp = activePlay ? 9.0 : 5.4;
    this.shipVelX += (this.targetX - this.shipX) * k * cdt;
    this.shipVelY += (this.targetY - this.shipY) * k * cdt;
    this.shipVelX *= Math.exp(-damp * cdt);
    this.shipVelY *= Math.exp(-damp * cdt);
    this.shipX += this.shipVelX * cdt;
    this.shipY += this.shipVelY * cdt;

    const bob = this.reducedMotion ? 0 : Math.sin(this.scrollDistance * 0.14) * 0.055;
    this.shipGroup.position.set(this.shipX, this.shipY + bob, 0);
    this.shipGroup.rotation.z = Math.max(-0.66, Math.min(0.66, -this.shipVelX * 0.09));
    this.shipGroup.rotation.x = Math.max(-0.34, Math.min(0.34, this.shipVelY * 0.06));
    this.shipGroup.rotation.y = Math.max(-0.24, Math.min(0.24, -this.shipVelX * 0.03));

    if (this.shipShadow) {
      this.shipShadow.position.set(this.shipX, -1.7, 0);
      this.shipShadow.scale.setScalar(Math.max(0.42, 1.0 - (this.shipY + 0.6) * 0.18));
    }

    const flame = isBoost ? 1.65 + Math.sin(this.elapsed * 32) * 0.22 : 0.95 + Math.sin(this.elapsed * 18) * 0.08;
    this.thrusterLeft?.scale.set(isBoost ? 1.28 : 1, isBoost ? 1.28 : 1, flame);
    this.thrusterRight?.scale.set(isBoost ? 1.28 : 1, isBoost ? 1.28 : 1, flame);

    // 3. Scroll architectural trench, gantry arches, grid, and peripheral speed streaks
    const dz = forwardSpeed * cdt;
    this.scrollDistance += dz;

    if (this.floorGrid) this.floorGrid.position.z = this.scrollDistance % 4;
    if (this.speedLines && this.speedLinesMat) {
      this.speedLines.position.z = (this.scrollDistance * 1.4) % 30;
      this.speedLinesMat.opacity = isBoost ? 0.45 : Math.min(0.34, 0.12 + (this.sector - 1) * 0.06);
    }

    for (let i = 0; i < this.PILLAR_COUNT; i++) {
      this.pillarData[i].z += dz;
      if (this.pillarData[i].z > 14) this.pillarData[i].z -= this.TRENCH_LENGTH;
    }
    for (let i = 0; i < this.ARCH_COUNT; i++) {
      this.archZs[i] += dz;
      if (this.archZs[i] > 14) this.archZs[i] -= this.TRENCH_LENGTH;
    }
    this.updateTrenchArchitecture();

    // 4. Endless Recycling Gates + Sector Level-Up Loop
    for (const gate of this.gates) {
      gate.z += dz;
      if (!gate.passed) {
        gate.rotZ = Math.sin(this.elapsed * 1.4 + gate.targetX) * 0.07;
      }

      if (!gate.passed && gate.z >= -0.45 && gate.z <= 1.25) {
        const dist = Math.hypot(this.shipX - gate.targetX, this.shipY - gate.targetY);
        if (dist <= 2.3) {
          gate.passed = true;
          this.triggerGateRing(gate.targetX, gate.targetY);

          if (activePlay) {
            this.gatesCleared += 1;
            this.combo = Math.min(5, this.combo + 1);
            this.score += 120 * this.combo;

            // Every 5 gates -> escalate Sector level endlessly!
            const nextSector = Math.floor(this.gatesCleared / 5) + 1;
            if (nextSector > this.sector) {
              this.sector = nextSector;
              const sectorCode = String(this.sector).padStart(2, '0');
              this.bannerText = `Sector ${sectorCode} engaged. Velocity and barriers escalated.`;
              this.bannerTone = 'pass';
              this.sound.playSectorAdvance();
            } else {
              this.bannerText = `Gate cleared (${gate.label}) +${120 * this.combo} pts (${this.combo}x combo)`;
              this.bannerTone = 'pass';
              this.sound.playGatePass(this.gatesCleared - 1);
            }
            this.emitHud();
          }
        }
      }

      if (gate.z > 10) {
        if (activePlay && !gate.passed) {
          this.combo = 1;
        }
        const farthestZ = Math.min(...this.gates.map((g) => g.z));
        this.configureGate(gate, farthestZ - this.GATE_SPACING, this.waveCounter++);
      }
    }

    // 5. Endless Escalating Hazards -> 1-Hit Real Game Over!
    for (const h of this.hazards) {
      h.z += dz;
      h.rot += (1.3 + this.sector * 0.25) * cdt;

      if (h.y > -15) {
        h.x = h.baseX + Math.sin(this.elapsed * h.moveFreq + h.phase) * h.moveAmpX;
        h.y = h.baseY + Math.cos(this.elapsed * h.moveFreq + h.phase) * h.moveAmpY;
      }

      if (activePlay && h.y > -15 && h.z >= -0.78 && h.z <= 0.78) {
        const hitX = Math.abs(this.shipX - h.x) < h.width;
        const hitY = Math.abs(this.shipY - h.y) < h.height;
        if (hitX && hitY) {
          this.triggerGameOver(h.kind === 'beam' ? 'Laser barrier impact.' : 'Hull impact on defect block.');
          break;
        }
      }

      if (h.z > 12) {
        const farthestH = Math.min(...this.hazards.filter((x) => x.kind === h.kind).map((x) => x.z));
        const spacing = h.kind === 'beam' ? Math.max(28, 44 - this.sector * 2.5) : Math.max(20, 30 - this.sector * 1.4);
        this.configureHazard(h, farthestH - spacing, this.waveCounter);
      }
    }

    // 6. Endless Boost Orbs
    for (const orb of this.orbs) {
      orb.z += dz;
      orb.rot += 2.4 * cdt;

      if (activePlay && !orb.collected && orb.z >= -0.8 && orb.z <= 0.9) {
        if (Math.hypot(this.shipX - orb.x, this.shipY - orb.y) < 1.35) {
          orb.collected = true;
          this.score += 65 * this.combo;
          this.sound.playOrbPickup();
          this.emitHud();
        }
      }

      if (orb.z > 10) {
        const farthestO = Math.min(...this.orbs.map((o) => o.z));
        const [gx, gy] = this.getWaveCoordinates(this.waveCounter);
        orb.x = gx * 0.72;
        orb.y = gy + 0.14;
        orb.z = farthestO - this.GATE_SPACING;
        orb.collected = false;
      }
    }

    this.updateEntityInstances();
    if (this.shards.length > 0) this.updateShardInstances(cdt);

    // Expanding gate shockwave ring
    if (this.pulseRing && this.pulseRing.visible && this.pulseRingMat) {
      this.pulseScale += cdt * 5.6;
      this.pulseRing.scale.setScalar(this.pulseScale);
      this.pulseRingMat.opacity = Math.max(0, this.pulseRingMat.opacity - cdt * 2.4);
      if (this.pulseRingMat.opacity <= 0.01) this.pulseRing.visible = false;
    }

    // 7. Dynamic Camera Follow + Boost FOV + Recoil Shake
    this.shakeAmp *= Math.exp(-8.0 * cdt);
    const sx = (Math.random() - 0.5) * this.shakeAmp;
    const sy = (Math.random() - 0.5) * this.shakeAmp;

    this.camera.position.x += (this.shipX * 0.44 - this.camera.position.x) * Math.min(1, 5.5 * cdt);
    this.camera.position.y += (2.1 + this.shipY * 0.34 - this.camera.position.y) * Math.min(1, 5.5 * cdt);
    this.camera.position.x += sx;
    this.camera.position.y += sy;

    const targetFov = isBoost ? 57 : Math.min(54, 48 + (this.sector - 1) * 1.1);
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, 6.0 * cdt);
      this.camera.updateProjectionMatrix();
    }
    this.camera.lookAt(this.shipX * 0.45, this.shipY * 0.36 + 0.25, -20);

    if (activePlay) {
      this.hudEmitAccum += cdt;
      if (this.hudEmitAccum >= 0.1) {
        this.hudEmitAccum = 0;
        this.emitHud();
      }
    }

    this.renderer.render(this.scene, this.camera);
  }

  private emitHud(): void {
    const upcoming = this.gates
      .filter((g) => !g.passed && g.z < 1)
      .sort((a, b) => b.z - a.z)[0];
    const baseKts = 320 + (this.sector - 1) * 85;

    this.onHudUpdate({
      mode: this.mode,
      score: this.score,
      bestScore: Math.max(this.bestScore, this.score),
      sector: this.sector,
      gatesCleared: this.gatesCleared,
      combo: this.combo,
      speedKts: this.mode === 'playing' ? (this.boosting ? baseKts + 210 : baseKts) : 290,
      boosting: this.boosting,
      elapsedSec: Number(this.runTime.toFixed(1)),
      nextGateLabel: upcoming?.label ?? '01 yuv420p',
      bannerText: this.bannerText,
      bannerTone: this.bannerTone,
    });
  }

  private startLoop(): void {
    if (this.rafId !== null || this.isDisposed || this.reducedMotion) return;
    this.clock.start();
    const tick = () => {
      if (this.isDisposed || !this.isVisible || !this.isTabVisible) {
        this.rafId = null;
        return;
      }
      this.renderFrame(this.clock.getDelta());
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  private stopLoop(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private updatePointer(clientX: number, clientY: number): void {
    const rect = this.container.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    this.pointerNormX = Math.max(-1, Math.min(1, ((clientX - rect.left) / rect.width) * 2 - 1));
    this.pointerNormY = Math.max(-1, Math.min(1, -(((clientY - rect.top) / rect.height) * 2 - 1)));
    this.pointerActive = true;
  }

  private handlePointerMove = (e: PointerEvent): void => {
    if (this.mode !== 'playing') return;
    this.updatePointer(e.clientX, e.clientY);
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.mode !== 'playing') return;
    this.updatePointer(e.clientX, e.clientY);
    if (e.pointerType === 'mouse' && e.button === 0) this.boosting = true;
  };

  private handlePointerUp = (): void => {
    this.boosting = false;
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    const key = e.key.toLowerCase();
    if (this.mode === 'gameover' && (key === 'enter' || key === 'r')) {
      e.preventDefault();
      this.startMission();
      return;
    }
    if (this.mode !== 'playing') return;
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
      e.preventDefault();
    }
    if (key === 'escape') {
      this.exitToAutopilot();
      return;
    }
    if (key === ' ') this.boosting = true;
    this.keys.add(key);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    const key = e.key.toLowerCase();
    if (key === ' ') this.boosting = false;
    this.keys.delete(key);
  };

  private handleVisibility = (): void => {
    this.isTabVisible = document.visibilityState === 'visible';
    if (this.isTabVisible && this.isVisible && !this.reducedMotion) {
      this.clock.getDelta();
      this.startLoop();
    } else if (!this.isTabVisible) {
      this.stopLoop();
    }
  };

  private handleResize = (): void => {
    if (!this.renderer || !this.camera) return;
    const w = Math.max(this.container.clientWidth, 1);
    const h = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);
    if (this.reducedMotion) this.renderFrame(0);
  };

  private bindEvents(): void {
    this.container.addEventListener('pointermove', this.handlePointerMove, { passive: true });
    this.container.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointerup', this.handlePointerUp, { passive: true });
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    document.addEventListener('visibilitychange', this.handleVisibility);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    this.intersectionObserver = new IntersectionObserver(
      (entries) => {
        this.isVisible = Boolean(entries[0]?.isIntersecting);
        if (this.isVisible && this.isTabVisible && !this.reducedMotion) {
          this.clock.getDelta();
          this.startLoop();
          if (this.mode === 'playing') this.sound.setFlightMode(true);
        } else if (!this.isVisible) {
          this.stopLoop();
          if (this.mode === 'playing') this.sound.setFlightMode(false);
        }
      },
      { threshold: 0.05 }
    );
    this.intersectionObserver.observe(this.container);
  }

  private unbindEvents(): void {
    this.container.removeEventListener('pointermove', this.handlePointerMove);
    this.container.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    document.removeEventListener('visibilitychange', this.handleVisibility);
    this.resizeObserver?.disconnect();
    this.intersectionObserver?.disconnect();
  }
}
