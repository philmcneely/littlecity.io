// Showcase towns for Global Village: little stories and scenes (see server/showcase.ts). Owner: Forum.

import type { TownBuilder } from '@/scenario/builder';
import { C, attempt, dice, dist, each, HI, island, LO, type Made, type Recipe } from './showcase-kit';

/** A house of a chosen style (1 to 6; 0 leaves it to the game) at an exact cell. */
function styledAt(b: TownBuilder, x: number, y: number, z: number, style: number, color: number): void {
  const under = y > 0 && b.world.blocks.get(b.cell(x, y - 1, z))?.kind === 'house' ? b.cell(x, y - 1, z) : null;
  b.edit({ type: 'placeBlock', cell: b.cell(x, y, z), kind: 'house', color, from: under, style });
}

/** A giant asleep in bed, seen from the foot of it: a face of land on a pillow, a patchwork quilt of roofs. */
function sleepingGiant(): Made {
  const B0 = 11, B1 = 33; // the bed's sides
  const HX = 22, HZ = 15; // the middle of the face (between columns 21 and 22)
  const HEM = 24, QUILT = 26; // the sheet folded over the quilt's top, and the quilt
  /** How far out from the middle of the face, 1 at its edge: an egg, narrower at the chin. */
  const face = (x: number, z: number): number => Math.hypot((x - HX + 0.5) / (6.3 - Math.max(0, z - HZ) * 0.22), (z - HZ) / 7);
  /** The closed eyes and the mouth: [columns out from the middle, row]. */
  const EYES = [[6, 14], [5, 15], [4, 15], [3, 15], [2, 14]] as const;
  const MOUTH = [[1, 20]] as const;
  const at = (cells: readonly (readonly [number, number])[], x: number, z: number): boolean => cells.some(([ex, ez]) => (x === HX - ex || x === HX + ex - 1) && z === ez);
  /** Zzz: letters rising from the mouth and growing, [left column, top row, size]. */
  const ZS = [[36, 19, 4], [37, 12, 5], [37, 5, 6]] as const;
  const zCells = (x0: number, z0: number, n: number): [number, number][] => {
    const cells: [number, number][] = [];
    for (let i = 0; i < n; i++) cells.push([x0 + i, z0], [x0 + i, z0 + n - 1]);
    for (let i = 1; i < n - 1; i++) cells.push([x0 + n - 1 - i, z0 + i]);
    return cells;
  };
  const letters = new Set(ZS.flatMap(([x0, z0, n]) => zCells(x0, z0, n)).map(([x, z]) => x + z * 64));
  /** The bedside table, left of the pillow. */
  const TABLE = [5, 11, 8, 15] as const;
  const heightOf = (x: number, z: number): number => {
    if (letters.has(x + z * 64)) return 1;
    if (x >= TABLE[0] && x <= TABLE[2] && z >= TABLE[1] && z <= TABLE[3]) return 3;
    if (x < B0 - 1 || x > B1 + 1 || z < 5 || z > 42) return 0;
    let h = x >= B0 && x <= B1 && z >= 6 ? 2 : 1; // the mattress
    // The pillow: plump, rounded at the corners.
    if (Math.hypot(Math.max(0, Math.abs(x - HX + 0.5) - 7.5), Math.max(0, Math.abs(z - 15) - 4.5)) < 2.3) h = 3;
    // The face: bare skin, the nose a ridge down the middle.
    if (face(x, z) < 1) h = 6;
    if ((x === HX - 1 || x === HX) && z >= 16 && z <= 17) h = 7;
    // Cut deep, so they read dark.
    if (at(EYES, x, z) || at(MOUTH, x, z)) h = 0;
    return h;
  };
  const b = island('sleeping-giant', 6401, heightOf);
  // The hair: woods round the face, spread out on the pillow.
  each(LO, LO, HI, HI, (x, z) => {
    const d = face(x, z);
    if (d >= 1 && d < 1.55 && z < HZ + 3 && b.ground(x, z) >= 2 && b.onTerrain(x, z) === b.ground(x, z)) b.put('tree', x, z);
  });
  // The pillow and the sheet: white.
  each(B0, 6, B1, HEM + 1, (x, z) => void (b.ground(x, z) >= 2 && b.ground(x, z) <= 3 && b.onTerrain(x, z) === b.ground(x, z) && b.floor('plaza', x, z)));
  // The quilt: squares of roofs, every square one colour and style so it joins into one roof.
  // Roof styles: 1 blue slate, 2 thatch, 3 red tile, 6 orange tile.
  const PATCH = [[1, 6, 3, 2], [3, 2, 1, 6], [6, 1, 2, 3]] as const;
  each(B0, QUILT, B1, 41, (x, z) => {
    const px = x - B0, pz = z - QUILT;
    if (px % 6 === 5 || pz % 6 === 5) return void b.path(x, z);
    const style = PATCH[Math.floor(pz / 6)]![Math.floor(px / 6)]!;
    styledAt(b, x, 2, z, style, style === 2 ? 0 : 5);
  });
  b.path(B0, 42, B1, 42);
  // The bedposts.
  for (const [x, z, tall] of [[B0 - 1, 5, 6], [B1 + 1, 5, 6], [B0 - 1, 42, 4], [B1 + 1, 42, 4]] as const) b.tower(x, z, { floors: tall, color: 6 });
  // Zzz: white letters on the sea, paved.
  for (const [x0, z0, n] of ZS) for (const [x, z] of zCells(x0, z0, n)) b.plaza(x, z);
  // On the bedside table, a candle and a glass of water.
  b.stack('lighthouse', 6, 12, { floors: 3 });
  b.put('fountain', 7, 14);
  return { b, camera: { yaw: 0, pitch: 52, zoom: 1.0, target: [C, 2, C + 1] }, time: 'dusk' };
}

/**
 * The last lighthouse: one rock far out at sea on a snowy night, the light, the keeper's cottage, a garden
 * fenced on the top, a stair cut down the cliff to a jetty, a boat, and a lamp still lit in the boathouse.
 */
function lastLighthouse(): Made {
  const RX = 23, RZ = 22; // the middle of the rock's top
  /** The stair cut in the east face: column 27, from the landing (row 27, height 1) up to the top. */
  const SX = 27, FOOT = 27;
  const stairAt = (z: number): number => FOOT + 1 - z; // its height on row z
  const rough = (x: number, z: number): number => 0.7 * Math.sin(x * 1.9 + z * 0.7) + 0.5 * Math.cos(z * 2.3 - x * 1.1);
  /** Skerries: [x, z, height]. */
  const SKERRIES = [[15, 30, 2], [16, 31, 1], [33, 16, 3], [34, 17, 1], [12, 15, 1], [36, 33, 2], [30, 37, 1], [19, 35, 1], [37, 24, 1]] as const;
  const heightOf = (x: number, z: number): number => {
    for (const [sx, sz, sh] of SKERRIES) if (x === sx && z === sz) return sh;
    if (x === SX && z >= 21 && z <= FOOT) return stairAt(z);
    // The landing: a shelf of rock at the foot of the stair.
    if (x >= 26 && x <= 29 && z >= 27 && z <= 29 && dist(x, z, 27.5, 28) < 2.2) return 1;
    // A crag: the top, then ledges at uneven heights.
    const d = dist(x, z, RX, RZ) + rough(x, z) * 0.7;
    let h = d < 3.4 ? 8 : d < 4.2 ? 7 - (rough(x, z) > 0.5 ? 1 : 0) : d < 5.0 ? 5 + Math.round(rough(x, z) * 0.8) : d < 5.7 ? 2 + Math.round(rough(x, z)) : d < 6.2 ? 1 : 0;
    // Beside the stair the rock stays below it on the sea side, above it on the land side.
    if (x === SX + 1 && z >= 21 && z <= FOOT) h = Math.min(h, stairAt(z) - 2);
    return Math.max(0, h);
  };
  const b = island('last-lighthouse', 6404, heightOf);
  // The stair up the cliff, and the path of stones across the top to the door.
  for (let z = FOOT; z >= 21; z--) b.block('stairs', SX, stairAt(z), z, { rot: 0 });
  b.path([SX, 20], [24, 20], [24, 21]);
  // The light, and the keeper's cottage against it.
  b.stack('lighthouse', 22, 20, { floors: 12 });
  styledAt(b, 23, 8, 21, 1, 5);
  styledAt(b, 22, 8, 21, 1, 5);
  // The garden, fenced against the wind, and the keeper's shed beside it.
  each(21, 23, 23, 24, (x, z) => void b.garden(x, z));
  b.fenceAround(21, 23, 23, 24);
  styledAt(b, 25, 8, 23, 2, 6);
  // The landing: a boathouse and a jetty with the rowing boat. (On this seed the boathouse is the house that
  // stays up all night: its window is the one lit.)
  styledAt(b, 28, 1, 29, 1, 0);
  for (let x = 30; x <= 32; x++) b.block('dock', x, 0, 27);
  b.path(27, 28, 29, 28);
  // Pines on the ledges.
  const roll = dice(6404);
  each(LO, LO, HI, HI, (x, z) => {
    const h = b.ground(x, z);
    if (h >= 4 && h <= 7 && b.onTerrain(x, z) === h && Math.abs(x - SX) > 1 && roll() < 0.55) b.put('tree', x, z);
  });
  return { b, camera: { yaw: 45, pitch: 21, zoom: 1.85, target: [RX + 1, 8.5, RZ + 2] }, season: 'winter', weather: 'snow', time: 'night' };
}

/**
 * After the flood: a hill town whose lower streets the sea has taken. Its houses go down the terraces and on
 * into the water to their eaves, the church tower stands up out of the bay; the people have come down to the
 * new shore on stilts and boardwalks, and row between the old roofs.
 */
function afterTheFlood(): Made {
  const SHORE = 23; // the old shore, under the lowest terrace
  /** The first row under water now: the sea has come up the hill unevenly, through the middle of blocks. */
  const flood = (x: number): number => SHORE - 1 - Math.round(2.2 * Math.sin((x - 10) / 3.6) + 1.2 * Math.sin(x / 1.7));
  const STREETS = [12, 16, 20, 24, 28, 32, 36]; // the old streets down the hill
  const ROWS = [11, 14, 17, 20]; // the old streets along it, one at the top of each terrace
  const CHURCH = [24, 30] as const; // the old church tower, on the old square
  const rough = (x: number, z: number): number => 0.6 * Math.sin(x * 0.9 + z * 0.4) + 0.4 * Math.cos(z * 1.3 - x * 0.7);
  /** The hill's terraces: three rows each, 1 at the old shore, 5 on the top. */
  const terrace = (z: number): number => Math.max(0, Math.min(5, Math.ceil((SHORE - z) / 3)));
  const heightOf = (x: number, z: number): number => {
    if (dist(x, z, C, C - 1) + rough(x, z) * 0.8 > 18.6) return 0;
    // Green ridges to the west and east hold the bay in.
    const side = Math.max(10 - x, x - 38);
    if (side > 0) return Math.max(terrace(z), Math.min(5, Math.round(side * 1.2 + 1.5 - Math.max(0, z - 33) * 0.7 + rough(x, z))));
    return z >= flood(x) ? 0 : terrace(z);
  };
  const b = island('after-the-flood', 6403, heightOf);
  const roll = dice(6403);
  const street = (x: number): boolean => STREETS.includes(x);
  const church = (x: number, z: number): boolean => Math.abs(x - CHURCH[0]) <= 2 && Math.abs(z - CHURCH[1]) <= 3;
  const WALLS = [0, 2, 6, 7, 4, 3];
  // The old town, the same plan above and below the water: streets, and houses in the blocks between. Under
  // the water only the old houses are left, pale under slate, fewer the farther out; the square round the
  // church is open water.
  each(10, 11, 38, 35, (x, z) => {
    const h = b.ground(x, z);
    if (h > 0) {
      if (street(x) && ROWS.includes(z)) return void b.block('stairs', x, h, z, { rot: 0 });
      if (street(x) || ROWS.includes(z)) return void b.path(x, z);
    }
    if (street(x) || (z - SHORE) % 3 === 0 || church(x, z)) return;
    if (h === 0 && Math.abs(x - 24) <= 2 && z <= 27) return; // kept clear for the new stilt houses
    if (h === 0) {
      // Under the water a block stands whole, one old roof, or is gone; the farther out, the fewer.
      const block = Math.floor((x - 12) / 4) * 16 + Math.floor((z - SHORE) / 3);
      if (dice(block * 7 + 3)() > 0.72 - Math.floor((z - SHORE) / 3) * 0.16 || roll() < 0.12) return;
      return void styledAt(b, x, 0, z, 4, 5);
    }
    if (roll() > 0.85) return;
    const color = WALLS[(x * 5 + Math.floor(z / 3) * 3) % WALLS.length]!;
    styledAt(b, x, h, z, 0, color);
    if (roll() < 0.3) styledAt(b, x, h + 1, z, 0, color);
  });
  // The old church: its tower and the ridge of its nave.
  for (let y = 0; y < 12; y++) b.block('tower', CHURCH[0], y, CHURCH[1], { color: 5 });
  for (const z of [31, 32]) b.block('house', CHURCH[0], 0, z, { color: 5 });
  // The new shore: a boardwalk out along the old high street to the church, stilt houses, boats among the roofs.
  for (let z = flood(24); z <= 27; z++) b.block('dock', 24, 0, z);
  for (const [x, z, color, storeys] of [[22, 24, 2, 2], [23, 24, 2, 1], [25, 25, 6, 2], [26, 25, 3, 1], [25, 27, 0, 1]] as const) {
    if (b.ground(x, z) !== 0) continue;
    b.block('dock', x, 0, z);
    for (let n = 1; n <= storeys; n++) styledAt(b, x, n, z, 1, color);
  }
  for (const [x, z] of [[18, 29], [30, 33], [21, 35], [27, 27]] as const) attempt(() => b.block('dock', x, 0, z));
  // The new town on the hilltop: a new church, a square with a fountain and a market, gardens, houses.
  each(17, 5, 30, 10, (x, z) => {
    if (b.ground(x, z) !== 5 || (z === 6 && x >= 23 && x <= 26)) return;
    if (x >= 21 && x <= 27 && z >= 7 && z <= 10) return void b.plaza(x, z);
    if (z === 5 || z === 6) return void (roll() < 0.6 ? styledAt(b, x, 5, z, 0, WALLS[(x * 3) % WALLS.length]!) : b.put('tree', x, z));
    b.garden(x, z);
    if (roll() < 0.4) b.put('tree', x, z);
  });
  b.block('fountain', 24, 5, 9).block('stall', 22, 5, 8).block('stall', 26, 5, 8);
  b.tower(24, 6, { floors: 5, color: 5 }).house(25, 6, { w: 2, color: 5 });
  // Pines along the ridges.
  each(LO, LO, HI, HI, (x, z) => {
    if (b.ground(x, z) >= 2 && b.onTerrain(x, z) === b.ground(x, z) && (x < 11 || x > 37) && !b.world.floors.has(b.cell(x, b.ground(x, z), z)) && roll() < 0.4) b.put('tree', x, z);
  });
  return { b, camera: { yaw: 30, pitch: 48, zoom: 1.3, target: [C, 2, C + 1] }, season: 'autumn', time: 'dawn' };
}

export const R4_STORIES: readonly Recipe[] = [
  { id: 'sleeping-giant', title: 'Sleeping giant', make: sleepingGiant },
  { id: 'last-lighthouse', title: 'Last lighthouse', make: lastLighthouse },
  { id: 'after-the-flood', title: 'After the flood', make: afterTheFlood },
];
