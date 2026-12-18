import katex from 'katex';

export function renderLatex(tex: string, displayMode = false): string {
  return katex.renderToString(tex, {
    displayMode,
    throwOnError: false,
    strict: false,
  });
}

export function fmtNum(x: number, digits = 2): string {
  const clean = Math.abs(x) < 1e-6 ? 0 : x;
  if (Math.abs(clean - Math.round(clean)) < 1e-4) return String(Math.round(clean));
  return clean.toFixed(digits).replace(/\.?0+$/, '');
}

export function coloredVec3Latex(v: [number, number, number], digits = 2): string {
  return `\\begin{bmatrix} \\color{#4ade80}{${fmtNum(v[0], digits)}} \\\\ \\color{#f87171}{${fmtNum(v[1], digits)}} \\\\ \\color{#60a5fa}{${fmtNum(v[2], digits)}} \\end{bmatrix}`;
}

export function coloredVec2Latex(v: [number, number], digits = 2): string {
  return `\\begin{bmatrix} \\color{#4ade80}{${fmtNum(v[0], digits)}} \\\\ \\color{#f87171}{${fmtNum(v[1], digits)}} \\end{bmatrix}`;
}

export function coloredMatLatex(m: number[][], digits = 2): string {
  const colColors = ['#4ade80', '#f87171', '#60a5fa', '#e2e8f0'];
  const rows = m
    .map((row) =>
      row
        .map((val, c) => `\\color{${colColors[c] ?? '#e2e8f0'}}{${fmtNum(val, digits)}}`)
        .join(' & ')
    )
    .join(' \\\\ ');
  return `\\begin{bmatrix} ${rows} \\end{bmatrix}`;
}
