import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const css = await readFile(new URL('../css/replica.css', import.meta.url), 'utf8');
const source = await readFile(new URL('../js/portrait-robot.js', import.meta.url), 'utf8');
const particles = await readFile(new URL('../js/about-robot.js', import.meta.url), 'utf8');
const siteScript = await readFile(new URL('../js/script.js', import.meta.url), 'utf8');
const translations = await readFile(new URL('../js/i18n.js', import.meta.url), 'utf8');
const entries = vm.runInNewContext(translations.slice(translations.indexOf('    const entries = '), translations.indexOf('    ];') + 6) + '\nentries');
const english = new Map(entries);

function fixture() {
  const documentEvents = new Map(), stageEvents = new Map(), frames = new Map(), observers = [];
  const renders = [];
  let nextFrame = 0, hiddenView = false;
  const status = { hidden: true, textContent: '' };
  const canvas = { addEventListener() {} };
  const section = {};
  const stage = {
    dataset: {},
    addEventListener(name, handler) { stageEvents.set(name, handler); },
    getBoundingClientRect() { return { left: 0, top: 0, width: 1000, height: 800, bottom: 800 }; },
    closest() { return hiddenView ? stage : null; }
  };
  const document = {
    hidden: false,
    documentElement: { dataset: { motion: 'full' } },
    querySelector(selector) {
      return ({ '#playground': section, '#portraitStage': stage, '#robotParticles': canvas, '#portraitStatus': status })[selector];
    },
    addEventListener(name, handler) { documentEvents.set(name, handler); }
  };
  class Observer {
    constructor(callback) { this.callback = callback; observers.push(this); }
    observe() {}
    disconnect() { this.disconnected = true; }
    fire(value) { this.callback((Array.isArray(value) ? value : [value]).map(isIntersecting => ({ isIntersecting }))); }
  }
  const model = { render(options) { renders.push(options); return options.motion; }, resize() {} };
  const window = {
    IntersectionObserver: Observer,
    portfolioAboutRobot: { createParticles: async () => model }
  };
  vm.runInNewContext(source, {
    window, document, IntersectionObserver: Observer, innerHeight: 800,
    localStorage: { getItem: () => null },
    requestAnimationFrame(callback) { frames.set(++nextFrame, callback); return nextFrame; },
    cancelAnimationFrame(id) { frames.delete(id); },
    addEventListener() {}
  });
  return {
    stage, canvas, status, document, observers, frames, renders,
    event(name) { documentEvents.get(name)?.(); },
    stageEvent(name, event = {}) { stageEvents.get(name)?.(event); },
    setHiddenView(value) { hiddenView = value; },
    frame(time) { const pending = [...frames.values()]; frames.clear(); pending.forEach(callback => callback(time)); }
  };
}

test('la escena conserva el título y abre los destinos de contacto correctos', () => {
  const scene = html.slice(html.indexOf('<section id="playground"'), html.indexOf('<section id="contact"'));
  assert.match(scene, /<span>UBÍCAME<\/span> <span aria-hidden="true">📍<\/span>/);
  const links = [...scene.matchAll(/<a href="([^"]+)"([^>]*)>/g)];
  assert.deepEqual(links.map(match => match[1]), [
    'mailto:joseayvar28@gmail.com',
    'https://www.instagram.com/ayvxrcitoo/',
    'https://www.google.com/maps/search/?api=1&amp;query=Pachacamac%2C%20Lima%2C%20Per%C3%BA'
  ]);
  for (const link of links.slice(1)) assert.match(link[2], /target="_blank" rel="noopener noreferrer"/);
  assert.equal([...scene.matchAll(/class="portrait-tooltip" aria-hidden="true">Abrir enlace<\/span>/g)].length, 3);
  assert.doesNotMatch(scene, /portrait-legend|portrait-copy-status|data-portrait-copy|TOCA LOS ICONOS|PARA COPIAR/);
  assert.doesNotMatch(source, /navigator\.clipboard|execCommand|data-portrait-copy|addEventListener\('click'/);
  for (const [es, en] of [
    ['UBÍCAME', 'LOCATE ME'], ['Abrir enlace', 'Open link'],
    ['Abrir Instagram (abre en otra pestaña)', 'Open Instagram (opens in a new tab)'],
    ['Abrir ubicación en Google Maps (abre en otra pestaña)', 'Open location in Google Maps (opens in a new tab)']
  ]) assert.equal(english.get(es), en);
});

test('el fondo es negro y la burbuja aparece solo al pasar el cursor en escritorio', () => {
  assert.match(css, /\.portrait-stage\s*\{[^}]*background:\s*#000/);
  assert.doesNotMatch(css, /\.portrait-stage::before\s*\{/);
  assert.match(css, /@media \(hover: hover\) and \(pointer: fine\)\s*\{[\s\S]*?\.portrait-links a:hover \.portrait-tooltip/);
  assert.match(css, /@media \(max-width: 450px\)\s*\{[\s\S]*?\.portrait-tooltip\s*\{\s*display:\s*none/);
});

test('el título se balancea solo con movimiento activo y mientras la escena está visible', () => {
  assert.match(css, /:root\[data-motion="full"\] \.portrait-heading h2\s*\{\s*animation:\s*locate-wobble 2s ease-in-out infinite alternate paused/);
  assert.match(css, /\.portrait-stage\[data-in-view="true"\]:not\(\[data-page-visible="false"\]\) \.portrait-heading h2\s*\{\s*animation-play-state:\s*running/);
  assert.match(css, /@keyframes locate-wobble\s*\{\s*from\s*\{\s*transform:\s*rotate\(-6deg\)/);
});

test('el círculo del cursor permanece centrado sobre los iconos de contacto', () => {
  const start = siteScript.indexOf("    const halo = $('.cursor-halo');");
  const end = siteScript.indexOf("    document.documentElement.addEventListener('pointerleave'", start);
  assert.ok(start >= 0 && end > start);
  const handlers = new Map(), halo = {
    offsetWidth: 30, style: {},
    classList: { add() {}, toggle() {} }
  };
  let nextFrame;
  vm.runInNewContext(siteScript.slice(start, end), {
    $: () => halo, document: { addEventListener: (name, callback) => handlers.set(name, callback) },
    finePointer: { matches: true }, motionEnabled: () => true,
    requestAnimationFrame(callback) { nextFrame = callback; return 1; },
    cancelAnimationFrame() {}
  });
  const move = portrait => {
    handlers.get('pointermove')({
      pointerType: 'mouse', clientX: 200, clientY: 300,
      target: { closest: selector => selector === 'a, button, input, textarea' || (portrait && selector === '.portrait-links a') }
    });
    nextFrame();
    return halo.style.transform;
  };
  assert.equal(move(true), 'translate3d(200px, 300px, 0) translate(-50%, -50%)');
  assert.equal(move(false), 'translate3d(185px, 285px, 0)');
});

test('la escena monta las partículas, responde al cursor y se detiene al ocultarse', async () => {
  const app = fixture();
  assert.equal(app.stage.dataset.inView, 'false');
  app.observers[0].fire(true);
  app.observers[1].fire(true);
  await Promise.resolve();
  await Promise.resolve();
  assert.equal(app.stage.dataset.state, 'ready');
  assert.equal(app.stage.dataset.inView, 'true');
  app.frame(100);
  assert.equal(app.renders.at(-1).assembly, 0);
  app.frame(1700);
  assert.equal(app.renders.at(-1).assembly, .5);
  app.frame(3400);
  assert.equal(app.renders.at(-1).assembly, 1);
  app.stageEvent('pointermove', { target: { closest: () => false }, type: 'pointermove', pointerType: 'mouse', clientX: 700, clientY: 200 });
  app.frame(3450);
  assert.equal(app.renders.at(-1).pointerActive, true);
  assert.ok(Math.abs(app.renders.at(-1).pointerX - .4) < 1e-10);
  app.stageEvent('pointerleave');
  app.frame(3500);
  assert.equal(app.renders.at(-1).pointerActive, false);
  app.observers[1].fire(false);
  assert.equal(app.stage.dataset.inView, 'false');
  assert.equal(app.frames.size, 0);
  app.observers[1].fire(true);
  app.frame(4000);
  assert.equal(app.renders.at(-1).assembly, 0);
  app.document.hidden = true;
  app.event('visibilitychange');
  assert.equal(app.stage.dataset.pageVisible, 'false');
  assert.equal(app.frames.size, 0);
  app.document.hidden = false;
  app.event('visibilitychange');
  app.document.documentElement.dataset.motion = 'reduced';
  app.event('portfolio:motion');
  app.frame(4050);
  assert.equal(app.renders.at(-1).motion, false);
  assert.equal(app.frames.size, 0);
  assert.match(particles, /uInteraction \* assembled \* 0\.18 \/ \(distanceToPointer \+ 0\.13\)/);
  assert.match(particles, /pose\.interaction \+= .*interactionEase/);
});

test('los eventos de intersección agrupados usan el estado más reciente', async () => {
  const app = fixture();
  app.observers[0].fire([false, true]);
  app.observers[1].fire([false, true]);
  await Promise.resolve();
  await Promise.resolve();
  assert.equal(app.observers[0].disconnected, true);
  assert.equal(app.stage.dataset.state, 'ready');
  assert.equal(app.stage.dataset.inView, 'true');
  assert.equal(app.frames.size, 1);
  app.observers[1].fire([true, false]);
  assert.equal(app.stage.dataset.inView, 'false');
  assert.equal(app.frames.size, 0);
});

test('los recursos de la escena están versionados también en la caché', async () => {
  const worker = await readFile(new URL('../sw.js', import.meta.url), 'utf8');
  for (const asset of ['css/replica.css', 'js/i18n.js', 'js/about-robot.js', 'js/portrait-robot.js', 'js/script.js']) {
    const versioned = html.match(new RegExp(asset.replaceAll('.', '\\.') + '\\?v=\\d+'))?.[0];
    assert.ok(versioned, asset);
    assert.ok(worker.includes(`'${versioned}'`), versioned);
  }
  assert.ok(worker.includes("'img/models/robot/particle-bust.bin'"));
});
