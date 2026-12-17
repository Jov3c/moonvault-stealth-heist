// Guard and camera brains for Moonvault. A guard patrols a readable route,
// pauses to look around at each corner, grows suspicious when the detection
// meter stirs, walks over to investigate pebbles and glimpses, and only then
// raises the alarm and gives chase. Breaking line of sight lets the meter
// drain, so a near miss is recoverable — the heart of the game.

import { angleLerp, angleDiff, dist, hasLineOfSight, lightAt, pointInRect } from './vision.js';

export const GUARD = {
  range: 235, halfAngle: 0.62, radius: 15,
  chaseSpeed: 168, investigateSpeed: 96, turnRate: 2.6,
};
export const CAMERA = { range: 250, halfAngle: 0.5 };

// Three guard archetypes, readable at a glance by silhouette and colour:
// patrol (navy, standard), elite (crimson cape and plume, longer sight,
// faster to certainty, shrugs off distant pebbles), lantern keeper (carries
// a moving pool of lamplight that exposes you even outside the cone's core).
export const ARCHETYPES = {
  patrol: { range: 235, halfAngle: 0.62, noticeMul: 1, hearMul: 1 },
  elite: { range: 292, halfAngle: 0.58, noticeMul: 1.35, hearMul: 0.45 },
  lantern: { range: 225, halfAngle: 0.66, noticeMul: 1.05, hearMul: 1, lampRadius: 128 },
};

export function makeGuard(spec, index) {
  const [x, y] = spec.path[0];
  const [nx, ny] = spec.path[1] ?? spec.path[0];
  return {
    index, x, y, home: spec.path.map(([px, py]) => ({ x: px, y: py })),
    wp: 1 % spec.path.length, speed: spec.speed,
    facing: Math.atan2(ny - y, nx - x),
    state: 'patrol', meter: 0, wait: 0, lookPhase: index * 1.7,
    target: null, lastSeen: null, loseTimer: 0, stepTimer: Math.random() * 0.4,
    seenNow: false, alertedOnce: false, kind: spec.kind ?? 'patrol',
  };
}

export function makeCamera(spec, index) {
  return { ...spec, index, angle: spec.base, meter: 0, seenNow: false, phase: index * 2.1 };
}

// How fast a watcher notices the player right now, 0..~1.4 per second.
// Distance, lamplight, crouching, sprinting and hiding in a hedge all count.
export function noticeRate(watcher, player, level, blockers, range, halfAngle, facing, extraLamps = []) {
  if (player.inSmoke) return 0; // inside a smoke cloud, no meter can build
  const d = dist(watcher.x, watcher.y, player.x, player.y);
  if (d > range) return 0;
  const toPlayer = Math.atan2(player.y - watcher.y, player.x - watcher.x);
  const inCone = angleDiff(toPlayer, facing) < halfAngle;
  const peripheral = d < 52; // guards feel you brush past behind them
  if (!inCone && !peripheral) return 0;
  if (!hasLineOfSight(watcher.x, watcher.y, player.x, player.y, blockers)) return 0;
  if (player.hidden && d > 70) return 0; // deep in a hedge, effectively invisible
  let rate = 1.25 - 0.85 * (d / range);
  rate *= 0.45 + 0.9 * lightAt(player.x, player.y, [...level.lamps, ...extraLamps]);
  if (player.crouching) rate *= 0.5;
  if (player.sprinting) rate *= 1.45;
  if (player.moving && !player.crouching) rate *= 1.15;
  if (peripheral && !inCone) rate *= 0.8;
  return Math.max(0, rate);
}

function moveToward(g, tx, ty, speed, dt, solids, turn = GUARD.turnRate) {
  const dx = tx - g.x, dy = ty - g.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) return true;
  const want = Math.atan2(dy, dx);
  g.facing = angleLerp(g.facing, want, Math.min(1, turn * dt));
  const step = Math.min(d, speed * dt);
  const nx = g.x + Math.cos(want) * step;
  const ny = g.y + Math.sin(want) * step;
  // Slide along solids instead of sticking to them.
  if (!collides(nx, g.y, GUARD.radius, solids)) g.x = nx;
  if (!collides(g.x, ny, GUARD.radius, solids)) g.y = ny;
  return d < 14;
}

export function collides(x, y, r, solids) {
  for (const s of solids) {
    const cx = Math.max(s.x, Math.min(x, s.x + s.w));
    const cy = Math.max(s.y, Math.min(y, s.y + s.h));
    if ((x - cx) ** 2 + (y - cy) ** 2 < r * r) return true;
  }
  return false;
}

export function hearNoise(g, x, y, radius, events) {
  if (g.state === 'chase') return;
  if (dist(g.x, g.y, x, y) > radius * ARCHETYPES[g.kind].hearMul) return;
  g.state = 'investigate';
  g.target = { x, y };
  g.wait = 0;
  events.push({ type: 'suspicious', guard: g });
}

// One simulation step for a guard. events collects things the shell reacts to
// (alarm raised, player caught, footsteps for the sound bank).
export function stepGuard(g, dt, ctx, events) {
  const { player, level, blockers, solids, time } = ctx;
  const arch = ARCHETYPES[g.kind];
  const patrolMul = ctx.escalation?.patrolMul ?? 1;
  const rate = noticeRate(g, player, level, blockers, arch.range, arch.halfAngle, g.facing, ctx.lanternLamps ?? []) * arch.noticeMul;
  g.seenNow = rate > 0;
  if (rate > 0) {
    g.meter = Math.min(1, g.meter + rate * dt);
    g.lastSeen = { x: player.x, y: player.y };
    g.loseTimer = 0;
  } else {
    g.meter = Math.max(0, g.meter - dt * (g.state === 'chase' ? 0.06 : 0.16));
    g.loseTimer += dt;
  }

  if (g.meter >= 1 && g.state !== 'chase') {
    g.state = 'chase';
    if (!g.alertedOnce) { g.alertedOnce = true; events.push({ type: 'alarm', guard: g }); }
    else events.push({ type: 'spotted', guard: g });
  } else if (g.meter > 0.42 && g.state === 'patrol' && g.lastSeen) {
    g.state = 'investigate';
    g.target = { ...g.lastSeen };
    events.push({ type: 'suspicious', guard: g });
  }

  const before = { x: g.x, y: g.y };
  if (g.state === 'patrol') {
    if (g.wait > 0) {
      g.wait -= dt;
      // Look left, then right, at each corner of the route.
      const base = Math.atan2(g.home[g.wp].y - g.y, g.home[g.wp].x - g.x);
      g.facing = angleLerp(g.facing, base + Math.sin(time * 1.4 + g.lookPhase) * 0.7, Math.min(1, 3 * dt));
    } else {
      const wp = g.home[g.wp];
      if (moveToward(g, wp.x, wp.y, g.speed * patrolMul, dt, solids)) {
        g.wp = (g.wp + 1) % g.home.length;
        g.wait = 1.1;
      }
    }
  } else if (g.state === 'investigate') {
    if (g.target && moveToward(g, g.target.x, g.target.y, GUARD.investigateSpeed * patrolMul, dt, solids)) {
      g.wait += dt;
      g.facing = angleLerp(g.facing, g.facing + Math.sin(time * 2.2 + g.lookPhase) * 0.04, 0.5);
      if (g.wait > 1.6 * (ctx.escalation?.investigateMul ?? 1) && g.meter < 0.25) {
        g.state = 'return'; g.wait = 0;
      }
    }
  } else if (g.state === 'chase') {
    const goal = rate > 0 ? player : (g.lastSeen ?? player);
    moveToward(g, goal.x, goal.y, GUARD.chaseSpeed, dt, solids, 4.2);
    if (g.loseTimer > 3.2) {
      g.state = 'investigate';
      g.target = g.lastSeen ? { ...g.lastSeen } : null;
      g.meter = 0.55; g.wait = 0;
    }
    if (dist(g.x, g.y, player.x, player.y) < GUARD.radius + 14) {
      events.push({ type: 'caught', guard: g });
    }
  } else if (g.state === 'return') {
    // Head back to the nearest route corner and resume the patrol.
    let best = g.home[0], bestD = Infinity;
    for (const p of g.home) { const d = dist(g.x, g.y, p.x, p.y); if (d < bestD) { bestD = d; best = p; } }
    if (moveToward(g, best.x, best.y, GUARD.investigateSpeed, dt, solids)) {
      g.wp = (g.home.indexOf(best) + 1) % g.home.length;
      g.state = 'patrol'; g.wait = 0.4;
    }
  }

  // Footsteps: the shell turns these into panned audio.
  const moved = dist(before.x, before.y, g.x, g.y);
  if (moved > 0.1) {
    g.stepTimer -= dt * (g.state === 'chase' ? 1.7 : 1);
    if (g.stepTimer <= 0) { g.stepTimer = 0.42; events.push({ type: 'footstep', guard: g }); }
  }
}

export function stepCamera(cam, dt, ctx, events) {
  const { player, level, blockers, time, disabled } = ctx;
  cam.angle = cam.base + Math.sin(time * cam.speed + cam.phase) * cam.sweep;
  if (disabled) { cam.seenNow = false; cam.meter = Math.max(0, cam.meter - dt * 0.5); return; }
  const rate = noticeRate(cam, player, level, blockers, CAMERA.range, CAMERA.halfAngle, cam.angle);
  cam.seenNow = rate > 0;
  if (rate > 0) cam.meter = Math.min(1, cam.meter + rate * 0.8 * dt);
  else cam.meter = Math.max(0, cam.meter - dt * 0.2);
  if (cam.meter >= 1) {
    cam.meter = 0.45;
    events.push({ type: 'cameraAlarm', camera: cam });
  }
}

export function playerHiddenIn(player, soft) {
  return soft.some((r) => pointInRect(player.x, player.y, r, -6));
}
