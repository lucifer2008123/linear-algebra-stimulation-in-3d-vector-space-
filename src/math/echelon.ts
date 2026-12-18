import { Fraction, cloneMatrix } from './fraction';

export interface EchelonStep {
  matrix: Fraction[][];
  operationText: string;
  operationLatex: string;
  pivotPositions: Array<[number, number]>;
  activeRow: number | null;
  sourceRow: number | null;
  phase: 'init' | 'ref' | 'rref';
}

export interface EchelonOptions {
  mode: 'ref' | 'rref';
  isAugmented?: boolean;
  /** When true in 'ref' mode, scales pivot rows to leading 1s; when false, keeps integer-friendly pivots when possible. */
  normalizePivotsInRef?: boolean;
}

export interface EchelonResult {
  steps: EchelonStep[];
  finalMatrix: Fraction[][];
  pivotPositions: Array<[number, number]>;
  pivotCols: number[];
  rankA: number;
  rankAugmented: number | null;
  isConsistent: boolean;
  nullity: number;
  particularSolution: Fraction[] | null;
  nullspaceBasis: Fraction[][];
}

function formatCoeffTerm(coeff: Fraction, rowIndex: number): string {
  const rowLabel = `R_${rowIndex + 1}`;
  if (coeff.isOne()) return `+ ${rowLabel}`;
  if (coeff.equals(Fraction.of(-1))) return `- ${rowLabel}`;
  if (coeff.isNegative()) return `- ${coeff.abs().toLatex()}${rowLabel}`;
  return `+ ${coeff.toLatex()}${rowLabel}`;
}

function formatCoeffPlain(coeff: Fraction, rowIndex: number): string {
  const rowLabel = `R${rowIndex + 1}`;
  if (coeff.isOne()) return `+ ${rowLabel}`;
  if (coeff.equals(Fraction.of(-1))) return `- ${rowLabel}`;
  if (coeff.isNegative()) return `- ${coeff.abs().toPlain()}*${rowLabel}`;
  return `+ ${coeff.toPlain()}*${rowLabel}`;
}

/** Computes exact step-by-step Row Echelon Form or Reduced Row Echelon Form, plus rank & solution space. */
export function computeEchelon(input: Fraction[][], options: EchelonOptions): EchelonResult {
  const m = input.length;
  const nTotal = m > 0 ? input[0].length : 0;
  const isAugmented = Boolean(options.isAugmented && nTotal > 1);
  const coeffCols = isAugmented ? nTotal - 1 : nTotal;
  const normalizeRef = options.normalizePivotsInRef ?? true;

  const mat = cloneMatrix(input);
  const steps: EchelonStep[] = [
    {
      matrix: cloneMatrix(mat),
      operationText: 'Initial matrix',
      operationLatex: '\\text{Initial matrix}',
      pivotPositions: [],
      activeRow: null,
      sourceRow: null,
      phase: 'init',
    },
  ];

  const pivots: Array<[number, number]> = [];
  let pivotRow = 0;

  // Forward elimination (REF)
  for (let col = 0; col < coeffCols && pivotRow < m; col++) {
    // Prefer a row with |entry| === 1 if available, else first nonzero row
    let bestRow = -1;
    for (let r = pivotRow; r < m; r++) {
      if (!mat[r][col].isZero()) {
        if (mat[r][col].abs().isOne()) {
          bestRow = r;
          break;
        }
        if (bestRow === -1) bestRow = r;
      }
    }
    if (bestRow === -1) continue;

    if (bestRow !== pivotRow) {
      const tmp = mat[pivotRow];
      mat[pivotRow] = mat[bestRow];
      mat[bestRow] = tmp;
      steps.push({
        matrix: cloneMatrix(mat),
        operationText: `Swap R${pivotRow + 1} <-> R${bestRow + 1}`,
        operationLatex: `R_${pivotRow + 1} \\leftrightarrow R_${bestRow + 1}`,
        pivotPositions: [...pivots, [pivotRow, col]],
        activeRow: pivotRow,
        sourceRow: bestRow,
        phase: 'ref',
      });
    }

    if ((options.mode === 'rref' || normalizeRef) && !mat[pivotRow][col].isOne()) {
      const scale = Fraction.ONE.div(mat[pivotRow][col]);
      for (let c = 0; c < nTotal; c++) {
        mat[pivotRow][c] = mat[pivotRow][c].mul(scale);
      }
      steps.push({
        matrix: cloneMatrix(mat),
        operationText: `Scale R${pivotRow + 1} -> (${scale.toPlain()}) * R${pivotRow + 1}`,
        operationLatex: `R_${pivotRow + 1} \\leftarrow ${scale.toLatex()} R_${pivotRow + 1}`,
        pivotPositions: [...pivots, [pivotRow, col]],
        activeRow: pivotRow,
        sourceRow: null,
        phase: 'ref',
      });
    }

    pivots.push([pivotRow, col]);

    const pivotVal = mat[pivotRow][col];
    for (let r = pivotRow + 1; r < m; r++) {
      if (mat[r][col].isZero()) continue;
      const factor = mat[r][col].div(pivotVal); // R_r <- R_r - factor * R_pivotRow
      for (let c = 0; c < nTotal; c++) {
        mat[r][c] = mat[r][c].sub(factor.mul(mat[pivotRow][c]));
      }
      const coeff = factor.neg();
      steps.push({
        matrix: cloneMatrix(mat),
        operationText: `R${r + 1} -> R${r + 1} ${formatCoeffPlain(coeff, pivotRow)}`,
        operationLatex: `R_${r + 1} \\leftarrow R_${r + 1} ${formatCoeffTerm(coeff, pivotRow)}`,
        pivotPositions: [...pivots],
        activeRow: r,
        sourceRow: pivotRow,
        phase: 'ref',
      });
    }

    pivotRow++;
  }

  // Backward elimination for RREF (and always used internally for exact solution extraction)
  const rrefMat = cloneMatrix(mat);
  const rrefPivots: Array<[number, number]> = [...pivots];

  for (let i = rrefPivots.length - 1; i >= 0; i--) {
    const [pr, pc] = rrefPivots[i];
    if (!rrefMat[pr][pc].isOne()) {
      const scale = Fraction.ONE.div(rrefMat[pr][pc]);
      for (let c = 0; c < nTotal; c++) {
        rrefMat[pr][c] = rrefMat[pr][c].mul(scale);
      }
      if (options.mode === 'rref') {
        steps.push({
          matrix: cloneMatrix(rrefMat),
          operationText: `Scale R${pr + 1} -> (${scale.toPlain()}) * R${pr + 1}`,
          operationLatex: `R_${pr + 1} \\leftarrow ${scale.toLatex()} R_${pr + 1}`,
          pivotPositions: [...rrefPivots],
          activeRow: pr,
          sourceRow: null,
          phase: 'rref',
        });
      }
    }

    for (let r = pr - 1; r >= 0; r--) {
      if (rrefMat[r][pc].isZero()) continue;
      const factor = rrefMat[r][pc];
      for (let c = 0; c < nTotal; c++) {
        rrefMat[r][c] = rrefMat[r][c].sub(factor.mul(rrefMat[pr][c]));
      }
      if (options.mode === 'rref') {
        const coeff = factor.neg();
        steps.push({
          matrix: cloneMatrix(rrefMat),
          operationText: `R${r + 1} -> R${r + 1} ${formatCoeffPlain(coeff, pr)}`,
          operationLatex: `R_${r + 1} \\leftarrow R_${r + 1} ${formatCoeffTerm(coeff, pr)}`,
          pivotPositions: [...rrefPivots],
          activeRow: r,
          sourceRow: pr,
          phase: 'rref',
        });
      }
    }
  }

  const finalMatrix = options.mode === 'rref' ? rrefMat : mat;
  const rankA = pivots.length;

  let rankAugmented: number | null = null;
  let isConsistent = true;
  if (isAugmented) {
    let hasRhsPivot = false;
    for (let r = rankA; r < m; r++) {
      if (!rrefMat[r][coeffCols].isZero()) {
        hasRhsPivot = true;
        break;
      }
    }
    rankAugmented = hasRhsPivot ? rankA + 1 : rankA;
    isConsistent = !hasRhsPivot;
  }

  const pivotCols = pivots.map(([, c]) => c);
  const pivotSet = new Set(pivotCols);
  const nullity = Math.max(0, coeffCols - rankA);

  let particularSolution: Fraction[] | null = null;
  const nullspaceBasis: Fraction[][] = [];

  if (isConsistent) {
    if (isAugmented) {
      particularSolution = Array.from({ length: coeffCols }, () => Fraction.ZERO);
      for (const [pr, pc] of rrefPivots) {
        particularSolution[pc] = rrefMat[pr][coeffCols];
      }
    }

    for (let freeCol = 0; freeCol < coeffCols; freeCol++) {
      if (pivotSet.has(freeCol)) continue;
      const basisVec = Array.from({ length: coeffCols }, () => Fraction.ZERO);
      basisVec[freeCol] = Fraction.ONE;
      for (const [pr, pc] of rrefPivots) {
        basisVec[pc] = rrefMat[pr][freeCol].neg();
      }
      nullspaceBasis.push(basisVec);
    }
  }

  return {
    steps,
    finalMatrix,
    pivotPositions: pivots,
    pivotCols,
    rankA,
    rankAugmented,
    isConsistent,
    nullity,
    particularSolution,
    nullspaceBasis,
  };
}
