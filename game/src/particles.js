// Mining sparks and shard light: tiny block-coloured chips with gravity, plus soft gold motes for
// a collected Sun Shard. Both the aimed block and its twin burst at the same moment.

export function createParticles() {
  const list = [];

  function push(x, y, color, kind) {
    list.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 3.6,
      vy: -Math.random() * 3.2 - 0.4,
      life: kind === 'mote' ? 1.1 + Math.random() * 0.6 : 0.45 + Math.random() * 0.35,
      max: 1.2,
      size: kind === 'mote' ? 2 + Math.random() * 3 : 2 + Math.random() * 3,
      color,
      kind,
    });
  }

  /** Chips from one mined or placed cell, in tile coordinates. */
  function burst(x, y, colors, count = 9) {
    for (let i = 0; i < count; i += 1) {
      push(x + 0.25 + Math.random() * 0.5, y + 0.25 + Math.random() * 0.5, colors[i % colors.length], 'chip');
    }
  }

  /** A slower, brighter ring of gold for a shard pair. */
  function shard(x, y, count = 22) {
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2;
      list.push({
        x: x + 0.5,
        y: y + 0.5,
        vx: Math.cos(angle) * (1 + Math.random() * 2.2),
        vy: Math.sin(angle) * (1 + Math.random() * 2.2) - 0.6,
        life: 1.3 + Math.random() * 0.5,
        max: 1.8,
        size: 2 + Math.random() * 3,
        color: i % 3 === 0 ? '#fff6c8' : '#ffd166',
        kind: 'mote',
      });
    }
  }

  function update(dt) {
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const p = list[i];
      p.life -= dt;
      if (p.life <= 0) {
        list.splice(i, 1);
        continue;
      }
      p.vy += (p.kind === 'mote' ? 1.4 : 17) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 1 - dt * 1.6;
      if (p.kind === 'chip') p.vy = Math.min(p.vy, 12);
    }
  }

  function clear() {
    list.length = 0;
  }

  return { list, burst, shard, update, clear };
}
