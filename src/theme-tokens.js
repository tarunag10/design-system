// Canonical values for the colour tokens declared in styles.css.
// test/contrast.test.js parses styles.css and fails when these drift apart,
// so this is the single source of truth for contrast checks and token exports.

export const themeTokens = {
  light: {
    paper: '#faf9f5',
    'paper-2': '#f5f4ee',
    surface: '#ffffff',
    ink: '#1f1e1c',
    'ink-muted': '#56524a',
    accent: '#b03a0b',
    'accent-ink': '#ffffff',
    'accent-soft': '#f6e7df',
    teal: '#0f5b5b',
    success: '#1a6a3c',
    warning: '#8a5a00',
    danger: '#b42318',
    line: '#8f8b80',
    'focus-ring': '#b03a0b'
  },
  dark: {
    paper: '#1c1a17',
    'paper-2': '#262320',
    surface: '#2b2824',
    ink: '#f6f4ee',
    'ink-muted': '#bdb7ab',
    accent: '#e8997a',
    'accent-ink': '#1c1a17',
    'accent-soft': '#3a2c25',
    teal: '#5fc9c9',
    success: '#5fd08a',
    warning: '#e0b150',
    danger: '#f0857c',
    line: '#787266',
    'focus-ring': '#e8997a'
  }
};

// Every foreground/background pairing the components rely on. `min` is the
// WCAG 2.2 threshold: 4.5 for body text (1.4.3 AA), 3 for non-text UI (1.4.11).
export const contrastPairs = [
  { name: 'Body text', foreground: 'ink', background: 'paper', min: 7 },
  { name: 'Card text', foreground: 'ink', background: 'surface', min: 4.5 },
  { name: 'Panel text', foreground: 'ink', background: 'paper-2', min: 4.5 },
  { name: 'Secondary text', foreground: 'ink-muted', background: 'paper', min: 4.5 },
  { name: 'Secondary text on card', foreground: 'ink-muted', background: 'surface', min: 4.5 },
  { name: 'Primary action', foreground: 'accent-ink', background: 'accent', min: 4.5 },
  { name: 'Tag text', foreground: 'accent', background: 'accent-soft', min: 4.5 },
  { name: 'Link text', foreground: 'teal', background: 'paper', min: 4.5 },
  { name: 'Success text', foreground: 'success', background: 'paper', min: 4.5 },
  { name: 'Warning text', foreground: 'warning', background: 'paper', min: 4.5 },
  { name: 'Error text', foreground: 'danger', background: 'paper', min: 4.5 },
  { name: 'Focus indicator', foreground: 'focus-ring', background: 'paper', min: 3 },
  { name: 'Focus indicator on card', foreground: 'focus-ring', background: 'surface', min: 3 },
  { name: 'Border and divider', foreground: 'line', background: 'paper', min: 3 }
];

const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

export function normalizeHex(value) {
  if (typeof value !== 'string') {
    throw new TypeError(`Expected a hex colour string, received ${typeof value}`);
  }
  const hex = value.trim();
  if (!HEX_COLOR.test(hex)) {
    throw new Error(`Invalid hex colour: ${value}`);
  }
  const body = hex.slice(1);
  const full = body.length === 3
    ? body.split('').map((char) => char + char).join('')
    : body;
  return `#${full.toLowerCase()}`;
}

function linearChannel(channel) {
  return channel <= 0.03928
    ? channel / 12.92
    : Math.pow((channel + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(value) {
  const hex = normalizeHex(value);
  const channels = [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16) / 255);
  return 0.2126 * linearChannel(channels[0])
    + 0.7152 * linearChannel(channels[1])
    + 0.0722 * linearChannel(channels[2]);
}

export function contrastRatio(a, b) {
  const first = relativeLuminance(a);
  const second = relativeLuminance(b);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

export function ratingFor(ratio, min = 4.5) {
  if (ratio >= 7) return 'AAA';
  if (ratio >= 4.5) return 'AA';
  if (ratio >= 3) return 'AA large';
  return ratio >= min ? 'AA' : 'Review';
}

export function evaluateThemeContrast(theme, tokenSet = themeTokens[theme]) {
  if (!tokenSet) throw new Error(`Unknown theme: ${theme}`);

  return contrastPairs.map((pair) => {
    const foreground = tokenSet[pair.foreground];
    const background = tokenSet[pair.background];
    const raw = contrastRatio(foreground, background);
    return {
      theme,
      name: pair.name,
      foreground,
      background,
      ratio: Number(raw.toFixed(2)),
      min: pair.min,
      rating: ratingFor(raw, pair.min),
      passes: raw >= pair.min
    };
  });
}

export function evaluateAllThemeContrast() {
  return ['light', 'dark'].flatMap((theme) => evaluateThemeContrast(theme));
}
