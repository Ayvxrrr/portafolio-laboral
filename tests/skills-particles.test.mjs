import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const replica = await readFile(new URL('../js/replica-experience.js', import.meta.url), 'utf8');
const worker = await readFile(new URL('../sw.js', import.meta.url), 'utf8');

test('la sección de lenguajes reutiliza el canvas animado de contacto', () => {
  assert.match(html, /<canvas id="skillsCanvas" class="experience-canvas" aria-hidden="true"><\/canvas>/);
  assert.doesNotMatch(html, /skillsParticles|skills-particles\.js/);
  assert.match(replica, /\['skillsCanvas', 'contact'\]/);
  assert.match(replica, /function drawCanvas\(canvas, time\)/);
  assert.doesNotMatch(worker, /skills-particles\.js/);
  for (const asset of ['css/skills-experience.css?v=14', 'js/replica-experience.js?v=29']) {
    assert.ok(worker.includes(`'${asset}'`), asset);
    assert.ok(html.includes(asset), asset);
  }
});
