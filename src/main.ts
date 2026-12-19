import 'katex/dist/katex.min.css';
import './style.css';

import { buildExplanation } from './math/explanations';
import { computeEchelon, type EchelonResult } from './math/echelon';
import { solveEigen, type EigenResult } from './math/eigen';
import { Fraction, matrixFromNumbers, matrixToLatex } from './math/fraction';
import { PRESETS, type PresetDefinition, type TopicMode } from './math/presets';
import { analyzeTransform, type TransformResult, type Vec3 } from './math/transform';
import {
  buildEigenScene,
  buildRefScene,
  buildSystemsScene,
  buildTransformScene,
  type SceneToggles,
} from './scene/sceneBuilder';
import { VectorScene } from './scene/vectorScene';
import { ICONS } from './ui/icons';
import {
  coloredMatLatex,
  coloredVec2Latex,
  coloredVec3Latex,
  fmtNum,
  renderLatex,
} from './ui/katexRender';

interface AppState {
  mode: TopicMode;
  presetId: string;
  matrix: number[][];
  isAugmented: boolean;
  echelonKind: 'ref' | 'rref';
  testVector: Vec3;
  paramValues: Record<string, number>;
  t: number;
  stepIndex: number;
  isPlaying: boolean;
  toggles: SceneToggles;
}

const MODE_LABELS: Array<{ id: TopicMode; label: string; icon: string; defaultPresetId: string }> = [
  { id: 'ref', label: 'Row Echelon', icon: ICONS.echelon, defaultPresetId: 'q1a' },
  { id: 'transform', label: 'Transform', icon: ICONS.transform, defaultPresetId: 'tx-rot-diag' },
  { id: 'systems', label: 'Systems', icon: ICONS.systems, defaultPresetId: 'q4b' },
  { id: 'eigen', label: 'Eigen', icon: ICONS.eigen, defaultPresetId: 'q9h' },
];

function cloneNumMat(m: number[][]): number[][] {
  return m.map((r) => r.slice());
}

function getPreset(id: string): PresetDefinition | undefined {
  return PRESETS.find((p) => p.id === id);
}

function initialParamsFor(preset: PresetDefinition): Record<string, number> {
  const out: Record<string, number> = {};
  for (const p of preset.params ?? []) {
    out[p.key] = p.defaultValue;
  }
  return out;
}

const defaultPreset = getPreset('tx-rot-diag')!;

const state: AppState = {
  mode: 'transform',
  presetId: defaultPreset.id,
  matrix: cloneNumMat(defaultPreset.matrix),
  isAugmented: false,
  echelonKind: 'ref',
  testVector: (defaultPreset.testVector?.slice(0, 3) as Vec3) ?? [2, 1, 3],
  paramValues: initialParamsFor(defaultPreset),
  t: 1,
  stepIndex: 0,
  isPlaying: false,
  toggles: {
    showCube: true,
    showProjBox: true,
    showRotationAxis: true,
    showPlanes: true,
  },
};

const appRoot = document.getElementById('app')!;
appRoot.innerHTML = `
  <div class="app-shell">
    <header class="top-bar">
      <div class="brand">
        ${ICONS.brandAxes}
        <h1>Linear Algebra 3D</h1>
      </div>
      <div class="mode-tabs" role="tablist" aria-label="Linear algebra topics">
        ${MODE_LABELS.map(
          (m) => `
          <button
            type="button"
            class="mode-tab"
            role="tab"
            data-mode="${m.id}"
            aria-selected="${m.id === state.mode ? 'true' : 'false'}"
          >${m.icon}<span>${m.label}</span></button>`
        ).join('')}
      </div>
      <div class="header-actions">
        <button
          type="button"
          id="preset-trigger"
          class="preset-trigger"
          popovertarget="preset-popover"
          aria-expanded="false"
          aria-label="Select problem or custom matrix"
        >
          <span class="preset-trigger-label" id="preset-trigger-label"></span>
          ${ICONS.chevronDown}
        </button>
        <div id="preset-popover" popover="auto" class="preset-popover" aria-label="Problem presets"></div>
        <button
          type="button"
          class="dashboard-toggle-btn"
          id="toggle-dashboard-btn"
          aria-expanded="false"
          aria-label="Show panel"
          title="Show panel"
        >${ICONS.panelOpen}</button>
      </div>
    </header>

    <main class="workspace is-inspector-hidden" id="workspace">
      <section class="stage-pane" aria-label="3D Vector Space">
        <div class="canvas-host" id="canvas-host">
          <div class="stage-hud-top">
            <div class="hud-math-badge" id="hud-math-badge"></div>
            <div class="hud-toggles" id="hud-toggles"></div>
          </div>
          <div class="stage-hud-bottom" id="stage-hud-bottom" hidden>
            <div class="stage-info-drawer">
              <div class="stage-narrator" id="stage-narrator" aria-live="polite"></div>
              <div class="stage-legend" id="stage-legend"></div>
            </div>
          </div>
        </div>
        <div class="transport-bar is-collapsed" id="transport-bar"></div>
      </section>

      <aside class="inspector-pane" id="inspector-pane" aria-label="Matrix Editor, Intuition Guide, and Step-by-Step Calculation" hidden>
        <div class="panel-card" id="editor-card"></div>
        <div class="inspector-subtabs" role="tablist" aria-label="Inspector sections">
          <button type="button" class="subtab-btn" role="tab" id="subtab-calc" data-subtab="calc" aria-selected="true">Calculation</button>
          <button type="button" class="subtab-btn" role="tab" id="subtab-guide" data-subtab="guide" aria-selected="false">Simple Guide</button>
        </div>
        <div class="panel-card inspector-subpanel" id="calc-card" role="tabpanel" aria-labelledby="subtab-calc"></div>
        <div class="panel-card panel-card-guide inspector-subpanel" id="guide-card" role="tabpanel" aria-labelledby="subtab-guide" hidden></div>
      </aside>
    </main>
  </div>
`;

const canvasHost = document.getElementById('canvas-host')!;
const vectorScene = new VectorScene(canvasHost);

const workspaceEl = document.getElementById('workspace')!;
const inspectorPane = document.getElementById('inspector-pane')!;
const toggleDashboardBtn = document.getElementById('toggle-dashboard-btn') as HTMLButtonElement;
const presetTrigger = document.getElementById('preset-trigger') as HTMLButtonElement;
const presetTriggerLabel = document.getElementById('preset-trigger-label')!;
const presetPopover = document.getElementById('preset-popover') as HTMLElement;
const hudMathBadge = document.getElementById('hud-math-badge')!;
const hudToggles = document.getElementById('hud-toggles')!;
const stageHudBottom = document.getElementById('stage-hud-bottom')!;
const stageNarrator = document.getElementById('stage-narrator')!;
const stageLegend = document.getElementById('stage-legend')!;
const transportBar = document.getElementById('transport-bar')!;
const editorCard = document.getElementById('editor-card')!;
const guideCard = document.getElementById('guide-card')!;
const calcCard = document.getElementById('calc-card')!;
const subtabCalcBtn = document.getElementById('subtab-calc') as HTMLButtonElement;
const subtabGuideBtn = document.getElementById('subtab-guide') as HTMLButtonElement;
const modeTabButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.mode-tab'));

let guideGlossaryOpen = false;
let guideControlsOpen = false;
let guideDeepDiveOpen = false;
let isDashboardVisible = false;
let activeSubtab: 'calc' | 'guide' = 'calc';
let isStageInfoOpen = false;
let isTransportCollapsed = true;

function setStageInfoOpen(open: boolean): void {
  isStageInfoOpen = open;
  stageHudBottom.hidden = !open || isTransportCollapsed;
}

function setTransportCollapsed(collapsed: boolean): void {
  isTransportCollapsed = collapsed;
  transportBar.classList.toggle('is-collapsed', collapsed);
  stageHudBottom.hidden = collapsed || !isStageInfoOpen;
  syncTransportUI();
}

function setDashboardVisible(visible: boolean): void {
  isDashboardVisible = visible;
  workspaceEl.classList.toggle('is-inspector-hidden', !visible);
  inspectorPane.hidden = !visible;
  toggleDashboardBtn.setAttribute('aria-expanded', visible ? 'true' : 'false');
  const label = visible ? 'Hide panel' : 'Show panel';
  toggleDashboardBtn.setAttribute('aria-label', label);
  toggleDashboardBtn.setAttribute('title', label);
  toggleDashboardBtn.innerHTML = visible ? ICONS.panelClose : ICONS.panelOpen;
  if (visible && window.innerWidth <= 1020) {
    requestAnimationFrame(() => {
      inspectorPane.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }
}

function setActiveSubtab(tab: 'calc' | 'guide'): void {
  activeSubtab = tab;
  subtabCalcBtn.setAttribute('aria-selected', tab === 'calc' ? 'true' : 'false');
  subtabGuideBtn.setAttribute('aria-selected', tab === 'guide' ? 'true' : 'false');
  calcCard.hidden = tab !== 'calc';
  guideCard.hidden = tab !== 'guide';
}

let cachedEchelon: EchelonResult | null = null;
let cachedTransform: TransformResult | null = null;
let cachedEigen: EigenResult | null = null;
let animRafId = 0;
let lastAnimTime = 0;
let stepIntervalId = 0;

function stopPlayback(): void {
  state.isPlaying = false;
  if (animRafId) {
    cancelAnimationFrame(animRafId);
    animRafId = 0;
  }
  if (stepIntervalId) {
    window.clearInterval(stepIntervalId);
    stepIntervalId = 0;
  }
}

function updateTransportProgressOnly(): void {
  const scrubber = document.getElementById('t-scrubber') as HTMLInputElement | null;
  if (scrubber) scrubber.value = String(state.t);
  const pill = transportBar.querySelector('.mono-pill');
  if (pill) pill.textContent = `t = ${state.t.toFixed(2)}`;
}

function startPlayback(): void {
  stopPlayback();
  state.isPlaying = true;
  if (state.mode === 'transform' || state.mode === 'eigen') {
    if (state.t >= 0.999) state.t = 0;
    lastAnimTime = performance.now();
    const tick = (now: number) => {
      if (!state.isPlaying) return;
      const dt = Math.min(0.05, (now - lastAnimTime) / 1000);
      lastAnimTime = now;
      state.t = Math.min(1, state.t + dt * 0.45);
      updateSceneOnly();
      updateStageNarratorOnly();
      updateTransportProgressOnly();
      if (state.t >= 1) {
        stopPlayback();
        syncTransportUI();
        return;
      }
      animRafId = requestAnimationFrame(tick);
    };
    animRafId = requestAnimationFrame(tick);
  } else {
    const total = cachedEchelon?.steps.length ?? 1;
    if (state.stepIndex >= total - 1) state.stepIndex = 0;
    stepIntervalId = window.setInterval(() => {
      const maxIdx = (cachedEchelon?.steps.length ?? 1) - 1;
      if (state.stepIndex >= maxIdx) {
        stopPlayback();
        syncTransportUI();
        return;
      }
      state.stepIndex++;
      renderCalculationsAndScene();
    }, 1150);
  }
  syncTransportUI();
}

function syncPresetSelection(): void {
  const activePreset = getPreset(state.presetId);
  presetTriggerLabel.textContent = activePreset ? activePreset.title : 'Custom Matrix / Vector';
  presetPopover.querySelectorAll<HTMLButtonElement>('[data-preset-id]').forEach((btn) => {
    btn.classList.toggle('is-selected', btn.dataset.presetId === state.presetId);
  });
}

function populatePresetDropdown(): void {
  const modePresets = PRESETS.filter((p) => p.mode === state.mode);
  const groups = new Map<string, PresetDefinition[]>();
  for (const p of modePresets) {
    if (!groups.has(p.group)) groups.set(p.group, []);
    groups.get(p.group)!.push(p);
  }

  let html = '';
  for (const [groupName, items] of groups) {
    html += `<div class="preset-group-heading">${groupName}</div>`;
    for (const item of items) {
      html += `
        <button type="button" class="preset-option-btn" data-preset-id="${item.id}">
          <span>${item.title}</span>
          ${ICONS.check}
        </button>`;
    }
  }
  html += `<div class="preset-group-heading">Custom</div>
    <button type="button" class="preset-option-btn" data-preset-id="custom">
      <span>Custom Matrix / Vector</span>
      ${ICONS.check}
    </button>`;
  presetPopover.innerHTML = html;

  presetPopover.querySelectorAll<HTMLButtonElement>('[data-preset-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.presetId!;
      presetPopover.hidePopover?.();
      applyPreset(id);
    });
  });

  syncPresetSelection();
}

function applyPreset(id: string): void {
  stopPlayback();
  if (id === 'custom') {
    state.presetId = 'custom';
    syncPresetSelection();
    renderAll();
    return;
  }
  const preset = getPreset(id);
  if (!preset) return;
  state.mode = preset.mode;
  state.presetId = preset.id;
  state.paramValues = initialParamsFor(preset);
  state.matrix = cloneNumMat(preset.buildMatrix ? preset.buildMatrix(state.paramValues) : preset.matrix);
  state.isAugmented = Boolean(preset.isAugmented);
  state.echelonKind = preset.echelonKind ?? (preset.mode === 'systems' ? 'rref' : 'ref');
  if (preset.testVector) {
    state.testVector = [preset.testVector[0] ?? 2, preset.testVector[1] ?? 1, preset.testVector[2] ?? 3];
  }
  state.t = 1;
  state.stepIndex = 0;

  syncTabSelection();
  populatePresetDropdown();
  renderAll();
  vectorScene.resetCamera();
}

function switchMode(mode: TopicMode): void {
  stopPlayback();
  state.mode = mode;
  const meta = MODE_LABELS.find((m) => m.id === mode)!;
  applyPreset(meta.defaultPresetId);
}

function syncTabSelection(): void {
  for (const btn of modeTabButtons) {
    const selected = btn.dataset.mode === state.mode;
    btn.setAttribute('aria-selected', selected ? 'true' : 'false');
  }
}

function computeAllMath(): void {
  if (state.mode === 'ref' || state.mode === 'systems') {
    cachedEchelon = computeEchelon(matrixFromNumbers(state.matrix), {
      mode: state.echelonKind,
      isAugmented: state.isAugmented,
      normalizePivotsInRef: true,
    });
    state.stepIndex = Math.max(0, Math.min(state.stepIndex, cachedEchelon.steps.length - 1));
    cachedTransform = null;
    cachedEigen = null;
  } else if (state.mode === 'transform') {
    cachedTransform = analyzeTransform(state.matrix, state.testVector);
    cachedEchelon = null;
    cachedEigen = null;
  } else {
    cachedEigen = solveEigen(state.matrix);
    cachedTransform = analyzeTransform(state.matrix, state.testVector);
    cachedEchelon = null;
  }
}

function updateSceneOnly(): void {
  if (state.mode === 'transform' && cachedTransform) {
    vectorScene.renderSpec(buildTransformScene(cachedTransform, state.t, state.toggles));
  } else if (state.mode === 'eigen' && cachedEigen) {
    vectorScene.renderSpec(buildEigenScene(state.matrix, state.testVector, cachedEigen, state.t, state.toggles));
  } else if (state.mode === 'ref' && cachedEchelon) {
    vectorScene.renderSpec(buildRefScene(cachedEchelon, state.stepIndex, state.toggles));
  } else if (state.mode === 'systems' && cachedEchelon) {
    vectorScene.renderSpec(buildSystemsScene(cachedEchelon, state.stepIndex, state.toggles));
  }
}

function renderHudAndLegend(): void {
  // Math overlay badge on 3D canvas (mirrors color-coded 3b1b vector badge)
  if (state.mode === 'transform' && cachedTransform) {
    const tx = cachedTransform;
    const matTex =
      tx.dimension === 2
        ? coloredMatLatex([
            [tx.matrix3[0][0], tx.matrix3[0][1]],
            [tx.matrix3[1][0], tx.matrix3[1][1]],
          ])
        : coloredMatLatex(tx.matrix3.map((r) => [...r]));
    const vTex =
      tx.dimension === 2
        ? coloredVec2Latex([tx.v[0], tx.v[1]])
        : coloredVec3Latex(tx.v);
    const avTex =
      tx.dimension === 2
        ? coloredVec2Latex([tx.transformedV[0], tx.transformedV[1]])
        : coloredVec3Latex(tx.transformedV);
    hudMathBadge.innerHTML = renderLatex(`A\\vec{v} = ${matTex}${vTex} = ${avTex}`);
  } else if (state.mode === 'eigen' && cachedEigen) {
    const lams = cachedEigen.realEigenpairs.map((p) => fmtNum(p.eigenvalue, 3)).join(', ');
    const summary = lams ? `\\lambda = ${lams}` : `\\text{Complex } \\lambda`;
    hudMathBadge.innerHTML = renderLatex(`${coloredMatLatex(state.matrix)} \\;\\; ${summary}`);
  } else if (cachedEchelon) {
    const step = cachedEchelon.steps[state.stepIndex];
    const augCol = state.isAugmented ? state.matrix[0].length - 1 : undefined;
    hudMathBadge.innerHTML = renderLatex(`${step.operationLatex} \\quad ${matrixToLatex(step.matrix, augCol)}`);
  }

  // Toggle chips
  const chips: Array<{ key: keyof SceneToggles; label: string; show: boolean }> = [
    { key: 'showCube', label: state.mode === 'ref' ? 'Span' : 'Cube', show: state.mode !== 'systems' },
    { key: 'showProjBox', label: 'Box', show: true },
    { key: 'showRotationAxis', label: 'Axis', show: state.mode === 'transform' },
    { key: 'showPlanes', label: 'Planes', show: state.mode !== 'eigen' },
  ];

  hudToggles.innerHTML =
    chips
      .filter((c) => c.show)
      .map(
        (c) => `
      <button type="button" class="chip-btn ${state.toggles[c.key] ? 'is-active' : ''}" data-toggle="${c.key}">
        ${c.label}
      </button>`
      )
      .join('') + `<button type="button" class="chip-btn" id="reset-cam-btn">Reset</button>`;

  hudToggles.querySelectorAll<HTMLButtonElement>('[data-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = btn.dataset.toggle as keyof SceneToggles;
      state.toggles[k] = !state.toggles[k];
      renderHudAndLegend();
      updateSceneOnly();
    });
  });
  document.getElementById('reset-cam-btn')?.addEventListener('click', () => vectorScene.resetCamera());

  // Legend
  if (state.mode === 'transform') {
    stageLegend.innerHTML = `
      <span><i class="legend-dot" style="background:#4ade80"></i>x / i'</span>
      <span><i class="legend-dot" style="background:#f87171"></i>y / j'</span>
      <span><i class="legend-dot" style="background:#60a5fa"></i>z / k'</span>
      <span><i class="legend-dot" style="background:#ffffff"></i>v → Av</span>
      <span><i class="legend-dot" style="background:#facc15"></i>Rotation Axis &amp; Arc</span>
    `;
  } else if (state.mode === 'eigen') {
    stageLegend.innerHTML = `
      <span><i class="legend-dot" style="background:#facc15"></i>Eigenspan λ₁</span>
      <span><i class="legend-dot" style="background:#22d3ee"></i>Eigenspan λ₂</span>
      <span><i class="legend-dot" style="background:#e879f9"></i>Eigenspan λ₃</span>
      <span><i class="legend-dot" style="background:#ffffff"></i>Test v (swings off span)</span>
    `;
  } else if (state.mode === 'systems') {
    stageLegend.innerHTML = `
      <span><i class="legend-dot" style="background:#4ade80"></i>Eq 1 Plane</span>
      <span><i class="legend-dot" style="background:#f87171"></i>Eq 2 Plane</span>
      <span><i class="legend-dot" style="background:#60a5fa"></i>Eq 3 Plane</span>
      <span><i class="legend-dot" style="background:#facc15"></i>Solution Set</span>
    `;
  } else {
    stageLegend.innerHTML = `
      <span><i class="legend-dot" style="background:#4ade80"></i>Row 1</span>
      <span><i class="legend-dot" style="background:#f87171"></i>Row 2</span>
      <span><i class="legend-dot" style="background:#60a5fa"></i>Row 3</span>
      <span><i class="legend-dot" style="background:#22d3ee"></i>Row Span</span>
    `;
  }
}

function syncTransportUI(): void {
  const infoBtn = `
    <button
      type="button"
      class="btn btn-icon ${isStageInfoOpen ? 'is-toggled' : ''}"
      id="toggle-stage-info-btn"
      aria-expanded="${isStageInfoOpen ? 'true' : 'false'}"
      aria-label="Toggle caption and legend"
      title="Caption and legend"
    >${ICONS.info}</button>`;

  const collapseBtn = `
    <button
      type="button"
      class="btn btn-icon stage-collapse-btn"
      id="toggle-transport-collapse-btn"
      aria-expanded="${isTransportCollapsed ? 'false' : 'true'}"
      aria-label="${isTransportCollapsed ? 'Expand bottom controls' : 'Collapse bottom controls'}"
      title="${isTransportCollapsed ? 'Expand controls' : 'Collapse controls'}"
    >${isTransportCollapsed ? ICONS.chevronUp : ICONS.chevronDown}</button>`;

  if (state.mode === 'transform' || state.mode === 'eigen') {
    transportBar.innerHTML = `
      <div class="transport-main">
        <button
          type="button"
          class="btn btn-icon btn-primary"
          id="play-toggle-btn"
          aria-label="${state.isPlaying ? 'Pause animation' : 'Play animation'}"
          title="${state.isPlaying ? 'Pause' : 'Play'}"
        >${state.isPlaying ? ICONS.pause : ICONS.play}</button>
        <button
          type="button"
          class="btn btn-icon"
          id="replay-btn"
          aria-label="Replay animation from start"
          title="Replay 0→1"
        >${ICONS.replay}</button>
        <div class="scrubber-wrap">
          <label for="t-scrubber" class="mono-pill">t = ${state.t.toFixed(2)}</label>
          <input id="t-scrubber" type="range" min="0" max="1" step="0.01" value="${state.t}" aria-label="Transformation interpolation" />
        </div>
        ${infoBtn}
      </div>
      ${collapseBtn}
    `;
    document.getElementById('play-toggle-btn')?.addEventListener('click', () => {
      if (state.isPlaying) {
        stopPlayback();
        syncTransportUI();
      } else {
        startPlayback();
      }
    });
    document.getElementById('replay-btn')?.addEventListener('click', () => {
      state.t = 0;
      startPlayback();
    });
    const scrubber = document.getElementById('t-scrubber') as HTMLInputElement;
    scrubber.addEventListener('input', () => {
      stopPlayback();
      state.t = Number(scrubber.value);
      const pill = transportBar.querySelector('.mono-pill');
      if (pill) pill.textContent = `t = ${state.t.toFixed(2)}`;
      updateSceneOnly();
      updateStageNarratorOnly();
    });
  } else {
    const total = cachedEchelon?.steps.length ?? 1;
    transportBar.innerHTML = `
      <div class="transport-main">
        <button
          type="button"
          class="btn btn-icon"
          id="prev-step-btn"
          aria-label="Previous step"
          title="Previous step"
          ${state.stepIndex <= 0 ? 'disabled' : ''}
        >${ICONS.prevStep}</button>
        <button
          type="button"
          class="btn btn-icon btn-primary"
          id="play-toggle-btn"
          aria-label="${state.isPlaying ? 'Pause steps' : 'Play steps'}"
          title="${state.isPlaying ? 'Pause' : 'Play steps'}"
        >${state.isPlaying ? ICONS.pause : ICONS.play}</button>
        <button
          type="button"
          class="btn btn-icon"
          id="next-step-btn"
          aria-label="Next step"
          title="Next step"
          ${state.stepIndex >= total - 1 ? 'disabled' : ''}
        >${ICONS.nextStep}</button>
        <div class="scrubber-wrap">
          <span class="mono-pill">${state.stepIndex + 1}/${total}</span>
          <input id="step-scrubber" type="range" min="0" max="${Math.max(0, total - 1)}" step="1" value="${state.stepIndex}" aria-label="Elimination step" />
        </div>
        ${infoBtn}
      </div>
      ${collapseBtn}
    `;
    document.getElementById('prev-step-btn')?.addEventListener('click', () => {
      stopPlayback();
      state.stepIndex = Math.max(0, state.stepIndex - 1);
      renderCalculationsAndScene();
    });
    document.getElementById('next-step-btn')?.addEventListener('click', () => {
      stopPlayback();
      state.stepIndex = Math.min(total - 1, state.stepIndex + 1);
      renderCalculationsAndScene();
    });
    document.getElementById('play-toggle-btn')?.addEventListener('click', () => {
      if (state.isPlaying) {
        stopPlayback();
        syncTransportUI();
      } else {
        startPlayback();
      }
    });
    const stepRange = document.getElementById('step-scrubber') as HTMLInputElement;
    stepRange.addEventListener('input', () => {
      stopPlayback();
      state.stepIndex = Number(stepRange.value);
      renderCalculationsAndScene();
    });
  }

  document.getElementById('toggle-stage-info-btn')?.addEventListener('click', () => {
    setStageInfoOpen(!isStageInfoOpen);
    syncTransportUI();
  });
  document.getElementById('toggle-transport-collapse-btn')?.addEventListener('click', () => {
    setTransportCollapsed(!isTransportCollapsed);
  });
}

function resizeCustomMatrix(rows: number, cols: number, isAugmented: boolean): void {
  stopPlayback();
  state.presetId = 'custom';
  syncPresetSelection();
  const prevAugmented = state.isAugmented;
  const prevCols = state.matrix[0]?.length ?? 0;
  state.isAugmented = isAugmented;
  const next: number[][] = [];
  for (let r = 0; r < rows; r++) {
    const row: number[] = [];
    for (let c = 0; c < cols; c++) {
      if (isAugmented && prevAugmented && c === cols - 1) {
        row.push(state.matrix[r]?.[prevCols - 1] ?? 0);
      } else {
        const srcCol = prevAugmented && c >= prevCols - 1 ? undefined : c;
        row.push(srcCol !== undefined ? (state.matrix[r]?.[srcCol] ?? (r === c ? 1 : 0)) : 0);
      }
    }
    next.push(row);
  }
  state.matrix = next;
  state.stepIndex = 0;
  renderAll();
}

function renderEditor(): void {
  const rows = state.matrix.length;
  const cols = state.matrix[0]?.length ?? 0;
  const preset = getPreset(state.presetId);

  let dimButtons = '';
  if (state.mode === 'transform' || state.mode === 'eigen') {
    dimButtons = `
      <button type="button" class="chip-btn ${rows === 2 ? 'is-active' : ''}" data-dim="2x2">2×2</button>
      <button type="button" class="chip-btn ${rows === 3 ? 'is-active' : ''}" data-dim="3x3">3×3</button>
    `;
  } else if (state.mode === 'ref') {
    dimButtons = `
      <button type="button" class="chip-btn ${rows === 3 && cols === 3 ? 'is-active' : ''}" data-dim="3x3">3×3</button>
      <button type="button" class="chip-btn ${rows === 3 && cols === 4 ? 'is-active' : ''}" data-dim="3x4">3×4</button>
      <button type="button" class="chip-btn ${rows === 4 && cols === 4 ? 'is-active' : ''}" data-dim="4x4">4×4</button>
      <button type="button" class="chip-btn ${state.echelonKind === 'ref' ? 'is-active' : ''}" id="toggle-ref-kind">REF</button>
      <button type="button" class="chip-btn ${state.echelonKind === 'rref' ? 'is-active' : ''}" id="toggle-rref-kind">RREF</button>
    `;
  } else {
    dimButtons = `
      <button type="button" class="chip-btn ${rows === 3 && cols === 4 ? 'is-active' : ''}" data-dim="3x4aug">3 Eq (3×4)</button>
      <button type="button" class="chip-btn ${rows === 3 && cols === 5 ? 'is-active' : ''}" data-dim="3x5aug">4 Var (3×5)</button>
    `;
  }

  const colColorClasses = ['col-x', 'col-y', 'col-z'];
  const matrixInputs = state.matrix
    .map((row, r) =>
      row
        .map((val, c) => {
          const isRhs = state.isAugmented && c === cols - 1;
          const colorCls = !isRhs && c < 3 ? colColorClasses[c] : '';
          return `<input
            type="number"
            step="any"
            class="matrix-cell ${colorCls} ${isRhs ? 'is-rhs' : ''}"
            data-r="${r}"
            data-c="${c}"
            value="${Number(val.toFixed(4))}"
            aria-label="Matrix row ${r + 1} column ${c + 1}"
          />`;
        })
        .join('')
    )
    .join('');

  const showTestVec = state.mode === 'transform' || state.mode === 'eigen';
  const dimV = rows === 2 ? 2 : 3;
  const vecLabels = ['x', 'y', 'z'];
  const vecInputs = showTestVec
    ? `
      <div class="vector-editor-box">
        <span class="panel-title">Test Vector v</span>
        ${Array.from({ length: dimV }, (_, idx) => `
          <div class="vector-cell-row">
            <span style="color:var(--${vecLabels[idx]}-color); font-weight:700; width:14px;">${vecLabels[idx]}</span>
            <input
              type="number"
              step="any"
              class="matrix-cell ${colColorClasses[idx]}"
              data-v-idx="${idx}"
              value="${Number(state.testVector[idx].toFixed(3))}"
              aria-label="Vector v component ${vecLabels[idx]}"
            />
          </div>
        `).join('')}
      </div>`
    : '';

  const paramSliders =
    preset?.params && preset.params.length > 0
      ? `
      <div class="param-list">
        ${preset.params
          .map((p) => {
            const cur = state.paramValues[p.key] ?? p.defaultValue;
            return `
            <div class="param-row">
              <div class="param-top">
                <strong data-param-label="${p.key}">${p.label} = ${fmtNum(cur, 3)}</strong>
                <div class="param-quick">
                  ${(p.quickValues ?? [])
                    .map(
                      (q) => `<button type="button" class="chip-btn" data-param-key="${p.key}" data-param-val="${q.value}">${q.label}</button>`
                    )
                    .join('')}
                </div>
              </div>
              <input type="range" min="${p.min}" max="${p.max}" step="${p.step}" value="${cur}" data-param-slider="${p.key}" aria-label="Parameter ${p.label}" />
            </div>`;
          })
          .join('')}
      </div>`
      : '';

  const summaryText = getCurrentExplanation().simpleGuide.plainTitle;
  const noteHtml = preset?.unitNote ? `<p class="preset-note">${preset.unitNote}</p>` : '';

  editorCard.innerHTML = `
    <div class="panel-header">
      <h2 class="panel-title">${state.isAugmented ? 'Augmented [A | B]' : 'Matrix A'}${preset ? ` · ${preset.title}` : ''}</h2>
      <div class="editor-controls">${dimButtons}</div>
    </div>
    <div class="preset-summary-row">
      <p class="preset-summary" data-plain-title>${summaryText}</p>
      <button type="button" class="explain-shortcut-btn" id="explain-simply-btn">Explain simply</button>
    </div>
    ${noteHtml}
    <div class="matrix-editor-row">
      <div class="matrix-bracket-box" style="grid-template-columns: repeat(${cols}, auto);">
        ${matrixInputs}
      </div>
      ${vecInputs}
    </div>
    ${paramSliders}
  `;

  document.getElementById('explain-simply-btn')?.addEventListener('click', () => {
    setActiveSubtab('guide');
    guideCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });

  editorCard.querySelectorAll<HTMLInputElement>('[data-r]').forEach((inp) => {
    inp.addEventListener('change', () => {
      if (inp.value.trim() === '') return;
      const r = Number(inp.dataset.r);
      const c = Number(inp.dataset.c);
      const v = Number(inp.value);
      if (!Number.isFinite(v)) return;
      state.matrix[r][c] = v;
      state.presetId = 'custom';
      syncPresetSelection();
      renderCalculationsAndScene();
    });
  });

  editorCard.querySelectorAll<HTMLInputElement>('[data-v-idx]').forEach((inp) => {
    inp.addEventListener('input', () => {
      if (inp.value.trim() === '') return;
      const idx = Number(inp.dataset.vIdx);
      const v = Number(inp.value);
      if (!Number.isFinite(v)) return;
      state.testVector[idx] = v;
      renderCalculationsAndScene();
    });
  });

  editorCard.querySelectorAll<HTMLButtonElement>('[data-dim]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const d = btn.dataset.dim;
      if (d === '2x2') resizeCustomMatrix(2, 2, false);
      else if (d === '3x3') resizeCustomMatrix(3, 3, false);
      else if (d === '3x4') resizeCustomMatrix(3, 4, false);
      else if (d === '4x4') resizeCustomMatrix(4, 4, false);
      else if (d === '3x4aug') resizeCustomMatrix(3, 4, true);
      else if (d === '3x5aug') resizeCustomMatrix(3, 5, true);
    });
  });

  document.getElementById('toggle-ref-kind')?.addEventListener('click', () => {
    state.echelonKind = 'ref';
    state.stepIndex = 0;
    renderEditor();
    renderCalculationsAndScene();
  });
  document.getElementById('toggle-rref-kind')?.addEventListener('click', () => {
    state.echelonKind = 'rref';
    state.stepIndex = 0;
    renderEditor();
    renderCalculationsAndScene();
  });

  editorCard.querySelectorAll<HTMLInputElement>('[data-param-slider]').forEach((slider) => {
    slider.addEventListener('input', () => {
      const key = slider.dataset.paramSlider!;
      const value = Number(slider.value);
      state.paramValues[key] = value;
      if (preset?.buildMatrix) {
        state.matrix = cloneNumMat(preset.buildMatrix(state.paramValues));
      }
      // Update label and matrix inputs in place so dragging the slider never loses focus.
      const paramDef = preset?.params?.find((p) => p.key === key);
      const labelEl = editorCard.querySelector<HTMLElement>(`[data-param-label="${key}"]`);
      if (labelEl && paramDef) {
        labelEl.textContent = `${paramDef.label} = ${fmtNum(value, 3)}`;
      }
      editorCard.querySelectorAll<HTMLInputElement>('[data-r]').forEach((cell) => {
        const r = Number(cell.dataset.r);
        const c = Number(cell.dataset.c);
        const nextVal = state.matrix[r]?.[c];
        if (nextVal !== undefined) cell.value = String(Number(nextVal.toFixed(4)));
      });
      renderCalculationsAndScene();
    });
  });

  editorCard.querySelectorAll<HTMLButtonElement>('[data-param-key]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.paramKey!;
      state.paramValues[key] = Number(btn.dataset.paramVal);
      if (preset?.buildMatrix) {
        state.matrix = cloneNumMat(preset.buildMatrix(state.paramValues));
      }
      renderEditor();
      renderCalculationsAndScene();
    });
  });
}

function formatParametricSolutionLatex(res: EchelonResult, varNames: string[]): string {
  const n = varNames.length;
  const vecTex = (arr: Fraction[]) =>
    `\\begin{bmatrix} ${arr.map((f) => f.toLatex()).join(' \\\\ ')} \\end{bmatrix}`;
  const lhs = `\\begin{bmatrix} ${varNames.join(' \\\\ ')} \\end{bmatrix}`;

  if (!res.isConsistent) {
    return `\\text{Inconsistent system } (\\operatorname{rank}(A)=${res.rankA} < \\operatorname{rank}([A\\mid B])=${res.rankAugmented}) \\implies \\text{No solution.}`;
  }

  if (res.nullity === 0 && res.particularSolution) {
    const assignments = res.particularSolution
      .map((f, i) => `${varNames[i]} = ${f.toLatex()}`)
      .join(',\\; ');
    return `${lhs} = ${vecTex(res.particularSolution)} \\quad (${assignments})`;
  }

  const paramLetters = ['t', 's', 'u', 'w'];
  const terms: string[] = [];
  if (res.particularSolution && res.particularSolution.some((f) => !f.isZero())) {
    terms.push(vecTex(res.particularSolution));
  }
  res.nullspaceBasis.forEach((basis, i) => {
    terms.push(`${paramLetters[i] ?? `t_${i + 1}`} ${vecTex(basis)}`);
  });

  if (terms.length === 0) {
    return `${lhs} = ${vecTex(Array.from({ length: n }, () => Fraction.ZERO))}`;
  }
  return `${lhs} = ${terms.join(' + ')}`;
}

function renderCalculations(): void {
  if (state.mode === 'transform' && cachedTransform) {
    const tx = cachedTransform;
    const v = tx.v;
    const av = tx.transformedV;
    const rot = tx.rotation;

    const linComboTex =
      tx.dimension === 2
        ? `A\\vec{v} = \\color{#4ade80}{${fmtNum(v[0])}}\\begin{bmatrix}${fmtNum(tx.iPrime[0])}\\\\${fmtNum(tx.iPrime[1])}\\end{bmatrix} + \\color{#f87171}{${fmtNum(v[1])}}\\begin{bmatrix}${fmtNum(tx.jPrime[0])}\\\\${fmtNum(tx.jPrime[1])}\\end{bmatrix} = ${coloredVec2Latex([av[0], av[1]])}`
        : `A\\vec{v} = \\color{#4ade80}{${fmtNum(v[0])}}\\begin{bmatrix}${fmtNum(tx.iPrime[0])}\\\\${fmtNum(tx.iPrime[1])}\\\\${fmtNum(tx.iPrime[2])}\\end{bmatrix} + \\color{#f87171}{${fmtNum(v[1])}}\\begin{bmatrix}${fmtNum(tx.jPrime[0])}\\\\${fmtNum(tx.jPrime[1])}\\\\${fmtNum(tx.jPrime[2])}\\end{bmatrix} + \\color{#60a5fa}{${fmtNum(v[2])}}\\begin{bmatrix}${fmtNum(tx.kPrime[0])}\\\\${fmtNum(tx.kPrime[1])}\\\\${fmtNum(tx.kPrime[2])}\\end{bmatrix} = ${coloredVec3Latex(av)}`;

    const rowCalcTex =
      tx.dimension === 2
        ? `\\begin{aligned}
            x' &= (${fmtNum(tx.matrix3[0][0])})(${fmtNum(v[0])}) + (${fmtNum(tx.matrix3[0][1])})(${fmtNum(v[1])}) = \\color{#4ade80}{${fmtNum(av[0])}} \\\\
            y' &= (${fmtNum(tx.matrix3[1][0])})(${fmtNum(v[0])}) + (${fmtNum(tx.matrix3[1][1])})(${fmtNum(v[1])}) = \\color{#f87171}{${fmtNum(av[1])}}
          \\end{aligned}`
        : `\\begin{aligned}
            x' &= (${fmtNum(tx.matrix3[0][0])})(${fmtNum(v[0])}) + (${fmtNum(tx.matrix3[0][1])})(${fmtNum(v[1])}) + (${fmtNum(tx.matrix3[0][2])})(${fmtNum(v[2])}) = \\color{#4ade80}{${fmtNum(av[0])}} \\\\
            y' &= (${fmtNum(tx.matrix3[1][0])})(${fmtNum(v[0])}) + (${fmtNum(tx.matrix3[1][1])})(${fmtNum(v[1])}) + (${fmtNum(tx.matrix3[1][2])})(${fmtNum(v[2])}) = \\color{#f87171}{${fmtNum(av[1])}} \\\\
            z' &= (${fmtNum(tx.matrix3[2][0])})(${fmtNum(v[0])}) + (${fmtNum(tx.matrix3[2][1])})(${fmtNum(v[1])}) + (${fmtNum(tx.matrix3[2][2])})(${fmtNum(v[2])}) = \\color{#60a5fa}{${fmtNum(av[2])}}
          \\end{aligned}`;

    const rotKindText: Record<typeof rot.kind, string> = {
      'pure-rotation': 'Pure 3D Rotation (Orthogonal, det = +1)',
      reflection: 'Mirror / Improper Rotation (det = -1)',
      general: 'General Transform (Polar R · Stretch S)',
      identity: 'Pure Scaling / Identity (No Rotation)',
      singular: 'Singular Collapse (det = 0)',
    };

    const matrixAxisTex = rot.matrixAxis
      ? `\\hat{u}_{\\text{matrix}} = \\begin{bmatrix} ${fmtNum(rot.matrixAxis[0], 3)} \\\\ ${fmtNum(rot.matrixAxis[1], 3)} \\\\ ${fmtNum(rot.matrixAxis[2], 3)} \\end{bmatrix}, \\quad \\theta = ${fmtNum(rot.matrixAngleDeg, 2)}^\\circ`
      : `\\text{No matrix rotation axis } (\\theta = 0^\\circ)`;

    const vecSwingTex = rot.vectorSwingAxis
      ? `\\hat{u}_{\\vec{v}} = \\frac{\\vec{v} \\times A\\vec{v}}{\\|\\vec{v} \\times A\\vec{v}\\|} = \\begin{bmatrix} ${fmtNum(rot.vectorSwingAxis[0], 3)} \\\\ ${fmtNum(rot.vectorSwingAxis[1], 3)} \\\\ ${fmtNum(rot.vectorSwingAxis[2], 3)} \\end{bmatrix}, \\quad \\phi = ${fmtNum(rot.vectorSwingAngleDeg, 2)}^\\circ`
      : `\\vec{v} \\text{ stayed on its own line } (\\phi = ${fmtNum(rot.vectorSwingAngleDeg, 1)}^\\circ)`;

    calcCard.innerHTML = `
      <div class="panel-header"><h2 class="panel-title">Transformation &amp; Rotation Calculation</h2></div>
      <div class="status-row">
        <span class="status-badge ${rot.kind === 'singular' ? 'warn' : 'ok'}">${rotKindText[rot.kind]}</span>
        <span class="status-badge">Rank = ${tx.rank}</span>
        <span class="status-badge">det(A) = ${fmtNum(tx.determinant, 3)}</span>
      </div>

      <p class="calc-line"><strong>1. Linear Combination of Transformed Basis Vectors:</strong></p>
      <div class="math-block">${renderLatex(linComboTex, true)}</div>

      <p class="calc-line"><strong>2. Row-by-Row Dot Product Calculation:</strong></p>
      <div class="math-block">${renderLatex(rowCalcTex, true)}</div>

      <p class="calc-line"><strong>3. Matrix Rotation Axis &amp; Angle:</strong></p>
      <div class="math-block">${renderLatex(matrixAxisTex, true)}</div>
      <p class="calc-sub">${rot.flipsOrientation ? 'Orientation flips (det < 0, mirror reflection component).' : 'Preserves right-hand orientation.'} Unit cube volume/area scales by |det(A)| = ${fmtNum(Math.abs(tx.determinant), 3)}.</p>

      <p class="calc-line" style="margin-top:0.65rem;"><strong>4. How Test Vector v Swings (v × Av Axis):</strong></p>
      <div class="math-block">${renderLatex(vecSwingTex, true)}</div>
      <p class="calc-sub">Length scale ||Av|| / ||v|| = ${fmtNum(rot.vectorLengthScale, 3)}.</p>
    `;
    return;
  }

  if (state.mode === 'eigen' && cachedEigen) {
    const eg = cachedEigen;
    const cardsHtml = eg.realEigenpairs
      .map((pair, idx) => {
        const cls = ['c1', 'c2', 'c3'][idx % 3];
        const evsTex = pair.eigenvectors
          .map((e) =>
            eg.dimension === 2
              ? `\\begin{bmatrix} ${fmtNum(e[0], 3)} \\\\ ${fmtNum(e[1], 3)} \\end{bmatrix}`
              : `\\begin{bmatrix} ${fmtNum(e[0], 3)} \\\\ ${fmtNum(e[1], 3)} \\\\ ${fmtNum(e[2], 3)} \\end{bmatrix}`
          )
          .join(',\\; ');
        const nullTex = `(A - (${fmtNum(pair.eigenvalue, 3)})I)\\vec{v} = \\vec{0} \\implies \\vec{v} \\in \\operatorname{span}\\!\\left\\{ ${evsTex} \\right\\}`;
        return `
          <div class="eigen-card ${cls}">
            <div class="calc-line"><strong>λ = ${fmtNum(pair.eigenvalue, 4)}</strong> &nbsp;(alg. mult = ${pair.algebraicMultiplicity}, geom. mult = ${pair.geometricMultiplicity})</div>
            <div>${renderLatex(nullTex, true)}</div>
          </div>`;
      })
      .join('');

    const complexHtml = eg.complexPairs
      .map(
        (cp) => `
      <div class="eigen-card c2">
        <div class="calc-line"><strong>Complex Conjugate Pair:</strong> ${fmtNum(cp.real, 3)} ± ${fmtNum(cp.imag, 3)}i</div>
        <p class="calc-sub">Rotates vectors in a 2D plane by ${fmtNum(cp.rotationAngleDeg, 2)}° per step and scales by |λ| = ${fmtNum(cp.magnitude, 3)} (no real fixed line in that plane).</p>
      </div>`
      )
      .join('');

    const tx = cachedTransform!;
    const vTestTex =
      eg.dimension === 2
        ? `A\\vec{v} = ${coloredVec2Latex([tx.transformedV[0], tx.transformedV[1]])}, \\quad \\text{swing angle } \\phi = ${fmtNum(tx.rotation.vectorSwingAngleDeg, 1)}^\\circ`
        : `A\\vec{v} = ${coloredVec3Latex(tx.transformedV)}, \\quad \\text{swing angle } \\phi = ${fmtNum(tx.rotation.vectorSwingAngleDeg, 1)}^\\circ`;

    calcCard.innerHTML = `
      <div class="panel-header"><h2 class="panel-title">Characteristic Equation &amp; Eigenspaces</h2></div>
      <div class="status-row">
        <span class="status-badge ${eg.isDefective ? 'warn' : 'ok'}">
          ${eg.isDefective ? 'Defective (Geom. mult < Dim)' : 'Diagonalizable / Full Real Basis'}
        </span>
        <span class="status-badge">Eigenvectors found: ${eg.totalGeometricMultiplicity} / ${eg.dimension}</span>
      </div>
      <p class="calc-line"><strong>1. Characteristic Polynomial det(λI − A) = 0:</strong></p>
      <div class="math-block">${renderLatex(eg.characteristicLatex, true)}</div>
      <p class="calc-line"><strong>2. Eigenvalues &amp; Nullspace (A − λI)v = 0:</strong></p>
      ${cardsHtml || '<p class="calc-sub">No real eigenvalues.</p>'}
      ${complexHtml}
      <p class="calc-line" style="margin-top:0.65rem;"><strong>3. Compare Against Your Test Vector v:</strong></p>
      <div class="math-block">${renderLatex(vTestTex, true)}</div>
      <p class="calc-sub">Any vector NOT on a colored eigenspan line swings off its original span (φ > 0°), while eigenvectors stay locked on their line and only scale by λ.</p>
    `;
    return;
  }

  if (cachedEchelon) {
    const res = cachedEchelon;
    const step = res.steps[state.stepIndex];
    const cols = state.matrix[0]?.length ?? 0;
    const coeffCols = state.isAugmented ? cols - 1 : cols;
    const augCol = state.isAugmented ? coeffCols : undefined;
    const preset = getPreset(state.presetId);
    const varLabels =
      preset?.variableLabels ?? Array.from({ length: coeffCols }, (_, i) => `x_${i + 1}`);

    const dimMeaning =
      res.rankA === 3
        ? 'Spans full 3D space'
        : res.rankA === 2
        ? 'Collapses onto a 2D plane'
        : res.rankA === 1
        ? 'Collapses onto a 1D line'
        : res.rankA >= 4
        ? 'Spans 4D space'
        : 'Collapses to origin (0)';

    const solutionBlock =
      state.mode === 'systems'
        ? `
        <p class="calc-line"><strong>Solution Set &amp; Consistency:</strong></p>
        <div class="math-block">${renderLatex(formatParametricSolutionLatex(res, varLabels), true)}</div>`
        : `
        <p class="calc-line"><strong>Rank Summary (${state.echelonKind.toUpperCase()}):</strong></p>
        <div class="math-block">${renderLatex(`\\operatorname{rank}(A) = ${res.rankA}, \\quad \\operatorname{nullity}(A) = ${res.nullity}`, true)}</div>
        <p class="calc-sub">${coeffCols} columns − ${res.rankA} pivot${res.rankA === 1 ? '' : 's'} = ${res.nullity} free variable${res.nullity === 1 ? '' : 's'}.${cols >= 4 ? ' Exact 4D/5-col algebra is shown here; 3D plots the first 3 coordinates (x₁, x₂, x₃).' : ''}</p>`;

    const stepsHtml = res.steps
      .map(
        (st, idx) => `
      <button type="button" class="step-item ${idx === state.stepIndex ? 'is-current' : ''}" data-step-idx="${idx}">
        <span><strong>Step ${idx + 1}:</strong> ${renderLatex(st.operationLatex)}</span>
        <span class="mono-pill">${st.phase.toUpperCase()}</span>
      </button>`
      )
      .join('');

    calcCard.innerHTML = `
      <div class="panel-header"><h2 class="panel-title">Step-by-Step Row Reduction</h2></div>
      <div class="status-row">
        <span class="status-badge ok">rank(A) = ${res.rankA}</span>
        ${
          state.isAugmented
            ? `<span class="status-badge ${res.isConsistent ? 'ok' : 'err'}">rank([A|B]) = ${res.rankAugmented} · ${res.isConsistent ? 'Consistent' : 'Inconsistent'}</span>`
            : `<span class="status-badge">${dimMeaning}</span>`
        }
      </div>

      <p class="calc-line"><strong>Active Step (${state.stepIndex + 1}/${res.steps.length}):</strong></p>
      <div class="math-block">${renderLatex(`${step.operationLatex} \\implies ${matrixToLatex(step.matrix, augCol)}`, true)}</div>

      ${solutionBlock}

      <p class="calc-line" style="margin-top:0.65rem;"><strong>All Row Operations (click any step to inspect):</strong></p>
      <div class="steps-list">${stepsHtml}</div>
    `;

    calcCard.querySelectorAll<HTMLButtonElement>('[data-step-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        stopPlayback();
        state.stepIndex = Number(btn.dataset.stepIdx);
        renderCalculationsAndScene();
      });
    });
  }
}

function getCurrentExplanation() {
  return buildExplanation({
    mode: state.mode,
    preset: getPreset(state.presetId),
    echelonKind: state.echelonKind,
    paramValues: state.paramValues,
    t: state.t,
    stepIndex: state.stepIndex,
    matrix: state.matrix,
    echelon: cachedEchelon,
    transform: cachedTransform,
    eigen: cachedEigen,
  });
}

function updateStageNarratorOnly(): void {
  const exp = getCurrentExplanation();
  stageNarrator.textContent = exp.stageCaption;
}

function renderExplanations(): void {
  const exp = getCurrentExplanation();
  stageNarrator.textContent = exp.stageCaption;
  const plainTitleEl = editorCard.querySelector<HTMLElement>('[data-plain-title]');
  if (plainTitleEl) plainTitleEl.textContent = exp.simpleGuide.plainTitle;
  const sg = exp.simpleGuide;

  guideCard.innerHTML = `
    <div class="panel-header">
      <h2 class="panel-title">Simple Explanation</h2>
      <span class="mono-pill">No Math Needed</span>
    </div>
    <div class="simple-story-card">
      <h3 class="simple-story-title">${sg.plainTitle}</h3>
      <p class="simple-story-text">${sg.inPlainEnglish}</p>
      <div class="simple-story-meta">
        <div class="simple-story-meta-row">
          <span class="simple-story-label">Think of it like</span>
          <span>${sg.analogy}</span>
        </div>
        <div class="simple-story-meta-row">
          <span class="simple-story-label">What to look at</span>
          <span>${sg.watchFor}</span>
        </div>
      </div>
    </div>
    <h3 class="guide-heading">${exp.whatYouSeeTitle}</h3>
    <ul class="guide-list">
      ${exp.whatYouSeePoints.map((pt) => `<li>${pt}</li>`).join('')}
    </ul>
    <div class="guide-accordions">
      <details class="guide-details" id="details-glossary" ${guideGlossaryOpen ? 'open' : ''}>
        <summary>Math words in plain English</summary>
        <div class="guide-details-body">
          <dl class="glossary-list">
            ${exp.glossary
              .map((item) => `<div class="glossary-row"><dt>${item.term}</dt><dd>${item.meaning}</dd></div>`)
              .join('')}
          </dl>
        </div>
      </details>
      <details class="guide-details" id="details-controls" ${guideControlsOpen ? 'open' : ''}>
        <summary>How to use the 3D controls &amp; scrubbers</summary>
        <div class="guide-details-body">
          ${exp.howToReadControls.map((p) => `<p>${p}</p>`).join('')}
        </div>
      </details>
      <details class="guide-details" id="details-deepdive" ${guideDeepDiveOpen ? 'open' : ''}>
        <summary>${exp.conceptDeepDiveTitle}</summary>
        <div class="guide-details-body">
          ${exp.conceptDeepDiveBody.map((p) => `<p>${p}</p>`).join('')}
        </div>
      </details>
    </div>
  `;

  const detGlossary = document.getElementById('details-glossary') as HTMLDetailsElement | null;
  const detControls = document.getElementById('details-controls') as HTMLDetailsElement | null;
  const detDeep = document.getElementById('details-deepdive') as HTMLDetailsElement | null;
  detGlossary?.addEventListener('toggle', () => {
    guideGlossaryOpen = detGlossary.open;
  });
  detControls?.addEventListener('toggle', () => {
    guideControlsOpen = detControls.open;
  });
  detDeep?.addEventListener('toggle', () => {
    guideDeepDiveOpen = detDeep.open;
  });
}

function renderCalculationsAndScene(): void {
  computeAllMath();
  renderHudAndLegend();
  syncTransportUI();
  renderExplanations();
  renderCalculations();
  updateSceneOnly();
}

function renderAll(): void {
  computeAllMath();
  renderEditor();
  renderHudAndLegend();
  syncTransportUI();
  renderExplanations();
  renderCalculations();
  updateSceneOnly();
}

// Event wiring
modeTabButtons.forEach((btn, idx) => {
  btn.addEventListener('click', () => {
    switchMode(btn.dataset.mode as TopicMode);
  });
  btn.addEventListener('keydown', (ev) => {
    if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') {
      ev.preventDefault();
      const delta = ev.key === 'ArrowRight' ? 1 : -1;
      const next = modeTabButtons[(idx + delta + modeTabButtons.length) % modeTabButtons.length];
      next.focus();
      switchMode(next.dataset.mode as TopicMode);
    }
  });
});

function positionPresetPopover(): void {
  const isMobile = window.innerWidth <= 640;
  if (isMobile) {
    const rect = presetTrigger.getBoundingClientRect();
    presetPopover.style.top = `${Math.round(rect.bottom + 8)}px`;
    presetPopover.style.left = '8px';
    presetPopover.style.right = '8px';
    return;
  }
  presetPopover.style.left = '';
  if (!CSS.supports('position-area', 'block-end')) {
    const rect = presetTrigger.getBoundingClientRect();
    presetPopover.style.top = `${Math.round(rect.bottom + 6)}px`;
    presetPopover.style.right = `${Math.max(12, Math.round(window.innerWidth - rect.right))}px`;
  } else {
    presetPopover.style.top = '';
    presetPopover.style.right = '';
  }
}

presetPopover.addEventListener('toggle', (ev) => {
  const open = (ev as ToggleEvent).newState === 'open';
  presetTrigger.setAttribute('aria-expanded', open ? 'true' : 'false');
  if (open) positionPresetPopover();
});

window.addEventListener('resize', () => {
  if (presetPopover.matches(':popover-open')) {
    positionPresetPopover();
  }
});

toggleDashboardBtn.addEventListener('click', () => {
  setDashboardVisible(!isDashboardVisible);
});

subtabCalcBtn.addEventListener('click', () => setActiveSubtab('calc'));
subtabGuideBtn.addEventListener('click', () => setActiveSubtab('guide'));
setActiveSubtab(activeSubtab);

// Boot
syncTabSelection();
populatePresetDropdown();
setDashboardVisible(false);
setTransportCollapsed(true);
renderAll();
