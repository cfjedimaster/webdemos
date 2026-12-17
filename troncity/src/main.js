import { TronWorld } from './world/tronWorld.js';
import { TronSynthEngine } from './audio/synthEngine.js';

// Progressive enhancement fallback for native <input type="checkbox" switch>
if (!('switch' in HTMLInputElement.prototype)) {
  import('input-switch-polyfill');
}

const rootEl = document.documentElement;
const viewportEl = document.querySelector('.viewport');
const canvasEl = document.querySelector('.grid-canvas');
const sweepEl = document.querySelector('.era-transition-sweep');
const eraToggleEl = document.querySelector('#era-toggle');
const eraSubtitleEl = document.querySelector('[data-role="era-subtitle"]');
const classicLabelEl = document.querySelector('[data-era-label="1980s"]');
const modernLabelEl = document.querySelector('[data-era-label="modern"]');
const speedSliderEl = document.querySelector('#speed-slider');
const pauseBtnEl = document.querySelector('[data-action="toggle-pause"]');
const audioBtnEl = document.querySelector('[data-action="toggle-audio"]');
const hideHudBtnEl = document.querySelector('[data-action="toggle-hud"]');
const restoreHudBtnEl = document.querySelector('[data-action="restore-hud"]');
const cameraButtons = Array.from(document.querySelectorAll('[data-camera-mode]'));
const announcerEl = document.querySelector('[data-role="announcer"]');

const sectorEl = document.querySelector('[data-role="telemetry-sector"]');
const altitudeEl = document.querySelector('[data-role="telemetry-altitude"]');
const velocityEl = document.querySelector('[data-role="telemetry-velocity"]');

const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
let currentEra = '1980s';
let isPaused = false;
let isHudHidden = false;

const world = new TronWorld(canvasEl, {
  initialEra: currentEra,
  reducedMotion: reducedMotionQuery.matches,
});
const synth = new TronSynthEngine(currentEra);

if (reducedMotionQuery.matches) {
  speedSliderEl.value = '0.4';
  world.setSpeed(0.4);
}

reducedMotionQuery.addEventListener('change', (event) => {
  world.setReducedMotion(event.matches);
});

function announce(message) {
  announcerEl.textContent = '';
  requestAnimationFrame(() => {
    announcerEl.textContent = message;
  });
}

function triggerEraSweep() {
  if (reducedMotionQuery.matches) return;
  sweepEl.classList.remove('is-sweeping');
  void sweepEl.offsetWidth;
  sweepEl.classList.add('is-sweeping');
}

function setEra(nextEra) {
  const normalized = nextEra === 'modern' ? 'modern' : '1980s';
  if (normalized === currentEra) return;

  currentEra = normalized;
  rootEl.dataset.era = currentEra;
  eraToggleEl.checked = currentEra === 'modern';
  eraSubtitleEl.textContent =
    currentEra === 'modern' ? 'GRID // MODERN SECTOR' : 'ENCOM SYSTEM // 1982';

  triggerEraSweep();
  world.setEra(currentEra);
  synth.setEra(currentEra);

  announce(
    currentEra === 'modern'
      ? 'Switched to Modern Tron visuals'
      : 'Switched to 1980s Tron visuals'
  );
}

function setCameraMode(mode) {
  world.setCameraMode(mode);
  cameraButtons.forEach((btn) => {
    const active = btn.dataset.cameraMode === mode;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
}

function setPaused(paused) {
  isPaused = Boolean(paused);
  world.setPaused(isPaused);
  pauseBtnEl.textContent = isPaused ? 'Play' : 'Pause';
  announce(isPaused ? 'Flight paused' : 'Flight resumed');
}

function setHudHidden(hidden) {
  isHudHidden = Boolean(hidden);
  viewportEl.classList.toggle('hud-hidden', isHudHidden);
  hideHudBtnEl.setAttribute('aria-pressed', String(isHudHidden));
  restoreHudBtnEl.hidden = !isHudHidden;
  if (isHudHidden) {
    restoreHudBtnEl.focus();
  } else {
    hideHudBtnEl.focus();
  }
}

// --- HUD Event Listeners ---
eraToggleEl.addEventListener('change', () => {
  setEra(eraToggleEl.checked ? 'modern' : '1980s');
});

classicLabelEl.addEventListener('click', () => setEra('1980s'));
modernLabelEl.addEventListener('click', () => setEra('modern'));

cameraButtons.forEach((btn) => {
  btn.addEventListener('click', () => setCameraMode(btn.dataset.cameraMode));
});

speedSliderEl.addEventListener('input', () => {
  world.setSpeed(Number.parseFloat(speedSliderEl.value));
});

pauseBtnEl.addEventListener('click', () => setPaused(!isPaused));

audioBtnEl.addEventListener('click', () => {
  const playing = synth.toggle();
  audioBtnEl.setAttribute('aria-pressed', String(playing));
  audioBtnEl.classList.toggle('is-active', playing);
  announce(playing ? 'Synth soundtrack enabled' : 'Synth soundtrack muted');
});

hideHudBtnEl.addEventListener('click', () => setHudHidden(true));
restoreHudBtnEl.addEventListener('click', () => setHudHidden(false));

// --- Interactive Canvas Pointer & Drag Look ---
let lastPointerX = 0;
let lastPointerY = 0;
let dragging = false;

canvasEl.addEventListener('pointerdown', (event) => {
  dragging = true;
  lastPointerX = event.clientX;
  lastPointerY = event.clientY;
  canvasEl.setPointerCapture(event.pointerId);
  canvasEl.classList.add('is-dragging');
  world.setDragging(true);
});

canvasEl.addEventListener('pointermove', (event) => {
  const normX = (event.clientX / window.innerWidth) * 2 - 1;
  const normY = (event.clientY / window.innerHeight) * 2 - 1;
  world.setPointerLook(normX, normY);

  if (dragging) {
    const dx = event.clientX - lastPointerX;
    const dy = event.clientY - lastPointerY;
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
    world.applyDragDelta(dx, dy);
  }
});

function stopDragging() {
  if (!dragging) return;
  dragging = false;
  canvasEl.classList.remove('is-dragging');
  world.setDragging(false);
}

canvasEl.addEventListener('pointerup', stopDragging);
canvasEl.addEventListener('pointercancel', stopDragging);
canvasEl.addEventListener('dblclick', () => world.resetLook());

// --- Keyboard Shortcuts (skip when focused inside range/interactive inputs if conflicting) ---
window.addEventListener('keydown', (event) => {
  const tag = event.target?.tagName;
  if (tag === 'INPUT' && event.key === ' ') return;
  if (event.metaKey || event.ctrlKey || event.altKey) return;

  const key = event.key.toLowerCase();
  if (key === 't') {
    setEra(currentEra === '1980s' ? 'modern' : '1980s');
  } else if (key === ' ' && tag !== 'BUTTON') {
    event.preventDefault();
    setPaused(!isPaused);
  } else if (key === 'h') {
    setHudHidden(!isHudHidden);
  } else if (key === '1') {
    setCameraMode('flyover');
  } else if (key === '2') {
    setCameraMode('skim');
  } else if (key === '3') {
    setCameraMode('vista');
  }
});

// --- Resize Handling ---
window.addEventListener('resize', () => {
  world.resize(window.innerWidth, window.innerHeight);
});

// --- Main Animation Loop ---
let lastTime = performance.now();
let telemetryAccumulator = 0;

function tick(now) {
  const dt = (now - lastTime) / 1000;
  lastTime = now;

  world.update(dt);

  telemetryAccumulator += dt;
  if (telemetryAccumulator >= 0.18) {
    telemetryAccumulator = 0;
    const t = world.getTelemetry();
    sectorEl.textContent = t.sector;
    altitudeEl.textContent = t.altitude;
    velocityEl.textContent = t.velocity;
  }

  requestAnimationFrame(tick);
}

requestAnimationFrame(tick);
