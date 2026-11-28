// The mirrored block grid. The left half is generated once and every column is copied across the
// centre, so the terrain is a perfect reflection; caves, trees, sand pockets and all six Sun Shard
// pairs are mirrored the same way. Editing is mirrored too: digging or placing a cell changes its
// twin on the far side of the line in the same instant. Sand is the one loose block.
import { AIR, BLOCKS, DIRT, FALL_EVERY, GRASS, LEAVES, SAND, SHARD, SHARDS, STONE, WOOD, WORLD } from './config.js';
import { cellNoise } from './random.js';

/** The mirrored shard spots, on the left half only; the twins are computed when the world is made. */
const SHARD_SPOTS = [
  [41, 26],
  [31, 35],
  [23, 28],
  [15, 38],
  [7, 31],
  [36, 22],
];

/** Underground caverns, on the left half only; each is carved again as its mirror. */
const CAVES = [
  [10, 36, 3.2, 1.8],
  [18, 31, 3.4, 2.0],
  [27, 24, 2.8, 1.8],
  [34, 33, 3.6, 2.0],
  [44, 34, 2.6, 1.6],
  [6, 25, 2.6, 1.6],
  [13, 22, 2.4, 1.5],
  [24, 39, 3.0, 1.6],
  [39, 38, 2.8, 1.5],
  [46, 22, 2.2, 1.4],
];

/** Trees on the surface of the left half, copied as twins. */
const TREES = [5, 12, 20, 28, 35, 44];

export function createWorld(random) {
  const w = WORLD.half * 2;
  const h = WORLD.height;
  const cells = new Uint8Array(w * h);
  const surface = new Int16Array(w);
  const shardPairs = [];
  const state = { cells, surface, shardPairs, fallClock: 0 };

  const index = (x, y) => y * w + x;
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  const get = (x, y) => (inside(x, y) ? cells[index(x, y)] : AIR);
  const set = (x, y, id) => {
    if (inside(x, y)) cells[index(x, y)] = id;
  };
  const solid = (x, y) => BLOCKS[get(x, y)].solid;
  const mirrorX = (x) => w - 1 - x;

  /** Fill one column from its surface down to the stone floor. */
  function fillColumn(x, s) {
    for (let y = s; y < WORLD.floor; y += 1) {
      const depth = y - s;
      set(x, y, depth === 0 ? GRASS : depth < 4 ? DIRT : STONE);
    }
  }

  /** Carve an air blob on the left half and the identical blob across the line. */
  function carve(cx, cy, rx, ry) {
    for (let dy = -Math.ceil(ry); dy <= Math.ceil(ry); dy += 1) {
      for (let dx = -Math.ceil(rx); dx <= Math.ceil(rx); dx += 1) {
        if ((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) > 1) continue;
        const x = cx + dx;
        const y = cy + dy;
        if (x < 0 || x >= WORLD.half || y < 1 || y >= WORLD.floor) continue;
        set(x, y, AIR);
        set(mirrorX(x), y, AIR);
      }
    }
  }

  function addTree(x) {
    const s = surface[x];
    const trunk = 3 + Math.floor(random() * 2);
    for (let i = 1; i <= trunk; i += 1) {
      set(x, s - i, WOOD);
      set(mirrorX(x), s - i, WOOD);
    }
    const top = s - trunk;
    for (let dy = -2; dy <= 1; dy += 1) {
      for (let dx = -2; dx <= 2; dx += 1) {
        if (Math.abs(dx) === 2 && dy === 1) continue;
        if (dx === 0 && dy < 0) continue;
        const y = top + dy;
        if (y < 1) continue;
        set(x + dx, y, LEAVES);
        set(mirrorX(x + dx), y, LEAVES);
      }
    }
    // A single crown leaf above the trunk keeps the silhouette soft.
    set(x, top - 1, LEAVES);
    set(mirrorX(x), top - 1, LEAVES);
  }

  function generate() {
    cells.fill(AIR);
    shardPairs.length = 0;

    // A gentler walk than a raw random field: the mirrored skyline reads as one range.
    let height = WORLD.surface;
    for (let x = 0; x < WORLD.half; x += 1) {
      height += (random() - 0.5) * 1.9;
      height = Math.max(WORLD.surface - 3, Math.min(WORLD.surface + 3, height));
      surface[x] = Math.round(height);
    }
    for (let x = 0; x < w; x += 1) {
      const lx = x < WORLD.half ? x : mirrorX(x);
      surface[x] = surface[lx];
      fillColumn(x, surface[lx]);
    }

    // Sand dunes near the surface: they pour down any shaft cut beneath them.
    for (const dune of [9, 33]) {
      for (let dx = 0; dx < 3; dx += 1) {
        for (let dy = 0; dy < 3; dy += 1) {
          const x = dune + dx;
          set(x, surface[x] + dy, SAND);
          set(mirrorX(x), surface[mirrorX(x)] + dy, SAND);
        }
      }
    }

    for (const [x, y, rx, ry] of CAVES) carve(x, y, rx, ry);

    // The six mirrored caves, each with a shard at its heart and its twin across the line.
    SHARD_SPOTS.forEach(([x, y], i) => {
      const jx = x + Math.floor(random() * 2) - 1;
      const jy = y + Math.floor(random() * 2) - 1;
      carve(jx, jy, 3.4, 2.1);
      const a = { x: jx, y: jy };
      const b = { x: mirrorX(jx), y: jy };
      set(a.x, a.y, SHARD);
      set(b.x, b.y, SHARD);
      shardPairs.push({ a, b, found: false, id: i });
    });

    TREES.forEach(addTree);

    // A few hanging stone nubs in caverns, so they read as cavities rather than rectangles.
    for (let x = 2; x < WORLD.half - 2; x += 1) {
      for (let y = WORLD.surface + 6; y < WORLD.floor - 2; y += 1) {
        if (get(x, y) !== STONE) continue;
        for (let d = 1; d <= 2; d += 1) {
          if (get(x, y + d) !== AIR) break;
          if (cellNoise(x, y + d) > 0.84) {
            set(x, y + d, STONE);
            set(mirrorX(x), y + d, STONE);
            break;
          }
        }
      }
    }

    state.fallClock = 0;
  }

  /** Find the shard pair a cell belongs to, or -1. */
  function pairAt(x, y) {
    for (let i = 0; i < shardPairs.length; i += 1) {
      const p = shardPairs[i];
      if (!p.found && p.a.x === x && p.a.y === y) return p;
      if (!p.found && p.b.x === x && p.b.y === y) return p;
    }
    return null;
  }

  /**
   * Dig a cell and its twin. Returns the block taken (grass gives dirt), the twin cell and, for a
   * Sun Shard, the pair it belonged to. Mining either shard frees both halves at once.
   */
  function digAt(x, y) {
    if (!inside(x, y)) return { id: AIR };
    const id = get(x, y);
    if (id === AIR) return { id: AIR };
    const twinX = mirrorX(x);
    if (id === SHARD) {
      const pair = pairAt(x, y);
      if (!pair) {
        set(x, y, AIR);
        set(twinX, y, AIR);
        return { id, twin: { x: twinX, y }, shard: -1 };
      }
      pair.found = true;
      set(pair.a.x, pair.a.y, AIR);
      set(pair.b.x, pair.b.y, AIR);
      return { id, twin: pair.a.x === x ? { ...pair.b } : { ...pair.a }, shard: pair.id };
    }
    set(x, y, AIR);
    const twinId = get(twinX, y);
    if (twinId !== AIR && twinId !== SHARD) set(twinX, y, AIR);
    return { id, twin: { x: twinX, y }, shard: -1 };
  }

  /** Place a block and its twin; false when the aimed cell is already taken. */
  function placeAt(x, y, id) {
    if (!inside(x, y) || get(x, y) !== AIR) return false;
    set(x, y, id);
    const twinX = mirrorX(x);
    if (inside(twinX, y) && get(twinX, y) === AIR) set(twinX, y, id);
    return true;
  }

  /** The falling rule: loose blocks drop into air, one tile at a time, and vanish into the abyss. */
  function settle(dt) {
    state.fallClock += dt;
    if (state.fallClock < FALL_EVERY) return 0;
    state.fallClock -= FALL_EVERY;
    let fell = 0;
    for (let y = h - 1; y >= 0; y -= 1) {
      for (let x = 0; x < w; x += 1) {
        const id = get(x, y);
        if (!BLOCKS[id].loose) continue;
        if (y + 1 >= h) {
          set(x, y, AIR);
          fell += 1;
          continue;
        }
        if (get(x, y + 1) === AIR) {
          set(x, y + 1, id);
          set(x, y, AIR);
          fell += 1;
        }
      }
    }
    return fell;
  }

  function topAt(x) {
    for (let y = 0; y < h; y += 1) if (solid(x, y)) return y;
    return h - 1;
  }

  generate();
  return {
    state,
    width: w,
    height: h,
    get,
    set,
    solid,
    digAt,
    placeAt,
    settle,
    topAt,
    generate,
    mirrorX,
    pairAt,
  };
}
