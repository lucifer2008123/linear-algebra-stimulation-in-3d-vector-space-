import type { EchelonResult } from '../math/echelon';
import type { EigenResult } from '../math/eigen';
import {
  type TransformResult,
  type Vec3,
  cross3,
  dot3,
  mulMat3Vec3,
  norm3,
  normalize3,
} from '../math/transform';
import {
  COLORS,
  type SceneLineItem,
  type SceneParallelepiped,
  type ScenePlaneItem,
  type ScenePointItem,
  type SceneRenderSpec,
  type SceneRotationRing,
  type SceneVectorItem,
  lerpVec3,
} from './vectorScene';

export interface SceneToggles {
  showCube: boolean;
  showProjBox: boolean;
  showRotationAxis: boolean;
  showPlanes: boolean;
}

function maxAbsVec(vecs: Vec3[]): number {
  let m = 4;
  for (const v of vecs) {
    m = Math.max(m, Math.abs(v[0]), Math.abs(v[1]), Math.abs(v[2]));
  }
  return m;
}

/** Smooth cubic ease-in-out for 0..1 animation parameter. */
export function easeInOut(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

export function buildTransformScene(
  tx: TransformResult,
  tRaw: number,
  toggles: SceneToggles
): SceneRenderSpec {
  const t = easeInOut(tRaw);
  const iCur = lerpVec3([1, 0, 0], tx.iPrime, t);
  const jCur = lerpVec3([0, 1, 0], tx.jPrime, t);
  const kCur = lerpVec3([0, 0, 1], tx.kPrime, t);
  const vCur = lerpVec3(tx.v, tx.transformedV, t);

  const vectors: SceneVectorItem[] = [
    // Ghosted original basis + original vector
    { to: [1, 0, 0], color: COLORS.x, dashed: true, opacity: 0.35 },
    { to: [0, 1, 0], color: COLORS.y, dashed: true, opacity: 0.35 },
    ...(tx.dimension === 3 ? [{ to: [0, 0, 1] as Vec3, color: COLORS.z, dashed: true, opacity: 0.35 }] : []),
    { to: tx.v, color: COLORS.white, dashed: true, opacity: 0.35 },

    // Animated basis vectors
    { to: iCur, color: COLORS.x, label: "i'" },
    { to: jCur, color: COLORS.y, label: "j'" },
    ...(tx.dimension === 3 ? [{ to: kCur, color: COLORS.z, label: "k'" }] : []),

    // Animated test vector v(t) with projection box
    {
      to: vCur,
      color: COLORS.white,
      showBox: toggles.showProjBox,
      label: t > 0.05 ? 'Av' : 'v',
      radius: 0.045,
    },
  ];

  // Trail showing vector path from t=0 to t=tRaw
  const trail: Vec3[] = [];
  if (tRaw > 0.01) {
    const steps = 28;
    for (let s = 0; s <= steps; s++) {
      const f = easeInOut((s / steps) * tRaw);
      trail.push(lerpVec3(tx.v, tx.transformedV, f));
    }
  }

  const parallelepipeds: SceneParallelepiped[] = [];
  if (toggles.showCube) {
    parallelepipeds.push({
      i: iCur,
      j: jCur,
      k: kCur,
      color: COLORS.cyan,
      opacity: 0.14,
      is2D: tx.dimension === 2,
    });
  }

  const rotationRings: SceneRotationRing[] = [];
  const planes: ScenePlaneItem[] = [];
  const lines: SceneLineItem[] = [];

  if (toggles.showRotationAxis) {
    if (tx.rotation.matrixAxis && tx.rotation.matrixAngleDeg > 0.5) {
      rotationRings.push({
        axis: tx.rotation.matrixAxis,
        angleDeg: tx.rotation.matrixAngleDeg * Math.max(0.15, t),
        color: COLORS.gold,
      });
    } else if (tx.rotation.vectorSwingAxis && tx.rotation.vectorSwingAngleDeg > 0.5) {
      rotationRings.push({
        axis: tx.rotation.vectorSwingAxis,
        angleDeg: tx.rotation.vectorSwingAngleDeg * Math.max(0.15, t),
        color: COLORS.gold,
      });
    }
  }

  if (toggles.showPlanes && tx.spanNormalOrDir) {
    if (tx.rank === 2) {
      planes.push({
        normal: tx.spanNormalOrDir,
        constant: 0,
        color: COLORS.cyan,
        opacity: 0.16,
      });
    } else if (tx.rank === 1) {
      lines.push({
        point: [0, 0, 0],
        dir: tx.spanNormalOrDir,
        color: COLORS.cyan,
        opacity: 0.85,
      });
    }
  }

  const extent = maxAbsVec([tx.v, tx.transformedV, tx.iPrime, tx.jPrime, tx.kPrime]) + 1;

  return {
    extent,
    vectors,
    planes,
    lines,
    parallelepipeds,
    rotationRings,
    points: [],
    trail,
  };
}

export function buildRefScene(
  echelon: EchelonResult,
  stepIndex: number,
  toggles: SceneToggles
): SceneRenderSpec {
  const step = echelon.steps[Math.min(stepIndex, echelon.steps.length - 1)];
  const mat = step.matrix.map((r) => r.map((c) => c.toNumber()));
  const rows = mat.length;
  const cols = rows > 0 ? mat[0].length : 0;

  // Map rows to 3D (using first 3 columns for 4+ col matrices)
  const rowColors = [COLORS.x, COLORS.y, COLORS.z, COLORS.magenta];
  const vectors: SceneVectorItem[] = [];
  const planes: ScenePlaneItem[] = [];

  const toVec3 = (arr: number[]): Vec3 => [arr[0] ?? 0, arr[1] ?? 0, arr[2] ?? 0];

  const rowVecs: Vec3[] = mat.map((r) => toVec3(r));
  rowVecs.forEach((rv, idx) => {
    const n = norm3(rv);
    if (n > 1e-6) {
      vectors.push({
        to: rv,
        color: rowColors[idx % rowColors.length],
        showBox: toggles.showProjBox && idx === 0,
        label: `R${idx + 1}`,
      });
      if (toggles.showPlanes && cols >= 3) {
        planes.push({
          normal: rv,
          constant: 0,
          color: rowColors[idx % rowColors.length],
          opacity: 0.14,
        });
      }
    }
  });

  // Also show the spanned parallelepiped of the non-zero row vectors at this step
  const nonZero = rowVecs.filter((v) => norm3(v) > 1e-6);
  const parallelepipeds: SceneParallelepiped[] = [];
  const lines: SceneLineItem[] = [];
  if (toggles.showCube) {
    if (nonZero.length >= 3) {
      parallelepipeds.push({
        i: nonZero[0],
        j: nonZero[1],
        k: nonZero[2],
        color: COLORS.cyan,
        opacity: 0.11,
      });
    } else if (nonZero.length === 2) {
      parallelepipeds.push({
        i: nonZero[0],
        j: nonZero[1],
        k: [0, 0, 0],
        color: COLORS.cyan,
        opacity: 0.18,
        is2D: true,
      });
    } else if (nonZero.length === 1) {
      lines.push({ point: [0, 0, 0], dir: nonZero[0], color: COLORS.cyan });
    }
  }

  return {
    extent: maxAbsVec(rowVecs) + 1.5,
    vectors,
    planes,
    lines,
    parallelepipeds,
    rotationRings: [],
    points: [{ pos: [0, 0, 0], color: COLORS.white, radius: 0.09 }],
  };
}

export function buildSystemsScene(
  echelon: EchelonResult,
  stepIndex: number,
  toggles: SceneToggles
): SceneRenderSpec {
  const step = echelon.steps[Math.min(stepIndex, echelon.steps.length - 1)];
  const mat = step.matrix.map((r) => r.map((c) => c.toNumber()));
  const planeColors = [COLORS.x, COLORS.y, COLORS.z, COLORS.magenta];

  const planes: ScenePlaneItem[] = [];
  const lines: SceneLineItem[] = [];
  const points: ScenePointItem[] = [];
  const vectors: SceneVectorItem[] = [];

  const nCols = mat[0]?.length ?? 0;
  const rhsCol = Math.max(0, nCols - 1);

  if (toggles.showPlanes) {
    mat.forEach((row, idx) => {
      const normal: Vec3 = [row[0] ?? 0, row[1] ?? 0, row[2] ?? 0];
      if (norm3(normal) > 1e-6) {
        planes.push({
          normal,
          constant: row[rhsCol] ?? 0,
          color: planeColors[idx % planeColors.length],
          opacity: 0.22,
        });
      }
    });
  }

  let extent = 5;

  if (echelon.isConsistent) {
    const pArr = echelon.particularSolution?.map((f) => f.toNumber()) ?? [0, 0, 0];
    const p0: Vec3 = [pArr[0] ?? 0, pArr[1] ?? 0, pArr[2] ?? 0];
    extent = Math.max(extent, maxAbsVec([p0]) + 2);

    if (echelon.nullspaceBasis.length === 0) {
      // Unique solution point
      points.push({ pos: p0, color: COLORS.gold, radius: 0.16 * (extent / 5), label: 'Solution' });
      if (norm3(p0) > 1e-5) {
        vectors.push({
          to: p0,
          color: COLORS.gold,
          showBox: toggles.showProjBox,
          radius: 0.04 * (extent / 5),
        });
      }
    } else if (echelon.nullspaceBasis.length === 1) {
      const dArr = echelon.nullspaceBasis[0].map((f) => f.toNumber());
      const dir: Vec3 = [dArr[0] ?? 0, dArr[1] ?? 0, dArr[2] ?? 0];
      lines.push({ point: p0, dir, color: COLORS.gold, length: extent * 2.6 });
      points.push({ pos: p0, color: COLORS.gold, radius: 0.14 * (extent / 5), label: 'p0' });
      vectors.push({ to: [p0[0] + dir[0], p0[1] + dir[1], p0[2] + dir[2]], from: p0, color: COLORS.gold, label: 'dir' });
    } else if (echelon.nullspaceBasis.length >= 2) {
      const d1 = echelon.nullspaceBasis[0].map((f) => f.toNumber());
      const d2 = echelon.nullspaceBasis[1].map((f) => f.toNumber());
      const v1: Vec3 = [d1[0] ?? 0, d1[1] ?? 0, d1[2] ?? 0];
      const v2: Vec3 = [d2[0] ?? 0, d2[1] ?? 0, d2[2] ?? 0];
      const n = normalize3(cross3(v1, v2));
      if (n) {
        planes.push({ normal: n, constant: dot3(n, p0), color: COLORS.gold, opacity: 0.34 });
      }
      points.push({ pos: p0, color: COLORS.gold, radius: 0.14 * (extent / 5) });
    }
  }

  return {
    extent,
    vectors,
    planes,
    lines,
    parallelepipeds: [],
    rotationRings: [],
    points,
  };
}

export function buildEigenScene(
  rawMatrix: number[][],
  rawV: number[],
  eigen: EigenResult,
  tRaw: number,
  toggles: SceneToggles
): SceneRenderSpec {
  const t = easeInOut(tRaw);
  const dim = eigen.dimension;
  const m3: number[][] =
    dim === 2
      ? [
          [rawMatrix[0][0], rawMatrix[0][1], 0],
          [rawMatrix[1][0], rawMatrix[1][1], 0],
          [0, 0, 1],
        ]
      : [
          [rawMatrix[0][0], rawMatrix[0][1], rawMatrix[0][2]],
          [rawMatrix[1][0], rawMatrix[1][1], rawMatrix[1][2]],
          [rawMatrix[2][0], rawMatrix[2][1], rawMatrix[2][2]],
        ];

  const v0: Vec3 = dim === 2 ? [rawV[0] ?? 2, rawV[1] ?? 1, 0] : [rawV[0] ?? 2, rawV[1] ?? 1, rawV[2] ?? 3];
  const av = mulMat3Vec3(m3, v0);
  const vCur = lerpVec3(v0, av, t);

  const vectors: SceneVectorItem[] = [
    // Test vector (shows non-eigenvectors swinging off their span!)
    { to: v0, color: COLORS.white, dashed: true, opacity: 0.35 },
    { to: vCur, color: COLORS.white, showBox: toggles.showProjBox, label: t > 0.05 ? 'Av' : 'v', radius: 0.042 },
  ];

  // Basis morph cube
  const parallelepipeds: SceneParallelepiped[] = [];
  if (toggles.showCube) {
    const iPrime: Vec3 = [m3[0][0], m3[1][0], m3[2][0]];
    const jPrime: Vec3 = [m3[0][1], m3[1][1], m3[2][1]];
    const kPrime: Vec3 = [m3[0][2], m3[1][2], m3[2][2]];
    parallelepipeds.push({
      i: lerpVec3([1, 0, 0], iPrime, t),
      j: lerpVec3([0, 1, 0], jPrime, t),
      k: lerpVec3([0, 0, 1], kPrime, t),
      color: COLORS.x,
      opacity: 0.1,
      is2D: dim === 2,
    });
  }

  const lines: SceneLineItem[] = [];
  const eigenColors = [COLORS.gold, COLORS.cyan, COLORS.magenta];
  const allVecs: Vec3[] = [v0, av];

  let colorIdx = 0;
  eigen.realEigenpairs.forEach((pair) => {
    pair.eigenvectors.forEach((ev) => {
      const col = eigenColors[colorIdx % eigenColors.length];
      colorIdx++;
      const unitEv = normalize3(ev) ?? ev;
      const startVec: Vec3 = [unitEv[0] * 1.6, unitEv[1] * 1.6, unitEv[2] * 1.6];
      const endVec: Vec3 = [
        startVec[0] * pair.eigenvalue,
        startVec[1] * pair.eigenvalue,
        startVec[2] * pair.eigenvalue,
      ];
      allVecs.push(startVec, endVec);

      // Invariant eigenspan line
      lines.push({
        point: [0, 0, 0],
        dir: unitEv,
        color: col,
        opacity: 0.72,
      });

      // Ghost original eigenvector and animated scaled eigenvector
      vectors.push({ to: startVec, color: col, dashed: true, opacity: 0.45 });
      const curEv = lerpVec3(startVec, endVec, t);
      vectors.push({
        to: curEv,
        color: col,
        label: `λ=${Number(pair.eigenvalue.toFixed(2))}`,
        radius: 0.04,
      });
    });
  });

  // Trail on test vector v
  const trail: Vec3[] = [];
  if (tRaw > 0.01) {
    for (let s = 0; s <= 24; s++) {
      const f = easeInOut((s / 24) * tRaw);
      trail.push(lerpVec3(v0, av, f));
    }
  }

  // Span line of v0 so user sees v swinging off its original span
  lines.push({
    point: [0, 0, 0],
    dir: v0,
    color: 0x64748b,
    opacity: 0.4,
  });

  return {
    extent: Math.min(18, maxAbsVec(allVecs) + 1.5),
    vectors,
    planes: [],
    lines,
    parallelepipeds,
    rotationRings: [],
    points: [],
    trail,
  };
}
