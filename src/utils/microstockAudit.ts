import { AuditIssue, STOCK_STANDARD_RULES, StockStandard, VectorAuditReport } from '../types/studio';
import { parseViewBoxDimensions } from './svgSanitizer';

const PLACEHOLDER_TERMS = [
  'lorem ipsum',
  'dolor sit amet',
  'short header',
  'placeholder text',
  'your text here',
  'insert title',
  'sample headline',
  'consectetur adipiscing',
];

const TRADEMARK_RISK_TERMS = [
  'apple inc',
  'coca-cola',
  'coca cola',
  'nike',
  'adidas',
  'starbucks',
  'disney',
  'marvel',
  'google',
  'microsoft',
  'iphone',
  'macbook',
  'facebook',
  'instagram',
  'youtube',
  'tesla',
  'gucci',
  'louis vuitton',
  'ferrari',
];

export function runMicrostockAudit(
  svg: string,
  targetWidth: number,
  targetHeight: number,
  standard: StockStandard
): VectorAuditReport {
  const issues: AuditIssue[] = [];
  const rules = STOCK_STANDARD_RULES[standard];

  if (!svg || !/<svg\b/i.test(svg)) {
    return {
      epsSafe: false,
      trademarkFree: true,
      status: 'fail',
      width: targetWidth,
      height: targetHeight,
      megapixels: Number(((targetWidth * targetHeight) / 1_000_000).toFixed(1)),
      nodeCount: 0,
      pathCount: 0,
      textCount: 0,
      layerCount: 0,
      hasFilters: false,
      hasEmbeddedRaster: false,
      issues: [
        {
          severity: 'error',
          code: 'EMPTY_SVG',
          message: 'No valid SVG markup available to audit.',
          fixHint: 'Run generation again or choose a sample design.',
        },
      ],
    };
  }

  const openMatch = svg.match(/<svg\b[^>]*>/i);
  const dims = openMatch
    ? parseViewBoxDimensions(openMatch[0])
    : { width: targetWidth, height: targetHeight, viewBox: `0 0 ${targetWidth} ${targetHeight}` };

  const megapixels = Number(((targetWidth * targetHeight) / 1_000_000).toFixed(1));
  const pathCount = (svg.match(/<(path|rect|circle|ellipse|polygon|polyline|line)\b/gi) || []).length;
  const textCount = (svg.match(/<text\b/gi) || []).length;
  const layerCount = (svg.match(/<g\b[^>]*\bid\s*=/gi) || []).length;
  const nodeCount = pathCount + textCount;

  const hasFilters = /<filter\b|\bfilter\s*=\s*["']url\(/i.test(svg);
  const hasEmbeddedRaster = /<image\b|data:image\/(?:png|jpeg|webp)/i.test(svg);
  const hasForeignObject = /<foreignObject\b/i.test(svg);
  const hasMaskOpacity = /<mask\b/i.test(svg);

  // Extract visible text content for copy / trademark scanning
  const textContent = (svg.match(/<text\b[^>]*>([\s\S]*?)<\/text>/gi) || [])
    .map((block) => block.replace(/<[^>]+>/g, ' '))
    .join(' ')
    .toLowerCase();

  let trademarkFree = true;
  for (const term of TRADEMARK_RISK_TERMS) {
    const wordRe = new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
    if (wordRe.test(textContent)) {
      trademarkFree = false;
      issues.push({
        severity: 'error',
        code: 'TRADEMARK_RISK',
        message: `Potential brand term detected in text: "${term}".`,
        fixHint: 'Replace brand names with generic commercial copy via AI Edit.',
      });
    }
  }

  for (const phrase of PLACEHOLDER_TERMS) {
    if (textContent.includes(phrase)) {
      issues.push({
        severity: 'warning',
        code: 'PLACEHOLDER_COPY',
        message: `Placeholder phrase detected: "${phrase}".`,
        fixHint: 'Agencies often reject template text; rewrite via AI Edit.',
      });
    }
  }

  if (hasEmbeddedRaster) {
    issues.push({
      severity: 'error',
      code: 'EMBEDDED_RASTER',
      message: 'Embedded raster bitmap found inside SVG.',
      fixHint: 'Pure vector EPS files on ' + standard + ' cannot contain embedded rasters.',
    });
  }

  if (hasForeignObject) {
    issues.push({
      severity: 'error',
      code: 'FOREIGN_OBJECT',
      message: 'Unsupported <foreignObject> tag detected.',
      fixHint: 'Sanitize SVG to pure primitives before exporting.',
    });
  }

  if (hasFilters) {
    issues.push({
      severity: 'warning',
      code: 'SVG_FILTER_EFFECT',
      message: 'SVG <filter> effects detected (drop shadow / blur).',
      fixHint: 'Click "Strip Filters" before EPS 10 export so shadows do not rasterize.',
    });
  }

  if (hasMaskOpacity) {
    issues.push({
      severity: 'info',
      code: 'SVG_MASK_USAGE',
      message: 'Uses SVG <mask> elements; verify transparency flattening in EPS 10.',
      fixHint: 'Preview exported EPS or convert using Inkscape flatten transparency.',
    });
  }

  if (megapixels < rules.minMegapixels) {
    issues.push({
      severity: 'error',
      code: 'LOW_RESOLUTION',
      message: `Companion JPG resolution (${megapixels} MP) is below ${standard} minimum (${rules.minMegapixels} MP).`,
      fixHint: 'Select a standard high-resolution aspect ratio preset.',
    });
  }

  if (pathCount === 0) {
    issues.push({
      severity: 'error',
      code: 'NO_GEOMETRY',
      message: 'No vector shape primitives found in SVG.',
      fixHint: 'Regenerate artwork or verify SVG syntax.',
    });
  }

  if (textCount > 0) {
    issues.push({
      severity: 'info',
      code: 'LIVE_TEXT_PRESENT',
      message: `${textCount} live <text> element(s) detected.`,
      fixHint: 'Convert fonts to outlines in Illustrator/Inkscape before final agency upload.',
    });
  }

  const hasError = issues.some((i) => i.severity === 'error');
  const hasWarn = issues.some((i) => i.severity === 'warning');
  const epsSafe = !hasEmbeddedRaster && !hasForeignObject && !hasFilters && pathCount > 0;

  return {
    epsSafe,
    trademarkFree,
    status: hasError ? 'fail' : hasWarn ? 'warn' : 'pass',
    width: targetWidth || dims.width,
    height: targetHeight || dims.height,
    megapixels,
    nodeCount,
    pathCount,
    textCount,
    layerCount,
    hasFilters,
    hasEmbeddedRaster,
    issues,
  };
}
