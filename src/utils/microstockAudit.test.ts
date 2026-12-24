import test from 'node:test';
import assert from 'node:assert/strict';
import { runMicrostockAudit } from './microstockAudit';

test('runMicrostockAudit passes clean EPS-safe high-res SVG', () => {
  const cleanSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900"><g id="bg"><rect width="1600" height="900" fill="#FFFFFF"/></g><g id="art"><circle cx="800" cy="450" r="120" fill="#0F766E"/></g></svg>`;
  const report = runMicrostockAudit(cleanSvg, 3840, 2160, 'Freepik');
  assert.equal(report.status, 'pass');
  assert.equal(report.epsSafe, true);
  assert.equal(report.trademarkFree, true);
  assert.equal(report.megapixels, 8.3);
});

test('runMicrostockAudit flags filters, placeholder text, and trademark terms', () => {
  const riskySvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900"><defs><filter id="f1"><feDropShadow/></filter></defs><rect width="100" height="100" filter="url(#f1)"/><text x="10" y="20">Lorem ipsum Nike sale</text></svg>`;
  const report = runMicrostockAudit(riskySvg, 3600, 2400, 'Adobe');
  assert.equal(report.status, 'fail');
  assert.equal(report.epsSafe, false);
  assert.equal(report.trademarkFree, false);
  assert.ok(report.issues.some((i) => i.code === 'SVG_FILTER_EFFECT'));
  assert.ok(report.issues.some((i) => i.code === 'PLACEHOLDER_COPY'));
  assert.ok(report.issues.some((i) => i.code === 'TRADEMARK_RISK'));
});

test('runMicrostockAudit flags embedded raster bitmaps as EPS errors', () => {
  const rasterSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000"><rect width="100" height="100" fill="#000"/><image href="data:image/png;base64,AAA" width="50" height="50"/></svg>`;
  const report = runMicrostockAudit(rasterSvg, 3600, 3600, 'Shutter');
  assert.equal(report.epsSafe, false);
  assert.ok(report.issues.some((i) => i.code === 'EMBEDDED_RASTER'));
});
