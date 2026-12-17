import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import {
  CHUNK_COUNT,
  CHUNK_LENGTH,
  CORRIDOR_HALF_WIDTH,
  WORLD_SPAN_Z,
  generateChunkLayout,
} from './constants.js';
import {
  createModernGridOverlayTextures,
  createModernObsidianFacade,
  createRadialGlowTexture,
  createRoofPerimeterTexture,
  createSoftBeamTexture,
} from './textures.js';
import {
  buildModernLightCycleLegacy,
  buildModernLightJetLegacy,
  buildModernRecognizerLegacy,
} from './heroModels.js';

/**
 * Movie-authentic Modern TRON (Legacy / Ares) World:
 * - Real-time planar mirror-black glass floor (Reflector + dark obsidian grid overlay)
 * - Procedural animated brooding storm-cloud sky dome under-lit by the Portal Beam
 * - Monumental minimalist brutalist black-glass megastructures (90% pure obsidian,
 *   razor-thin incandescent white-cyan & molten Clu-orange architectural edge strips)
 * - Iconic circular Disc-Wars Colosseum Arena flanking the corridor
 * - Jagged Outlands black basalt cliffs bordering the central Portal Spire beam
 * - Daniel Simon open-hub Light Cycles with shimmering glass-energy light trails
 * - Armored dark-obsidian Modern Recognizers with subtle gradient thruster glow
 * - Swept-wing Light Jets & fine circular atmospheric mist particles
 */
export function createModernCity(maxAnisotropy = 16) {
  const group = new THREE.Group();
  group.name = 'modern-tron-world';

  // --- Textures & Minimalist Obsidian PBR Materials ---
  const floorSize = 3600;
  const floorRepeat = 152;
  const gridOverlay = createModernGridOverlayTextures(maxAnisotropy, floorRepeat);
  const facadeCyan = createModernObsidianFacade('cyan', maxAnisotropy);
  const facadeAmber = createModernObsidianFacade('amber', maxAnisotropy);
  const facadeIce = createModernObsidianFacade('ice', maxAnisotropy);
  const portalGlowTex = createRadialGlowTexture('#ffffff', '#72f4ff');
  const softParticleTex = createRadialGlowTexture('#ffffff', '#8af4ff');
  const softRedWashTex = createSoftBeamTexture('#ff3d14');
  const roofPerimeterTex = createRoofPerimeterTexture(10, maxAnisotropy);
  const unitRoofPlane = new THREE.PlaneGeometry(1, 1);
  unitRoofPlane.rotateX(-Math.PI / 2);

  const roofPerimeterIceMat = new THREE.MeshBasicMaterial({
    map: roofPerimeterTex,
    color: '#c4fbff',
  });
  const roofPerimeterAmberMat = new THREE.MeshBasicMaterial({
    map: roofPerimeterTex,
    color: '#ff6a00',
  });

  const pureObsidianMat = new THREE.MeshStandardMaterial({
    color: '#03060c',
    metalness: 0.94,
    roughness: 0.14,
  });

  const matteBasaltMat = new THREE.MeshStandardMaterial({
    color: '#04080f',
    metalness: 0.35,
    roughness: 0.85,
  });

  const buildingMaterials = {
    cyan: new THREE.MeshStandardMaterial({
      map: facadeCyan.map,
      emissiveMap: facadeCyan.emissiveMap,
      emissive: new THREE.Color('#78f4ff'),
      emissiveIntensity: 1.35,
      metalness: 0.92,
      roughness: 0.16,
    }),
    amber: new THREE.MeshStandardMaterial({
      map: facadeAmber.map,
      emissiveMap: facadeAmber.emissiveMap,
      emissive: new THREE.Color('#ff6a00'),
      emissiveIntensity: 1.45,
      metalness: 0.92,
      roughness: 0.16,
    }),
    ice: new THREE.MeshStandardMaterial({
      map: facadeIce.map,
      emissiveMap: facadeIce.emissiveMap,
      emissive: new THREE.Color('#c4fcff'),
      emissiveIntensity: 1.25,
      metalness: 0.95,
      roughness: 0.12,
    }),
  };

  const ledIceMat = new THREE.MeshBasicMaterial({ color: '#d8fcff' });
  const ledCyanMat = new THREE.MeshBasicMaterial({ color: '#68f2ff' });
  const ledAmberMat = new THREE.MeshBasicMaterial({ color: '#ff6a00' });
  const ledCrimsonMat = new THREE.MeshBasicMaterial({ color: '#ff222e' });

  // --- REAL-TIME MIRROR-BLACK OBSIDIAN FLOOR (Reflector + Glass Grid Overlay!) ---
  const mirrorGeo = new THREE.PlaneGeometry(floorSize, floorSize);
  const mirrorFloor = new Reflector(mirrorGeo, {
    clipBias: 0.003,
    textureWidth: 512,
    textureHeight: 512,
    color: 0x3b586a, // Dark wet obsidian glass tint so reflections stay moody & cinematic
  });
  mirrorFloor.rotation.x = -Math.PI / 2;
  mirrorFloor.position.y = -0.02;
  group.add(mirrorFloor);

  // Semi-transparent tinted dark glass grid layer over the mirror
  const gridFloorMat = new THREE.MeshStandardMaterial({
    map: gridOverlay.map,
    emissiveMap: gridOverlay.emissiveMap,
    emissive: new THREE.Color('#8ef6ff'),
    emissiveIntensity: 1.15,
    metalness: 0.85,
    roughness: 0.15,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });
  const gridFloor = new THREE.Mesh(new THREE.PlaneGeometry(floorSize, floorSize), gridFloorMat);
  gridFloor.rotation.x = -Math.PI / 2;
  gridFloor.position.y = 0.02;
  group.add(gridFloor);

  // --- Shared Geometries ---
  const unitBox = new THREE.BoxGeometry(1, 1, 1);

  // --- Reusable Monumental Obsidian Corridor Chunks ---
  const chunks = [];
  const animatedRings = [];

  for (let c = 0; c < CHUNK_COUNT; c++) {
    const chunk = new THREE.Group();
    const layout = generateChunkLayout(c);

    // Sleek raised dark-glass highway parapets with razor-thin recessed LED edge
    for (const side of [-1, 1]) {
      const parapet = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 0.85, CHUNK_LENGTH),
        pureObsidianMat
      );
      parapet.position.set(side * (CORRIDOR_HALF_WIDTH - 1.8), 0.425, 0);
      chunk.add(parapet);

      const ledLine = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.12, CHUNK_LENGTH),
        ledIceMat
      );
      ledLine.position.set(side * (CORRIDOR_HALF_WIDTH - 2.55), 0.62, 0);
      chunk.add(ledLine);

      // Sleek recessed outer roadway strip (cyan on left, subtle warm orange on right)
      const roadAccent = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.04, CHUNK_LENGTH),
        side === 1 ? ledAmberMat : ledCyanMat
      );
      roadAccent.position.set(side * 12, 0.04, 0);
      chunk.add(roadAccent);
    }

    // Minimalist white-cyan recessed centerline optical dashes
    const dashGeo = new THREE.BoxGeometry(0.14, 0.04, 14);
    for (let dz = -CHUNK_LENGTH / 2 + 12; dz < CHUNK_LENGTH / 2; dz += 28) {
      const dash = new THREE.Mesh(dashGeo, ledIceMat);
      dash.position.set(0, 0.04, dz);
      chunk.add(dash);
    }

    // Monumental Brutalist Obsidian Megastructures
    for (const s of layout.structures) {
      const sGroup = new THREE.Group();
      sGroup.position.set(s.x, 0, s.zLocal);

      const isAmber = s.accent === 'amber';
      const facadeMat = isAmber
        ? buildingMaterials.amber
        : s.tier === 0 && s.kind === 'spire'
        ? buildingMaterials.ice
        : buildingMaterials.cyan;
      const trimMat = isAmber ? ledAmberMat : ledIceMat;

      if (s.kind === 'cantilever') {
        // Iconic Legacy brutalist cantilevered obsidian slab overhang!
        const stemH = s.height * 0.62;
        const stem = new THREE.Mesh(unitBox, pureObsidianMat);
        stem.scale.set(s.width * 0.72, stemH, s.depth * 0.82);
        stem.position.y = stemH * 0.5;
        sGroup.add(stem);

        const topH = s.height * 0.44;
        const overhang = new THREE.Mesh(unitBox, facadeMat);
        overhang.scale.set(s.width * 1.15, topH, s.depth);
        const shiftX = (s.x > 0 ? -1 : 1) * s.width * 0.18;
        overhang.position.set(shiftX, stemH + topH * 0.5, 0);
        sGroup.add(overhang);

        // Razor-thin glowing underside reveal line on the cantilever
        const reveal = new THREE.Mesh(unitBox, trimMat);
        reveal.scale.set(s.width * 1.16, 0.24, s.depth + 0.16);
        reveal.position.set(shiftX, stemH + 0.12, 0);
        sGroup.add(reveal);

        const roofEdge = new THREE.Mesh(
          unitRoofPlane,
          isAmber ? roofPerimeterAmberMat : roofPerimeterIceMat
        );
        roofEdge.scale.set(s.width * 1.15, 1, s.depth);
        roofEdge.position.set(shiftX, stemH + topH + 0.12, 0);
        sGroup.add(roofEdge);
      } else if (s.kind === 'mesa') {
        // Terraced stepped dark-obsidian glass arcology
        const tiers = 3;
        let curY = 0;
        for (let t = 0; t < tiers; t++) {
          const frac = 1 - t * 0.24;
          const th = s.height * (t === 0 ? 0.44 : t === 1 ? 0.32 : 0.28);
          const block = new THREE.Mesh(unitBox, t === 1 ? pureObsidianMat : facadeMat);
          block.scale.set(s.width * frac, th, s.depth * frac);
          block.position.y = curY + th * 0.5;
          sGroup.add(block);

          // Razor-sharp hollow horizontal perimeter light line (dark obsidian interior)
          const rim = new THREE.Mesh(
            unitRoofPlane,
            isAmber ? roofPerimeterAmberMat : roofPerimeterIceMat
          );
          rim.scale.set(s.width * frac, 1, s.depth * frac);
          rim.position.y = curY + th + 0.12;
          sGroup.add(rim);
          curY += th;
        }
      } else if (s.kind === 'spire') {
        // Twin-blade obsidian spire with floating incandescent identity-disc halo
        const h = s.height * 1.18;
        const blade = new THREE.Mesh(unitBox, facadeMat);
        blade.scale.set(s.width * 0.68, h, s.depth * 0.68);
        blade.position.y = h * 0.5;
        sGroup.add(blade);

        const crown = new THREE.Mesh(
          unitRoofPlane,
          isAmber ? roofPerimeterAmberMat : roofPerimeterIceMat
        );
        crown.scale.set(s.width * 0.68, 1, s.depth * 0.68);
        crown.position.y = h + 0.12;
        sGroup.add(crown);

        if (s.tier === 0) {
          const haloRing = new THREE.Mesh(
            new THREE.TorusGeometry(s.width * 0.46, 0.18, 8, 36),
            trimMat
          );
          haloRing.rotation.x = Math.PI / 2;
          haloRing.position.y = h + 4.2;
          sGroup.add(haloRing);
          animatedRings.push({ ring: haloRing, baseY: haloRing.position.y, phase: s.x * 0.1 + s.zLocal });
        }
      } else {
        // Brooding tall black-glass monolith
        const h = s.height * 1.15;
        const body = new THREE.Mesh(unitBox, facadeMat);
        body.scale.set(s.width, h, s.depth);
        body.position.y = h * 0.5;
        sGroup.add(body);

        const cap = new THREE.Mesh(
          unitRoofPlane,
          isAmber ? roofPerimeterAmberMat : roofPerimeterIceMat
        );
        cap.scale.set(s.width, 1, s.depth);
        cap.position.y = h + 0.12;
        sGroup.add(cap);
      }

      chunk.add(sGroup);
    }

    // Sleek Minimalist Obsidian Glass Skybridge spanning the canyon
    if (layout.hasBridge) {
      const spanW = CORRIDOR_HALF_WIDTH * 2 + 16;
      const bridgeY = layout.bridgeHeight + 4;

      const deck = new THREE.Mesh(new THREE.BoxGeometry(spanW, 1.4, 5.2), pureObsidianMat);
      deck.position.set(0, bridgeY, 0);
      chunk.add(deck);

      for (const zFace of [-2.65, 2.65]) {
        const edge = new THREE.Mesh(new THREE.BoxGeometry(spanW, 0.18, 0.14), ledIceMat);
        edge.position.set(0, bridgeY - 0.35, zFace);
        chunk.add(edge);
      }
    }

    // Iconic Circular Disc-Wars Colosseum Arena Landmark (Legacy signature!)
    if (layout.hasArenaLandmark) {
      const arena = new THREE.Group();
      arena.position.set(layout.arenaSide * (CORRIDOR_HALF_WIDTH + 52), 0, 0);

      const bowl = new THREE.Mesh(
        new THREE.CylinderGeometry(30, 35, 16, 36, 1, true),
        new THREE.MeshStandardMaterial({
          color: '#040810',
          metalness: 0.92,
          roughness: 0.18,
          side: THREE.DoubleSide,
        })
      );
      bowl.position.y = 8;
      arena.add(bowl);

      // Concentric icy-white architectural stadium light rings
      for (let r = 0; r < 3; r++) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(30.5 + r * 1.4, 0.24, 8, 48),
          r === 0 ? ledIceMat : ledCyanMat
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 16.2 - r * 3.5;
        arena.add(ring);
      }
      chunk.add(arena);
    }

    // Sleek illuminated lateral cross-avenues cutting across the sprawling obsidian metropolis
    if (layout.hasCrossHighway) {
      for (const side of [-1, 1]) {
        const crossStrip = new THREE.Mesh(
          new THREE.BoxGeometry(900, 0.08, 0.45),
          ledCyanMat
        );
        crossStrip.position.set(side * (CORRIDOR_HALF_WIDTH + 455), 0.08, 0);
        chunk.add(crossStrip);
      }
    }

    // Vast Outer-District Obsidian Sprawl (instanced dark glass monoliths + hollow razor LED roof perimeters!)
    const sprawlCount = layout.sprawl.length;
    const sprawlBodies = new THREE.InstancedMesh(unitBox, buildingMaterials.cyan, sprawlCount);
    const sprawlRims = new THREE.InstancedMesh(
      unitRoofPlane,
      new THREE.MeshBasicMaterial({ map: roofPerimeterTex, color: '#ffffff' }),
      sprawlCount
    );
    const dummy = new THREE.Object3D();
    const iceCol = new THREE.Color('#a8f8ff');
    const cyanCol = new THREE.Color('#48d8f0');
    const amberCol = new THREE.Color('#ff6a00');

    layout.sprawl.forEach((b, idx) => {
      dummy.position.set(b.x, b.height * 0.5, b.zLocal);
      dummy.scale.set(b.width, b.height, b.depth);
      dummy.updateMatrix();
      sprawlBodies.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(b.x, b.height + 0.12, b.zLocal);
      dummy.scale.set(b.width, 1, b.depth);
      dummy.updateMatrix();
      sprawlRims.setMatrixAt(idx, dummy.matrix);
      sprawlRims.setColorAt(idx, b.isAccent ? amberCol : idx % 2 === 0 ? iceCol : cyanCol);
    });
    sprawlBodies.instanceMatrix.needsUpdate = true;
    sprawlRims.instanceMatrix.needsUpdate = true;
    if (sprawlRims.instanceColor) sprawlRims.instanceColor.needsUpdate = true;
    chunk.add(sprawlBodies);
    chunk.add(sprawlRims);

    chunk.position.z = -c * CHUNK_LENGTH;
    chunks.push(chunk);
    group.add(chunk);
  }

  // --- BROODING ANIMATED STORM-CLOUD SKY DOME + PORTAL SPIRE & OUTLANDS CLIFFS ---
  const horizonRig = new THREE.Group();
  group.add(horizonRig);

  // Procedural animated Legacy storm-cloud shader sky dome
  const skyUniforms = {
    uTime: { value: 0 },
  };
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: skyUniforms,
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec3 vDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = p * 2.04 + vec2(13.7, 7.3);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        float h = clamp(vDir.y, 0.0, 1.0);
        // Project sky dome onto cloud plane for dramatic layered storm banks
        vec2 cloudUv = vDir.xz / (h + 0.24) * 1.45;
        cloudUv += vec2(uTime * 0.012, -uTime * 0.018);

        float n1 = fbm(cloudUv);
        float n2 = fbm(cloudUv * 2.1 - vec2(uTime * 0.016, 0.0));
        float clouds = smoothstep(0.32, 0.82, n1 * 0.68 + n2 * 0.32);

        // Portal under-lighting concentrated around forward horizon (-Z)
        float forwardGlow = pow(max(0.0, -vDir.z), 4.0) * exp(-h * 3.8);

        vec3 zenith = vec3(0.004, 0.012, 0.025);
        vec3 horizon = vec3(0.024, 0.085, 0.145);
        vec3 cloudLit = vec3(0.075, 0.26, 0.39);
        vec3 portalUnderGlow = vec3(0.32, 0.85, 1.0) * forwardGlow * (0.45 + 0.55 * clouds);

        vec3 baseSky = mix(horizon, zenith, smoothstep(0.0, 0.62, h));
        vec3 col = mix(baseSky, cloudLit * (0.45 + 0.55 * (1.0 - h)), clouds * 0.42 * smoothstep(0.02, 0.35, h));
        col += portalUnderGlow * 0.55;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(2200, 32, 24), skyMat);
  horizonRig.add(skyDome);

  // Jagged Dark Basalt Outlands Cliffs framing the vast far horizon
  const cliffSpecs = [
    [-1120, 210, 320], [-840, 280, 350], [-560, 175, 270], [-320, 145, 240],
    [330, 155, 250], [580, 195, 280], [860, 290, 360], [1140, 220, 320],
  ];
  for (const [cx, ch, cw] of cliffSpecs) {
    const cliffGeo = new THREE.ConeGeometry(cw * 0.72, ch, 5);
    const cliff = new THREE.Mesh(cliffGeo, matteBasaltMat);
    cliff.position.set(cx, ch * 0.45, -1220);
    cliff.rotation.y = cx * 0.05;
    horizonRig.add(cliff);
  }

  // Monumental Center-Horizon Portal Spire & Blazing White-Blue Portal Beam
  const portalSpire = new THREE.Group();
  portalSpire.position.set(0, 0, -980);
  portalSpire.scale.setScalar(1.65);

  for (const side of [-1, 1]) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(18, 165, 24), buildingMaterials.ice);
    blade.position.set(side * 25, 82.5, 0);
    portalSpire.add(blade);

    const innerLip = new THREE.Mesh(new THREE.BoxGeometry(0.65, 164, 24.3), ledIceMat);
    innerLip.position.set(side * 16, 82, 0);
    portalSpire.add(innerLip);
  }

  // Slowly rotating Portal Crown Rings
  const portalRings = [];
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(32 + i * 11, 0.36, 10, 56),
      i === 1 ? ledIceMat : ledCyanMat
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 158 + i * 10;
    portalSpire.add(ring);
    portalRings.push(ring);
  }

  // Iconic Blazing White-Blue Portal Beam piercing into the storm clouds
  const beamCore = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 4.4, 620, 20, 1, true),
    new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.94,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    })
  );
  beamCore.position.y = 310;
  portalSpire.add(beamCore);

  const beamHalo = new THREE.Mesh(
    new THREE.CylinderGeometry(12, 16, 620, 20, 1, true),
    new THREE.MeshBasicMaterial({
      color: '#5cf2ff',
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    })
  );
  beamHalo.position.y = 310;
  portalSpire.add(beamHalo);

  const portalCloudGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: portalGlowTex,
      color: '#9cf6ff',
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.72,
      fog: false,
    })
  );
  portalCloudGlow.scale.set(220, 180, 1);
  portalCloudGlow.position.y = 165;
  portalSpire.add(portalCloudGlow);

  horizonRig.add(portalSpire);

  // --- SCULPTED MODERN TRON: LEGACY RECOGNIZERS ---
  const recognizers = [];
  const recConfigs = [
    { laneX: 0, baseY: 5.5, zOffset: -120, speed: -20, bobPhase: 0, scale: 1.05 },
    { laneX: -14, baseY: 14, zOffset: -300, speed: -12, bobPhase: 1.9, scale: 1.0 },
    { laneX: 14, baseY: 12, zOffset: -480, speed: 12, bobPhase: 3.4, scale: 1.08 },
  ];
  for (const cfg of recConfigs) {
    const mesh = buildModernRecognizerLegacy(cfg.scale, softRedWashTex);
    mesh.position.set(cfg.laneX, cfg.baseY, cfg.zOffset);
    group.add(mesh);
    recognizers.push({ mesh, ...cfg });
  }

  // --- SCULPTED DANIEL SIMON LEGACY LIGHT CYCLES ---
  const modernCycleColors = [
    '#7cf6ff', '#ff6a00', '#7cf6ff', '#ff2a18',
    '#ff6a00', '#a8f8ff', '#ff6a00', '#7cf6ff',
  ];
  const laneXs = [-24, -17.5, -10.5, -4.5, 4.5, 10.5, 17.5, 24];
  const cycles = [];
  for (let i = 0; i < laneXs.length; i++) {
    const dir = i % 2 === 0 ? -1 : 1;
    const mesh = buildModernLightCycleLegacy(modernCycleColors[i], dir);
    mesh.position.set(laneXs[i], 0, -40 - i * 74);
    group.add(mesh);
    cycles.push({
      mesh,
      direction: dir,
      speed: dir < 0 ? 60 + (i % 3) * 14 : 46 + (i % 3) * 12,
    });
  }

  // --- SCULPTED LEGACY LIGHT JETS ---
  const jets = [];
  const jetSpecs = [
    { color: '#7cf6ff', x: -20, y: 48, z: -130, speed: 96, sway: 7 },
    { color: '#ff6a00', x: 22, y: 56, z: -290, speed: 108, sway: -6 },
    { color: '#a8f8ff', x: 8, y: 42, z: -450, speed: 102, sway: 5 },
  ];
  for (const spec of jetSpecs) {
    const mesh = buildModernLightJetLegacy(spec.color);
    mesh.position.set(spec.x, spec.y, spec.z);
    group.add(mesh);
    jets.push({ mesh, ...spec });
  }

  // --- FINE CIRCULAR ATMOSPHERIC MIST / DIGITAL RAIN MOTES (No square pixels!) ---
  const particleCount = 650;
  const pPos = new Float32Array(particleCount * 3);
  const pCol = new Float32Array(particleCount * 3);
  const pColorObj = new THREE.Color();
  for (let i = 0; i < particleCount; i++) {
    // Keep a small clear radius right in front of the camera lens so no giant close-up bokeh blobs appear
    const rx = (Math.random() - 0.5) * 210;
    pPos[i * 3] = Math.abs(rx) < 8 ? rx + (rx >= 0 ? 8 : -8) : rx;
    pPos[i * 3 + 1] = 2 + Math.random() * 80;
    pPos[i * 3 + 2] = -Math.random() * 360 + 20;
    pColorObj.set(i % 7 === 0 ? '#ff7a20' : '#a8f6ff');
    pCol[i * 3] = pColorObj.r;
    pCol[i * 3 + 1] = pColorObj.g;
    pCol[i * 3 + 2] = pColorObj.b;
  }
  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  particleGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  const dataParticles = new THREE.Points(
    particleGeo,
    new THREE.PointsMaterial({
      size: 1.25,
      map: softParticleTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.6,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  group.add(dataParticles);

  // --- Update Loop ---
  function update(dt, elapsed, cameraZ) {
    // Keep mirror floor & dark glass grid centered on camera; scroll grid UVs
    mirrorFloor.position.z = cameraZ;
    gridFloor.position.z = cameraZ;
    const tileWorldSize = floorSize / floorRepeat;
    const uvOffset = -cameraZ / tileWorldSize;
    gridOverlay.map.offset.y = uvOffset;
    gridOverlay.emissiveMap.offset.y = uvOffset;

    // Recycle city chunks endlessly (keep ~12 chunks ahead, ~2 behind camera)
    for (const chunk of chunks) {
      if (chunk.position.z - cameraZ > CHUNK_LENGTH * 2.2) {
        chunk.position.z -= WORLD_SPAN_Z;
      } else if (chunk.position.z - cameraZ < -WORLD_SPAN_Z + CHUNK_LENGTH * 2.2) {
        chunk.position.z += WORLD_SPAN_Z;
      }
    }

    // Horizon storm clouds & Portal Spire glide ahead
    horizonRig.position.z = cameraZ;
    skyUniforms.uTime.value = elapsed;

    // Portal crown rings rotate gently
    portalRings.forEach((ring, idx) => {
      ring.rotation.z = elapsed * (idx % 2 === 0 ? 0.3 : -0.42);
    });

    // Floating rooftop rings hover
    for (const item of animatedRings) {
      item.ring.position.y = item.baseY + Math.sin(elapsed * 1.4 + item.phase) * 0.85;
    }

    // Armored Recognizers patrol
    for (const rec of recognizers) {
      rec.mesh.position.z += rec.speed * dt;
      rec.mesh.position.y = rec.baseY + Math.sin(elapsed * 1.2 + rec.bobPhase) * 1.3;
      if (rec.mesh.position.z > cameraZ + 110) {
        rec.mesh.position.z -= WORLD_SPAN_Z * 0.78;
      } else if (rec.mesh.position.z < cameraZ - WORLD_SPAN_Z * 0.78) {
        rec.mesh.position.z += WORLD_SPAN_Z * 0.78;
      }
    }

    // Light Cycles streak across the mirror floor
    for (const c of cycles) {
      c.mesh.position.z += c.direction * c.speed * dt;
      if (c.mesh.position.z > cameraZ + 95) {
        c.mesh.position.z = cameraZ - 520 - Math.random() * 90;
      } else if (c.mesh.position.z < cameraZ - 580) {
        c.mesh.position.z = cameraZ + 85 + Math.random() * 40;
      }
    }

    // High-altitude Light Jets bank smoothly
    for (const jet of jets) {
      jet.mesh.position.z -= jet.speed * dt;
      jet.mesh.rotation.z = Math.sin(elapsed * 0.75 + jet.x) * 0.28;
      jet.mesh.position.x = jet.x + Math.sin(elapsed * 0.55 + jet.y) * jet.sway;
      if (jet.mesh.position.z < cameraZ - 500) {
        jet.mesh.position.z = cameraZ + 90 + Math.random() * 60;
      }
    }

    // Gentle drifting atmospheric mist particles
    const posAttr = particleGeo.attributes.position;
    for (let i = 0; i < particleCount; i++) {
      let py = posAttr.getY(i) - dt * 3.0;
      let pz = posAttr.getZ(i);
      if (py < 1.5) py = 78;
      if (pz > cameraZ + 30) pz -= 360;
      else if (pz < cameraZ - 330) pz += 360;
      posAttr.setY(i, py);
      posAttr.setZ(i, pz);
    }
    posAttr.needsUpdate = true;
  }

  return { group, update };
}
