import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const source = await readFile(new URL('../js/skills-experience.js', import.meta.url), 'utf8');
const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const css = await readFile(new URL('../css/skills-experience.css', import.meta.url), 'utf8');
const i18n = await readFile(new URL('../js/i18n.js', import.meta.url), 'utf8');
const entries = vm.runInNewContext(i18n.slice(i18n.indexOf('    const entries = '), i18n.indexOf('    ];') + 6) + '\nentries');
const english = new Map(entries);
const languageItems = [...source.matchAll(/\{ key: '([^']+)', name: '([^']+)', icon: '([^']+)' \}/g)]
  .map(([, key, name, icon]) => ({ key, name, icon }));

function fixture({ fine = true, reduced = false, observe = true, languagePresent = true } = {}) {
  const events = new Map(), timers = new Map(), windowEvents = new Map();
  let timerId = 0, observer, hiddenView = false;
  const state = { fine, reduced, focused: null, language: 'es', animations: 0, cancellations: 0, lastAnimation: null };
  function element(dataset = {}) {
    const handlers = new Map(), attributes = new Map(), classes = new Set();
    return {
      dataset, textContent: '',
      classList: {
        toggle(name, active) { active ? classes.add(name) : classes.delete(name); },
        contains: name => classes.has(name)
      },
      setAttribute: (name, value) => attributes.set(name, value), getAttribute: name => attributes.get(name),
      addEventListener(name, callback) { handlers.set(name, [...(handlers.get(name) || []), callback]); },
      fire(name, event = {}) { (handlers.get(name) || []).forEach(callback => callback({ preventDefault() {}, ...event })); },
      contains: () => false,
      getBoundingClientRect: () => ({ top: 0, bottom: 200, width: hiddenView ? 0 : 200 }),
      getAnimations: () => [{ cancel() { state.cancellations++; } }],
      animate(keyframes, options) { state.animations++; state.lastAnimation = { keyframes, options }; }
    };
  }
  const graphic = name => ({ name, cloneNode() { return graphic(this.name); } });
  const display = () => Object.assign(element(), { children: [], replaceChildren(...icons) { this.children = icons; } });
  const techArea = element(), skillIcon = display(), skillName = element(), skillCategory = element(), skillIndex = element(), groupIndex = element();
  const data = [
    ['Frontend', [['html','HTML5 / CSS3'], ['javascript','JavaScript ES6+'], ['react','React.js'], ['angular','Angular']]],
    ['Backend', [['node','Node.js / Express'], ['php','PHP'], ['python','Python'], ['java','Java Spring Boot']]],
    ['DB & DevOps', [['sql','MySQL / PostgreSQL'], ['mongo','MongoDB'], ['aws','AWS Services'], ['docker','Docker / Git']]]
  ];
  const lanes = data.map(([title, items]) => {
    const lane = element();
    lane.querySelector = selector => selector === 'h4' ? { textContent: title } : null;
    lane.buttons = items.map(([tech, label]) => {
      const button = element({ tech });
      const icon = { children: (['html','docker'].includes(tech) ? [tech, `${tech}-extra`] : [tech]).map(graphic) };
      const name = { textContent: label };
      button.icon = icon;
      button.setAttribute('aria-pressed', String(tech === 'html'));
      button.querySelector = selector => selector === '.skill-tech-icon' ? icon : selector === '.skill-name' ? name : null;
      button.closest = () => lane;
      button.focus = () => { state.focused = button; techArea.fire('focusin'); button.fire('focus'); };
      return button;
    });
    return lane;
  });
  const buttons = lanes.flatMap(lane => lane.buttons);
  techArea.contains = target => buttons.includes(target);
  techArea.querySelectorAll = selector => selector === '.skill-trigger' ? buttons : selector === '.skill-lane' ? lanes : [];
  techArea.querySelector = selector => ({
    '.skill-display-icon': skillIcon, '.skill-display-name': skillName, '.skill-display-category': skillCategory,
    '.reactor-index': skillIndex, '.reactor-group-index': groupIndex
  })[selector];

  const languageArea = element(), languageDisplay = element(), languageUniverse = element();
  const languageIcon = display(), languageName = element(), languageBackdrop = element(), languageLockup = element();
  languageArea.contains = target => target === languageDisplay;
  languageArea.querySelectorAll = () => [];
  languageArea.querySelector = selector => ({
    '.language-display-icon': languageIcon, '.language-display-name': languageName,
    '.language-backdrop': languageBackdrop, '.language-lockup': languageLockup,
    '.language-display': languageDisplay, '.language-universe': languageUniverse
  })[selector];

  const toggle = element(), toggleLabel = element(), toggleIcon = element();
  toggle.querySelector = selector => selector === 'span' ? toggleLabel : toggleIcon;
  const section = element();
  section.closest = () => hiddenView ? section : null;
  section.querySelector = selector => ({
    '#skillsMotionToggle': toggle, '.skill-explorer': techArea, '.skills-languages': languagePresent ? languageArea : null
  })[selector];
  section.querySelectorAll = () => [skillIcon, skillName, languageIcon, languageName];
  const fineMedia = { get matches() { return state.fine; }, addEventListener: (name, handler) => events.set('fine:' + name, handler) };
  const reducedMedia = { get matches() { return state.reduced; }, addEventListener: (name, handler) => events.set('reduced:' + name, handler) };
  const document = {
    readyState: 'complete', hidden: false, activeElement: null, documentElement: { dataset: { motion: 'full' } },
    getElementById: () => section,
    createElement: tagName => Object.assign(element(), { tagName, className: '' }),
    addEventListener: (name, handler) => events.set(name, handler),
    dispatchEvent(event) { events.get(event.type)?.(event); }
  };
  let labelSource;
  const window = { portfolioI18n: { text(el, value) { labelSource = value; el.textContent = state.language === 'en' ? english.get(value) || value : value; } } };
  if (observe) window.IntersectionObserver = class { constructor(callback) { observer = callback; } observe() {} };
  vm.runInNewContext(source, {
    document, window, IntersectionObserver: window.IntersectionObserver,
    matchMedia: query => query.includes('prefers-reduced-motion') ? reducedMedia : fineMedia,
    CustomEvent: class { constructor(type) { this.type = type; } },
    setTimeout(callback, delay) { timers.set(++timerId, { callback, delay }); return timerId; },
    clearTimeout(id) { timers.delete(id); },
    addEventListener(name, callback) { windowEvents.set(name, callback); },
    innerHeight: 800
  });
  return {
    techArea, lanes, buttons, skillIcon, skillName, skillCategory, skillIndex, groupIndex,
    languageItems, languageArea, languageDisplay, languageIcon, languageName, languageBackdrop, toggle, toggleLabel, section, state, document, timers,
    visible(group, active) { observer([{ target: group, isIntersecting: active }]); },
    entries(entries) { observer(entries); },
    event(name, event) { events.get(name)?.(event); },
    advance(delay) {
      const entry = [...timers].find(([, item]) => item.delay === delay);
      assert.ok(entry, `temporizador ${delay}`);
      timers.delete(entry[0]); entry[1].callback();
    },
    language(value) { state.language = value; toggleLabel.textContent = value === 'en' ? english.get(labelSource) : labelSource; },
    setHiddenView(value) { hiddenView = value; },
    scroll() { windowEvents.get('scroll')?.(); }
  };
}

test('solo se muestran los cinco lenguajes, sin el apartado de habilidades técnicas', () => {
  const section = html.slice(html.indexOf('<section id="skills"'), html.indexOf('<section id="projects"'));
  assert.doesNotMatch(section, /Habilidades técnicas|class="skill-explorer"/);
  assert.deepEqual(languageItems.map(language => language.name), ['JavaScript','PHP','Python','Java','SQL']);
  assert.doesNotMatch(section, /class="language-choice"|class="language-charts"/);
  assert.match(section, /class="language-display" role="group"[^>]*tabindex="0"/);
  assert.doesNotMatch(section, /class="language-index"/);
  assert.match(section, /class="language-lockup"/);
  assert.doesNotMatch(section, /%|data-percent|chart-value|aria-valuenow|role="progressbar"/);
});

test('el selector de lenguajes tiene una escena interactiva y controles accesibles', () => {
  assert.doesNotMatch(html, /class="skill-category-card|class="language-chart language-choice/);
  assert.match(html, /class="language-backdrop"/);
  assert.match(css, /#skills \.language-lockup\s*\{[^}]*rotateX\(var\(--language-tilt-y\)\).*rotateY\(var\(--language-tilt-x\)\)/);
  assert.match(css, /#skills \.language-universe\s*\{[^}]*border:\s*0; background:\s*transparent; box-shadow:\s*none/);
  assert.doesNotMatch(css, /language-lockup-outgoing/);
});

test('cada tecnología cambia la escultura y marca la categoría y posición correctas', () => {
  const app = fixture();
  for (const [index, button] of app.buttons.entries()) {
    button.fire('click');
    assert.equal(app.techArea.dataset.selectedTech, button.dataset.tech);
    assert.equal(app.buttons.filter(item => item.getAttribute('aria-pressed') === 'true').length, 1);
    assert.deepEqual(app.skillIcon.children.map(item => item.name), button.icon.children.map(item => item.name));
    assert.equal(app.skillName.textContent, button.querySelector('.skill-name').textContent);
    assert.equal(app.skillIndex.textContent, `${String(index + 1).padStart(2, '0')} / 12`);
    assert.equal(app.groupIndex.textContent, `0${Math.floor(index / 4) + 1} / 03`);
    assert.equal(app.lanes.filter(lane => lane.classList.contains('is-active')).length, 1);
  }
  assert.equal(app.skillCategory.textContent, 'DB & DevOps');
});

test('los lenguajes cambian el título y el icono sin desplazar la página', () => {
  const app = fixture();
  for (const [index, language] of app.languageItems.entries()) {
    if (index) app.languageDisplay.fire('keydown', { key: 'ArrowRight' });
    assert.equal(app.languageArea.dataset.languageKey, language.key);
    assert.equal(app.languageIcon.children[0].className, language.icon);
    assert.equal(app.languageName.textContent, language.name);
    assert.equal(app.languageBackdrop.textContent, `${language.name.toUpperCase()} / ${language.name.toUpperCase()} / ${language.name.toUpperCase()}`);
  }
  assert.equal(app.state.lastAnimation.options.duration, 260);
  assert.equal(app.state.lastAnimation.keyframes[0].transform, 'translateX(22px)');
  assert.doesNotMatch(source, /scrollIntoView/);
  assert.doesNotThrow(() => fixture({ languagePresent: false }));
});

test('flechas, Inicio y Fin permiten explorar las dos escenas con teclado', () => {
  const app = fixture();
  app.buttons[0].fire('keydown', { key: 'ArrowUp' });
  assert.equal(app.state.focused, app.buttons[11]);
  assert.equal(app.techArea.dataset.selectedTech, 'docker');
  app.buttons[11].fire('keydown', { key: 'Home' });
  assert.equal(app.state.focused, app.buttons[0]);
  app.languageDisplay.fire('keydown', { key: 'ArrowLeft' });
  assert.equal(app.languageName.textContent, 'SQL');
  app.languageDisplay.fire('keydown', { key: 'Home' });
  assert.equal(app.languageName.textContent, 'JavaScript');
  app.languageDisplay.fire('keydown', { key: 'End' });
  assert.equal(app.languageName.textContent, 'SQL');
});

test('el gesto horizontal cambia de lenguaje sin controles de navegación', () => {
  const app = fixture();
  app.languageDisplay.fire('pointerdown', { pointerId: 1, pointerType: 'touch', clientX: 240, clientY: 100 });
  app.languageDisplay.fire('pointerup', { pointerId: 1, pointerType: 'touch', clientX: 160, clientY: 104 });
  assert.equal(app.languageArea.dataset.languageKey, 'php');
  app.languageDisplay.fire('pointerdown', { pointerId: 2, pointerType: 'touch', clientX: 100, clientY: 100 });
  app.languageDisplay.fire('pointerup', { pointerId: 2, pointerType: 'touch', clientX: 180, clientY: 102 });
  assert.equal(app.languageArea.dataset.languageKey, 'javascript');
});

test('ambas escenas avanzan automáticamente solo si están visibles y no se están usando', () => {
  const app = fixture();
  assert.equal(app.timers.size, 0);
  app.entries([{ target: app.techArea, isIntersecting: true }, { target: app.languageArea, isIntersecting: true }]);
  assert.equal(app.timers.size, 2);
  app.advance(3600);
  assert.equal(app.techArea.dataset.selectedTech, 'javascript');
  app.advance(4200);
  assert.equal(app.languageName.textContent, 'PHP');
  app.buttons[2].fire('pointerenter', { pointerType: 'mouse' });
  assert.equal(app.techArea.dataset.selectedTech, 'react');
  assert.equal(app.timers.size, 1);
  app.buttons[2].fire('pointerleave');
  assert.equal(app.timers.size, 2);
  app.buttons[3].focus();
  assert.equal(app.timers.size, 1);
  app.techArea.fire('focusout', { relatedTarget: app.buttons[2] });
  assert.equal(app.timers.size, 1);
  app.techArea.fire('focusout', { relatedTarget: null });
  assert.equal(app.timers.size, 2);
  app.visible(app.techArea, false); app.visible(app.languageArea, false);
  assert.equal(app.timers.size, 0);
});

test('la pausa es local, traducible y respeta movimiento reducido', () => {
  const app = fixture();
  app.visible(app.techArea, true);
  assert.equal(app.toggle.hidden, false);
  assert.equal(app.toggleLabel.textContent, 'Pausar animación');
  const before = app.state.cancellations;
  app.toggle.fire('click');
  assert.equal(app.section.dataset.skillsMotion, 'paused');
  assert.equal(app.toggleLabel.textContent, 'Reanudar animación');
  assert.equal(app.timers.size, 0);
  assert.ok(app.state.cancellations > before);
  app.language('en');
  assert.equal(app.toggleLabel.textContent, 'Resume animation');
  app.toggle.fire('click');
  assert.equal(app.section.dataset.skillsMotion, 'playing');
  assert.equal(app.toggleLabel.textContent, 'Pause animation');
  assert.equal(app.timers.size, 1);
  app.event('reduced:change', { matches: true });
  assert.equal(app.section.dataset.skillsMotion, 'paused');
  assert.equal(app.timers.size, 0);
  const reduced = fixture({ reduced: true });
  assert.equal(reduced.section.dataset.skillsMotion, 'paused');
  reduced.visible(reduced.techArea, true);
  assert.equal(reduced.timers.size, 0);
  const animations = reduced.state.animations;
  reduced.buttons[2].fire('click');
  assert.equal(reduced.state.animations, animations);
});

test('pestaña oculta, cambio de vista y salida de pantalla detienen las tareas', () => {
  const app = fixture();
  app.visible(app.techArea, true);
  app.document.hidden = true; app.event('visibilitychange');
  assert.equal(app.timers.size, 0);
  assert.equal(app.section.dataset.pageVisible, 'false');
  app.document.hidden = false; app.event('visibilitychange');
  assert.equal(app.timers.size, 1);
  app.setHiddenView(true); app.event('portfolio:view');
  assert.equal(app.timers.size, 0);
  app.setHiddenView(false); app.event('portfolio:view');
  assert.equal(app.timers.size, 1);
  app.visible(app.techArea, false);
  assert.equal(app.timers.size, 0);
  const fallback = fixture({ observe: false });
  assert.equal(fallback.techArea.dataset.inView, 'true');
  assert.equal(fallback.languageArea.dataset.inView, 'true');
  fallback.setHiddenView(true); fallback.event('portfolio:view');
  assert.equal(fallback.techArea.dataset.inView, 'false');
  assert.equal(fallback.timers.size, 0);
  fallback.setHiddenView(false); fallback.event('portfolio:view');
  assert.equal(fallback.timers.size, 2);
});

test('la animación se limita a zonas visibles y las versiones coinciden en la caché', async () => {
  assert.match(css, /\.skill-trigger:focus-visible/);
  assert.match(css, /\.language-display:focus-visible/);
  assert.match(css, /data-skills-motion="playing".*data-in-view="true".*reactor-sphere/);
  assert.match(css, /data-page-visible="false".*language-backdrop/);
  assert.equal(english.get('Pausar animación'), 'Pause animation');
  assert.equal(english.get('Reanudar animación'), 'Resume animation');
  const worker = await readFile(new URL('../sw.js', import.meta.url), 'utf8');
  for (const asset of ['css/skills-experience.css', 'css/replica.css', 'css/extras.css', 'js/skills-experience.js', 'js/replica-experience.js', 'js/i18n.js', 'js/script.js', 'js/enhancements.js']) {
    const versioned = html.match(new RegExp(asset.replaceAll('.', '\\.') + '\\?v=\\d+'))?.[0];
    assert.ok(versioned, asset);
    assert.ok(worker.includes(`'${versioned}'`), versioned);
  }
});
