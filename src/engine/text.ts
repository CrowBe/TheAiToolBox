export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function initials(name: string): string {
  const words = name
    .replace(/[^A-Za-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "?";
  const first = words[0] ?? "";
  const second = words[1];
  const chars = second ? `${first.slice(0, 1)}${second.slice(0, 1)}` : first.slice(0, 2);
  return chars.toUpperCase();
}

/** Favicon from the product's own origin. Callers fall back to initials. */
export function faviconSrc(website: string): string | null {
  try {
    const url = new URL(website);
    if (url.protocol !== "https:") return null;
    return `${url.origin}/favicon.ico`;
  } catch {
    return null;
  }
}

export function siteHostname(website: string): string {
  try {
    return new URL(website).hostname.replace(/^www\./, "");
  } catch {
    return website;
  }
}

function relativeLuminance(hex: string): number {
  const r = Number.parseInt(hex.slice(1, 3), 16) / 255;
  const g = Number.parseInt(hex.slice(3, 5), 16) / 255;
  const b = Number.parseInt(hex.slice(5, 7), 16) / 255;
  const linear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

function contrastRatio(lumA: number, lumB: number): number {
  const light = Math.max(lumA, lumB);
  const dark = Math.min(lumA, lumB);
  return (light + 0.05) / (dark + 0.05);
}

const DARK_INK = "#05070a";
const LIGHT_INK = "#ffffff";
const DARK_INK_LUM = relativeLuminance(DARK_INK);
const LIGHT_INK_LUM = relativeLuminance(LIGHT_INK);

export function inkForHex(hex: string): string {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return DARK_INK;
  const lum = relativeLuminance(hex);
  return contrastRatio(lum, DARK_INK_LUM) >= contrastRatio(lum, LIGHT_INK_LUM)
    ? DARK_INK
    : LIGHT_INK;
}

export function countLabel(count: number, noun: { one: string; other: string }): string {
  return `${count.toLocaleString("en")} ${count === 1 ? noun.one : noun.other}`;
}
