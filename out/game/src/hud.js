// The HUD and the four screens: title, pause, win and the abyss. Everything is drawn in the game's
// own palette: deep night panels, Sun Shard gold and Mirror Line cyan.
import { BLOCKS, HOTBAR, MIRROR_COLOR, MIRROR_WARM, SHARDS, VIEW } from './config.js';
import { MODE_LOST, MODE_PAUSED, MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';

const UI = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const DISPLAY = 'Georgia, "Times New Roman", serif';

function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function panel(g, x, y, w, h, fill = 'rgba(8,13,25,0.6)') {
  g.fillStyle = fill;
  g.beginPath();
  g.roundRect(x, y, w, h, 9);
  g.fill();
  g.strokeStyle = 'rgba(143,244,255,0.22)';
  g.lineWidth = 1;
  g.beginPath();
  g.roundRect(x + 0.5, y + 0.5, w - 1, h - 1, 9);
  g.stroke();
}

function diamond(g, cx, cy, r, filled) {
  g.beginPath();
  g.moveTo(cx, cy - r);
  g.lineTo(cx + r * 0.74, cy);
  g.lineTo(cx, cy + r);
  g.lineTo(cx - r * 0.74, cy);
  g.closePath();
  if (filled) {
    const grad = g.createLinearGradient(cx, cy - r, cx, cy + r);
    grad.addColorStop(0, '#fff6c8');
    grad.addColorStop(1, '#f0a93f');
    g.fillStyle = grad;
    g.fill();
    g.strokeStyle = 'rgba(255,246,200,0.9)';
  } else {
    g.fillStyle = 'rgba(20,28,44,0.7)';
    g.fill();
    g.strokeStyle = 'rgba(143,244,255,0.3)';
  }
  g.lineWidth = 1.2;
  g.stroke();
}

function swatch(g, id, x, y, size) {
  const b = BLOCKS[id];
  g.fillStyle = b.art === 'grass' ? '#805838' : b.color;
  g.fillRect(x, y, size, size);
  if (b.art === 'grass') {
    g.fillStyle = b.color;
    g.fillRect(x, y, size, size * 0.28);
  }
  g.fillStyle = b.edge;
  g.fillRect(x, y, size, 2);
  for (let i = 0; i < 3; i += 1) {
    g.fillStyle = b.detail;
    g.fillRect(x + 4 + i * 7, y + 8 + ((i * 5) % 11), 4, 3);
  }
  g.strokeStyle = 'rgba(0,0,0,0.3)';
  g.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);
}

function drawHud(g, game) {
  const { run } = game;
  // Sun Shards.
  panel(g, 22, 18, 326, 74);
  g.fillStyle = '#bfe9ef';
  g.font = `700 11px ${UI}`;
  g.textAlign = 'left';
  g.letterSpacing = '3px';
  g.fillText('SUN SHARDS', 40, 42);
  g.letterSpacing = '0px';
  for (let i = 0; i < SHARDS; i += 1) diamond(g, 48 + i * 24, 68, 8.5, i < run.shards);
  g.fillStyle = '#fff3bd';
  g.font = `700 20px ${UI}`;
  g.textAlign = 'right';
  g.fillText(`${run.shards} / ${SHARDS}`, 326, 76);

  // Clock.
  panel(g, VIEW.width - 224, 18, 202, 74);
  g.fillStyle = '#bfe9ef';
  g.font = `700 11px ${UI}`;
  g.textAlign = 'left';
  g.letterSpacing = '3px';
  g.fillText('TIME', VIEW.width - 206, 42);
  g.letterSpacing = '0px';
  g.fillStyle = '#ffffff';
  g.font = `700 27px ${UI}`;
  g.fillText(formatTime(run.time), VIEW.width - 206, 76);

  // Mirror line marker, centred at the top.
  const cx = VIEW.width / 2;
  g.save();
  g.globalAlpha = 0.75;
  g.strokeStyle = MIRROR_COLOR;
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(cx - 74, 34);
  g.lineTo(cx - 14, 34);
  g.moveTo(cx + 14, 34);
  g.lineTo(cx + 74, 34);
  g.stroke();
  g.fillStyle = MIRROR_COLOR;
  g.font = `700 10px ${UI}`;
  g.textAlign = 'center';
  g.letterSpacing = '3px';
  g.fillText('MIRROR LINE', cx, 38);
  g.letterSpacing = '0px';
  diamond(g, cx, 52, 5, false);
  g.restore();

  // Hotbar.
  const slot = 58;
  const gap = 9;
  const total = HOTBAR.length * slot + (HOTBAR.length - 1) * gap;
  const x0 = cx - total / 2;
  const y0 = VIEW.height - 92;
  const selected = HOTBAR[run.slot];
  g.textAlign = 'center';
  g.fillStyle = '#eafcff';
  g.font = `700 13px ${UI}`;
  g.letterSpacing = '2px';
  g.fillText(BLOCKS[selected].name.toUpperCase(), cx, y0 - 14);
  g.letterSpacing = '0px';
  HOTBAR.forEach((id, i) => {
    const x = x0 + i * (slot + gap);
    const active = i === run.slot;
    g.fillStyle = active ? 'rgba(28,40,58,0.9)' : 'rgba(8,13,25,0.62)';
    g.beginPath();
    g.roundRect(x, y0, slot, slot, 8);
    g.fill();
    g.strokeStyle = active ? MIRROR_WARM : 'rgba(143,244,255,0.22)';
    g.lineWidth = active ? 3 : 1;
    g.beginPath();
    g.roundRect(x + 0.5, y0 + 0.5, slot - 1, slot - 1, 8);
    g.stroke();
    swatch(g, id, x + 12, y0 + 10, 34);
    g.fillStyle = '#cfeef5';
    g.font = `700 11px ${UI}`;
    g.textAlign = 'left';
    g.fillText(String(i + 1), x + 6, y0 + 15);
    g.textAlign = 'right';
    g.fillStyle = run.carried[id] > 0 ? '#fff3bd' : '#8a8f9c';
    g.font = `700 12px ${UI}`;
    g.fillText(String(run.carried[id]), x + slot - 7, y0 + slot - 7);
  });

  // Controls.
  panel(g, 20, VIEW.height - 42, 632, 28, 'rgba(8,13,25,0.5)');
  g.fillStyle = 'rgba(220,244,250,0.8)';
  g.font = `12px ${UI}`;
  g.textAlign = 'left';
  g.fillText('A / D walk  ·  W or Space jump  ·  LMB mine  ·  RMB place  ·  1 - 5 choose block  ·  P pause', 34, VIEW.height - 23);

  // The twist, whispered at the other corner.
  g.textAlign = 'right';
  g.fillStyle = 'rgba(143,244,255,0.75)';
  g.font = `italic 13px ${DISPLAY}`;
  g.fillText('Every block breaks its twin.', VIEW.width - 28, VIEW.height - 22);

  if (run.message && run.messageAge < 3.2) {
    const fade = run.messageAge < 2.4 ? 1 : Math.max(0, (3.2 - run.messageAge) / 0.8);
    g.save();
    g.globalAlpha = fade;
    g.textAlign = 'center';
    g.font = `italic 21px ${DISPLAY}`;
    g.fillStyle = 'rgba(8,13,25,0.55)';
    g.beginPath();
    g.roundRect(cx - 200, 106, 400, 38, 10);
    g.fill();
    g.fillStyle = '#fff3bd';
    g.fillText(run.message, cx, 132);
    g.restore();
  }
}

function dim(g, alpha = 0.5) {
  g.fillStyle = `rgba(5,8,18,${alpha})`;
  g.fillRect(0, 0, VIEW.width, VIEW.height);
  const glow = g.createRadialGradient(VIEW.width / 2, VIEW.height / 2, 80, VIEW.width / 2, VIEW.height / 2, 760);
  glow.addColorStop(0, 'rgba(5,8,18,0)');
  glow.addColorStop(1, 'rgba(3,5,12,0.7)');
  g.fillStyle = glow;
  g.fillRect(0, 0, VIEW.width, VIEW.height);
}

function goldText(g, text, x, y, size, spacing = 0) {
  const grad = g.createLinearGradient(0, y - size * 0.7, 0, y + size * 0.45);
  grad.addColorStop(0, '#fff8d8');
  grad.addColorStop(0.45, '#ffd166');
  grad.addColorStop(1, '#e09a32');
  g.save();
  g.font = `700 ${size}px ${DISPLAY}`;
  g.textAlign = 'center';
  g.letterSpacing = `${spacing}px`;
  g.shadowColor = 'rgba(255,204,110,0.55)';
  g.shadowBlur = 26;
  g.fillStyle = grad;
  g.fillText(text, x, y);
  g.restore();
}

function divider(g, cx, y, half, color) {
  g.save();
  g.strokeStyle = color;
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(cx - half, y);
  g.lineTo(cx - 26, y);
  g.moveTo(cx + 26, y);
  g.lineTo(cx + half, y);
  g.stroke();
  g.restore();
}

function prompt(g, text, y, time, color = '#fff3bd') {
  const a = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(time * 2.4));
  g.save();
  g.globalAlpha = a;
  g.fillStyle = color;
  g.font = `700 15px ${UI}`;
  g.textAlign = 'center';
  g.letterSpacing = '3px';
  g.fillText(text, VIEW.width / 2, y);
  g.restore();
}

function drawTitle(g, game, best) {
  const time = game.run.clock;
  dim(g, 0.42);
  const cx = VIEW.width / 2;

  g.save();
  g.textAlign = 'center';
  g.fillStyle = 'rgba(206,244,255,0.85)';
  g.font = `700 13px ${UI}`;
  g.letterSpacing = '7px';
  g.fillText('A MIRRORED BLOCK TALE', cx, 140);
  g.letterSpacing = '0px';
  divider(g, cx, 160, 270, 'rgba(143,244,255,0.4)');
  g.restore();

  // Wordmark and its faint reflection in the seam.
  goldText(g, 'REFLECTRA', cx, 268, 106, 10);
  const grad = g.createLinearGradient(0, 0, 0, 200);
  grad.addColorStop(0, 'rgba(255,209,102,0.2)');
  grad.addColorStop(1, 'rgba(255,209,102,0)');
  g.save();
  g.translate(0, 2 * 268 + 34);
  g.scale(1, -1);
  g.font = `700 106px ${DISPLAY}`;
  g.textAlign = 'center';
  g.letterSpacing = '10px';
  g.fillStyle = grad;
  g.fillText('REFLECTRA', cx, 268);
  g.restore();

  g.textAlign = 'center';
  g.fillStyle = '#e9fbff';
  g.font = `italic 23px ${DISPLAY}`;
  g.fillText('Six sun shards fell through a world that repeats.', cx, 342);
  g.fillStyle = 'rgba(220,244,250,0.78)';
  g.font = `15px ${UI}`;
  g.fillText('Every block you break breaks its twin. Reunite all six pairs to bring the dawn.', cx, 372);

  panel(g, cx - 370, 404, 740, 62, 'rgba(8,13,25,0.55)');
  g.fillStyle = 'rgba(235,252,255,0.9)';
  g.font = `13px ${UI}`;
  g.fillText('A / D walk    ·    W or Space jump    ·    Left click mine    ·    Right click place', cx, 428);
  g.fillStyle = 'rgba(143,244,255,0.8)';
  g.font = `12px ${UI}`;
  g.fillText('1 - 5 choose a block    ·    P pause    ·    The seam is not a wall: it is a promise', cx, 452);

  prompt(g, 'PRESS SPACE OR CLICK TO ENTER THE MIRROR', 528, time);
  g.fillStyle = 'rgba(206,230,240,0.6)';
  g.font = `12px ${UI}`;
  g.fillText(best > 0 ? `Best dawn ${formatTime(best)}` : 'Sun shards hide in mirrored caves. The abyss keeps what falls.', cx, 566);
}

function drawPause(g, game) {
  dim(g, 0.5);
  const time = game.run.clock;
  goldText(g, 'PAUSED', VIEW.width / 2, 330, 68, 8);
  g.textAlign = 'center';
  g.fillStyle = 'rgba(220,244,250,0.85)';
  g.font = `16px ${UI}`;
  g.fillText('The mirror holds its breath.', VIEW.width / 2, 382);
  prompt(g, 'PRESS P OR SPACE TO CONTINUE', 444, time, '#bfe9ef');
}

function statsPanel(g, game) {
  const { run } = game;
  const w = 460;
  const x = VIEW.width / 2 - w / 2;
  const y = 380;
  panel(g, x, y, w, 96, 'rgba(8,13,25,0.62)');
  const cols = [
    ['TIME', formatTime(run.time)],
    ['BLOCKS MINED', String(run.dug)],
    ['BLOCKS PLACED', String(run.placed)],
  ];
  cols.forEach(([label, value], i) => {
    const cxx = x + w / 6 + (i * w) / 3;
    g.textAlign = 'center';
    g.fillStyle = 'rgba(143,244,255,0.75)';
    g.font = `700 10px ${UI}`;
    g.letterSpacing = '2px';
    g.fillText(label, cxx, y + 32);
    g.letterSpacing = '0px';
    g.fillStyle = '#fff3bd';
    g.font = `700 25px ${UI}`;
    g.fillText(value, cxx, y + 66);
  });
}

function drawWin(g, game, best) {
  const time = game.run.clock;
  dim(g, 0.58);
  const cx = VIEW.width / 2;
  const halo = g.createRadialGradient(cx, 300, 20, cx, 300, 430);
  halo.addColorStop(0, 'rgba(255,214,120,0.22)');
  halo.addColorStop(1, 'rgba(255,214,120,0)');
  g.fillStyle = halo;
  g.fillRect(0, 0, VIEW.width, VIEW.height);
  for (let i = 0; i < SHARDS; i += 1) diamond(g, cx - 85 + i * 34, 176, 12, true);
  goldText(g, 'DAWN RESTORED', cx, 274, 76, 6);
  g.textAlign = 'center';
  g.fillStyle = '#eafcff';
  g.font = `italic 24px ${DISPLAY}`;
  g.fillText('Six sun shards, six twins, one whole light.', cx, 326);
  statsPanel(g, game);
  prompt(g, 'PRESS SPACE TO WALK A NEW WORLD', 530, time);
  if (best > 0) {
    g.fillStyle = 'rgba(206,230,240,0.65)';
    g.font = `13px ${UI}`;
    g.fillText(`Best dawn ${formatTime(best)}`, cx, 570);
  }
}

function drawLost(g, game) {
  const time = game.run.clock;
  dim(g, 0.7);
  const cx = VIEW.width / 2;
  const cold = g.createRadialGradient(cx, 320, 40, cx, 320, 520);
  cold.addColorStop(0, 'rgba(60,130,170,0.18)');
  cold.addColorStop(1, 'rgba(10,20,40,0)');
  g.fillStyle = cold;
  g.fillRect(0, 0, VIEW.width, VIEW.height);
  g.save();
  g.textAlign = 'center';
  g.font = `700 60px ${DISPLAY}`;
  g.letterSpacing = '5px';
  g.shadowColor = 'rgba(120,210,255,0.5)';
  g.shadowBlur = 30;
  g.fillStyle = '#c9ecff';
  g.fillText('THE ABYSS KEPT YOU', cx, 290);
  g.restore();
  g.textAlign = 'center';
  g.fillStyle = 'rgba(210,236,250,0.8)';
  g.font = `italic 21px ${DISPLAY}`;
  g.fillText('You fell out of the mirrored world.', cx, 340);
  for (let i = 0; i < SHARDS; i += 1) diamond(g, cx - 85 + i * 34, 400, 12, i < game.run.shards);
  g.fillStyle = '#fff3bd';
  g.font = `700 20px ${UI}`;
  g.fillText(`${game.run.shards} of ${SHARDS} sun shards reunited`, cx, 440);
  prompt(g, 'PRESS SPACE TO TRY THE MIRROR AGAIN', 512, time, '#bfe9ef');
}

/** Draw the correct HUD/overlay for the game's mode. */
export function drawHudFrame(g, game, best) {
  const mode = game.run.mode;
  if (mode === MODE_TITLE) {
    drawTitle(g, game, best);
  } else if (mode === MODE_PLAY) {
    drawHud(g, game);
  } else if (mode === MODE_PAUSED) {
    drawHud(g, game);
    drawPause(g, game);
  } else if (mode === MODE_WON) {
    drawWin(g, game, best);
  } else if (mode === MODE_LOST) {
    drawLost(g, game);
  }
}
