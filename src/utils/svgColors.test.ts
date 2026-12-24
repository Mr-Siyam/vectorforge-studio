import test from 'node:test';
import assert from 'node:assert/strict';
import { extractSvgColors, extractSvgLayers, normalizeHex, replaceSvgColors, toggleSvgLayerVisibility } from './svgColors';

test('normalizeHex normalizes 3-digit and lowercase hex values', () => {
  assert.equal(normalizeHex('#fff'), '#FFFFFF');
  assert.equal(normalizeHex('0f766e'), '#0F766E');
  assert.equal(normalizeHex('not-a-color'), null);
});

test('extractSvgColors returns unique frequency-sorted uppercase hex codes', () => {
  const svg = `<svg><rect fill="#0f766e"/><rect fill="#0F766E"/><circle fill="#fff"/><path stroke="#10b981"/></svg>`;
  const colors = extractSvgColors(svg, 10);
  assert.deepEqual(colors, ['#0F766E', '#FFFFFF', '#10B981']);
});

test('replaceSvgColors swaps colliding colors simultaneously without clobbering', () => {
  const svg = `<svg><rect fill="#FFFFFF"/><circle fill="#000000"/></svg>`;
  const swapped = replaceSvgColors(svg, { '#FFFFFF': '#000000', '#000000': '#FFFFFF' });
  assert.equal(swapped.includes('rect fill="#000000"'), true);
  assert.equal(swapped.includes('circle fill="#FFFFFF"'), true);
});

test('extractSvgLayers and toggleSvgLayerVisibility handle named groups', () => {
  const svg = `<svg><g id="background"><rect width="10" height="10"/></g><g id="main-icons"><circle r="4"/></g></svg>`;
  const layers = extractSvgLayers(svg);
  assert.equal(layers.length, 2);
  assert.equal(layers[0].id, 'background');
  const hidden = toggleSvgLayerVisibility(svg, 'main-icons', false);
  assert.equal(hidden.includes('display="none"'), true);
  const shown = toggleSvgLayerVisibility(hidden, 'main-icons', true);
  assert.equal(shown.includes('display="none"'), false);
});
