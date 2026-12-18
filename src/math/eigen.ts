import { Vec3, det3, normalize3 } from './transform';

export interface EigenPair {
  eigenvalue: number;
  algebraicMultiplicity: number;
  geometricMultiplicity: number;
  /** Each eigenvector is normalized or clean integer-scaled 3D vector (z=0 for 2x2). */
  eigenvectors: Vec3[];
}

export interface ComplexEigenInfo {
  real: number;
  imag: number;
  rotationAngleDeg: number;
  magnitude: number;
}

export interface EigenResult {
  dimension: 2 | 3;
  characteristicCoeffs: number[];
  characteristicLatex: string;
  realEigenpairs: EigenPair[];
  complexPairs: ComplexEigenInfo[];
  isDefective: boolean;
  totalGeometricMultiplicity: number;
}

function cleanZero(x: number, eps = 1e-7): number {
  return Math.abs(x) < eps ? 0 : x;
}

function formatNum(x: number): string {
  const c = cleanZero(x, 1e-6);
  if (Math.abs(c - Math.round(c)) < 1e-5) return String(Math.round(c));
  return c.toFixed(3).replace(/\.?0+$/, '');
}

/** Scales a real vector so its smallest nonzero component becomes a clean integer if close. */
function prettifyVector(vec: number[]): Vec3 {
  const padded: Vec3 = [vec[0] ?? 0, vec[1] ?? 0, vec[2] ?? 0];
  const norm = Math.hypot(padded[0], padded[1], padded[2]);
  if (norm < 1e-9) return [0, 0, 0];

  // Try scaling by the smallest nonzero entry to recover clean textbook integers (e.g., [3, 5, 2])
  const absVals = padded.map(Math.abs).filter((v) => v > 1e-6);
  if (absVals.length > 0) {
    const minVal = Math.min(...absVals);
    const scaled = padded.map((v) => v / minVal) as Vec3;
    // Flip sign so last or first nonzero is positive cleanly
    const firstNonZero = scaled.find((v) => Math.abs(v) > 1e-6) ?? 1;
    const oriented = (firstNonZero < 0 && scaled.filter((v) => v < -1e-6).length > scaled.filter((v) => v > 1e-6).length
      ? scaled.map((v) => -v)
      : scaled) as Vec3;

    // Check small integer denominators k = 1..12
    for (let k = 1; k <= 12; k++) {
      const cand = oriented.map((v) => v * k);
      if (cand.every((v) => Math.abs(v - Math.round(v)) < 1e-4)) {
        const rounded = cand.map((v) => Math.round(v)) as Vec3;
        return rounded;
      }
    }
  }
  return normalize3(padded) ?? [0, 0, 0];
}

/** Numerical RREF nullspace of an n x n matrix M. */
function nullspaceBasisNumeric(mat: number[][], tol = 1e-5): number[][] {
  const m = mat.length;
  const n = mat[0].length;
  const a = mat.map((r) => r.slice());
  const pivots: Array<[number, number]> = [];
  let row = 0;

  for (let col = 0; col < n && row < m; col++) {
    let best = row;
    let bestVal = Math.abs(a[row][col]);
    for (let r = row + 1; r < m; r++) {
      if (Math.abs(a[r][col]) > bestVal) {
        bestVal = Math.abs(a[r][col]);
        best = r;
      }
    }
    if (bestVal < tol) continue;

    if (best !== row) {
      const tmp = a[row];
      a[row] = a[best];
      a[best] = tmp;
    }

    const pv = a[row][col];
    for (let c = col; c < n; c++) a[row][c] /= pv;

    for (let r = 0; r < m; r++) {
      if (r === row) continue;
      const f = a[r][col];
      if (Math.abs(f) < tol) continue;
      for (let c = col; c < n; c++) a[r][c] -= f * a[row][c];
    }

    pivots.push([row, col]);
    row++;
  }

  const pivotCols = new Set(pivots.map(([, c]) => c));
  const basis: number[][] = [];
  for (let free = 0; free < n; free++) {
    if (pivotCols.has(free)) continue;
    const v = new Array<number>(n).fill(0);
    v[free] = 1;
    for (const [pr, pc] of pivots) {
      v[pc] = -a[pr][free];
    }
    basis.push(v);
  }
  return basis;
}

function matrixMaxAbs(matrix: number[][]): number {
  let m = 0;
  for (const row of matrix) {
    for (const v of row) {
      m = Math.max(m, Math.abs(v));
    }
  }
  return m;
}

function solveCubicRealAndComplex(c2: number, c1: number, c0: number, scale = 1): {
  realRoots: number[];
  complexRoots: ComplexEigenInfo[];
} {
  // Solve lambda^3 - c2*lambda^2 + c1*lambda - c0 = 0
  // Substitute lambda = t + c2/3 => t^3 + p*t + q = 0
  const a = -c2;
  const b = c1;
  const c = -c0;
  const shift = a / 3;
  const p = b - (a * a) / 3;
  const q = (2 * a * a * a) / 27 - (a * b) / 3 + c;
  const disc = (q * q) / 4 + (p * p * p) / 27;
  const s = Math.max(scale, 1e-12);
  const discEps = 1e-9 * Math.pow(s, 6);
  const zeroEps = 1e-7 * s;

  const evalPoly = (x: number) => ((x + a) * x + b) * x + c;
  const evalDeriv = (x: number) => (3 * x + 2 * a) * x + b;
  const polish = (x0: number): number => {
    let x = x0;
    for (let i = 0; i < 6; i++) {
      const fx = evalPoly(x);
      const dfx = evalDeriv(x);
      if (Math.abs(dfx) < 1e-12 * s * s) break;
      x -= fx / dfx;
    }
    return x;
  };

  if (disc <= discEps) {
    // 3 real roots (trigonometric Vieta formula)
    if (Math.abs(p) < 1e-11 * s * s && Math.abs(q) < 1e-11 * s * s * s) {
      const r = cleanZero(-shift, zeroEps);
      return { realRoots: [r, r, r], complexRoots: [] };
    }
    const r = Math.sqrt(Math.max(0, -p / 3));
    const phiArg = Math.max(-1, Math.min(1, (-q / 2) / Math.max(1e-30, r * r * r)));
    const phi = Math.acos(phiArg);
    const roots = [
      2 * r * Math.cos(phi / 3) - shift,
      2 * r * Math.cos((phi + 2 * Math.PI) / 3) - shift,
      2 * r * Math.cos((phi + 4 * Math.PI) / 3) - shift,
    ].map((x) => cleanZero(Math.abs(evalDeriv(x)) > 1e-5 * s * s ? polish(x) : x, zeroEps));
    return { realRoots: roots, complexRoots: [] };
  }

  // 1 real root + 2 complex conjugate roots
  const sqrtDisc = Math.sqrt(disc);
  const u = Math.cbrt(-q / 2 + sqrtDisc);
  const v = Math.cbrt(-q / 2 - sqrtDisc);
  const realRoot = polish(u + v - shift);
  const realPart = -(u + v) / 2 - shift;
  const imagPart = (Math.sqrt(3) / 2) * Math.abs(u - v);
  return {
    realRoots: [cleanZero(realRoot, zeroEps)],
    complexRoots: [
      {
        real: cleanZero(realPart, zeroEps),
        imag: cleanZero(imagPart, zeroEps),
        rotationAngleDeg: (Math.atan2(imagPart, realPart) * 180) / Math.PI,
        magnitude: Math.hypot(realPart, imagPart),
      },
    ],
  };
}

function clusterRoots(roots: number[], tol = 1e-3, zeroEps = 1e-6): Array<{ value: number; count: number }> {
  const sorted = [...roots].sort((x, y) => y - x);
  const clusters: Array<{ sum: number; count: number }> = [];
  for (const r of sorted) {
    const match = clusters.find((cl) => Math.abs(cl.sum / cl.count - r) < tol);
    if (match) {
      match.sum += r;
      match.count += 1;
    } else {
      clusters.push({ sum: r, count: 1 });
    }
  }
  return clusters.map((cl) => {
    const avg = cl.sum / cl.count;
    const snapped = Math.abs(avg) >= 1e-3 && Math.abs(avg - Math.round(avg)) < 1e-4 ? Math.round(avg) : avg;
    return { value: cleanZero(snapped, zeroEps), count: cl.count };
  });
}

function buildCharPolyLatex2(tr: number, det: number): string {
  const trTerm =
    Math.abs(tr) < 1e-7
      ? ''
      : tr > 0
      ? ` - ${formatNum(tr)}\\lambda`
      : ` + ${formatNum(-tr)}\\lambda`;
  const detTerm =
    Math.abs(det) < 1e-7
      ? ''
      : det > 0
      ? ` + ${formatNum(det)}`
      : ` - ${formatNum(-det)}`;
  return `\\lambda^2${trTerm}${detTerm} = 0`;
}

function buildCharPolyLatex3(c2: number, c1: number, c0: number): string {
  const t2 = Math.abs(c2) < 1e-7 ? '' : c2 > 0 ? ` - ${formatNum(c2)}\\lambda^2` : ` + ${formatNum(-c2)}\\lambda^2`;
  const t1 = Math.abs(c1) < 1e-7 ? '' : c1 > 0 ? ` + ${formatNum(c1)}\\lambda` : ` - ${formatNum(-c1)}\\lambda`;
  const t0 = Math.abs(c0) < 1e-7 ? '' : c0 > 0 ? ` - ${formatNum(c0)}` : ` + ${formatNum(-c0)}`;
  return `\\lambda^3${t2}${t1}${t0} = 0`;
}

export function solveEigen(matrix: number[][]): EigenResult {
  const dim: 2 | 3 = matrix.length === 2 ? 2 : 3;
  const matScale = Math.max(matrixMaxAbs(matrix), 1e-12);
  const zeroEps = 1e-7 * matScale;
  const nullTol = Math.max(matScale * 1e-4, 1e-12);
  const nullFallbackTol = Math.max(matScale * 1e-2, 1e-10);

  if (dim === 2) {
    const a = matrix[0][0];
    const b = matrix[0][1];
    const c = matrix[1][0];
    const d = matrix[1][1];
    const tr = a + d;
    const det = a * d - b * c;
    const disc = tr * tr - 4 * det;

    if (disc < -1e-7 * matScale * matScale) {
      const real = cleanZero(tr / 2, zeroEps);
      const imag = Math.sqrt(-disc) / 2;
      return {
        dimension: 2,
        characteristicCoeffs: [1, -tr, det],
        characteristicLatex: buildCharPolyLatex2(tr, det),
        realEigenpairs: [],
        complexPairs: [
          {
            real,
            imag,
            rotationAngleDeg: (Math.atan2(imag, real) * 180) / Math.PI,
            magnitude: Math.hypot(real, imag),
          },
        ],
        isDefective: false,
        totalGeometricMultiplicity: 0,
      };
    }

    const sqrtD = Math.sqrt(Math.max(0, disc));
    const roots = [(tr + sqrtD) / 2, (tr - sqrtD) / 2];
    const clustered = clusterRoots(roots, Math.max(matScale * 1e-4, 1e-12), zeroEps);

    const realEigenpairs: EigenPair[] = clustered.map(({ value, count }) => {
      const shifted = [
        [a - value, b],
        [c, d - value],
      ];
      let basis = nullspaceBasisNumeric(shifted, nullTol).map(prettifyVector);
      if (basis.length === 0) {
        basis = nullspaceBasisNumeric(shifted, nullFallbackTol).map(prettifyVector);
      }
      return {
        eigenvalue: value,
        algebraicMultiplicity: count,
        geometricMultiplicity: basis.length,
        eigenvectors: basis,
      };
    });

    const totalGeom = realEigenpairs.reduce((acc, p) => acc + p.geometricMultiplicity, 0);
    return {
      dimension: 2,
      characteristicCoeffs: [1, -tr, det],
      characteristicLatex: buildCharPolyLatex2(tr, det),
      realEigenpairs,
      complexPairs: [],
      isDefective: totalGeom < 2,
      totalGeometricMultiplicity: totalGeom,
    };
  }

  // 3x3 characteristic polynomial: det(lambda I - A) = lambda^3 - c2*lambda^2 + c1*lambda - c0
  const m = matrix;
  const c2 = m[0][0] + m[1][1] + m[2][2];
  // Sum of 2x2 principal minors
  const c1 =
    (m[0][0] * m[1][1] - m[0][1] * m[1][0]) +
    (m[0][0] * m[2][2] - m[0][2] * m[2][0]) +
    (m[1][1] * m[2][2] - m[1][2] * m[2][1]);
  const c0 = det3(m);

  const { realRoots, complexRoots } = solveCubicRealAndComplex(c2, c1, c0, matScale);
  const clustered = clusterRoots(realRoots, Math.max(matScale * 1e-3, 1e-11), zeroEps);

  const realEigenpairs: EigenPair[] = clustered.map(({ value, count }) => {
    const shifted = [
      [m[0][0] - value, m[0][1], m[0][2]],
      [m[1][0], m[1][1] - value, m[1][2]],
      [m[2][0], m[2][1], m[2][2] - value],
    ];
    let basis = nullspaceBasisNumeric(shifted, nullTol).map(prettifyVector);
    // If numerical tolerance missed a close repeated root's eigenvector, loosen relative to matrix scale
    if (basis.length === 0) {
      basis = nullspaceBasisNumeric(shifted, nullFallbackTol).map(prettifyVector);
    }
    return {
      eigenvalue: value,
      algebraicMultiplicity: count,
      geometricMultiplicity: basis.length,
      eigenvectors: basis,
    };
  });

  const totalGeom = realEigenpairs.reduce((acc, p) => acc + p.geometricMultiplicity, 0);
  const isDefective = complexRoots.length === 0 && totalGeom < 3;

  return {
    dimension: 3,
    characteristicCoeffs: [1, -c2, c1, -c0],
    characteristicLatex: buildCharPolyLatex3(c2, c1, c0),
    realEigenpairs,
    complexPairs: complexRoots,
    isDefective,
    totalGeometricMultiplicity: totalGeom,
  };
}
