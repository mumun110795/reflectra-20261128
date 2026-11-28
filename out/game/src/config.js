// Every tuning number of REFLECTRA in one place: the mirrored world's size, the eight block
// kinds, the walker's body, and the palette the art is built from. Tiles are the unit of length;
// seconds the unit of time. One block kind (sand) falls, and every edit is made twice.

/** The fixed simulation step, in seconds. */
export const STEP = 1 / 60;
/** The drawing surface, in pixels; the canvas is scaled to the window. */
export const VIEW = { width: 1280, height: 720 };
/** One tile on screen, in pixels. */
export const TILE = 32;

/**
 * The world is generated as one half and mirrored across its centre: width is half * 2.
 * Terrain stops at `floor`, and the empty rows below it are the abyss.
 */
export const WORLD = { half: 48, height: 50, surface: 16, floor: 43 };

/** How many Sun Shard pairs hide underground. A pair is one shard and its twin. */
export const SHARDS = 6;
/** Every this many seconds a loose block with air under it drops one tile. */
export const FALL_EVERY = 0.1;

export const AIR = 0;
export const GRASS = 1;
export const DIRT = 2;
export const STONE = 3;
export const WOOD = 4;
export const LEAVES = 5;
export const SAND = 6;
export const SHARD = 7;

/**
 * Each block kind: its name, palette, whether it is solid, whether it falls, what it gives the
 * player when mined, and a texture tag the tile painter reads.
 */
export const BLOCKS = [
  { name: 'Air', color: null, edge: null, detail: null, solid: false, loose: false, drop: AIR, art: 'air' },
  { name: 'Grass', color: '#6fae54', edge: '#8fd06b', detail: '#4f7f3c', solid: true, loose: false, drop: DIRT, art: 'grass' },
  { name: 'Dirt', color: '#8a5f3f', edge: '#a57754', detail: '#6b4630', solid: true, loose: false, drop: DIRT, art: 'dirt' },
  { name: 'Stone', color: '#78808f', edge: '#939cac', detail: '#5d6574', solid: true, loose: false, drop: STONE, art: 'stone' },
  { name: 'Sunwood', color: '#a9713f', edge: '#c98f57', detail: '#7e5029', solid: true, loose: false, drop: WOOD, art: 'wood' },
  { name: 'Leaves', color: '#3f9464', edge: '#68bd83', detail: '#2c724c', solid: true, loose: false, drop: LEAVES, art: 'leaves' },
  { name: 'Sand', color: '#d9c07c', edge: '#efdca3', detail: '#b79e5e', solid: true, loose: true, drop: SAND, art: 'sand' },
  { name: 'Sun Shard', color: '#ffd166', edge: '#fff3bd', detail: '#e08a25', solid: true, loose: false, drop: SHARD, art: 'shard' },
];

/** The blocks the player can place, in hotbar order (keys 1 to 5). */
export const HOTBAR = [DIRT, STONE, WOOD, LEAVES, SAND];

/** What a fresh walker carries. */
export const START_CARRIED = { [DIRT]: 12, [STONE]: 8, [WOOD]: 6, [LEAVES]: 6, [SAND]: 6 };

/** The mirror walker: a small body, a long reach, and a generous jump. */
export const PLAYER = { width: 0.78, height: 1.72, speed: 6.6, jump: 12.4, gravity: 34, reach: 5.4 };

/** Colours of the mirror magic and its gold shards. */
export const MIRROR_COLOR = '#8ff4ff';
export const MIRROR_WARM = '#ffe6a3';
export const BEST_KEY = 'reflectra-best-shards';
