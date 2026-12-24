import test from 'node:test';
import assert from 'node:assert/strict';
import { convertSvgToEps10 } from './svgToEps';

test('convertSvgToEps10 produces valid EPSF-3.0 PostScript output with bounding box and primitives', () => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 500">
    <rect x="0" y="0" width="1000" height="500" fill="#FFFFFF"/>
    <circle cx="500" cy="250" r="100" fill="#0F766E" stroke="#18181B" stroke-width="4"/>
    <path d="M 100 100 L 200 150 Q 250 200 300 100 Z" fill="#FDE000"/>
    <text x="500" y="420" font-size="32" fill="#111827">Strategy</text>
  </svg>`;
  const eps = convertSvgToEps10(svg, 'Sample Diagram');
  assert.equal(eps.startsWith('%!PS-Adobe-3.0 EPSF-3.0'), true);
  assert.equal(eps.includes('%%BoundingBox: 0 0 1000 500'), true);
  assert.equal(eps.includes('arc closepath'), true);
  assert.equal(eps.includes('curveto'), true);
  assert.equal(eps.includes('(Strategy) show'), true);
  assert.equal(eps.trimEnd().endsWith('%%EOF'), true);
});
