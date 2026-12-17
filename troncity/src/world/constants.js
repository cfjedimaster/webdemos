export const CHUNK_LENGTH = 110;
export const CHUNK_COUNT = 14;
export const WORLD_SPAN_Z = CHUNK_LENGTH * CHUNK_COUNT; // 1540 units deep!
export const CORRIDOR_HALF_WIDTH = 34; // Grand monumental canyon scale

/**
 * Deterministic seeded PRNG (Mulberry32) so both eras align spatially.
 */
export function createRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Shared monumental layout generator for a single corridor chunk.
 * Deliberately spacious & austere — wide electronic plains and monumental
 * stepped structures rather than cluttered Manhattan skyscrapers.
 */
export function generateChunkLayout(chunkIndex) {
  const rng = createRng(19820709 + chunkIndex * 7919);
  const structures = [];

  for (const side of [-1, 1]) {
    // 1) Monumental near-corridor structures (spacious rhythm, grand scale)
    const frontCount = 3;
    for (let i = 0; i < frontCount; i++) {
      const zLocal = -CHUNK_LENGTH / 2 + (i + 0.5) * (CHUNK_LENGTH / frontCount) + (rng() - 0.5) * 8;
      const width = 18 + rng() * 20;
      const depth = 16 + rng() * 18;
      const height = 18 + Math.pow(rng(), 1.3) * 54;
      const x = side * (CORRIDOR_HALF_WIDTH + width * 0.5 + 6 + rng() * 12);
      const roll = rng();
      const kind =
        roll < 0.34
          ? 'mesa'
          : roll < 0.58
          ? 'cantilever'
          : roll < 0.78
          ? 'spire'
          : 'pyramid';
      // Disciplined movie palette: mostly pure cyan/ice-blue, rare enemy orange/amber accent
      const accent = rng() < 0.16 ? 'amber' : 'cyan';

      structures.push({ x, zLocal, width, depth, height, kind, accent, tier: 0 });
    }

    // 2) Mid-ground colossal monoliths & terraced plateaus
    const midCount = 3;
    for (let i = 0; i < midCount; i++) {
      const zLocal = -CHUNK_LENGTH / 2 + (i + 0.5) * (CHUNK_LENGTH / midCount) + (rng() - 0.5) * 14;
      const width = 26 + rng() * 26;
      const depth = 22 + rng() * 24;
      const height = 34 + Math.pow(rng(), 1.15) * 78;
      const x = side * (CORRIDOR_HALF_WIDTH + 58 + rng() * 56);
      const kind = rng() < 0.45 ? 'mesa' : rng() < 0.75 ? 'cantilever' : 'spire';
      const accent = rng() < 0.14 ? 'amber' : 'cyan';

      structures.push({ x, zLocal, width, depth, height, kind, accent, tier: 1 });
    }

    // 3) Mid-far skyline megastructures
    const farCount = 2;
    for (let i = 0; i < farCount; i++) {
      const zLocal = -CHUNK_LENGTH / 2 + (i + 0.5) * (CHUNK_LENGTH / farCount) + (rng() - 0.5) * 18;
      const width = 34 + rng() * 32;
      const depth = 28 + rng() * 26;
      const height = 46 + rng() * 88;
      const x = side * (CORRIDOR_HALF_WIDTH + 135 + rng() * 68);
      structures.push({ x, zLocal, width, depth, height, kind: 'monolith', accent: 'cyan', tier: 2 });
    }
  }

  // 4) Vast outer-district sprawl footprints (rendered efficiently via InstancedMesh!)
  // Extends the glowing metropolis from x = ±220 all the way out to x = ±900
  const sprawl = [];
  for (const side of [-1, 1]) {
    const outerCount = 24;
    for (let i = 0; i < outerCount; i++) {
      const band = i / outerCount; // 0 -> 1 moving outward
      const x = side * (225 + band * 675 + (rng() - 0.5) * 32);
      const zLocal = (rng() - 0.5) * CHUNK_LENGTH;
      const width = 24 + rng() * 42;
      const depth = 24 + rng() * 40;
      const height = (22 + Math.pow(rng(), 1.35) * 98) * (1 - band * 0.28);
      const isAccent = rng() < 0.14;
      sprawl.push({ x, zLocal, width, depth, height, isAccent });
    }
  }

  return {
    structures,
    sprawl,
    hasBridge: chunkIndex % 2 === 0,
    bridgeHeight: 28 + (chunkIndex % 3) * 7,
    hasCrossHighway: chunkIndex % 3 === 1,
    hasArenaLandmark: chunkIndex === 2 || chunkIndex === 7 || chunkIndex === 11,
    arenaSide: chunkIndex % 2 === 0 ? -1 : 1,
  };
}
