import type { EchelonResult } from './echelon';
import type { EigenResult } from './eigen';
import type { PresetDefinition, TopicMode } from './presets';
import { getSimpleGuide, PLAIN_GLOSSARY, type GlossaryEntry, type SimpleProblemGuide } from './simpleGuides';
import type { TransformResult } from './transform';

export interface ExplanationBundle {
  stageCaption: string;
  simpleGuide: SimpleProblemGuide;
  glossary: GlossaryEntry[];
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
  paramValues?: Record<string, number>;
  t: number;
  stepIndex: number;
  matrix: number[][];
  echelon: EchelonResult | null;
  transform: TransformResult | null;
  eigen: EigenResult | null;
}): ExplanationBundle {
  const { mode, preset, echelonKind, paramValues, t, stepIndex, matrix, echelon, transform, eigen } = args;
  const simpleGuide = getSimpleGuide({ mode, preset, paramValues, echelon, transform, eigen });
  const glossary = PLAIN_GLOSSARY[mode];

  if (mode === 'transform' && transform) {
    const tx = transform;
    const rot = tx.rotation;
    const pct = Math.round(t * 100);

    let stageCaption = '';
    if (t < 0.04) {
      stageCaption = `Starting point (0%): green, coral, and blue arrows form a normal 1×1×1 box. White arrow v starts at (${fmt(tx.v[0])}, ${fmt(tx.v[1])}, ${fmt(tx.v[2])}).`;
    } else if (t < 0.96) {
      stageCaption = `Moving (${pct}%): watch the box shift and the white arrow glide along the yellow path toward its new spot!`;
    } else if (rot.kind === 'pure-rotation' && rot.matrixAxis) {
      stageCaption = `Pure spin (${fmt(rot.matrixAngleDeg, 1)}°) around the yellow pole (${fmt(rot.matrixAxis[0])}, ${fmt(rot.matrixAxis[1])}, ${fmt(rot.matrixAxis[2])}) — sizes stay exact.`;
    } else if (rot.kind === 'singular') {
      stageCaption = `Squashed flat! The 3D box gets pressed into a ${
        tx.rank === 2 ? 'paper-thin 2D sheet' : tx.rank === 1 ? 'single 1D line' : 'single dot at the center'
      } (rank ${tx.rank}).`;
    } else if (tx.determinant < 0) {
      stageCaption = `Mirror-flipped! White arrow landed at (${fmt(tx.transformedV[0])}, ${fmt(tx.transformedV[1])}, ${fmt(tx.transformedV[2])}); volume scale ×${fmt(Math.abs(tx.determinant))}.`;
    } else {
      stageCaption = `Done! White arrow moved to (${fmt(tx.transformedV[0])}, ${fmt(tx.transformedV[1])}, ${fmt(tx.transformedV[2])}) — turned ${fmt(rot.vectorSwingAngleDeg, 1)}°, box volume ×${fmt(Math.abs(tx.determinant))}.`;
    }

    const points: string[] = [
      `<strong>The 3 columns are landing spots:</strong> Column 1 tells the green arrow where to go (<code>(${fmt(tx.iPrime[0])}, ${fmt(tx.iPrime[1])}, ${fmt(tx.iPrime[2])})</code>), Column 2 moves coral, and Column 3 moves blue. The cyan box moves right along with them.`,
    ];

    if (rot.matrixAxis && rot.matrixAngleDeg > 0.5) {
      points.push(
        `<strong>Yellow line = the spinning pole:</strong> ${
          rot.kind === 'pure-rotation'
            ? `Everything turns cleanly by <strong>${fmt(rot.matrixAngleDeg, 1)}°</strong> around the yellow line — just like a globe on a tilted rod.`
            : rot.kind === 'reflection'
            ? `The space flips like a mirror (<code>det &lt; 0</code>) with a <strong>${fmt(rot.matrixAngleDeg, 1)}°</strong> turn around the yellow line.`
            : `Even a messy stretch/lean splits into a spin of <strong>${fmt(rot.matrixAngleDeg, 1)}°</strong> around the yellow line plus some stretching (called <em>polar decomposition</em>).`
        }`
      );
    } else if (rot.kind === 'singular') {
      points.push(
        `<strong>Why did it collapse?</strong> At least one direction got wiped out (<code>det = 0</code>), so the 3D cyan box had to squash into ${
          tx.rank === 2 ? 'a flat 2D sheet' : tx.rank === 1 ? 'one straight line' : 'a single dot'
        }. That count of surviving dimensions is the <em>rank</em> (${tx.rank}).`
      );
    } else {
      points.push(
        `<strong>Pure stretching (no spin):</strong> The matrix simply pulls or shrinks arrows along the axes without turning space (0° twist).`
      );
    }

    points.push(
      `<strong>Follow the white arrow (v → Av):</strong> Your test arrow swings <strong>${fmt(rot.vectorSwingAngleDeg, 1)}°</strong>${
        rot.vectorSwingAxis
          ? ` along the curved yellow trail`
          : ' (no swing — it already sat on an un-tilted line!)'
      } and grows/shrinks to <strong>${fmt(rot.vectorLengthScale)}×</strong> its original length.`
    );

    return {
      stageCaption,
      simpleGuide,
      glossary,
      whatYouSeeTitle: 'What You Are Seeing on Screen',
      whatYouSeePoints: points,
      howToReadControls: [
        'Drag with one finger (or mouse) to look around from any angle; pinch (or scroll) to zoom in and out.',
        'Tap the bottom-left arrow button to open the playback slider and drag <code>t</code> from <code>0</code> (before) to <code>1</code> (after).',
        'Toggle <code>Cube</code>, <code>Box</code>, or <code>Axis</code> in the top-right pill to declutter the picture, or switch to the <code>Calculation</code> tab to see the step-by-step arithmetic.',
      ],
      conceptDeepDiveTitle: 'Why knowing just 3 arrows tells you everything',
      conceptDeepDiveBody: [
        'Because a matrix moves space smoothly without bending straight lines or moving the center dot, once you know where the 3 starter arrows (green, coral, blue) land, you automatically know where <em>every single arrow</em> in 3D space lands!',
        'For example, the white arrow starts at <code>x</code> steps green + <code>y</code> steps coral + <code>z</code> steps blue. After the move, it simply lands at <code>x</code> steps along the new green + <code>y</code> along the new coral + <code>z</code> along the new blue.',
        'The volume number (<em>determinant</em>) simply tells you how many times bigger or smaller the cyan box gets: <code>0</code> means squashed flat, and a negative number means flipped like a mirror.',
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
      stageCaption = `Start: each colored arrow shows one row of numbers. Step forward to remove copycats and count how many real rows remain.`;
    } else if (stepIndex === total - 1) {
      stageCaption = `Final ${activeKind}: ${rank} real row${rank === 1 ? '' : 's'} survived → Rank = ${rank} (${
        rank >= 3 ? 'full 3D space' : rank === 2 ? 'flat 2D sheet' : '1D line'
      }).`;
    } else if (step.operationText.startsWith('Swap')) {
      stageCaption = `Step ${stepIndex + 1}/${total}: ${step.operationText} — just reordering rows so a nonzero leader sits on top. Nothing is lost!`;
    } else if (step.operationText.startsWith('Scale')) {
      stageCaption = `Step ${stepIndex + 1}/${total}: ${step.operationText} — dividing to make the row leader a tidy 1 while keeping the same direction.`;
    } else if (step.phase === 'rref') {
      stageCaption = `Step ${stepIndex + 1}/${total}: ${step.operationText} — clearing numbers above the leader (back-substitution) to make the grid super tidy.`;
    } else {
      stageCaption = `Step ${stepIndex + 1}/${total}: ${step.operationText} — subtracting a copy of an upper row to turn lower entries into zeros.`;
    }

    const points: string[] = [
      `<strong>Colored arrows = rows of the table:</strong> Green (Row 1), coral (Row 2), and blue (Row 3) point to the numbers in each row. We do safe cleanup moves to clear out overlapping parts.`,
      `<strong>Cyan shape = how much real room the rows cover (rank):</strong> ${
        rank === 1
          ? 'Only <strong>1</strong> arrow survives without repeating another, so they only cover a <strong>1D straight line (Rank 1)</strong>.'
          : rank === 2
          ? 'One row turned into all zeros (<code>[0, 0, 0]</code>) — proving it was a copycat mix of the others! So the rows only cover a <strong>flat 2D sheet (Rank 2)</strong>.'
          : `All <strong>${rank}</strong> rows survive independently, filling ${
              rank >= 4 ? '<strong>4D space</strong> (shadowed into 3D here)' : 'full <strong>3D space (Rank 3)</strong>'
            }.`
      }`,
      `<strong>Simple rule:</strong> After tidying the rows into a staircase, just count how many rows are <em>not</em> all zeros. That count is the <strong>rank</strong>.`,
    ];

    if (cols >= 4) {
      points.push(
        `<strong>Heads-up on bigger grids (${matrix.length}×${cols}):</strong> We can only draw 3 directions on screen, so the 3D arrows show the first 3 numbers of each row while the <code>Calculation</code> tab tracks all ${cols} columns with exact fractions.`
      );
    }

    return {
      stageCaption,
      simpleGuide,
      glossary,
      whatYouSeeTitle: 'How to Read Staircase Cleanup in 3D',
      whatYouSeePoints: points,
      howToReadControls: [
        'Tap the bottom-left arrow to expand the step bar, then press <code>Next</code> or <code>Play</code> to watch one cleanup move at a time.',
        'Switch between <code>REF</code> (zeros only below the staircase) and <code>RREF</code> (clean 1s with zeros both above and below) at the top of the Matrix card.',
        'Tap any row in <em>All Row Operations</em> on the <code>Calculation</code> tab to jump right to that exact moment.',
      ],
      conceptDeepDiveTitle: 'Why cleanup moves never cheat or lose information',
      conceptDeepDiveBody: [
        'Imagine you have 3 clues written on index cards. Swapping card order, doubling a card, or subtracting one card from another never throws away any real clue — you could always undo the move!',
        'When a row becomes <code>[0, 0, 0]</code>, it simply means that card never had anything new on it — it was just a copycat blend of the other cards. Counting the leftover nonzero rows gives the true number of unique directions (<em>rank</em>).',
      ],
    };
  }

  if (mode === 'systems' && echelon) {
    const rankA = echelon.rankA;
    const rankAug = echelon.rankAugmented ?? rankA;
    const consistent = echelon.isConsistent;
    const nullity = echelon.nullity;

    const cols = matrix[0]?.length ?? 0;
    const sliceNote = cols >= 5 ? ' (3D shows a 3-number slice)' : '';
    let stageCaption = '';
    if (!consistent) {
      stageCaption = `No solution! The three flat sheets never all touch at the same spot (rank ${rankA} ≠ ${rankAug})${sliceNote}.`;
    } else if (nullity === 0) {
      stageCaption = `One exact answer: all three colored sheets cross at the single glowing gold dot${sliceNote}.`;
    } else if (nullity === 1) {
      stageCaption = `Endless answers along a line: the sheets all meet along the glowing gold rail${sliceNote}.`;
    } else {
      stageCaption = `Endless answers across a flat sheet: equations overlap on a glowing gold plane${sliceNote}.`;
    }

    const points: string[] = [
      `<strong>Each equation is one colored flat sheet:</strong> Green (Row 1), coral (Row 2), and blue (Row 3) are flat walls in 3D. An answer must touch <em>all three sheets at the exact same moment</em>.`,
      consistent
        ? nullity === 0
          ? `<strong>Gold dot = the only spot that works:</strong> All three sheets slice cleanly across each other at one unique corner point.`
          : `<strong>Gold ${nullity === 1 ? 'line' : 'sheet'} = lots of answers work:</strong> Because ${
              nullity === 1 ? 'one rule repeats part of another' : 'rules overlap heavily'
            }, you get ${nullity === 1 ? '1 free dial (t)' : `${nullity} free dials (s, t)`} to slide anywhere along the glowing intersection.`
        : `<strong>No gold shape = impossible puzzle:</strong> Cleanup hit a contradiction like <code>0 = nonzero</code> (meaning the sheets run parallel or form a hollow triangle gap with zero shared points).`,
    ];

    if (preset?.id === 'q7' || preset?.id === 'q8') {
      points.push(
        `<strong>Play with the dials:</strong> Drag <code>${
          preset.id === 'q7' ? 'λ' : 'a and b'
        }</code> (or tap the quick preset chips) to watch the colored sheets tilt and snap between 1 dot, an endless gold line, or no solution at all!`
      );
    }

    return {
      stageCaption,
      simpleGuide,
      glossary,
      whatYouSeeTitle: 'Seeing Equations as Intersecting Sheets',
      whatYouSeePoints: points,
      howToReadControls: [
        'Drag the 3D scene sideways so you look straight along the edge of the colored sheets — gaps and crossings become super obvious!',
        'Click <code>Next</code> to watch cleanup replace tilted sheets with simpler horizontal/vertical sheets that still cross at the <em>exact same gold spot</em>.',
        'Tap <code>Planes</code> off at the top-right if you only want to see the glowing gold answer clearly.',
      ],
      conceptDeepDiveTitle: 'The easy check for whether an answer exists',
      conceptDeepDiveBody: [
        'After simplifying, scan the bottom row. If you ever see all zeros on the left and a nonzero number on the right (like <code>0 = 5</code>), that is impossible — so <strong>zero answers exist</strong> (<em>inconsistent</em>).',
        'If there is no impossible row, an answer <strong>does exist</strong> (<em>consistent</em>)! If every unknown has its own staircase leader, there is <strong>1 unique dot</strong>. Any leftover "free" unknowns turn that dot into a <strong>line</strong> (1 free) or a <strong>flat sheet</strong> (2 free).',
      ],
    };
  }

  if (mode === 'eigen' && eigen) {
    const dim = eigen.dimension;
    const pct = Math.round(t * 100);
    let stageCaption = '';

    if (t < 0.04) {
      stageCaption = `Before move (0%): colored lines are the "stubborn" tracks; compare them with the white arrow on its faint gray line.`;
    } else if (t < 0.96) {
      stageCaption = `Moving (${pct}%): colored arrows stay strictly on their own lines, while the white arrow swings off its gray line!`;
    } else if (eigen.complexPairs.length > 0 && eigen.realEigenpairs.length === 0) {
      stageCaption = `Pure swirling/turning: no real straight line stays put — every arrow tilts sideways!`;
    } else if (eigen.isDefective) {
      stageCaption = `Leaning shear: only ${eigen.totalGeometricMultiplicity} of ${dim} lines refuse to tilt — the others slide sideways.`;
    } else {
      const lams = eigen.realEigenpairs.map((p) => fmt(p.eigenvalue, 2)).join(', ');
      stageCaption = `Done! Stretch factors λ = ${lams}: each colored arrow stayed locked on its own track and simply scaled by λ.`;
    }

    const points: string[] = [
      `<strong>The whole secret in one sentence:</strong> When a matrix moves space, almost every arrow swings sideways — watch the <strong>white arrow</strong> drift off its faint gray path! <em>Eigenvectors</em> (gold, cyan, magenta) are the rare arrows that refuse to turn — they stay glued to their own line.`,
      eigen.realEigenpairs.length > 0
        ? `<strong>What the stretch number (λ) tells you:</strong> Bigger than <code>1</code> = grows longer; between <code>0</code> and <code>1</code> = shrinks; <code>negative</code> = flips backward across the center; <code>0</code> = gets crushed straight to (0, 0, 0).`
        : `<strong>Why no colored lines show up:</strong> This matrix turns every arrow sideways in a circle/spiral, so zero straight lines stay pointed the same way (<em>complex eigenvalues</em>).`,
    ];

    if (eigen.isDefective) {
      points.push(
        `<strong>Why there are fewer tracks than expected ("defective"):</strong> This matrix leans space like a slanted deck of cards, leaving only <strong>${eigen.totalGeometricMultiplicity}</strong> straight line${
          eigen.totalGeometricMultiplicity === 1 ? '' : 's'
        } untouched in ${dim}D.`
      );
    }

    return {
      stageCaption,
      simpleGuide,
      glossary,
      whatYouSeeTitle: 'What Eigenvectors Actually Mean (No Jargon)',
      whatYouSeePoints: points,
      howToReadControls: [
        'Expand the bottom bar and tap <code>Replay</code>: watch the <strong>white arrow</strong> wobble sideways while every <strong>colored arrow</strong> slides straight like a train on a rail.',
        'Copy one of the eigenvectors from the <code>Calculation</code> tab into <code>Test Vector v</code> — watch its swing drop straight to <code>0°</code>!',
        'In <strong>Q9(f)</strong>, drag the <code>α</code> slider to watch a stretch number shrink to <code>0</code> and reverse direction!',
      ],
      conceptDeepDiveTitle: 'How math finds those stubborn arrows',
      conceptDeepDiveBody: [
        'An eigenvector just obeys a simple rule: <em>Matrix times arrow = number times the same arrow</em> (<code>Av = λv</code>). In plain words: moving it gives the exact same result as just stretching or flipping it by <code>λ</code>!',
        'To solve for <code>λ</code>, we rearrange that into <code>(A − λI)v = 0</code> and ask: "Which values of <code>λ</code> crush space flat enough that a nonzero arrow lands on zero?" That is all the formula <code>det(A − λI) = 0</code> is really checking.',
      ],
    };
  }

  return {
    stageCaption: 'Pick any topic above to watch 3D math come alive — no prior math needed!',
    simpleGuide,
    glossary,
    whatYouSeeTitle: 'Simple Guide',
    whatYouSeePoints: ['Choose any tab above to explore arrows, flat sheets, and step-by-step moves in plain English.'],
    howToReadControls: ['Drag to orbit, pinch or scroll to zoom, and tap any preset from the top dropdown.'],
    conceptDeepDiveTitle: 'About This Visualizer',
    conceptDeepDiveBody: ['Every equation on the screen is paired with its exact 3D shape so you can see what the numbers actually do.'],
  };
}
