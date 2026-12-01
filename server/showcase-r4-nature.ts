// Showcase towns for Global Village: landscapes and nature, made strange (see server/showcase.ts). Owner: Forum.

import type { TownBuilder } from '@/scenario/builder';
import { C, attempt, dice, dist, each, HI, island, LO, type Made, type Recipe } from './showcase-kit';

/** House styles (src/style/houses.ts): Harbour blue roof, Thatch, Tudor red tiles, Manor slate, Farm green, Villa warm tiles. */
const HARBOUR = 1, THATCH = 2, TUDOR = 3, MANOR = 4, FARM = 5, VILLA = 6;

/** A house of a chosen style, `floors` storeys on one column. */
function styled(b: TownBuilder, x: number, z: number, style: number, color: number, floors = 1): void {
  for (let f = 0; f < floors; f++) {
    const y = b.onTerrain(x, z);
    b.edit({ type: 'placeBlock', cell: b.cell(x, y, z), kind: 'house', color, from: f > 0 ? b.cell(x, y - 1, z) : null, style });
  }
}

/** Distance from a point to the segment a–b, and how far along it (0 to 1) the nearest point lies. */
function toSegment(x: number, z: number, ax: number, az: number, bx: number, bz: number): [number, number] {
  const dx = bx - ax, dz = bz - az;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  return [Math.hypot(x - ax - t * dx, z - az - t * dz), t];
}

// ─────────────────────────────────────────────────────────── turtle ──

type Plate = 'spine' | 'side' | 'rim';

/** A turtle seen from above, swimming east: its shell (0 at the middle, 1 at the rim), head, flippers and tail. */
interface Turtle {
  shell(x: number, z: number): number;
  head(x: number, z: number): number;
  limb(x: number, z: number): boolean;
}
function turtleAt(sx: number, sz: number, s: number): Turtle {
  const A = 9.2 * s, B = 7.6 * s; // the shell's half length (along x) and half width
  const limbs: [number, number, number, number, number, number][] = [
    // root x, z, tip x, z, radius at the root, at the tip: the front flippers swept back, the hind ones, the tail
    [4.5, -5.5, -1.5, -16, 2.4, 1.0],
    [4.5, 5.5, -1.5, 16, 2.4, 1.0],
    [-6, -5, -9.5, -9.5, 1.8, 0.9],
    [-6, 5, -9.5, 9.5, 1.8, 0.9],
    [-8, 0, -12.6, 0, 1.3, 0.5],
  ];
  return {
    shell: (x, z) => Math.hypot((x - sx) / A, (z - sz) / B),
    head: (x, z) => Math.hypot((x - sx - 13 * s) / (3.4 * s), (z - sz) / (2.7 * s)),
    limb: (x, z) =>
      limbs.some(([ax, az, bx, bz, r0, r1]) => {
        const [d, t] = toSegment(x, z, sx + ax * s, sz + az * s, sx + bx * s, sz + bz * s);
        return d <= (r0 + (r1 - r0) * t) * Math.max(s, 0.55);
      }),
  };
}

/** A sea turtle the size of an island, two little ones swimming after it: plates of forest on its shell, a village down its spine, a light on its nose. */
function turtle(): Made {
  const SX = 23.5, SZ = 23.5; // the middle of the shell
  const mother = turtleAt(SX, SZ, 1);
  const young = [turtleAt(10.5, 10.5, 0.38), turtleAt(10.5, 37, 0.38)];
  // The plates: a row of five down the spine, four either side, and a ring round the rim.
  const plates: [number, number, Plate][] = [];
  for (const dx of [-6.6, -3.3, 0, 3.3, 6.6]) plates.push([SX + dx, SZ, 'spine']);
  for (const dx of [-5, -1.7, 1.7, 5]) for (const s of [-1, 1]) plates.push([SX + dx, SZ + s * 4.3, 'side']);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + 0.17;
    plates.push([SX + Math.cos(a) * 9.2 * 0.95, SZ + Math.sin(a) * 7.6 * 0.95, 'rim']);
  }
  const plateOf = (x: number, z: number): { n: number; kind: Plate; seam: boolean } => {
    let d1 = Infinity, d2 = Infinity, n = 0;
    plates.forEach(([px, pz], i) => {
      const d = Math.hypot(px - x, pz - z);
      if (d < d1) {
        d2 = d1;
        d1 = d;
        n = i;
      } else if (d < d2) d2 = d;
    });
    return { n, kind: plates[n]![2], seam: d2 - d1 < 0.75 };
  };
  const HX = Math.floor(SX + 13), HZ = Math.floor(SZ); // the head
  const heightOf = (x: number, z: number): number => {
    const r = mother.shell(x, z);
    if (r <= 1) return 2 + Math.round(6 * (1 - r * r));
    if (mother.head(x, z) <= 1) return 3;
    if (z >= SZ - 1.6 && z <= SZ + 1.6 && x > SX && x < HX) return 2; // the neck
    if (mother.limb(x, z)) return 1;
    for (const t of young) {
      if (t.shell(x, z) <= 1) return 2;
      if (t.head(x, z) <= 1.3 || t.limb(x, z)) return 1;
    }
    return 0;
  };
  const b = island('turtle', 6201, heightOf);
  const roll = dice(6201);
  const used = new Set<number>();
  const k = (x: number, z: number): number => x + z * 64;
  const mark = (x: number, z: number): void => void used.add(k(x, z));
  // The light on its nose, the keeper's cottage on its neck, and two dark trees for eyes.
  b.stack('lighthouse', HX + 2, HZ, { floors: 4 });
  styled(b, HX - 2, HZ, HARBOUR, 5);
  styled(b, HX - 2, HZ + 1, HARBOUR, 2);
  for (const [x, z] of [[HX + 2, HZ], [HX - 2, HZ], [HX - 2, HZ + 1], [HX, HZ - 1], [HX, HZ + 2]] as const) mark(x, z);
  b.put('tree', HX, HZ - 1).put('tree', HX, HZ + 2);
  b.path(HX - 1, HZ, HX + 1, HZ + 1);
  each(HX - 1, HZ, HX + 1, HZ + 1, mark);
  // The way up: from the head along the neck and up the spine, a stair at every step of the dome, to a square on top.
  const TOP_X = Math.round(SX) - 1;
  for (let x = HX - 2; x > TOP_X + 1; x--) {
    if (used.has(k(x, HZ))) continue;
    const h = b.ground(x, HZ);
    if (b.ground(x - 1, HZ) === h + 1 || b.ground(x + 1, HZ) === h + 1) b.put('stairs', x, HZ);
    else b.path(x, HZ);
    mark(x, HZ);
  }
  b.plaza(TOP_X - 1, HZ - 1, TOP_X + 1, HZ + 1);
  each(TOP_X - 1, HZ - 1, TOP_X + 1, HZ + 1, mark);
  b.put('fountain', TOP_X, HZ).put('stall', TOP_X - 1, HZ - 1).put('stall', TOP_X - 1, HZ + 1);
  // A cottage on the back of each little one.
  for (const [x, z] of [[10, 10], [10, 37]] as const) {
    styled(b, x, z, THATCH, 2);
    mark(x, z);
  }
  each(LO, LO, HI, HI, (x, z) => {
    const h = b.ground(x, z);
    if (h === 0 || used.has(k(x, z))) return;
    if (mother.shell(x, z) <= 1) {
      const { kind, seam } = plateOf(x, z);
      // The seams are left as open grass between the plates (a floor on a terraced dome is walled at every step).
      if (seam) return;
      if (kind === 'spine') {
        if (roll() < 0.8) styled(b, x, z, [THATCH, TUDOR, MANOR, VILLA][Math.floor(roll() * 4)]!, Math.floor(roll() * 8), roll() < 0.3 ? 2 : 1);
      } else b.put('tree', x, z);
    } else if (young.some((t) => t.shell(x, z) <= 0.75)) b.put('tree', x, z);
    else if (h === 1 && roll() < 0.25) b.put('tree', x, z);
  });
  // A fishing stage off the tip of each front flipper, out into open sea.
  for (const dir of [-1, 1]) {
    const x = Math.round(SX - 1.5);
    let z = Math.round(SZ + dir * 14);
    while (b.ground(x, z + dir) > 0) z += dir;
    for (let n = 1; n <= 3; n++) b.block('dock', x, 0, z + dir * n);
  }
  return { b, camera: { yaw: 15, pitch: 55, zoom: 1.36, target: [C, 2, C] } };
}

// ───────────────────────────────────────────────────────── trackway ──

/** Something enormous walked up out of the sea and across the island in the night: its three-toed prints are ponds. */
function trackway(): Made {
  /** Whether a point in a print's own frame (u forward from the middle of the heel pad, w across) is in the print. */
  const inFoot = (u: number, w: number): boolean => {
    if (Math.hypot(u / 2.5, w / 2.8) <= 1) return true; // the heel pad
    // Three toes, tapering to a claw.
    return ([[0, 8.4], [0.62, 7.0], [-0.62, 7.0]] as const).some(([a, len]) => {
      const [d, t] = toSegment(u, w, Math.cos(a) * 1.5, Math.sin(a) * 1.5, Math.cos(a) * len, Math.sin(a) * len);
      return d <= 1.7 - 0.8 * t;
    });
  };
  // The prints, walking north: heel x and z, and which foot (+1 right, -1 left; toes turned in a little).
  const prints: [number, number, number][] = [[27, 38.5, 1], [20, 27, -1], [27, 15.5, 1]];
  const ROAD = 27; // the road across the island, stepped on
  const inPrint = (x: number, z: number): boolean =>
    prints.some(([hx, hz, side]) => {
      const turn = -side * 0.1;
      const dx = x - hx, dz = z - hz;
      return inFoot(-dz * Math.cos(turn) + dx * Math.sin(turn), dx * Math.cos(turn) + dz * Math.sin(turn));
    });
  const near = (x: number, z: number, r: number): boolean => {
    for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (Math.abs(dx) + Math.abs(dz) <= r && inPrint(x + dx, z + dz)) return true;
    return false;
  };
  const shore = (x: number, z: number): number => {
    const a = Math.atan2(z - C, x - C);
    return (Math.abs(x - C) ** 4 + Math.abs(z - C) ** 4) ** 0.25 + Math.sin(a * 5 + 1) * 0.4 + Math.sin(a * 9) * 0.25;
  };
  const b = island('trackway', 6211, (x, z) => {
    const s = shore(x, z);
    if (s > 19.4) return 0;
    if (inPrint(x, z)) return 0;
    return s > 18.3 ? 1 : 2;
  });
  const roll = dice(6211);
  const taken = new Set<number>();
  const k = (x: number, z: number): number => x + z * 64;
  // The road across the island: it runs straight into the middle print and on again out of the far side.
  for (let x = LO; x <= HI; x++) {
    if (b.ground(x, ROAD) === 2 && !inPrint(x, ROAD)) {
      b.path(x, ROAD);
      taken.add(k(x, ROAD));
    }
  }
  const free = (x: number, z: number): boolean => b.ground(x, z) === 2 && !near(x, z, 2) && !taken.has(k(x, z));
  const claim = (x0: number, z0: number, x1: number, z1: number): void => {
    each(x0, z0, x1, z1, (x, z) => {
      if (!free(x, z)) throw new Error(`trackway: (${x}, ${z}) is not free`);
      taken.add(k(x, z));
    });
  };
  // The chapel on the east side of the road (a house two long and its tower), and a green with a well on the west.
  claim(31, ROAD - 3, 33, ROAD - 2);
  for (const x of [31, 32]) styled(b, x, ROAD - 2, MANOR, 5);
  b.stack('tower', 33, ROAD - 2, { floors: 4, color: 5 });
  b.garden(31, ROAD - 3, 33, ROAD - 3);
  claim(9, ROAD + 2, 11, ROAD + 3);
  b.plaza(9, ROAD + 2, 11, ROAD + 3).put('fountain', 10, ROAD + 2);
  // A lane up to a pavilion looking over the last print.
  for (let z = ROAD - 1; z >= 14; z--) {
    b.path(13, z);
    taken.add(k(13, z));
  }
  claim(12, 12, 13, 13);
  each(12, 12, 13, 13, (x, z) => void b.stack('pillar', x, z, { floors: 2 }));
  each(12, 12, 13, 13, (x, z) => void b.put('marble', x, z, { color: 0 }));
  // A farm in a clearing to the north-east: a mill, its wheat and the farmhouse.
  each(34, 7, 40, 14, (x, z) => {
    if (!free(x, z)) return;
    taken.add(k(x, z));
    if (x === 37 && z === 10) b.stack('windmill', x, z, { floors: 2 });
    else if (x === 38 && z === 10) styled(b, x, z, THATCH, 0);
    else if (x === 37 && z === 11) b.path(x, z);
    else b.garden(x, z);
  });
  // A village along the road, either side of the print: nothing was left standing within a stride of the water.
  const homes = [THATCH, TUDOR, TUDOR, MANOR, VILLA];
  for (const z of [ROAD - 1, ROAD + 1]) {
    for (let x = LO + 2; x <= HI - 2; x++) {
      if (!free(x, z) || x % 6 === 2 || roll() < 0.15) continue;
      styled(b, x, z, homes[Math.floor(roll() * homes.length)]!, Math.floor(roll() * 8), roll() < 0.35 ? 2 : 1);
      taken.add(k(x, z));
    }
  }
  // A ferry across: a landing stage at each end of the broken road.
  const cut = [...Array(HI - LO + 1).keys()].map((i) => i + LO).filter((x) => inPrint(x, ROAD));
  attempt(() => b.block('dock', cut[0]!, 0, ROAD));
  attempt(() => b.block('dock', cut[cut.length - 1]!, 0, ROAD));
  each(LO, LO, HI, HI, (x, z) => {
    const h = b.ground(x, z);
    if (h === 0 || near(x, z, 2) || taken.has(k(x, z))) return;
    if (Math.abs(z - ROAD) <= 2) return;
    if (h === 2 && roll() < 0.6) b.put('tree', x, z);
    else if (h === 1 && roll() < 0.2) b.put('tree', x, z);
  });
  return { b, camera: { yaw: 0, pitch: 70, zoom: 1.2, target: [C, 1, C] } };
}

// ───────────────────────────────────────────────────── crop circles ──

/** A round field of ripe wheat in a square of farms, and pressed into it overnight a great two-armed spiral. */
function cropCircles(): Made {
  const FIELD = 15.6; // the field's radius; a lane runs round it
  const MID = 3.4; // the circle in the middle
  const A0 = MID + 1.5, PITCH = 1.3; // each arm: rho = A0 + PITCH * theta
  const END = (12.4 - A0) / PITCH; // how far round each arm winds
  /** Whether a point is pressed flat: the middle, or one of the two arms, tapering to a point. A ring of standing wheat
   * is left all round, so the field stays one field and the one mill ripens all of it. */
  const pressed = (x: number, z: number): boolean => {
    const r = dist(x, z);
    if (r <= MID) return true;
    const phi = Math.atan2(z - C, x - C);
    for (let arm = 0; arm < 2; arm++) {
      for (let lap = -1; lap <= 3; lap++) {
        const theta = phi - arm * Math.PI + lap * 2 * Math.PI;
        if (theta < -0.5 || theta > END) continue;
        if (Math.abs(r - (A0 + PITCH * theta)) <= 1.4 - 0.9 * (theta / END)) return true;
      }
    }
    return false;
  };
  const shore = (x: number, z: number): number => (Math.abs(x - C) ** 5 + Math.abs(z - C) ** 5) ** 0.2 + Math.sin(Math.atan2(z - C, x - C) * 7) * 0.3;
  const POND: readonly [number, number] = [9.5, 9.5]; // a duck pond in the north-west corner
  const b = island('crop-circles', 6221, (x, z) => (shore(x, z) > 19.3 || dist(x, z, ...POND) < 1.7 ? 0 : shore(x, z) > 18.3 ? 1 : 2));
  const roll = dice(6221);
  const taken = new Set<number>();
  const k = (x: number, z: number): number => x + z * 64;
  const own = (x: number, z: number): boolean => {
    if (taken.has(k(x, z))) return false;
    taken.add(k(x, z));
    return true;
  };
  /** A path along these points (as b.path), joining whatever path is already there. */
  const lane = (...points: (readonly [number, number])[]): void => {
    for (let i = 1; i < points.length; i++) {
      let [x, z] = points[i - 1]!;
      const [tx, tz] = points[i]!;
      for (;;) {
        own(x, z);
        if (!b.world.floors.has(b.cell(x, b.ground(x, z), z))) b.path(x, z);
        if (x !== tx) x += Math.sign(tx - x);
        else if (z !== tz) z += Math.sign(tz - z);
        else break;
      }
    }
  };
  // The field and the lane round it.
  each(LO, LO, HI, HI, (x, z) => {
    const d = dist(x, z);
    if (d > FIELD + 1) return;
    own(x, z);
    if (d > FIELD) b.path(x, z);
    else if (!pressed(x, z)) b.garden(x, z);
  });
  // North-east: the farm. Its mill stands by the lane, near enough the field to ripen it.
  b.stack('windmill', 36, 12, { floors: 2 });
  styled(b, 37, 12, THATCH, 5);
  styled(b, 37, 11, THATCH, 5);
  for (let x = 38; x <= 40; x++) for (let z = 8; z <= 9; z++) styled(b, x, z, FARM, 2);
  for (const [x, z] of [[36, 12], [37, 11], [37, 12]] as const) own(x, z);
  each(38, 8, 40, 9, own);
  lane([36, 11], [36, 10], [37, 10]);
  // South-east: a hamlet with a chapel.
  const homes: [number, number, number, number][] = [[36, 36, TUDOR, 5], [37, 36, TUDOR, 0], [38, 34, THATCH, 2], [34, 38, THATCH, 6], [36, 38, TUDOR, 3], [39, 37, MANOR, 5]];
  for (const [x, z, style, color] of homes) {
    styled(b, x, z, style, color);
    own(x, z);
  }
  b.stack('tower', 38, 39, { floors: 4, color: 5 });
  styled(b, 39, 39, MANOR, 5);
  styled(b, 40, 39, MANOR, 5);
  each(38, 39, 40, 39, own);
  lane([35, 35], [35, 37], [38, 37], [38, 38]);
  // South-west: an orchard, in rows two apart.
  for (let x = 6; x <= 12; x += 2) for (let z = 34; z <= 40; z += 2) if (shore(x, z) < 18 && dist(x, z) > FIELD + 1.5 && own(x, z)) b.put('tree', x, z);
  // North-west: a cottage by the duck pond.
  styled(b, 13, 9, THATCH, 6, 2);
  styled(b, 12, 8, THATCH, 6);
  own(13, 9);
  own(12, 8);
  lane([12, 9], [12, 12]);
  b.garden(13, 10, 14, 10);
  own(13, 10);
  own(14, 10);
  // Hedgerow trees round the edge.
  each(LO, LO, HI, HI, (x, z) => {
    if (b.ground(x, z) === 0 || !own(x, z) || b.onTerrain(x, z) !== b.ground(x, z)) return;
    if (roll() < (b.ground(x, z) === 1 ? 0.15 : 0.45)) b.put('tree', x, z);
  });
  return { b, camera: { yaw: 20, pitch: 55, zoom: 1.25, target: [C + 1, 1, C + 2] } };
}

export const R4_NATURE: readonly Recipe[] = [
  { id: 'turtle', title: 'Turtle', make: turtle },
  { id: 'trackway', title: 'Trackway', make: trackway },
  { id: 'crop-circles', title: 'Crop circles', make: cropCircles },
];
