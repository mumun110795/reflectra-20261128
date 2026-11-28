// Drawing the world: cave shadow, textured tiles, the Sun Shards' glow, the walker and its pale
// reflection, mining particles and the aimed cell. The HUD and the screen overlays live in hud.js;
// the sky, hills and Mirror Line live in backdrop.js.
import { AIR, BLOCKS, MIRROR_COLOR, PLAYER, SHARD, TILE, VIEW, WORLD } from './config.js';
import { cellNoise } from './random.js';
import { drawBackdrop, drawMirrorLine } from './backdrop.js';
import { MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';
import { drawHudFrame } from './hud.js';

export function createRenderer(canvas) {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const g = canvas.getContext('2d');

  /** Fill the dark bed behind every column below its surface, so caves read as underground. */
  function drawUnderground(game) {
    const { camera, world } = game;
    const x0 = Math.max(0, Math.floor(camera.x / TILE));
    const x1 = Math.min(world.width - 1, Math.ceil((camera.x + VIEW.width) / TILE));
    const y1 = Math.ceil((camera.y + VIEW.height) / TILE);
    const surfaceScreen = WORLD.surface * TILE - camera.y;
    const bed = g.createLinearGradient(0, surfaceScreen, 0, surfaceScreen + 760);
    bed.addColorStop(0, '#31283a');
    bed.addColorStop(0.45, '#1d1726');
    bed.addColorStop(1, '#0d0a14');
    g.fillStyle = bed;
    for (let x = x0; x <= x1; x += 1) {
      const s = world.state.surface[x];
      const top = Math.max(s, Math.floor(camera.y / TILE));
      const bottom = Math.min(WORLD.floor - 1, y1);
      if (top > bottom) continue;
      g.fillRect(x * TILE - camera.x - 0.5, top * TILE - camera.y, TILE + 1, (bottom - top + 1) * TILE);
    }
  }

  function drawAbyss(game) {
    const { camera } = game;
    const top = WORLD.floor * TILE - camera.y;
    if (top > VIEW.height) return;
    const voidGradient = g.createLinearGradient(0, top, 0, VIEW.height);
    voidGradient.addColorStop(0, '#0a0812');
    voidGradient.addColorStop(0.5, '#07060d');
    voidGradient.addColorStop(1, '#020205');
    g.fillStyle = voidGradient;
    g.fillRect(0, top, VIEW.width, VIEW.height - top);
    // Faint cold stars caught under the world.
    for (let i = 0; i < 56; i += 1) {
      const sx = cellNoise(i, 11) * VIEW.width;
      const sy = top + 10 + cellNoise(i, 29) * Math.max(10, VIEW.height - top - 20);
      const tw = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(game.run.clock * 1.2 + i));
      g.fillStyle = `rgba(160,225,255,${tw})`;
      g.fillRect(sx, sy, i % 7 === 0 ? 2 : 1, i % 7 === 0 ? 2 : 1);
    }
  }

  function drawBlock(id, sx, sy, x, y, time) {
    const b = BLOCKS[id];
    const n = cellNoise(x, y);
    const n2 = cellNoise(x + 7, y + 3);
    if (id === SHARD) {
      g.fillStyle = '#3c2d25';
      g.fillRect(sx, sy, TILE, TILE);
      g.fillStyle = '#5a4433';
      g.fillRect(sx + 2, sy + 2, TILE - 4, TILE - 4);
      const cx = sx + TILE / 2;
      const cy = sy + TILE / 2;
      // Shard light: a quick shimmer riding on the same slow breath the Mirror Line seam wears, so
      // the two glows swell together instead of fighting for the eye.
      const shimmer = 0.5 + 0.5 * Math.sin(time * 2.4 + x * 0.7);
      const breath = 0.5 + 0.5 * Math.sin(time * 0.85 - Math.PI / 2);
      const pulse = 0.64 + 0.22 * shimmer + 0.14 * breath;
      g.save();
      g.globalCompositeOperation = 'lighter';
      const glow = g.createRadialGradient(cx, cy, 1, cx, cy, TILE * 1.4);
      glow.addColorStop(0, `rgba(255,236,168,${0.55 * pulse})`);
      glow.addColorStop(0.45, `rgba(255,190,80,${0.22 * pulse})`);
      glow.addColorStop(1, 'rgba(255,170,60,0)');
      g.fillStyle = glow;
      g.fillRect(cx - TILE * 1.5, cy - TILE * 1.5, TILE * 3, TILE * 3);
      g.translate(cx, cy);
      g.rotate(time * 0.7 + x);
      g.fillStyle = '#ffd166';
      g.beginPath();
      g.moveTo(0, -11);
      g.lineTo(8, 0);
      g.lineTo(0, 11);
      g.lineTo(-8, 0);
      g.closePath();
      g.fill();
      g.fillStyle = '#fff6c8';
      g.beginPath();
      g.moveTo(0, -6);
      g.lineTo(4.5, 0);
      g.lineTo(0, 6);
      g.lineTo(-4.5, 0);
      g.closePath();
      g.fill();
      g.restore();
      // A gentle glint slides across the shard as the clock advances, catching the light now and then.
      const glint = Math.pow(0.5 + 0.5 * Math.sin(time * 1.6 + x * 1.3), 5);
      if (glint > 0.02) {
        g.save();
        g.globalCompositeOperation = 'lighter';
        const gx = cx - 4 + 2.5 * Math.sin(time * 0.9 + x * 0.6);
        g.strokeStyle = `rgba(255,252,232,${0.5 * glint})`;
        g.lineWidth = 1.3;
        g.beginPath();
        g.moveTo(gx, cy - 10);
        g.lineTo(gx + 5, cy + 1);
        g.stroke();
        g.fillStyle = `rgba(255,255,242,${0.55 * glint})`;
        g.beginPath();
        g.arc(gx + 1.5, cy - 4, 1.2 + glint * 1.2, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
      return;
    }
    g.fillStyle = b.color;
    g.fillRect(sx, sy, TILE, TILE);
    if (b.art === 'grass') {
      g.fillStyle = '#805838';
      g.fillRect(sx, sy + 8, TILE, TILE - 8);
      g.fillStyle = b.color;
      g.fillRect(sx, sy, TILE, 8);
      g.fillStyle = b.edge;
      g.fillRect(sx, sy, TILE, 3);
      for (let i = 0; i < 3; i += 1) {
        const bx = sx + 4 + ((n * 17 + i * 9) % 24);
        g.fillStyle = b.detail;
        g.fillRect(bx, sy + 4, 2, 5 + ((n2 * 5) | 0));
      }
    } else if (b.art === 'dirt') {
      g.fillStyle = b.edge;
      g.fillRect(sx, sy, TILE, 2);
      for (let i = 0; i < 4; i += 1) {
        const ox = (n * 29 + i * 7) % 27;
        const oy = (n2 * 31 + i * 11) % 27;
        g.fillStyle = i % 2 ? b.detail : 'rgba(255,235,200,0.12)';
        g.fillRect(sx + 2 + ox, sy + 3 + oy, 3, 2);
      }
    } else if (b.art === 'stone') {
      g.fillStyle = b.edge;
      g.fillRect(sx, sy, TILE, 2);
      g.fillStyle = b.detail;
      g.fillRect(sx + 4 + ((n * 18) | 0), sy + 8 + ((n2 * 12) | 0), 8, 2);
      g.fillRect(sx + 16 + ((n2 * 10) | 0), sy + 20 + ((n * 7) | 0), 6, 2);
      g.fillStyle = 'rgba(255,255,255,0.07)';
      g.fillRect(sx + 3, sy + 5, 5, 2);
    } else if (b.art === 'wood') {
      g.fillStyle = b.detail;
      g.fillRect(sx + 5, sy, 3, TILE);
      g.fillRect(sx + 18, sy, 2, TILE);
      g.fillStyle = b.edge;
      g.fillRect(sx + 11 + ((n * 5) | 0), sy, 2, TILE);
      g.fillStyle = 'rgba(70,40,18,0.5)';
      g.fillRect(sx + 8, sy + 6 + ((n2 * 9) | 0), 6, 2);
    } else if (b.art === 'leaves') {
      for (let i = 0; i < 5; i += 1) {
        const ox = (n * 23 + i * 6) % 25;
        const oy = (n2 * 27 + i * 8) % 25;
        g.fillStyle = i % 2 ? b.edge : b.detail;
        g.fillRect(sx + 2 + ox, sy + 2 + oy, 6, 5);
      }
      g.fillStyle = 'rgba(255,255,255,0.08)';
      g.fillRect(sx + 3, sy + 3, 5, 3);
    } else if (b.art === 'sand') {
      for (let i = 0; i < 6; i += 1) {
        const ox = (n * 31 + i * 5) % 29;
        const oy = (n2 * 29 + i * 7) % 29;
        g.fillStyle = i % 2 ? b.detail : b.edge;
        g.fillRect(sx + 2 + ox, sy + 2 + oy, 2, 2);
      }
    }
    // A soft bevel keeps the block grid legible without a hard outline.
    g.fillStyle = 'rgba(255,255,255,0.06)';
    g.fillRect(sx, sy, TILE, 1);
    g.fillStyle = 'rgba(0,0,0,0.16)';
    g.fillRect(sx, sy + TILE - 1, TILE, 1);
    g.fillRect(sx + TILE - 1, sy, 1, TILE);
  }

  function drawTiles(game) {
    const { camera, world } = game;
    const x0 = Math.max(0, Math.floor(camera.x / TILE));
    const x1 = Math.min(world.width - 1, Math.ceil((camera.x + VIEW.width) / TILE));
    const y0 = Math.max(0, Math.floor(camera.y / TILE));
    const y1 = Math.min(world.height - 1, Math.ceil((camera.y + VIEW.height) / TILE));
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const id = world.get(x, y);
        if (id === AIR) continue;
        drawBlock(id, Math.round(x * TILE - camera.x), Math.round(y * TILE - camera.y), x, y, game.run.clock);
      }
    }
  }

  function drawParticles(game) {
    const { camera, particles } = game;
    for (const p of particles.list) {
      const a = Math.max(0, Math.min(1, (p.life / Math.max(0.2, p.max)) * 1.5));
      g.globalAlpha = a;
      g.fillStyle = p.color;
      const px = p.x * TILE - camera.x;
      const py = p.y * TILE - camera.y;
      if (p.kind === 'mote') {
        g.beginPath();
        g.arc(px, py, p.size / 1.4, 0, Math.PI * 2);
        g.fill();
      } else {
        g.fillRect(px - p.size / 2, py - p.size / 2, p.size, p.size);
      }
    }
    g.globalAlpha = 1;
  }

  function walkerBox(game) {
    const b = game.player.body;
    return {
      x: b.x * TILE - game.camera.x,
      y: b.y * TILE - game.camera.y,
      w: PLAYER.width * TILE,
      h: PLAYER.height * TILE,
    };
  }

  function drawGhost(game) {
    const box = walkerBox(game);
    const gx = (WORLD.half * 2 * TILE - game.camera.x) - (box.x + box.w);
    g.save();
    g.globalAlpha = 0.2;
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = MIRROR_COLOR;
    g.beginPath();
    g.roundRect(gx + 3, box.y + 5, box.w - 6, box.h - 6, 6);
    g.fill();
    g.fillStyle = '#fff6c8';
    g.beginPath();
    g.arc(gx + box.w / 2, box.y + 13, 6, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  function drawWalker(game) {
    const box = walkerBox(game);
    const b = game.player.body;
    const { x, y, w, h } = box;
    const stride = b.onGround ? Math.sin(b.walk) * 3 : 2;
    // Shadow.
    g.fillStyle = 'rgba(10,8,18,0.28)';
    g.beginPath();
    g.ellipse(x + w / 2, y + h + 2, w * 0.62, 4, 0, 0, Math.PI * 2);
    g.fill();
    // Boots.
    g.fillStyle = '#23313f';
    g.fillRect(x + 3 + (stride > 0 ? 1 : 0), y + h - 10, 7, 10);
    g.fillRect(x + w - 10 - (stride < 0 ? 1 : 0), y + h - 10, 7, 10);
    // Cloak.
    const bodyGrad = g.createLinearGradient(x, y + 12, x, y + h);
    bodyGrad.addColorStop(0, '#4aa7a0');
    bodyGrad.addColorStop(1, '#236d70');
    g.fillStyle = bodyGrad;
    g.beginPath();
    g.roundRect(x + 3, y + 14, w - 6, h - 20, 5);
    g.fill();
    // Gold sash, trailing to the back.
    g.fillStyle = '#f0c45c';
    g.fillRect(x + 4, y + 28, w - 8, 3);
    g.fillStyle = 'rgba(240,196,92,0.75)';
    g.fillRect(x + (b.facing > 0 ? 1 : w - 8), y + 30, 7, 9);
    // Head and hood.
    g.fillStyle = '#e9c7a2';
    g.beginPath();
    g.arc(x + w / 2, y + 10, 9, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#2a6c70';
    g.beginPath();
    g.arc(x + w / 2, y + 7, 9.5, Math.PI, Math.PI * 2);
    g.fill();
    g.fillStyle = '#1d2430';
    g.fillRect(x + w / 2 + b.facing * 2 - 2, y + 9, 3, 3);
    // A little shard-lit visor glint.
    g.fillStyle = 'rgba(255,231,150,0.85)';
    g.fillRect(x + w / 2 + b.facing * 2 - 3, y + 8, 1, 1);
  }

  function drawAim(game, mouse) {
    const cell = game.cellAt(mouse.x, mouse.y);
    if (!game.player.reaches(cell.x, cell.y)) return;
    const sx = cell.x * TILE - game.camera.x;
    const sy = cell.y * TILE - game.camera.y;
    g.strokeStyle = 'rgba(255,255,255,0.9)';
    g.lineWidth = 2;
    g.strokeRect(sx + 1.5, sy + 1.5, TILE - 3, TILE - 3);
    const mx = game.world.mirrorX(cell.x) * TILE - game.camera.x;
    g.save();
    g.strokeStyle = 'rgba(143,244,255,0.7)';
    g.setLineDash([5, 5]);
    g.strokeRect(mx + 1.5, sy + 1.5, TILE - 3, TILE - 3);
    g.restore();
    // The twin link: a thin thread across the seam.
    g.save();
    g.globalAlpha = 0.22;
    g.strokeStyle = MIRROR_COLOR;
    g.beginPath();
    g.moveTo(sx + TILE / 2, sy + TILE / 2);
    g.lineTo(mx + TILE / 2, sy + TILE / 2);
    g.stroke();
    g.restore();
  }

  function drawVignette(game) {
    const b = game.player.body;
    if (b.y < WORLD.floor - 7) return;
    const depth = Math.min(1, (b.y - (WORLD.floor - 7)) / 7);
    const grad = g.createRadialGradient(VIEW.width / 2, VIEW.height / 2, 120, VIEW.width / 2, VIEW.height / 2, 780);
    grad.addColorStop(0, 'rgba(5,3,10,0)');
    grad.addColorStop(1, `rgba(5,3,10,${0.55 * depth})`);
    g.fillStyle = grad;
    g.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  /**
   * Lay a slow breath of light over the Mirror Line's seam. The line itself keeps its quick shimmer;
   * this soft halo swells and settles on the game clock, so the seam glows brighter and gentler in turn.
   */
  function drawMirrorBreath(game, time) {
    const x = WORLD.half * TILE - game.camera.x;
    if (x < -110 || x > VIEW.width + 110) return;
    const slow = 0.5 + 0.5 * Math.sin(time * 0.85 - Math.PI / 2);
    const breath = slow * slow * (3 - 2 * slow);
    g.save();
    g.globalCompositeOperation = 'lighter';
    const halo = g.createLinearGradient(x - 110, 0, x + 110, 0);
    const a = 0.05 + 0.11 * breath;
    halo.addColorStop(0, 'rgba(143,244,255,0)');
    halo.addColorStop(0.34, `rgba(143,244,255,${a * 0.55})`);
    halo.addColorStop(0.5, `rgba(255,240,190,${a})`);
    halo.addColorStop(0.66, `rgba(143,244,255,${a * 0.55})`);
    halo.addColorStop(1, 'rgba(143,244,255,0)');
    g.fillStyle = halo;
    g.fillRect(x - 110, 0, 220, VIEW.height);
    // A narrow core re-light that follows the same breath, keeping the seam's centre brightest.
    const core = g.createLinearGradient(x - 9, 0, x + 9, 0);
    core.addColorStop(0, 'rgba(255,255,255,0)');
    core.addColorStop(0.5, `rgba(255,252,238,${0.1 + 0.24 * breath})`);
    core.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = core;
    g.fillRect(x - 9, 0, 18, VIEW.height);
    g.restore();
  }

  /** Paint the whole frame for `game` in its mode, `mouse` the aim and `best` the best time kept. */
  function draw(game, mouse, best) {
    drawBackdrop(g, game, game.run.clock);
    drawUnderground(game);
    drawAbyss(game);
    drawTiles(game);
    drawMirrorLine(g, game, game.run.clock);
    drawMirrorBreath(game, game.run.clock);
    if (game.run.mode !== MODE_TITLE) {
      drawGhost(game);
      drawWalker(game);
    }
    drawParticles(game);
    if (game.run.mode === MODE_PLAY) {
      drawAim(game, mouse);
      drawVignette(game);
    }
    drawHudFrame(g, game, best);
  }

  return { draw };
}
