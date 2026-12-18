# Linear Algebra 3D Studio — Design Spec

## Intent
An interactive 3D linear algebra learning website inspired by 3Blue1Brown's visual language (pure black 3D canvas, color-coded axes green `x`, coral `y`, sky-blue `z`, ground grid, projection box, and matching colored math notation), built around a **Split Stage** layout (interactive 3D canvas left, live matrix editor and step-by-step calculation inspector right) and integrated with **Ramaiah University MTF101B Tutorial 6 (Matrix Algebra)** problems Q1–Q9.

## Visual & Layout Architecture
- **Split Stage Grid:** Responsive CSS Grid (`1.55fr` 3D canvas stage on left, `minmax(360px, 1fr)` math & calculation inspector on right; stacks cleanly on mobile/narrow screens).
- **3Blue1Brown Aesthetic:** Deep black `#000000` canvas, subtle `#0a0d14` / `#111622` studio panels, crisp `#4ade80` (x / i-hat), `#f87171` (y / j-hat), `#60a5fa` (z / k-hat), `#facc15` (eigenvectors / rotation axis / pivots), and KaTeX-rendered exact math.
- **Coordinate System Mapping:** Right-handed math `(x, y, z)` with `z` pointing **up** (matching textbook & 3Blue1Brown 3D graphs, mapped to Three.js `(x, z, -y)` cleanly in one helper so `x` comes forward-left, `y` goes forward-right, and `z` points vertically up).

## Four Modes + Tutorial 6 Presets
1. **Row Echelon & Rank (`ref`):**
   - Exact rational arithmetic (`Fraction`) for REF & RREF (`Q1a–f`, `Q2a–e`, plus custom matrices).
   - Stepper (`Prev`, `Next`, `Play`, `Reset`) animating row operations and highlighting pivots.
   - 3D visualization: row vectors / planes simplifying + column-space span shading (3D volume, 2D plane, 1D line, or 0D origin) showing why `rank = # pivots = dimension`.
   - 4-column / 4×4 handling: exact 4D algebraic steps on the right; clear 3D projection slice (`x1, x2, x3`) on the left with a transparent badge explaining the projection.
2. **Matrix Transformation (`transform`):**
   - `2×2` (in `z=0` plane) and `3×3` matrices + custom test vector `v`.
   - Smooth `t = 0 → 1` interpolation of basis vectors `i', j', k'`, translucent unit cube, test vector `v`, and 3D projection box.
   - **Rotation Axis & Angle Analysis:** Polar decomposition / orthogonal axis-angle extraction (`u`, angle `θ`, rotation arc ring around `u`, and whether pure rotation, reflection, shear, or stretch) + full color-coded `A·v = x·i' + y·j' + z·k'` calculation.
3. **Systems & Consistency (`systems`):**
   - `Q3a–d` (homogeneous `Ax = 0`), `Q4a–d` (consistency), `Q5` (Kirchhoff DC circuit `I1, I2, I3`), `Q6` (framework tensions `T1, T2, T3`), `Q7` (parameter `λ` slider), `Q8` (parameters `a, b` sliders).
   - Plots each equation as a translucent colored 3D plane, highlights intersection point / solution line / solution plane, and updates `rank(A)` vs `rank([A|B])` live.
4. **Eigenvalues & Eigenvectors (`eigen`):**
   - `Q9a–k` (all `2×2` and `3×3` problems, including `α` slider for `Q9f` and defective/repeated cases `Q9e`, `Q9j`, `Q9k`).
   - Plots invariant eigenvector span lines (`λv`), animates test vectors swinging off their spans while eigenvectors stay locked and scale by `λ`, and shows characteristic polynomial `det(A - λI) = 0` + nullspace steps.
