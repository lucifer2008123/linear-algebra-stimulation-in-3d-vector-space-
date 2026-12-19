import { describe, expect, it } from 'vitest';
import { computeEchelon } from '../src/math/echelon';
import { solveEigen } from '../src/math/eigen';
import { buildExplanation } from '../src/math/explanations';
import { Fraction, matrixFromNumbers } from '../src/math/fraction';
import { PRESETS } from '../src/math/presets';
import { analyzeTransform, mulMat3Vec3 } from '../src/math/transform';
import {
  buildEigenScene,
  buildRefScene,
  buildSystemsScene,
  buildTransformScene,
} from '../src/scene/sceneBuilder';

const ALL_TOGGLES = {
  showCube: true,
  showProjBox: true,
  showRotationAxis: true,
  showPlanes: true,
};

function assertFiniteNumbers(obj: unknown, label: string): void {
  if (typeof obj === 'number') {
    expect(Number.isFinite(obj), `${label} had non-finite number: ${obj}`).toBe(true);
    return;
  }
  if (Array.isArray(obj)) {
    obj.forEach((v, i) => assertFiniteNumbers(v, `${label}[${i}]`));
    return;
  }
  if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) {
      if (k === 'num' || k === 'den') continue;
      assertFiniteNumbers(v, `${label}.${k}`);
    }
  }
}

describe('All presets smoke & invariant audit', () => {
  it('every preset produces finite math, scene specs, and explanations without throwing', () => {
    for (const p of PRESETS) {
      const mat = p.buildMatrix
        ? p.buildMatrix(Object.fromEntries((p.params ?? []).map((x) => [x.key, x.defaultValue])))
        : p.matrix;

      if (p.mode === 'ref' || p.mode === 'systems') {
        const res = computeEchelon(matrixFromNumbers(mat), {
          mode: p.echelonKind ?? 'ref',
          isAugmented: Boolean(p.isAugmented),
        });
        expect(res.steps.length).toBeGreaterThanOrEqual(1);
        for (let s = 0; s < res.steps.length; s++) {
          const scene =
            p.mode === 'ref'
              ? buildRefScene(res, s, ALL_TOGGLES)
              : buildSystemsScene(res, s, ALL_TOGGLES);
          assertFiniteNumbers(scene, `${p.id}.step${s}`);
          const exp = buildExplanation({
            mode: p.mode,
            preset: p,
            t: 1,
            stepIndex: s,
            matrix: mat,
            echelon: res,
            transform: null,
            eigen: null,
          });
          expect(exp.stageCaption.length).toBeGreaterThan(0);
        }
      } else if (p.mode === 'transform') {
        const tx = analyzeTransform(mat, p.testVector ?? [2, 1, 3]);
        assertFiniteNumbers(tx, `${p.id}.tx`);
        for (const t of [0, 0.5, 1]) {
          const scene = buildTransformScene(tx, t, ALL_TOGGLES);
          assertFiniteNumbers(scene, `${p.id}.t=${t}`);
          const exp = buildExplanation({
            mode: 'transform',
            preset: p,
            t,
            stepIndex: 0,
            matrix: mat,
            echelon: null,
            transform: tx,
            eigen: null,
          });
          expect(exp.stageCaption.length).toBeGreaterThan(0);
        }
      } else if (p.mode === 'eigen') {
        const eg = solveEigen(mat);
        const tx = analyzeTransform(mat, p.testVector ?? [2, 1, 3]);
        assertFiniteNumbers(eg, `${p.id}.eg`);
        // Verify every computed real eigenvector satisfies A*v = lambda*v
        const m3 = tx.matrix3;
        for (const pair of eg.realEigenpairs) {
          for (const ev of pair.eigenvectors) {
            const av = mulMat3Vec3(m3, ev);
            const lv = [ev[0] * pair.eigenvalue, ev[1] * pair.eigenvalue, ev[2] * pair.eigenvalue];
            const err = Math.hypot(av[0] - lv[0], av[1] - lv[1], av[2] - lv[2]);
            const scale = Math.max(1, Math.hypot(...ev) * Math.max(1, Math.abs(pair.eigenvalue)));
            expect(err / scale, `${p.id} λ=${pair.eigenvalue} eigenvector residual`).toBeLessThan(1e-3);
          }
        }
        for (const t of [0, 0.5, 1]) {
          const scene = buildEigenScene(mat, p.testVector ?? [2, 1, 3], eg, t, ALL_TOGGLES);
          assertFiniteNumbers(scene, `${p.id}.t=${t}`);
        }
      }
    }
  });
});

describe('Math edge-case audit', () => {
  it('handles zero matrix and zero test vector cleanly', () => {
    const zero3 = [
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ];
    const tx = analyzeTransform(zero3, [0, 0, 0]);
    expect(tx.rank).toBe(0);
    expect(tx.determinant).toBe(0);
    expect(tx.rotation.kind).toBe('singular');
    assertFiniteNumbers(tx, 'zero3.tx');

    const ech = computeEchelon(matrixFromNumbers(zero3), { mode: 'rref' });
    expect(ech.rankA).toBe(0);
    expect(ech.nullity).toBe(3);

    const eg = solveEigen(zero3);
    expect(eg.realEigenpairs).toHaveLength(1);
    expect(eg.realEigenpairs[0].eigenvalue).toBe(0);
    expect(eg.realEigenpairs[0].geometricMultiplicity).toBe(3);
  });

  it('handles 180-degree rotation accurately', () => {
    const rot180Z = [
      [-1, 0, 0],
      [0, -1, 0],
      [0, 0, 1],
    ];
    const tx = analyzeTransform(rot180Z, [1, 2, 3]);
    expect(tx.rotation.kind).toBe('pure-rotation');
    expect(tx.rotation.matrixAngleDeg).toBeCloseTo(180, 2);
    expect(tx.rotation.matrixAxis).not.toBeNull();
    expect(Math.abs(tx.rotation.matrixAxis![2])).toBeCloseTo(1, 3);
  });

  it('handles 2x2 and 3x3 complex conjugate eigenvalues', () => {
    const rot90_2d = [
      [0, -1],
      [1, 0],
    ];
    const eg2 = solveEigen(rot90_2d);
    expect(eg2.realEigenpairs).toHaveLength(0);
    expect(eg2.complexPairs).toHaveLength(1);
    expect(eg2.complexPairs[0].rotationAngleDeg).toBeCloseTo(90, 2);
    expect(eg2.complexPairs[0].magnitude).toBeCloseTo(1, 4);

    const rot90Z_3d = [
      [0, -1, 0],
      [1, 0, 0],
      [0, 0, 1],
    ];
    const eg3 = solveEigen(rot90Z_3d);
    expect(eg3.realEigenpairs).toHaveLength(1);
    expect(eg3.realEigenpairs[0].eigenvalue).toBeCloseTo(1, 4);
    expect(eg3.complexPairs).toHaveLength(1);
    expect(eg3.complexPairs[0].rotationAngleDeg).toBeCloseTo(90, 2);
  });

  it('handles tiny-scale matrices without falsely inflating nullity', () => {
    const tiny2 = [
      [0.0001, 0],
      [0, 0.0002],
    ];
    const eg = solveEigen(tiny2);
    expect(eg.realEigenpairs.map((p) => p.eigenvalue)).toHaveLength(2);
    expect(eg.isDefective).toBe(false);
    expect(eg.totalGeometricMultiplicity).toBe(2);
    expect(eg.realEigenpairs[0].geometricMultiplicity).toBe(1);
    expect(eg.realEigenpairs[1].geometricMultiplicity).toBe(1);

    const tiny3 = [
      [1e-4, 0, 0],
      [0, 2e-4, 0],
      [0, 0, 3e-4],
    ];
    const eg3 = solveEigen(tiny3);
    expect(eg3.realEigenpairs).toHaveLength(3);
    expect(eg3.isDefective).toBe(false);
    expect(eg3.totalGeometricMultiplicity).toBe(3);
  });

  it('handles Fraction.fromNumber for repeating decimals and tiny floats', () => {
    expect(Fraction.fromNumber(1 / 3).equals(Fraction.of(1, 3))).toBe(true);
    expect(Fraction.fromNumber(0.1 + 0.2).equals(Fraction.of(3, 10))).toBe(true);
    expect(Fraction.fromNumber(1e-9).isZero()).toBe(true);
    expect(Fraction.fromNumber(-0).isZero()).toBe(true);
  });

  it('uses active echelonKind and accurate RREF phase captions in explanations', () => {
    const pRef = PRESETS.find((p) => p.id === 'q1a')!;
    const echRref = computeEchelon(matrixFromNumbers(pRef.matrix), { mode: 'rref' });
    const finalExp = buildExplanation({
      mode: 'ref',
      preset: pRef,
      echelonKind: 'rref',
      t: 1,
      stepIndex: echRref.steps.length - 1,
      matrix: pRef.matrix,
      echelon: echRref,
      transform: null,
      eigen: null,
    });
    expect(finalExp.stageCaption).toContain('Final RREF:');

    const pRrefMulti = PRESETS.find((p) => p.id === 'q2c')!;
    const echMulti = computeEchelon(matrixFromNumbers(pRrefMulti.matrix), { mode: 'rref' });
    const rrefStepIdx = echMulti.steps.findIndex((s) => s.phase === 'rref');
    expect(rrefStepIdx).toBeGreaterThan(0);
    expect(rrefStepIdx).toBeLessThan(echMulti.steps.length - 1);
    const midExp = buildExplanation({
      mode: 'ref',
      preset: pRrefMulti,
      echelonKind: 'rref',
      t: 1,
      stepIndex: rrefStepIdx,
      matrix: pRrefMulti.matrix,
      echelon: echMulti,
      transform: null,
      eigen: null,
    });
    expect(midExp.stageCaption).toContain('back-substitution');
  });

  it('provides non-empty plain-English guides and glossaries for every preset', () => {
    const seenTitles = new Set<string>();
    for (const p of PRESETS) {
      const mat = p.buildMatrix
        ? p.buildMatrix(Object.fromEntries((p.params ?? []).map((x) => [x.key, x.defaultValue])))
        : p.matrix;
      const echelon =
        p.mode === 'ref' || p.mode === 'systems'
          ? computeEchelon(matrixFromNumbers(mat), {
              mode: p.echelonKind ?? 'ref',
              isAugmented: Boolean(p.isAugmented),
            })
          : null;
      const transform = p.mode === 'transform' ? analyzeTransform(mat, p.testVector ?? [2, 1, 3]) : null;
      const eigen = p.mode === 'eigen' ? solveEigen(mat) : null;
      const paramValues = Object.fromEntries((p.params ?? []).map((x) => [x.key, x.defaultValue]));
      const exp = buildExplanation({
        mode: p.mode,
        preset: p,
        echelonKind: p.echelonKind,
        paramValues,
        t: 1,
        stepIndex: 0,
        matrix: mat,
        echelon,
        transform,
        eigen,
      });
      expect(exp.simpleGuide.plainTitle.length, `${p.id} plainTitle`).toBeGreaterThan(10);
      expect(exp.simpleGuide.inPlainEnglish.length, `${p.id} inPlainEnglish`).toBeGreaterThan(25);
      expect(exp.simpleGuide.analogy.length, `${p.id} analogy`).toBeGreaterThan(15);
      expect(exp.simpleGuide.watchFor.length, `${p.id} watchFor`).toBeGreaterThan(15);
      expect(exp.glossary.length, `${p.id} glossary`).toBeGreaterThanOrEqual(5);
      seenTitles.add(exp.simpleGuide.plainTitle);
    }
    // Every built-in preset must have its own tailored plain-English title (not one shared fallback).
    expect(seenTitles.size).toBe(PRESETS.length);
  });
});
