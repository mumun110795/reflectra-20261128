// The day sky, the mirrored parallax hills and the shimmering Mirror Line. The hills are built from
// cosine ridges around the world's centre, so their skyline is a reflection too.
import { TILE, VIEW, WORLD, MIRROR_COLOR, MIRROR_WARM } from './config.js';

const CENTER = WORLD.half;

/** A symmetric ridge: cosines centred on the mirror line, so both halves match exactly. */
function ridge(wx, amp, period) {
  const d = wx - CENTER;
  return (
    Math.cos((d / period) * Math.PI * 2) * amp +
    Math.cos((d / (period * 0.43)) * Math.PI * 2) * amp * 0.34 +
    Math.cos((d / (period * 0.19)) * Math.PI * 2) * amp * 0.12
  );
}

function drawSky(g, game) {
  const sky = g.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, '#5fb9ef');
  sky.addColorStop(0.5, '#a9e2fb');
  sky.addColorStop(1, '#e9f8ff');
  g.fillStyle = sky;
  g.fillRect(0, 0, VIEW.width, VIEW.height);

  // A low warm sun, softly doubled by the mirror haze.
  const sunX = VIEW.width * 0.78 - game.camera.x * 0.02;
  const sunY = 118 - game.camera.y * 0.04;
  const glow = g.createRadialGradient(sunX, sunY, 6, sunX, sunY, 170);
  glow.addColorStop(0, 'rgba(255,247,205,0.95)');
  glow.addColorStop(0.18, 'rgba(255,231,150,0.55)');
  glow.addColorStop(1, 'rgba(255,220,140,0)');
  g.fillStyle = glow;
  g.fillRect(sunX - 180, sunY - 180, 360, 360);
  g.fillStyle = '#fff8d8';
  g.beginPath();
  g.arc(sunX, sunY, 34, 0, Math.PI * 2);
  g.fill();

  // Soft, mirrored cloud banks.
  const cloudY = 120 - game.camera.y * 0.06;
  const cloudShift = game.camera.x * 0.12;
  g.fillStyle = 'rgba(255,255,255,0.5)';
  for (const off of [13, 27, 41]) {
    for (const side of [-1, 1]) {
      const x = VIEW.width / 2 + side * (off * TILE - cloudShift);
      const y = cloudY + (off % 3) * 34;
      for (const [dx, dy, rx] of [[0, 0, 74], [48, -10, 50], [-46, 6, 44], [20, 12, 38]]) {
        g.beginPath();
        g.ellipse(x + dx, y + dy, rx, 20, 0, 0, Math.PI * 2);
        g.fill();
      }
    }
  }
}

function drawHills(g, game, time) {
  const surfaceY = WORLD.surface * TILE - game.camera.y;
  const layers = [
    { parallax: 0.24, base: surfaceY + 118, amp: 56, period: 44, top: '#9ac9c8', bottom: '#79afa9' },
    { parallax: 0.42, base: surfaceY + 176, amp: 84, period: 30, top: '#6aa38d', bottom: '#4c846e' },
    { parallax: 0.62, base: surfaceY + 240, amp: 112, period: 21, top: '#4d8062', bottom: '#33613f' },
  ];
  for (const layer of layers) {
    g.beginPath();
    g.moveTo(0, VIEW.height);
    for (let sx = 0; sx <= VIEW.width + 8; sx += 8) {
      const wx = (sx + game.camera.x * layer.parallax) / TILE;
      const y = layer.base - ridge(wx, layer.amp, layer.period) - Math.sin(wx * 0.21 + time * 0.06) * 4;
      g.lineTo(sx, y);
    }
    g.lineTo(VIEW.width, VIEW.height);
    g.closePath();
    const fill = g.createLinearGradient(0, layer.base - layer.amp, 0, layer.base + 120);
    fill.addColorStop(0, layer.top);
    fill.addColorStop(1, layer.bottom);
    g.fillStyle = fill;
    g.fill();
  }
}

/** Paint the sky and every hill layer behind the world. */
export function drawBackdrop(g, game, time) {
  drawSky(g, game);
  drawHills(g, game, time);
}

/** Paint the glowing vertical seam that every block reflects in. */
export function drawMirrorLine(g, game, time) {
  const x = WORLD.half * TILE - game.camera.x;
  if (x < -90 || x > VIEW.width + 90) return;
  const pulse = 0.72 + Math.sin(time * 1.7) * 0.12;
  g.save();
  g.globalCompositeOperation = 'lighter';

  const wide = g.createLinearGradient(x - 72, 0, x + 72, 0);
  wide.addColorStop(0, 'rgba(143,244,255,0)');
  wide.addColorStop(0.36, `rgba(143,244,255,${0.1 * pulse})`);
  wide.addColorStop(0.5, `rgba(255,240,190,${0.2 * pulse})`);
  wide.addColorStop(0.64, `rgba(143,244,255,${0.1 * pulse})`);
  wide.addColorStop(1, 'rgba(143,244,255,0)');
  g.fillStyle = wide;
  g.fillRect(x - 72, 0, 144, VIEW.height);

  const core = g.createLinearGradient(x - 5, 0, x + 5, 0);
  core.addColorStop(0, 'rgba(143,244,255,0)');
  core.addColorStop(0.5, `rgba(255,255,255,${0.9 * pulse})`);
  core.addColorStop(1, 'rgba(143,244,255,0)');
  g.fillStyle = core;
  g.fillRect(x - 5, 0, 10, VIEW.height);

  // Rising bands of light travel up the seam.
  for (let y = 0; y < VIEW.height; y += 26) {
    const a = 0.1 + 0.16 * (0.5 + 0.5 * Math.sin(time * 2.2 + y * 0.031));
    g.fillStyle = `rgba(255,246,200,${a})`;
    g.fillRect(x - 1.5, y, 3, 12);
  }

  // Bright motes drift up the line, both halves of the same light.
  for (let i = 0; i < 14; i += 1) {
    const drift = (time * (16 + (i % 4) * 9) + i * 63) % (VIEW.height + 80);
    const py = VIEW.height + 30 - drift;
    const px = x + Math.sin(time * 1.3 + i * 1.9) * (8 + (i % 3) * 7);
    const rr = 1.4 + (i % 3);
    g.fillStyle = i % 4 === 0 ? MIRROR_WARM : MIRROR_COLOR;
    g.globalAlpha = 0.35 + 0.35 * (0.5 + 0.5 * Math.sin(time * 2 + i));
    g.beginPath();
    g.arc(px, py, rr, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}
