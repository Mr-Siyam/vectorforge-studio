import test from 'node:test';
import assert from 'node:assert/strict';
import { extractSvgFromText, sanitizeAndNormalizeSvg, stripSvgFilters } from './svgSanitizer';

test('extractSvgFromText extracts SVG from markdown code fences', () => {
  const raw = 'Here is your graphic:\n```svg\n<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="#123456"/></svg>\n```\nDone.';
  const extracted = extractSvgFromText(raw);
  assert.equal(extracted.startsWith('<svg'), true);
  assert.equal(extracted.endsWith('</svg>'), true);
});

test('sanitizeAndNormalizeSvg strips scripts, event handlers, foreignObject, and adds xmlns/viewBox', () => {
  const dirty = `<svg><script>alert(1)</script><foreignObject><div>bad</div></foreignObject><rect x="0" y="0" width="100" height="50" fill="#fff" onclick="steal()" /></svg>`;
  const result = sanitizeAndNormalizeSvg(dirty, 800, 600);
  assert.equal(result.valid, true);
  assert.equal(result.svg.includes('<script'), false);
  assert.equal(result.svg.includes('foreignObject'), false);
  assert.equal(result.svg.includes('onclick'), false);
  assert.equal(result.svg.includes('xmlns="http://www.w3.org/2000/svg"'), true);
  assert.equal(result.svg.includes('viewBox="0 0 800 600"'), true);
  assert.ok(result.warnings.length >= 2);
});

test('sanitizeAndNormalizeSvg rejects non-SVG text', () => {
  const result = sanitizeAndNormalizeSvg('just plain text with no markup');
  assert.equal(result.valid, false);
  assert.equal(result.svg, '');
});

test('stripSvgFilters removes filter definitions and attributes', () => {
  const withFilter = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><filter id="shadow"><feDropShadow dx="2" dy="2"/></filter></defs><rect width="50" height="50" filter="url(#shadow)" fill="#000"/></svg>`;
  const clean = stripSvgFilters(withFilter);
  assert.equal(clean.includes('<filter'), false);
  assert.equal(clean.includes('filter="url(#shadow)"'), false);
});
