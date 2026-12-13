/** Generates a 50–950 colour scale from a single brand colour (runtime CSS variables). */
function clamp(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)));
}

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return [27, 122, 100];
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

function mix(hex: string, target: number, weight: number): string {
  const [r, g, b] = parseHex(hex);
  return `#${[r, g, b]
    .map((channel) => clamp(channel + (target - channel) * weight).toString(16).padStart(2, "0"))
    .join("")}`;
}

const STEPS: [number, number][] = [
  [50, 0.93],
  [100, 0.84],
  [200, 0.66],
  [300, 0.46],
  [400, 0.26],
  [500, 0.1],
  [600, 0],
  [700, 0.14],
  [800, 0.3],
  [900, 0.46],
  [950, 0.68],
];

export function colorScale(hex: string): Record<string, string> {
  const scale: Record<string, string> = {};
  for (const [step, weight] of STEPS) {
    scale[step] = weight === 0 ? mix(hex, 0, 0) : mix(hex, step < 600 ? 255 : 0, weight);
  }
  return scale;
}

/** CSS custom properties that re-theme every brand-* / gold-* utility. */
export function themeVars(primary: string, accent: string): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const [step, value] of Object.entries(colorScale(primary))) {
    vars[`--color-brand-${step}`] = value;
  }
  for (const [step, value] of Object.entries(colorScale(accent))) {
    vars[`--color-gold-${step}`] = value;
  }
  return vars;
}
