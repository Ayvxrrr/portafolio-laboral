import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const preferences = await readFile(new URL('../js/preferences.js', import.meta.url), 'utf8');
const script = await readFile(new URL('../js/script.js', import.meta.url), 'utf8');
const scenes = await readFile(new URL('../js/scroll-scenes.js', import.meta.url), 'utf8');
const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const css = await readFile(new URL('../css/replica.css', import.meta.url), 'utf8');

function loadPreferences(saved) {
  const root = { dataset: {}, lang: 'es' };
  const values = { 'portfolio.motion': saved };
  vm.runInNewContext(preferences, {
    document: { documentElement: root },
    localStorage: { getItem: key => values[key] || null, setItem() {} },
    matchMedia: () => ({ matches: true })
  });
  return root.dataset.motion;
}

test('las animaciones se habilitan también en dispositivos con movimiento reducido', () => {
  assert.equal(loadPreferences(null), 'full');
  assert.equal(loadPreferences('full'), 'full');
  assert.equal(loadPreferences('paused'), 'full');
  assert.doesNotMatch(script, /reducedMotion\.matches/);
  assert.doesNotMatch(scenes, /preferences\.matches/);
});

test('no se muestra un botón para pausar las animaciones', () => {
  assert.doesNotMatch(html, /id="motionToggle"/);
  assert.match(css, /\.replica-site \.experience-controls\s*\{[^}]*display:\s*none\s*!important/);
  assert.doesNotMatch(script, /toggleMotion|motionPaused/);
});
