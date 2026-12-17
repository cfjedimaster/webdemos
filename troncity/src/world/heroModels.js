import * as THREE from 'three';

function addOutline(parent, geometry, material, thresholdAngle = 20) {
  const edges = new THREE.EdgesGeometry(geometry, thresholdAngle);
  const line = new THREE.LineSegments(edges, material);
  parent.add(line);
  return line;
}

/**
 * Helper to create a centered extruded beveled mesh along Z.
 */
function createCenteredExtrude(shape, { depth, bevelThickness = 0.25, bevelSize = 0.2, bevelSegments = 2 }) {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevelThickness > 0 && bevelSize > 0,
    bevelThickness,
    bevelSize,
    bevelSegments,
  });
  geo.translate(0, 0, -depth * 0.5);
  return geo;
}

/**
 * Helper to create a crisp glowing architectural edge frame on any mesh.
 */
function addGlowingEdges(parent, geometry, colorHex, position = null, thresholdAngle = 14) {
  const edges = new THREE.EdgesGeometry(geometry, thresholdAngle);
  const line = new THREE.LineSegments(
    edges,
    new THREE.LineBasicMaterial({ color: colorHex })
  );
  if (position) {
    line.position.copy(position);
  }
  parent.add(line);
  return line;
}

/**
 * Shared exact Recognizer geometry builder matching the iconic Torii-gate
 * architectural silhouette:
 * - Tall vertical outer legs with 45° INWARD-pointing wedge feet
 * - Lower full-width crossbar with centered inverted-trapezoid chin pod
 * - Outer upper corner pillars with small inward-jutting side tabs
 * - Open central bay housing the inverted-trapezoid angular cockpit pod + nested front chevron
 * - Upper full-width Torii lintel crossbar overhanging the outer pillars
 * - Triangular gable crest on top with protruding chamfered center window shield
 */
function buildRecognizerArchitecture({
  bodyMat,
  panelMat,
  windowMat,
  edgeColor,
  glowAccentMat,
  bevel = 0,
  addLegacyCoreGlow = false,
  softWashTex = null,
}) {
  const rec = new THREE.Group();
  const bevelCfg =
    bevel > 0
      ? { bevelThickness: bevel, bevelSize: bevel * 0.85, bevelSegments: 2 }
      : { bevelThickness: 0, bevelSize: 0, bevelSegments: 1 };

  const addPart = (geometry, mat, pos = null, edgeCol = edgeColor) => {
    const mesh = new THREE.Mesh(geometry, mat);
    if (pos) mesh.position.set(pos[0], pos[1], pos[2]);
    rec.add(mesh);
    if (edgeCol) {
      addGlowingEdges(rec, geometry, edgeCol, mesh.position, 14);
    }
    return mesh;
  };

  // --- 1) Tall Straight Legs with 45° INWARD-Pointing Wedge Feet (y: 0 -> 13.2) ---
  for (const side of [-1, 1]) {
    const legShape = new THREE.Shape();
    if (side < 0) {
      // Left leg: straight vertical outer wall at x = -10, inward wedge foot to x = -4.2
      legShape.moveTo(-10.0, 0.0);
      legShape.lineTo(-4.2, 0.0);
      legShape.lineTo(-7.2, 2.7);
      legShape.lineTo(-7.2, 13.2);
      legShape.lineTo(-10.0, 13.2);
      legShape.closePath();
    } else {
      // Right leg: mirrored cleanly
      legShape.moveTo(4.2, 0.0);
      legShape.lineTo(10.0, 0.0);
      legShape.lineTo(10.0, 13.2);
      legShape.lineTo(7.2, 13.2);
      legShape.lineTo(7.2, 2.7);
      legShape.closePath();
    }

    const legGeo = createCenteredExtrude(legShape, { depth: 3.2, ...bevelCfg });
    addPart(legGeo, bodyMat);

    // Subtle glowing repulsor strip flush on bottom of each wedge foot
    if (glowAccentMat) {
      const footGlow = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.16, 2.2), glowAccentMat);
      footGlow.position.set(side * 7.3, -0.08, 0);
      rec.add(footGlow);
    }
  }

  // --- 2) Lower Full-Width Horizontal Crossbar (y: 13.2 -> 14.25) ---
  const lowerBarGeo = new THREE.BoxGeometry(20.6, 1.05, 3.5);
  addPart(lowerBarGeo, panelMat, [0, 13.725, 0]);

  // --- 3) Centered Inverted-Trapezoid Chin / Belly Pod under Lower Bar (y: 11.7 -> 13.2) ---
  const chinShape = new THREE.Shape();
  chinShape.moveTo(-2.9, 13.2);
  chinShape.lineTo(2.9, 13.2);
  chinShape.lineTo(1.75, 11.75);
  chinShape.lineTo(-1.75, 11.75);
  chinShape.closePath();
  const chinGeo = createCenteredExtrude(chinShape, { depth: 2.7, ...bevelCfg });
  addPart(chinGeo, bodyMat);

  // --- 4) Outer Upper Corner Pillar Blocks + Inner Side Tabs (y: 14.25 -> 17.55) ---
  const cornerGeo = new THREE.BoxGeometry(2.9, 3.3, 3.3);
  const tabGeo = new THREE.BoxGeometry(1.75, 1.15, 2.1);
  for (const side of [-1, 1]) {
    addPart(cornerGeo, bodyMat, [side * 8.55, 15.9, 0]);
    // Small inner protruding block tab facing into the open central bay
    addPart(tabGeo, panelMat, [side * 6.3, 16.2, 0]);
  }

  // --- 5) Open Central Bay: Inverted-Trapezoid Armored Wing-Pod (y: 14.25 -> 17.55) ---
  const podShape = new THREE.Shape();
  podShape.moveTo(-5.8, 17.55);
  podShape.lineTo(5.8, 17.55);
  podShape.lineTo(3.9, 14.95);
  podShape.lineTo(-3.9, 14.95);
  podShape.closePath();
  const podGeo = createCenteredExtrude(podShape, { depth: 2.9, ...bevelCfg });
  addPart(podGeo, panelMat);

  // Stepped lower neck connecting central pod down to lower crossbar
  const neckShape = new THREE.Shape();
  neckShape.moveTo(-3.1, 14.95);
  neckShape.lineTo(3.1, 14.95);
  neckShape.lineTo(2.4, 14.25);
  neckShape.lineTo(-2.4, 14.25);
  neckShape.closePath();
  const neckGeo = createCenteredExtrude(neckShape, { depth: 2.3, ...bevelCfg });
  addPart(neckGeo, bodyMat);

  // Nested front & back V-chevron faceplate on the central pod
  const chevronShape = new THREE.Shape();
  chevronShape.moveTo(-3.55, 17.25);
  chevronShape.lineTo(3.55, 17.25);
  chevronShape.lineTo(2.35, 15.55);
  chevronShape.lineTo(-2.35, 15.55);
  chevronShape.closePath();
  const chevronGeo = createCenteredExtrude(chevronShape, { depth: 0.52, ...bevelCfg });

  for (const zSign of [-1, 1]) {
    addPart(chevronGeo, bodyMat, [0, 0, zSign * 1.52]);

    // Recessed horizontal cockpit bar inside the nested chevron
    if (glowAccentMat) {
      const slit = new THREE.Mesh(
        new THREE.BoxGeometry(3.8, addLegacyCoreGlow ? 0.24 : 0.34, 0.14),
        glowAccentMat
      );
      slit.position.set(0, 16.35, zSign * 1.82);
      rec.add(slit);
    }
  }

  // --- 6) Upper Full-Width Torii Lintel Crossbar (y: 17.55 -> 18.6) ---
  const upperBarGeo = new THREE.BoxGeometry(21.4, 1.05, 3.7);
  addPart(upperBarGeo, panelMat, [0, 18.075, 0]);

  // --- 7) Triangular Gable / Pyramid Crest on Top (y: 18.6 -> 22.9) ---
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-6.3, 18.6);
  gableShape.lineTo(6.3, 18.6);
  gableShape.lineTo(1.05, 22.9);
  gableShape.lineTo(-1.05, 22.9);
  gableShape.closePath();
  const gableGeo = createCenteredExtrude(gableShape, { depth: 2.9, ...bevelCfg });
  addPart(gableGeo, panelMat);

  // Iconic protruding chamfered vertical window shield on front & rear of triangular crest
  const shieldShape = new THREE.Shape();
  shieldShape.moveTo(-1.35, 19.65);
  shieldShape.lineTo(1.35, 19.65);
  shieldShape.lineTo(0.82, 22.35);
  shieldShape.lineTo(-0.82, 22.35);
  shieldShape.closePath();
  const shieldGeo = createCenteredExtrude(shieldShape, { depth: 0.55, ...bevelCfg });

  const innerWinShape = new THREE.Shape();
  innerWinShape.moveTo(-0.88, 20.0);
  innerWinShape.lineTo(0.88, 20.0);
  innerWinShape.lineTo(0.5, 21.95);
  innerWinShape.lineTo(-0.5, 21.95);
  innerWinShape.closePath();
  const innerWinGeo = createCenteredExtrude(innerWinShape, { depth: 0.2 });

  for (const zSign of [-1, 1]) {
    addPart(shieldGeo, bodyMat, [0, 0, zSign * 1.52]);
    addPart(innerWinGeo, windowMat, [0, 0, zSign * 1.8]);
  }

  // Modern-only internal fiery plasma rim accent + soft downward thruster wash
  if (addLegacyCoreGlow && glowAccentMat) {
    // Subtle glowing plasma seam tucked under upper lintel inside the open bay
    const baySeam = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.14, 2.2), glowAccentMat);
    baySeam.position.set(0, 17.52, 0);
    rec.add(baySeam);

    if (softWashTex) {
      const washMat = new THREE.MeshBasicMaterial({
        map: softWashTex,
        transparent: true,
        opacity: 0.14,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      for (const side of [-1, 1]) {
        const wash = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 4.2, 12, 12, 1, true), washMat);
        wash.position.set(side * 7.6, -6.2, 0);
        rec.add(wash);
      }
    }
  }

  return rec;
}

/* ============================================================================
   1. 1982 TRON RECOGNIZER (Exact Iconic Torii-Arch Silhouette + Crisp Red Edges)
   ============================================================================ */
export function buildClassicRecognizer1982(scale = 1) {
  const rec = buildRecognizerArchitecture({
    bodyMat: new THREE.MeshBasicMaterial({ color: '#0f1218' }),
    panelMat: new THREE.MeshBasicMaterial({ color: '#1b2028' }),
    windowMat: new THREE.MeshBasicMaterial({ color: '#04060a' }),
    edgeColor: '#ff1a24',
    glowAccentMat: new THREE.MeshBasicMaterial({ color: '#ff222c' }),
    bevel: 0,
    addLegacyCoreGlow: false,
  });
  rec.scale.setScalar(scale);
  return rec;
}

/**
 * Helper to create a glowing 3D neon tube following a 2D closed or open path on a given Z plane.
 */
function createNeonTubePath(points2D, zPos, radius, material, closed = false) {
  const pts3D = points2D.map(([x, y]) => new THREE.Vector3(x, y, zPos));
  const curvePath = new THREE.CurvePath();
  for (let i = 0; i < pts3D.length - 1; i++) {
    curvePath.add(new THREE.LineCurve3(pts3D[i], pts3D[i + 1]));
  }
  if (closed && pts3D.length > 2) {
    curvePath.add(new THREE.LineCurve3(pts3D[pts3D.length - 1], pts3D[0]));
  }
  const geo = new THREE.TubeGeometry(curvePath, pts3D.length * 10, radius, 8, closed);
  return new THREE.Mesh(geo, material);
}

/* ============================================================================
   2. MODERN TRON: LEGACY RECOGNIZER
   Sculpted directly from Tron: Legacy film stills:
   - Low-profile beveled dark obsidian/gunmetal stealth carapace (no wireframe!)
   - Iconic fiery-orange inverted-trapezoid cockpit loop + overhead red slot + hex badge
   - Blazing white under-belly floodlight array + narrow icy white-blue central scan beam
   - Heavy overhanging dark-metal shoulder eaves with recessed orange U-bracket lights
   - Muscular deep vertical obsidian leg pylons with tall angled-bottom orange neon loops
   - Heavy sloped dark-steel inward-wedge feet with orange side-dashes & cool hover mist
   ============================================================================ */
export function buildModernRecognizerLegacy(scale = 1, softWashTex = null) {
  const rec = new THREE.Group();

  // Heavy dark satin-obsidian & brushed gunmetal armor materials (NO red wireframes!)
  const obsidianHullMat = new THREE.MeshStandardMaterial({
    color: '#070b12',
    metalness: 0.9,
    roughness: 0.22,
  });
  const darkArmorMat = new THREE.MeshStandardMaterial({
    color: '#101620',
    metalness: 0.85,
    roughness: 0.28,
  });
  const cockpitGlassMat = new THREE.MeshStandardMaterial({
    color: '#04060a',
    metalness: 0.96,
    roughness: 0.08,
  });

  // Signature Tron: Legacy fiery amber-orange neon light tubes & white belly floodlights
  const neonOrangeMat = new THREE.MeshBasicMaterial({ color: '#ff6a00' });
  const neonHotOrangeMat = new THREE.MeshBasicMaterial({ color: '#ff9a2e' });
  const neonRedBeaconMat = new THREE.MeshBasicMaterial({ color: '#ff2414' });
  const floodWhiteMat = new THREE.MeshBasicMaterial({ color: '#f2fdff' });

  const bevelCfg = { bevelThickness: 0.28, bevelSize: 0.24, bevelSegments: 2 };

  // --- 1) Low-Profile Sleek Upper Stealth Carapace & Overhanging Shoulder Eaves ---
  // Main wide horizontal bridge beam spanning across both legs (y: 14.4 -> 18.4)
  const bridgeShape = new THREE.Shape();
  bridgeShape.moveTo(-11.4, 15.0);
  bridgeShape.lineTo(-11.8, 17.6);
  bridgeShape.lineTo(-9.6, 18.5);
  bridgeShape.lineTo(-4.8, 19.35); // Low sleek central cockpit dome (no tall pyramid!)
  bridgeShape.lineTo(4.8, 19.35);
  bridgeShape.lineTo(9.6, 18.5);
  bridgeShape.lineTo(11.8, 17.6);
  bridgeShape.lineTo(11.4, 15.0);
  bridgeShape.lineTo(6.6, 14.6);
  bridgeShape.lineTo(4.6, 14.0);
  bridgeShape.lineTo(-4.6, 14.0);
  bridgeShape.lineTo(-6.6, 14.6);
  bridgeShape.closePath();

  const bridgeGeo = createCenteredExtrude(bridgeShape, { depth: 6.2, ...bevelCfg });
  rec.add(new THREE.Mesh(bridgeGeo, obsidianHullMat));

  // Heavy dark upper shoulder eave lintel overhanging left and right outer corners
  const upperEave = new THREE.Mesh(new THREE.BoxGeometry(24.2, 0.95, 7.2), darkArmorMat);
  upperEave.position.set(0, 18.25, 0);
  rec.add(upperEave);

  // Lower shoulder collar eave right above the main vertical legs
  for (const side of [-1, 1]) {
    const collar = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.95, 7.0), darkArmorMat);
    collar.position.set(side * 9.5, 14.45, 0);
    rec.add(collar);

    // Subtle warm amber under-eave marker glow on the outer overhanging edge
    const marker = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.28, 1.4), neonHotOrangeMat);
    marker.position.set(side * 11.7, 13.9, 1.8);
    rec.add(marker);

    // Inner-under-shoulder small orange accent marker
    const innerMarker = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.22, 0.8), neonOrangeMat);
    innerMarker.position.set(side * 6.4, 14.1, 2.8);
    rec.add(innerMarker);
  }

  // --- 2) Sculpted Forward-Protruding Central Cockpit Pod + Iconic Orange Trapezoid Loop ---
  const cockpitPodShape = new THREE.Shape();
  cockpitPodShape.moveTo(-5.2, 18.6);
  cockpitPodShape.lineTo(5.2, 18.6);
  cockpitPodShape.lineTo(4.0, 15.2);
  cockpitPodShape.lineTo(-4.0, 15.2);
  cockpitPodShape.closePath();
  const cockpitPodGeo = createCenteredExtrude(cockpitPodShape, {
    depth: 7.2,
    bevelThickness: 0.32,
    bevelSize: 0.28,
    bevelSegments: 2,
  });
  rec.add(new THREE.Mesh(cockpitPodGeo, darkArmorMat));

  // Recessed cockpit windshield & glowing orange inverted-trapezoid loop on front & back
  const visorPoints = [
    [-3.15, 17.72],
    [3.15, 17.72],
    [3.42, 17.42],
    [2.55, 16.08],
    [2.1, 15.92],
    [-2.1, 15.92],
    [-2.55, 16.08],
    [-3.42, 17.42],
  ];

  const glassShape = new THREE.Shape();
  glassShape.moveTo(-3.1, 17.65);
  glassShape.lineTo(3.1, 17.65);
  glassShape.lineTo(2.3, 16.0);
  glassShape.lineTo(-2.3, 16.0);
  glassShape.closePath();
  const glassGeo = new THREE.ShapeGeometry(glassShape);

  // Hexagonal insignia badge coordinates (to the right of the cockpit loop!)
  const hexRadius = 0.56;
  const hexPoints = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    hexPoints.push([4.45 + Math.cos(a) * hexRadius, 17.0 + Math.sin(a) * hexRadius]);
  }

  for (const zSign of [-1, 1]) {
    const zFace = zSign * 3.92;

    // Dark tinted cockpit canopy glass
    const glass = new THREE.Mesh(glassGeo, cockpitGlassMat);
    glass.position.z = zFace - zSign * 0.04;
    if (zSign < 0) glass.rotation.y = Math.PI;
    rec.add(glass);

    // Iconic fiery-orange rounded inverted-trapezoid neon tube loop!
    rec.add(createNeonTubePath(visorPoints, zFace, 0.11, neonHotOrangeMat, true));

    // Faint interior glowing cockpit HUD console silhouette inside the windshield
    const hudConsole = createNeonTubePath(
      [
        [-1.1, 16.05],
        [-0.8, 16.75],
        [0.8, 16.75],
        [1.1, 16.05],
      ],
      zFace - zSign * 0.02,
      0.045,
      neonOrangeMat,
      false
    );
    rec.add(hudConsole);

    // Small glowing crimson-orange overhead sensor slot above center of cockpit
    const topSlot = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.42, 0.24), neonRedBeaconMat);
    topSlot.position.set(0, 18.85, zSign * 3.55);
    rec.add(topSlot);

    // Glowing fiery-orange hexagonal sector badge beside the cockpit loop
    rec.add(createNeonTubePath(hexPoints, zFace, 0.085, neonHotOrangeMat, true));
    const hexCore = new THREE.Mesh(new THREE.CircleGeometry(0.22, 6), neonOrangeMat);
    hexCore.position.set(4.45, 17.0, zFace);
    if (zSign < 0) hexCore.rotation.y = Math.PI;
    rec.add(hexCore);
  }

  // --- 3) Under-Belly White LED Floodlight Bar + Iconic Central White-Blue Scan Beam! ---
  const bellyPod = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.9, 4.6), obsidianHullMat);
  bellyPod.position.set(0, 13.7, 0);
  rec.add(bellyPod);

  // Horizontal row of 6 bright white-blue floodlight cells + blazing central spotlight
  for (let i = 0; i < 6; i++) {
    const lx = -2.0 + i * 0.8;
    const cell = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.22, 0.35), floodWhiteMat);
    cell.position.set(lx, 13.55, 2.35);
    rec.add(cell);

    const cellBack = cell.clone();
    cellBack.position.z = -2.35;
    rec.add(cellBack);
  }

  // Blazing central downward spotlight lens
  const spotLens = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.2, 16), floodWhiteMat);
  spotLens.position.set(0, 13.2, 0);
  rec.add(spotLens);

  // Iconic narrow icy white-blue vertical scanning tractor beam shining straight down!
  const scanBeamCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 1.85, 20.5, 14, 1, true),
    new THREE.MeshBasicMaterial({
      color: '#c8f6ff',
      transparent: true,
      opacity: 0.26,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  scanBeamCore.position.set(0, 3.0, 0);
  rec.add(scanBeamCore);

  const scanBeamOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 3.2, 20.5, 14, 1, true),
    new THREE.MeshBasicMaterial({
      color: '#52c8ff',
      transparent: true,
      opacity: 0.1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  scanBeamOuter.position.set(0, 3.0, 0);
  rec.add(scanBeamOuter);

  // --- 4) Upper Shoulder Corner Blocks + Tall Muscular Legs + Angled Orange Neon Loops ---
  for (const side of [-1, 1]) {
    // Upper corner shoulder armor block (y: 14.9 -> 17.8)
    const shoulderBlock = new THREE.Mesh(new THREE.BoxGeometry(4.0, 2.9, 5.8), obsidianHullMat);
    shoulderBlock.position.set(side * 9.3, 16.35, 0);
    rec.add(shoulderBlock);

    // Recessed glowing orange bracket loop on front & back of upper shoulder block
    const shInner = side * 7.8;
    const shOuter = side * 10.7;
    const shoulderLoopPts = [
      [shInner, 15.5],
      [shInner, 17.35],
      [shOuter, 17.35],
      [shOuter, 15.5],
    ];
    for (const zSign of [-1, 1]) {
      rec.add(createNeonTubePath(shoulderLoopPts, zSign * 3.46, 0.095, neonHotOrangeMat, false));
    }

    // Thick, muscular deep vertical obsidian leg pylon (y: 2.2 -> 14.2)
    const legMain = new THREE.Mesh(new THREE.BoxGeometry(3.8, 12.0, 6.2), obsidianHullMat);
    legMain.position.set(side * 9.3, 8.2, 0);
    rec.add(legMain);

    // Inner recessed dark armored vertical channel on leg flank
    const legInnerPanel = new THREE.Mesh(new THREE.BoxGeometry(2.8, 10.6, 6.4), darkArmorMat);
    legInnerPanel.position.set(side * 9.3, 8.2, 0);
    rec.add(legInnerPanel);

    // SIGNATURE TALL FIERY-ORANGE NEON LOOP running down the front & rear of each leg!
    // Matches the movie stills: straight vertical outer/inner rails + diagonal inward-angled bottom tip
    const legOuterX = side * 10.85;
    const legInnerX = side * 7.9;
    const legLoopPts = [
      [legOuterX, 13.45],
      [legInnerX, 13.45],
      [legInnerX, 4.1],
      [legOuterX, 2.95], // Iconic diagonal angled lower corner matching the wedge foot!
    ];
    for (const zSign of [-1, 1]) {
      rec.add(createNeonTubePath(legLoopPts, zSign * 3.25, 0.105, neonHotOrangeMat, true));
    }

    // --- 5) Heavy Sculpted Dark-Gunmetal Inward-Wedge Hover Feet (y: 0 -> 3.4) ---
    const footShape = new THREE.Shape();
    if (side < 0) {
      footShape.moveTo(-11.4, 0.25);
      footShape.lineTo(-4.8, 0.25);
      footShape.lineTo(-4.8, 0.85);
      footShape.lineTo(-7.6, 3.2);
      footShape.lineTo(-11.2, 3.2);
      footShape.closePath();
    } else {
      footShape.moveTo(4.8, 0.25);
      footShape.lineTo(11.4, 0.25);
      footShape.lineTo(11.2, 3.2);
      footShape.lineTo(7.6, 3.2);
      footShape.lineTo(4.8, 0.85);
      footShape.closePath();
    }
    const footGeo = createCenteredExtrude(footShape, {
      depth: 7.4,
      bevelThickness: 0.25,
      bevelSize: 0.2,
      bevelSegments: 2,
    });
    rec.add(new THREE.Mesh(footGeo, darkArmorMat));

    // Tiny signature diagonal fiery-orange accent dash on the sloped foot flank!
    for (const zSign of [-1, 1]) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.14, 0.12), neonHotOrangeMat);
      dash.position.set(side * 7.3, 1.55, zSign * 3.92);
      dash.rotation.z = side * 0.58;
      rec.add(dash);
    }

    // Subtle cool misty blue-white hover cushion glow beneath the heavy feet
    if (softWashTex) {
      const hoverMist = new THREE.Mesh(
        new THREE.CylinderGeometry(2.2, 4.4, 5.5, 12, 1, true),
        new THREE.MeshBasicMaterial({
          color: '#68c8ff',
          transparent: true,
          opacity: 0.08,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );
      hoverMist.position.set(side * 8.4, -2.6, 0);
      rec.add(hoverMist);
    }
  }

  rec.scale.setScalar(scale);
  return rec;
}

/* ============================================================================
   3. 1982 SYD MEAD LIGHT CYCLE (Continuous Arched Teardrop Canopy + Wheel Cowls)
   ============================================================================ */
export function buildClassicLightCycle1982(colorHex, direction) {
  const bike = new THREE.Group();
  const bodyMat = new THREE.MeshBasicMaterial({ color: colorHex });
  const matteBlack = new THREE.MeshBasicMaterial({ color: '#04060c' });
  const whiteMat = new THREE.MeshBasicMaterial({ color: '#f0ffff' });
  const edgeMat = new THREE.LineBasicMaterial({ color: colorHex });

  // Authentic Syd Mead continuous arched teardrop side profile (extruded across width!)
  const profile = new THREE.Shape();
  profile.moveTo(-2.55, 0.55);
  profile.quadraticCurveTo(-2.65, 1.55, -1.65, 1.72); // Rounded front wheel shroud nose
  profile.quadraticCurveTo(-0.35, 2.15, 0.95, 1.78);   // High domed enclosed cockpit canopy
  profile.quadraticCurveTo(2.45, 1.55, 2.6, 0.65);     // Swept rear wheel shroud tail
  profile.lineTo(2.15, 0.25);
  profile.lineTo(-2.15, 0.25);
  profile.closePath();

  const hullGeo = createCenteredExtrude(profile, {
    depth: 1.32,
    bevelThickness: 0.18,
    bevelSize: 0.14,
    bevelSegments: 2,
  });
  // Profile X runs along -Z (forward) to +Z (rear)
  hullGeo.rotateY(-Math.PI / 2);
  bike.add(new THREE.Mesh(hullGeo, bodyMat));

  // Wraparound backlit black cockpit canopy window band
  const visorGeo = new THREE.BoxGeometry(1.52, 0.46, 1.75);
  const visor = new THREE.Mesh(visorGeo, matteBlack);
  visor.position.set(0, 1.48, -0.35);
  bike.add(visor);
  addOutline(bike, visorGeo, edgeMat).position.copy(visor.position);

  // Iconic large circular recessed black wheel fairings with glowing hub discs
  const wheelOuterGeo = new THREE.CylinderGeometry(0.86, 0.86, 1.66, 20);
  wheelOuterGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.42, 0.42, 1.74, 16);
  hubGeo.rotateZ(Math.PI / 2);
  const hubRimGeo = new THREE.TorusGeometry(0.62, 0.06, 8, 20);
  hubRimGeo.rotateY(Math.PI / 2);

  for (const wz of [-1.72, 1.72]) {
    const wheel = new THREE.Mesh(wheelOuterGeo, matteBlack);
    wheel.position.set(0, 0.88, wz);
    bike.add(wheel);

    const hub = new THREE.Mesh(hubGeo, bodyMat);
    hub.position.set(0, 0.88, wz);
    bike.add(hub);

    for (const xSide of [-0.85, 0.85]) {
      const rim = new THREE.Mesh(hubRimGeo, whiteMat);
      rim.position.set(xSide, 0.88, wz);
      bike.add(rim);
    }
  }

  // Solid luminous 1982 Light Cycle Jetwall emerging cleanly from rear tail
  const trailLength = 70;
  const jetwall = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 1.68, trailLength),
    new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.88,
    })
  );
  jetwall.position.set(0, 0.86, trailLength * 0.5 + 2.55);
  bike.add(jetwall);

  const jetwallCap = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, trailLength), whiteMat);
  jetwallCap.position.set(0, 1.74, trailLength * 0.5 + 2.55);
  bike.add(jetwallCap);

  if (direction > 0) {
    bike.rotation.y = Math.PI;
  }
  return bike;
}

/* ============================================================================
   4. MODERN TRON: LEGACY LIGHT CYCLE (Daniel Simon 5th-Gen Open-Hub Speeder)
   ============================================================================ */
export function buildModernLightCycleLegacy(colorHex, direction) {
  const bike = new THREE.Group();
  const obsidianMat = new THREE.MeshStandardMaterial({
    color: '#03060c',
    metalness: 0.95,
    roughness: 0.12,
  });
  const neonMat = new THREE.MeshBasicMaterial({ color: colorHex });
  const whiteIceMat = new THREE.MeshBasicMaterial({ color: '#effeff' });

  // Sculpted hunched forward-swept Daniel Simon fairing silhouette
  const fairing = new THREE.Shape();
  fairing.moveTo(-2.1, 0.95);
  fairing.quadraticCurveTo(-1.35, 1.62, -0.15, 1.48); // Sleek aero windscreen cowl
  fairing.quadraticCurveTo(0.85, 1.38, 1.95, 1.02);   // Low rider saddle & tail spine
  fairing.lineTo(1.55, 0.62);
  fairing.lineTo(-1.45, 0.58);
  fairing.closePath();

  const fairingGeo = createCenteredExtrude(fairing, {
    depth: 0.82,
    bevelThickness: 0.14,
    bevelSize: 0.12,
    bevelSegments: 2,
  });
  fairingGeo.rotateY(-Math.PI / 2);
  bike.add(new THREE.Mesh(fairingGeo, obsidianMat));

  // Incandescent razor neon chassis ribs flanking both sides of the fairing
  const spineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.02, -1.95),
    new THREE.Vector3(0, 1.56, -0.75),
    new THREE.Vector3(0, 1.44, 0.55),
    new THREE.Vector3(0, 1.04, 1.85),
  ]);
  const centerSpine = new THREE.Mesh(new THREE.TubeGeometry(spineCurve, 18, 0.06, 6, false), neonMat);
  bike.add(centerSpine);

  for (const side of [-0.54, 0.54]) {
    const flankBlade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 2.8), neonMat);
    flankBlade.position.set(side, 0.95, 0);
    bike.add(flankBlade);
  }

  // Iconic Massive Open-Hub Multi-Ring Blazing Light Wheels
  const outerTireGeo = new THREE.TorusGeometry(0.95, 0.16, 12, 32);
  outerTireGeo.rotateY(Math.PI / 2);
  const brightRimGeo = new THREE.TorusGeometry(0.82, 0.11, 10, 32);
  brightRimGeo.rotateY(Math.PI / 2);
  const innerHotGeo = new THREE.TorusGeometry(0.75, 0.05, 8, 32);
  innerHotGeo.rotateY(Math.PI / 2);

  for (const wz of [-1.92, 1.92]) {
    const tire = new THREE.Mesh(outerTireGeo, obsidianMat);
    tire.position.set(0, 0.98, wz);
    bike.add(tire);

    const glowRing = new THREE.Mesh(brightRimGeo, neonMat);
    glowRing.position.set(0, 0.98, wz);
    bike.add(glowRing);

    const innerHot = new THREE.Mesh(innerHotGeo, whiteIceMat);
    innerHot.position.set(0, 0.98, wz);
    bike.add(innerHot);
  }

  // Shimmering Legacy Translucent Glass-Energy Light Ribbon Wall
  const trailLength = 86;
  const trailWall = new THREE.Mesh(
    new THREE.PlaneGeometry(trailLength, 1.65),
    new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.44,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  trailWall.rotation.y = Math.PI / 2;
  trailWall.position.set(0, 0.86, trailLength * 0.5 + 2.5);
  bike.add(trailWall);

  const trailTop = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, trailLength), whiteIceMat);
  trailTop.position.set(0, 1.69, trailLength * 0.5 + 2.5);
  bike.add(trailTop);

  const trailBase = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.07, trailLength), neonMat);
  trailBase.position.set(0, 0.06, trailLength * 0.5 + 2.5);
  bike.add(trailBase);

  if (direction > 0) {
    bike.rotation.y = Math.PI;
  }
  return bike;
}

/* ============================================================================
   5. 1982 SOLAR SAILER (Tall Faceted Backlit Diamond Kite-Sail + Gondola)
   ============================================================================ */
export function buildClassicSolarSailer1982() {
  const sailer = new THREE.Group();
  const matteVoid = new THREE.MeshBasicMaterial({ color: '#020610' });
  const lineWhite = new THREE.LineBasicMaterial({ color: '#e6ffff' });
  const lineCyan = new THREE.LineBasicMaterial({ color: '#00ecff' });
  const glowWhite = new THREE.MeshBasicMaterial({ color: '#e8ffff' });
  const glowCyan = new THREE.MeshBasicMaterial({ color: '#00e5ff' });

  // Faceted angular gondola hull riding the laser beam rail
  const hullGeo = new THREE.OctahedronGeometry(2.3, 0);
  hullGeo.scale(0.85, 0.65, 3.2);
  sailer.add(new THREE.Mesh(hullGeo, matteVoid));
  addOutline(sailer, hullGeo, lineWhite);

  // Beam-clamping keel ski beneath the gondola
  const keelGeo = new THREE.BoxGeometry(0.8, 1.6, 5.2);
  const keel = new THREE.Mesh(keelGeo, matteVoid);
  keel.position.y = -1.2;
  sailer.add(keel);
  addOutline(sailer, keelGeo, lineCyan).position.copy(keel.position);

  // Tall iconic 1982 luminous diamond wing-sail with internal faceted energy grid
  const sailShape = new THREE.Shape();
  sailShape.moveTo(0, 14.5);
  sailShape.lineTo(15.5, 2.2);
  sailShape.lineTo(0, -1.6);
  sailShape.lineTo(-15.5, 2.2);
  sailShape.closePath();

  const sailGeo = new THREE.ShapeGeometry(sailShape);
  const sailMat = new THREE.MeshBasicMaterial({
    color: '#20c4ff',
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const sailMesh = new THREE.Mesh(sailGeo, sailMat);
  sailMesh.position.set(0, 2.0, 0);
  sailer.add(sailMesh);
  addOutline(sailer, sailGeo, lineWhite).position.copy(sailMesh.position);

  // Crossed luminous structural masts & inner diamond ribs
  const mastV = new THREE.Mesh(new THREE.BoxGeometry(0.24, 16.0, 0.24), glowWhite);
  mastV.position.set(0, 8.4, 0);
  sailer.add(mastV);

  const sparH = new THREE.Mesh(new THREE.BoxGeometry(30.8, 0.24, 0.24), glowCyan);
  sparH.position.set(0, 4.2, 0);
  sailer.add(sparH);

  // Inner diamond truss frame
  const innerShape = new THREE.Shape();
  innerShape.moveTo(0, 9.8);
  innerShape.lineTo(9.2, 2.2);
  innerShape.lineTo(0, 0.0);
  innerShape.lineTo(-9.2, 2.2);
  innerShape.closePath();
  const innerGeo = new THREE.ShapeGeometry(innerShape);
  addOutline(sailer, innerGeo, lineCyan).position.set(0, 2.0, 0);

  return sailer;
}

/* ============================================================================
   6. MODERN TRON: LEGACY LIGHT JET (Multi-Faceted Swept Interceptor)
   ============================================================================ */
export function buildModernLightJetLegacy(colorHex) {
  const jet = new THREE.Group();
  const obsidianMat = new THREE.MeshStandardMaterial({
    color: '#04070d',
    metalness: 0.94,
    roughness: 0.14,
  });
  const neonMat = new THREE.MeshBasicMaterial({ color: colorHex });
  const whiteIce = new THREE.MeshBasicMaterial({ color: '#effeff' });

  // Swept delta obsidian fuselage & main wings
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 6.2);
  wingShape.lineTo(1.1, 2.6);
  wingShape.lineTo(5.6, -2.4);
  wingShape.lineTo(5.2, -3.4);
  wingShape.lineTo(1.6, -2.2);
  wingShape.lineTo(0.8, -3.8);
  wingShape.lineTo(-0.8, -3.8);
  wingShape.lineTo(-1.6, -2.2);
  wingShape.lineTo(-5.2, -3.4);
  wingShape.lineTo(-5.6, -2.4);
  wingShape.lineTo(-1.1, 2.6);
  wingShape.closePath();

  const wingGeo = createCenteredExtrude(wingShape, {
    depth: 0.5,
    bevelThickness: 0.12,
    bevelSize: 0.1,
    bevelSegments: 1,
  });
  wingGeo.rotateX(-Math.PI / 2);
  jet.add(new THREE.Mesh(wingGeo, obsidianMat));

  // Sleek glowing dorsal cockpit canopy ridge
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.35, 3.2), neonMat);
  canopy.position.set(0, 0.42, -0.8);
  jet.add(canopy);

  // Twin canted vertical tail stabilizers + razor wingtip neon strips + contrails
  for (const side of [-1, 1]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.6, 2.6), obsidianMat);
    fin.position.set(side * 1.45, 0.9, 2.1);
    fin.rotation.z = -side * 0.35;
    jet.add(fin);

    const finEdge = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.5, 0.14), whiteIce);
    finEdge.position.set(side * 1.55, 0.95, 3.3);
    finEdge.rotation.z = -side * 0.35;
    jet.add(finEdge);

    // Wing leading-edge light strip
    const leadStrip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 5.8), neonMat);
    leadStrip.position.set(side * 3.1, 0.18, 0.5);
    leadStrip.rotation.y = side * 0.58;
    jet.add(leadStrip);

    // Twin engine thruster glow + long luminous contrails
    const exhaust = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.24, 0.25), whiteIce);
    exhaust.position.set(side * 0.85, 0.08, 3.85);
    jet.add(exhaust);

    const contrail = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.12, 62),
      new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.6,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    contrail.position.set(side * 1.1, 0.12, 34.8);
    jet.add(contrail);
  }

  return jet;
}
