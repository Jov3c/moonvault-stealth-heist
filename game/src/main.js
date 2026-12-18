// Moonvault: The Art of Disappearing — a cinematic top-down stealth heist.
// Slip past patrolling guards and their vision cones, steal the Moonstone,
// and reach the exit unseen. Crouch in hedges, duck under laser beams, throw
// pebbles to pull patrols out of position, and hack terminals to blind the
// cameras. Detection is a meter, not a tripwire: break line of sight and a
// near miss cools down, so every escape is earned and recoverable.
//
// Controls: WASD/arrows move · SHIFT crouch · SPACE sprint (loud) ·
// mouse aims, click throws a pebble · hold E to hack · P pause · M mute.

import { LEVELS, WORLD } from './levels.js';
import { makeGuard, makeCamera, stepGuard, stepCamera, hearNoise, collides, playerHiddenIn } from './guards.js';
import { dist, segmentHitsRect } from './vision.js';
import { render, TITLE_BUTTONS } from './render.js';
import { SoundBank } from './audio.js';
import {
  SMOKE, makeSmokeCloud, playerInSmoke, stepSmoke,
  makeCloseCallTracker, stepCloseCall, escalation, ghostGrade,
} from './tools.js';
import { ARCHETYPES } from './guards.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const sound = new SoundBank();

const PLAYER = { radius: 14, walk: 158, crouch: 82, sprint: 248, hedge: 66 };

const g = {
  mode: 'title',
  levelIndex: 0,
  level: LEVELS[0],
  player: null,
  guards: [],
  cameras: [],
  loot: [],
  time: 0,
  levelTime: 0,
  score: 0,
  totalScore: 0,
  lootCount: 0,
  detections: 0,
  worstMeter: 0,
  particles: [],
  rings: [],
  pebbleFlights: [],
  smoke: [],
  closeCalls: makeCloseCallTracker(),
  alertLabel: 'CALM',
  banner: { text: '', sub: '', t: 0 },
  hackProgress: 0,
  systemsDown: false,
  systemsDownFor: 0,
  alarmFlash: 0,
  lastResult: null,
  mouse: { x: 640, y: 360, inside: false },
  view: { scale: 1, ox: 0, oy: 0 },
  keys: new Set(),
  stepTimer: 0,
  laserCooldown: 0,
};

function announce(text, sub = '', seconds = 2.6) {
  g.banner = { text, sub, t: seconds };
  statusEl.textContent = sub ? `${text}. ${sub}` : text;
}

function burst(x, y, color, n = 16, speed = 90) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.35 + Math.random() * 0.85);
    g.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 26,
      r: 2 + Math.random() * 3.2, color, life: 0.65, maxLife: 0.65,
    });
  }
}

function loadLevel(index, mode = 'play') {
  g.levelIndex = index;
  g.level = LEVELS[index];
  g.player = {
    x: g.level.start.x, y: g.level.start.y, facing: -Math.PI / 2,
    crouching: false, sprinting: false, moving: false, hidden: false,
    hasGem: false, pebbles: 5, smoke: SMOKE.perLevel, inSmoke: false, walkPhase: 0,
  };
  g.guards = g.level.guards.map((spec, i) => makeGuard(spec, i));
  g.cameras = g.level.cameras.map((spec, i) => makeCamera(spec, i));
  g.loot = g.level.loot.map(([x, y]) => ({ x, y, taken: false }));
  g.levelTime = 0;
  g.score = 0;
  g.lootCount = 0;
  g.detections = 0;
  g.worstMeter = 0;
  g.particles = [];
  g.rings = [];
  g.pebbleFlights = [];
  g.smoke = [];
  g.closeCalls = makeCloseCallTracker();
  g.alertLabel = 'CALM';
  g.hackProgress = 0;
  g.systemsDown = false;
  g.systemsDownFor = 0;
  g.alarmFlash = 0;
  g.laserCooldown = 0;
  g.mode = mode;
  if (mode === 'play') announce(g.level.name, g.level.brief, 3.4);
}

function blockers() {
  return [...g.level.solids, ...g.level.soft];
}

function throwPebble(tx, ty) {
  const p = g.player;
  if (g.mode !== 'play' || p.pebbles <= 0) return;
  const d = dist(p.x, p.y, tx, ty);
  const maxThrow = 340;
  if (d > maxThrow) {
    tx = p.x + ((tx - p.x) / d) * maxThrow;
    ty = p.y + ((ty - p.y) / d) * maxThrow;
  }
  p.pebbles--;
  p.facing = Math.atan2(ty - p.y, tx - p.x);
  g.pebbleFlights.push({ x0: p.x, y0: p.y - 8, x1: tx, y1: ty, t: 0, dur: 0.38 + d / 1400 });
  sound.ensure();
  sound.pebbleThrow();
}

function landPebble(x, y) {
  g.rings.push({ x, y, r: 6, alpha: 0.85, grow: 190 });
  burst(x, y, '#cfd8e6', 7, 55);
  const pan = (x - g.player.x) / 640;
  sound.pebbleLand(pan);
  const events = [];
  for (const guard of g.guards) hearNoise(guard, x, y, 265, events);
  if (events.length) announce('🪨 A patrol turns toward the sound…', '', 1.5);
}

// Drop a smoke bomb at your feet: meters freeze inside the cloud, but the
// hiss pulls every nearby patrol to the spot you vanished from.
function dropSmoke() {
  const p = g.player;
  if (g.mode !== 'play' || p.smoke <= 0) return;
  p.smoke--;
  g.smoke.push(makeSmokeCloud(p.x, p.y));
  burst(p.x, p.y, '#cfd8e6', 30, 120);
  sound.ensure();
  sound.smoke?.();
  const events = [];
  for (const guard of g.guards) hearNoise(guard, p.x, p.y, SMOKE.hissRadius, events);
  announce('💨 Vanished!', 'Smoke breaks every line of sight — move, now.', 1.8);
}

function raiseAlarmAt(x, y, why) {
  g.detections++;
  g.alarmFlash = 1;
  sound.alarm();
  announce('🚨 ALARM!', why, 2.2);
  for (const guard of g.guards) {
    if (guard.state !== 'chase') {
      guard.state = 'investigate';
      guard.target = { x, y };
      guard.meter = Math.max(guard.meter, 0.6);
      guard.wait = 0;
    }
  }
}

function finishLevel() {
  const timeBonus = Math.max(-400, Math.round(420 - g.levelTime * 3));
  const ghost = g.detections === 0;
  const score = Math.max(100, 1000 + g.lootCount * 150 + (ghost ? 600 : -g.detections * 200) + timeBonus);
  const stars = ghost && g.lootCount >= g.loot.length - 1 ? 3 : score >= 1250 ? 2 : 1;
  const verdict = ghostGrade({
    detections: g.detections, loot: g.lootCount, lootTotal: g.loot.length,
    closeCalls: g.closeCalls.paid, time: g.levelTime,
  });
  g.lastResult = {
    score, ghost, stars, grade: verdict.grade, gradeTitle: verdict.title, gradeLine: verdict.line,
    loot: g.lootCount, lootTotal: g.loot.length, detections: g.detections, closeCalls: g.closeCalls.paid,
    time: g.levelTime, timeBonus,
  };
  g.totalScore += score;
  g.score = score;
  burst(g.level.exit.x, g.level.exit.y, '#5eeaa0', 42, 150);
  burst(g.player.x, g.player.y, '#9fdcff', 30, 120);
  sound.win();
  g.mode = g.levelIndex >= LEVELS.length - 1 ? 'win' : 'clear';
  statusEl.textContent = g.mode === 'win' ? 'Heist complete.' : 'Clean getaway.';
}

function caught() {
  if (g.mode !== 'play') return;
  g.mode = 'caught';
  g.alarmFlash = 1;
  burst(g.player.x, g.player.y, '#ff8a7a', 34, 130);
  sound.caught();
  statusEl.textContent = 'Caught.';
}

function stepPlayer(dt) {
  const p = g.player;
  const k = g.keys;
  let dx = (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0);
  let dy = (k.has('s') || k.has('arrowdown') ? 1 : 0) - (k.has('w') || k.has('arrowup') ? 1 : 0);
  const len = Math.hypot(dx, dy);
  p.crouching = k.has('shift');
  p.hidden = playerHiddenIn(p, g.level.soft);
  p.sprinting = k.has(' ') && !p.crouching && len > 0;
  p.moving = len > 0;
  if (len > 0) {
    dx /= len; dy /= len;
    const speed = p.hidden ? PLAYER.hedge : p.crouching ? PLAYER.crouch : p.sprinting ? PLAYER.sprint : PLAYER.walk;
    const nx = p.x + dx * speed * dt;
    const ny = p.y + dy * speed * dt;
    if (!collides(nx, p.y, PLAYER.radius, g.level.solids)) p.x = nx;
    if (!collides(p.x, ny, PLAYER.radius, g.level.solids)) p.y = ny;
    p.facing = Math.atan2(dy, dx);
    p.walkPhase += dt * (p.sprinting ? 15 : 10.5);
    g.stepTimer -= dt;
    if (g.stepTimer <= 0) {
      g.stepTimer = p.sprinting ? 0.24 : 0.38;
      sound.playerStep(p.sprinting);
      if (p.sprinting) {
        g.rings.push({ x: p.x, y: p.y, r: 8, alpha: 0.5, grow: 150 });
        const events = [];
        for (const guard of g.guards) hearNoise(guard, p.x, p.y, 150, events);
      }
    }
  }
  p.hidden = playerHiddenIn(p, g.level.soft);

  // Loot and the Moonstone.
  for (const coin of g.loot) {
    if (!coin.taken && dist(p.x, p.y, coin.x, coin.y) < 27) {
      coin.taken = true;
      g.lootCount++;
      g.score += 150;
      burst(coin.x, coin.y, '#f5c94c', 14, 80);
      sound.loot();
      announce('◆ Loot pocketed  +150', '', 1.2);
    }
  }
  if (!p.hasGem && dist(p.x, p.y, g.level.gem.x, g.level.gem.y) < 40) {
    p.hasGem = true;
    g.score += 1000;
    burst(g.level.gem.x, g.level.gem.y - 14, '#9fdcff', 46, 150);
    sound.gem();
    announce(`💎 ${g.level.gem.label} is yours!`, 'Now reach the EXIT — the way out is watched.', 3);
  }
  if (p.hasGem && dist(p.x, p.y, g.level.exit.x, g.level.exit.y) < 42) finishLevel();

  // Laser tripwires: crouch to duck under, or hack them off.
  g.laserCooldown = Math.max(0, g.laserCooldown - dt);
  if (!g.systemsDown && !p.crouching && g.laserCooldown <= 0) {
    for (const l of g.level.lasers) {
      const near = segmentHitsRect(l.x1, l.y1, l.x2, l.y2, { x: p.x - 11, y: p.y - 11, w: 22, h: 22 });
      if (near) {
        g.laserCooldown = 2.5;
        sound.laserTrip();
        raiseAlarmAt(p.x, p.y, 'You crossed a laser beam standing up. Crouch (SHIFT) to duck under.');
        break;
      }
    }
  }

  // Hacking the terminal blinds cameras and lasers for a while.
  const term = g.level.terminal;
  const nearTerm = term && dist(p.x, p.y, term.x, term.y) < 58;
  if (nearTerm && k.has('e') && !g.systemsDown) {
    g.hackProgress += dt / 1.6;
    if (Math.random() < dt * 9) sound.hackTick();
    if (g.hackProgress >= 1) {
      g.hackProgress = 0;
      g.systemsDown = true;
      g.systemsDownFor = 12;
      for (const cam of g.cameras) cam.meter = 0;
      burst(term.x, term.y, '#39d5e8', 26, 110);
      sound.hacked();
      announce('⚡ Cameras & lasers down — 12 seconds!', '', 2.2);
    }
  } else {
    g.hackProgress = Math.max(0, g.hackProgress - dt * 0.7);
  }
}

function step(dt) {
  g.time += dt;
  if (g.banner.t > 0) g.banner.t -= dt;
  g.alarmFlash = Math.max(0, g.alarmFlash - dt * 1.6);
  for (const p of g.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vx *= 0.92; p.vy = p.vy * 0.92 + 130 * dt;
    p.life -= dt;
  }
  g.particles = g.particles.filter((p) => p.life > 0);
  for (const r of g.rings) { r.r += r.grow * dt; r.alpha -= dt * 1.5; }
  g.rings = g.rings.filter((r) => r.alpha > 0);
  g.smoke = stepSmoke(g.smoke, dt);
  if (g.player) g.player.inSmoke = playerInSmoke(g.player, g.smoke);

  if (g.mode === 'title') {
    // The gallery lives behind the title: guards patrol, cameras sweep.
    const events = [];
    const ctx = { player: { ...g.player, x: -999, y: -999 }, level: g.level, blockers: blockers(), solids: g.level.solids, time: g.time };
    for (const guard of g.guards) stepGuard(guard, dt, ctx, events);
    for (const cam of g.cameras) stepCamera(cam, dt, { ...ctx, disabled: false }, events);
    return;
  }
  if (g.mode !== 'play') return;

  g.levelTime += dt;
  if (g.systemsDown) {
    g.systemsDownFor -= dt;
    if (g.systemsDownFor <= 0) {
      g.systemsDown = false;
      announce('⚡ Systems back online.', '', 1.6);
    }
  }

  stepPlayer(dt);
  if (g.mode !== 'play') return; // finished or caught inside stepPlayer

  for (const peb of g.pebbleFlights) {
    peb.t += dt / peb.dur;
    if (peb.t >= 1) landPebble(peb.x1, peb.y1);
  }
  g.pebbleFlights = g.pebbleFlights.filter((p) => p.t < 1);

  const events = [];
  const esc = escalation(g.detections);
  g.alertLabel = esc.label;
  const lanternLamps = g.guards
    .filter((gd) => gd.kind === 'lantern')
    .map((gd) => ({ x: gd.x, y: gd.y, r: ARCHETYPES.lantern.lampRadius }));
  const ctx = {
    player: g.player, level: g.level, blockers: blockers(), solids: g.level.solids,
    time: g.time, escalation: esc, lanternLamps,
  };
  for (const guard of g.guards) stepGuard(guard, dt, ctx, events);
  for (const cam of g.cameras) stepCamera(cam, dt, { ...ctx, disabled: g.systemsDown }, events);

  for (const ev of events) {
    if (ev.type === 'footstep') {
      const d = dist(ev.guard.x, ev.guard.y, g.player.x, g.player.y);
      if (d < 430) sound.footstep((ev.guard.x - g.player.x) / 520, Math.max(0.12, 1 - d / 430));
    } else if (ev.type === 'suspicious') {
      sound.suspicious();
    } else if (ev.type === 'alarm' || ev.type === 'spotted') {
      g.detections++;
      g.alarmFlash = 1;
      sound.alarm();
      announce('🚨 SPOTTED!', 'Break line of sight — hide in a hedge or behind cover!', 2.2);
    } else if (ev.type === 'cameraAlarm') {
      raiseAlarmAt(g.player.x, g.player.y, 'A camera fixed on you and called the patrol.');
    } else if (ev.type === 'caught') {
      caught();
    }
  }

  g.worstMeter = Math.max(0, ...g.guards.map((x) => x.meter), ...g.cameras.map((x) => x.meter));
  sound.setTension(g.worstMeter);
  // Close-call bonus: a meter that nearly filled, then cooled, pays out.
  const alarmed = g.guards.some((x) => x.state === 'chase');
  const paid = stepCloseCall(g.closeCalls, g.worstMeter, alarmed);
  if (paid) {
    g.score += paid.bonus;
    burst(g.player.x, g.player.y - 24, '#7fe8dc', 20, 95);
    sound.closeCall?.();
    announce(`😮‍💨 Close call!  +${paid.bonus}`, 'The eye nearly opened — and blinked.', 1.9);
  }
}

// ---- Input ---------------------------------------------------------------
function toWorld(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const { scale, ox, oy } = g.view;
  return { x: (clientX - rect.left - ox) / scale, y: (clientY - rect.top - oy) / scale };
}

window.addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) e.preventDefault();
  sound.ensure();
  if (key === 'm') { sound.muted = !sound.muted; announce(sound.muted ? '🔇 Sound off' : '🔊 Sound on', '', 1.2); return; }
  if (g.mode === 'title' && (key === 'enter' || key === ' ')) { startRun(0); return; }
  if ((g.mode === 'clear' || g.mode === 'win') && key === 'enter') {
    if (g.mode === 'win') { g.totalScore = 0; loadLevel(0, 'title'); }
    else loadLevel(g.levelIndex + 1);
    sound.click();
    return;
  }
  if (g.mode === 'caught' && (key === 'r' || key === 'enter')) { loadLevel(g.levelIndex); return; }
  if (key === 'p' || key === 'escape') {
    if (g.mode === 'play') g.mode = 'pause';
    else if (g.mode === 'pause') g.mode = 'play';
    return;
  }
  if (key === 'r' && (g.mode === 'play' || g.mode === 'pause')) { loadLevel(g.levelIndex); return; }
  if (key === 'q') { dropSmoke(); return; }
  g.keys.add(key === 'shift' ? 'shift' : key);
});
window.addEventListener('keyup', (e) => g.keys.delete(e.key.toLowerCase()));

canvas.addEventListener('pointermove', (e) => {
  const w = toWorld(e.clientX, e.clientY);
  g.mouse = { ...w, inside: w.x >= 0 && w.x <= WORLD.w && w.y >= 0 && w.y <= WORLD.h };
});
canvas.addEventListener('pointerdown', (e) => {
  sound.ensure();
  const w = toWorld(e.clientX, e.clientY);
  if (g.mode === 'title') {
    for (const b of TITLE_BUTTONS) {
      if (w.x >= b.x && w.x <= b.x + b.w && w.y >= b.y && w.y <= b.y + b.h) {
        sound.click();
        startRun(b.id === 'start' ? 0 : Number(b.id.slice(-1)));
        return;
      }
    }
    return;
  }
  if (g.mode === 'caught') { loadLevel(g.levelIndex); return; }
  if (g.mode === 'clear') { loadLevel(g.levelIndex + 1); return; }
  if (g.mode === 'win') { g.totalScore = 0; loadLevel(0, 'title'); return; }
  throwPebble(w.x, w.y);
});

function startRun(level) {
  g.totalScore = 0;
  loadLevel(level);
}

// ---- Screenshot staging (?shot=title|play|fern|alert|win) -----------------
// Poses the real simulation in a photogenic moment; every pixel is the game's
// own renderer. Used for the entry screenshots, harmless in normal play.
function stageShot(name) {
  if (name === 'title') {
    loadLevel(0, 'title');
    g.guards[0].x = 330; g.guards[0].y = 215; g.guards[0].facing = 0.3;
    Object.assign(g.player, { x: 215, y: 565, facing: -0.5, crouching: true });
    g.guards[1].x = 1030; g.guards[1].y = 545; g.guards[1].facing = -2.3;
    g.time = 4.2;
  } else if (name === 'play') {
    // Near discovery in the Grand Gallery: crouched behind the winged statue
    // as an amber cone sweeps past, pebble mid-flight, camera cone crossing.
    loadLevel(0, 'play');
    g.time = 9.5; g.levelTime = 47; g.score = 450; g.lootCount = 2;
    g.loot[0].taken = true; g.loot[3].taken = true;
    Object.assign(g.player, { x: 598, y: 398, facing: -0.85, crouching: true, pebbles: 4, smoke: 2 });
    Object.assign(g.guards[0], { x: 718, y: 262, facing: 2.42, meter: 0.78, state: 'investigate' });
    Object.assign(g.guards[1], { x: 1045, y: 520, facing: -1.65, meter: 0 });
    g.cameras[0].angle = 2.75; g.cameras[0].meter = 0.3;
    g.worstMeter = 0.78;
    g.pebbleFlights.push({ x0: 598, y0: 388, x1: 842, y1: 238, t: 0.52, dur: 1 });
    g.rings.push({ x: 842, y: 238, r: 30, alpha: 0.55, grow: 190 });
    g.banner = { text: '', sub: '', t: 0 };
  } else if (name === 'fern') {
    // The Conservatory security web: laser beam, sweeping cameras, an elite
    // in crimson, and a smoke cloud covering the crossing.
    loadLevel(1, 'play');
    g.time = 11.2; g.levelTime = 74; g.score = 900; g.lootCount = 3; g.detections = 2;
    g.alertLabel = 'HUNTING';
    g.loot[0].taken = true; g.loot[1].taken = true; g.loot[4].taken = true;
    Object.assign(g.player, { x: 1100, y: 512, facing: 0.35, crouching: true, pebbles: 3, smoke: 1, inSmoke: true });
    g.smoke.push(makeSmokeCloud(968, 496));
    g.smoke[0].t = 1.1;
    Object.assign(g.guards[2], { x: 1058, y: 382, facing: 1.95, meter: 0.44, state: 'investigate' });
    Object.assign(g.guards[1], { x: 660, y: 190, facing: 0.9, meter: 0 });
    Object.assign(g.guards[0], { x: 250, y: 575, facing: -0.4, meter: 0 });
    g.cameras[0].angle = 0.55; g.cameras[1].angle = 1.15; g.cameras[1].meter = 0.36;
    g.worstMeter = 0.44;
    g.banner = { text: '💨 Vanished!', sub: 'Smoke breaks every line of sight — move, now.', t: 2.4 };
  } else if (name === 'alert') {
    // The Astral Vault climax: Moonstone in hand, elite closing in, twin
    // lasers and both cameras between the thief and the door.
    loadLevel(2, 'play');
    g.time = 13.7; g.levelTime = 96; g.score = 1750; g.lootCount = 3; g.detections = 2;
    g.alertLabel = 'HUNTING';
    g.loot[0].taken = true; g.loot[4].taken = true; g.loot[5].taken = true;
    Object.assign(g.player, { x: 640, y: 252, facing: Math.PI / 2, hasGem: true, pebbles: 3, smoke: 1 });
    Object.assign(g.guards[0], { x: 468, y: 228, facing: 0.42, meter: 0.82, state: 'investigate' });
    Object.assign(g.guards[3], { x: 715, y: 575, facing: -1.95, meter: 0.3 });
    Object.assign(g.guards[1], { x: 185, y: 430, facing: 1.2, meter: 0 });
    Object.assign(g.guards[2], { x: 1095, y: 430, facing: 1.95, meter: 0 });
    g.cameras[0].angle = 0.25; g.cameras[1].angle = 2.9;
    g.worstMeter = 0.82;
    g.banner = { text: '💎 The First Moonstone is yours!', sub: 'Now reach the EXIT — the way out is watched.', t: 3 };
  } else if (name === 'win') {
    loadLevel(0, 'play');
    g.time = 7.3; g.levelTime = 83; g.lootCount = 4; g.detections = 0;
    g.closeCalls.paid = 2;
    g.loot.forEach((c, i) => { c.taken = i < 4; });
    Object.assign(g.player, { x: 150, y: 140, facing: 2.6, hasGem: true });
    Object.assign(g.guards[0], { x: 640, y: 330, facing: 1.2, meter: 0 });
    Object.assign(g.guards[1], { x: 1020, y: 380, facing: 2.8, meter: 0 });
    g.banner = { text: '', sub: '', t: 0 };
    finishLevel();
  }
}

// ---- Boot and main loop ----------------------------------------------------
const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(shot);
else loadLevel(0, 'title');

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

let last = performance.now();
let frames = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) step(dt);
  else g.time += dt * 0.25; // gentle idle motion behind a staged shot
  render(ctx, g, { w: canvas.width, h: canvas.height });
  frames++;
  if (frames === 12) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
