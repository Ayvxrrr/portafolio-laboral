import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const worker = await readFile(new URL('../sw.js', import.meta.url), 'utf8');
const intro = await readFile(new URL('../js/presentation-intro.js', import.meta.url), 'utf8');
const replica = await readFile(new URL('../js/replica-experience.js', import.meta.url), 'utf8');

test('la portada usa el video silenciado y su propio fotograma desde el HTML inicial', async () => {
  const tag = html.match(/<video id="presentationVideo"[^>]*>/)?.[0];
  assert.ok(tag);
  for (const attribute of ['autoplay', 'muted', 'loop', 'playsinline', 'preload="auto"', 'poster="img/presentation-poster.jpg"']) {
    assert.ok(tag.includes(attribute), attribute);
  }
  assert.match(html, /<link rel="preload" as="image" href="img\/presentation-poster\.jpg"/);
  assert.match(html, /src="img\/presentation-typing-fast\.mp4"/);
  assert.doesNotMatch(tag, /project-ayvar-ai/);
  assert.doesNotMatch(intro, /cover\.hidden\s*=\s*false|animate\(cover/);
  const poster = await readFile(new URL('../img/presentation-poster.jpg', import.meta.url));
  assert.equal(poster.readUInt16BE(0), 0xffd8);
  for (const file of ['img/presentation-poster.jpg', 'img/presentation-typing-fast.mp4']) {
    assert.ok(worker.includes(`'${file}'`), file);
  }
});

test('el video tiene sus metadatos al principio para reproducirse antes', async () => {
  const video = await readFile(new URL('../img/presentation-typing-fast.mp4', import.meta.url));
  const moov = video.indexOf(Buffer.from('moov'));
  const mdat = video.indexOf(Buffer.from('mdat'));
  assert.ok(moov > 0 && mdat > moov, 'la cabecera moov debe preceder al contenido de video');
});

test('el video se reproduce con las animaciones activas y se pausa al desactivarlas o salir de la vista', () => {
  const start = replica.indexOf('    function syncVideo()');
  const end = replica.indexOf('    function syncLightingControl()', start);
  assert.ok(start >= 0 && end > start);
  const video = {
    paused: true, plays: 0, pauses: 0,
    play() { this.plays++; this.paused = false; return Promise.resolve(); },
    pause() { this.pauses++; this.paused = true; }
  };
  let motionEnabled = true;
  const context = vm.createContext({ video, currentView: 'home', videoVisible: true, document: { hidden: false }, motion: () => motionEnabled });
  vm.runInContext(replica.slice(start, end), context);
  context.syncVideo();
  assert.equal(video.plays, 1);
  context.syncVideo();
  assert.equal(video.plays, 1, 'no reinicia el video si ya se reproduce');
  context.videoVisible = false;
  context.syncVideo();
  assert.equal(video.pauses, 1);
  context.videoVisible = true; context.document.hidden = true;
  context.syncVideo();
  assert.equal(video.plays, 1);
  context.document.hidden = false;
  context.syncVideo();
  assert.equal(video.plays, 2);
  motionEnabled = false;
  context.syncVideo();
  assert.equal(video.pauses, 2);
  motionEnabled = true;
  context.syncVideo();
  assert.equal(video.plays, 3);
  context.currentView = 'about';
  context.syncVideo();
  assert.equal(video.pauses, 3);
  assert.match(replica, /addEventListener\('pointerdown', syncVideo/);
  assert.match(replica, /addEventListener\('keydown', syncVideo/);
});
