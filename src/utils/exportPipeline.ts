import { writePsd } from 'ag-psd';
import { SeoMetadata, StockStandard } from '../types/studio';
import { extractSvgLayers, rgbToHex, toggleSvgLayerVisibility } from './svgColors';
import { parseViewBoxDimensions } from './svgSanitizer';

/**
 * Triggers a clean browser download from a Blob without popup windows.
 */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function slugifyFilename(name: string): string {
  const cleaned = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return cleaned || 'vectorforge-design';
}

/**
 * Renders an SVG string onto an HTMLCanvasElement at the requested pixel dimensions.
 * Handles transparent PNG or solid-backed JPG cleanly.
 */
export function renderSvgToCanvas(
  svg: string,
  width: number,
  height: number,
  options?: { backgroundColor?: string; qualityScale?: number }
): Promise<HTMLCanvasElement> {
  return new Promise((resolve, reject) => {
    const scale = options?.qualityScale ?? 1;
    const outW = Math.max(1, Math.round(width * scale));
    const outH = Math.max(1, Math.round(height * scale));

    // Ensure explicit width/height attributes matching target aspect for crisp browser decode
    const openMatch = svg.match(/^<svg\b[^>]*>/i);
    const dims = openMatch ? parseViewBoxDimensions(openMatch[0]) : { width: outW, height: outH, viewBox: `0 0 ${outW} ${outH}` };
    let sizedSvg = svg;
    if (openMatch) {
      let tag = openMatch[0]
        .replace(/\s+width\s*=\s*["'][^"']*["']/gi, '')
        .replace(/\s+height\s*=\s*["'][^"']*["']/gi, '');
      tag = tag.replace(/^<svg/i, `<svg width="${dims.width}" height="${dims.height}"`);
      if (!/\bxmlns\s*=/i.test(tag)) {
        tag = tag.replace(/^<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
      }
      sizedSvg = tag + svg.slice(openMatch[0].length);
    }

    const blob = new Blob([sizedSvg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.crossOrigin = 'anonymous';

    const timer = setTimeout(() => {
      URL.revokeObjectURL(url);
      reject(new Error('SVG rendering timed out while preparing canvas export.'));
    }, 10000);

    img.onload = () => {
      clearTimeout(timer);
      try {
        const canvas = document.createElement('canvas');
        canvas.width = outW;
        canvas.height = outH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(url);
          reject(new Error('Unable to acquire 2D canvas context.'));
          return;
        }
        if (options?.backgroundColor) {
          ctx.fillStyle = options.backgroundColor;
          ctx.fillRect(0, 0, outW, outH);
        }
        ctx.drawImage(img, 0, 0, outW, outH);
        URL.revokeObjectURL(url);
        resolve(canvas);
      } catch (err) {
        URL.revokeObjectURL(url);
        reject(err instanceof Error ? err : new Error('Failed to draw SVG onto canvas.'));
      }
    };

    img.onerror = () => {
      clearTimeout(timer);
      URL.revokeObjectURL(url);
      reject(new Error('Browser could not decode the SVG markup for raster export.'));
    };

    img.src = url;
  });
}

export async function renderSvgToPngBlob(
  svg: string,
  width: number,
  height: number,
  backgroundColor?: string
): Promise<Blob> {
  const canvas = await renderSvgToCanvas(svg, width, height, { backgroundColor });
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to encode PNG blob.'));
    }, 'image/png');
  });
}

export async function renderSvgToJpgBlob(
  svg: string,
  width: number,
  height: number,
  quality = 0.94
): Promise<Blob> {
  const canvas = await renderSvgToCanvas(svg, width, height, { backgroundColor: '#FFFFFF' });
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to encode JPG blob.'));
      },
      'image/jpeg',
      quality
    );
  });
}

/**
 * Generates a real Adobe Photoshop layered PSD binary file from SVG top-level <g id="..."> groups.
 */
export async function buildLayeredPsdBlob(
  svg: string,
  width: number,
  height: number
): Promise<Blob> {
  // Use crisp 1600px max dimension for fast, reliable browser PSD memory budget
  const scale = Math.min(1, 1600 / Math.max(width, height));
  const psdW = Math.max(1, Math.round(width * scale));
  const psdH = Math.max(1, Math.round(height * scale));

  const compositeCanvas = await renderSvgToCanvas(svg, psdW, psdH);
  const layers = extractSvgLayers(svg);

  const children: Array<{ name: string; canvas: HTMLCanvasElement; opacity: number; blendMode: 'normal' }> = [];

  if (layers.length > 0) {
    // Isolate each top-level layer group by hiding all other named groups
    for (const layer of layers.slice(0, 8)) {
      let isolated = svg;
      for (const other of layers) {
        if (other.id !== layer.id) {
          isolated = toggleSvgLayerVisibility(isolated, other.id, false);
        } else {
          isolated = toggleSvgLayerVisibility(isolated, other.id, true);
        }
      }
      try {
        const layerCanvas = await renderSvgToCanvas(isolated, psdW, psdH);
        children.push({
          name: layer.label,
          canvas: layerCanvas,
          opacity: 1,
          blendMode: 'normal',
        });
      } catch {
        // Skip layer if isolation fails so full composite PSD still succeeds
      }
    }
  }

  if (children.length === 0) {
    children.push({
      name: 'Vector Artwork',
      canvas: compositeCanvas,
      opacity: 1,
      blendMode: 'normal',
    });
  }

  const buffer = writePsd({
    width: psdW,
    height: psdH,
    canvas: compositeCanvas,
    children,
  });

  return new Blob([buffer], { type: 'application/octet-stream' });
}

/**
 * Extracts dominant hex colors directly from an uploaded/pasted reference image via canvas quantization.
 */
export async function extractPaletteFromImageDataUrl(dataUrl: string, count = 4): Promise<string[]> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const sampleSize = 64;
        const canvas = document.createElement('canvas');
        canvas.width = sampleSize;
        canvas.height = sampleSize;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(['#1E293B', '#0F766E', '#3B82F6', '#F59E0B']);
          return;
        }
        ctx.drawImage(img, 0, 0, sampleSize, sampleSize);
        const data = ctx.getImageData(0, 0, sampleSize, sampleSize).data;

        const buckets = new Map<string, { r: number; g: number; b: number; count: number }>();
        for (let i = 0; i < data.length; i += 4) {
          const a = data[i + 3];
          if (a < 180) continue;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          // Quantize to 32-step grid
          const qr = Math.round(r / 32) * 32;
          const qg = Math.round(g / 32) * 32;
          const qb = Math.round(b / 32) * 32;
          const key = `${qr},${qg},${qb}`;
          const prev = buckets.get(key);
          if (prev) {
            prev.r += r;
            prev.g += g;
            prev.b += b;
            prev.count += 1;
          } else {
            buckets.set(key, { r, g, b, count: 1 });
          }
        }

        const sorted = Array.from(buckets.values())
          .sort((a, b) => b.count - a.count)
          .map((bucket) => ({
            hex: rgbToHex(bucket.r / bucket.count, bucket.g / bucket.count, bucket.b / bucket.count),
            r: bucket.r / bucket.count,
            g: bucket.g / bucket.count,
            b: bucket.b / bucket.count,
          }));

        // Pick visually distinct colors
        const chosen: Array<{ hex: string; r: number; g: number; b: number }> = [];
        for (const candidate of sorted) {
          if (chosen.length >= count) break;
          const isDistinct = chosen.every((c) => {
            const dr = c.r - candidate.r;
            const dg = c.g - candidate.g;
            const db = c.b - candidate.b;
            return Math.sqrt(dr * dr + dg * dg + db * db) > 48;
          });
          if (isDistinct) chosen.push(candidate);
        }

        const fallback = chosen.length > 0 ? chosen.map((c) => c.hex) : sorted.slice(0, count).map((c) => c.hex);
        resolve(fallback.length > 0 ? fallback : ['#0F172A', '#0F766E', '#3B82F6', '#D97706']);
      } catch {
        resolve(['#0F172A', '#0F766E', '#3B82F6', '#D97706']);
      }
    };
    img.onerror = () => resolve(['#0F172A', '#0F766E', '#3B82F6', '#D97706']);
    img.src = dataUrl;
  });
}

/**
 * Generates agency-formatted CSV metadata (Freepik, Adobe Stock, Shutterstock).
 */
export function buildSeoCsv(filenameBase: string, seo: SeoMetadata, standard: StockStandard): string {
  const esc = (val: string) => `"${val.replace(/"/g, '""')}"`;
  const keywordsStr = seo.keywords.join(', ');

  if (standard === 'Adobe') {
    return [
      'Filename,Title,Keywords,Category',
      [esc(`${filenameBase}.eps`), esc(seo.title), esc(keywordsStr), esc(seo.category || 'Graphic Resources')].join(','),
    ].join('\n');
  }

  if (standard === 'Shutter') {
    return [
      'Filename,Description,Keywords,Categories',
      [esc(`${filenameBase}.eps`), esc(seo.description || seo.title), esc(keywordsStr), esc(seo.category || 'Abstract')].join(','),
    ].join('\n');
  }

  // Freepik
  return [
    'File name,Title,Keywords,Prompt',
    [esc(`${filenameBase}.eps`), esc(seo.title), esc(keywordsStr), esc(seo.description)].join(','),
  ].join('\n');
}
