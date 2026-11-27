import * as THREE from 'three';
import ribbonVert from './shaders/ribbon.vert.glsl?raw';
import ribbonFrag from './shaders/ribbon.frag.glsl?raw';
import shadowVert from './shaders/shadow.vert.glsl?raw';
import shadowFrag from './shaders/shadow.frag.glsl?raw';

export interface SceneTelemetry {
  isWebGL: boolean;
  drawCalls: number;
  triangles: number;
  reducedMotion: boolean;
  paused: boolean;
  dpr: number;
}

interface SpringState {
  value: number;
  velocity: number;
  target: number;
}

export class HeroScene {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private monolithGroup: THREE.Group | null = null;
  private orbitalGroup: THREE.Group | null = null;
  private ribbonMaterial: THREE.ShaderMaterial | null = null;
  private shadowMaterial: THREE.ShaderMaterial | null = null;
  private geometries: THREE.BufferGeometry[] = [];
  private materials: THREE.Material[] = [];

  private rafId: number | null = null;
  private isVisible = true;
  private isTabVisible = true;
  private isDisposed = false;
  private reducedMotion = false;
  private isWebGL = false;

  private clock = new THREE.Clock();
  private elapsed = 0;

  private springPointerX: SpringState = { value: 0, velocity: 0, target: 0 };
  private springPointerY: SpringState = { value: 0, velocity: 0, target: 0 };
  private springDragX: SpringState = { value: 0, velocity: 0, target: 0 };
  private springDragY: SpringState = { value: 0, velocity: 0, target: 0 };
  private springScroll: SpringState = { value: 0, velocity: 0, target: 0 };

  private isDragging = false;
  private dragStartX = 0;
  private dragStartY = 0;

  private resizeObserver: ResizeObserver | null = null;
  private intersectionObserver: IntersectionObserver | null = null;
  private mediaQuery: MediaQueryList | null = null;

  constructor(container: HTMLElement, onUnavailable?: () => void) {
    this.container = container;
    this.mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.reducedMotion = this.mediaQuery.matches;

    if (!this.initWebGL()) {
      this.isWebGL = false;
      onUnavailable?.();
      return;
    }

    this.isWebGL = true;
    this.buildMonolith();
    this.buildArchitecturalOrbits();
    this.buildGroundShadow();
    this.bindEvents();
    this.handleResize();

    this.renderFrame(0.016);
    if (!this.reducedMotion) this.startLoop();
  }

  public setScrollProgress(progress: number): void {
    this.springScroll.target = Math.max(0, Math.min(1, progress));
    if (this.reducedMotion && this.isWebGL) {
      this.springScroll.value = this.springScroll.target;
      this.renderFrame(0);
    }
  }

  public setActiveTier(tierIndex: number): void {
    if (this.ribbonMaterial) {
      this.ribbonMaterial.uniforms.uActiveTier.value = tierIndex;
    }
    if (!this.reducedMotion && tierIndex >= 0) {
      this.springDragY.velocity += (1 - tierIndex) * 0.16 * 5.0;
      this.springDragX.velocity += 0.85;
    } else if (this.reducedMotion && this.isWebGL) {
      this.renderFrame(0);
    }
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
        alpha: true,
        powerPreference: 'high-performance',
        stencil: false,
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setClearColor(0x000000, 0);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.domElement.className = 'scene-canvas';
      renderer.domElement.setAttribute('aria-hidden', 'true');

      this.container.appendChild(renderer.domElement);
      this.renderer = renderer;

      this.scene = new THREE.Scene();
      const w = Math.max(this.container.clientWidth, 1);
      const h = Math.max(this.container.clientHeight, 1);
      this.camera = new THREE.PerspectiveCamera(31, w / h, 0.1, 40);
      this.camera.position.set(0, 0.04, 6.85);
      this.camera.lookAt(0, -0.02, 0);
      return true;
    } catch {
      return false;
    }
  }

  private buildMonolith(): void {
    if (!this.scene) return;

    const group = new THREE.Group();
    this.monolithGroup = group;

    const ribbonMat = new THREE.ShaderMaterial({
      vertexShader: ribbonVert,
      fragmentShader: ribbonFrag,
      uniforms: {
        uTime: { value: 0 },
        uScroll: { value: 0 },
        uThemeBlend: { value: 0 },
        uActiveTier: { value: -1 },
        uPointer: { value: new THREE.Vector2(0, 0) },
        uReducedMotion: { value: this.reducedMotion ? 1.0 : 0.0 },
      },
      side: THREE.FrontSide,
    });
    this.ribbonMaterial = ribbonMat;
    this.materials.push(ribbonMat);

    const scale = 3.16 / 1078;
    const cx = 343;
    const cy = 539;
    const pt = (x: number, y: number): [number, number] => [(x - cx) * scale, (cy - y) * scale];

    const facets = [
      {
        points: [pt(448, 4), pt(632, 4), pt(648, 134), pt(344, 398), pt(186, 344)],
        depth: 0.14,
        zOffset: -0.15,
        tiltX: 0.025,
        tiltY: -0.06,
        tier: 0,
        facetKind: 2,
        edgeColor: 0x37cce3,
        edgeOpacity: 0.28,
      },
      {
        points: [pt(4, 274), pt(454, 0), pt(214, 360), pt(4, 294)],
        depth: 0.17,
        zOffset: 0.03,
        tiltX: -0.02,
        tiltY: 0.045,
        tier: 0,
        facetKind: 0,
        edgeColor: 0x7ce9f8,
        edgeOpacity: 0.36,
      },
      {
        points: [pt(0, 274), pt(686, 502), pt(686, 754), pt(0, 526)],
        depth: 0.22,
        zOffset: 0.18,
        tiltX: 0,
        tiltY: 0,
        tier: 1,
        facetKind: 0,
        edgeColor: 0x9cf2fd,
        edgeOpacity: 0.44,
      },
      {
        points: [pt(360, 626), pt(622, 718), pt(228, 1078), pt(56, 1078), pt(40, 926)],
        depth: 0.18,
        zOffset: -0.09,
        tiltX: -0.02,
        tiltY: 0.04,
        tier: 2,
        facetKind: 1,
        edgeColor: 0x37cce3,
        edgeOpacity: 0.26,
      },
    ];

    for (const spec of facets) {
      const shape = new THREE.Shape();
      spec.points.forEach(([x, y], idx) => (idx === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y)));
      shape.closePath();

      const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
        depth: spec.depth,
        bevelEnabled: true,
        bevelSegments: 5,
        steps: 1,
        bevelSize: 0.024,
        bevelThickness: 0.028,
      });
      extrudeGeo.translate(0, 0, -spec.depth * 0.5);

      const count = extrudeGeo.attributes.position.count;
      extrudeGeo.setAttribute('aTier', new THREE.BufferAttribute(new Float32Array(count).fill(spec.tier), 1));
      extrudeGeo.setAttribute('aFacetKind', new THREE.BufferAttribute(new Float32Array(count).fill(spec.facetKind), 1));
      this.geometries.push(extrudeGeo);

      const facetGroup = new THREE.Group();
      facetGroup.position.set(0, 0, spec.zOffset);
      facetGroup.rotation.set(spec.tiltX, spec.tiltY, 0);
      facetGroup.add(new THREE.Mesh(extrudeGeo, ribbonMat));

      const edgesGeo = new THREE.EdgesGeometry(extrudeGeo, 28);
      const edgeMat = new THREE.LineBasicMaterial({
        color: spec.edgeColor,
        transparent: true,
        opacity: spec.edgeOpacity,
      });
      this.geometries.push(edgesGeo);
      this.materials.push(edgeMat);

      const lines = new THREE.LineSegments(edgesGeo, edgeMat);
      lines.scale.setScalar(1.003);
      facetGroup.add(lines);
      group.add(facetGroup);
    }

    group.rotation.set(0.11, -0.34, 0.03);
    group.position.set(0, 0.08, 0);
    this.scene.add(group);
  }

  private buildArchitecturalOrbits(): void {
    if (!this.scene) return;
    const orbitGroup = new THREE.Group();
    this.orbitalGroup = orbitGroup;

    const makeArc = (r: number, a0: number, a1: number, segs: number, color: number, opacity: number) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= segs; i++) {
        const a = a0 + (a1 - a0) * (i / segs);
        pts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
      this.geometries.push(geo);
      this.materials.push(mat);
      return new THREE.Line(geo, mat);
    };

    const a1 = makeArc(2.08, 0.25, 1.38, 48, 0x007d92, 0.24);
    const a2 = makeArc(2.08, Math.PI + 0.35, Math.PI + 1.52, 48, 0x15171a, 0.14);
    const a3 = makeArc(1.74, -0.68, 0.42, 40, 0x007d92, 0.18);
    a1.rotation.set(0.55, -0.38, 0.14);
    a2.rotation.set(0.55, -0.38, 0.14);
    a3.rotation.set(-0.42, 0.48, -0.22);

    orbitGroup.add(a1, a2, a3);
    orbitGroup.position.set(0, 0.05, -0.45);
    this.scene.add(orbitGroup);
  }

  private buildGroundShadow(): void {
    if (!this.scene) return;
    const geo = new THREE.PlaneGeometry(4.8, 2.8);
    const mat = new THREE.ShaderMaterial({
      vertexShader: shadowVert,
      fragmentShader: shadowFrag,
      uniforms: {
        uThemeBlend: { value: 0 },
        uPointer: { value: new THREE.Vector2(0, 0) },
      },
      transparent: true,
      depthWrite: false,
    });
    this.geometries.push(geo);
    this.materials.push(mat);
    this.shadowMaterial = mat;

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0.02, -1.78, -0.35);
    mesh.rotation.x = -Math.PI * 0.38;
    this.scene.add(mesh);
  }

  private stepSpring(s: SpringState, k: number, d: number, dt: number): void {
    s.velocity += (s.target - s.value) * k * dt;
    s.velocity *= Math.exp(-d * dt);
    s.value += s.velocity * dt;
  }

  private renderFrame(dt: number): void {
    if (!this.renderer || !this.scene || !this.camera) return;
    const cdt = Math.min(dt, 0.05);
    if (!this.reducedMotion) this.elapsed += cdt;

    this.stepSpring(this.springPointerX, 34, 7.2, cdt);
    this.stepSpring(this.springPointerY, 34, 7.2, cdt);
    this.stepSpring(this.springDragX, 26, 5.2, cdt);
    this.stepSpring(this.springDragY, 26, 5.2, cdt);
    this.stepSpring(this.springScroll, 30, 8.0, cdt);

    const px = this.springPointerX.value;
    const py = this.springPointerY.value;
    const dx = this.springDragX.value;
    const dy = this.springDragY.value;
    const sc = this.springScroll.value;

    if (this.ribbonMaterial) {
      this.ribbonMaterial.uniforms.uTime.value = this.elapsed;
      this.ribbonMaterial.uniforms.uScroll.value = sc;
      this.ribbonMaterial.uniforms.uPointer.value.set(px, py);
      this.ribbonMaterial.uniforms.uReducedMotion.value = this.reducedMotion ? 1.0 : 0.0;
    }
    this.shadowMaterial?.uniforms.uPointer.value.set(px, py);

    if (this.monolithGroup) {
      const fy = this.reducedMotion ? 0 : Math.sin(this.elapsed * 1.1) * 0.06;
      const drift = this.reducedMotion ? 0 : Math.sin(this.elapsed * 0.42) * 0.08;
      this.monolithGroup.rotation.y = -0.34 + drift + px * 0.38 + dx + sc * 0.95;
      this.monolithGroup.rotation.x = 0.11 - py * 0.24 + dy - sc * 0.22;
      this.monolithGroup.rotation.z = 0.03 - px * 0.055;
      this.monolithGroup.position.y = 0.08 + fy + sc * 0.24;
    }

    if (this.orbitalGroup) {
      this.orbitalGroup.rotation.z = (this.reducedMotion ? 0 : this.elapsed * 0.12) - px * 0.14 - sc * 0.65;
      this.orbitalGroup.rotation.y = px * 0.18;
      this.orbitalGroup.rotation.x = -py * 0.12;
    }

    this.renderer.render(this.scene, this.camera);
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

  private handlePointerMove = (e: PointerEvent): void => {
    const rect = this.container.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    this.springPointerX.target = Math.max(-1.25, Math.min(1.25, nx));
    this.springPointerY.target = Math.max(-1.25, Math.min(1.25, ny));

    if (this.isDragging && !this.reducedMotion) {
      const dX = (e.clientX - this.dragStartX) / Math.max(rect.width, 280);
      const dY = (e.clientY - this.dragStartY) / Math.max(rect.height, 280);
      this.springDragX.target = Math.max(-1.35, Math.min(1.35, dX * 2.4));
      this.springDragY.target = Math.max(-0.7, Math.min(0.7, dY * 1.4));
    }
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.reducedMotion || e.button !== 0) return;
    this.isDragging = true;
    this.dragStartX = e.clientX;
    this.dragStartY = e.clientY;
    this.container.classList.add('is-dragging');
  };

  private handlePointerUp = (): void => {
    if (!this.isDragging) return;
    this.isDragging = false;
    this.springDragX.target = 0;
    this.springDragY.target = 0;
    this.container.classList.remove('is-dragging');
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
    this.camera.position.z = w < 480 ? 7.65 : 6.75;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);
    if (this.reducedMotion) this.renderFrame(0);
  };

  private bindEvents(): void {
    window.addEventListener('pointermove', this.handlePointerMove, { passive: true });
    this.container.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointerup', this.handlePointerUp, { passive: true });
    document.addEventListener('visibilitychange', this.handleVisibility);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    this.intersectionObserver = new IntersectionObserver(
      (entries) => {
        this.isVisible = Boolean(entries[0]?.isIntersecting);
        if (this.isVisible && this.isTabVisible && !this.reducedMotion) {
          this.clock.getDelta();
          this.startLoop();
        } else if (!this.isVisible) {
          this.stopLoop();
        }
      },
      { threshold: 0.02 }
    );
    this.intersectionObserver.observe(this.container);
  }

  private unbindEvents(): void {
    window.removeEventListener('pointermove', this.handlePointerMove);
    this.container.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointerup', this.handlePointerUp);
    document.removeEventListener('visibilitychange', this.handleVisibility);
    this.resizeObserver?.disconnect();
    this.intersectionObserver?.disconnect();
  }
}
