/**
 * Pure TypeScript SVG -> EPS 10 (PostScript Level 3 / EPSF-3.0) vector converter.
 * Supports rect, circle, ellipse, line, polyline, polygon, path (M,L,H,V,C,S,Q,Z),
 * basic text, linearGradient solid fallback stops, fill/stroke colors, and viewBox scaling.
 */

import { parseViewBoxDimensions } from './svgSanitizer';
import { normalizeHex } from './svgColors';

function hexToPsRgb(hex: string): string {
  const norm = normalizeHex(hex);
  if (!norm) return '0 0 0';
  const r = parseInt(norm.slice(1, 3), 16) / 255;
  const g = parseInt(norm.slice(3, 5), 16) / 255;
  const b = parseInt(norm.slice(5, 7), 16) / 255;
  return `${r.toFixed(4)} ${g.toFixed(4)} ${b.toFixed(4)}`;
}

function getAttr(tag: string, name: string): string | null {
  const re = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i');
  const m = tag.match(re);
  if (m) return m[1] ?? m[2] ?? null;

  // Check inline style="fill:#fff;stroke:#000"
  const styleMatch = tag.match(/\bstyle\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
  if (styleMatch) {
    const styleStr = styleMatch[1] ?? styleMatch[2] ?? '';
    const propRe = new RegExp(`(?:^|;)\\s*${name}\\s*:\\s*([^;]+)`, 'i');
    const pm = styleStr.match(propRe);
    if (pm) return pm[1].trim();
  }
  return null;
}

function resolveColor(raw: string | null, gradStops: Map<string, string>): string | null {
  if (!raw) return null;
  const v = raw.trim();
  if (v === 'none' || v === 'transparent') return null;
  if (v.startsWith('url(#')) {
    const id = v.slice(5, -1).replace(/["']/g, '');
    return gradStops.get(id) ?? '#334155';
  }
  if (v === 'white') return '#FFFFFF';
  if (v === 'black') return '#000000';
  const hex = normalizeHex(v);
  if (hex) return hex;
  const rgbMatch = v.match(/rgb\(\s*(\d+),\s*(\d+),\s*(\d+)\s*\)/i);
  if (rgbMatch) {
    const toHex = (s: string) => Math.max(0, Math.min(255, parseInt(s, 10))).toString(16).padStart(2, '0');
    return `#${toHex(rgbMatch[1])}${toHex(rgbMatch[2])}${toHex(rgbMatch[3])}`.toUpperCase();
  }
  return null;
}

function extractGradientFallbackMap(svg: string): Map<string, string> {
  const map = new Map<string, string>();
  const gradRe = /<(linearGradient|radialGradient)\b([^>]*)>([\s\S]*?)<\/\1>/gi;
  let m: RegExpExecArray | null;
  while ((m = gradRe.exec(svg)) !== null) {
    const id = getAttr(m[2], 'id');
    if (!id) continue;
    const stopMatch = m[3].match(/stop-color\s*[:=]\s*["']?\s*(#[0-9a-fA-F]{3,6})/i);
    if (stopMatch) {
      const hex = normalizeHex(stopMatch[1]);
      if (hex) map.set(id, hex);
    }
  }
  return map;
}

function escapePsString(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/[^\x20-\x7E]/g, '');
}

function svgPathToPs(d: string, vbHeight: number): string {
  const tokens = d.match(/[a-df-zA-DF-Z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g);
  if (!tokens) return '';

  const commands: string[] = [];
  let i = 0;
  let cmd = '';
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;
  let lastC2x = 0;
  let lastC2y = 0;

  const num = () => parseFloat(tokens[i++]);
  const py = (y: number) => (vbHeight - y).toFixed(2);
  const px = (x: number) => x.toFixed(2);
  const isCmd = (t: string | undefined) => !!t && /^[a-df-zA-DF-Z]$/.test(t);

  while (i < tokens.length) {
    if (isCmd(tokens[i])) cmd = tokens[i++];
    if (!cmd) break;

    switch (cmd) {
      case 'M': {
        cx = num(); cy = num(); sx = cx; sy = cy;
        commands.push(`${px(cx)} ${py(cy)} moveto`);
        cmd = 'L';
        break;
      }
      case 'm': {
        cx += num(); cy += num(); sx = cx; sy = cy;
        commands.push(`${px(cx)} ${py(cy)} moveto`);
        cmd = 'l';
        break;
      }
      case 'L': {
        cx = num(); cy = num();
        commands.push(`${px(cx)} ${py(cy)} lineto`);
        break;
      }
      case 'l': {
        cx += num(); cy += num();
        commands.push(`${px(cx)} ${py(cy)} lineto`);
        break;
      }
      case 'H': {
        cx = num();
        commands.push(`${px(cx)} ${py(cy)} lineto`);
        break;
      }
      case 'h': {
        cx += num();
        commands.push(`${px(cx)} ${py(cy)} lineto`);
        break;
      }
      case 'V': {
        cy = num();
        commands.push(`${px(cx)} ${py(cy)} lineto`);
        break;
      }
      case 'v': {
        cy += num();
        commands.push(`${px(cx)} ${py(cy)} lineto`);
        break;
      }
      case 'C': {
        const x1 = num(); const y1 = num();
        const x2 = num(); const y2 = num();
        cx = num(); cy = num();
        lastC2x = x2; lastC2y = y2;
        commands.push(`${px(x1)} ${py(y1)} ${px(x2)} ${py(y2)} ${px(cx)} ${py(cy)} curveto`);
        break;
      }
      case 'c': {
        const x1 = cx + num(); const y1 = cy + num();
        const x2 = cx + num(); const y2 = cy + num();
        cx += num(); cy += num();
        lastC2x = x2; lastC2y = y2;
        commands.push(`${px(x1)} ${py(y1)} ${px(x2)} ${py(y2)} ${px(cx)} ${py(cy)} curveto`);
        break;
      }
      case 'S': {
        const x1 = 2 * cx - lastC2x; const y1 = 2 * cy - lastC2y;
        const x2 = num(); const y2 = num();
        cx = num(); cy = num();
        lastC2x = x2; lastC2y = y2;
        commands.push(`${px(x1)} ${py(y1)} ${px(x2)} ${py(y2)} ${px(cx)} ${py(cy)} curveto`);
        break;
      }
      case 'Q': {
        const qx = num(); const qy = num();
        const ex = num(); const ey = num();
        const c1x = cx + (2 / 3) * (qx - cx);
        const c1y = cy + (2 / 3) * (qy - cy);
        const c2x = ex + (2 / 3) * (qx - ex);
        const c2y = ey + (2 / 3) * (qy - ey);
        cx = ex; cy = ey;
        lastC2x = c2x; lastC2y = c2y;
        commands.push(`${px(c1x)} ${py(c1y)} ${px(c2x)} ${py(c2y)} ${px(cx)} ${py(cy)} curveto`);
        break;
      }
      case 'A':
      case 'a': {
        // Skip arc radii/flags and draw smooth line endpoint approximation so EPS remains strictly valid
        num(); num(); num(); num(); num();
        const nx = num(); const ny = num();
        if (cmd === 'a') { cx += nx; cy += ny; } else { cx = nx; cy = ny; }
        commands.push(`${px(cx)} ${py(cy)} lineto`);
        break;
      }
      case 'Z':
      case 'z': {
        cx = sx; cy = sy;
        commands.push('closepath');
        cmd = '';
        break;
      }
      default: {
        i++;
        break;
      }
    }
  }

  return commands.join('\n');
}

function emitFillAndStroke(
  fillHex: string | null,
  strokeHex: string | null,
  strokeWidth: number
): string {
  const parts: string[] = [];
  if (fillHex && strokeHex) {
    parts.push(`gsave ${hexToPsRgb(fillHex)} setrgbcolor fill grestore`);
    parts.push(`${strokeWidth.toFixed(2)} setlinewidth ${hexToPsRgb(strokeHex)} setrgbcolor stroke`);
  } else if (fillHex) {
    parts.push(`${hexToPsRgb(fillHex)} setrgbcolor fill`);
  } else if (strokeHex) {
    parts.push(`${strokeWidth.toFixed(2)} setlinewidth ${hexToPsRgb(strokeHex)} setrgbcolor stroke`);
  }
  return parts.join('\n');
}

export function convertSvgToEps10(svg: string, title = 'VectorForge Design'): string {
  const openMatch = svg.match(/<svg\b[^>]*>/i);
  const { width, height } = openMatch
    ? parseViewBoxDimensions(openMatch[0])
    : { width: 1200, height: 900 };

  const gradMap = extractGradientFallbackMap(svg);
  const lines: string[] = [
    '%!PS-Adobe-3.0 EPSF-3.0',
    `%%Creator: VectorForge Studio`,
    `%%Title: ${escapePsString(title)}`,
    `%%BoundingBox: 0 0 ${width} ${height}`,
    `%%HiResBoundingBox: 0.0 0.0 ${width.toFixed(1)} ${height.toFixed(1)}`,
    '%%LanguageLevel: 3',
    '%%DocumentData: Clean7Bit',
    '%%EndComments',
    'gsave',
    '1 setlinejoin 1 setlinecap',
  ];

  // Iterate primitives in document order (skipping defs blocks)
  const body = svg.replace(/<defs\b[\s\S]*?<\/defs>/gi, '');
  const primitiveRe = /<(rect|circle|ellipse|line|polygon|polyline|path)\b([^>]*?)\/?>|<text\b([^>]*)>([\s\S]*?)<\/text>/gi;
  let m: RegExpExecArray | null;

  while ((m = primitiveRe.exec(body)) !== null) {
    if (m[1]) {
      const tag = m[1].toLowerCase();
      const attrs = m[2];
      const fillAttr = getAttr(attrs, 'fill');
      const strokeAttr = getAttr(attrs, 'stroke');
      const fillHex = fillAttr === null ? '#000000' : resolveColor(fillAttr, gradMap);
      const strokeHex = resolveColor(strokeAttr, gradMap);
      const strokeWidth = parseFloat(getAttr(attrs, 'stroke-width') || '1') || 1;

      if (!fillHex && !strokeHex) continue;

      if (tag === 'rect') {
        const x = parseFloat(getAttr(attrs, 'x') || '0');
        const y = parseFloat(getAttr(attrs, 'y') || '0');
        const w = parseFloat(getAttr(attrs, 'width') || '0');
        const h = parseFloat(getAttr(attrs, 'height') || '0');
        if (w <= 0 || h <= 0) continue;
        const py = height - y - h;
        lines.push(`newpath ${x.toFixed(2)} ${py.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} rectfill`.replace(
          'rectfill',
          strokeHex ? 'moveto' : ''
        ));
        lines.pop();
        lines.push(
          `newpath ${x.toFixed(2)} ${py.toFixed(2)} moveto ${(x + w).toFixed(2)} ${py.toFixed(2)} lineto ${(x + w).toFixed(2)} ${(py + h).toFixed(2)} lineto ${x.toFixed(2)} ${(py + h).toFixed(2)} lineto closepath`
        );
        lines.push(emitFillAndStroke(fillHex, strokeHex, strokeWidth));
      } else if (tag === 'circle') {
        const cx = parseFloat(getAttr(attrs, 'cx') || '0');
        const cy = parseFloat(getAttr(attrs, 'cy') || '0');
        const r = parseFloat(getAttr(attrs, 'r') || '0');
        if (r <= 0) continue;
        lines.push(`newpath ${cx.toFixed(2)} ${(height - cy).toFixed(2)} ${r.toFixed(2)} 0 360 arc closepath`);
        lines.push(emitFillAndStroke(fillHex, strokeHex, strokeWidth));
      } else if (tag === 'ellipse') {
        const cx = parseFloat(getAttr(attrs, 'cx') || '0');
        const cy = parseFloat(getAttr(attrs, 'cy') || '0');
        const rx = parseFloat(getAttr(attrs, 'rx') || '0');
        const ry = parseFloat(getAttr(attrs, 'ry') || '0');
        if (rx <= 0 || ry <= 0) continue;
        lines.push(`gsave ${cx.toFixed(2)} ${(height - cy).toFixed(2)} translate ${rx.toFixed(2)} ${ry.toFixed(2)} scale newpath 0 0 1 0 360 arc closepath grestore`);
        lines.push(emitFillAndStroke(fillHex, strokeHex, strokeWidth));
      } else if (tag === 'line') {
        const x1 = parseFloat(getAttr(attrs, 'x1') || '0');
        const y1 = parseFloat(getAttr(attrs, 'y1') || '0');
        const x2 = parseFloat(getAttr(attrs, 'x2') || '0');
        const y2 = parseFloat(getAttr(attrs, 'y2') || '0');
        lines.push(`newpath ${x1.toFixed(2)} ${(height - y1).toFixed(2)} moveto ${x2.toFixed(2)} ${(height - y2).toFixed(2)} lineto`);
        if (strokeHex) {
          lines.push(`${strokeWidth.toFixed(2)} setlinewidth ${hexToPsRgb(strokeHex)} setrgbcolor stroke`);
        }
      } else if (tag === 'polygon' || tag === 'polyline') {
        const ptsRaw = getAttr(attrs, 'points') || '';
        const nums = ptsRaw.match(/[-+]?(?:\d+\.?\d*|\.\d+)/g);
        if (!nums || nums.length < 4) continue;
        const cmds: string[] = ['newpath'];
        for (let k = 0; k + 1 < nums.length; k += 2) {
          const px = parseFloat(nums[k]).toFixed(2);
          const py = (height - parseFloat(nums[k + 1])).toFixed(2);
          cmds.push(`${px} ${py} ${k === 0 ? 'moveto' : 'lineto'}`);
        }
        if (tag === 'polygon') cmds.push('closepath');
        lines.push(cmds.join(' '));
        lines.push(emitFillAndStroke(tag === 'polyline' ? null : fillHex, strokeHex, strokeWidth));
      } else if (tag === 'path') {
        const d = getAttr(attrs, 'd') || '';
        const psPath = svgPathToPs(d, height);
        if (!psPath) continue;
        lines.push(`newpath\n${psPath}`);
        lines.push(emitFillAndStroke(fillHex, strokeHex, strokeWidth));
      }
    } else if (m[3] !== undefined) {
      const attrs = m[3];
      const textBody = m[4].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
      if (!textBody) continue;
      const x = parseFloat(getAttr(attrs, 'x') || '0');
      const y = parseFloat(getAttr(attrs, 'y') || '0');
      const fontSize = parseFloat(getAttr(attrs, 'font-size') || '16') || 16;
      const fillHex = resolveColor(getAttr(attrs, 'fill') || '#111827', gradMap) || '#111827';
      lines.push(
        `/Helvetica findfont ${fontSize.toFixed(1)} scalefont setfont ${hexToPsRgb(fillHex)} setrgbcolor ${x.toFixed(2)} ${(height - y).toFixed(2)} moveto (${escapePsString(textBody)}) show`
      );
    }
  }

  lines.push('grestore', 'showpage', '%%EOF');
  return lines.join('\n');
}

export function estimateByteSize(content: string): number {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(content).byteLength;
  }
  return Buffer.byteLength(content, 'utf8');
}

export function formatKb(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb >= 1024) return `${(kb / 1024).toFixed(2)} MB`;
  return `${kb.toFixed(1)} KB`;
}
