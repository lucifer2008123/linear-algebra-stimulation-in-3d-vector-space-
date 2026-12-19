import { describe, expect, it } from 'vitest';
import { Fraction, matrixFromNumbers } from '../src/math/fraction';
import { computeEchelon } from '../src/math/echelon';
import { analyzeTransform } from '../src/math/transform';
import { solveEigen } from '../src/math/eigen';
import { PRESETS } from '../src/math/presets';
import { buildExplanation } from '../src/math/explanations';

function byId(id: string) {
  const found = PRESETS.find((p) => p.id === id);
  if (!found) throw new Error(`Missing preset ${id}`);
  return found;
}

function isCollinear3(a: number[], b: number[]): boolean {
  const cross = [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
  const n = Math.hypot(cross[0], cross[1], cross[2]);
  const na = Math.hypot(a[0], a[1], a[2]);
  const nb = Math.hypot(b[0], b[1], b[2]);
  return na > 1e-6 && nb > 1e-6 && n / (na * nb) < 1e-3;
}

describe('Tutorial 6 Q1 & Q2: Exact REF, RREF, and Rank', () => {
  const expectedRanks: Record<string, number> = {
    q1a: 2,
    q1b: 3,
    q1c: 3,
    q1d: 4,
    q1e: 3,
    q1f: 3,
    q2a: 2,
    q2b: 2,
    q2c: 3,
    q2d: 3,
    q2e: 3,
  };

  for (const [id, rank] of Object.entries(expectedRanks)) {
    it(`${id} produces exact rank ${rank}`, () => {
      const p = byId(id);
      const res = computeEchelon(matrixFromNumbers(p.matrix), {
        mode: p.echelonKind ?? 'ref',
      });
      expect(res.rankA).toBe(rank);
    });
  }

  it('Q2(a) RREF matches exact fractions [-8/5, 9/5] and [1/5, 2/5]', () => {
    const res = computeEchelon(matrixFromNumbers(byId('q2a').matrix), { mode: 'rref' });
    expect(res.finalMatrix[0][2].equals(Fraction.of(-8, 5))).toBe(true);
    expect(res.finalMatrix[0][3].equals(Fraction.of(9, 5))).toBe(true);
    expect(res.finalMatrix[1][2].equals(Fraction.of(1, 5))).toBe(true);
    expect(res.finalMatrix[1][3].equals(Fraction.of(2, 5))).toBe(true);
  });

  it('Q2(b) RREF matches [7/11, -1] and [-1/11, 2]', () => {
    const res = computeEchelon(matrixFromNumbers(byId('q2b').matrix), { mode: 'rref' });
    expect(res.finalMatrix[0][2].equals(Fraction.of(7, 11))).toBe(true);
    expect(res.finalMatrix[0][3].equals(Fraction.of(-1))).toBe(true);
    expect(res.finalMatrix[1][2].equals(Fraction.of(-1, 11))).toBe(true);
    expect(res.finalMatrix[1][3].equals(Fraction.of(2))).toBe(true);
  });
});

describe('Tutorial 6 Q3–Q8: Systems & Consistency', () => {
  it('Q3(a) homogeneous trivial zero solution', () => {
    const res = computeEchelon(matrixFromNumbers(byId('q3a').matrix), {
      mode: 'rref',
      isAugmented: true,
    });
    expect(res.rankA).toBe(3);
    expect(res.nullity).toBe(0);
    expect(res.nullspaceBasis).toHaveLength(0);
  });

  it('Q3(b) homogeneous solution line t*[-10/7, 8/7, 1]', () => {
    const res = computeEchelon(matrixFromNumbers(byId('q3b').matrix), {
      mode: 'rref',
      isAugmented: true,
    });
    expect(res.rankA).toBe(2);
    expect(res.nullity).toBe(1);
    const v = res.nullspaceBasis[0];
    expect(v[0].equals(Fraction.of(-10, 7))).toBe(true);
    expect(v[1].equals(Fraction.of(8, 7))).toBe(true);
    expect(v[2].equals(Fraction.of(1))).toBe(true);
  });

  it('Q3(c) 4-var homogeneous 2D nullspace matches PDF', () => {
    const res = computeEchelon(matrixFromNumbers(byId('q3c').matrix), {
      mode: 'rref',
      isAugmented: true,
    });
    expect(res.nullity).toBe(2);
    expect(res.nullspaceBasis[0].map((f) => f.toPlain())).toEqual(['-1/2', '1', '0', '0']);
    expect(res.nullspaceBasis[1].map((f) => f.toPlain())).toEqual(['-1/2', '0', '-1', '1']);
  });

  it('Q4(a) inconsistent, Q4(b) (3/7, 13/7, 12/7), Q4(c) line, Q4(d) (7,-9,5)', () => {
    const r4a = computeEchelon(matrixFromNumbers(byId('q4a').matrix), { mode: 'rref', isAugmented: true });
    expect(r4a.isConsistent).toBe(false);
    expect(r4a.rankA).toBe(2);
    expect(r4a.rankAugmented).toBe(3);

    const r4b = computeEchelon(matrixFromNumbers(byId('q4b').matrix), { mode: 'rref', isAugmented: true });
    expect(r4b.isConsistent).toBe(true);
    expect(r4b.particularSolution?.map((f) => f.toPlain())).toEqual(['3/7', '13/7', '12/7']);

    const r4c = computeEchelon(matrixFromNumbers(byId('q4c').matrix), { mode: 'rref', isAugmented: true });
    expect(r4c.isConsistent).toBe(true);
    expect(r4c.particularSolution?.map((f) => f.toPlain())).toEqual(['1', '-2', '0']);
    expect(r4c.nullspaceBasis[0].map((f) => f.toPlain())).toEqual(['0', '3', '1']);

    const r4d = computeEchelon(matrixFromNumbers(byId('q4d').matrix), { mode: 'rref', isAugmented: true });
    expect(r4d.particularSolution?.map((f) => f.toPlain())).toEqual(['7', '-9', '5']);
  });

  it('Q5 DC Circuit (10, 14, 9) and Q6 Tensions (0.8, 0.4, 0.2)', () => {
    const r5 = computeEchelon(matrixFromNumbers(byId('q5').matrix), { mode: 'rref', isAugmented: true });
    expect(r5.particularSolution?.map((f) => f.toNumber())).toEqual([10, 14, 9]);

    const r6 = computeEchelon(matrixFromNumbers(byId('q6').matrix), { mode: 'rref', isAugmented: true });
    expect(r6.particularSolution?.map((f) => f.toNumber())).toEqual([0.8, 0.4, 0.2]);
  });

  it('Q7 parametric λ = 3 and λ = -1/5 yield nontrivial solutions; Q8 a/b flips consistency', () => {
    const q7 = byId('q7');
    for (const lam of [3, -0.2]) {
      const mat = q7.buildMatrix!({ lambda: lam });
      const res = computeEchelon(matrixFromNumbers(mat), { mode: 'rref', isAugmented: true });
      expect(res.rankA).toBeLessThan(3);
    }
    const q7Trivial = computeEchelon(matrixFromNumbers(q7.buildMatrix!({ lambda: 1 })), {
      mode: 'rref',
      isAugmented: true,
    });
    expect(q7Trivial.rankA).toBe(3);

    const q8 = byId('q8');
    const q8Unique = computeEchelon(matrixFromNumbers(q8.buildMatrix!({ a: 1, b: 5 })), {
      mode: 'rref',
      isAugmented: true,
    });
    expect(q8Unique.isConsistent).toBe(true);
    expect(q8Unique.rankA).toBe(3);

    const q8Inf = computeEchelon(matrixFromNumbers(q8.buildMatrix!({ a: -1, b: 6 })), {
      mode: 'rref',
      isAugmented: true,
    });
    expect(q8Inf.isConsistent).toBe(true);
    expect(q8Inf.rankA).toBe(2);

    const q8None = computeEchelon(matrixFromNumbers(q8.buildMatrix!({ a: -1, b: 4 })), {
      mode: 'rref',
      isAugmented: true,
    });
    expect(q8None.isConsistent).toBe(false);
    expect(q8None.rankA).toBe(2);
    expect(q8None.rankAugmented).toBe(3);
  });
});

describe('Transform Rotation Axis & Angle Extraction', () => {
  it('detects 120 deg rotation around (1,1,1) for cyclic permutation matrix', () => {
    const p = byId('tx-rot-diag');
    const res = analyzeTransform(p.matrix, [2, 1, 3]);
    expect(res.rotation.kind).toBe('pure-rotation');
    expect(res.rotation.matrixAngleDeg).toBeCloseTo(120, 2);
    expect(res.rotation.matrixAxis).not.toBeNull();
    expect(isCollinear3(res.rotation.matrixAxis!, [1, 1, 1])).toBe(true);
    expect(res.transformedV).toEqual([3, 2, 1]);
  });

  it('detects rank 2 and rank 1 collapses cleanly', () => {
    expect(analyzeTransform(byId('tx-rank2').matrix, [1, 1, 1]).rank).toBe(2);
    expect(analyzeTransform(byId('tx-rank1').matrix, [1, 1, 1]).rank).toBe(1);
  });
});

describe('Tutorial 6 Q9: Eigenvalues & Eigenvectors', () => {
  it('Q9(a)-(d) 2x2 real eigenvalues & eigenvectors', () => {
    const r9a = solveEigen(byId('q9a').matrix);
    expect(r9a.realEigenpairs.map((e) => e.eigenvalue)).toEqual([4, -3]);
    expect(isCollinear3(r9a.realEigenpairs[0].eigenvectors[0], [2, 1, 0])).toBe(true);
    expect(isCollinear3(r9a.realEigenpairs[1].eigenvectors[0], [1, -3, 0])).toBe(true);

    const r9b = solveEigen(byId('q9b').matrix);
    expect(r9b.realEigenpairs.map((e) => e.eigenvalue)).toEqual([10, 3]);

    const r9c = solveEigen(byId('q9c').matrix);
    expect(r9c.realEigenpairs.map((e) => e.eigenvalue)).toEqual([5, -1]);

    const r9d = solveEigen(byId('q9d').matrix);
    expect(r9d.realEigenpairs.map((e) => e.eigenvalue)).toEqual([3, 2]);
  });

  it('Q9(e) defective 2x2 repeated eigenvalue 3 with 1 eigenvector [-1, 1]', () => {
    const r9e = solveEigen(byId('q9e').matrix);
    expect(r9e.isDefective).toBe(true);
    expect(r9e.realEigenpairs).toHaveLength(1);
    expect(r9e.realEigenpairs[0].eigenvalue).toBe(3);
    expect(r9e.realEigenpairs[0].algebraicMultiplicity).toBe(2);
    expect(r9e.realEigenpairs[0].geometricMultiplicity).toBe(1);
    expect(isCollinear3(r9e.realEigenpairs[0].eigenvectors[0], [-1, 1, 0])).toBe(true);
  });

  it('Q9(g)-(k) 3x3 eigenvalues & eigenvectors including defective Q9(j) & Q9(k)', () => {
    const r9g = solveEigen(byId('q9g').matrix);
    expect(r9g.isDefective).toBe(false);
    expect(r9g.realEigenpairs.map((e) => e.eigenvalue)).toEqual([2, 1]);
    expect(r9g.realEigenpairs[1].geometricMultiplicity).toBe(2);

    const r9h = solveEigen(byId('q9h').matrix);
    expect(r9h.realEigenpairs.map((e) => e.eigenvalue)).toEqual([2, 1, 0]);
    expect(isCollinear3(r9h.realEigenpairs[0].eigenvectors[0], [7, 3, 1])).toBe(true);
    expect(isCollinear3(r9h.realEigenpairs[1].eigenvectors[0], [3, 2, 1])).toBe(true);
    expect(isCollinear3(r9h.realEigenpairs[2].eigenvectors[0], [1, 1, 1])).toBe(true);

    const r9i = solveEigen(byId('q9i').matrix);
    expect(r9i.realEigenpairs.map((e) => e.eigenvalue)).toEqual([3, 2, 1]);

    const r9j = solveEigen(byId('q9j').matrix);
    expect(r9j.isDefective).toBe(true);
    expect(r9j.realEigenpairs[0].eigenvalue).toBe(1);
    expect(r9j.realEigenpairs[0].geometricMultiplicity).toBe(1);
    expect(isCollinear3(r9j.realEigenpairs[0].eigenvectors[0], [1, 0, 0])).toBe(true);

    const r9k = solveEigen(byId('q9k').matrix);
    expect(r9k.isDefective).toBe(false);
    expect(r9k.realEigenpairs).toHaveLength(3);
    expect(r9k.realEigenpairs[0].eigenvalue).toBeCloseTo((7 + Math.sqrt(13)) / 2, 4);
    expect(r9k.realEigenpairs[1].eigenvalue).toBeCloseTo(2, 4);
    expect(r9k.realEigenpairs[2].eigenvalue).toBeCloseTo((7 - Math.sqrt(13)) / 2, 4);
    expect(isCollinear3(r9k.realEigenpairs[1].eigenvectors[0], [3, 5, 2])).toBe(true);
  });
});

describe('Context-aware Visualization Explanations', () => {
  it('generates plain-language captions and guides for all 4 modes', () => {
    const pTx = byId('tx-rot-diag');
    const tx = analyzeTransform(pTx.matrix, [2, 1, 3]);
    const expTx = buildExplanation({
      mode: 'transform',
      preset: pTx,
      t: 1,
      stepIndex: 0,
      matrix: pTx.matrix,
      echelon: null,
      transform: tx,
      eigen: null,
    });
    expect(expTx.stageCaption).toContain('120');
    expect(expTx.whatYouSeePoints.length).toBeGreaterThanOrEqual(3);

    const pRef = byId('q1a');
    const echRef = computeEchelon(matrixFromNumbers(pRef.matrix), { mode: 'ref' });
    const expRef = buildExplanation({
      mode: 'ref',
      preset: pRef,
      t: 1,
      stepIndex: echRef.steps.length - 1,
      matrix: pRef.matrix,
      echelon: echRef,
      transform: null,
      eigen: null,
    });
    expect(expRef.stageCaption).toContain('Rank = 2');

    const pSys = byId('q4a');
    const echSys = computeEchelon(matrixFromNumbers(pSys.matrix), { mode: 'rref', isAugmented: true });
    const expSys = buildExplanation({
      mode: 'systems',
      preset: pSys,
      t: 1,
      stepIndex: 0,
      matrix: pSys.matrix,
      echelon: echSys,
      transform: null,
      eigen: null,
    });
    expect(expSys.stageCaption).toContain('No solution');

    const pEig = byId('q9j');
    const eg = solveEigen(pEig.matrix);
    const expEig = buildExplanation({
      mode: 'eigen',
      preset: pEig,
      t: 1,
      stepIndex: 0,
      matrix: pEig.matrix,
      echelon: null,
      transform: null,
      eigen: eg,
    });
    expect(expEig.stageCaption).toContain('Leaning shear');
  });
});
