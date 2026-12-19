import type { EchelonResult } from './echelon';
import type { EigenResult } from './eigen';
import type { PresetDefinition, TopicMode } from './presets';
import type { TransformResult } from './transform';

export interface SimpleProblemGuide {
  plainTitle: string;
  inPlainEnglish: string;
  analogy: string;
  watchFor: string;
}

export interface GlossaryEntry {
  term: string;
  meaning: string;
}

function fmt(x: number, digits = 2): string {
  const c = Math.abs(x) < 1e-6 ? 0 : x;
  if (Math.abs(c - Math.round(c)) < 1e-4) return String(Math.round(c));
  return c.toFixed(digits).replace(/\.?0+$/, '');
}

const PRESET_SIMPLE_GUIDES: Record<string, SimpleProblemGuide> = {
  // ================= Q1: Row Echelon Form & Rank =================
  q1a: {
    plainTitle: 'Three rows, but one is just a mix of the other two',
    inPlainEnglish:
      'We have three rows of numbers acting like three arrows in 3D. When we cancel out overlapping parts, the bottom row turns completely into zeros — proving only 2 genuinely new directions existed all along.',
    analogy:
      'Imagine having 3 paint recipes, where recipe 3 is secretly just a blend of recipes 1 and 2. You really only have 2 basic colors (rank = 2).',
    watchFor:
      'Step through to the end: the blue arrow disappears to zero, and the shaded cyan shape stays a flat 2D sheet instead of a solid 3D block.',
  },
  q1b: {
    plainTitle: 'Three rows that each point somewhere truly new',
    inPlainEnglish:
      'None of these three rows can be built from the others. After tidying the numbers into a staircase, all 3 rows still have a leading nonzero number — meaning this table covers all three dimensions (left/right, forward/back, up/down).',
    analogy:
      'Like 3 roommates who each bring a completely different skill to a team — nobody is a duplicate, so you need all 3 (rank = 3).',
    watchFor:
      'All three arrows (green, coral, blue) survive at the final step, enclosing real 3D space instead of flattening onto a sheet.',
  },
  q1c: {
    plainTitle: 'Three independent rows with 4 numbers each',
    inPlainEnglish:
      'Each row has 4 numbers instead of 3, and cleaning up the staircase creates clean fractions like −1/3 and −4/9. Because all 3 rows survive with no all-zero row, all 3 rows bring unique information.',
    analogy:
      'Think of 3 recipes that each use 4 ingredients. None of the recipes is a repeat, so you keep all 3 (rank = 3).',
    watchFor:
      'The math panel tracks the exact fractions in all 4 columns without rounding errors, while the 3D view plots the first 3 numbers of each row.',
  },
  q1d: {
    plainTitle: 'Four rows in a 4D table with zero repeats',
    inPlainEnglish:
      'This 4×4 grid is like 4 lists of 4 measurements. When we tidy it into staircase form, every single row stays alive with its own leading step — so all 4 rows are completely unique.',
    analogy:
      'Like 4 lock dials that each control a separate tumbler. Changing one cannot be mimicked by turning the others (rank = 4).',
    watchFor:
      'Our eyes can only see 3D, so the left canvas shows a 3D shadow of the first 3 columns while the right panel checks all 4 rows exactly.',
  },
  q1e: {
    plainTitle: 'Swapping rows to build a clean staircase',
    inPlainEnglish:
      'During cleanup, a zero shows up in a spot where we need a nonzero leader, so we simply trade the order of two rows. All 3 rows still survive independently in the end.',
    analogy:
      'Like reshuffling a stack of index cards so the clearest card sits on top — you did not throw any information away (rank = 3).',
    watchFor:
      'Look for the row-swap step in the list: the arrows trade colors/labels, yet the shaded region stays the exact same 3D space.',
  },
  q1f: {
    plainTitle: 'Fractions appear, yet all three rows survive',
    inPlainEnglish:
      'Even though the rows look fairly close to each other (notice how nicely stepped the numbers are), subtracting duplicates still leaves 3 distinct nonzero rows — ending with a neat −3/2 fraction.',
    analogy:
      'Three paths that start out pointing in similar directions, yet still split off enough to reach all 3 dimensions (rank = 3).',
    watchFor:
      'Look at the final row: its first three entries become zeros, leaving only the 4th column alive — proving it still adds something new.',
  },

  // ================= Q2: RREF & Rank =================
  q2a: {
    plainTitle: 'A disguised duplicate row gets caught red-handed',
    inPlainEnglish:
      'Look at Row 3: it is literally Row 1 doubled! Turning the table into super-tidy staircase form (RREF) exposes that copycat instantly by wiping Row 3 out to all zeros.',
    analogy:
      'Like scanning a shopping list where someone wrote "2 apples" and later wrote "4 apples" by mistake — removing the echo leaves 2 real items (rank = 2).',
    watchFor:
      'Hit Next through the back-substitution steps: the leading numbers simplify to clean 1s with zeros above and below them, and Row 3 vanishes.',
  },
  q2b: {
    plainTitle: 'Double-counting caught by full row cleanup',
    inPlainEnglish:
      'Just like Q2(a), the third row is simply twice the first row. Full cleanup shrinks the matrix down to 2 clean leading-1 rows and one blank zero row.',
    analogy:
      'Two different cameras filming from the exact same spot, plus one from a new angle — you only truly have 2 unique viewpoints (rank = 2).',
    watchFor:
      'Notice the green and blue arrows start out pointing along the exact same line (Row 3 is just twice as long as Row 1).',
  },
  q2c: {
    plainTitle: 'Cleaning all the way to a crystal-clear answer grid',
    inPlainEnglish:
      'This time all 3 rows are genuinely different. When we clean both below and above each leading number, the first 3 columns become a spotless diagonal of 1s — making the pattern effortless to read.',
    analogy:
      'Like sorting a messy desk until every single drawer holds just one labeled item: (−1, 1, −1) sits cleanly on the far right.',
    watchFor:
      'Compare REF (only zeros below the stairs) against RREF (zeros both above and below) — the final left 3×3 block becomes clean 1s and 0s.',
  },
  q2d: {
    plainTitle: 'Tidy staircase reveals exact hidden fractions',
    inPlainEnglish:
      'All 3 rows pull their own weight here, so none gets wiped out. Cleaning upward and downward isolates each variable neatly with exact fractions (4/3, 0, −1/3).',
    analogy:
      'Like untangling three crossed wires until each wire connects cleanly straight from left to right without touching the others.',
    watchFor:
      'Toggle between REF and RREF to see how the extra upward cleanup steps turn tilted numbers into pure 1s and 0s.',
  },
  q2e: {
    plainTitle: 'Three clean leaders across five columns',
    inPlainEnglish:
      'With 3 rows and 5 columns, the maximum number of staircase leaders is 3. All 3 rows survive with neat leading 1s in columns 1, 2, and 4 — while columns 3 and 5 hold the leftover "free" values.',
    analogy:
      'Like having 3 fixed rules for 5 knobs: 3 knobs get locked down by the rules, and 2 knobs can still spin freely (rank = 3).',
    watchFor:
      'Follow the final matrix in the right panel: notice the 1s step cleanly across columns 1, 2, and 4 while skipping column 3.',
  },

  // ================= 3D Matrix Transformations =================
  'tx-rot-z': {
    plainTitle: 'Spinning the whole room around the vertical pole',
    inPlainEnglish:
      'This matrix spins every arrow 60° around the upright blue z-axis — like turning a merry-go-round. Nothing stretches, shrinks, or flips; every distance and corner stays identical.',
    analogy:
      'Think of placing a toy cube on a turntable and rotating it one-sixth of a full circle around the center pin.',
    watchFor:
      'Press Replay (bottom controls) and notice the height (z) of the white arrow stays frozen while its shadow spins along the yellow arc.',
  },
  'tx-rot-diag': {
    plainTitle: 'Rotating space around a tilted diagonal skewer',
    inPlainEnglish:
      'Instead of spinning flat on the floor, this matrix cycles the axes: x moves to y, y moves to z, and z moves back to x. That is a crisp 120° twist around the slanted yellow line going through (1, 1, 1).',
    analogy:
      'Imagine poking a skewer straight through opposite corners of a cube and twisting the cube one-third of a full turn.',
    watchFor:
      'Watch green, coral, and blue arrows trade places smoothly around the glowing yellow diagonal line while the cyan cube keeps its exact size.',
  },
  'tx-shear': {
    plainTitle: 'Leaning and stretching the cube at the same time',
    inPlainEnglish:
      'This matrix pushes the upper layers sideways (a shear), stretches depth slightly, and twists the space slightly. Unlike a pure spin, the cyan cube slants into a tilted box and grows a bit bigger.',
    analogy:
      'Like gently nudging the top of a deck of cards sideways while also pulling the deck slightly taller.',
    watchFor:
      'Compare the dashed ghost cube (before) with the slanted cyan box (after) — and watch the white arrow both turn and grow longer.',
  },
  'tx-rank2': {
    plainTitle: 'Squashing a 3D cube completely flat into a sheet',
    inPlainEnglish:
      'Every arrow loses its height (its z-value becomes 0)! That means the entire 3D room collapses flat onto one tilted/flat 2D sheet, throwing away a whole dimension forever.',
    analogy:
      'Like casting a flat shadow of a cardboard box onto a table — once you only keep the shadow, you cannot tell how tall the box was.',
    watchFor:
      'Hit Replay and watch the solid cyan cube deflate into a paper-thin diamond (rank = 2, volume = 0).',
  },
  'tx-rank1': {
    plainTitle: 'Crushing the entire 3D world onto a single wire',
    inPlainEnglish:
      'All three columns point along the exact same line (just different lengths). So no matter where an arrow starts in 3D, after this matrix moves it, it is forced to land on one single straight line.',
    analogy:
      'Like sliding every bead on a playground straight onto one single clothesline — left/right/up/down freedom disappears (rank = 1).',
    watchFor:
      'Drag t from 0 to 1 and watch the green, coral, blue, and white arrows all zip onto the exact same diagonal line.',
  },
  'tx-reflect': {
    plainTitle: 'Flipping space like looking in a mirror',
    inPlainEnglish:
      'This matrix swaps the x and y coordinates of every arrow while leaving height (z) alone. Sizes and angles stay exact, but left-handed and right-handed shapes swap — like turning a glove inside out.',
    analogy:
      'Stand in front of a vertical mirror running diagonally between x and y: your right hand becomes your reflection’s left hand (det = −1).',
    watchFor:
      'Watch the green and coral arrows trade places straight across the diagonal line while the blue z arrow stays anchored upright.',
  },

  // ================= Q3–Q8: Linear Systems =================
  q3a: {
    plainTitle: 'Three flat sheets that only touch at the dead center',
    inPlainEnglish:
      'All three equations equal zero, so every colored sheet passes right through the middle point (0, 0, 0). Because each sheet faces a different angle, they share only that one center dot.',
    analogy:
      'Picture the floor, a front wall, and a side wall of a room — the only place all three touch at once is the single corner where they meet.',
    watchFor:
      'Look at the center of the 3D view: the gold dot sits strictly at (0, 0, 0), meaning zero is the only answer.',
  },
  q3b: {
    plainTitle: 'Three sheets sharing a whole straight line of answers',
    inPlainEnglish:
      'One equation is secretly a mix of the other two, so instead of narrowing down to a single dot, the three colored sheets meet along an endless straight crease passing through the center.',
    analogy:
      'Like pages of an open book all meeting along the spine — every single spot on that glowing gold spine works as an answer.',
    watchFor:
      'Orbit around the gold line in 3D: from the end of the line, all three translucent sheets slice cleanly through that exact spot.',
  },
  q3c: {
    plainTitle: 'Four unknowns, only two rules — endless freedom',
    inPlainEnglish:
      'We are trying to pick 4 numbers using only 2 independent equations (the third equation repeats the others). With 2 leftover "free choices", there are whole flat sheets of valid answers.',
    analogy:
      'Like picking 4 numbers that only have to obey 2 simple rules — you can freely choose 2 numbers however you like, and the other 2 adjust automatically.',
    watchFor:
      'The 3D view displays a 3-number slice (x₁, x₂, x₃), while the right panel writes the full 4-number recipe using s and t.',
  },
  q3d: {
    plainTitle: 'Three copies of the exact same flat sheet',
    inPlainEnglish:
      'Every single equation here describes the exact same plane (Row 2 is just twice Row 1, and Row 3 equals Row 1). Since all three sheets lie flat on top of each other, every point on that sheet is an answer.',
    analogy:
      'Like stacking three identical sheets of glass directly on top of one another — every spot on the glass counts as a shared point.',
    watchFor:
      'All three colors blend into one glowing plane. (Tip: change cell [0][1] to −2 to see the literal printed PDF typo, which narrows the answer to a line.)',
  },
  q4a: {
    plainTitle: 'Three walls that never meet at the same spot',
    inPlainEnglish:
      'Any two of these colored sheets cross along a line, yet the third sheet misses that line completely! Simplifying gives a nonsense line like "0 = nonzero", proving no single answer satisfies all three rules at once.',
    analogy:
      'Picture three walls arranged like a hollow cardboard triangle tunnel — each pair touches along an edge, yet there is no single corner touching all three.',
    watchFor:
      'Notice there is NO gold dot or gold line anywhere — orbit sideways to spot the hollow gap inside the intersecting sheets.',
  },
  q4b: {
    plainTitle: 'One exact spot where all three sheets cross',
    inPlainEnglish:
      'These three equations give completely different clues with zero contradictions. They slice across each other cleanly at one exact fractional location: (3/7, 13/7, 12/7).',
    analogy:
      'Like GPS triangulation using three separate satellites — all three pinpoint one single exact location on the map.',
    watchFor:
      'Look for the glowing gold dot floating in the middle of the three intersecting planes — that is the one-and-only answer.',
  },
  q4c: {
    plainTitle: 'A glowing line of answers shifted off center',
    inPlainEnglish:
      'The equations agree with each other, yet the third equation doesn’t add a brand-new constraint. So instead of locking down one point, all three sheets hinge along a straight line that misses (0, 0, 0).',
    analogy:
      'Like the hinge line between two walls that doesn’t touch the floor’s center — pick any spot along that gold rail and all three rules hold.',
    watchFor:
      'Step forward to RREF: the tilted sheets flatten into neat vertical/horizontal sheets while the gold solution line stays glued in the exact same spot.',
  },
  q4d: {
    plainTitle: 'Three tilted sheets meeting at (7, −9, 5)',
    inPlainEnglish:
      'Every rule here narrows down one coordinate without repeating or contradicting the others. Together they lock onto a clean whole-number answer: x = 7, y = −9, z = 5.',
    analogy:
      'Three separate treasure-map clues that all cross at the exact same X on the map.',
    watchFor:
      'Notice the zoomed-out grid automatically expands so you can still spot the gold solution dot at (7, −9, 5).',
  },
  q5: {
    plainTitle: 'Finding electric currents flowing in a 3-loop circuit',
    inPlainEnglish:
      'Each equation represents the voltage balance around one loop of a real DC electrical circuit. Solving where all three sheets meet gives the exact electric current flowing in each loop: 10 mA, 14 mA, and 9 mA.',
    analogy:
      'Think of three connected water loops where pressure must balance everywhere — only one exact trio of flow speeds keeps the whole network steady.',
    watchFor:
      'The grid auto-scales so the gold dot sits at (10, 14, 9), directly reading off the three currents in milliamperes (mA).',
  },
  q6: {
    plainTitle: 'Finding the pulling force inside three frame cables',
    inPlainEnglish:
      'In a real engineering frame, three balance equations keep the structure from moving or snapping. Gaussian elimination neatly solves for the exact pull (tension) in each member: 0.8, 0.4, and 0.2.',
    analogy:
      'Imagine three friends holding up a heavy sign with ropes — only one exact combination of pull strengths keeps the sign hanging perfectly still.',
    watchFor:
      'Step through the elimination moves: each step simplifies the equations while keeping the exact same gold intersection point (0.8, 0.4, 0.2).',
  },
  q7: {
    plainTitle: 'Turning a dial (λ) until three sheets line up on one crease',
    inPlainEnglish:
      'Because every equation equals zero, (0, 0, 0) always works. At most settings of λ, that zero dot is the ONLY answer — except at magic values (λ = 3 and λ = −1/5), where the sheets suddenly line up and open an entire line of answers!',
    analogy:
      'Like tuning three camera shutters until they align perfectly, opening a straight beam of light straight through the middle.',
    watchFor:
      'Click the quick chips (λ = 3, λ = −1/5, λ = 1) and watch the gold solution flip between a single dot and an infinite glowing line.',
  },
  q8: {
    plainTitle: 'Two dials (a and b) that switch between 1, endless, or 0 answers',
    inPlainEnglish:
      'This is the classic "three possibilities" playground! Dial a tilts one colored sheet; dial b slides the middle sheet left or right. At special values, the system flips between one exact point, an endless line, or zero possible answers.',
    analogy:
      'Think of adjusting the angle (a) and height (b) of a shelf between two others: it either crosses cleanly, rests flush along the exact same line, or hovers with a gap.',
    watchFor:
      'Try setting a = −1 first, then toggle b = 6 (sheets lock together into a glowing gold line!) versus b = 4 (sheets pull apart with zero solution!).',
  },

  // ================= Q9: Eigenvalues & Eigenvectors =================
  q9a: {
    plainTitle: 'Two special directions: one stretches 4×, one flips 3× backward',
    inPlainEnglish:
      'Most arrows get swung sideways when this 2D matrix acts on them. Only two special lines refuse to turn: arrows on the gold line stretch 4× longer, while arrows on the cyan line flip backward and grow 3× longer.',
    analogy:
      'Like stretching a rubber sheet outward in one direction (4×) while squeezing and flipping it the other way (−3×).',
    watchFor:
      'Click Replay: the white arrow swings off its faint gray path, while the gold and cyan arrows stay strictly on their own glowing tracks!',
  },
  q9b: {
    plainTitle: 'Huge stretch (10×) in one direction, steady stretch (3×) in another',
    inPlainEnglish:
      'This matrix pulls space dramatically outward along two straight lines — multiplying one line by 10 and the other line by 3 — without flipping either direction backward.',
    analogy:
      'Like pulling taffy really hard along one diagonal (10×) and gently pulling along another (3×).',
    watchFor:
      'Because 10 is huge, the view zooms out cleanly so you can watch the gold arrow shoot far down its track while the white arrow bends toward it.',
  },
  q9c: {
    plainTitle: 'One arrow jumps 5× forward; the other flips backward (×−1)',
    inPlainEnglish:
      'Along [1, 1] every arrow stays pointed forward and grows 5× longer. Along [1, −2] every arrow simply flips directly backward to its exact opposite length without stretching or shrinking.',
    analogy:
      'One highway lane speeds you 5× ahead; the other lane flips you right into reverse at the same speed.',
    watchFor:
      'Drag t from 0 to 1 and watch the cyan arrow pass right through the origin and come out the exact opposite side at the same length.',
  },
  q9d: {
    plainTitle: 'Two close directions that stretch 2× and 3× forward',
    inPlainEnglish:
      'Even though the matrix looks a bit tricky with −4 and 6, it actually just stretches two slanted directions outward by gentle factors of 2 and 3 — no flips and no spirals!',
    analogy:
      'Picture stretching a square poster slightly harder horizontally than vertically along two narrow diagonal directions.',
    watchFor:
      'Watch the white arrow bend cleanly between the two close colored tracks — every colored arrow stays perfectly straight along its rail.',
  },
  q9e: {
    plainTitle: 'Only one stubborn direction survives (a leaning shear)',
    inPlainEnglish:
      'Even though the stretch number 3 shows up twice in the algebra, only ONE single line refuses to tilt! Every other arrow gets nudged sideways in a leaning motion (called a "defective" matrix).',
    analogy:
      'Push the top of a deck of cards sideways while also blowing it up 3× bigger: only cards sliding flat along the table line refuse to change angle.',
    watchFor:
      'Look for just ONE glowing track instead of two — there is simply no second real line left un-tilted in 2D.',
  },
  q9f: {
    plainTitle: 'A mirror angle dial (α) whose two special lines never move',
    inPlainEnglish:
      'As you turn the dial α, the two special directions always stay glued at the exact same diagonals ([−1, 1] and [1, 1])! Only how much they stretch, shrink, or flip backward changes (cos α ± sin α).',
    analogy:
      'Like two rails bolted onto the floor at 45° diagonals — twisting the dial α changes only the speed and reverse gear along each rail.',
    watchFor:
      'Drag the α slider from 30° to 90° and watch one track shrink to zero at 45° and then flip backward past 45°!',
  },
  q9g: {
    plainTitle: 'One arrow doubles; an entire flat sheet stays locked at 1×',
    inPlainEnglish:
      'Because this matrix forms a neat staircase (zeros below the diagonal), its stretch numbers sit right on the diagonal: 2, 1, and 1. One special line doubles in length, while a whole 2D flat family of directions stays completely untouched (1×).',
    analogy:
      'Like keeping a flat table frozen in place while pulling only one tilted stick out of the table twice as long.',
    watchFor:
      'Notice the two cyan/magenta arrows span an entire flat plane of directions that stay un-stretched at factor 1.',
  },
  q9h: {
    plainTitle: 'Three neat directions: one collapses (0×), one stays (1×), one doubles (2×)',
    inPlainEnglish:
      'This 3D matrix showcases all three classic behaviors at once! The magenta line gets crushed completely into the center (0×), the cyan line freezes where it stands (1×), and the gold line doubles outward (2×).',
    analogy:
      'Imagine a movie frame where depth flattens to zero (0×), width stays exact (1×), and height doubles (2×).',
    watchFor:
      'Press Replay: watch the magenta arrow vanish straight into (0, 0, 0), cyan stand frozen, gold double, and white v swing sideways off its gray path!',
  },
  q9i: {
    plainTitle: 'Three perfectly square 90° axes stretching 1×, 2×, and 3×',
    inPlainEnglish:
      'Because this matrix is mirror-balanced across its diagonal (symmetric), its three special lines always meet at clean 90° right angles! It leaves direction 1 steady (1×), doubles direction 2 (2×), and triples direction 3 (3×).',
    analogy:
      'Just like stretching a tilted cardboard box cleanly along its own length (1×), width (2×), and height (3×) without twisting any corner.',
    watchFor:
      'Orbit around the colored lines: you can see they meet like the clean perpendicular corner of a box.',
  },
  q9j: {
    plainTitle: 'A triple shear — only ONE single line refuses to tilt in all of 3D',
    inPlainEnglish:
      'This is the classic "Jordan block": every entry on the diagonal is 1, yet those two 1s just above the diagonal create a chain-reaction lean. Only the x-axis ([1, 0, 0]) stays locked — every other arrow in 3D slides sideways!',
    analogy:
      'Think of a 3D stack of jelly layers all sliding sideways over each other at once — only a straight pin pointing purely sideways stays aligned.',
    watchFor:
      'Only a single gold track appears along the x-axis; watch white v get shoved sideways instead of staying on its gray line.',
  },
  q9k: {
    plainTitle: 'Three real stretch tracks (with a tiny typo in the PDF key)',
    inPlainEnglish:
      'For the exact numbers printed in the worksheet, this matrix has three separate real directions that stay locked on their lines: one doubles cleanly (2×), one jumps way out (~5.30×), and one stretches moderately (~1.70×).',
    analogy:
      'Three separate tracks running out of the origin — each arrow slides purely along its own rail with zero sideways wobble.',
    watchFor:
      'Check the golden note in the Matrix card: the printed PDF answer key lists 2, 2, 5 due to a worksheet typo, while this app computes the exact math for the printed numbers.',
  },
};

export function getSimpleGuide(args: {
  mode: TopicMode;
  preset?: PresetDefinition;
  paramValues?: Record<string, number>;
  echelon: EchelonResult | null;
  transform: TransformResult | null;
  eigen: EigenResult | null;
}): SimpleProblemGuide {
  const { mode, preset, paramValues, echelon, transform, eigen } = args;

  // Dynamic live guides for parametric presets so the story reacts as you drag sliders!
  if (preset?.id === 'q7' && echelon) {
    const lam = paramValues?.lambda ?? 3;
    const hasLine = echelon.nullity >= 1;
    return {
      plainTitle: hasLine
        ? `At λ = ${fmt(lam, 2)}, the sheets unlock a whole glowing line of answers!`
        : `At λ = ${fmt(lam, 2)}, only the center point (0, 0, 0) works`,
      inPlainEnglish: hasLine
        ? `Magic match! Turning the dial to λ = ${fmt(lam, 2)} made the three sheets line up along the same crease, so there are infinitely many solutions along the gold line (not just zero).`
        : `At λ = ${fmt(lam, 2)}, all three sheets slice across each other at different angles, trapping the only answer strictly at (0, 0, 0). Try λ = 3 or λ = −0.2!`,
      analogy: 'Like rotating three slats on a window blind until they all line up parallel and open a straight beam of light.',
      watchFor: hasLine
        ? 'Look for the glowing gold line running straight through the center — every single spot on it solves all three equations.'
        : 'Only a tiny gold dot sits at (0, 0, 0). Tap the quick chip "λ = 3 (Inf)" or "λ = -1/5 (Inf)" to watch the line suddenly appear!',
    };
  }

  if (preset?.id === 'q8' && echelon) {
    const a = paramValues?.a ?? -1;
    const b = paramValues?.b ?? 6;
    if (!echelon.isConsistent) {
      return {
        plainTitle: `At a = ${fmt(a, 1)}, b = ${fmt(b, 1)}: Impossible gap (0 solutions)`,
        inPlainEnglish: `With a = ${fmt(a, 1)}, two sheets line up parallel in orientation, yet b = ${fmt(b, 1)} slides the middle sheet off by a gap — leaving zero places where all three meet!`,
        analogy: 'Like two train tracks running side by side that never touch: no single point sits on all three sheets.',
        watchFor: 'Notice the gold dot/line disappeared! Tap "b = 6 (Inf)" to slide that sheet right back into place.',
      };
    }
    if (echelon.nullity >= 1) {
      return {
        plainTitle: `At a = ${fmt(a, 1)}, b = ${fmt(b, 1)}: Endless glowing line of answers!`,
        inPlainEnglish: `Everything aligns seamlessly! The equations overlap along one straight crease, giving infinitely many valid answers all along the gold line.`,
        analogy: 'Like pushing a shelf perfectly flush into the exact crease where two walls already meet.',
        watchFor: 'Slide b slightly away from 6 to break the alignment, or slide a away from −1 to snap back to a single unique gold dot.',
      };
    }
    return {
      plainTitle: `At a = ${fmt(a, 1)}, b = ${fmt(b, 1)}: One single exact answer`,
      inPlainEnglish: `Because a ≠ −1, all three sheets angle differently and lock cleanly onto one single spot — regardless of what value b takes!`,
      analogy: 'Like three different walls meeting firmly at one single corner of a room.',
      watchFor: 'Drag b around while a ≠ −1: the single gold dot simply slides to a new corner without ever disappearing.',
    };
  }

  if (preset?.id === 'q9f' && eigen) {
    const alpha = paramValues?.alphaDeg ?? 30;
    const lams = eigen.realEigenpairs.map((p) => fmt(p.eigenvalue, 2));
    return {
      plainTitle: `At α = ${fmt(alpha, 0)}°: Rails stay locked, stretch factors become ${lams.join(' & ')}`,
      inPlainEnglish: `No matter what angle α you pick, the two diagonal tracks ([−1, 1] and [1, 1]) never tilt! Right now one track multiplies arrows by ${lams[0] ?? '?'} and the other by ${lams[1] ?? lams[0] ?? '?'}.`,
      analogy: 'Two straight train tracks bolted onto the floor — turning α only changes the speed (and forward/reverse direction) along each track.',
      watchFor: 'Tap 45° to watch one stretch factor drop completely to 0, then drag toward 90° to see that track flip into reverse!',
    };
  }

  // Known preset with tailored no-math story
  if (preset && PRESET_SIMPLE_GUIDES[preset.id]) {
    return PRESET_SIMPLE_GUIDES[preset.id];
  }

  // Dynamic fallback for Custom Matrix / Vector in any mode
  if (mode === 'transform' && transform) {
    if (transform.rotation.kind === 'singular') {
      return {
        plainTitle: `Your custom matrix squashes 3D space down to ${transform.rank}D`,
        inPlainEnglish: `Because the volume factor (determinant) hit 0, the whole 3D cube collapses onto a ${
          transform.rank === 2 ? 'flat 2D sheet' : transform.rank === 1 ? 'single 1D line' : 'single dot at the center'
        }. Some arrows end up landing on top of each other.`,
        analogy:
          transform.rank === 2
            ? 'Like squashing a cardboard box completely flat like a pancake.'
            : 'Like crushing a box down until it fits inside a single straw.',
        watchFor: 'Hit Replay to watch the solid cyan cube flatten down while your white arrow gets pulled along.',
      };
    }
    if (transform.rotation.kind === 'pure-rotation') {
      return {
        plainTitle: `Your custom matrix is a pure ${fmt(transform.rotation.matrixAngleDeg, 1)}° spin`,
        inPlainEnglish:
          'Every arrow keeps its exact length and every corner stays a right angle. The entire room simply rotates smoothly around the glowing yellow axis line.',
        analogy: 'Like turning a globe around a tilted rod without squeezing or stretching it.',
        watchFor: 'Watch the cyan cube stay the exact same size while the white arrow follows the curved yellow arc.',
      };
    }
    return {
      plainTitle: `Your custom matrix twists & scales space (volume ×${fmt(Math.abs(transform.determinant))})`,
      inPlainEnglish: `The three colored basis arrows show where x, y, and z land, and every other arrow moves along with them. ${
        transform.determinant < 0
          ? 'Because the determinant is negative, space also flips inside-out like a mirror.'
          : 'The cyan box shows how much a unit cube stretches, tilts, or shrinks.'
      }`,
      analogy: 'Like stretching, leaning, and twisting a block of soft rubber — straight lines stay straight, just slanted or resized.',
      watchFor: 'Try dragging the t slider back and forth to compare the before (dashed ghost) and after (solid arrows) positions.',
    };
  }

  if (mode === 'ref' && echelon) {
    const r = echelon.rankA;
    return {
      plainTitle: `Your custom table boils down to ${r} unique row${r === 1 ? '' : 's'}`,
      inPlainEnglish: `Step-by-step cleanup clears out overlapping repeats without losing any real information. Only ${r} genuine direction${r === 1 ? '' : 's'} remain${r === 1 ? 's' : ''} — that count (${r}) is the rank.`,
      analogy: 'Like removing duplicate recipes from a cookbook so you only keep the truly different ones.',
      watchFor: `Watch the shaded cyan shape at the final step: it forms a ${
        r >= 3 ? 'solid 3D space' : r === 2 ? 'flat 2D sheet' : r === 1 ? 'single 1D line' : 'single dot'
      }.`,
    };
  }

  if (mode === 'systems' && echelon) {
    if (!echelon.isConsistent) {
      return {
        plainTitle: 'Your custom equations disagree — no solution exists',
        inPlainEnglish:
          'Cleanup uncovered a contradiction like "0 = nonzero", which means no single point lies on all three colored sheets at the same time.',
        analogy: 'Like asking for a spot that is both on the floor and on the ceiling at the exact same moment.',
        watchFor: 'There is no glowing gold intersection — orbit sideways to spot the gap between the colored sheets.',
      };
    }
    if (echelon.nullity === 0) {
      return {
        plainTitle: 'Your custom equations pinpoint one exact answer',
        inPlainEnglish: 'All colored sheets agree and intersect cleanly at one single glowing gold dot.',
        analogy: 'Like three different clues on a map all crossing at one exact treasure spot.',
        watchFor: 'Click Next through the steps: the sheets tilt simpler and simpler while that exact gold dot stays frozen.',
      };
    }
    return {
      plainTitle: `Your custom equations leave endless answers (${echelon.nullity} free choice${echelon.nullity === 1 ? '' : 's'})`,
      inPlainEnglish:
        'The rules agree with each other, yet at least one rule repeats part of another — leaving an entire glowing line or flat sheet of valid answers.',
      analogy: 'Like telling two friends "meet somewhere along Main Street" — lots of different spots work!',
      watchFor: 'Orbit the view to follow the glowing gold line or sheet shared by every colored plane.',
    };
  }

  if (mode === 'eigen' && eigen) {
    if (eigen.realEigenpairs.length === 0) {
      return {
        plainTitle: 'No straight line stays still — everything twists around',
        inPlainEnglish:
          'Your custom matrix turns every arrow sideways in a swirling or rotating motion, so no real direction stays locked on its own line.',
        analogy: 'Like stirring a cup of coffee: every speck keeps turning, so nothing just slides straight in and out.',
        watchFor: 'Press Replay and watch the white arrow sweep around instead of sliding straight along any track.',
      };
    }
    if (eigen.isDefective) {
      return {
        plainTitle: `A leaning shear — only ${eigen.totalGeometricMultiplicity} direction stays locked`,
        inPlainEnglish:
          'Most arrows get pushed sideways off their tracks, leaving fewer un-tilted directions than dimensions in your matrix.',
        analogy: 'Like leaning a deck of cards sideways: only arrows flat along the slide refuse to tilt.',
        watchFor: 'Compare the white arrow (tilting off its gray path) against the lone colored rail.',
      };
    }
    const lams = eigen.realEigenpairs.map((p) => fmt(p.eigenvalue, 2)).join(', ');
    return {
      plainTitle: `Found special un-tilted lines that scale by ${lams}`,
      inPlainEnglish:
        'While ordinary arrows swing sideways, each glowing colored arrow stays glued strictly on its own line — simply stretching, shrinking, flipping, or collapsing to zero.',
      analogy: 'Like riding straight train tracks during a map stretch: only the track arrows stay pointed the exact same way.',
      watchFor: 'Press Replay and watch the colored arrows slide purely along their rails while the white arrow bends off its gray path.',
    };
  }

  return {
    plainTitle: 'Explore 3D math one visual move at a time',
    inPlainEnglish: 'Pick any topic above and any example from the dropdown to see the exact shape and a simple everyday explanation.',
    analogy: 'Think of matrices as movement rules and vectors as arrows showing where things go.',
    watchFor: 'Drag to look around, scroll or pinch to zoom, and expand the bottom bar to play step by step.',
  };
}

export const PLAIN_GLOSSARY: Record<TopicMode, GlossaryEntry[]> = {
  ref: [
    { term: 'Matrix', meaning: 'A tidy grid (table) of numbers — like a spreadsheet of rules or arrow coordinates.' },
    { term: 'Row Vector', meaning: 'One horizontal line of numbers drawn as an arrow starting from the center (0, 0, 0).' },
    { term: 'Row Operation', meaning: 'A safe cleanup move (swap two rows, multiply a row, or subtract one from another) that never loses real info.' },
    { term: 'Pivot (Staircase Leader)', meaning: 'The first nonzero number on a cleaned-up row — each sits farther right than the one above.' },
    { term: 'Rank', meaning: 'Simply how many genuinely unique rows survive (no copycats): 1 = line, 2 = flat sheet, 3 = full 3D space.' },
    { term: 'REF vs RREF', meaning: 'REF cleans zeros below the staircase; RREF cleans both above and below and turns leaders into 1s.' },
  ],
  transform: [
    { term: 'Vector (Arrow)', meaning: 'An arrow starting at the center (0, 0, 0) pointing to coordinates (x, y, z).' },
    { term: 'Matrix A', meaning: 'A recipe card that moves every arrow in space at once — its columns tell where x, y, and z land.' },
    { term: 'Basis Arrows (î, ĵ, k̂)', meaning: 'The three starter unit arrows pointing 1 step along x (green), y (coral), and z (blue).' },
    { term: 'Determinant (det)', meaning: 'How much a 1×1×1 cube’s volume grows or shrinks. Zero = squashed flat; negative = mirror-flipped!' },
    { term: 'Rotation Axis', meaning: 'The invisible yellow skewer that stays frozen while the rest of space spins around it.' },
    { term: 'Rank', meaning: 'How many dimensions survive afterward: 3 = full cube, 2 = flat sheet, 1 = single line.' },
  ],
  systems: [
    { term: 'Equation / Plane', meaning: 'One rule like a·x + b·y + c·z = d. In 3D, all matching points form one flat colored sheet.' },
    { term: 'Solution', meaning: 'A point (or line/sheet) that touches ALL colored sheets at the exact same time.' },
    { term: 'Consistent / Inconsistent', meaning: 'Consistent = at least one answer exists. Inconsistent = the rules contradict each other (zero answers).' },
    { term: 'Unique vs Infinite', meaning: 'Unique = sheets meet at 1 single dot. Infinite = they share a whole glowing line or flat sheet.' },
    { term: 'Free Variable (t, s)', meaning: 'A dial you can freely slide anywhere along an infinite solution line or sheet.' },
    { term: 'rank(A) vs rank([A|B])', meaning: 'A quick test: if the right-hand numbers add a brand-new row rule ("0 = nonzero"), no answer can exist.' },
  ],
  eigen: [
    { term: 'Eigenvector', meaning: 'A "stubborn" arrow that refuses to tilt off its own line when the matrix moves space.' },
    { term: 'Eigenvalue (λ)', meaning: 'The stretch number telling what happens to that stubborn arrow (2 = double, 0.5 = half, −1 = flip, 0 = crush to zero).' },
    { term: 'Eigenspan Line', meaning: 'The colored railway track that an eigenvector slides straight along.' },
    { term: 'Test Vector (v)', meaning: 'An ordinary white arrow for comparison — watch it bend sideways off its gray line!' },
    { term: 'Defective Matrix', meaning: 'A leaning/shearing matrix that has fewer stubborn lines than dimensions (some got folded sideways).' },
    { term: 'Complex Eigenvalues', meaning: 'Code for "pure spinning/spiraling" — no real straight line stays locked without turning.' },
  ],
};
