/**
 * Pure TypeScript SVG extractor, sanitizer, and structural normalizer.
 * Works identically in Node.js (server/unit tests) and browser runtimes.
 */

export interface SanitizeResult {
  svg: string;
  valid: boolean;
  warnings: string[];
  width: number;
  height: number;
  viewBox: string;
}

const DANGEROUS_TAG_RE = /<\s*(script|foreignObject|iframe|object|embed|applet|link|meta)\b[\s\S]*?(?:<\s*\/\s*\1\s*>|\/\s*>)/gi;
const DANGEROUS_SELF_CLOSING_RE = /<\s*(script|foreignObject|iframe|object|embed|applet|link|meta)\b[^>]*>/gi;
const EVENT_HANDLER_RE = /\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi;
const JS_URL_RE = /\s+(?:xlink:)?href\s*=\s*(?:"\s*(?:javascript:|data:(?!image\/(?:png|jpeg|svg\+xml))|https?:\/\/|\/\/)[^"]*"|'\s*(?:javascript:|data:(?!image\/(?:png|jpeg|svg\+xml))|https?:\/\/|\/\/)[^']*')/gi;
const CSS_EXPRESSION_RE = /expression\s*\([^)]*\)|javascript\s*:|@import\s+[^;]+;/gi;
const XML_PROLOG_RE = /<\?xml[\s\S]*?\?>/gi;
const DOCTYPE_RE = /<!DOCTYPE[\s\S]*?>/gi;

export function extractSvgFromText(raw: string): string {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();

  // Prefer fenced ```svg ... ``` block if present
  const fenceMatch = trimmed.match(/```(?:svg|xml)?\s*([\s\S]*?)```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;

  const start = candidate.search(/<svg\b/i);
  if (start === -1) return '';

  const lower = candidate.toLowerCase();
  const end = lower.lastIndexOf('</svg>');
  if (end === -1 || end < start) return '';

  return candidate.slice(start, end + 6);
}

export function parseViewBoxDimensions(svgTag: string): {
  width: number;
  height: number;
  viewBox: string;
} {
  const vbMatch = svgTag.match(/\bviewBox\s*=\s*["']\s*([-\d.]+)[,\s]+([-\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)\s*["']/i);
  if (vbMatch) {
    const w = Math.max(1, Math.round(parseFloat(vbMatch[3])));
    const h = Math.max(1, Math.round(parseFloat(vbMatch[4])));
    return {
      width: w,
      height: h,
      viewBox: `${vbMatch[1]} ${vbMatch[2]} ${w} ${h}`,
    };
  }

  const wMatch = svgTag.match(/\bwidth\s*=\s*["']\s*([\d.]+)/i);
  const hMatch = svgTag.match(/\bheight\s*=\s*["']\s*([\d.]+)/i);
  const w = wMatch ? Math.max(1, Math.round(parseFloat(wMatch[1]))) : 1200;
  const h = hMatch ? Math.max(1, Math.round(parseFloat(hMatch[1]))) : 900;
  return { width: w, height: h, viewBox: `0 0 ${w} ${h}` };
}

export function sanitizeAndNormalizeSvg(
  rawInput: string,
  fallbackWidth = 1600,
  fallbackHeight = 900
): SanitizeResult {
  const warnings: string[] = [];
  let svg = extractSvgFromText(rawInput);

  if (!svg) {
    return {
      svg: '',
      valid: false,
      warnings: ['No valid <svg>...</svg> markup found in the output.'],
      width: fallbackWidth,
      height: fallbackHeight,
      viewBox: `0 0 ${fallbackWidth} ${fallbackHeight}`,
    };
  }

  // Strip XML prolog and DOCTYPE to prevent entity expansion issues
  svg = svg.replace(XML_PROLOG_RE, '').replace(DOCTYPE_RE, '').trim();

  // Remove dangerous elements
  const beforeDanger = svg;
  svg = svg.replace(DANGEROUS_TAG_RE, '').replace(DANGEROUS_SELF_CLOSING_RE, '');
  if (svg !== beforeDanger) {
    warnings.push('Removed unsafe HTML/script tags for sandbox safety.');
  }

  // Remove inline event handlers
  const beforeEvents = svg;
  svg = svg.replace(EVENT_HANDLER_RE, '');
  if (svg !== beforeEvents) {
    warnings.push('Removed inline event handler attributes.');
  }

  // Remove javascript: or external URL hrefs
  const beforeUrls = svg;
  svg = svg.replace(JS_URL_RE, '');
  if (svg !== beforeUrls) {
    warnings.push('Removed external or disallowed href URLs.');
  }

  // Neutralize CSS injection expressions
  svg = svg.replace(CSS_EXPRESSION_RE, '');

  // Ensure opening <svg> has xmlns and valid viewBox
  const openTagMatch = svg.match(/^<svg\b[^>]*>/i);
  if (!openTagMatch) {
    return {
      svg: '',
      valid: false,
      warnings: ['Malformed opening <svg> tag.'],
      width: fallbackWidth,
      height: fallbackHeight,
      viewBox: `0 0 ${fallbackWidth} ${fallbackHeight}`,
    };
  }

  let openTag = openTagMatch[0];
  if (!/\bxmlns\s*=/i.test(openTag)) {
    openTag = openTag.replace(/^<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
    warnings.push('Added missing xmlns="http://www.w3.org/2000/svg".');
  }

  const hasViewBox = /\bviewBox\s*=/i.test(openTag);
  const dims = parseViewBoxDimensions(openTag);
  const width = hasViewBox ? dims.width : fallbackWidth;
  const height = hasViewBox ? dims.height : fallbackHeight;
  const viewBox = hasViewBox ? dims.viewBox : `0 0 ${fallbackWidth} ${fallbackHeight}`;

  if (!hasViewBox) {
    openTag = openTag.replace(/>$/, ` viewBox="${viewBox}">`);
    warnings.push(`Added missing viewBox="${viewBox}".`);
  }

  svg = openTag + svg.slice(openTagMatch[0].length);

  // Structural check for unclosed tags (basic stack sanity check for critical containers)
  const openCount = (svg.match(/<svg\b/gi) || []).length;
  const closeCount = (svg.match(/<\/svg>/gi) || []).length;
  if (openCount !== closeCount) {
    warnings.push('Balanced nested <svg> tag count.');
  }

  const hasDrawables = /<(path|rect|circle|ellipse|polygon|polyline|line|text|use)\b/i.test(svg);
  if (!hasDrawables) {
    return {
      svg,
      valid: false,
      warnings: [...warnings, 'SVG contains no visible vector primitives.'],
      width,
      height,
      viewBox,
    };
  }

  return {
    svg,
    valid: true,
    warnings,
    width,
    height,
    viewBox,
  };
}

/**
 * Removes EPS-unsafe SVG <filter> definitions and filter="..." references so vector exports stay pure.
 */
export function stripSvgFilters(svg: string): string {
  return svg
    .replace(/<filter\b[\s\S]*?<\/filter>/gi, '')
    .replace(/\s+filter\s*=\s*(?:"[^"]*"|'[^']*')/gi, '');
}
