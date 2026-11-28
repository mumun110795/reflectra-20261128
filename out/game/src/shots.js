// The three staged scenes behind ?shot=start|play|end. Each starts a fresh world from the seed and
// plays the real mirrored rules forward, so the same seed always paints the same frame: the title
// over a pristine seam, a stepped quarry with its twin, and the dawn after all six pairs.
import { DIRT, SAND, STONE, TILE, VIEW, WOOD, WORLD } from './config.js';
import { MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';

const surfaceAt = (game, x) => game.world.state.surface[x];

/** Mine every shard pair through the real rules, so the win state is an earned one. */
function collectAll(game) {
  for (const pair of game.world.state.shardPairs) {
    if (!pair.found) game.digCell(pair.a.x, pair.a.y, true);
  }
}

/** A stepped quarry opened on both sides of the seam, with built wood and a sand drop. */
function buildPlayScene(game) {
  const { world, player, run } = game;
  run.mode = MODE_PLAY;
  run.clock = 5.6;
  run.time = 104;
  run.slot = 4;
  run.message = 'Sun Shard 1 of 6 reunited';
  run.messageAge = 0.4;

  // One pair is already reunited, off to the left, so the counter has a story.
  const pair = world.state.shardPairs[5];
  game.digCell(pair.a.x, pair.a.y, true);

  // Stair-step down toward the seam: one deeper tile per column, mirrored automatically.
  for (let i = 0; i < 8; i += 1) {
    const x = 37 + i;
    const s = surfaceAt(game, x);
    for (let y = s; y < s + i + 1; y += 1) game.digCell(x, y, true);
  }

  // A built wooden prop on the third step, its twin rising on the far side.
  run.slot = 2;
  run.carried[WOOD] = 24;
  const beamX = 39;
  const beamS = surfaceAt(game, beamX);
  for (let y = beamS + 1; y <= beamS + 2; y += 1) if (world.get(beamX, y) === 0) game.placeCell(beamX, y, true);

  // A stone shelf and a sand block dropped onto the lower steps.
  run.slot = 1;
  run.carried[STONE] = 24;
  const shelfS = surfaceAt(game, 42);
  if (world.get(42, shelfS + 3) === 0) game.placeCell(42, shelfS + 3, true);
  run.slot = 4;
  run.carried[SAND] = 24;
  const sandS = surfaceAt(game, 43);
  if (world.get(43, sandS + 2) === 0) game.placeCell(43, sandS + 2, true);

  // The walker stands on the fourth step, facing the seam.
  const standX = 40;
  const floor = surfaceAt(game, standX) + 4;
  player.body.x = standX + 0.11;
  player.body.y = floor - 1.72 - 0.001;
  player.body.vx = 0;
  player.body.vy = 0;
  player.body.onGround = true;
  player.body.facing = 1;

  game.cameraAt(standX, floor - 1.6);

  // Fresh chips at the working face, and a breath of shard light from the cave below.
  game.emitBurst(38, surfaceAt(game, 38) + 2, STONE, 12);
  game.emitBurst(world.mirrorX(38), surfaceAt(game, 38) + 2, STONE, 12);
  game.emitBurst(43, sandS + 2, SAND, 8);
  game.emitBurst(world.mirrorX(43), sandS + 2, SAND, 8);

  const aim = { x: 38, y: surfaceAt(game, 38) + 2 };
  return {
    mouse: { x: aim.x * TILE + TILE / 2 - game.camera.x, y: aim.y * TILE + TILE / 2 - game.camera.y },
    best: 0,
  };
}

/**
 * Set `game` to the named scene (start, play or end; any other name is start). Returns the mouse
 * point the shot should aim at and the best time the HUD should show.
 */
export function stageShot(name, game) {
  game.reset();
  if (name !== 'play' && name !== 'end') {
    game.run.mode = MODE_TITLE;
    game.run.clock = 3.8;
    game.cameraAt(WORLD.half, WORLD.surface + 2.4);
    return { mouse: { x: VIEW.width / 2, y: VIEW.height / 2 }, best: 0 };
  }

  if (name === 'end') {
    game.run.mode = MODE_PLAY;
    collectAll(game);
    game.run.mode = MODE_WON;
    game.run.clock = 6.4;
    game.run.time = 347;
    game.run.slot = 0;
    const center = WORLD.half;
    game.player.spawn(center - 4);
    game.player.body.facing = 1;
    game.cameraAt(center, surfaceAt(game, center) - 1.4);
    game.particles.clear();
    game.emitBurst(center - 3, surfaceAt(game, center) - 2, DIRT, 10);
    return { mouse: { x: VIEW.width / 2, y: VIEW.height / 2 }, best: 0 };
  }

  return buildPlayScene(game);
}
