import * as THREE from 'three';

function createCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function configureTiling(texture, repeatX, repeatY, maxAnisotropy = 16) {
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Authentic 1982 TRON opening-sequence backlit microchip circuit-board floor:
 * Pitch-black void with crisp electric-blue grid, glowing cyan power bus traces,
 * 45-degree PCB diagonal routes, and glowing backlit node pads.
 */
export function createClassicCircuitFloorTexture(maxAnisotropy = 16, repeat = 26) {
  const size = 1024;
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');

  // Deep pitch black matte void
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, size, size);

  // Clean subtle cobalt Game-Grid sub-grid (8x8 cells)
  const step = size / 8;
  ctx.strokeStyle = '#0b3d91';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 8; i++) {
    const p = i * step;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  // Major glowing backlit electric-cyan vector grid lines (2x2 major blocks)
  ctx.shadowColor = '#00d8ff';
  ctx.shadowBlur = 10;
  ctx.strokeStyle = '#00dcff';
  ctx.lineWidth = 3.5;
  for (const p of [2, size / 2]) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  // Iconic 1982 microchip circuit-board pathways (45° angled traces + node pads)
  ctx.shadowColor = '#28a8ff';
  ctx.shadowBlur = 8;
  ctx.strokeStyle = '#1d8cff';
  ctx.lineWidth = 3;

  const traces = [
    [[128, 0], [128, 192], [192, 256], [384, 256], [448, 320], [448, 512]],
    [[384, 0], [384, 128], [320, 192], [320, 384]],
    [[640, 128], [768, 128], [832, 192], [832, 448], [768, 512], [768, 1024]],
    [[0, 640], [192, 640], [256, 704], [256, 896], [320, 960], [512, 960]],
    [[512, 768], [640, 768], [704, 704], [896, 704], [960, 768], [960, 1024]],
  ];

  for (const path of traces) {
    ctx.beginPath();
    path.forEach(([x, y], idx) => {
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Glowing square/circle circuit node pads at endpoints
    const [sx, sy] = path[0];
    const [ex, ey] = path[path.length - 1];
    ctx.fillStyle = '#9cf8ff';
    ctx.fillRect(sx - 5, sy - 5, 10, 10);
    ctx.fillRect(ex - 5, ey - 5, 10, 10);
  }

  // Bright backlit white-cyan intersection pips
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#e0ffff';
  ctx.fillRect(0, 0, 8, 8);
  ctx.fillRect(size / 2 - 4, size / 2 - 4, 8, 8);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return configureTiling(texture, repeat, repeat, maxAnisotropy);
}

/**
 * Restrained 1982 Kodalith backlit circuit facade:
 * Solid dark matte indigo-black architecture with bold clean geometric
 * backlit circuitry conduits (no busy skyscraper window noise!).
 */
export function createClassicFacadeTexture(palette = 'cyan', maxAnisotropy = 8) {
  const size = 512;
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');

  const themes = {
    cyan: { base: '#02050d', line: '#00c8ff', bright: '#b8fcff', dim: '#082952' },
    crimson: { base: '#0a0204', line: '#ff2438', bright: '#ff9ca6', dim: '#3d0810' },
    amber: { base: '#090602', line: '#ffaa18', bright: '#ffe8a8', dim: '#3a2204' },
  };
  const t = themes[palette] || themes.cyan;

  ctx.fillStyle = t.base;
  ctx.fillRect(0, 0, size, size);

  // Subtle large architectural panel seams
  ctx.strokeStyle = t.dim;
  ctx.lineWidth = 2;
  for (let y = 0; y < size; y += 128) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(size / 2, 0);
  ctx.lineTo(size / 2, size);
  ctx.stroke();

  // Clean bold vertical backlit circuit bars (Syd Mead style)
  ctx.shadowColor = t.line;
  ctx.shadowBlur = 10;
  ctx.strokeStyle = t.line;
  ctx.lineWidth = 4;

  for (const x of [36, 476]) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, size);
    ctx.stroke();
  }

  // Single clean central geometric stepped circuit motif per panel
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(128, 0);
  ctx.lineTo(128, 160);
  ctx.lineTo(192, 224);
  ctx.lineTo(320, 224);
  ctx.lineTo(384, 160);
  ctx.lineTo(384, 0);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(128, size);
  ctx.lineTo(128, 352);
  ctx.lineTo(192, 288);
  ctx.lineTo(320, 288);
  ctx.lineTo(384, 352);
  ctx.lineTo(384, size);
  ctx.stroke();

  // Backlit white-core accent bar
  ctx.fillStyle = t.bright;
  ctx.fillRect(216, 250, 80, 12);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return configureTiling(texture, 1, 1, maxAnisotropy);
}

/**
 * Modern Tron: Legacy semi-transparent dark-glass grid overlay
 * placed directly over the real-time planar Reflector mirror floor!
 * Keeps mirror reflection crisp while adding razor-thin glowing obsidian grid tiles.
 */
export function createModernGridOverlayTextures(maxAnisotropy = 16, repeat = 40) {
  const size = 512;

  // Dark tinted glass alpha/color texture (semi-transparent so Reflector shines through!)
  const colorCanvas = createCanvas(size, size);
  const cCtx = colorCanvas.getContext('2d');
  cCtx.fillStyle = '#02060c';
  cCtx.fillRect(0, 0, size, size);

  // Subtle dark slate tile variation
  const tiles = 4;
  const tileSize = size / tiles;
  for (let gx = 0; gx < tiles; gx++) {
    for (let gy = 0; gy < tiles; gy++) {
      const v = 3 + ((gx * 5 + gy * 7) % 4);
      cCtx.fillStyle = `rgb(${v}, ${v + 4}, ${v + 9})`;
      cCtx.fillRect(gx * tileSize + 2, gy * tileSize + 2, tileSize - 4, tileSize - 4);
    }
  }

  // Ultra-clean razor-thin icy white-cyan recessed LED seams
  const emissiveCanvas = createCanvas(size, size);
  const eCtx = emissiveCanvas.getContext('2d');
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, size, size);

  // Subtle hair-thin sub-grid lines
  eCtx.strokeStyle = '#0b384a';
  eCtx.lineWidth = 1;
  for (let i = 1; i < tiles; i++) {
    const p = i * tileSize;
    eCtx.beginPath();
    eCtx.moveTo(p, 0);
    eCtx.lineTo(p, size);
    eCtx.moveTo(0, p);
    eCtx.lineTo(size, p);
    eCtx.stroke();
  }

  // Razor-sharp main icy cyan-white tile edge
  eCtx.shadowColor = '#6ef4ff';
  eCtx.shadowBlur = 6;
  eCtx.strokeStyle = '#9ef8ff';
  eCtx.lineWidth = 2;
  eCtx.beginPath();
  eCtx.moveTo(1, 0);
  eCtx.lineTo(1, size);
  eCtx.moveTo(0, 1);
  eCtx.lineTo(size, 1);
  eCtx.stroke();

  // Crisp bright intersection dot
  eCtx.fillStyle = '#ffffff';
  eCtx.fillRect(0, 0, 4, 4);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const emissiveMap = new THREE.CanvasTexture(emissiveCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;

  return {
    map: configureTiling(map, repeat, repeat, maxAnisotropy),
    emissiveMap: configureTiling(emissiveMap, repeat, repeat, maxAnisotropy),
  };
}

/**
 * Modern Tron: Legacy ultra-minimalist brutalist obsidian glass facade:
 * 90% pure dark mirrored black-glass panels + razor-thin architectural perimeter
 * LED strips (eliminating noisy cyberpunk window clutter!).
 */
export function createModernObsidianFacade(accent = 'cyan', maxAnisotropy = 8) {
  const size = 512;

  const palettes = {
    cyan: { glow: '#78f4ff', core: '#f2ffff', faint: '#0c3b52' },
    amber: { glow: '#ff6e14', core: '#ffe2c2', faint: '#4d1b02' },
    ice: { glow: '#b4f8ff', core: '#ffffff', faint: '#144963' },
  };
  const pal = palettes[accent] || palettes.cyan;

  const colorCanvas = createCanvas(size, size);
  const cCtx = colorCanvas.getContext('2d');
  cCtx.fillStyle = '#03060b';
  cCtx.fillRect(0, 0, size, size);

  // Subtle large architectural black-glass structural panel divisions
  cCtx.strokeStyle = '#0a1422';
  cCtx.lineWidth = 2;
  for (let y = 0; y < size; y += 128) {
    cCtx.beginPath();
    cCtx.moveTo(0, y);
    cCtx.lineTo(size, y);
    cCtx.stroke();
  }
  for (let x = 0; x < size; x += 128) {
    cCtx.beginPath();
    cCtx.moveTo(x, 0);
    cCtx.lineTo(x, size);
    cCtx.stroke();
  }

  // Emissive map: ultra-minimal architectural perimeter strips only!
  const emissiveCanvas = createCanvas(size, size);
  const eCtx = emissiveCanvas.getContext('2d');
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, size, size);

  // Hairline faint interior structural groove
  eCtx.fillStyle = pal.faint;
  eCtx.fillRect(255, 0, 2, size);
  eCtx.fillRect(0, 255, size, 2);

  // Signature razor-sharp outer vertical LED channels
  eCtx.shadowColor = pal.glow;
  eCtx.shadowBlur = 10;
  eCtx.fillStyle = pal.glow;
  eCtx.fillRect(8, 0, 3.5, size);
  eCtx.fillRect(size - 11.5, 0, 3.5, size);

  // Pure white incandescent filament inside the LED groove
  eCtx.shadowBlur = 0;
  eCtx.fillStyle = pal.core;
  eCtx.fillRect(9, 0, 1.5, size);
  eCtx.fillRect(size - 10.5, 0, 1.5, size);

  // Single sleek horizontal architectural reveal strip near top of each module
  eCtx.shadowColor = pal.glow;
  eCtx.shadowBlur = 8;
  eCtx.fillStyle = pal.glow;
  eCtx.fillRect(8, 22, size - 16, 2.5);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const emissiveMap = new THREE.CanvasTexture(emissiveCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;

  return {
    map: configureTiling(map, 1, 2, maxAnisotropy),
    emissiveMap: configureTiling(emissiveMap, 1, 2, maxAnisotropy),
  };
}

/**
 * Soft circular radial glow sprite (also prevents Points from looking like square pixels!).
 */
export function createRadialGlowTexture(innerColor = '#ffffff', midColor = '#00e5ff') {
  const size = 256;
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const half = size / 2;

  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.24, midColor);
  grad.addColorStop(0.55, 'rgba(0, 140, 255, 0.14)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Soft vertical gradient beam texture for realistic atmospheric light shafts & thruster wash.
 */
export function createSoftBeamTexture(colorHex = '#ff4418') {
  const canvas = createCanvas(64, 256);
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, colorHex);
  grad.addColorStop(0.35, 'rgba(255, 90, 24, 0.25)');
  grad.addColorStop(1, 'rgba(255, 60, 10, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 256);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Hollow dark rooftop texture with a razor-thin glowing 4-sided perimeter border
 * so high-altitude aerial views show sleek black roofs with crisp neon outlines
 * instead of solid blinding-white roof slabs.
 */
export function createRoofPerimeterTexture(borderThickness = 12, maxAnisotropy = 8) {
  const size = 256;
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#02050a';
  ctx.fillRect(0, 0, size, size);

  // Subtle dark interior architectural skylight / cross-seam
  ctx.strokeStyle = '#081422';
  ctx.lineWidth = 2;
  ctx.strokeRect(size * 0.22, size * 0.22, size * 0.56, size * 0.56);

  // Crisp glowing perimeter border around all 4 edges (white so material/instance color tints it cleanly)
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = borderThickness;
  ctx.strokeRect(borderThickness * 0.5, borderThickness * 0.5, size - borderThickness, size - borderThickness);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Procedural dark-storm & cold-cyan horizon environment map for Modern obsidian PBR gloss.
 */
export function createModernEnvMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#01040a');

  const skyBand = new THREE.Mesh(
    new THREE.SphereGeometry(50, 24, 16),
    new THREE.MeshBasicMaterial({ color: '#030d18', side: THREE.BackSide })
  );
  envScene.add(skyBand);

  // Subtle cold white-cyan horizon light band for obsidian edge specular highlights
  const cyanStrip = new THREE.Mesh(
    new THREE.CylinderGeometry(44, 44, 1.8, 32, 1, true),
    new THREE.MeshBasicMaterial({ color: '#58e8ff', side: THREE.BackSide })
  );
  cyanStrip.position.y = 1.5;
  envScene.add(cyanStrip);

  const portalAccent = new THREE.Mesh(
    new THREE.BoxGeometry(6, 40, 2),
    new THREE.MeshBasicMaterial({ color: '#d8ffff' })
  );
  portalAccent.position.set(0, 18, -38);
  envScene.add(portalAccent);

  const amberAccent = new THREE.Mesh(
    new THREE.BoxGeometry(16, 1.5, 2),
    new THREE.MeshBasicMaterial({ color: '#ff6a00' })
  );
  amberAccent.position.set(22, 4, -34);
  envScene.add(amberAccent);

  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return rt.texture;
}
