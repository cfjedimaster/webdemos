import * as THREE from 'three';
import {
  CHUNK_COUNT,
  CHUNK_LENGTH,
  CORRIDOR_HALF_WIDTH,
  WORLD_SPAN_Z,
  generateChunkLayout,
} from './constants.js';
import {
  createClassicCircuitFloorTexture,
  createClassicFacadeTexture,
  createRadialGlowTexture,
  createRoofPerimeterTexture,
} from './textures.js';
import {
  buildClassicLightCycle1982,
  buildClassicRecognizer1982,
  buildClassicSolarSailer1982,
} from './heroModels.js';

function addCleanOutline(parent, geometry, material, thresholdAngle = 22) {
  const edges = new THREE.EdgesGeometry(geometry, thresholdAngle);
  const line = new THREE.LineSegments(edges, material);
  parent.add(line);
  return line;
}

/**
 * Movie-authentic 1982 TRON Electronic World (Syd Mead / MAGI Synthavision):
 * - Pitch-black backlit microchip circuit-board plain & grand electronic canyon
 * - Austere dark-matte monolithic mesas, stepped ziggurats, & backlit conduits
 *   with crisp Kodalith electric-cyan / cobalt / stark white contour lines
 * - Iconic crimson-red / orange 1982 Recognizers patrolling overhead
 * - Sculpted Syd Mead teardrop-canopy Light Cycles with solid backlit jetwalls
 * - Classic I/O Tower rising from circular circuit plaza + blazing vertical beam
 * - Ominous rotating red conical MCP Mesa on the right horizon
 * - Tall diamond-sail Solar Sailer riding an elevated glowing blue laser rail
 * - Stark pitch-black starless void sky with glowing sapphire horizon & vector mesas
 */
export function createClassicCity(maxAnisotropy = 16) {
  const group = new THREE.Group();
  group.name = 'classic-tron-world';

  // --- Textures & Disciplined 1982 Kodalith Backlit Materials ---
  const floorSize = 3600;
  const floorRepeat = 98;
  const floorTex = createClassicCircuitFloorTexture(maxAnisotropy, floorRepeat);
  const facadeCyan = createClassicFacadeTexture('cyan', maxAnisotropy);
  const facadeCrimson = createClassicFacadeTexture('crimson', maxAnisotropy);
  const cyanHaloTex = createRadialGlowTexture('#ffffff', '#00d8ff');
  const redHaloTex = createRadialGlowTexture('#ffeedd', '#ff1c2c');
  const roofPerimeterTex = createRoofPerimeterTexture(14, maxAnisotropy);
  const unitRoofPlane = new THREE.PlaneGeometry(1, 1);
  unitRoofPlane.rotateX(-Math.PI / 2);

  const lineCyan = new THREE.LineBasicMaterial({ color: '#00e5ff' });
  const lineCobalt = new THREE.LineBasicMaterial({ color: '#1b7dff' });
  const lineWhite = new THREE.LineBasicMaterial({ color: '#dcffff' });
  const lineCrimson = new THREE.LineBasicMaterial({ color: '#ff2236' });
  const lineOrange = new THREE.LineBasicMaterial({ color: '#ff8414' });

  const matteVoidMat = new THREE.MeshBasicMaterial({ color: '#010308' });
  const darkIndigoMat = new THREE.MeshBasicMaterial({ color: '#030816' });
  const cyanBodyMat = new THREE.MeshBasicMaterial({ map: facadeCyan, color: '#9ee8ff' });
  const crimsonBodyMat = new THREE.MeshBasicMaterial({ map: facadeCrimson, color: '#ff8a96' });

  const glowCyanMat = new THREE.MeshBasicMaterial({ color: '#00ecff' });
  const glowBlueMat = new THREE.MeshBasicMaterial({ color: '#1a8cff' });
  const glowWhiteMat = new THREE.MeshBasicMaterial({ color: '#ebffff' });
  const glowRedMat = new THREE.MeshBasicMaterial({ color: '#ff1c30' });
  const glowOrangeMat = new THREE.MeshBasicMaterial({ color: '#ff8814' });

  // --- Vast Backlit Circuit-Board Plain ---
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(floorSize, floorSize),
    new THREE.MeshBasicMaterial({ map: floorTex })
  );
  floor.rotation.x = -Math.PI / 2;
  group.add(floor);

  // --- Shared Geometric Primitives ---
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const unitPyramid = new THREE.ConeGeometry(0.76, 1, 4);
  unitPyramid.rotateY(Math.PI / 4);
  const unitCylinder = new THREE.CylinderGeometry(0.5, 0.5, 1, 8);
  const unitTruncPyramid = new THREE.CylinderGeometry(0.36, 0.68, 1, 4);
  unitTruncPyramid.rotateY(Math.PI / 4);

  // --- Reusable Monumental Electronic Canyon Chunks ---
  const chunks = [];
  for (let c = 0; c < CHUNK_COUNT; c++) {
    const chunk = new THREE.Group();
    const layout = generateChunkLayout(c);

    // Grand central electronic highway curb conduits (clean backlit cyan & cobalt)
    for (const side of [-1, 1]) {
      const curbBody = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 0.65, CHUNK_LENGTH),
        matteVoidMat
      );
      curbBody.position.set(side * (CORRIDOR_HALF_WIDTH - 2), 0.325, 0);
      chunk.add(curbBody);
      addCleanOutline(chunk, new THREE.BoxGeometry(1.4, 0.65, CHUNK_LENGTH), lineCyan).position.copy(
        curbBody.position
      );

      // Glowing backlit power rail running along the highway edge
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(0.35, 0.25, CHUNK_LENGTH),
        glowCyanMat
      );
      rail.position.set(side * (CORRIDOR_HALF_WIDTH - 2.9), 0.5, 0);
      chunk.add(rail);

      // Clean blue inner Game Grid lane border
      const laneGuide = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.06, CHUNK_LENGTH),
        glowBlueMat
      );
      laneGuide.position.set(side * 12, 0.03, 0);
      chunk.add(laneGuide);
    }

    // Crisp backlit white center optical bus dashes
    const dashGeo = new THREE.BoxGeometry(0.3, 0.06, 9);
    for (let dz = -CHUNK_LENGTH / 2 + 10; dz < CHUNK_LENGTH / 2; dz += 22) {
      const dash = new THREE.Mesh(dashGeo, glowWhiteMat);
      dash.position.set(0, 0.03, dz);
      chunk.add(dash);
    }

    // Monumental 1982 Structures
    for (const s of layout.structures) {
      const sGroup = new THREE.Group();
      sGroup.position.set(s.x, 0, s.zLocal);

      const isHostile = s.accent === 'amber' && s.tier === 0;
      const edgeMat = isHostile ? lineCrimson : s.tier === 0 ? lineCyan : lineCobalt;
      const bodyMat = isHostile ? crimsonBodyMat : s.tier === 0 ? cyanBodyMat : darkIndigoMat;

      if (s.kind === 'mesa') {
        // Classic 1982 flat-topped tapered electronic mesa (Syd Mead signature!)
        const mesa = new THREE.Mesh(unitTruncPyramid, darkIndigoMat);
        mesa.scale.set(s.width * 1.15, s.height * 0.72, s.depth * 1.15);
        mesa.position.y = s.height * 0.36;
        sGroup.add(mesa);
        const mOut = addCleanOutline(sGroup, unitTruncPyramid, edgeMat);
        mOut.scale.copy(mesa.scale);
        mOut.position.copy(mesa.position);

        // Crown circuit platform
        const capH = s.height * 0.24;
        const cap = new THREE.Mesh(unitBox, bodyMat);
        cap.scale.set(s.width * 0.52, capH, s.depth * 0.52);
        cap.position.y = s.height * 0.72 + capH * 0.5;
        sGroup.add(cap);
        const cOut = addCleanOutline(sGroup, unitBox, isHostile ? lineOrange : lineWhite);
        cOut.scale.copy(cap.scale);
        cOut.position.copy(cap.position);
      } else if (s.kind === 'pyramid') {
        // Stark backlit electronic data pyramid
        const pyr = new THREE.Mesh(unitPyramid, matteVoidMat);
        pyr.scale.set(s.width * 1.1, s.height * 0.85, s.depth * 1.1);
        pyr.position.y = s.height * 0.425;
        sGroup.add(pyr);
        const pOut = addCleanOutline(sGroup, unitPyramid, edgeMat);
        pOut.scale.copy(pyr.scale);
        pOut.position.copy(pyr.position);

        // Glowing apex beacon
        const apex = new THREE.Mesh(unitBox, isHostile ? glowRedMat : glowWhiteMat);
        apex.scale.set(0.9, 2.2, 0.9);
        apex.position.y = s.height * 0.85 + 1.1;
        sGroup.add(apex);
      } else if (s.kind === 'spire') {
        // Clean octagonal stepped I/O relay spire
        const baseH = s.height * 0.68;
        const base = new THREE.Mesh(unitCylinder, bodyMat);
        base.scale.set(s.width * 0.65, baseH, s.depth * 0.65);
        base.position.y = baseH * 0.5;
        sGroup.add(base);
        const bOut = addCleanOutline(sGroup, unitCylinder, edgeMat);
        bOut.scale.copy(base.scale);
        bOut.position.copy(base.position);

        // Clean horizontal glowing energy collar ring
        const collar = new THREE.Mesh(
          new THREE.TorusGeometry(s.width * 0.36, 0.35, 6, 16),
          isHostile ? glowRedMat : glowCyanMat
        );
        collar.rotation.x = Math.PI / 2;
        collar.position.y = baseH;
        sGroup.add(collar);

        // Upper data mast
        const mastH = s.height * 0.38;
        const mast = new THREE.Mesh(unitCylinder, matteVoidMat);
        mast.scale.set(s.width * 0.28, mastH, s.depth * 0.28);
        mast.position.y = baseH + mastH * 0.5;
        sGroup.add(mast);
        const mastOut = addCleanOutline(sGroup, unitCylinder, lineWhite);
        mastOut.scale.copy(mast.scale);
        mastOut.position.copy(mast.position);
      } else {
        // Austere dark cantilevered monolith with crisp glowing rim
        const box = new THREE.Mesh(unitBox, bodyMat);
        box.scale.set(s.width, s.height, s.depth);
        box.position.y = s.height * 0.5;
        sGroup.add(box);
        const out = addCleanOutline(sGroup, unitBox, edgeMat);
        out.scale.copy(box.scale);
        out.position.copy(box.position);

        // Clean backlit hollow perimeter roof outline (dark interior, glowing edges)
        const rim = new THREE.Mesh(
          unitRoofPlane,
          new THREE.MeshBasicMaterial({
            map: roofPerimeterTex,
            color: isHostile ? '#ff2236' : '#00ecff',
          })
        );
        rim.scale.set(s.width + 0.1, 1, s.depth + 0.1);
        rim.position.y = s.height + 0.15;
        sGroup.add(rim);
      }

      chunk.add(sGroup);
    }

    // Grand Overhead Backlit Conduit Bridge spanning the canyon
    if (layout.hasBridge) {
      const spanW = CORRIDOR_HALF_WIDTH * 2 + 12;
      const archH = layout.bridgeHeight;

      const beamGeo = new THREE.BoxGeometry(spanW, 2.4, 4.2);
      const beam = new THREE.Mesh(beamGeo, matteVoidMat);
      beam.position.set(0, archH, 0);
      chunk.add(beam);
      addCleanOutline(chunk, beamGeo, lineCyan).position.copy(beam.position);

      // Clean white-cyan optical power bus stripe across the span
      const strip = new THREE.Mesh(new THREE.BoxGeometry(spanW - 2, 0.42, 4.45), glowWhiteMat);
      strip.position.set(0, archH, 0);
      chunk.add(strip);

      // Angled monolithic bridge pylons
      const pylonGeo = new THREE.BoxGeometry(3.4, archH, 4.4);
      for (const side of [-1, 1]) {
        const pylon = new THREE.Mesh(pylonGeo, darkIndigoMat);
        pylon.position.set(side * (CORRIDOR_HALF_WIDTH + 3.5), archH * 0.5, 0);
        chunk.add(pylon);
        addCleanOutline(chunk, pylonGeo, lineCobalt).position.copy(pylon.position);
      }
    }

    // Iconic Game Grid Arena Circular Wall flanking select chunks
    if (layout.hasArenaLandmark) {
      const arena = new THREE.Group();
      arena.position.set(layout.arenaSide * (CORRIDOR_HALF_WIDTH + 48), 0, 0);
      const wallGeo = new THREE.CylinderGeometry(28, 30, 14, 16, 1, true);
      const wall = new THREE.Mesh(
        wallGeo,
        new THREE.MeshBasicMaterial({ color: '#02091a', side: THREE.DoubleSide })
      );
      wall.position.y = 7;
      arena.add(wall);
      addCleanOutline(arena, wallGeo, lineCyan).position.copy(wall.position);

      const topRing = new THREE.Mesh(new THREE.TorusGeometry(28, 0.55, 8, 32), glowWhiteMat);
      topRing.rotation.x = Math.PI / 2;
      topRing.position.y = 14.2;
      arena.add(topRing);
      chunk.add(arena);
    }

    // Illuminated cross-city microchip highway cutting laterally across the sprawling plain
    if (layout.hasCrossHighway) {
      for (const side of [-1, 1]) {
        const crossBus = new THREE.Mesh(
          new THREE.BoxGeometry(900, 0.25, 1.6),
          glowBlueMat
        );
        crossBus.position.set(side * (CORRIDOR_HALF_WIDTH + 455), 0.14, 0);
        chunk.add(crossBus);

        const crossCore = new THREE.Mesh(
          new THREE.BoxGeometry(900, 0.15, 0.5),
          glowCyanMat
        );
        crossCore.position.set(side * (CORRIDOR_HALF_WIDTH + 455), 0.3, 0);
        chunk.add(crossCore);
      }
    }

    // Vast Outer-District Sprawl (instanced dark circuit monoliths + hollow glowing rooftop perimeters!)
    const sprawlCount = layout.sprawl.length;
    const sprawlBodies = new THREE.InstancedMesh(unitBox, darkIndigoMat, sprawlCount);
    const sprawlRims = new THREE.InstancedMesh(
      unitRoofPlane,
      new THREE.MeshBasicMaterial({ map: roofPerimeterTex, color: '#ffffff' }),
      sprawlCount
    );
    const dummy = new THREE.Object3D();
    const cyanCol = new THREE.Color('#00c8ff');
    const blueCol = new THREE.Color('#1a7cff');
    const redCol = new THREE.Color('#ff2236');

    layout.sprawl.forEach((b, idx) => {
      dummy.position.set(b.x, b.height * 0.5, b.zLocal);
      dummy.scale.set(b.width, b.height, b.depth);
      dummy.updateMatrix();
      sprawlBodies.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(b.x, b.height + 0.15, b.zLocal);
      dummy.scale.set(b.width, 1, b.depth);
      dummy.updateMatrix();
      sprawlRims.setMatrixAt(idx, dummy.matrix);
      sprawlRims.setColorAt(idx, b.isAccent ? redCol : idx % 2 === 0 ? cyanCol : blueCol);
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

  // --- Iconic 1982 Solar Sailer Laser Beam Rail & Sculpted Diamond Sailer ---
  const sailerRail = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.55, WORLD_SPAN_Z),
    glowCyanMat
  );
  sailerRail.position.set(-14, 38, -WORLD_SPAN_Z * 0.35);
  group.add(sailerRail);

  const solarSailer = buildClassicSolarSailer1982();
  solarSailer.position.set(-14, 39.8, -220);
  group.add(solarSailer);

  // --- Hero Horizon Rig (follows camera Z) ---
  const horizonRig = new THREE.Group();
  group.add(horizonRig);

  // Crisp glowing sapphire-cyan horizon line separating the circuit plain from pitch-black void
  const horizonLine = new THREE.Mesh(
    new THREE.PlaneGeometry(3400, 2.2),
    new THREE.MeshBasicMaterial({ color: '#00a8ff', fog: false })
  );
  horizonLine.position.set(0, 1.1, -1220);
  horizonRig.add(horizonLine);

  // Authentic 1982 Electronic Mesa Mountains spanning the vast far horizon
  const mountainSpecs = [
    [-1080, 155, 250], [-820, 210, 290], [-560, 145, 230], [-340, 115, 200],
    [340, 125, 210], [580, 165, 240], [840, 225, 300], [1100, 160, 260],
  ];
  for (const [mx, mh, mw] of mountainSpecs) {
    const mGeo = new THREE.CylinderGeometry(mw * 0.28, mw * 0.78, mh, 4);
    mGeo.rotateY(Math.PI / 4);
    const mesa = new THREE.Mesh(mGeo, matteVoidMat);
    mesa.position.set(mx, mh * 0.5, -1200);
    horizonRig.add(mesa);
    addCleanOutline(horizonRig, mGeo, lineCobalt).position.copy(mesa.position);
  }

  // 1) HERO I/O TOWER (left-center far horizon) rising from concentric circular microchip plaza
  const ioTower = new THREE.Group();
  ioTower.position.set(-105, 0, -960);
  ioTower.scale.setScalar(1.65);

  // Concentric illuminated ground plaza rings
  for (let r = 0; r < 3; r++) {
    const pRing = new THREE.Mesh(
      new THREE.RingGeometry(24 + r * 12, 25.5 + r * 12, 32),
      r === 0 ? glowWhiteMat : glowCyanMat
    );
    pRing.rotation.x = -Math.PI / 2;
    pRing.position.y = 0.25;
    ioTower.add(pRing);
  }

  // Monumental dark ribbed cylindrical I/O Tower shaft
  const ioBaseGeo = new THREE.CylinderGeometry(16, 24, 34, 12);
  const ioBase = new THREE.Mesh(ioBaseGeo, darkIndigoMat);
  ioBase.position.y = 17;
  ioTower.add(ioBase);
  addCleanOutline(ioTower, ioBaseGeo, lineCyan).position.copy(ioBase.position);

  const ioShaftGeo = new THREE.CylinderGeometry(11, 14.5, 115, 12);
  const ioShaft = new THREE.Mesh(ioShaftGeo, cyanBodyMat);
  ioShaft.position.y = 91;
  ioTower.add(ioShaft);
  addCleanOutline(ioTower, ioShaftGeo, lineWhite).position.copy(ioShaft.position);

  // Crown energy aperture rings
  for (let r = 0; r < 4; r++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(15.5 - r * 1.8, 0.55, 8, 28),
      r % 2 === 0 ? glowWhiteMat : glowCyanMat
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 138 + r * 6;
    ioTower.add(ring);
  }

  // Iconic blazing pure white-cyan vertical I/O Tower sky beam
  const ioBeamCore = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6, 2.6, 560, 14, 1, true),
    new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    })
  );
  ioBeamCore.position.y = 310;
  ioTower.add(ioBeamCore);

  const ioBeamGlow = new THREE.Mesh(
    new THREE.CylinderGeometry(8.5, 6.0, 560, 14, 1, true),
    new THREE.MeshBasicMaterial({
      color: '#00d8ff',
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    })
  );
  ioBeamGlow.position.y = 310;
  ioTower.add(ioBeamGlow);

  const ioHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: cyanHaloTex,
      color: '#4ef4ff',
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );
  ioHalo.scale.set(110, 110, 1);
  ioHalo.position.y = 152;
  ioTower.add(ioHalo);
  horizonRig.add(ioTower);

  // 2) HERO MCP (MASTER CONTROL PROGRAM) MESA (right-center far horizon)
  const mcpTower = new THREE.Group();
  mcpTower.position.set(125, 0, -990);
  mcpTower.scale.setScalar(1.65);

  const mcpBaseGeo = new THREE.CylinderGeometry(24, 38, 42, 8);
  const mcpBase = new THREE.Mesh(mcpBaseGeo, matteVoidMat);
  mcpBase.position.y = 21;
  mcpTower.add(mcpBase);
  addCleanOutline(mcpTower, mcpBaseGeo, lineCrimson).position.copy(mcpBase.position);

  // Rotating crimson-orange conical MCP hologram
  const mcpCoreGroup = new THREE.Group();
  mcpCoreGroup.position.y = 86;

  const mcpOuterGeo = new THREE.CylinderGeometry(18, 11, 82, 16, 8, true);
  const mcpOuter = new THREE.Mesh(
    mcpOuterGeo,
    new THREE.MeshBasicMaterial({ color: '#ff2230', wireframe: true, fog: false })
  );
  mcpCoreGroup.add(mcpOuter);

  const mcpInner = new THREE.Mesh(
    new THREE.CylinderGeometry(13, 8, 78, 12),
    new THREE.MeshBasicMaterial({
      color: '#ff3c18',
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );
  mcpCoreGroup.add(mcpInner);
  mcpTower.add(mcpCoreGroup);

  const mcpRings = [];
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(26 + i * 9, 0.55, 8, 32),
      i === 1 ? glowOrangeMat : glowRedMat
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 58 + i * 26;
    mcpTower.add(ring);
    mcpRings.push(ring);
  }

  const mcpHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: redHaloTex,
      color: '#ff2a2a',
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.78,
      fog: false,
    })
  );
  mcpHalo.scale.set(135, 135, 1);
  mcpHalo.position.y = 86;
  mcpTower.add(mcpHalo);
  horizonRig.add(mcpTower);

  // --- SCULPTED 1982 SYD MEAD RECOGNIZERS ---
  const recognizers = [];
  const recConfigs = [
    { laneX: 0, baseY: 5.5, zOffset: -120, speed: -20, bobPhase: 0, scale: 1.05 },
    { laneX: -14, baseY: 14, zOffset: -300, speed: -12, bobPhase: 1.9, scale: 1.0 },
    { laneX: 14, baseY: 12, zOffset: -480, speed: 12, bobPhase: 3.4, scale: 1.08 },
  ];
  for (const cfg of recConfigs) {
    const mesh = buildClassicRecognizer1982(cfg.scale);
    mesh.position.set(cfg.laneX, cfg.baseY, cfg.zOffset);
    group.add(mesh);
    recognizers.push({ mesh, ...cfg });
  }

  // --- SCULPTED 1982 SYD MEAD LIGHT CYCLES + SOLID JETWALLS ---
  const cyclePalette = ['#00d8ff', '#ffe01a', '#ff1f32', '#ff7a00', '#00d8ff', '#ffe01a', '#ff1f32', '#00d8ff'];
  const laneXs = [-24, -17.5, -10.5, -4.5, 4.5, 10.5, 17.5, 24];
  const cycles = [];
  for (let i = 0; i < laneXs.length; i++) {
    const dir = i % 2 === 0 ? -1 : 1;
    const mesh = buildClassicLightCycle1982(cyclePalette[i], dir);
    mesh.position.set(laneXs[i], 0, -40 - i * 74);
    group.add(mesh);
    cycles.push({
      mesh,
      direction: dir,
      speed: dir < 0 ? 60 + (i % 3) * 14 : 46 + (i % 3) * 12,
    });
  }

  // --- Classic Floating Bit Companion (Iconic "YES" Gold / "NO" Red-Cyan Polyhedron) ---
  const bitGroup = new THREE.Group();
  const bitGeo = new THREE.IcosahedronGeometry(1.15, 0);
  const bitCore = new THREE.Mesh(bitGeo, glowCyanMat);
  bitGroup.add(bitCore);
  addCleanOutline(bitGroup, bitGeo, lineWhite);
  group.add(bitGroup);

  // --- Update Loop ---
  function update(dt, elapsed, cameraZ) {
    // Scroll endless backlit circuit floor seamlessly
    floor.position.z = cameraZ;
    const tileWorldSize = floorSize / floorRepeat;
    floorTex.offset.y = -cameraZ / tileWorldSize;

    // Recycle city canyon chunks (keep ~12 chunks ahead, ~2 behind camera)
    for (const chunk of chunks) {
      if (chunk.position.z - cameraZ > CHUNK_LENGTH * 2.2) {
        chunk.position.z -= WORLD_SPAN_Z;
      } else if (chunk.position.z - cameraZ < -WORLD_SPAN_Z + CHUNK_LENGTH * 2.2) {
        chunk.position.z += WORLD_SPAN_Z;
      }
    }

    // Horizon rig glides ahead
    horizonRig.position.z = cameraZ;
    sailerRail.position.z = cameraZ - WORLD_SPAN_Z * 0.35;

    // Spin MCP Hologram & pulse concentric rings
    mcpCoreGroup.rotation.y = elapsed * 0.65;
    mcpRings.forEach((ring, idx) => {
      const pulse = 1 + Math.sin(elapsed * 1.9 + idx * 1.3) * 0.07;
      ring.scale.set(pulse, pulse, 1);
    });

    // Solar Sailer glides forward along the overhead cyan laser rail
    solarSailer.position.z -= dt * 38;
    if (solarSailer.position.z < cameraZ - 480) {
      solarSailer.position.z = cameraZ + 80;
    }
    solarSailer.position.y = 39.8 + Math.sin(elapsed * 1.5) * 0.45;

    // Recognizers patrol overhead
    for (const rec of recognizers) {
      rec.mesh.position.z += rec.speed * dt;
      rec.mesh.position.y = rec.baseY + Math.sin(elapsed * 1.2 + rec.bobPhase) * 1.4;
      if (rec.mesh.position.z > cameraZ + 110) {
        rec.mesh.position.z -= WORLD_SPAN_Z * 0.78;
      } else if (rec.mesh.position.z < cameraZ - WORLD_SPAN_Z * 0.78) {
        rec.mesh.position.z += WORLD_SPAN_Z * 0.78;
      }
    }

    // Light Cycles race along the Game Grid highway
    for (const c of cycles) {
      c.mesh.position.z += c.direction * c.speed * dt;
      if (c.mesh.position.z > cameraZ + 95) {
        c.mesh.position.z = cameraZ - 520 - Math.random() * 90;
      } else if (c.mesh.position.z < cameraZ - 580) {
        c.mesh.position.z = cameraZ + 85 + Math.random() * 40;
      }
    }

    // Bit floats gracefully ahead-left
    bitGroup.position.set(
      -15 + Math.sin(elapsed * 0.85) * 2.4,
      15.5 + Math.cos(elapsed * 1.35) * 1.8,
      cameraZ - 46 + Math.sin(elapsed * 0.45) * 8
    );
    bitGroup.rotation.x = elapsed * 1.4;
    bitGroup.rotation.y = elapsed * 2.1;
  }

  return { group, update };
}
