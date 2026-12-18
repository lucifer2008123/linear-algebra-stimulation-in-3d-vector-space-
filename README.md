<div align="center">

# Linear Algebra 3D

**Interactive 3D vector space & matrix algebra visualizer — from Row Echelon Form to Eigenvalues.**

Explore matrix transformations, rotation axes, exact rational Gaussian elimination, linear system consistency, and eigenspaces in a pure-black smoked-glass WebGL workspace powered by **Three.js**, **TypeScript**, and **KaTeX**.

<br />

[![Live Demo](https://img.shields.io/badge/Live%20Demo-linear--algebra--3d.vercel.app-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://linear-algebra-3d.vercel.app)
[![License: MIT](https://img.shields.io/badge/License-MIT-1f2937?style=for-the-badge)](./LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Three.js](https://img.shields.io/badge/Three.js-0.170-111111?style=for-the-badge&logo=threedotjs&logoColor=white)](https://threejs.org/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Vitest](https://img.shields.io/badge/Tests-32%20passing-16a34a?style=for-the-badge&logo=vitest&logoColor=white)](./tests)

<br />

[**Launch App**](https://linear-algebra-3d.vercel.app) &nbsp;·&nbsp; [**Tutorial 6 PDF**](./docs/Tutorial_6.pdf) &nbsp;·&nbsp; [**Gallery**](#gallery) &nbsp;·&nbsp; [**Quick Start**](#quick-start) &nbsp;·&nbsp; [**Report an Issue**](https://github.com/lucifer2008123/linear-algebra-stimulation-in-3d-vector-space-/issues)

<br />

<img src="./docs/screenshots/hero-inspector.png" alt="Linear Algebra 3D — Split-stage 3D rotation visualizer with KaTeX Math Inspector and playback bar" width="100%" />

</div>

---

## Why This Exists

Linear algebra textbooks show static grids of numbers. This app puts every matrix operation into a right-handed 3D vector space (`z` up) with **step-by-step exact calculations**, **plain-English intuition guides**, and interactive camera controls — so you can see *why* rank drops to a plane, *how* a matrix rotates a vector around a hidden Euler axis, and *where* eigenvectors refuse to leave their span.

All **41 built-in presets** cover 3D geometric transforms, custom matrices, and the complete **Tutorial 6 (Matrix Algebra)** worksheet ([`docs/Tutorial_6.pdf`](./docs/Tutorial_6.pdf)).

---

## Gallery

<table>
  <tr>
    <td width="50%" align="center">
      <img src="./docs/screenshots/minimal-canvas.png" alt="Clean collapsed landing view showing pure black glass UI and solid 3D axes" width="100%" />
      <br />
      <strong>Clean Collapsed Landing View</strong><br />
      <sub>Everything starts tucked away so the 3D vector space takes center stage.</sub>
    </td>
    <td width="50%" align="center">
      <img src="./docs/screenshots/pure-rotation-z.png" alt="Pure rotation of 60 degrees around the Z axis with gold rotation axis and arc" width="100%" />
      <br />
      <strong>Rotation Axis &amp; Angle</strong><br />
      <sub>Pure 60° rotation around <code>z</code> with Higham polar decomposition (<code>A = R·S</code>) and arc indicator.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="./docs/screenshots/row-echelon-planes.png" alt="Row Echelon Q1(a) showing three intersecting planes, row vectors, and cyan rank-2 span" width="100%" />
      <br />
      <strong>Row Echelon &amp; Rank</strong><br />
      <sub>Exact rational REF/RREF steps on <code>Q1(a)</code> with intersecting row planes and geometric span.</sub>
    </td>
    <td width="50%" align="center">
      <img src="./docs/screenshots/eigenvalues.png" alt="Eigenvalues Q9(h) showing distinct lambda equals 0, 1, and 2 eigenspan lines" width="100%" />
      <br />
      <strong>Eigenvalues &amp; Eigenspaces</strong><br />
      <sub>Color-coded eigenspan lines for <code>Q9(h)</code> (<code>λ = 2, 1, 0</code>) alongside transformed vector <code>Av</code>.</sub>
    </td>
  </tr>
</table>

---

## Key Features

- **Row Echelon Form & Rank** — Exact `BigInt` rational arithmetic (zero floating-point drift) for step-by-step REF & RREF, pivot tracking, rank/nullity summaries, row-vector arrows, and translucent row planes.
- **Matrix Transformations** — Live `t = 0 → 1` animation of basis vectors (`i'`, `j'`, `k'`), unit cube / parallelepiped determinant volume, coordinate projection box, Higham polar decomposition (`A = R·S`), Euler axis-angle readout, and vector swing arcs (`v × Av`).
- **Linear Systems & Consistency** — Visualizes `rank(A)` vs `rank([A|B])` for homogeneous, inconsistent, unique, and parametric solutions, with interactive sliders for **Q7 (`λ`)** and **Q8 (`a, b`)**.
- **Eigenvalues & Eigenvectors** — Exact 2×2 quadratic and 3×3 cubic solver (Vieta/Cardano), complex conjugate pair reporting, defective matrix detection, eigenspan lines, and a live **`α`** slider for **Q9(f)**.
- **Built-in Learning UI** — Pure `#000000` smoked-glass interface with collapsible panels, curved glass preset popover, custom SVG icons, KaTeX-rendered math steps, and plain-English **Guide & Intuition** tabs.
- **Flicker-Free 3D Rendering** — Coordinate axes and rotation/eigen lines are rendered as solid/translucent cylinders with explicit depth layering and zero grid Z-fighting on diagonal orbits.

---

## Tutorial 6 Reference (`MTF101B`)

The included problem set ([**`docs/Tutorial_6.pdf`**](./docs/Tutorial_6.pdf), 5 pages) is from **Ramaiah University of Applied Sciences** — *Faculty of Natural Sciences, Dept. of Mathematics & Statistics* (`B. Tech.`, `1/2026`, *Engineering Mathematics - 1: Matrix Algebra*).

| Questions | Tab | Topic | Highlights |
| --- | --- | --- | --- |
| **Q1(a)–(f)** | `Row Echelon` | Rank via Row Echelon Form (REF) | 3×3, 3×4, and 4×4 exact step playback |
| **Q2(a)–(e)** | `Row Echelon` | Rank via Reduced Row Echelon Form (RREF) | Full Gauss–Jordan back-substitution |
| **Q3(a)–(d)** | `Systems` | Homogeneous systems (`Ax = 0`) | Unique trivial & parametric nullspace solutions |
| **Q4(a)–(d)** | `Systems` | Consistency & solution classification | Inconsistent, unique, and infinite cases |
| **Q5 – Q6** | `Systems` | Applied engineering systems | Kirchhoff loop currents (`mA`) & truss tensions |
| **Q7 – Q8** | `Systems` | Parametric consistency | Live sliders for **`λ`** (Q7) and **`a, b`** (Q8) |
| **Q9(a)–(k)** | `Eigen` | Eigenvalues & eigenvectors | 2×2 & 3×3, repeated/defective, live **`α`** slider on Q9(f) |

> **Worksheet Discrepancies Documented in Code**
>
> - **Q3(d)**: The printed equation 1 reads `x₁ − 2x₂ + x₃ = 0`, whereas the PDF's answer key matches `+2x₂`. The preset uses `+2x₂` (change cell `[0][1]` to `-2` to inspect the literal printed equation).
> - **Q9(k)**: For the printed matrix `[[3, -1, 1], [2, 0, 2], [-1, -1, 6]]`, the true eigenvalues are `2` and `(7 ± √13)/2 ≈ 5.303, 1.697` rather than `2, 2, 5` in the PDF key. The preset keeps the printed matrix and notes this in the UI.

---

## Quick Start

Requires **Node.js 18+**.

```bash
git clone https://github.com/lucifer2008123/linear-algebra-stimulation-in-3d-vector-space-.git
cd linear-algebra-stimulation-in-3d-vector-space-
npm install
npm run dev
```

Open the local URL printed by Vite (default `http://localhost:5173`).

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm test` | Run the Vitest unit & preset invariant suite (32 tests) |
| `npm run build` | Type-check (`tsc --noEmit`) and build production assets to `dist/` |
| `npm run preview` | Serve the production `dist/` build locally |

---

## Tech Stack & Structure

| Layer | Technology |
| --- | --- |
| 3D Rendering | Three.js `0.170` + `OrbitControls` |
| Math Typesetting | KaTeX `0.16` |
| Language & Build | TypeScript `5.7` + Vite `6` |
| Testing | Vitest `2.1` |

```text
.
├── docs/
│   ├── Tutorial_6.pdf       # Original MTF101B Tutorial 6 problem sheet
│   ├── design.md            # Design notes
│   └── screenshots/         # README gallery captures
├── src/
│   ├── math/
│   │   ├── fraction.ts      # Exact BigInt rational arithmetic
│   │   ├── echelon.ts       # REF/RREF solver, pivots, rank & nullspace
│   │   ├── transform.ts     # Polar decomposition & axis-angle analysis
│   │   ├── eigen.ts         # 2×2 & 3×3 eigenvalue/eigenvector solver
│   │   ├── presets.ts       # 41 presets (transforms, custom, Tutorial 6)
│   │   └── explanations.ts  # Context-aware guides & step captions
│   ├── scene/
│   │   ├── vectorScene.ts   # Three.js renderer, solid axes & depth layers
│   │   └── sceneBuilder.ts  # Mode-specific 3D scene builders
│   ├── ui/
│   │   ├── icons.ts         # Custom inline SVG icon set
│   │   └── katexRender.ts   # Color-coded KaTeX helpers
│   ├── main.ts              # App state, playback & DOM orchestration
│   └── style.css            # Pure-black smoked-glass styling
├── tests/
│   ├── math.test.ts         # Tutorial 6 & transform solver tests
│   └── edge-cases.test.ts   # All-preset smoke & invariant audit
├── index.html
├── tsconfig.json
└── vite.config.ts
```

---

## Deployment

This repository is automatically deployed to **Vercel** from `main`:

- **Production URL**: [https://linear-algebra-3d.vercel.app](https://linear-algebra-3d.vercel.app)
- **Framework Preset**: Vite
- **Install / Build / Output**: `npm install` · `npm run build` · `dist`

You can also deploy it unchanged on **Netlify** or **Cloudflare Pages** with the same build command and output directory.

---

## Contributing

Contributions, bug reports, and additional tutorial presets are welcome! Feel free to open an [issue](https://github.com/lucifer2008123/linear-algebra-stimulation-in-3d-vector-space-/issues) or submit a pull request. Before opening a PR, please make sure both checks pass:

```bash
npm test && npm run build
```

## License

Licensed under the [MIT License](./LICENSE) — Copyright © 2026 K S Rohit Bharadwaj.
