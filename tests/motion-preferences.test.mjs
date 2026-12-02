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

test('las animaciones se habilitan en dispositivos con movimiento reducido salvo que el visitante las pause', () => {
  assert.equal(loadPreferences(null), 'full');
  assert.equal(loadPreferences('full'), 'full');
  assert.equal(loadPreferences('paused'), 'reduced');
  assert.doesNotMatch(script, /reducedMotion\.matches/);
  assert.doesNotMatch(scenes, /preferences\.matches/);
});

test('el control de animaciones está disponible y conserva su preferencia', () => {
  assert.match(html, /id="motionToggle"[^>]*aria-label="Pausar animaciones"/);
  assert.match(css, /\.replica-site \.experience-controls\s*\{[^}]*display:\s*flex\s*!important/);
  assert.match(script, /storage\.set\('motion', motionPaused \? 'paused' : 'full'\)/);
  assert.match(script, /document\.dispatchEvent\(new Event\('portfolio:motion'\)\)/);
});
