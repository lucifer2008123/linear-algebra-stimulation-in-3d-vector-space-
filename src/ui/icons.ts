function svg(paths: string, size = 15, extraClass = ''): string {
  const cls = extraClass ? ` class="ui-icon ${extraClass}"` : ' class="ui-icon"';
  return `<svg${cls} width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
}

export const ICONS = {
  brandAxes: svg(
    '<path d="M12 3v9m0 0l7.5 4.5M12 12L4.5 16.5"/><path d="M10 5l2-2 2 2"/><path d="M18 17.5l1.8-1-0.6-2"/><path d="M6 17.5l-1.8-1 0.6-2"/>',
    17
  ),
  echelon: svg(
    '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9h3m-3 4h6m-6 4h9"/>',
    14
  ),
  transform: svg(
    '<path d="M4 18V6m0 12h12"/><path d="M4 18l9-9"/><path d="M10 9h3v3"/><path d="M14 5a7 7 0 0 1 5 9"/>',
    14
  ),
  systems: svg(
    '<path d="M12 3l8 4.5-8 4.5-8-4.5Z"/><path d="M4 12l8 4.5 8-4.5"/><path d="M4 16.5l8 4.5 8-4.5"/>',
    14
  ),
  eigen: svg(
    '<path d="M4 20L20 4"/><path d="M14 4h6v6"/><circle cx="10" cy="14" r="2.2" fill="currentColor" stroke="none"/>',
    14
  ),
  chevronDown: svg('<path d="m6 9 6 6 6-6"/>', 14, 'preset-trigger-chevron'),
  chevronUp: svg('<path d="m18 15-6-6-6 6"/>', 14),
  check: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 14, 'preset-option-check'),
  panelClose: svg(
    '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M15 4v16"/><path d="m9.5 9.5 2.5 2.5-2.5 2.5"/>',
    16
  ),
  panelOpen: svg(
    '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M15 4v16"/><path d="m11.5 9.5-2.5 2.5 2.5 2.5"/>',
    16
  ),
  play: svg('<polygon points="7,5 19,12 7,19" fill="currentColor" stroke="none"/>', 14),
  pause: svg(
    '<rect x="6.5" y="5" width="3.8" height="14" rx="1" fill="currentColor" stroke="none"/><rect x="13.7" y="5" width="3.8" height="14" rx="1" fill="currentColor" stroke="none"/>',
    14
  ),
  replay: svg('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>', 14),
  prevStep: svg('<path d="M15 6l-6 6 6 6"/>', 14),
  nextStep: svg('<path d="M9 6l6 6-6 6"/>', 14),
  info: svg('<circle cx="12" cy="12" r="9"/><path d="M12 16v-4"/><circle cx="12" cy="8" r="0.8" fill="currentColor" stroke="none"/>', 14),
};
