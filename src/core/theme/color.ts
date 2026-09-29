export function hsvToHex(h: number, s: number, v: number): string {
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
  };
  const toHex = (x: number) =>
    Math.round(x * 255)
      .toString(16)
      .padStart(2, "0");
  return `#${toHex(f(5))}${toHex(f(3))}${toHex(f(1))}`;
}

export function hexToHsv(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").slice(0, 6);
  if (clean.length !== 6) return [0, 0, 1];
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h = Math.round(h * 60);
    if (h < 0) h += 360;
  }
  return [h, max === 0 ? 0 : d / max, max];
}

/** Relative luminance (0 = black, 1 = white) of a hex colour. */
export function getLuminance(hex: string): number {
  const clean = hex.replace("#", "").slice(0, 6);
  if (clean.length !== 6) return 0;
  const [r, g, b] = [0, 2, 4].map((i) => {
    const v = parseInt(clean.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** "#fff" or "#000", whichever reads better on the given background. */
export function contrastText(bgHex: string): string {
  return getLuminance(bgHex) > 0.35 ? "#000" : "#fff";
}

/** Inverts a colour's lightness for the opposite colour mode, preserving hue and saturation. */
export function invertForMode(hex: string): string {
  const [h, s, v] = hexToHsv(hex);
  const newV = Math.max(0.08, Math.min(0.95, 1 - v));
  const newS = newV > 0.85 ? s * 0.6 : s;
  return hsvToHex(h, newS, newV);
}

export function isHexColor(value: string): boolean {
  return /^#[0-9a-f]{6}$/i.test(value);
}

/** `a` moved towards `b` by `amount` (0–1), per channel. */
export function mixColors(a: string, b: string, amount: number): string {
  const channel = (hex: string, i: number) => parseInt(hex.replace("#", "").slice(i, i + 2), 16);
  const out = [0, 2, 4].map((i) =>
    Math.round(channel(a, i) + (channel(b, i) - channel(a, i)) * amount)
      .toString(16)
      .padStart(2, "0"),
  );
  return `#${out.join("")}`;
}

/** `#rrggbb` plus an alpha channel, e.g. for overlays. */
export function withAlpha(hex: string, alpha: number): string {
  const a = Math.round(Math.min(1, Math.max(0, alpha)) * 255);
  return `${hex}${a.toString(16).padStart(2, "0")}`;
}
