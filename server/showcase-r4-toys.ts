// Showcase towns for Global Village: giant toys, games and everyday objects (see server/showcase.ts). Owner: Forum.

import type { TownBuilder } from '@/scenario/builder';
import { C, attempt, dice, dist, each, HI, island, LO, type Made, type Recipe } from './showcase-kit';

/** A house of a chosen style (1 to 6: each has its own roof colour) at an exact cell, joined to a house under it. */
function styledAt(b: TownBuilder, x: number, y: number, z: number, style: number, color: number): void {
  const under = y > 0 && b.world.blocks.get(b.cell(x, y - 1, z))?.kind === 'house' ? b.cell(x, y - 1, z) : null;
  b.edit({ type: 'placeBlock', cell: b.cell(x, y, z), kind: 'house', color, from: under, style });
}

const DIRS: readonly (readonly [number, number])[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];

/** A pier of `n` docks, out from the shore: walks from (x, z) toward (dx, dz) until the sea, then builds. */
function pier(b: TownBuilder, x: number, z: number, dx: number, dz: number, n: number): void {
  while (b.ground(x, z) > 0) {
    x += dx;
    z += dz;
  }
  for (let k = 0; k < n; k++) attempt(() => b.block('dock', x + dx * k, 0, z + dz * k));
}

/** The house style that gives a roof colour (0 red, 1 blue, 2 orange, 3 green, 4 slate, 5 thatch) on a wall colour. */
function roofStyle(roof: number, wall: number): number {
  if (roof === 1) return wall === 4 ? -1 : 1;
  if (roof === 2) return wall === 0 || wall === 6 ? -1 : 6;
  if (roof === 3) return wall === 3 || wall === 7 ? -1 : 5;
  if (roof === 4) return wall === 4 ? 1 : wall === 1 ? -1 : 4;
  return roof === 5 ? 2 : 3;
}

/**
 * A puzzle cube as tall as a tower block on the beach, one corner popped off and lying on the sand: every
 * small cube is a block of flats of its own colour, and the fishing village looks up at it.
 */
function puzzleCube(): Made {
  const N = 6; // a small cube's width in columns
  const X0 = 9, Z0 = 9; // the cube's north-west column
  const W = N * 3;
  const LAYERS: readonly (readonly [number, number])[] = [[1, 7], [8, 15], [16, 22]]; // levels of the bottom, middle and top layer
  const b = island('puzzle-cube', 6301, (x, z) => {
    const d = dist(x, z) + 1.3 * Math.sin(Math.atan2(z - C, x - C) * 3 + 2.2);
    return d < 18.2 || (x >= X0 - 1 && x <= X0 + W && z >= Z0 - 1 && z <= Z0 + W) ? 1 : 0;
  });
  const roll = dice(6301);
  const cubie = (x: number, z: number): readonly [number, number] | null =>
    x < X0 || z < Z0 || x >= X0 + W || z >= Z0 + W ? null : [Math.floor((x - X0) / N), Math.floor((z - Z0) / N)];
  // The top face, west to east and north to south, as a scrambled cube's: the roofs (red, blue, orange,
  // green, slate, thatch). The south-east corner, nearest the camera, has come off.
  const TOP_ROOFS = [[0, 1, 5], [3, 2, 0], [1, 4, -1]];
  const GONE = [2, 2, 2] as const;
  // Wall colours: yellow, salmon, mint, blue, cream, lilac; no two small cubes that touch alike, and every roof
  // on top one that sits on its walls.
  const WALLS = [0, 2, 3, 4, 5, 1];
  const wall = new Map<string, number>();
  for (let L = 0; L < 3; L++) {
    for (let j = 0; j < 3; j++) {
      for (let i = 0; i < 3; i++) {
        for (let guard = 0; ; guard++) {
          const c = WALLS[Math.floor(roll() * 6)]!;
          const clash = [[i - 1, j, L], [i, j - 1, L], [i, j, L - 1]].some(([a, bb, l]) => wall.get(`${a},${bb},${l}`) === c);
          const roof = L === 2 ? TOP_ROOFS[j]![i]! : 0;
          if ((!clash && (roof < 0 || roofStyle(roof, c) > 0)) || guard > 80) {
            wall.set(`${i},${j},${L}`, c);
            break;
          }
        }
      }
    }
  }
  const style = (i: number, j: number, L: number): number => (L === 2 ? roofStyle(TOP_ROOFS[j]![i]!, wall.get(`${i},${j},${L}`)!) : 3);
  const present = (x: number, z: number, L: number): boolean => {
    const c = cubie(x, z);
    return c !== null && !(c[0] === GONE[0] && c[1] === GONE[1] && L === GONE[2]);
  };
  for (let L = 0; L < 3; L++) {
    const [y0, y1] = LAYERS[L]!;
    each(LO, LO, HI, HI, (x, z) => {
      const c = cubie(x, z);
      if (!c || !present(x, z, L)) return;
      const rim = DIRS.some(([dx, dz]) => !present(x + dx, z + dz, L));
      for (let y = y0; y <= y1; y++) {
        // A hollow shell: the outer walls, the faces round the missing corner, and every layer's top storey.
        if (!rim && y !== y1) continue;
        styledAt(b, x, y, z, style(c[0], c[1], L), wall.get(`${c[0]},${c[1]},${L}`)!);
      }
    });
  }
  // The corner that came off, lying askew on the beach: blue, with the orange of the top face uppermost.
  const lostWall = 4;
  const FX = 32.5, FZ = 33, FA = (24 * Math.PI) / 180;
  const inLost = (x: number, z: number): boolean => {
    const dx = x - FX, dz = z - FZ;
    const u = dx * Math.cos(FA) + dz * Math.sin(FA), v = -dx * Math.sin(FA) + dz * Math.cos(FA);
    return Math.abs(u) <= 3 && Math.abs(v) <= 3;
  };
  each(LO, LO, HI, HI, (x, z) => {
    if (inLost(x, z) && b.ground(x, z) === 1) for (let y = 1; y <= 7; y++) styledAt(b, x, y, z, roofStyle(2, lostWall), lostWall);
  });
  const apron = (x: number, z: number): boolean => x >= X0 - 2 && x <= X0 + W + 1 && z >= Z0 - 2 && z <= Z0 + W + 1;
  // The village: thatched cottages in lanes, a square at the cube's foot, palms along the beach, and the
  // crowd's square round the fallen corner.
  each(LO, LO, HI, HI, (x, z) => {
    if (b.ground(x, z) !== 1 || b.onTerrain(x, z) !== 1) return;
    if (apron(x, z) || dist(x, z, FX, FZ) < 5.6) {
      b.plaza(x, z);
      return;
    }
    const shore = DIRS.some(([dx, dz]) => b.ground(x + dx, z + dz) === 0);
    if (shore) {
      if (roll() < 0.4) b.put('tree', x, z);
      return;
    }
    const lane = (x + 2 * z) % 5 === 0 || (x - z + 60) % 7 === 0;
    if (lane) b.path(x, z);
    else if (roll() < 0.62) styledAt(b, x, 1, z, 2, [5, 5, 0, 6][Math.floor(roll() * 4)]!);
    else if (roll() < 0.5) b.put('tree', x, z);
  });
  for (const [x, z] of [[28, 13], [28, 20], [14, 29], [21, 29], [27, 36], [37, 29]] as const) attempt(() => b.put('stall', x, z));
  attempt(() => b.put('fountain', 28, 28));
  pier(b, 36, 40, 0, 1, 5);
  pier(b, 8, 34, -1, 0, 4);
  return { b, camera: { yaw: 40, pitch: 33, zoom: 1.08, target: [C - 1, 11, C - 1] } };
}

/** Marble in two near-whites turned about cell by cell, so it stays plain blocks and never merges into a keep. */
function stone(b: TownBuilder, x: number, y: number, z: number): void {
  b.block('marble', x, y, z, { color: (x + y + z) % 2 === 0 ? 0 : 5 });
}

/** Cells to build, as x + z * 64 + y * 4096, so that sorting them gives bottom-up order. */
const cellKey = (x: number, y: number, z: number): number => x + z * 64 + y * 4096;
const unkey = (k: number): readonly [number, number, number] => [k % 64, Math.floor(k / 4096), Math.floor((k % 4096) / 64)];

/**
 * Whether a block at (x, y, z) stands without the game propping it up on a pillar: something solid under it,
 * or a solid side neighbour that itself has something solid under it (the game hangs it there on a bracket).
 */
function holds(b: TownBuilder, solid: ReadonlySet<number>, x: number, y: number, z: number): boolean {
  const at = (xx: number, yy: number, zz: number): boolean =>
    yy < b.ground(xx, zz) || solid.has(cellKey(xx, yy, zz)) || (yy >= 0 && b.world.blocks.has(b.cell(xx, yy, zz)));
  if (at(x, y - 1, z)) return true;
  return DIRS.some(([dx, dz]) => at(x + dx, y, z + dz) && at(x + dx, y - 1, z + dz));
}

/**
 * A teapot the size of a hill, on its own island, pouring a stream across the strait into a teacup on a
 * saucer island, where a village lives round the cup's foot.
 */
function teapot(): Made {
  const PX = 12.5, PZ = 23; // the teapot's middle
  const CX = 33, CZ = 23.5; // the cup's
  const SAUCER = 9.3, BOWL = 4.6; // the saucer's radius, and the inside of the cup's foot
  const b = island('teapot', 6302, (x, z) => {
    const a = Math.atan2(z - PZ, x - PX);
    if (dist(x, z, PX, PZ) + Math.sin(a * 3 + 1) * 0.7 < 9.2) return 1;
    return dist(x, z, CX, CZ) < SAUCER && dist(x, z, CX, CZ) >= BOWL ? 1 : 0; // the cup's inside is a pond
  });
  const roll = dice(6302);
  const pot = new Set<number>();
  const band = new Set<number>(); // the blue band round the belly: houses, with their windows
  // The body: a squat ball, flat where it stands (a storey is 0.8 of a column), and the lid a smaller dome.
  const R = 7.2, VR = 8.4, MID = 8.2;
  for (let y = 1; y <= 19; y++) {
    each(0, LO, HI, HI, (x, z) => {
      const h = (y - MID) / VR, d = dist(x, z, PX, PZ), r = d / R;
      if (h * h + r * r <= 1 && y <= 15) {
        pot.add(cellKey(x, y, z));
        if ((y === 7 || y === 8) && r * r + h * h > 0.72) band.add(cellKey(x, y, z));
      }
      if (y >= 16 && y <= 17 && d < 4.4 - (y - 16) * 1.2) pot.add(cellKey(x, y, z)); // the lid
      if (y >= 18 && y <= 19 && d < 1.2) pot.add(cellKey(x, y, z)); // its knob
    });
  }
  // Under the belly, a column that would hang over nothing is carried down to the one below it.
  for (const k of [...pot].sort((a, c) => a - c)) {
    const [x, y, z] = unkey(k);
    for (let yy = y; yy > 0 && !holds(b, pot, x, yy, z); yy--) pot.add(cellKey(x, yy - 1, z));
  }
  // The spout: climbing one storey for every column out, from low on the belly to the tip over the cup.
  const SZ = [23, 24];
  const FROM = 17, TIP = 29, Y0 = 3;
  for (let x = FROM; x <= TIP; x++) {
    const y0 = Y0 + (x - FROM);
    const wide = x < FROM + 4 ? [22, 23, 24, 25] : SZ;
    for (const z of wide) for (let y = y0; y < y0 + (x < FROM + 4 ? 3 : 2); y++) pot.add(cellKey(x, y, z));
  }
  // The handle at the back: out and up from the belly, a bar down the back, and in again at the shoulder.
  const back = Math.round(PX - R);
  for (const z of SZ) {
    for (let k = 0; k <= 2; k++) pot.add(cellKey(back - k, 6 + k, z)).add(cellKey(back - k, 7 + k, z));
    for (let y = 9; y <= 13; y++) pot.add(cellKey(back - 2, y, z));
    for (let x = back - 2; x <= back + 1; x++) pot.add(cellKey(x, 12, z)).add(cellKey(x, 13, z));
  }
  // The stream: falling from just past the tip into the cup, standing on the tea.
  const tipY = Y0 + TIP - FROM;
  const stream = new Set<number>();
  for (const z of SZ) for (let y = 1; y <= tipY; y++) stream.add(cellKey(TIP + 1, y, z));
  // The cup: a wide bowl on the saucer, flaring a little, its tea a floor of planks on the pond inside.
  each(LO, LO, HI, HI, (x, z) => {
    const d = dist(x, z, CX, CZ);
    if (d < BOWL) b.block('dock', x, 0, z, { color: 7 });
    else if (d < SAUCER) {
      for (let y = 1; y <= 5; y++) if (d < BOWL + 0.9 + (y - 1) * 0.4) pot.add(cellKey(x, y, z));
      pot.add(cellKey(x, 1, z)); // the saucer: a plate of marble
    }
  });
  // A wall that would hang over nothing is carried down too.
  for (const k of [...pot].sort((a, c) => a - c)) {
    const [x, y, z] = unkey(k);
    if (dist(x, z, CX, CZ) < SAUCER) for (let yy = y; yy > 0 && !holds(b, pot, x, yy, z); yy--) pot.add(cellKey(x, yy - 1, z));
  }
  // The cup's handle, on the side away from the pot.
  for (const z of [23, 24]) {
    for (const [x, y] of [[39, 2], [39, 3], [40, 3], [40, 4], [41, 4], [41, 5], [41, 6], [40, 6], [39, 6]] as const) pot.add(cellKey(x, y, z));
  }
  // Three sugar lumps on the shore.
  for (const [sx, sz] of [[15, 29], [17, 29], [16, 27]] as const) each(sx, sz, sx + 1, sz + 1, (x, z) => pot.add(cellKey(x, 1, z)).add(cellKey(x, 2, z)));
  const all = new Set([...pot, ...stream]);
  const loose: string[] = [];
  for (const k of [...all].sort((a, c) => a - c)) {
    const [x, y, z] = unkey(k);
    if (!holds(b, all, x, y, z)) loose.push(`${x},${y},${z}`);
    if (stream.has(k)) b.block('marble', x, y, z, { color: 0 });
    else if (band.has(k)) styledAt(b, x, y, z, 1, 4);
    else stone(b, x, y, z);
  }
  if (loose.length) console.warn(`teapot: ${loose.length} propped: ${loose.slice(0, 12).join(' ')}`);
  // The saucer's village: a lane round the cup's foot, a ring of little houses along the rim, a pier.
  each(LO, LO, HI, HI, (x, z) => {
    const d = dist(x, z, CX, CZ);
    if (d < SAUCER && b.ground(x, z) === 1 && b.onTerrain(x, z) === 2) {
      // On the plate: a lane round the cup's foot, and a ring of little houses inside the rim.
      if (d < 6.6) b.path(x, z);
      else if ((x * 7 + z * 3) % 6 !== 0) styledAt(b, x, 2, z, [6, 1, 3][(x + z) % 3]!, [5, 0, 2, 3, 6, 1][(x * 3 + z) % 6]!);
      else b.put('tree', x, z);
      return;
    }
    if (b.ground(x, z) !== 1 || b.onTerrain(x, z) !== 1) return;
    // The teapot's island: a garden round its foot, a lane to the landing.
    if (x === 12 && z > 29) b.path(x, z);
    else if (roll() < 0.5) b.garden(x, z);
    else if (roll() < 0.35) b.put('tree', x, z);
  });
  for (let z = 33; z <= 36; z++) attempt(() => b.block('dock', 12, 0, z));
  for (let z = 33; z <= 37; z++) attempt(() => b.block('dock', 33, 0, z));
  return { b, camera: { yaw: 12, pitch: 31, zoom: 1.42, target: [23, 7, 23.5] } };
}

/**
 * An ice-cream cone as tall as a tower, stuck tip-down in the sand of a beach: a waffle cone of houses (their
 * windows the waffle), a scoop of vanilla in marble with sprinkles, a cherry, and a puddle melting below.
 */
function iceCream(): Made {
  const IX = 23.5, IZ = 22.5; // the cone's axis
  const TIP = 1, RIM = 17, RR = 5.6; // the tip's level, the rim's, and the rim's radius
  const SV = 24.5, RV = 7.6; // the scoop: its middle (a level) and radius (columns); it sits down into the cone
  const b = island('ice-cream', 6307, (x, z) => (dist(x, z) + Math.sin(Math.atan2(z - C, x - C) * 3 + 0.4) * 1.4 < 17.4 ? 1 : 0));
  const roll = dice(6307);
  const cone = new Set<number>(), scoop = new Set<number>();
  for (let y = TIP; y <= 40; y++) {
    each(LO, LO, HI, HI, (x, z) => {
      const d = dist(x, z, IX, IZ);
      const inScoop = d ** 2 + ((y - SV) * 0.8) ** 2 <= RV ** 2;
      if (inScoop && y >= RIM) scoop.add(cellKey(x, y, z));
      else if (y <= RIM && d <= 0.8 + (RR * (y - TIP)) / (RIM - TIP)) cone.add(cellKey(x, y, z));
    });
  }
  // The vanilla runs over the rim, all round.
  each(LO, LO, HI, HI, (x, z) => {
    if (cone.has(cellKey(x, RIM, z))) {
      cone.delete(cellKey(x, RIM, z));
      scoop.add(cellKey(x, RIM, z));
    }
  });
  const all = new Set([...cone, ...scoop]);
  const loose: string[] = [];
  for (const k of [...all].sort((a2, c) => a2 - c)) {
    const [x, y, z] = unkey(k);
    if (!holds(b, all, x, y, z)) loose.push(`${x},${y},${z}`);
    // Only the skin of the scoop's upper half is built (what it rests on is solid, so nothing in it needs a prop).
    const buried = DIRS.every(([dx, dz]) => all.has(cellKey(x + dx, y, z + dz))) && all.has(cellKey(x, y + 1, z)) && all.has(cellKey(x, y - 1, z));
    if (buried && y > SV) continue;
    if (scoop.has(k)) {
      // Sprinkles: a speck of colour here and there in the vanilla's side (never on top, where a speck would
      // grow a roof).
      const side = all.has(cellKey(x, y + 1, z)) && DIRS.some(([dx, dz]) => !all.has(cellKey(x + dx, y, z + dz)));
      if (side && y > RIM + 1 && roll() < 0.12) styledAt(b, x, y, z, 3, [2, 4, 3, 0, 1][Math.floor(roll() * 5)]!);
      else stone(b, x, y, z);
    } else {
      // The waffle: peach, crossed by a lattice of yellow.
      styledAt(b, x, y, z, 6, (x + z + y) % 3 === 0 || (x - z + y + 48) % 3 === 0 ? 0 : 6);
    }
  }
  if (loose.length) console.warn(`ice-cream: ${loose.length} propped: ${loose.slice(0, 12).join(' ')}`);
  // The cherry on top: a little red-roofed house of two storeys.
  each(Math.floor(IX), Math.floor(IZ), Math.floor(IX) + 1, Math.floor(IZ) + 1, (x, z) => {
    const y = b.onTerrain(x, z);
    styledAt(b, x, y, z, 3, 2);
    styledAt(b, x, y + 1, z, 3, 2);
  });
  // The beach: a melted puddle round the tip, sunshades, palms, a row of cottages along the back.
  each(LO, LO, HI, HI, (x, z) => {
    if (b.ground(x, z) !== 1 || b.world.blocks.has(b.cell(x, 1, z))) return;
    // The puddle: a splash with a lobe or two, and drops thrown further out.
    const a = Math.atan2(z - IZ, x - IX);
    const d = dist(x, z, IX + 1.5, IZ + 1.2);
    const drop = [[30, 27], [17, 25], [26, 31], [20, 19]].some(([dx, dz]) => dx === x && dz === z);
    if (drop || d < 3.3 + Math.sin(a * 3 + 1) * 1.3 + Math.sin(a * 5) * 0.6) {
      stone(b, x, 1, z);
      return;
    }
    if (b.onTerrain(x, z) !== 1) return;
    if (z < 11 && roll() < 0.7) styledAt(b, x, 1, z, 1, [5, 4, 0, 2][Math.floor(roll() * 4)]!);
    else if (z === 11) b.path(x, z);
    else if (roll() < 0.06) b.put('stall', x, z);
    else if (roll() < 0.08) b.put('tree', x, z);
  });
  pier(b, 30, 36, 0, 1, 6);
  pier(b, 10, 30, -1, 0, 4);
  return { b, camera: { yaw: 28, pitch: 20, zoom: 1.1, target: [IX, 18, IZ] } };
}

export const R4_TOYS: readonly Recipe[] = [
  { id: 'puzzle-cube', title: 'Puzzle cube', make: puzzleCube },
  { id: 'teapot', title: 'Teapot', make: teapot },
  { id: 'ice-cream', title: 'Ice cream', make: iceCream },
];
