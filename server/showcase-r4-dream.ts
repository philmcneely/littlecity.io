// Showcase towns for Global Village: dreams and impossible things (see server/showcase.ts). Owner: Forum.

import type { TownBuilder } from '@/scenario/builder';
import { dice, dist, each, HI, island, LO, type Made, type Recipe } from './showcase-kit';

/** A house of a chosen style (1 to 6; 0 leaves it to the game) at an exact cell. */
function styledAt(b: TownBuilder, x: number, y: number, z: number, style: number, color: number): void {
  const under = y > 0 && b.world.blocks.get(b.cell(x, y - 1, z))?.kind === 'house' ? b.cell(x, y - 1, z) : null;
  b.edit({ type: 'placeBlock', cell: b.cell(x, y, z), kind: 'house', color, from: under, style });
}

/** Nothing stands on the ground of this column, and no floor is laid on it. */
const bare = (b: TownBuilder, x: number, z: number): boolean => !b.world.blocks.has(b.cell(x, b.ground(x, z), z)) && !b.world.floors.has(b.cell(x, b.ground(x, z), z));

/**
 * A whale in the open sea, built of houses: blue on its back and pale underneath, its tail curled up behind,
 * a spout over its head and a village in the meadow on its back.
 *
 * The flat tops are what make it an animal and not a block of flats: a floor laid on the top of a house
 * takes the place of its roof.
 */
function whale(): Made {
  const b = island('whale', 6101, () => 0);
  const roll = dice(6101);
  const ZC = 24, X0 = 14;
  // The body's profile, from the root of the tail (x 14) to the snout (x 42): height of its back and half its width.
  const T = [6, 6, 6, 6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10, 10.5, 11, 11.5, 12, 12.5, 13, 13.5, 14, 14.5, 14.5, 14.5, 14.5, 14.5, 14.5, 13.5, 12, 9];
  const W = [2.2, 2.5, 2.8, 3.1, 3.4, 3.7, 4, 4.3, 4.6, 4.9, 5.2, 5.5, 5.8, 6, 6.2, 6.4, 6.5, 6.6, 6.6, 6.6, 6.6, 6.6, 6.6, 6.6, 6.5, 6.4, 6.2, 5.8, 5];
  const BLUE = 4, BELLY = 5, X1 = X0 + T.length - 1;
  /** The level of the whale's back over each column (0: sea): flat across, rounded at the flanks in two steps. */
  const back = (x: number, z: number): number => {
    const i = x - X0;
    if (i < 0 || i >= T.length) return 0;
    const d = Math.abs(z - ZC) / W[i]!;
    return d > 1 ? 0 : Math.round(T[i]! * (d < 0.7 ? 1 : d < 0.88 ? 0.86 : 0.7));
  };
  /** The line of the mouth: the pale belly rises to it toward the head, a smile up to the snout. */
  const mouth = (x: number): number => Math.round(2 + Math.max(0, x - 29) ** 1.5 * 0.07);
  each(X0, ZC - 7, X1, ZC + 7, (x, z) => {
    for (let y = 0; y < back(x, z); y++) styledAt(b, x, y, z, 1, y < mouth(x) ? BELLY : BLUE);
  });
  // The tail: a stock curling up and back out of the water, and the fluke's two lobes on top.
  const curl = (y: number): number => (y < 4 ? 12 : y < 7 ? 11 : y < 10 ? 10 : y < 13 ? 9 : 8);
  const FY = 16;
  for (let y = 0; y < FY; y++) {
    const thick = y < 7 ? 4 : 3;
    for (let x = curl(y); x < curl(y) + thick; x++) for (let z = ZC - 1; z <= ZC + 1; z++) if (back(x, z) <= y) styledAt(b, x, y, z, 1, y < 2 ? BELLY : BLUE);
  }
  for (let k = 0; k < 6; k++) {
    const row = k === 0 ? [8, 9, 10] : [8 - k, 9 - k, 9 + k, 10 + k];
    for (const x of row) for (let z = ZC - 1; z <= ZC + 1; z++) styledAt(b, x, FY + k, z, 1, BLUE);
  }

  // The eye, on the side the camera sees: two storeys of yellow in the blue.
  const EX = 37, EY = 6;
  for (const [x, y] of [[EX, EY], [EX + 1, EY], [EX, EY + 1], [EX + 1, EY + 1]] as const) {
    let z = ZC + 7;
    while (back(x, z) <= y) z--;
    b.erase(x, y, z);
    styledAt(b, x, y, z, 1, 0);
  }

  // The spout: a jet out of the blowhole, opening into two plumes of spray.
  const SX = 37, top = back(SX, ZC);
  const spray = (x: number, y: number): void => void b.block('marble', x, y, ZC, { color: (x + y) % 2 === 0 ? 0 : 5 });
  for (let y = top; y < top + 4; y++) spray(SX, y);
  for (let k = 1; k <= 6; k++) for (const x of new Set([SX - k, SX - k + 1, SX + k - 1, SX + k])) spray(x, top + 3 + k);

  // The village on its back: a lane down the spine, cottages either side, a mill on the hump, a light on the head.
  const LIGHT = [40, ZC - 2] as const, MILL = [27, ZC - 2] as const;
  const free = (x: number, z: number): boolean => back(x, z) > 0 && !b.world.blocks.has(b.cell(x, back(x, z), z));
  const lane: [number, number][] = [];
  for (let x = 17; x <= 40; x++) lane.push([x, x < 30 ? ZC : ZC + 1]);
  lane.push([30, ZC]);
  for (const [x, z] of lane) if (free(x, z)) b.edit({ type: 'placeFloor', cell: b.cell(x, back(x, z), z), floor: 'path' });
  const onLane = new Set(lane.map(([x, z]) => x + z * 64));
  // The light stands on a block of stone: a house touching a lighthouse is the keeper's, and would turn the whole whale white.
  b.block('marble', LIGHT[0], back(...LIGHT), LIGHT[1], { color: 5 });
  for (let n = 1; n < 6; n++) b.block('lighthouse', LIGHT[0], back(...LIGHT) + n, LIGHT[1]);
  for (let n = 0; n < 2; n++) b.block('windmill', MILL[0], back(...MILL) + n, MILL[1]);
  const cottages: [number, number, number, number, number][] = [
    // x, z, style, colour, storeys
    [20, ZC - 2, 2, 2, 1], [22, ZC + 2, 6, 0, 2], [24, ZC - 3, 3, 5, 1], [25, ZC + 3, 2, 6, 1], [29, ZC + 3, 6, 2, 2], [31, ZC - 2, 2, 0, 1],
    [32, ZC + 3, 3, 6, 1], [33, ZC - 3, 6, 5, 2], [37, ZC - 2, 2, 2, 1], [38, ZC + 3, 6, 0, 1], [23, ZC - 4, 5, 7, 1], [28, ZC - 4, 2, 0, 1],
  ];
  for (const [x, z, style, color, floors] of cottages) {
    if (!free(x, z)) continue;
    for (let f = 0; f < floors; f++) styledAt(b, x, back(x, z) + f, z, style, color);
  }
  // The meadow over everything else, trees here and there, a few stalls by the lane.
  each(X0, ZC - 7, X1, ZC + 7, (x, z) => {
    if (!free(x, z) || b.world.floors.has(b.cell(x, back(x, z), z))) return;
    b.edit({ type: 'placeFloor', cell: b.cell(x, back(x, z), z), floor: 'garden' });
    if (onLane.has(x + z * 64)) return;
    const near = Math.abs(z - ZC) <= 1;
    if (!near && dist(x, z, ...MILL) > 2.5 && roll() < 0.22) b.block('tree', x, back(x, z), z);
  });
  for (const [x, z] of [[26, ZC + 1], [34, ZC], [35, ZC + 2]] as const) if (free(x, z)) b.block('stall', x, back(x, z), z);
  // Grass on every other top of the whale's own blue, so no roof shows on it anywhere: the tail's steps, the fluke.
  for (const [cell, block] of b.world.blocks) {
    if (block.kind !== 'house' || block.style !== 1) continue;
    const up = cell + b.cell(0, 1, 0);
    if (!b.world.blocks.has(up) && !b.world.floors.has(up)) b.edit({ type: 'placeFloor', cell: up, floor: 'garden' });
  }

  // A landing stage off the flank, for the fishing boats.
  for (let z = ZC + 7; z <= ZC + 10; z++) b.block('dock', 30, 0, z);
  b.block('dock', 31, 0, ZC + 10);
  return { b, camera: { yaw: 12, pitch: 20, zoom: 1.3, target: [26, 11, ZC] } };
}

/**
 * The endless stair: four flights round a square, every one of them climbing, and back where it began.
 *
 * It is drawn for one camera. Looking along (1, √2, 1) — yaw 45, pitch atan √2 — a step of M columns
 * toward the camera and east, south and RISE storeys up lands on the same spot of the picture
 * (RISE × 0.8 = M × √2 × tan pitch). So the stair really climbs RISE storeys in one turn, and its last
 * landing stands that much nearer the camera than its first, exactly in front of it.
 */
function endlessStairs(): Made {
  const M = 8, RISE = 20, A = 10; // the shift, the climb in one turn, the side of the square
  const X = 24, Z = 23; // the first landing (the north-west cell of its two by two)
  const G = 2, L0 = G + 2; // the ground, and the level of the first landing
  const corners: [number, number][] = [[X, Z], [X, Z - A], [X - A, Z - A], [X - A, Z + M], [X + M, Z + M]];
  const yard = (x: number, z: number): boolean => x >= X - A + 2 && x <= X - 1 && z >= Z - A + 2 && z <= Z + M - 1;
  const b = island('endless-stairs', 6102, (x, z) => {
    const d = dist(x, z, X - 2, Z - 1) + 1.2 * Math.sin(Math.atan2(z - Z, x - X) * 3 + 0.5);
    return d < 15.5 ? G : d < 17.5 ? 1 : 0;
  });
  const roll = dice(6102);
  // Every square of the way, in order: [x, z, the level walked on, a step up from here].
  const way: [number, number, number, boolean][] = [];
  const rises = [5, 5, 5, 5];
  let level = L0;
  for (let leg = 0; leg < 4; leg++) {
    const [x0, z0] = corners[leg]!, [x1, z1] = corners[leg + 1]!;
    const dx = Math.sign(x1 - x0), dz = Math.sign(z1 - z0);
    const n = Math.abs(x1 - x0) + Math.abs(z1 - z0) - 2;
    // The corner landing, then the leg: a flight of steps in its middle.
    for (const [cx, cz] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) way.push([x0 + cx, z0 + cz, level, false]);
    const first = Math.floor((n - rises[leg]!) / 2);
    for (let i = 0; i < n; i++) {
      const step = i >= first && i < first + rises[leg]!;
      // The two squares across the leg.
      const ax = dx !== 0 ? x0 + (dx > 0 ? 2 + i : -1 - i) : x0;
      const az = dz !== 0 ? z0 + (dz > 0 ? 2 + i : -1 - i) : z0;
      for (const k of [0, 1]) way.push([ax + (dx === 0 ? k : 0), az + (dz === 0 ? k : 0), level, step]);
      if (step) level++;
    }
  }
  const [ex, ez] = corners[4]!;
  for (const [cx, cz] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) way.push([ex + cx, ez + cz, level, false]);
  // The house under it, then the stair and the landings on top.
  const WALL = 1;
  const top = new Map<number, number>();
  for (const [x, z, y] of way) {
    top.set(x + z * 64, y);
    for (let h = G; h < y; h++) styledAt(b, x, h, z, 4, WALL);
  }
  for (const [x, z, y, step] of way) {
    if (step) b.block('stairs', x, y, z);
    else b.edit({ type: 'placeFloor', cell: b.cell(x, y, z), floor: 'garden' });
  }
  // A market stall at the foot, on a scrap of paving: the house that looks out onto it keeps shop, and keeps flat
  // tops under the stair (a house this big would otherwise be a manor, with a hipped roof whatever is laid on it).
  b.plaza(X + 2, Z - 5, X + 2, Z - 4).put('stall', X + 2, Z - 5);

  // Little houses perched on the walls, each hung on a bracket, on the faces the camera sees.
  const perched = new Set<number>();
  const near = (x: number, y: number, z: number): boolean => [...perched].some((c) => Math.abs((c & 63) - x) + Math.abs(((c >> 6) & 63) - z) + Math.abs((c >> 12) - y) < 4);
  for (const [x, z, y] of way) {
    for (const [dx, dz] of [[1, 0], [0, 1]] as const) {
      const ox = x + dx, oz = z + dz;
      if (top.has(ox + oz * 64) || roll() > 0.22) continue;
      const hy = G + 2 + Math.floor(roll() * Math.max(1, y - G - 4));
      if (hy >= y - 1 || near(ox, hy, oz) || b.world.blocks.has(b.cell(ox, hy, oz))) continue;
      perched.add(b.cell(ox, hy, oz));
      styledAt(b, ox, hy, oz, [2, 3, 6, 5][Math.floor(roll() * 4)]!, [0, 2, 3, 4, 6, 7][Math.floor(roll() * 6)]!);
    }
  }

  // In the village, the same trick in little: three bars of stone, two along the ground and one standing,
  // whose top hides the first bar's end, so the three make a triangle that cannot be.
  const [tx, tz] = [29, 12], T = 4, TH = (T * RISE) / M;
  const cube = (x: number, y: number, z: number): void => void b.block('marble', x, y, z, { color: (x + y + z) % 2 === 0 ? 0 : 5 });
  for (let i = 0; i <= T; i++) cube(tx + i, G, tz);
  for (let j = 1; j <= T; j++) cube(tx + T, G, tz + j);
  for (let y = G + 1; y <= G + TH; y++) cube(tx + T, y, tz + T);
  const sculpture = (x: number, z: number): boolean => x >= tx - 1 && x <= tx + T + 1 && z >= tz - 1 && z <= tz + T + 1;

  // The courtyard: a garden round a fountain. Outside, the village at the foot.
  each(LO, LO, HI, HI, (x, z) => {
    if (b.ground(x, z) !== G || !bare(b, x, z) || sculpture(x, z)) return;
    if (yard(x, z)) {
      b.garden(x, z);
      if (Math.abs(x - (X - A / 2 + 0.5)) < 1 && Math.abs(z - (Z - A / 2 + M / 2 + 0.5)) < 1) return;
      if (roll() < 0.3) b.put('tree', x, z);
      return;
    }
    if (roll() < 0.12) styledAt(b, x, G, z, [2, 6, 3][Math.floor(roll() * 3)]!, [0, 2, 4, 6, 7][Math.floor(roll() * 5)]!);
    else if (roll() < 0.25) b.put('tree', x, z);
  });
  b.put('fountain', X - A / 2, Z - A / 2 + M / 2);
  const pitch = (Math.atan((RISE * 0.8) / (M * Math.SQRT2)) * 180) / Math.PI;
  return { b, camera: { yaw: 45, pitch, zoom: 1.65, target: [X - 6, L0, Z - 7] } };
}

/**
 * The moon come down to the sea: a crescent of houses standing in the water, a village on the slope of its
 * hollow running down to a harbour at the lower horn, a light on the top (and, the game's own idea, a rope
 * ladder let down from the upper horn: every house of it stands over water, so it is a stilt house).
 *
 * Every block of it carries itself. Where the face stands out past the waterline, each column's lowest block
 * rests on a bracket from the column beside it, which reaches lower; the upper horn, over the hollow, the same,
 * its underside climbing all the way to the tip.
 */
function moon(): Made {
  const CX = 23.5, CY = 20.5, R = 18; // the face's middle (column, level) and radius in columns
  const IX = CX + 8, IY = CY + 3, IR = R; // the circle that bites the hollow out of it
  const Z0 = 21, Z1 = 25; // its thickness, back to front
  const circle = (x: number, cx: number, cy: number, r: number): [number, number] | null => {
    const dx = x + 0.5 - cx;
    if (Math.abs(dx) >= r) return null;
    const h = Math.sqrt(r * r - dx * dx) / 0.8;
    return [cy - h, cy + h];
  };
  const face = new Set<number>(); // x + y * 64
  for (let x = LO; x <= HI; x++) {
    const outer = circle(x, CX, CY, R);
    if (!outer) continue;
    const inner = circle(x, IX, IY, IR);
    for (let y = Math.max(0, Math.round(outer[0])); y < Math.round(outer[1]); y++) {
      if (!inner || y < inner[0] - 0.5 || y >= inner[1] - 0.5) face.add(x + y * 64);
    }
  }
  // A lowest block with nothing beside it to hang from would stand on a stilt down to the sea: leave it out.
  for (let changed = true; changed; ) {
    changed = false;
    for (const c of [...face]) {
      if (c < 64 || face.has(c - 64)) continue;
      if (![-1, 1].some((d) => face.has(c + d) && face.has(c + d - 64))) {
        face.delete(c);
        changed = true;
      }
    }
  }
  const b = island('moon', 6103, (x, z) => {
    const d = dist(x, z, 38, 33) + 0.8 * Math.sin(x * 0.9 + z * 0.4);
    return d < 2.5 ? 3 : d < 4.5 ? 2 : d < 7 ? 1 : 0;
  });
  const roll = dice(6103);
  // Craters on the face the camera sees: [column, level, radius].
  const craters = [[9, 22, 2.4], [13, 9, 1.8], [11, 33, 1.6], [18, 39, 1.3]] as const;
  const crater = (x: number, y: number): boolean => craters.some(([cx, cy, r]) => Math.hypot(x - cx, (y - cy) * 0.8) < r);
  for (const c of face) for (let z = Z0; z <= Z1; z++) styledAt(b, c % 64, Math.floor(c / 64), z, 1, z === Z1 && crater(c % 64, Math.floor(c / 64)) ? 6 : 0);

  /** The top of the lower run of a column (the floor of the hollow, or the rim where there is no hollow). */
  const floorOf = (x: number): number => {
    let y = 0;
    while (!face.has(x + y * 64) && y < 63) y++;
    while (face.has(x + y * 64)) y++;
    return y;
  };
  const xs = [...new Set([...face].map((c) => c % 64))].sort((p, q) => p - q);
  // The hollow's floor: columns that have the upper horn over them, or lie right of the back.
  const roofed = (x: number): boolean => [...face].some((c) => c % 64 === x && Math.floor(c / 64) > floorOf(x));
  const LANE = Z1 - 1;
  for (const x of xs) {
    const y = floorOf(x);
    const hollow = roofed(x) || x > CX;
    for (let z = Z0; z <= Z1; z++) {
      if (!hollow) {
        b.edit({ type: 'placeFloor', cell: b.cell(x, y, z), floor: 'plaza' });
        continue;
      }
      if (z === LANE) {
        if ([x - 1, x + 1].some((n) => floorOf(n) === y + 1 && xs.includes(n))) b.block('stairs', x, y, z);
        else b.edit({ type: 'placeFloor', cell: b.cell(x, y, z), floor: 'path' });
        continue;
      }
      if (z === Z0 && roll() < 0.6) {
        const floors = roll() < 0.35 ? 2 : 1;
        for (let f = 0; f < floors; f++) styledAt(b, x, y + f, z, [2, 6, 3, 2][Math.floor(roll() * 4)]!, [2, 4, 3, 6, 7][Math.floor(roll() * 5)]!);
        continue;
      }
      b.edit({ type: 'placeFloor', cell: b.cell(x, y, z), floor: 'garden' });
      if (z !== Z1 && roll() < 0.3) b.block('tree', x, y, z);
    }
  }
  // The rim of the upper horn and the back: pale paving, so the face is edged in light.
  for (const c of face) {
    if (face.has(c + 64) || Math.floor(c / 64) + 1 === floorOf(c % 64)) continue;
    for (let z = Z0; z <= Z1; z++) b.edit({ type: 'placeFloor', cell: b.cell(c % 64, Math.floor(c / 64) + 1, z), floor: 'plaza' });
  }
  // The light, on the highest block (on a block of stone: a house touching a lighthouse turns white).
  const peak = [...face].reduce((best, c) => (Math.floor(c / 64) > Math.floor(best / 64) ? c : best));
  const [px, py] = [peak % 64, Math.floor(peak / 64) + 1];
  b.eraseFloor(px, Z0 + 2, py).block('marble', px, py, Z0 + 2, { color: 5 });
  for (let n = 1; n <= 4; n++) b.block('lighthouse', px, py + n, Z0 + 2);

  // A fishing island in the crescent's arms: cottages, palms, a landing stage; a jetty off the lower horn for the boats.
  each(LO, LO, HI, HI, (x, z) => {
    const h = b.ground(x, z);
    if (h === 0 || !bare(b, x, z)) return;
    if (h >= 2 && roll() < 0.35) styledAt(b, x, h, z, 2, [0, 2, 5][Math.floor(roll() * 3)]!);
    else if (roll() < 0.3) b.put('tree', x, z);
  });
  let shore = 38;
  while (b.ground(shore, 33) > 0) shore--;
  for (let x = shore; x > shore - 4; x--) b.block('dock', x, 0, 33);
  const tip = Math.max(...xs);
  for (let x = tip + 1; x <= tip + 4 && x <= HI; x++) b.block('dock', x, 0, LANE);
  return { b, camera: { yaw: 16, pitch: 16, zoom: 1.0, target: [CX + 3, 21, 26] } };
}

export const R4_DREAM: readonly Recipe[] = [
  { id: 'whale', title: 'Whale', make: whale },
  { id: 'endless-stairs', title: 'Endless stairs', make: endlessStairs },
  { id: 'moon', title: 'Moon', make: moon },
];
