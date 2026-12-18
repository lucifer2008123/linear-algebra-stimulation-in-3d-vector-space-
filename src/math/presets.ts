export type TopicMode = 'ref' | 'transform' | 'systems' | 'eigen';

export interface PresetParam {
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  quickValues?: Array<{ label: string; value: number }>;
}

export interface PresetDefinition {
  id: string;
  mode: TopicMode;
  group: string;
  title: string;
  subtitle: string;
  matrix: number[][];
  isAugmented?: boolean;
  echelonKind?: 'ref' | 'rref';
  testVector?: number[];
  params?: PresetParam[];
  buildMatrix?: (params: Record<string, number>) => number[][];
  variableLabels?: string[];
  unitNote?: string;
}

export const PRESETS: PresetDefinition[] = [
  // ================= Q1: Rank via Row Echelon Form =================
  {
    id: 'q1a',
    mode: 'ref',
    group: 'Tutorial 6 · Q1 (REF & Rank)',
    title: 'Q1(a) 3×3 Rank 2',
    subtitle: 'Rank = 2 (rows collapse onto a 2D plane in REF)',
    matrix: [
      [1, 3, -2],
      [2, -1, 4],
      [1, -11, 14],
    ],
    echelonKind: 'ref',
  },
  {
    id: 'q1b',
    mode: 'ref',
    group: 'Tutorial 6 · Q1 (REF & Rank)',
    title: 'Q1(b) 3×3 Full Rank 3',
    subtitle: 'Rank = 3 (3 pivots spanning full 3D space)',
    matrix: [
      [1, 2, 3],
      [3, 4, 7],
      [2, 1, 5],
    ],
    echelonKind: 'ref',
  },
  {
    id: 'q1c',
    mode: 'ref',
    group: 'Tutorial 6 · Q1 (REF & Rank)',
    title: 'Q1(c) 3×4 Rank 3',
    subtitle: 'Rank = 3 with exact fractional pivots (-1/3, -4/9)',
    matrix: [
      [1, 3, -1, 4],
      [1, -6, 2, 8],
      [2, 6, -2, 0],
    ],
    echelonKind: 'ref',
  },
  {
    id: 'q1d',
    mode: 'ref',
    group: 'Tutorial 6 · Q1 (REF & Rank)',
    title: 'Q1(d) 4×4 Full Rank 4',
    subtitle: 'Rank = 4 (4D algebra on right; 3D projection on left)',
    matrix: [
      [1, 1, 1, 1],
      [1, 2, 3, 1],
      [2, 2, 3, 1],
      [2, 2, -3, 1],
    ],
    echelonKind: 'ref',
  },
  {
    id: 'q1e',
    mode: 'ref',
    group: 'Tutorial 6 · Q1 (REF & Rank)',
    title: 'Q1(e) 3×4 Rank 3',
    subtitle: 'Rank = 3 via row swap & elimination',
    matrix: [
      [1, 2, 4, -1],
      [1, 2, -3, -3],
      [1, 1, 2, -1],
    ],
    echelonKind: 'ref',
  },
  {
    id: 'q1f',
    mode: 'ref',
    group: 'Tutorial 6 · Q1 (REF & Rank)',
    title: 'Q1(f) 3×4 Rank 3',
    subtitle: 'Rank = 3 with -3/2 pivot entry',
    matrix: [
      [1, 3, 5, -1],
      [2, 4, 6, 1],
      [3, 5, 7, -1],
    ],
    echelonKind: 'ref',
  },

  // ================= Q2: Rank via RREF =================
  {
    id: 'q2a',
    mode: 'ref',
    group: 'Tutorial 6 · Q2 (RREF & Rank)',
    title: 'Q2(a) 3×4 RREF (Rank 2)',
    subtitle: 'RREF yields leading 1s and zero third row (rank 2)',
    matrix: [
      [2, 1, -3, 4],
      [-1, 2, 2, -1],
      [4, 2, -6, 8],
    ],
    echelonKind: 'rref',
  },
  {
    id: 'q2b',
    mode: 'ref',
    group: 'Tutorial 6 · Q2 (RREF & Rank)',
    title: 'Q2(b) 3×4 RREF (Rank 2)',
    subtitle: 'Row 3 is 2·Row 1, collapsing rank to 2',
    matrix: [
      [2, 3, 1, 4],
      [1, -4, 1, -9],
      [4, 6, 2, 8],
    ],
    echelonKind: 'rref',
  },
  {
    id: 'q2c',
    mode: 'ref',
    group: 'Tutorial 6 · Q2 (RREF & Rank)',
    title: 'Q2(c) 3×4 RREF (Rank 3)',
    subtitle: 'Reduces to [I | (-1, 1, -1)^T]',
    matrix: [
      [-1, 1, -1, 3],
      [3, 1, -1, -1],
      [2, -1, -2, -1],
    ],
    echelonKind: 'rref',
  },
  {
    id: 'q2d',
    mode: 'ref',
    group: 'Tutorial 6 · Q2 (RREF & Rank)',
    title: 'Q2(d) 3×4 RREF (Rank 3)',
    subtitle: 'Reduces to [I | (4/3, 0, -1/3)^T]',
    matrix: [
      [1, 1, 1, 1],
      [2, 1, -1, 3],
      [1, -2, 1, 1],
    ],
    echelonKind: 'rref',
  },
  {
    id: 'q2e',
    mode: 'ref',
    group: 'Tutorial 6 · Q2 (RREF & Rank)',
    title: 'Q2(e) 3×5 RREF (Rank 3)',
    subtitle: 'Pivots in cols 1, 2, 4 with exact fractions',
    matrix: [
      [1, 3, 1, 1, 3],
      [2, -2, 1, 2, 8],
      [3, 1, 2, -1, 1],
    ],
    echelonKind: 'rref',
  },

  // ================= Matrix Transformation =================
  {
    id: 'tx-rot-z',
    mode: 'transform',
    group: '3D Matrix Transformations',
    title: 'Pure Rotation (60° around Z)',
    subtitle: 'Watch vector v rotate around the z-axis while keeping length',
    matrix: [
      [0.5, -0.866, 0],
      [0.866, 0.5, 0],
      [0, 0, 1],
    ],
    testVector: [2, 1, 3],
  },
  {
    id: 'tx-rot-diag',
    mode: 'transform',
    group: '3D Matrix Transformations',
    title: '3D Rotation around (1, 1, 1)',
    subtitle: '120° cyclic axis permutation: x → y → z → x around diagonal axis',
    matrix: [
      [0, 0, 1],
      [1, 0, 0],
      [0, 1, 0],
    ],
    testVector: [2, 1, 3],
  },
  {
    id: 'tx-shear',
    mode: 'transform',
    group: '3D Matrix Transformations',
    title: '3D Shear + Scale',
    subtitle: 'General non-orthogonal transform showing polar rotation axis & swing',
    matrix: [
      [1, 1, 0],
      [0, 1, 0.6],
      [0, 0, 1.2],
    ],
    testVector: [2, 1, 3],
  },
  {
    id: 'tx-rank2',
    mode: 'transform',
    group: '3D Matrix Transformations',
    title: 'Collapse onto Plane (Rank 2)',
    subtitle: '3D unit cube squashes flat onto a 2D plane (det = 0)',
    matrix: [
      [1, 0, 1],
      [0, 1, 1],
      [0, 0, 0],
    ],
    testVector: [2, 1, 3],
  },
  {
    id: 'tx-rank1',
    mode: 'transform',
    group: '3D Matrix Transformations',
    title: 'Collapse onto Line (Rank 1)',
    subtitle: 'All vectors in 3D space land on a single 1D line',
    matrix: [
      [1, 2, -1],
      [2, 4, -2],
      [1, 2, -1],
    ],
    testVector: [2, 1, 3],
  },
  {
    id: 'tx-reflect',
    mode: 'transform',
    group: '3D Matrix Transformations',
    title: 'Mirror Reflection (x ↔ y)',
    subtitle: 'det = -1 orientation flip across the plane x = y',
    matrix: [
      [0, 1, 0],
      [1, 0, 0],
      [0, 0, 1],
    ],
    testVector: [2, 1, 3],
  },

  // ================= Q3–Q8: Systems & Consistency =================
  {
    id: 'q3a',
    mode: 'systems',
    group: 'Tutorial 6 · Q3 (Homogeneous Ax = 0)',
    title: 'Q3(a) Trivial Zero Solution',
    subtitle: '3 planes through origin intersect only at (0, 0, 0)',
    matrix: [
      [1, 2, 3, 0],
      [3, 4, 4, 0],
      [7, 10, 12, 0],
    ],
    isAugmented: true,
    echelonKind: 'rref',
  },
  {
    id: 'q3b',
    mode: 'systems',
    group: 'Tutorial 6 · Q3 (Homogeneous Ax = 0)',
    title: 'Q3(b) Infinite Line of Solutions',
    subtitle: 'Planes share line t·[-10/7, 8/7, 1]^T',
    matrix: [
      [1, 3, -2, 0],
      [2, -1, 4, 0],
      [1, -11, 14, 0],
    ],
    isAugmented: true,
    echelonKind: 'rref',
  },
  {
    id: 'q3c',
    mode: 'systems',
    group: 'Tutorial 6 · Q3 (Homogeneous Ax = 0)',
    title: 'Q3(c) 4-Var Homogeneous (2 Free)',
    subtitle: '4D nullspace spanned by s·[-1/2,1,0,0] + t·[-1/2,0,-1,1]',
    matrix: [
      [4, 2, 1, 3, 0],
      [6, 3, 4, 7, 0],
      [2, 1, 0, 1, 0],
    ],
    isAugmented: true,
    echelonKind: 'rref',
  },
  {
    id: 'q3d',
    mode: 'systems',
    group: 'Tutorial 6 · Q3 (Homogeneous Ax = 0)',
    title: 'Q3(d) Coincident Plane System',
    subtitle: 'Note: PDF prints -2x2 in eq 1 (exact line), while PDF Ans uses +2x2 (plane)',
    matrix: [
      [1, 2, 1, 0],
      [2, 4, 2, 0],
      [1, 2, 1, 0],
    ],
    isAugmented: true,
    echelonKind: 'rref',
    unitNote: 'Using +2x₂ in Row 1 (matching PDF Answer). Change [0][1] to -2 to test the literal printed equation.',
  },
  {
    id: 'q4a',
    mode: 'systems',
    group: 'Tutorial 6 · Q4–Q6 (Consistency & Apps)',
    title: 'Q4(a) Inconsistent System',
    subtitle: 'rank(A)=2 ≠ rank([A|B])=3 — planes form a prism with no common point',
    matrix: [
      [1, 1, 1, -3],
      [3, 1, -2, -2],
      [2, 4, 7, 7],
    ],
    isAugmented: true,
    echelonKind: 'rref',
  },
  {
    id: 'q4b',
    mode: 'systems',
    group: 'Tutorial 6 · Q4–Q6 (Consistency & Apps)',
    title: 'Q4(b) Consistent Unique Point',
    subtitle: 'Planes intersect at (3/7, 13/7, 12/7)',
    matrix: [
      [1, 1, 1, 4],
      [2, 1, -1, 1],
      [1, -1, 2, 2],
    ],
    isAugmented: true,
    echelonKind: 'rref',
  },
  {
    id: 'q4c',
    mode: 'systems',
    group: 'Tutorial 6 · Q4–Q6 (Consistency & Apps)',
    title: 'Q4(c) Consistent Solution Line',
    subtitle: 'x = [1, -2, 0]^T + t·[0, 3, 1]^T',
    matrix: [
      [4, -2, 6, 8],
      [1, 1, -3, -1],
      [15, -3, 9, 21],
    ],
    isAugmented: true,
    echelonKind: 'rref',
  },
  {
    id: 'q4d',
    mode: 'systems',
    group: 'Tutorial 6 · Q4–Q6 (Consistency & Apps)',
    title: 'Q4(d) Consistent Unique (7, -9, 5)',
    subtitle: '3 planes meeting at (7, -9, 5)',
    matrix: [
      [2, 1, 1, 10],
      [3, 2, 3, 18],
      [1, 4, 9, 16],
    ],
    isAugmented: true,
    echelonKind: 'rref',
  },
  {
    id: 'q5',
    mode: 'systems',
    group: 'Tutorial 6 · Q4–Q6 (Consistency & Apps)',
    title: 'Q5 DC Circuit (I₁, I₂, I₃)',
    subtitle: 'Kirchhoff loop currents: I₁ = 10 mA, I₂ = 14 mA, I₃ = 9 mA',
    matrix: [
      [2, 3, -4, 26],
      [1, -5, -3, -87],
      [-7, 2, 6, 12],
    ],
    isAugmented: true,
    echelonKind: 'rref',
    variableLabels: ['I₁', 'I₂', 'I₃'],
    unitNote: 'Unit: mA',
  },
  {
    id: 'q6',
    mode: 'systems',
    group: 'Tutorial 6 · Q4–Q6 (Consistency & Apps)',
    title: 'Q6 Framework Tensions (T₁, T₂, T₃)',
    subtitle: 'Gaussian elimination yields T₁ = 0.8, T₂ = 0.4, T₃ = 0.2',
    matrix: [
      [5, 5, 5, 7],
      [1, 2, 4, 2.4],
      [4, 2, 0, 4],
    ],
    isAugmented: true,
    echelonKind: 'ref',
    variableLabels: ['T₁', 'T₂', 'T₃'],
  },
  {
    id: 'q7',
    mode: 'systems',
    group: 'Tutorial 6 · Q7–Q8 (Parametric Systems)',
    title: 'Q7 Parametric λ (Homogeneous)',
    subtitle: 'Non-trivial line of solutions appears at λ = 3 and λ = -1/5',
    matrix: [
      [2, 10, 2, 0],
      [2, 10, 6, 0],
      [2, 10, 6, 0],
    ],
    isAugmented: true,
    echelonKind: 'rref',
    params: [
      {
        key: 'lambda',
        label: 'λ',
        min: -2,
        max: 5,
        step: 0.2,
        defaultValue: 3,
        quickValues: [
          { label: 'λ = 3 (Inf)', value: 3 },
          { label: 'λ = -1/5 (Inf)', value: -0.2 },
          { label: 'λ = 1 (Trivial)', value: 1 },
        ],
      },
    ],
    buildMatrix: ({ lambda }) => [
      [lambda - 1, 3 * lambda + 1, 2, 0],
      [lambda - 1, 4 * lambda - 2, lambda + 3, 0],
      [2, 3 * lambda + 1, 3 * (lambda - 1), 0],
    ],
  },
  {
    id: 'q8',
    mode: 'systems',
    group: 'Tutorial 6 · Q7–Q8 (Parametric Systems)',
    title: 'Q8 Parameters a & b (Consistency)',
    subtitle: 'Watch rank(A) vs rank([A|B]) flip between unique, infinite & none',
    matrix: [
      [1, -1, 1, 3],
      [1, 2, 2, 6],
      [1, 5, 3, 9],
    ],
    isAugmented: true,
    echelonKind: 'rref',
    params: [
      {
        key: 'a',
        label: 'a',
        min: -4,
        max: 4,
        step: 0.5,
        defaultValue: -1,
        quickValues: [
          { label: 'a = -1', value: -1 },
          { label: 'a = 1', value: 1 },
        ],
      },
      {
        key: 'b',
        label: 'b',
        min: 0,
        max: 10,
        step: 0.5,
        defaultValue: 6,
        quickValues: [
          { label: 'b = 6 (Inf)', value: 6 },
          { label: 'b = 4 (None)', value: 4 },
        ],
      },
    ],
    buildMatrix: ({ a, b }) => [
      [1, a, 1, 3],
      [1, 2, 2, b],
      [1, 5, 3, 9],
    ],
  },

  // ================= Q9: Eigenvalues & Eigenvectors =================
  {
    id: 'q9a',
    mode: 'eigen',
    group: 'Tutorial 6 · Q9 (2×2 Eigenvalues)',
    title: 'Q9(a) [3 2; 3 -2]',
    subtitle: 'λ = 4, -3 with eigenvectors [2, 1]^T and [1, -3]^T',
    matrix: [
      [3, 2],
      [3, -2],
    ],
    testVector: [1.5, 2, 0],
  },
  {
    id: 'q9b',
    mode: 'eigen',
    group: 'Tutorial 6 · Q9 (2×2 Eigenvalues)',
    title: 'Q9(b) [4 3; 2 9]',
    subtitle: 'λ = 10, 3 with eigenvectors [1, 2]^T and [-3, 1]^T',
    matrix: [
      [4, 3],
      [2, 9],
    ],
    testVector: [2, 1, 0],
  },
  {
    id: 'q9c',
    mode: 'eigen',
    group: 'Tutorial 6 · Q9 (2×2 Eigenvalues)',
    title: 'Q9(c) [3 2; 4 1]',
    subtitle: 'λ = 5, -1 with eigenvectors [1, 1]^T and [1, -2]^T',
    matrix: [
      [3, 2],
      [4, 1],
    ],
    testVector: [2, -1, 0],
  },
  {
    id: 'q9d',
    mode: 'eigen',
    group: 'Tutorial 6 · Q9 (2×2 Eigenvalues)',
    title: 'Q9(d) [6 -4; 3 -1]',
    subtitle: 'λ = 2, 3 with eigenvectors [1, 1]^T and [4, 3]^T',
    matrix: [
      [6, -4],
      [3, -1],
    ],
    testVector: [2, 1, 0],
  },
  {
    id: 'q9e',
    mode: 'eigen',
    group: 'Tutorial 6 · Q9 (2×2 Eigenvalues)',
    title: 'Q9(e) [5 2; -2 1] (Defective)',
    subtitle: 'Repeated λ = 3, 3 with only 1 eigenvector [-1, 1]^T',
    matrix: [
      [5, 2],
      [-2, 1],
    ],
    testVector: [2, 1, 0],
  },
  {
    id: 'q9f',
    mode: 'eigen',
    group: 'Tutorial 6 · Q9 (2×2 Eigenvalues)',
    title: 'Q9(f) Parametric α [cos α, -sin α; -sin α, cos α]',
    subtitle: 'λ = cos α ± sin α, eigenvectors [-1, 1]^T and [1, 1]^T',
    matrix: [
      [Math.cos(Math.PI / 6), -Math.sin(Math.PI / 6)],
      [-Math.sin(Math.PI / 6), Math.cos(Math.PI / 6)],
    ],
    testVector: [2, 0.5, 0],
    params: [
      {
        key: 'alphaDeg',
        label: 'α (°)',
        min: 0,
        max: 180,
        step: 5,
        defaultValue: 30,
        quickValues: [
          { label: '30°', value: 30 },
          { label: '45°', value: 45 },
          { label: '90°', value: 90 },
        ],
      },
    ],
    buildMatrix: ({ alphaDeg }) => {
      const rad = (alphaDeg * Math.PI) / 180;
      const c = Math.cos(rad);
      const s = Math.sin(rad);
      return [
        [c, -s],
        [-s, c],
      ];
    },
  },
  {
    id: 'q9g',
    mode: 'eigen',
    group: 'Tutorial 6 · Q9 (3×3 Eigenvalues)',
    title: 'Q9(g) Upper Triangular 3×3',
    subtitle: 'λ = 2, 1, 1 with 2D eigenspace for λ=1: [1,0,0]^T, [0,-1,1]^T',
    matrix: [
      [1, 1, 1],
      [0, 2, 1],
      [0, 0, 1],
    ],
    testVector: [2, 1, 3],
  },
  {
    id: 'q9h',
    mode: 'eigen',
    group: 'Tutorial 6 · Q9 (3×3 Eigenvalues)',
    title: 'Q9(h) Distinct 0, 1, 2 (3×3)',
    subtitle: 'λ = 0, 1, 2 with eigenvectors [1,1,1]^T, [3,2,1]^T, [7,3,1]^T',
    matrix: [
      [4, -5, 1],
      [1, 0, -1],
      [0, 1, -1],
    ],
    testVector: [2, 1, 3],
  },
  {
    id: 'q9i',
    mode: 'eigen',
    group: 'Tutorial 6 · Q9 (3×3 Eigenvalues)',
    title: 'Q9(i) Symmetric 3×3 (1, 2, 3)',
    subtitle: 'Orthogonal eigenvectors [1,0,-1]^T, [0,1,0]^T, [1,0,1]^T',
    matrix: [
      [2, 0, 1],
      [0, 2, 0],
      [1, 0, 2],
    ],
    testVector: [2, 1, 3],
  },
  {
    id: 'q9j',
    mode: 'eigen',
    group: 'Tutorial 6 · Q9 (3×3 Eigenvalues)',
    title: 'Q9(j) Jordan Block λ = 1,1,1',
    subtitle: 'Defective 3×3: only 1 eigenvector [1, 0, 0]^T (shears others)',
    matrix: [
      [1, 1, 0],
      [0, 1, 1],
      [0, 0, 1],
    ],
    testVector: [2, 1, 3],
  },
  {
    id: 'q9k',
    mode: 'eigen',
    group: 'Tutorial 6 · Q9 (3×3 Eigenvalues)',
    title: 'Q9(k) [3 -1 1; 2 0 2; -1 -1 6]',
    subtitle: 'True eigenvalues: 2 and (7 ± √13)/2 ≈ 5.303, 1.697 (PDF Ans lists 2, 2, 5 due to typo)',
    matrix: [
      [3, -1, 1],
      [2, 0, 2],
      [-1, -1, 6],
    ],
    testVector: [2, 1, 3],
    unitNote: 'Note: For the printed matrix, λ=2 has eigenvector [3,5,2]^T, and the other two eigenvalues are (7±√13)/2 ≈ 5.303 and 1.697.',
  },
];
