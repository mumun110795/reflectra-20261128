// The rules of a run: the mirrored world, the walker, the blocks carried, the six Sun Shard pairs
// and how the run ends. One step advances falling sand, the walker, and the mirrored dig or place
// the mouse asked for. Every edit is applied to a cell and its reflection at the same moment.
import { AIR, BLOCKS, GRASS, HOTBAR, SHARD, SHARDS, START_CARRIED, TILE, VIEW, WORLD } from './config.js';
import { createWorld } from './world.js';
import { createPlayer } from './player.js';
import { createParticles } from './particles.js';

export const MODE_TITLE = 'title';
export const MODE_PLAY = 'play';
export const MODE_PAUSED = 'paused';
export const MODE_WON = 'won';
export const MODE_LOST = 'lost';

export function createGame(random, sound = null) {
  const world = createWorld(random);
  const player = createPlayer(world);
  const particles = createParticles();
  const camera = { x: 0, y: 0 };
  const run = {
    mode: MODE_TITLE,
    time: 0,
    shards: 0,
    slot: 0,
    carried: { ...START_CARRIED },
    dug: 0,
    placed: 0,
    message: '',
    messageAge: 0,
    clock: 0,
    digCd: 0,
    placeCd: 0,
    best: 0,
  };

  function clampCamera() {
    camera.x = Math.max(0, Math.min(world.width * TILE - VIEW.width, camera.x));
    camera.y = Math.max(0, Math.min(world.height * TILE - VIEW.height, camera.y));
  }

  /** Ease the camera toward the walker, kept inside the world. */
  function follow(rate) {
    const b = player.body;
    const tx = (b.x + 0.4) * TILE - VIEW.width / 2;
    const ty = (b.y + 0.9) * TILE - VIEW.height / 2;
    camera.x += (tx - camera.x) * rate;
    camera.y += (ty - camera.y) * rate;
    clampCamera();
  }

  /** Put the camera on a world point, used by the staged screenshot scenes. */
  function cameraAt(tx, ty) {
    camera.x = tx * TILE - VIEW.width / 2;
    camera.y = ty * TILE - VIEW.height / 2;
    clampCamera();
  }

  function reset() {
    world.generate();
    player.spawn(WORLD.half - 5);
    Object.assign(run, {
      time: 0,
      shards: 0,
      slot: 0,
      carried: { ...START_CARRIED },
      dug: 0,
      placed: 0,
      message: '',
      messageAge: 0,
      digCd: 0,
      placeCd: 0,
    });
    particles.clear();
    follow(1);
  }

  /** The cell under a point of the screen. */
  function cellAt(px, py) {
    return { x: Math.floor((px + camera.x) / TILE), y: Math.floor((py + camera.y) / TILE) };
  }

  function burstAt(x, y, id, count = 9) {
    const block = BLOCKS[id] ?? BLOCKS[0];
    const colors = [block.color, block.edge, block.detail].filter(Boolean);
    particles.burst(x, y, colors.length ? colors : ['#ffffff'], count);
  }

  /**
   * Mine one cell, and with it its mirror twin. `force` skips the reach test (the staged scenes use
   * it to carve a scene); otherwise the walker must be close to the cell it aims at.
   */
  function digCell(cx, cy, force = false) {
    if (!force && !player.reaches(cx, cy)) return false;
    const res = world.digAt(cx, cy);
    if (res.id === AIR) return false;
    run.dug += 1;
    const drop = BLOCKS[res.id].drop;
    if (drop in run.carried) run.carried[drop] += 1;
    burstAt(cx, cy, res.id);
    if (res.twin && !(res.twin.x === cx && res.twin.y === cy)) burstAt(res.twin.x, res.twin.y, res.id);
    if (sound) sound.dig(res.id);
    if (res.id === SHARD && res.shard >= 0) {
      run.shards += 1;
      const pair = world.state.shardPairs[res.shard];
      particles.shard(pair.a.x, pair.a.y, 18);
      particles.shard(pair.b.x, pair.b.y, 18);
      if (sound) sound.shard();
      run.message = run.shards >= SHARDS ? 'The last sun is whole' : `Sun Shard ${run.shards} of ${SHARDS} reunited`;
      run.messageAge = 0;
      if (run.shards >= SHARDS && run.mode === MODE_PLAY) {
        run.mode = MODE_WON;
        if (sound) sound.win();
      }
    }
    return true;
  }

  /** Place the selected block, and its twin, in an empty cell. */
  function placeCell(cx, cy, force = false) {
    const id = HOTBAR[run.slot];
    if (run.carried[id] <= 0 || !player.reaches(cx, cy) && !force || player.overlaps(cx, cy)) return false;
    if (!world.placeAt(cx, cy, id)) return false;
    run.carried[id] -= 1;
    run.placed += 1;
    burstAt(cx, cy, id, 4);
    burstAt(world.mirrorX(cx), cy, id, 4);
    if (sound) sound.place();
    return true;
  }

  /** One step of play. */
  function step(dt, controls) {
    if (run.mode !== MODE_PLAY) return;
    run.time += dt;
    run.messageAge += dt;
    particles.update(dt);
    world.settle(dt);

    const wasGround = player.body.onGround;
    player.update(dt, controls.move, controls.jump);
    if (controls.jump && wasGround && !player.body.onGround && sound) sound.jump();

    if (player.body.y > WORLD.height + 0.6) {
      run.mode = MODE_LOST;
      run.message = 'The abyss swallowed you';
      if (sound) sound.lose();
      return;
    }

    if (controls.slot >= 0 && controls.slot < HOTBAR.length && controls.slot !== run.slot) {
      run.slot = controls.slot;
      if (sound) sound.select();
    }
    run.digCd = Math.max(0, run.digCd - dt);
    run.placeCd = Math.max(0, run.placeCd - dt);
    const cell = cellAt(controls.mouse.x, controls.mouse.y);
    if (controls.dig && run.digCd <= 0) run.digCd = digCell(cell.x, cell.y) ? 0.15 : 0.08;
    if (controls.place && run.placeCd <= 0) run.placeCd = placeCell(cell.x, cell.y) ? 0.18 : 0.1;

    follow(0.14);
  }

  reset();
  return {
    world,
    player,
    run,
    camera,
    particles,
    reset,
    step,
    follow,
    cameraAt,
    cellAt,
    digCell,
    placeCell,
    burstAt,
    emitBurst: burstAt,
    shardsLeft: () => SHARDS - run.shards,
  };
}
