export type Vec3 = [number, number, number];

export interface RotationAnalysis {
  kind: 'identity' | 'pure-rotation' | 'reflection' | 'general' | 'singular';
  /** Closest orthogonal rotation axis (for polar decomposition R when det != 0, or null if zero angle). */
  matrixAxis: Vec3 | null;
  /** Angle in degrees for matrix rotation R. */
  matrixAngleDeg: number;
  /** Direct axis perpendicular to v and A*v (v x Av). */
  vectorSwingAxis: Vec3 | null;
  /** Angle in degrees between v and A*v. */
  vectorSwingAngleDeg: number;
  /** ||A*v|| / ||v|| */
  vectorLengthScale: number;
  /** Whether det(A) < 0 (orientation-reversing). */
  flipsOrientation: boolean;
}

export interface TransformResult {
  dimension: 2 | 3;
  /** Always normalized to 3x3 for 3D scene rendering (2x2 embeds in xy-plane with k=(0,0,1)). */
  matrix3: [Vec3, Vec3, Vec3];
  iPrime: Vec3;
  jPrime: Vec3;
  kPrime: Vec3;
  v: Vec3;
  transformedV: Vec3;
  determinant: number;
  trace: number;
  rank: number;
  /** When rank == 2, normal vector of the spanned plane; when rank == 1, direction vector of the spanned line. */
  spanNormalOrDir: Vec3 | null;
  rotation: RotationAnalysis;
}

export function dot3(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

export function cross3(a: Vec3, b: Vec3): Vec3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

export function norm3(a: Vec3): number {
  return Math.hypot(a[0], a[1], a[2]);
}

export function normalize3(a: Vec3): Vec3 | null {
  const n = norm3(a);
  if (n < 1e-9) return null;
  return [a[0] / n, a[1] / n, a[2] / n];
}

export function mulMat3Vec3(m: number[][], v: Vec3): Vec3 {
  return [
    m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2],
    m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2],
    m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2],
  ];
}

export function det3(m: number[][]): number {
  return (
    m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
    m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
    m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0])
  );
}

function invert3(m: number[][]): number[][] | null {
  const d = det3(m);
  if (Math.abs(d) < 1e-10) return null;
  const invD = 1 / d;
  return [
    [
      (m[1][1] * m[2][2] - m[1][2] * m[2][1]) * invD,
      (m[0][2] * m[2][1] - m[0][1] * m[2][2]) * invD,
      (m[0][1] * m[1][2] - m[0][2] * m[1][1]) * invD,
    ],
    [
      (m[1][2] * m[2][0] - m[1][0] * m[2][2]) * invD,
      (m[0][0] * m[2][2] - m[0][2] * m[2][0]) * invD,
      (m[0][2] * m[1][0] - m[0][0] * m[1][2]) * invD,
    ],
    [
      (m[1][0] * m[2][1] - m[1][1] * m[2][0]) * invD,
      (m[0][1] * m[2][0] - m[0][0] * m[2][1]) * invD,
      (m[0][0] * m[1][1] - m[0][1] * m[1][0]) * invD,
    ],
  ];
}

function transpose3(m: number[][]): number[][] {
  return [
    [m[0][0], m[1][0], m[2][0]],
    [m[0][1], m[1][1], m[2][1]],
    [m[0][2], m[1][2], m[2][2]],
  ];
}

function isOrthogonal3(m: number[][]): boolean {
  const mt = transpose3(m);
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      let s = 0;
      for (let k = 0; k < 3; k++) s += mt[i][k] * m[k][j];
      const target = i === j ? 1 : 0;
      if (Math.abs(s - target) > 1e-4) return false;
    }
  }
  return true;
}

/** Higham's quadratically convergent polar decomposition A = R * S for invertible 3x3 matrices. */
function polarRotation3(m: number[][]): number[][] | null {
  let r = m.map((row) => row.slice());
  for (let iter = 0; iter < 16; iter++) {
    const inv = invert3(r);
    if (!inv) return null;
    const invT = transpose3(inv);
    let maxDiff = 0;
    const next = [
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ];
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        next[i][j] = 0.5 * (r[i][j] + invT[i][j]);
        maxDiff = Math.max(maxDiff, Math.abs(next[i][j] - r[i][j]));
      }
    }
    r = next;
    if (maxDiff < 1e-8) break;
  }
  return r;
}

/** Extracts Euler axis and angle (degrees) from a proper 3D rotation matrix R in SO(3). */
function axisAngleFromSO3(r: number[][]): { axis: Vec3 | null; angleDeg: number } {
  const tr = r[0][0] + r[1][1] + r[2][2];
  const cosTheta = Math.max(-1, Math.min(1, (tr - 1) / 2));
  const angleRad = Math.acos(cosTheta);
  const angleDeg = (angleRad * 180) / Math.PI;

  if (angleDeg < 1e-4) {
    return { axis: null, angleDeg: 0 };
  }

  // Standard skew-symmetric extraction
  const rawAxis: Vec3 = [
    r[2][1] - r[1][2],
    r[0][2] - r[2][0],
    r[1][0] - r[0][1],
  ];
  const normalized = normalize3(rawAxis);
  if (normalized && Math.sin(angleRad) > 1e-4) {
    return { axis: normalized, angleDeg };
  }

  // 180-degree rotation fallback: largest diagonal of (R + I) / 2
  const diag = [
    Math.max(0, (r[0][0] + 1) / 2),
    Math.max(0, (r[1][1] + 1) / 2),
    Math.max(0, (r[2][2] + 1) / 2),
  ];
  if (diag[0] >= diag[1] && diag[0] >= diag[2]) {
    const x = Math.sqrt(diag[0]);
    const y = (r[0][1] + r[1][0]) / (4 * x);
    const z = (r[0][2] + r[2][0]) / (4 * x);
    return { axis: normalize3([x, y, z]), angleDeg: 180 };
  }
  if (diag[1] >= diag[2]) {
    const y = Math.sqrt(diag[1]);
    const x = (r[0][1] + r[1][0]) / (4 * y);
    const z = (r[1][2] + r[2][1]) / (4 * y);
    return { axis: normalize3([x, y, z]), angleDeg: 180 };
  }
  const z = Math.sqrt(diag[2]);
  const x = (r[0][2] + r[2][0]) / (4 * z);
  const y = (r[1][2] + r[2][1]) / (4 * z);
  return { axis: normalize3([x, y, z]), angleDeg: 180 };
}

function numericalRank3(cols: Vec3[]): { rank: number; spanNormalOrDir: Vec3 | null } {
  const norms = cols.map(norm3);
  const tol = 1e-6;
  const nonZero = cols.filter((_, idx) => norms[idx] > tol);
  if (nonZero.length === 0) return { rank: 0, spanNormalOrDir: null };

  // Check pairwise cross products for rank >= 2
  let bestCross: Vec3 | null = null;
  let bestCrossNorm = 0;
  for (let i = 0; i < nonZero.length; i++) {
    for (let j = i + 1; j < nonZero.length; j++) {
      const c = cross3(nonZero[i], nonZero[j]);
      const cn = norm3(c);
      if (cn > bestCrossNorm) {
        bestCrossNorm = cn;
        bestCross = c;
      }
    }
  }

  if (bestCrossNorm <= tol || !bestCross) {
    // All columns are collinear -> rank 1
    const longest = nonZero.reduce((a, b) => (norm3(a) >= norm3(b) ? a : b));
    return { rank: 1, spanNormalOrDir: normalize3(longest) };
  }

  // Check determinant against remaining columns
  const normal = normalize3(bestCross)!;
  const maxProj = Math.max(...nonZero.map((c) => Math.abs(dot3(c, normal))));
  if (maxProj <= tol) {
    return { rank: 2, spanNormalOrDir: normal };
  }
  return { rank: 3, spanNormalOrDir: null };
}

export function analyzeTransform(rawMatrix: number[][], rawV: number[]): TransformResult {
  const dim: 2 | 3 = rawMatrix.length === 2 ? 2 : 3;
  const m: number[][] =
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

  const v: Vec3 = dim === 2 ? [rawV[0] ?? 1, rawV[1] ?? 1, 0] : [rawV[0] ?? 1, rawV[1] ?? 1, rawV[2] ?? 1];
  const iPrime: Vec3 = [m[0][0], m[1][0], m[2][0]];
  const jPrime: Vec3 = [m[0][1], m[1][1], m[2][1]];
  const kPrime: Vec3 = [m[0][2], m[1][2], m[2][2]];
  const transformedV = mulMat3Vec3(m, v);

  const det = dim === 2 ? m[0][0] * m[1][1] - m[0][1] * m[1][0] : det3(m);
  const tr = dim === 2 ? m[0][0] + m[1][1] : m[0][0] + m[1][1] + m[2][2];

  const colRankInfo = numericalRank3(dim === 2 ? [iPrime, jPrime] : [iPrime, jPrime, kPrime]);

  // Vector v -> Av swing analysis
  const vNorm = norm3(v);
  const avNorm = norm3(transformedV);
  let vectorSwingAxis: Vec3 | null = null;
  let vectorSwingAngleDeg = 0;
  if (vNorm > 1e-8 && avNorm > 1e-8) {
    const cosPhi = Math.max(-1, Math.min(1, dot3(v, transformedV) / (vNorm * avNorm)));
    vectorSwingAngleDeg = (Math.acos(cosPhi) * 180) / Math.PI;
    vectorSwingAxis = normalize3(cross3(v, transformedV));
  }

  // Matrix rotation axis analysis
  const flipsOrientation = det < -1e-8;
  let kind: RotationAnalysis['kind'] = 'general';
  let matrixAxis: Vec3 | null = null;
  let matrixAngleDeg = 0;

  if (Math.abs(det) < 1e-7) {
    kind = 'singular';
  } else {
    const isOrtho = isOrthogonal3(m);
    const polar = polarRotation3(m);
    if (polar) {
      // If det(polar) < 0 (reflection), negate to inspect proper rotation component of -polar
      const properRot =
        det3(polar) < 0 ? polar.map((row) => row.map((x) => -x)) : polar;
      const aa = axisAngleFromSO3(properRot);
      matrixAxis = aa.axis;
      matrixAngleDeg = aa.angleDeg;
      if (isOrtho) {
        if (flipsOrientation) {
          kind = 'reflection';
        } else if (matrixAngleDeg < 1e-3) {
          kind = 'identity';
        } else {
          kind = 'pure-rotation';
        }
      } else {
        kind = matrixAngleDeg < 1e-3 && !flipsOrientation ? 'identity' : 'general';
      }
    }
  }

  return {
    dimension: dim,
    matrix3: [
      [m[0][0], m[0][1], m[0][2]],
      [m[1][0], m[1][1], m[1][2]],
      [m[2][0], m[2][1], m[2][2]],
    ],
    iPrime,
    jPrime,
    kPrime,
    v,
    transformedV,
    determinant: det,
    trace: tr,
    rank: colRankInfo.rank,
    spanNormalOrDir: colRankInfo.spanNormalOrDir,
    rotation: {
      kind,
      matrixAxis,
      matrixAngleDeg,
      vectorSwingAxis,
      vectorSwingAngleDeg,
      vectorLengthScale: vNorm > 1e-8 ? avNorm / vNorm : 0,
      flipsOrientation,
    },
  };
}
