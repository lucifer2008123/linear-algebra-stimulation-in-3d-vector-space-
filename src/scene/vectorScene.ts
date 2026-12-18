import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { Vec3 } from '../math/transform';

export const COLORS = {
  x: 0x4ade80,
  y: 0xf87171,
  z: 0x60a5fa,
  white: 0xffffff,
  gold: 0xfacc15,
  cyan: 0x22d3ee,
  magenta: 0xe879f9,
  gridMajor: 0x303846,
  gridMinor: 0x1b2029,
  axis: 0x9ca3af,
};

/** Maps math right-handed (x, y, z) [z up] to Three.js (X=y, Y=z, Z=x). */
export function toScene(v: Vec3): THREE.Vector3 {
  return new THREE.Vector3(v[1], v[2], v[0]);
}

function lerpVec3(a: Vec3, b: Vec3, t: number): Vec3 {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}

export interface SceneVectorItem {
  from?: Vec3;
  to: Vec3;
  color: number;
  opacity?: number;
  dashed?: boolean;
  showBox?: boolean;
  label?: string;
  radius?: number;
}

export interface ScenePlaneItem {
  normal: Vec3;
  constant: number; // n · x = constant
  color: number;
  opacity?: number;
  size?: number;
}

export interface SceneLineItem {
  point: Vec3;
  dir: Vec3;
  color: number;
  length?: number;
  opacity?: number;
}

export interface SceneParallelepiped {
  i: Vec3;
  j: Vec3;
  k: Vec3;
  color: number;
  opacity?: number;
  is2D?: boolean;
}

export interface SceneRotationRing {
  axis: Vec3;
  angleDeg: number;
  center?: Vec3;
  radius?: number;
  color?: number;
}

export interface ScenePointItem {
  pos: Vec3;
  color: number;
  radius?: number;
  label?: string;
}

export interface SceneRenderSpec {
  extent: number;
  vectors: SceneVectorItem[];
  planes: ScenePlaneItem[];
  lines: SceneLineItem[];
  parallelepipeds: SceneParallelepiped[];
  rotationRings: SceneRotationRing[];
  points: ScenePointItem[];
  trail?: Vec3[];
}

export interface LabelProjection {
  text: string;
  colorCss: string;
  x: number;
  y: number;
  visible: boolean;
}

export class VectorScene {
  private readonly container: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly controls: OrbitControls;
  private readonly staticGroup = new THREE.Group();
  private readonly dynamicGroup = new THREE.Group();
  private readonly resizeObserver: ResizeObserver;
  private currentExtent = 5;
  private rafId = 0;
  private labelOverlay: HTMLElement | null = null;
  private trackedLabels: Array<{ pos: THREE.Vector3; text: string; colorCss: string }> = [];

  constructor(container: HTMLElement) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x000000);

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(45, width / height, 0.25, 250);
    this.applyCameraPosition(5, width, height);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height, false);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 2.5;
    this.controls.maxDistance = 80;
    this.controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };

    // Subtle crisp lighting for 3D planes & arrowheads
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.85));
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.65);
    dirLight.position.set(10, 18, 12);
    this.scene.add(dirLight);

    this.scene.add(this.staticGroup);
    this.scene.add(this.dynamicGroup);

    this.createLabelOverlay();
    this.rebuildAxesAndGrid(5);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    const animate = () => {
      this.rafId = requestAnimationFrame(animate);
      this.controls.update();
      this.renderer.render(this.scene, this.camera);
      this.updateLabels();
    };
    animate();
  }

  private createLabelOverlay(): void {
    const overlay = document.createElement('div');
    overlay.className = 'canvas-labels-overlay';
    overlay.setAttribute('aria-hidden', 'true');
    this.container.appendChild(overlay);
    this.labelOverlay = overlay;
  }

  private handleResize(): void {
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  private applyCameraPosition(extent: number, width: number, height: number): void {
    const scale = extent / 5;
    const aspect = Math.max(0.35, width / Math.max(1, height));
    // Vertical FOV stays fixed at 45°, so pull back on narrow portrait viewports to fit x/y axes.
    const fitScale = aspect < 1 ? Math.min(2.15, 1.08 / Math.pow(aspect, 0.78)) : 1;
    const d = scale * fitScale;
    this.camera.position.set(10.8 * d, 7.4 * d, 10.8 * d);
  }

  resetCamera(extent = this.currentExtent): void {
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.applyCameraPosition(extent, width, height);
    this.controls.target.set(0, 0, 0);
    this.controls.update();
  }

  private clearGroup(group: THREE.Group): void {
    while (group.children.length > 0) {
      const obj = group.children.pop()!;
      obj.traverse((child) => {
        if ((child as THREE.Mesh).geometry) (child as THREE.Mesh).geometry.dispose();
        const mat = (child as THREE.Mesh).material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else if (mat) mat.dispose();
      });
    }
  }

  private rebuildAxesAndGrid(extent: number): void {
    this.currentExtent = extent;
    this.clearGroup(this.staticGroup);

    const step = extent > 12 ? 2 : 1;
    const gridPts: number[] = [];
    for (let i = -extent; i <= extent; i += step) {
      // Skip i === 0 so grid lines never Z-fight with the x and y axes.
      if (i === 0) continue;
      // Lines parallel to x_math (Three.js Z)
      gridPts.push(i, -0.004, -extent, i, -0.004, extent);
      // Lines parallel to y_math (Three.js X)
      gridPts.push(-extent, -0.004, i, extent, -0.004, i);
    }
    const gridGeom = new THREE.BufferGeometry();
    gridGeom.setAttribute('position', new THREE.Float32BufferAttribute(gridPts, 3));
    const gridMat = new THREE.LineBasicMaterial({
      color: COLORS.gridMajor,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    const gridLines = new THREE.LineSegments(gridGeom, gridMat);
    gridLines.renderOrder = -10;
    this.staticGroup.add(gridLines);

    // Axes rendered as thin solid cylinders (immune to 1px GL line shimmer) + double-ended cones + ticks
    const axisSpecs: Array<{ dir: Vec3; color: number }> = [
      { dir: [1, 0, 0], color: COLORS.x },
      { dir: [0, 1, 0], color: COLORS.y },
      { dir: [0, 0, 1], color: COLORS.z },
    ];

    const scale = extent / 5;
    const axisLen = extent + 0.65;
    const axisRadius = 0.015 * scale;
    const rodGeom = new THREE.CylinderGeometry(axisRadius, axisRadius, axisLen * 2, 10);
    // Opaque neutral tone matching 0xaab3c2 @ 0.82 over #000 so intersecting axes never sort-flicker.
    const rodMat = new THREE.MeshBasicMaterial({ color: 0x8f98a6 });
    const coneGeom = new THREE.ConeGeometry(0.11 * scale, 0.3 * scale, 16);
    const coneMat = new THREE.MeshBasicMaterial({ color: 0xcbd5e1 });

    for (const ax of axisSpecs) {
      const d = toScene(ax.dir).normalize();
      const start = d.clone().multiplyScalar(-axisLen);
      const end = d.clone().multiplyScalar(axisLen);

      const rod = new THREE.Mesh(rodGeom, rodMat);
      rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
      rod.renderOrder = 1;
      this.staticGroup.add(rod);

      // Cones on + and - ends
      const posCone = new THREE.Mesh(coneGeom, coneMat);
      posCone.position.copy(end);
      posCone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
      posCone.renderOrder = 2;
      this.staticGroup.add(posCone);

      const negCone = new THREE.Mesh(coneGeom, coneMat);
      negCone.position.copy(start);
      negCone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().negate());
      negCone.renderOrder = 2;
      this.staticGroup.add(negCone);

      // Tick marks along each axis
      const tickSize = 0.09 * scale;
      const perp = Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
      const tickPts: number[] = [];
      for (let t = -extent; t <= extent; t += step) {
        if (t === 0) continue;
        const p = d.clone().multiplyScalar(t);
        const a = p.clone().addScaledVector(perp, -tickSize);
        const b = p.clone().addScaledVector(perp, tickSize);
        tickPts.push(a.x, a.y, a.z, b.x, b.y, b.z);
      }
      const tickGeom = new THREE.BufferGeometry();
      tickGeom.setAttribute('position', new THREE.Float32BufferAttribute(tickPts, 3));
      const tickMat = new THREE.LineBasicMaterial({
        color: 0x9ca3af,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      });
      const ticks = new THREE.LineSegments(tickGeom, tickMat);
      ticks.renderOrder = 1;
      this.staticGroup.add(ticks);
    }
  }

  renderSpec(spec: SceneRenderSpec): void {
    const targetExtent = Math.max(5, Math.ceil(spec.extent));
    if (
      targetExtent > this.currentExtent ||
      this.currentExtent - targetExtent >= 2 ||
      (targetExtent === 5 && this.currentExtent !== 5)
    ) {
      this.rebuildAxesAndGrid(targetExtent);
    }

    this.clearGroup(this.dynamicGroup);
    this.trackedLabels = [
      { pos: toScene([this.currentExtent + 0.9, 0, -0.3]), text: 'x', colorCss: '#4ade80' },
      { pos: toScene([0, this.currentExtent + 0.9, -0.3]), text: 'y', colorCss: '#f87171' },
      { pos: toScene([0, 0.3, this.currentExtent + 0.85]), text: 'z', colorCss: '#60a5fa' },
    ];

    const scale = this.currentExtent / 5;

    for (const box of spec.parallelepipeds) {
      this.addParallelepiped(box);
    }

    for (const plane of spec.planes) {
      this.addPlane(plane);
    }

    for (const line of spec.lines) {
      this.addInfiniteLine(line, scale);
    }

    for (const ring of spec.rotationRings) {
      this.addRotationRing(ring, scale);
    }

    for (const vec of spec.vectors) {
      this.addVector(vec, scale);
    }

    for (const pt of spec.points) {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(pt.radius ?? 0.14 * scale, 20, 20),
        new THREE.MeshBasicMaterial({ color: pt.color })
      );
      const p = toScene(pt.pos);
      mesh.position.copy(p);
      this.dynamicGroup.add(mesh);
      if (pt.label) {
        this.trackedLabels.push({
          pos: p.clone().add(new THREE.Vector3(0, 0.32 * scale, 0)),
          text: pt.label,
          colorCss: `#${pt.color.toString(16).padStart(6, '0')}`,
        });
      }
    }

    if (spec.trail && spec.trail.length > 1) {
      const pts = spec.trail.map(toScene);
      const geom = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({
        color: 0xfacc15,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      });
      const trailLine = new THREE.Line(geom, mat);
      trailLine.renderOrder = 3;
      this.dynamicGroup.add(trailLine);
    }
  }

  private addVector(item: SceneVectorItem, scale: number): void {
    const fromMath: Vec3 = item.from ?? [0, 0, 0];
    const start = toScene(fromMath);
    const end = toScene(item.to);
    const delta = end.clone().sub(start);
    const len = delta.length();

    if (item.showBox) {
      this.addProjectionBox(item.to);
    }

    if (len < 1e-5) return;

    const dir = delta.clone().normalize();
    const opacity = item.opacity ?? 1;

    if (item.dashed) {
      const geom = new THREE.BufferGeometry().setFromPoints([start, end]);
      const mat = new THREE.LineDashedMaterial({
        color: item.color,
        dashSize: 0.18 * scale,
        gapSize: 0.12 * scale,
        transparent: true,
        opacity,
        depthWrite: false,
      });
      const line = new THREE.Line(geom, mat);
      line.computeLineDistances();
      line.renderOrder = 2;
      this.dynamicGroup.add(line);
      return;
    }

    const headLen = Math.min(len * 0.32, 0.36 * scale);
    const headRad = (item.radius ?? 0.036 * scale) * 2.8;
    const shaftLen = Math.max(0.001, len - headLen);
    const shaftRad = item.radius ?? 0.032 * scale;

    const shaftGeom = new THREE.CylinderGeometry(shaftRad, shaftRad, shaftLen, 12);
    const mat = new THREE.MeshBasicMaterial({
      color: item.color,
      transparent: opacity < 1,
      opacity,
    });
    const shaft = new THREE.Mesh(shaftGeom, mat);
    shaft.position.copy(start).addScaledVector(dir, shaftLen / 2);
    shaft.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    shaft.renderOrder = 4;
    this.dynamicGroup.add(shaft);

    const coneGeom = new THREE.ConeGeometry(headRad, headLen, 16);
    const cone = new THREE.Mesh(coneGeom, mat);
    cone.position.copy(start).addScaledVector(dir, shaftLen + headLen / 2);
    cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    cone.renderOrder = 4;
    this.dynamicGroup.add(cone);

    if (item.label) {
      this.trackedLabels.push({
        pos: end.clone().addScaledVector(dir, 0.25 * scale),
        text: item.label,
        colorCss: `#${item.color.toString(16).padStart(6, '0')}`,
      });
    }
  }

  /** Draws the crisp rectangular coordinate projection box like the 3Blue1Brown screenshot. */
  private addProjectionBox(v: Vec3): void {
    const [x, y, z] = v;
    if (Math.abs(x) < 1e-4 && Math.abs(y) < 1e-4 && Math.abs(z) < 1e-4) return;
    const corners: Vec3[] = [
      [0, 0, 0],
      [x, 0, 0],
      [x, y, 0],
      [0, y, 0],
      [0, 0, z],
      [x, 0, z],
      [x, y, z],
      [0, y, z],
    ];
    const edges: Array<[number, number]> = [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [4, 5], [5, 6], [6, 7], [7, 4],
      [0, 4], [1, 5], [2, 6], [3, 7],
    ];
    const pts: number[] = [];
    for (const [a, b] of edges) {
      const pa = toScene(corners[a]);
      const pb = toScene(corners[b]);
      pts.push(pa.x, pa.y, pa.z, pb.x, pb.y, pb.z);
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const mat = new THREE.LineBasicMaterial({
      color: 0xe5e7eb,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    const boxLines = new THREE.LineSegments(geom, mat);
    boxLines.renderOrder = -2;
    this.dynamicGroup.add(boxLines);
  }

  private addParallelepiped(box: SceneParallelepiped): void {
    const p000 = toScene([0, 0, 0]);
    const pi = toScene(box.i);
    const pj = toScene(box.j);

    if (box.is2D) {
      const p11 = pi.clone().add(pj);
      const pts = [
        p000, pi,
        pi, p11,
        p11, pj,
        pj, p000,
      ];
      const geom = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({
        color: box.color,
        transparent: true,
        opacity: Math.min(1, (box.opacity ?? 0.2) * 2.4),
        depthWrite: false,
      });
      const wire = new THREE.LineSegments(geom, mat);
      wire.renderOrder = -3;
      this.dynamicGroup.add(wire);

      const quad = new THREE.BufferGeometry();
      const verts = new Float32Array([
        p000.x, p000.y, p000.z,
        pi.x, pi.y, pi.z,
        p11.x, p11.y, p11.z,
        p000.x, p000.y, p000.z,
        p11.x, p11.y, p11.z,
        pj.x, pj.y, pj.z,
      ]);
      quad.setAttribute('position', new THREE.BufferAttribute(verts, 3));
      const fill = new THREE.Mesh(
        quad,
        new THREE.MeshBasicMaterial({
          color: box.color,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: box.opacity ?? 0.16,
          depthWrite: false,
        })
      );
      fill.renderOrder = -3;
      this.dynamicGroup.add(fill);
      return;
    }

    const pk = toScene(box.k);
    const v000 = p000;
    const v100 = pi;
    const v010 = pj;
    const v001 = pk;
    const v110 = pi.clone().add(pj);
    const v101 = pi.clone().add(pk);
    const v011 = pj.clone().add(pk);
    const v111 = pi.clone().add(pj).add(pk);

    const corners = [v000, v100, v110, v010, v001, v101, v111, v011];
    const edgeIdx: Array<[number, number]> = [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [4, 5], [5, 6], [6, 7], [7, 4],
      [0, 4], [1, 5], [2, 6], [3, 7],
    ];
    const edgePts: number[] = [];
    for (const [a, b] of edgeIdx) {
      edgePts.push(corners[a].x, corners[a].y, corners[a].z, corners[b].x, corners[b].y, corners[b].z);
    }
    const wireGeom = new THREE.BufferGeometry();
    wireGeom.setAttribute('position', new THREE.Float32BufferAttribute(edgePts, 3));
    const wire = new THREE.LineSegments(
      wireGeom,
      new THREE.LineBasicMaterial({
        color: box.color,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
      })
    );
    wire.renderOrder = -3;
    this.dynamicGroup.add(wire);

    const faces = [
      [0, 1, 2, 3], [4, 5, 6, 7],
      [0, 1, 5, 4], [2, 3, 7, 6],
      [1, 2, 6, 5], [0, 3, 7, 4],
    ];
    const triPos: number[] = [];
    for (const [a, b, c, d] of faces) {
      const ca = corners[a], cb = corners[b], cc = corners[c], cd = corners[d];
      triPos.push(ca.x, ca.y, ca.z, cb.x, cb.y, cb.z, cc.x, cc.y, cc.z);
      triPos.push(ca.x, ca.y, ca.z, cc.x, cc.y, cc.z, cd.x, cd.y, cd.z);
    }
    const fillGeom = new THREE.BufferGeometry();
    fillGeom.setAttribute('position', new THREE.Float32BufferAttribute(triPos, 3));
    const fill = new THREE.Mesh(
      fillGeom,
      new THREE.MeshBasicMaterial({
        color: box.color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: box.opacity ?? 0.12,
        depthWrite: false,
      })
    );
    fill.renderOrder = -3;
    this.dynamicGroup.add(fill);
  }

  private addPlane(plane: ScenePlaneItem): void {
    const nScene = toScene(plane.normal);
    const lenSq = nScene.lengthSq();
    if (lenSq < 1e-10) return;

    const unitN = nScene.clone().normalize();
    // Solve unitN . p = constant / ||normal||
    const dist = plane.constant / Math.sqrt(lenSq);
    const center = unitN.clone().multiplyScalar(dist);

    const size = plane.size ?? this.currentExtent * 1.9;
    const geom = new THREE.PlaneGeometry(size, size);
    const mat = new THREE.MeshBasicMaterial({
      color: plane.color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: plane.opacity ?? 0.22,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.copy(center);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), unitN);
    mesh.renderOrder = -5;
    this.dynamicGroup.add(mesh);

    const borderGeom = new THREE.EdgesGeometry(geom);
    const border = new THREE.LineSegments(
      borderGeom,
      new THREE.LineBasicMaterial({
        color: plane.color,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
      })
    );
    border.position.copy(center);
    border.quaternion.copy(mesh.quaternion);
    border.renderOrder = -4;
    this.dynamicGroup.add(border);
  }

  private addInfiniteLine(item: SceneLineItem, scale: number): void {
    const p = toScene(item.point);
    const d = toScene(item.dir);
    if (d.lengthSq() < 1e-10) return;
    d.normalize();
    const len = item.length ?? this.currentExtent * 2.2;
    // Render as a slender cylinder (wider than the 0.015 axis rod) so rotation/eigen axes
    // stay visible and shimmer-free even when collinear with x, y, or z.
    const radius = 0.021 * scale;
    const geom = new THREE.CylinderGeometry(radius, radius, len, 8);
    const mat = new THREE.MeshBasicMaterial({
      color: item.color,
      transparent: true,
      opacity: item.opacity ?? 0.85,
      depthWrite: false,
    });
    const rod = new THREE.Mesh(geom, mat);
    rod.position.copy(p);
    rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
    rod.renderOrder = 3;
    this.dynamicGroup.add(rod);
  }

  private addRotationRing(ring: SceneRotationRing, scale: number): void {
    const axis = toScene(ring.axis);
    if (axis.lengthSq() < 1e-10) return;
    axis.normalize();

    const center = toScene(ring.center ?? [0, 0, 0]);
    const radius = ring.radius ?? 1.45 * scale;
    const color = ring.color ?? COLORS.gold;
    const arcRad = Math.max(0.08, (Math.abs(ring.angleDeg) * Math.PI) / 180);

    // Draw full axis line
    this.addInfiniteLine({
      point: ring.center ?? [0, 0, 0],
      dir: ring.axis,
      color,
      length: this.currentExtent * 2.2,
      opacity: 0.85,
    }, scale);

    // Draw arc in plane perpendicular to axis
    const ref = Math.abs(axis.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
    const u = new THREE.Vector3().crossVectors(axis, ref).normalize();
    const v = new THREE.Vector3().crossVectors(axis, u).normalize();

    const segments = 40;
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= segments; i++) {
      const a = (i / segments) * arcRad;
      const pt = center
        .clone()
        .addScaledVector(u, Math.cos(a) * radius)
        .addScaledVector(v, Math.sin(a) * radius);
      pts.push(pt);
    }
    const arcGeom = new THREE.BufferGeometry().setFromPoints(pts);
    const arc = new THREE.Line(
      arcGeom,
      new THREE.LineBasicMaterial({
        color,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
      })
    );
    arc.renderOrder = 3;
    this.dynamicGroup.add(arc);

    // Arrowhead at end of arc
    if (pts.length >= 2) {
      const tip = pts[pts.length - 1];
      const tangent = tip.clone().sub(pts[pts.length - 2]).normalize();
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(0.08 * scale, 0.22 * scale, 12),
        new THREE.MeshBasicMaterial({ color })
      );
      cone.position.copy(tip);
      cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
      cone.renderOrder = 4;
      this.dynamicGroup.add(cone);
    }
  }

  private updateLabels(): void {
    if (!this.labelOverlay) return;
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (w <= 0 || h <= 0) return;

    while (this.labelOverlay.children.length < this.trackedLabels.length) {
      const span = document.createElement('span');
      span.className = 'canvas-label-pill';
      this.labelOverlay.appendChild(span);
    }
    while (this.labelOverlay.children.length > this.trackedLabels.length) {
      this.labelOverlay.lastChild?.remove();
    }

    const projected = new THREE.Vector3();
    this.trackedLabels.forEach((lbl, idx) => {
      const el = this.labelOverlay!.children[idx] as HTMLElement;
      projected.copy(lbl.pos).project(this.camera);
      const visible = projected.z >= -1 && projected.z <= 1;
      el.style.display = visible ? 'block' : 'none';
      if (!visible) return;
      const sx = (projected.x * 0.5 + 0.5) * w;
      const sy = (-projected.y * 0.5 + 0.5) * h;
      if (el.textContent !== lbl.text) el.textContent = lbl.text;
      if (el.style.color !== lbl.colorCss) el.style.color = lbl.colorCss;
      el.style.transform = `translate(-50%, -50%) translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`;
    });
  }

  dispose(): void {
    cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();
    this.controls.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
    this.labelOverlay?.remove();
  }
}

export { lerpVec3 };
