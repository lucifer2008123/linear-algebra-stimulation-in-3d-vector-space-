# Linear Algebra 3D

Interactive 3D linear algebra visualizer built with **Three.js**, **TypeScript**, **Vite**, and **KaTeX**. Covers Row Echelon Form (REF/RREF), Rank, Linear Systems, Matrix Transformations, and Eigenvalues/Eigenvectors — including presets for Ramaiah University MTF101B **Tutorial 6 (Matrix Algebra)** (Q1–Q9) with interactive parameter sliders and custom matrices.

## Features

- **Row Echelon & Rank**: Exact `BigInt` rational REF/RREF step-by-step elimination, pivot tracking, rank/nullity summary, and row-plane geometry.
- **Matrix Transformations**: Animated 3D basis transforms, Higham polar decomposition (`A = R·S`), Euler rotation axis & angle, vector swing arcs, unit cube / parallelepiped determinant volume, and coordinate projection boxes.
- **Linear Systems**: Consistency checks (`rank(A)` vs `rank([A|B])`), particular solutions, nullspace basis, and parametric sliders (Q7 `λ`, Q8 `a, b`).
- **Eigenvalues & Eigenvectors**: Exact 2×2 quadratic and 3×3 cubic solver (including complex pairs and defective detection), eigenspan lines, and parametric Q9(f) `α`.
- **Clean Glass UI**: Pure `#000000` canvas with collapsible smoked-glass panels, curved preset popover, plain-English guides, and KaTeX-rendered calculations.

## Local Development

```bash
npm install
npm run dev
```

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite dev server |
| `npm test` | Run Vitest unit & edge-case suite |
| `npm run build` | Type-check (`tsc --noEmit`) and build to `dist/` |
| `npm run preview` | Preview production build locally |

## Deployment (Vercel / Netlify / Cloudflare Pages)

Connect this GitHub repository with:

- **Framework Preset**: Vite
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Install Command**: `npm install`
