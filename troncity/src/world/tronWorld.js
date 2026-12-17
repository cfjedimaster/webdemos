import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { createClassicCity } from './classicCity.js';
import { createModernCity } from './modernCity.js';
import { createModernEnvMap } from './textures.js';

const CAMERA_MODES = {
  flyover: {
    baseY: 20,
    swayX: 11,
    swayY: 3.4,
    lookDownOffset: -4.8,
    fov: 60,
    bankFactor: 0.009,
  },
  skim: {
    baseY: 3.6,
    swayX: 7.5,
    swayY: 0.42,
    lookDownOffset: -0.35,
    fov: 72,
    bankFactor: 0.013,
  },
  vista: {
    baseY: 265,
    swayX: 46,
    swayY: 10.0,
    lookDownOffset: -64,
    fov: 66,
    bankFactor: 0.003,
    fogScale: 0.56,
  },
};

export class TronWorld {
  constructor(canvas, { initialEra = '1980s', reducedMotion = false } = {}) {
    this.canvas = canvas;
    this.era = initialEra;
    this.cameraMode = 'flyover';
    this.speedMultiplier = reducedMotion ? 0.35 : 1.0;
    this.paused = false;
    this.reducedMotion = reducedMotion;

    this.elapsed = 0;
    this.cameraZ = 0;
    this.currentY = CAMERA_MODES.flyover.baseY;
    this.currentX = 0;
    this.currentFov = CAMERA_MODES.flyover.fov;
    this.currentLookOffset = CAMERA_MODES.flyover.lookDownOffset;

    // Interactive pointer look state
    this.pointerNormX = 0;
    this.pointerNormY = 0;
    this.isDragging = false;
    this.dragYaw = 0;
    this.dragPitch = 0;
    this.targetDragYaw = 0;
    this.targetDragPitch = 0;

    this.#initRenderer();
    this.#initScene();
    this.#initLighting();
    this.#initPostProcessing();
    this.#initWorlds();
    this.setEra(initialEra);
  }

  #initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.maxAnisotropy = Math.min(this.renderer.capabilities.getMaxAnisotropy(), 16);
  }

  #initScene() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      CAMERA_MODES.flyover.fov,
      window.innerWidth / window.innerHeight,
      0.5,
      3200
    );
    this.camera.position.set(0, CAMERA_MODES.flyover.baseY, 0);

    this.modernEnvMap = createModernEnvMap(this.renderer);
    this.baseClassicFogDensity = 0.00095;
    this.baseModernFogDensity = 0.00112;
    this.classicFog = new THREE.FogExp2('#000004', this.baseClassicFogDensity);
    this.modernFog = new THREE.FogExp2('#020912', this.baseModernFogDensity);
  }

  #initLighting() {
    // Modern PBR scene lighting rig (disabled/dimmed in 1982 flat-vector mode)
    this.modernLights = new THREE.Group();

    const hemi = new THREE.HemisphereLight('#2299cc', '#02060e', 0.65);
    this.modernLights.add(hemi);

    const keyDir = new THREE.DirectionalLight('#7ce8ff', 1.15);
    keyDir.position.set(-40, 120, 40);
    this.modernLights.add(keyDir);

    const rimDir = new THREE.DirectionalLight('#ff7b24', 0.85);
    rimDir.position.set(80, 45, -120);
    this.modernLights.add(rimDir);

    // Dynamic moving neon bounce lights riding along the canyon with the camera
    this.cyanRunnerLight = new THREE.PointLight('#44eeff', 38, 95, 1.8);
    this.cyanRunnerLight.position.set(-14, 14, -24);
    this.modernLights.add(this.cyanRunnerLight);

    this.amberRunnerLight = new THREE.PointLight('#ff7a18', 32, 95, 1.8);
    this.amberRunnerLight.position.set(16, 12, -52);
    this.modernLights.add(this.amberRunnerLight);

    this.scene.add(this.modernLights);
  }

  #initPostProcessing() {
    this.composer = new EffectComposer(this.renderer);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(this.renderPass);

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.85,
      0.45,
      0.2
    );
    this.composer.addPass(this.bloomPass);

    this.outputPass = new OutputPass();
    this.composer.addPass(this.outputPass);
  }

  #initWorlds() {
    this.classicCity = createClassicCity(this.maxAnisotropy);
    this.modernCity = createModernCity(this.maxAnisotropy);

    this.scene.add(this.classicCity.group);
    this.scene.add(this.modernCity.group);
  }

  setEra(era) {
    this.era = era === 'modern' ? 'modern' : '1980s';
    const isModern = this.era === 'modern';

    this.classicCity.group.visible = !isModern;
    this.modernCity.group.visible = isModern;
    this.modernLights.visible = isModern;

    if (isModern) {
      this.scene.background = new THREE.Color('#01040a');
      this.scene.fog = this.modernFog;
      this.scene.environment = this.modernEnvMap;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.0;
      this.bloomPass.strength = 0.64;
      this.bloomPass.radius = 0.42;
      this.bloomPass.threshold = 0.44;
    } else {
      this.scene.background = new THREE.Color('#000000');
      this.scene.fog = this.classicFog;
      this.scene.environment = null;
      this.renderer.toneMapping = THREE.LinearToneMapping;
      this.renderer.toneMappingExposure = 1.02;
      this.bloomPass.strength = 0.64;
      this.bloomPass.radius = 0.3;
      this.bloomPass.threshold = 0.22;
    }
  }

  setCameraMode(mode) {
    if (CAMERA_MODES[mode]) {
      this.cameraMode = mode;
    }
  }

  setSpeed(multiplier) {
    this.speedMultiplier = Math.max(0.2, Math.min(2.5, multiplier));
  }

  setPaused(isPaused) {
    this.paused = Boolean(isPaused);
  }

  setReducedMotion(reduced) {
    this.reducedMotion = Boolean(reduced);
  }

  setPointerLook(normX, normY) {
    this.pointerNormX = normX;
    this.pointerNormY = normY;
  }

  applyDragDelta(dx, dy) {
    this.targetDragYaw = THREE.MathUtils.clamp(this.targetDragYaw - dx * 0.0045, -1.15, 1.15);
    this.targetDragPitch = THREE.MathUtils.clamp(this.targetDragPitch - dy * 0.0035, -0.55, 0.65);
  }

  setDragging(dragging) {
    this.isDragging = dragging;
  }

  resetLook() {
    this.targetDragYaw = 0;
    this.targetDragPitch = 0;
  }

  resize(width, height) {
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.composer.setSize(width, height);
  }

  update(rawDelta) {
    const dt = Math.min(rawDelta, 0.05);
    const activeDt = this.paused ? 0 : dt;

    const baseVelocity = 34;
    const motionScale = this.reducedMotion ? 0.35 : 1.0;
    const velocity = baseVelocity * this.speedMultiplier * motionScale;

    this.elapsed += activeDt;
    this.cameraZ -= velocity * activeDt;

    // Smooth camera choreography
    const cfg = CAMERA_MODES[this.cameraMode];
    const damp = this.reducedMotion ? 0.12 : 1 - Math.exp(-3.2 * dt);

    const swayAmp = this.reducedMotion ? 0.18 : 1.0;
    const targetX = Math.sin(this.elapsed * 0.24) * cfg.swayX * swayAmp;
    const targetY = cfg.baseY + Math.sin(this.elapsed * 0.37) * cfg.swayY * swayAmp;

    this.currentX = THREE.MathUtils.lerp(this.currentX, targetX, damp);
    this.currentY = THREE.MathUtils.lerp(this.currentY, targetY, damp);
    this.currentFov = THREE.MathUtils.lerp(this.currentFov, cfg.fov, damp);
    this.currentLookOffset = THREE.MathUtils.lerp(this.currentLookOffset, cfg.lookDownOffset, damp);

    if (Math.abs(this.camera.fov - this.currentFov) > 0.02) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }

    // Gently clear aerial haze at High Vista altitude so the full metropolis gleams below
    const fogScale = cfg.fogScale ?? 1.0;
    this.classicFog.density = THREE.MathUtils.lerp(
      this.classicFog.density,
      this.baseClassicFogDensity * fogScale,
      damp
    );
    this.modernFog.density = THREE.MathUtils.lerp(
      this.modernFog.density,
      this.baseModernFogDensity * fogScale,
      damp
    );

    // Spring-return drag look when user releases drag
    if (!this.isDragging) {
      const spring = 1 - Math.exp(-2.8 * dt);
      this.targetDragYaw = THREE.MathUtils.lerp(this.targetDragYaw, 0, spring);
      this.targetDragPitch = THREE.MathUtils.lerp(this.targetDragPitch, 0, spring);
    }
    const lookSmooth = 1 - Math.exp(-8 * dt);
    this.dragYaw = THREE.MathUtils.lerp(this.dragYaw, this.targetDragYaw, lookSmooth);
    this.dragPitch = THREE.MathUtils.lerp(this.dragPitch, this.targetDragPitch, lookSmooth);

    // Position camera
    this.camera.position.set(this.currentX, this.currentY, this.cameraZ);

    // Compute look-at target incorporating subtle mouse parallax + drag orbit
    const parallaxX = this.reducedMotion ? 0 : this.pointerNormX * 8;
    const parallaxY = this.reducedMotion ? 0 : -this.pointerNormY * 4.5;
    const lookDist = 68;
    const yawAngle = this.dragYaw;
    const pitchOffset = Math.sin(this.dragPitch) * lookDist;

    const lookX = this.currentX * 0.55 + Math.sin(yawAngle) * lookDist + parallaxX;
    const lookY = Math.max(1.2, this.currentY + this.currentLookOffset + pitchOffset + parallaxY);
    const lookZ = this.cameraZ - Math.cos(yawAngle) * lookDist;

    this.camera.lookAt(lookX, lookY, lookZ);

    // Gentle cinematic bank roll as camera curves down the canyon
    if (!this.reducedMotion) {
      const dxDt = Math.cos(this.elapsed * 0.24) * cfg.swayX * 0.24;
      this.camera.rotation.z += -dxDt * cfg.bankFactor;
    }

    // Move modern canyon bounce lights with camera
    this.cyanRunnerLight.position.set(-14, 15, this.cameraZ - 26);
    this.amberRunnerLight.position.set(16, 13, this.cameraZ - 58);

    // Keep both worlds synced in lockstep so toggling eras is instant & spatially coherent
    this.classicCity.update(activeDt, this.elapsed, this.cameraZ);
    this.modernCity.update(activeDt, this.elapsed, this.cameraZ);

    this.composer.render();
  }

  getTelemetry() {
    const distance = Math.abs(Math.floor(this.cameraZ));
    const sector = Math.floor(distance / 90) % 999;
    const altitude = Math.round(this.currentY * 4.2);
    const speedKmh = this.paused ? 0 : Math.round(34 * this.speedMultiplier * (this.reducedMotion ? 0.35 : 1) * 6.8);
    return {
      sector: String(sector).padStart(3, '0'),
      altitude: `${altitude}m`,
      velocity: `${speedKmh} km/h`,
    };
  }
}
