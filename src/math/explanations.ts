import type { EchelonResult } from './echelon';
import type { EigenResult } from './eigen';
import type { PresetDefinition, TopicMode } from './presets';
import type { TransformResult } from './transform';

export interface ExplanationBundle {
  stageCaption: string;
  whatYouSeeTitle: string;
  whatYouSeePoints: string[];
  howToReadControls: string[];
  conceptDeepDiveTitle: string;
  conceptDeepDiveBody: string[];
}

function fmt(x: number, digits = 2): string {
  const c = Math.abs(x) < 1e-6 ? 0 : x;
  if (Math.abs(c - Math.round(c)) < 1e-4) return String(Math.round(c));
  return c.toFixed(digits).replace(/\.?0+$/, '');
}

export function buildExplanation(args: {
  mode: TopicMode;
  preset?: PresetDefinition;
  echelonKind?: 'ref' | 'rref';
  t: number;
  stepIndex: number;
  matrix: number[][];
  echelon: EchelonResult | null;
  transform: TransformResult | null;
  eigen: EigenResult | null;
}): ExplanationBundle {
  const { mode, preset, echelonKind, t, stepIndex, matrix, echelon, transform, eigen } = args;

  if (mode === 'transform' && transform) {
    const tx = transform;
    const rot = tx.rotation;
    const pct = Math.round(t * 100);

    let stageCaption = '';
    if (t < 0.04) {
      stageCaption = `Initial space (0%): green î, coral ĵ, blue k̂ form the unit cube, and white v = [${fmt(tx.v[0])}, ${fmt(tx.v[1])}, ${fmt(tx.v[2])}]ᵀ.`;
    } else if (t < 0.96) {
      stageCaption = `Animating (${pct}%): columns of A pull the basis vectors and unit cube; white v follows the yellow arc toward Av.`;
    } else if (rot.kind === 'pure-rotation' && rot.matrixAxis) {
      stageCaption = `Pure rotation (${fmt(rot.matrixAngleDeg, 1)}°) around yellow axis [${fmt(rot.matrixAxis[0])}, ${fmt(rot.matrixAxis[1])}, ${fmt(rot.matrixAxis[2])}]ᵀ — lengths & angles preserved.`;
    } else if (rot.kind === 'singular') {
      stageCaption = `Singular collapse (rank ${tx.rank}): the 3D unit cube squashes onto a ${tx.rank === 2 ? 'flat 2D plane' : tx.rank === 1 ? '1D line' : 'single point'}.`;
    } else {
      stageCaption = `Transformed: v landed at [${fmt(tx.transformedV[0])}, ${fmt(tx.transformedV[1])}, ${fmt(tx.transformedV[2])}]ᵀ (swung ${fmt(rot.vectorSwingAngleDeg, 1)}°; volume scale |det| = ${fmt(Math.abs(tx.determinant))}).`;
    }

    const points: string[] = [
      `<strong>Columns = Where Basis Arrows Land:</strong> Column 1 moves green <code>î</code> to <code>[${fmt(tx.iPrime[0])}, ${fmt(tx.iPrime[1])}, ${fmt(tx.iPrime[2])}]ᵀ</code>, Column 2 moves coral <code>ĵ</code>, and Column 3 moves blue <code>k̂</code>. Notice the cyan unit cube morphs with them.`,
    ];

    if (rot.matrixAxis && rot.matrixAngleDeg > 0.5) {
      points.push(
        `<strong>How Space Rotates (Yellow Axis &amp; Arc):</strong> ${
          rot.kind === 'pure-rotation'
            ? `Matrix A is an exact 3D rotation of <strong>${fmt(rot.matrixAngleDeg, 1)}°</strong> around the yellow line <code>[${fmt(rot.matrixAxis[0])}, ${fmt(rot.matrixAxis[1])}, ${fmt(rot.matrixAxis[2])}]ᵀ</code>.`
            : rot.kind === 'reflection'
            ? `Matrix A flips orientation (<code>det &lt; 0</code>) with a <strong>${fmt(rot.matrixAngleDeg, 1)}°</strong> improper rotation around the yellow axis.`
            : `Polar decomposition (<code>A = R·S</code>) shows the rotational part spins space by <strong>${fmt(rot.matrixAngleDeg, 1)}°</strong> around the yellow axis while stretching/shearing along perpendicular axes.`
        }`
      );
    } else if (rot.kind === 'singular') {
      points.push(
        `<strong>Why Space Collapsed (Rank ${tx.rank}):</strong> Because <code>det(A) = 0</code>, the transformed basis arrows are linearly dependent — the 3D cyan cube flattens into ${
          tx.rank === 2 ? 'a 2D plane' : tx.rank === 1 ? 'a 1D line' : 'the origin'
        }.`
      );
    } else {
      points.push(
        `<strong>Pure Scaling (No Rotation):</strong> The matrix scales along the coordinate axes without twisting space (rotation angle = 0°).`
      );
    }

    points.push(
      `<strong>Your Vector v → Av (White Arrow + Yellow Trail):</strong> <code>v</code> swings by <strong>${fmt(rot.vectorSwingAngleDeg, 1)}°</strong>${
        rot.vectorSwingAxis
          ? ` around perpendicular axis <code>v × Av = [${fmt(rot.vectorSwingAxis[0])}, ${fmt(rot.vectorSwingAxis[1])}, ${fmt(rot.vectorSwingAxis[2])}]ᵀ</code>`
          : ' (zero swing — v lies on an invariant line)'
      } and scales in length by <strong>${fmt(rot.vectorLengthScale)}×</strong>.`
    );

    return {
      stageCaption,
      whatYouSeeTitle: 'What You Are Seeing in 3D',
      whatYouSeePoints: points,
      howToReadControls: [
        'Drag the 3D space to orbit around the origin, scroll to zoom, and toggle <code>Cube</code>, <code>Box</code>, or <code>Axis</code> in the top-right glass capsule.',
        'Expand the bottom controls pill and scrub <code>t = 0.00 → 1.00</code> (or hit <code>Replay</code>) to watch how each coordinate component of <code>v</code> rides along <code>i\'</code>, <code>j\'</code>, and <code>k\'</code>.',
        'Open the right panel to edit any cell in <code>Matrix A</code> or <code>Test Vector v</code> and see the 3D motion and dot-product calculation update live.',
      ],
      conceptDeepDiveTitle: 'Why Linear Transformations Work This Way',
      conceptDeepDiveBody: [
        'A linear transformation keeps grid lines parallel, evenly spaced, and the origin fixed. Because of linearity, knowing where just the three basis vectors <code>î, ĵ, k̂</code> land completely determines where <em>every</em> vector in 3D space lands: <code>A(x·î + y·ĵ + z·k̂) = x·i\' + y·j\' + z·k\'</code>.',
        'The determinant <code>|det(A)|</code> measures how much the cyan unit cube\'s volume (or 2D area) grows or shrinks. If <code>det(A) &lt; 0</code>, space was turned inside-out like a mirror; if <code>det(A) = 0</code>, at least one dimension was crushed flat.',
      ],
    };
  }

  if (mode === 'ref' && echelon) {
    const step = echelon.steps[Math.min(stepIndex, echelon.steps.length - 1)];
    const total = echelon.steps.length;
    const cols = matrix[0]?.length ?? 0;
    const rank = echelon.rankA;

    const activeKind = (echelonKind ?? preset?.echelonKind ?? 'ref').toUpperCase();
    let stageCaption = '';
    if (stepIndex === 0) {
      stageCaption = `Initial matrix: each colored arrow R₁, R₂, R₃ represents a row vector (first 3 coords). Watch them simplify into echelon staircase form.`;
    } else if (stepIndex === total - 1) {
      stageCaption = `Final ${activeKind}: ${rank} nonzero pivot row${rank === 1 ? '' : 's'} remain → Rank(A) = ${rank} (${rank >= 3 ? 'full 3D span' : rank === 2 ? 'flat 2D plane' : '1D line'}).`;
    } else if (step.operationText.startsWith('Swap')) {
      stageCaption = `Step ${stepIndex + 1}/${total}: ${step.operationText} — reordering rows places a nonzero pivot on top without changing the row span.`;
    } else if (step.operationText.startsWith('Scale')) {
      stageCaption = `Step ${stepIndex + 1}/${total}: ${step.operationText} — scaling normalizes the leading pivot to 1 while keeping the row on the same line.`;
    } else if (step.phase === 'rref') {
      stageCaption = `Step ${stepIndex + 1}/${total}: ${step.operationText} — clearing above the pivot (back-substitution) keeps the exact same row space.`;
    } else {
      stageCaption = `Step ${stepIndex + 1}/${total}: ${step.operationText} — eliminating below the pivot keeps the exact same row space while clearing lower coordinates.`;
    }

    const points: string[] = [
      `<strong>Colored Arrows (R₁, R₂, R₃):</strong> Each arrow plots a row of the matrix at the current step. Row operations swap, scale, or subtract multiples of one row from another to create zeros under each leading pivot.`,
      `<strong>Cyan Span Shape = Geometric Rank:</strong> Watch the shaded span as you step forward: ${
        rank === 1
          ? 'only 1 independent row remains, so the space collapses to a <strong>1D line (Rank 1)</strong>.'
          : rank === 2
          ? 'one row became all zeros (<code>[0, 0, 0]</code>), meaning it was a hidden combination of the others — the rows span a flat <strong>2D plane (Rank 2)</strong>.'
          : `all <strong>${rank}</strong> pivot rows survive independently, spanning ${rank >= 4 ? '4D space (projected into 3D here)' : 'full <strong>3D volume (Rank 3)</strong>'}.`
      }`,
      `<strong>Why Rank = Pivot Count:</strong> Every nonzero row left in Row Echelon Form has its own "staircase" leading pivot in a new column, proving none of those rows can cancel each other out.`,
    ];

    if (cols >= 4) {
      points.push(
        `<strong>Note on ${matrix.length}×${cols} Matrices:</strong> The math panel computes all ${cols} columns with exact rational fractions, while the 3D canvas plots the first 3 coordinates <code>(x₁, x₂, x₃)</code>.`
      );
    }

    return {
      stageCaption,
      whatYouSeeTitle: 'How to Read Row Echelon & Rank in 3D',
      whatYouSeePoints: points,
      howToReadControls: [
        'Expand the bottom controls pill to step through row operations one move at a time with Previous, Play, and Next icons.',
        'Switch between <code>REF</code> (zeros below pivots) and <code>RREF</code> (leading 1s + zeros above and below pivots) in the Matrix header.',
        'Click any row in the <em>All Row Operations</em> list to jump directly to that step and inspect the exact fraction arithmetic.',
      ],
      conceptDeepDiveTitle: 'Why Row Operations Never Change the Rank',
      conceptDeepDiveBody: [
        'Swapping two rows, multiplying a row by a nonzero number, or adding a multiple of one row to another are all reversible moves. They change how the row vectors look, but never change the subspace (line, plane, or 3D space) that the rows span.',
        'Once the matrix reaches Row Echelon Form, any redundant rows have turned into all-zero rows, so simply counting the remaining nonzero pivot rows gives the exact rank and dimension of both the row space and column space.',
      ],
    };
  }

  if (mode === 'systems' && echelon) {
    const rankA = echelon.rankA;
    const rankAug = echelon.rankAugmented ?? rankA;
    const consistent = echelon.isConsistent;
    const nullity = echelon.nullity;

    const cols = matrix[0]?.length ?? 0;
    const sliceNote = cols >= 5 ? ' (3D plots the x₁, x₂, x₃ slice)' : '';
    let stageCaption = '';
    if (!consistent) {
      stageCaption = `Inconsistent: rank(A) = ${rankA} ≠ rank([A|B]) = ${rankAug}. No point touches all planes at once${sliceNote}.`;
    } else if (nullity === 0) {
      stageCaption = `Consistent & Unique: all 3 colored planes intersect cleanly at the single gold solution point${sliceNote}.`;
    } else if (nullity === 1) {
      stageCaption = `Infinitely Many Solutions (1 free variable): the planes meet along the glowing gold line${sliceNote}.`;
    } else {
      stageCaption = `Infinitely Many Solutions (${nullity} free variables): equations overlap into a shared gold solution plane${sliceNote}.`;
    }

    const points: string[] = [
      `<strong>Each Equation is a Colored 3D Plane:</strong> Row 1 (green), Row 2 (coral), and Row 3 (blue) each represent <code>a₁x + a₂y + a₃z = b</code>. A solution <code>(x, y, z)</code> must lie on <em>all three planes simultaneously</em>.`,
      consistent
        ? nullity === 0
          ? `<strong>Gold Dot = Unique Solution:</strong> Because <code>rank(A) = rank([A|B]) = ${rankA}</code> with 0 free variables, the three planes cross at one single point.`
          : `<strong>Gold ${nullity === 1 ? 'Line' : 'Plane'} = Infinite Solutions:</strong> Because <code>rank(A) = rank([A|B]) = ${rankA} &lt; ${matrix[0].length - 1}</code>, there ${nullity === 1 ? 'is 1 free variable (t)' : `are ${nullity} free variables (s, t)`}, giving a whole ${nullity === 1 ? 'line' : 'plane'} of intersection.`
        : `<strong>No Gold Intersection (Inconsistent):</strong> Elimination produced a contradiction like <code>0 = nonzero</code>, so <code>rank(A) = ${rankA} &lt; rank([A|B]) = ${rankAug}</code>. Geometrically, the planes form parallel sheets or a hollow triangular prism with zero shared points.`,
    ];

    if (preset?.id === 'q7' || preset?.id === 'q8') {
      points.push(
        `<strong>Try the Parameter Sliders:</strong> Drag <code>${preset.id === 'q7' ? 'λ' : 'a and b'}</code> or click the quick-jump chips to watch the planes tilt until they snap into parallel/coincident alignments and flip the rank!`
      );
    }

    return {
      stageCaption,
      whatYouSeeTitle: 'Seeing Linear Systems as Intersecting Planes',
      whatYouSeePoints: points,
      howToReadControls: [
        'Orbit the 3D scene to look down the edge of the translucent planes — from the side you can clearly see whether they meet at a point, share a line, or form a hollow gap.',
        'Step through RREF with <code>Next</code> / <code>Prev</code>: notice how row reduction replaces tilted planes with simpler horizontal/vertical planes that have the <em>exact same intersection</em>.',
        'Toggle <code>Planes</code> off if you only want to inspect the gold solution point/line and projection box.',
      ],
      conceptDeepDiveTitle: 'The Rank Consistency Rule: rank(A) vs rank([A|B])',
      conceptDeepDiveBody: [
        'A system <code>Ax = b</code> asks whether the target vector <code>b</code> can be built from the columns of <code>A</code>. If adding column <code>b</code> creates a brand-new pivot in the last column (<code>rank([A|B]) &gt; rank(A)</code>), that corresponds to a row <code>[0 0 0 | c ≠ 0]</code> — meaning <code>0 = c</code>, so no solution exists.',
        'When <code>rank(A) = rank([A|B]) = r</code>, the system is consistent, and the number of free parameters equals <code>n − r</code> (0 for a point, 1 for a line, 2 for a plane).',
      ],
    };
  }

  if (mode === 'eigen' && eigen) {
    const dim = eigen.dimension;
    const pct = Math.round(t * 100);
    let stageCaption = '';

    if (t < 0.04) {
      stageCaption = `Before transform (0%): colored lines mark the invariant eigendirections; white v sits on its faint gray span line.`;
    } else if (t < 0.96) {
      stageCaption = `Transforming (${pct}%): notice colored eigenvectors slide strictly along their own lines while white v swings off its gray line!`;
    } else if (eigen.complexPairs.length > 0 && eigen.realEigenpairs.length === 0) {
      stageCaption = `Complex eigenvalues only: space rotates/spirals so no real direction stays fixed on its own line.`;
    } else if (eigen.isDefective) {
      stageCaption = `Defective matrix (${eigen.totalGeometricMultiplicity}/${dim} eigenvectors): shear leaves fewer invariant lines than dimensions.`;
    } else {
      const lams = eigen.realEigenpairs.map((p) => fmt(p.eigenvalue, 2)).join(', ');
      stageCaption = `Eigenvalues λ = ${lams}: each colored eigenvector stayed on its exact span line and scaled by λ.`;
    }

    const points: string[] = [
      `<strong>The Core Idea (Why Colored Lines Stay Still):</strong> Almost every vector gets knocked sideways when you apply matrix A — watch the <strong>white test vector v</strong> swing off its faint gray line! The glowing <strong>gold, cyan, and magenta lines</strong> are the special <em>eigenvectors</em>: they stay locked on their own line and only stretch or flip by factor <code>λ</code>.`,
      eigen.realEigenpairs.length > 0
        ? `<strong>Reading λ on Each Arrow:</strong> If <code>λ &gt; 1</code> the eigenvector stretches outward; if <code>0 &lt; λ &lt; 1</code> it shrinks; if <code>λ &lt; 0</code> it reverses to the opposite side of its line; if <code>λ = 0</code> it collapses to the origin.`
        : `<strong>Why No Real Lines Appear:</strong> This matrix rotates vectors in a plane without flipping or locking any direction, producing complex conjugate eigenvalues <code>a ± bi</code>.`,
    ];

    if (eigen.isDefective) {
      points.push(
        `<strong>Why This Matrix is "Defective":</strong> Even though the characteristic polynomial has repeated roots, there are only <strong>${eigen.totalGeometricMultiplicity}</strong> independent eigenvector direction${eigen.totalGeometricMultiplicity === 1 ? '' : 's'} in ${dim}D — shearing collapses the extra directions onto a single line.`
      );
    }

    return {
      stageCaption,
      whatYouSeeTitle: 'What Eigenvectors Actually Mean in 3D',
      whatYouSeePoints: points,
      howToReadControls: [
        'Expand the bottom controls pill and click <code>Replay</code> or drag the <code>t</code> slider: compare the <strong>white vector v</strong> (which rotates off its gray line) against the <strong>colored eigenvectors</strong> (which slide strictly along their colored lines).',
        'Try setting <code>Test Vector v</code> equal to one of the eigenvectors shown on the Calculation tab — you will see its swing angle drop to <code>0°</code>!',
        'For <strong>Q9(f)</strong>, drag the <code>α</code> slider to watch the eigenvalues <code>cos α ± sin α</code> shrink and flip across 0.',
      ],
      conceptDeepDiveTitle: 'Why det(A − λI) = 0 Finds Them',
      conceptDeepDiveBody: [
        'Saying <code>Av = λv</code> means <code>(A − λI)v = 0</code>. For a nonzero vector <code>v</code> to collapse to zero under <code>A − λI</code>, the matrix <code>A − λI</code> must squash space down (lose rank), which only happens when its determinant is zero: <code>det(A − λI) = 0</code>.',
        'Solving that polynomial gives the special scaling factors <code>λ</code> (eigenvalues), and then finding the nullspace of <code>A − λI</code> reveals the exact invariant directions (eigenvectors).',
      ],
    };
  }

  return {
    stageCaption: 'Interactive 3D Linear Algebra Studio',
    whatYouSeeTitle: 'Visualization Guide',
    whatYouSeePoints: ['Select a topic tab above to explore 3D vectors, planes, and step-by-step algebra.'],
    howToReadControls: ['Orbit by dragging, zoom with scroll wheel, and edit any matrix entry on the right.'],
    conceptDeepDiveTitle: 'Overview',
    conceptDeepDiveBody: ['Connect 3D geometry with exact algebraic steps.'],
  };
}
