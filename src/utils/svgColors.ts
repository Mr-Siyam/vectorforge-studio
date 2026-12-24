/**
 * Pure TypeScript color palette extraction and zero-credit hex color swapper for SVGs.
 */

const HEX_COLOR_RE = /#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g;

export function normalizeHex(raw: string): string | null {
  const cleaned = raw.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    return `#${cleaned
      .split('')
      .map((ch) => ch + ch)
      .join('')
      .toUpperCase()}`;
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toUpperCase()}`;
  }
  return null;
}

/**
 * Extracts unique normalized #RRGGBB hex colors appearing in fill, stroke, stop-color,
 * background, or inline style declarations, ordered by frequency descending.
 */
export function extractSvgColors(svg: string, limit = 16): string[] {
  if (!svg) return [];
  const counts = new Map<string, number>();

  let match: RegExpExecArray | null;
  const regex = new RegExp(HEX_COLOR_RE.source, 'g');
  while ((match = regex.exec(svg)) !== null) {
    const normalized = normalizeHex(match[0]);
    if (normalized) {
      counts.set(normalized, (counts.get(normalized) ?? 0) + 1);
    }
  }

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([hex]) => hex);
}

/**
 * Performs simultaneous, collision-safe hex color replacement across an SVG string.
 * Uses temporary sentinel tokens so swapping #FFFFFF <-> #000000 works without clobbering.
 */
export function replaceSvgColors(svg: string, colorMap: Record<string, string>): string {
  const normalizedPairs: Array<{ from: string; to: string; token: string }> = [];
  let idx = 0;

  for (const [rawFrom, rawTo] of Object.entries(colorMap)) {
    const from = normalizeHex(rawFrom);
    const to = normalizeHex(rawTo);
    if (from && to && from !== to) {
      normalizedPairs.push({ from, to, token: `__VF_SWAP_${idx++}__` });
    }
  }

  if (normalizedPairs.length === 0) return svg;

  const lookup = new Map<string, string>();
  for (const pair of normalizedPairs) {
    lookup.set(pair.from, pair.token);
  }

  const tokenized = svg.replace(HEX_COLOR_RE, (match) => {
    const norm = normalizeHex(match);
    if (norm && lookup.has(norm)) {
      return lookup.get(norm)!;
    }
    return match;
  });

  let result = tokenized;
  for (const pair of normalizedPairs) {
    result = result.split(pair.token).join(pair.to);
  }

  return result;
}

/**
 * Parses top-level <g id="..."> layer groups from an SVG string (regex-safe, SSR/Node safe).
 */
export function extractSvgLayers(
  svg: string
): Array<{ id: string; label: string; visible: boolean; elementCount: number }> {
  if (!svg) return [];
  const layers: Array<{ id: string; label: string; visible: boolean; elementCount: number }> = [];
  const groupTagRe = /<g\b([^>]*)>/gi;
  let match: RegExpExecArray | null;
  let fallbackIndex = 1;

  // Match only groups that carry an id attribute or data-layer attribute
  while ((match = groupTagRe.exec(svg)) !== null) {
    const attrs = match[1];
    const idMatch = attrs.match(/\bid\s*=\s*["']([^"']+)["']/i);
    if (!idMatch) continue;
    const id = idMatch[1];
    if (/^clip|^mask|^pattern|^grad/i.test(id)) continue;

    const visible = !/display\s*:\s*none|visibility\s*:\s*hidden|opacity\s*=\s*["']0["']/i.test(attrs);
    const label = id
      .replace(/[-_]+/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());

    if (!layers.some((l) => l.id === id)) {
      layers.push({
        id,
        label: label || `Layer ${fallbackIndex++}`,
        visible,
        elementCount: 1,
      });
    }
    if (layers.length >= 12) break;
  }

  return layers;
}

/**
 * Toggles visibility of a named top-level <g id="..."> group cleanly without losing attributes.
 */
export function toggleSvgLayerVisibility(svg: string, layerId: string, visible: boolean): string {
  const escapedId = layerId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const tagRe = new RegExp(`(<g\\b[^>]*\\bid\\s*=\\s*["']${escapedId}["'][^>]*)(>)`, 'i');

  return svg.replace(tagRe, (_, opening: string, close: string) => {
    const cleaned = opening.replace(/\s+style\s*=\s*["'][^"']*display\s*:\s*none;?[^"']*["']/gi, '');
    const withoutDisplay = cleaned.replace(/\s+display\s*=\s*["'][^"']*["']/gi, '');
    if (visible) {
      return `${withoutDisplay}${close}`;
    }
    return `${withoutDisplay} display="none"${close}`;
  });
}

/**
 * Converts RGB values (0-255) to #RRGGBB uppercase hex.
 */
export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}
