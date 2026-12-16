// Rendering for Moonvault: a moonlit, top-down museum drawn entirely with
// canvas shapes. Vision cones are warm lamplight that turns amber, then red,
// as a guard's suspicion grows; patrol routes are dotted on the floor; lamp
// pools glow and the shadow between them reads as safe. The first screenshot
// a judge sees is this scene, so every system is legible at a glance.

import { WORLD } from './levels.js';
import { conePolygon, lightAt } from './vision.js';
import { GUARD, CAMERA } from './guards.js';

export const TITLE_BUTTONS = [
  { id: 'start', x: 490, y: 470, w: 300, h: 58, label: 'BEGIN THE HEIST' },
  { id: 'level0', x: 430, y: 548, w: 130, h: 40, label: 'I · Gallery' },
  { id: 'level1', x: 575, y: 548, w: 130, h: 40, label: 'II · Ferns' },
  { id: 'level2', x: 720, y: 548, w: 130, h: 40, label: 'III · Vault' },
];

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = '"Segoe UI", system-ui, sans-serif';

// Deterministic speckle so the floor does not shimmer between frames.
function hash(x, y) {
  let n = (x * 374761393 + y * 668265263) | 0;
  n = (n ^ (n >> 13)) | 0;
  return ((n * 1274126177) >>> 0) / 4294967295;
}

function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function drawFloor(c, g) {
  const { theme } = g.level;
  const tile = 64;
  for (let ty = 0; ty < WORLD.h / tile; ty++) {
    for (let tx = 0; tx < WORLD.w / tile; tx++) {
      c.fillStyle = (tx + ty) % 2 ? theme.floorA : theme.floorB;
      c.fillRect(tx * tile, ty * tile, tile, tile);
      c.fillStyle = 'rgba(255,255,255,0.035)';
      for (let i = 0; i < 3; i++) {
        c.fillRect(tx * tile + hash(tx * 3 + i, ty) * 58, ty * tile + hash(tx, ty * 3 + i) * 58, 2.4, 2.4);
      }
    }
  }
  // Rugs with a woven border.
  for (const r of g.level.rugs) {
    c.fillStyle = theme.rug;
    roundRect(c, r.x, r.y, r.w, r.h, 10); c.fill();
    c.strokeStyle = theme.trim; c.globalAlpha = 0.55; c.lineWidth = 3;
    roundRect(c, r.x + 9, r.y + 9, r.w - 18, r.h - 18, 7); c.stroke();
    c.globalAlpha = 0.3;
    roundRect(c, r.x + 22, r.y + 22, r.w - 44, r.h - 44, 5); c.stroke();
    c.globalAlpha = 1;
    c.fillStyle = theme.trim;
    for (let x = r.x + 34; x < r.x + r.w - 20; x += 42) {
      c.save(); c.translate(x, r.y + r.h / 2); c.rotate(Math.PI / 4);
      c.globalAlpha = 0.35; c.fillRect(-6, -6, 12, 12); c.restore();
    }
    c.globalAlpha = 1;
  }
}

function drawPatrolRoutes(c, g) {
  c.save();
  c.strokeStyle = 'rgba(255,214,140,0.34)';
  c.lineWidth = 2.4;
  c.setLineDash([2, 9]);
  c.lineCap = 'round';
  for (const guard of g.guards) {
    c.beginPath();
    guard.home.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
    c.closePath(); c.stroke();
    for (const p of guard.home) {
      c.beginPath(); c.arc(p.x, p.y, 3.4, 0, Math.PI * 2);
      c.fillStyle = 'rgba(255,214,140,0.5)'; c.fill();
    }
  }
  c.restore();
}

function drawCone(c, x, y, facing, half, range, blockers, colorStops) {
  const pts = conePolygon(x, y, facing, half, range, blockers);
  const grad = c.createRadialGradient(x, y, 8, x, y, range);
  for (const [stop, col] of colorStops) grad.addColorStop(stop, col);
  c.beginPath();
  pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
  c.closePath();
  c.fillStyle = grad;
  c.fill();
  c.strokeStyle = colorStops[0][1];
  c.lineWidth = 1.4;
  c.stroke();
}

function drawCones(c, g) {
  const blockers = [...g.level.solids, ...g.level.soft];
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (const cam of g.cameras) {
    if (g.systemsDown) continue;
    const hot = cam.meter;
    drawCone(c, cam.x, cam.y, cam.angle, CAMERA.halfAngle, CAMERA.range, blockers, [
      [0, `rgba(110,200,255,${0.30 + hot * 0.25})`],
      [0.7, `rgba(80,160,255,${0.13 + hot * 0.15})`],
      [1, 'rgba(80,160,255,0)'],
    ]);
  }
  for (const guard of g.guards) {
    const m = guard.meter;
    const chase = guard.state === 'chase';
    const stops = chase
      ? [[0, 'rgba(255,70,60,0.55)'], [0.65, 'rgba(255,60,50,0.28)'], [1, 'rgba(255,60,50,0)']]
      : m > 0.35
        ? [[0, 'rgba(255,160,60,0.52)'], [0.65, 'rgba(255,140,50,0.24)'], [1, 'rgba(255,140,50,0)']]
        : [[0, 'rgba(255,214,120,0.46)'], [0.65, 'rgba(255,196,90,0.20)'], [1, 'rgba(255,196,90,0)']];
    drawCone(c, guard.x, guard.y, guard.facing, GUARD.halfAngle, GUARD.range, blockers, stops);
  }
  c.restore();
}

function drawLampPools(c, g) {
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (const l of g.level.lamps) {
    const grad = c.createRadialGradient(l.x, l.y, 4, l.x, l.y, l.r);
    grad.addColorStop(0, 'rgba(255,205,120,0.30)');
    grad.addColorStop(0.55, 'rgba(255,190,100,0.13)');
    grad.addColorStop(1, 'rgba(255,190,100,0)');
    c.fillStyle = grad;
    c.beginPath(); c.arc(l.x, l.y, l.r, 0, Math.PI * 2); c.fill();
  }
  c.restore();
  for (const l of g.level.lamps) {
    c.beginPath(); c.arc(l.x, l.y, 7, 0, Math.PI * 2);
    c.fillStyle = '#ffe6b0'; c.fill();
    c.beginPath(); c.arc(l.x, l.y, 11, 0, Math.PI * 2);
    c.strokeStyle = 'rgba(255,220,150,0.7)'; c.lineWidth = 2; c.stroke();
  }
}

function drawPaintings(c, g) {
  const hues = ['#7fb2d9', '#d9a05b', '#9fd8b4', '#c98bb9'];
  g.level.paintings.forEach(([x, y], i) => {
    const vertical = x < 60 || x > 1180;
    const w = vertical ? 22 : 92, h = vertical ? 92 : 22;
    c.fillStyle = '#8a6d35'; c.fillRect(x, y, w, h);
    c.fillStyle = hues[i % hues.length];
    c.fillRect(x + 4, y + 4, w - 8, h - 8);
    c.fillStyle = 'rgba(20,30,60,0.55)';
    if (vertical) c.fillRect(x + 4, y + h * 0.55, w - 8, h * 0.41);
    else c.fillRect(x + 4, y + h * 0.55, w - 8, h * 0.41);
    c.beginPath();
    c.arc(x + w * 0.72, y + h * 0.34, Math.min(w, h) * 0.16, 0, Math.PI * 2);
    c.fillStyle = '#fff3c4'; c.fill();
  });
}

function drawSolid(c, s, theme) {
  // Drop shadow, body, lit top face: cover you can read at a glance.
  c.fillStyle = 'rgba(0,0,0,0.42)';
  roundRect(c, s.x + 5, s.y + 9, s.w, s.h, 5); c.fill();
  if (s.kind === 'wall') {
    c.fillStyle = theme.wall; c.fillRect(s.x, s.y, s.w, s.h);
    c.fillStyle = theme.wallTop; c.fillRect(s.x, s.y, s.w, Math.min(9, s.h));
    c.fillStyle = theme.trim; c.globalAlpha = 0.75;
    c.fillRect(s.x, s.y + Math.min(9, s.h), s.w, 2.4);
    c.globalAlpha = 1;
    c.fillStyle = 'rgba(0,0,0,0.22)';
    const horiz = s.w > s.h;
    for (let p = 44; p < (horiz ? s.w : s.h) - 8; p += 44) {
      if (horiz) c.fillRect(s.x + p, s.y + 11, 2, s.h - 11);
      else c.fillRect(s.x + 3, s.y + p, s.w - 6, 2);
    }
  } else if (s.kind === 'crate') {
    c.fillStyle = '#7a5a34'; roundRect(c, s.x, s.y, s.w, s.h, 4); c.fill();
    c.fillStyle = '#8f6c3e'; roundRect(c, s.x + 4, s.y + 4, s.w - 8, s.h - 8, 3); c.fill();
    c.strokeStyle = '#5d4426'; c.lineWidth = 4;
    c.beginPath();
    c.moveTo(s.x + 5, s.y + 5); c.lineTo(s.x + s.w - 5, s.y + s.h - 5);
    c.moveTo(s.x + s.w - 5, s.y + 5); c.lineTo(s.x + 5, s.y + s.h - 5);
    c.stroke();
    c.strokeStyle = '#a37c46'; c.lineWidth = 2;
    roundRect(c, s.x + 3, s.y + 3, s.w - 6, s.h - 6, 3); c.stroke();
  } else if (s.kind === 'statue') {
    c.fillStyle = '#4a5570'; roundRect(c, s.x, s.y, s.w, s.h, 6); c.fill();
    c.fillStyle = '#5d6b8c'; roundRect(c, s.x + 6, s.y + 6, s.w - 12, s.h - 12, 5); c.fill();
    const cx = s.x + s.w / 2, cy = s.y + s.h / 2;
    c.fillStyle = '#c7d2e8';
    c.beginPath(); c.arc(cx, cy - 11, 8, 0, Math.PI * 2); c.fill();           // head
    c.beginPath();                                                              // robed body
    c.moveTo(cx - 13, cy + 17); c.quadraticCurveTo(cx - 8, cy - 4, cx, cy - 5);
    c.quadraticCurveTo(cx + 8, cy - 4, cx + 13, cy + 17); c.closePath(); c.fill();
    c.fillStyle = 'rgba(90,110,150,0.6)';
    c.fillRect(cx - 2, cy - 3, 4, 19);
  }
}

function drawSoft(c, s, time) {
  const leaf = s.kind === 'hedge' ? '#1f5c3d' : '#27694a';
  const leafHi = s.kind === 'hedge' ? '#2f7d52' : '#37945f';
  c.fillStyle = 'rgba(0,0,0,0.35)';
  roundRect(c, s.x + 4, s.y + 7, s.w, s.h, 12); c.fill();
  if (s.kind === 'planter') {
    c.fillStyle = '#5a4632'; roundRect(c, s.x, s.y, s.w, s.h, 8); c.fill();
  }
  const step = 17;
  for (let y = s.y + 9; y < s.y + s.h - 2; y += step) {
    for (let x = s.x + 9; x < s.x + s.w - 2; x += step) {
      const sway = Math.sin(time * 1.3 + x * 0.05 + y * 0.07) * 1.4;
      c.beginPath();
      c.arc(x + sway + (hash(x, y) - 0.5) * 7, y + (hash(y, x) - 0.5) * 7, 10.5, 0, Math.PI * 2);
      c.fillStyle = hash(x * 2, y) > 0.45 ? leafHi : leaf;
      c.fill();
    }
  }
  // A few pale blossoms so the hiding places sparkle against the dark.
  c.fillStyle = 'rgba(255,214,232,0.85)';
  for (let i = 0; i < Math.floor((s.w * s.h) / 5200); i++) {
    const x = s.x + 10 + hash(s.x + i * 13, s.y) * (s.w - 20);
    const y = s.y + 10 + hash(s.x, s.y + i * 17) * (s.h - 20);
    c.beginPath(); c.arc(x, y, 2.6, 0, Math.PI * 2); c.fill();
  }
}

function drawExit(c, g) {
  const { exit } = g.level;
  const open = g.player.hasGem;
  const pulse = 0.6 + Math.sin(g.time * 3) * 0.25;
  c.save();
  c.translate(exit.x, exit.y);
  if (open) {
    const grad = c.createRadialGradient(0, 0, 4, 0, 0, 86);
    grad.addColorStop(0, `rgba(110,255,180,${0.34 * pulse + 0.2})`);
    grad.addColorStop(1, 'rgba(110,255,180,0)');
    c.fillStyle = grad;
    c.beginPath(); c.arc(0, 0, 86, 0, Math.PI * 2); c.fill();
  }
  c.fillStyle = '#101a2e';
  roundRect(c, -30, -38, 60, 76, 26); c.fill();
  c.strokeStyle = open ? '#5eeaa0' : '#7a8699';
  c.lineWidth = 3.4;
  roundRect(c, -30, -38, 60, 76, 26); c.stroke();
  c.fillStyle = open ? '#b8ffd9' : '#9aa7ba';
  c.font = `700 15px ${SANS}`;
  c.textAlign = 'center';
  c.fillText('EXIT', 0, -46);
  c.font = `16px ${SANS}`;
  c.fillText(open ? '➜' : '🔒', 0, 6);
  if (open) {
    c.fillStyle = '#5eeaa0';
    c.font = `700 12px ${SANS}`;
    c.fillText('RUN!', 0, 26);
  }
  c.restore();
}

function drawGem(c, g) {
  if (g.player.hasGem) return;
  const { gem } = g.level;
  const bob = Math.sin(g.time * 2.2) * 4;
  c.save();
  c.translate(gem.x, gem.y);
  const grad = c.createRadialGradient(0, 0, 2, 0, 0, 92);
  grad.addColorStop(0, 'rgba(150,220,255,0.42)');
  grad.addColorStop(1, 'rgba(150,220,255,0)');
  c.fillStyle = grad;
  c.beginPath(); c.arc(0, 0, 92, 0, Math.PI * 2); c.fill();
  // Pedestal and glass dome.
  c.fillStyle = '#39466a'; roundRect(c, -26, 12, 52, 30, 5); c.fill();
  c.fillStyle = '#c9a45c'; c.fillRect(-26, 12, 52, 5);
  c.strokeStyle = 'rgba(190,230,255,0.65)'; c.lineWidth = 2.4;
  c.beginPath(); c.arc(0, 14, 27, Math.PI, 0); c.stroke();
  // The stone itself: a faceted moon-diamond.
  c.translate(0, -12 + bob);
  c.rotate(Math.sin(g.time * 1.4) * 0.14);
  const facets = ['#dff6ff', '#9fdcff', '#5fb8f5', '#c9f0ff'];
  const pts = [[0, -24], [17, -6], [0, 26], [-17, -6]];
  for (let i = 0; i < 4; i++) {
    c.beginPath();
    c.moveTo(0, -2);
    c.lineTo(pts[i][0], pts[i][1]);
    c.lineTo(pts[(i + 1) % 4][0], pts[(i + 1) % 4][1]);
    c.closePath();
    c.fillStyle = facets[i]; c.fill();
  }
  c.strokeStyle = '#ffffff'; c.lineWidth = 1.6;
  c.beginPath();
  pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
  c.closePath(); c.stroke();
  c.restore();
  // Sparkles.
  c.fillStyle = 'rgba(220,245,255,0.9)';
  for (let i = 0; i < 5; i++) {
    const a = g.time * 1.8 + i * 1.26;
    const r = 34 + Math.sin(g.time * 3 + i) * 8;
    const x = gem.x + Math.cos(a) * r, y = gem.y - 14 + Math.sin(a) * r * 0.6;
    c.save(); c.translate(x, y); c.rotate(a);
    c.fillRect(-5, -1.2, 10, 2.4); c.fillRect(-1.2, -5, 2.4, 10);
    c.restore();
  }
}

function drawTerminal(c, g) {
  const t = g.level.terminal;
  if (!t) return;
  c.save();
  c.translate(t.x, t.y);
  c.fillStyle = 'rgba(0,0,0,0.4)'; roundRect(c, -20, -8, 44, 34, 5); c.fill();
  c.fillStyle = '#22304d'; roundRect(c, -22, -16, 44, 34, 5); c.fill();
  const screen = g.systemsDown ? '#5eeaa0' : '#39d5e8';
  c.fillStyle = '#0a1626'; roundRect(c, -17, -12, 34, 22, 3); c.fill();
  c.fillStyle = screen;
  c.font = `700 11px ${SANS}`; c.textAlign = 'center';
  c.fillText(g.systemsDown ? 'OFF' : '</>', 0, 3);
  c.fillStyle = 'rgba(160,220,255,0.75)';
  c.font = `10px ${SANS}`;
  c.fillText('HACK · hold E', 0, 30);
  if (g.hackProgress > 0 && g.hackProgress < 1) {
    c.fillStyle = 'rgba(0,0,0,0.55)'; roundRect(c, -30, -34, 60, 9, 4); c.fill();
    c.fillStyle = '#39d5e8'; roundRect(c, -28, -32, 56 * g.hackProgress, 5, 2); c.fill();
  }
  c.restore();
}

function drawLasers(c, g) {
  for (const l of g.level.lasers) {
    const flicker = g.systemsDown ? (Math.sin(g.time * 24) > 0 ? 0.12 : 0.03) : 0.85;
    c.save();
    c.globalAlpha = flicker;
    c.strokeStyle = 'rgba(255,50,70,0.35)'; c.lineWidth = 7; c.lineCap = 'round';
    c.beginPath(); c.moveTo(l.x1, l.y1); c.lineTo(l.x2, l.y2); c.stroke();
    c.strokeStyle = '#ff5b74'; c.lineWidth = 2.2;
    c.beginPath(); c.moveTo(l.x1, l.y1); c.lineTo(l.x2, l.y2); c.stroke();
    c.restore();
    for (const [x, y] of [[l.x1, l.y1], [l.x2, l.y2]]) {
      c.fillStyle = '#2a3350'; roundRect(c, x - 8, y - 8, 16, 16, 3); c.fill();
      c.beginPath(); c.arc(x, y, 4, 0, Math.PI * 2);
      c.fillStyle = g.systemsDown ? '#5eeaa0' : '#ff5b74'; c.fill();
    }
  }
}

function drawLoot(c, g) {
  for (const coin of g.loot) {
    if (coin.taken) continue;
    const bob = Math.sin(g.time * 3 + coin.x * 0.05) * 2.4;
    c.save();
    c.translate(coin.x, coin.y + bob);
    const grad = c.createRadialGradient(0, 0, 1, 0, 0, 26);
    grad.addColorStop(0, 'rgba(255,215,110,0.4)');
    grad.addColorStop(1, 'rgba(255,215,110,0)');
    c.fillStyle = grad;
    c.beginPath(); c.arc(0, 0, 26, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(0, 0, 9, 0, Math.PI * 2);
    c.fillStyle = '#f5c94c'; c.fill();
    c.strokeStyle = '#b98a1e'; c.lineWidth = 2.2; c.stroke();
    c.fillStyle = '#fff0b8';
    c.font = `700 11px ${SERIF}`; c.textAlign = 'center';
    c.fillText('◆', 0, 4);
    c.restore();
  }
}

function drawFigure(c, x, y, facing, palette, opts = {}) {
  const { crouch = 0, walkPhase = 0, moving = false } = opts;
  c.save();
  c.translate(x, y);
  // Shadow.
  c.beginPath(); c.ellipse(3, 15, 16, 6.5, 0, 0, Math.PI * 2);
  c.fillStyle = 'rgba(0,0,0,0.42)'; c.fill();
  c.rotate(facing);
  const squash = 1 - crouch * 0.22;
  c.scale(1, squash);
  const bob = moving ? Math.sin(walkPhase) * 1.8 : Math.sin(walkPhase * 0.4) * 0.7;
  c.translate(bob * 0.4, 0);
  // Cloak / coat body, teardrop toward facing.
  c.beginPath();
  c.moveTo(15, 0);
  c.quadraticCurveTo(10, -14, -6, -13);
  c.quadraticCurveTo(-19, -8, -19, 0);
  c.quadraticCurveTo(-19, 8, -6, 13);
  c.quadraticCurveTo(10, 14, 15, 0);
  c.closePath();
  c.fillStyle = palette.body; c.fill();
  c.strokeStyle = palette.trim; c.lineWidth = 2.2; c.stroke();
  // Shoulders.
  c.beginPath(); c.ellipse(4, 0, 9, 11.5, 0, 0, Math.PI * 2);
  c.fillStyle = palette.shoulders; c.fill();
  // Head with hood or cap.
  c.beginPath(); c.arc(9, 0, 8.4, 0, Math.PI * 2);
  c.fillStyle = palette.head; c.fill();
  c.beginPath(); c.arc(11.5, 0, 5.6, -1.15, 1.15);
  c.fillStyle = palette.face; c.fill();
  if (palette.cap) {
    c.beginPath(); c.arc(8, 0, 8.8, Math.PI * 0.55, Math.PI * 1.45);
    c.lineTo(17, 0); c.closePath();
    c.fillStyle = palette.cap; c.fill();
    c.fillStyle = '#f5c94c';
    c.beginPath(); c.arc(14.5, 0, 2.2, 0, Math.PI * 2); c.fill();
  }
  if (palette.scarf) {
    c.strokeStyle = palette.scarf; c.lineWidth = 4.4; c.lineCap = 'round';
    c.beginPath();
    c.moveTo(2, 0);
    c.quadraticCurveTo(-12, Math.sin(walkPhase * 0.7) * 5, -24, Math.sin(walkPhase * 0.7 + 1) * 8);
    c.stroke();
  }
  c.restore();
}

function drawGuard(c, g, guard) {
  drawFigure(c, guard.x, guard.y, guard.facing, {
    body: '#31497c', shoulders: '#47669f', head: '#e8b98d', face: '#f2c79b',
    trim: '#c9a45c', cap: '#1b2947',
  }, { walkPhase: g.time * 9 + guard.index * 2, moving: guard.state !== 'patrol' || guard.wait <= 0 });
  // Flashlight in hand.
  const fx = guard.x + Math.cos(guard.facing) * 17;
  const fy = guard.y + Math.sin(guard.facing) * 17;
  c.beginPath(); c.arc(fx, fy, 3.6, 0, Math.PI * 2);
  c.fillStyle = '#ffe6b0'; c.fill();
  // Suspicion bubble: ? fills amber, ! is the alarm.
  if (guard.meter > 0.04 || guard.state === 'chase' || guard.state === 'investigate') {
    const chase = guard.state === 'chase';
    const bx = guard.x, by = guard.y - 36;
    c.beginPath(); c.arc(bx, by, 12.5, 0, Math.PI * 2);
    c.fillStyle = chase ? '#e83a3a' : 'rgba(16,24,44,0.88)'; c.fill();
    c.strokeStyle = chase ? '#ffb3ab' : '#f5c94c'; c.lineWidth = 2; c.stroke();
    if (!chase) {
      c.beginPath();
      c.arc(bx, by, 12.5, -Math.PI / 2, -Math.PI / 2 + guard.meter * Math.PI * 2);
      c.strokeStyle = '#ff9a3c'; c.lineWidth = 3.4; c.stroke();
    }
    c.fillStyle = '#ffffff';
    c.font = `800 16px ${SANS}`; c.textAlign = 'center';
    c.fillText(chase ? '!' : '?', bx, by + 5.5);
  }
}

function drawPlayer(c, g) {
  const p = g.player;
  if (p.hidden) c.globalAlpha = 0.72;
  drawFigure(c, p.x, p.y, p.facing, {
    body: '#12808a', shoulders: '#17a2ad', head: '#0b4449', face: '#f2c79b',
    trim: '#7fe8dc', scarf: '#e85d8a',
  }, { crouch: p.crouching ? 1 : 0, walkPhase: p.walkPhase, moving: p.moving });
  c.globalAlpha = 1;
  if (p.hasGem) {
    const sx = p.x - Math.cos(p.facing) * 13, sy = p.y - Math.sin(p.facing) * 13 - 6 + Math.sin(g.time * 4) * 2;
    c.save(); c.translate(sx, sy); c.rotate(Math.PI / 4);
    c.fillStyle = '#9fdcff'; c.fillRect(-6, -6, 12, 12);
    c.strokeStyle = '#ffffff'; c.lineWidth = 1.6; c.strokeRect(-6, -6, 12, 12);
    c.restore();
  }
  // The eye over your head: how close the worst watcher is to certainty.
  const worst = g.worstMeter;
  if (worst > 0.03 && g.mode === 'play') {
    const x = p.x, y = p.y - 40;
    c.save();
    c.translate(x, y);
    c.beginPath();
    c.moveTo(-17, 0); c.quadraticCurveTo(0, -13, 17, 0); c.quadraticCurveTo(0, 13, -17, 0);
    c.closePath();
    c.fillStyle = 'rgba(10,16,32,0.85)'; c.fill();
    c.strokeStyle = worst > 0.7 ? '#ff5b5b' : '#f5c94c'; c.lineWidth = 2; c.stroke();
    c.beginPath(); c.arc(0, 0, 3 + worst * 4.5, 0, Math.PI * 2);
    c.fillStyle = worst > 0.7 ? '#ff5b5b' : '#ffd76e'; c.fill();
    c.restore();
  }
}

function drawCameras(c, g) {
  for (const cam of g.cameras) {
    c.save();
    c.translate(cam.x, cam.y);
    c.fillStyle = '#2a3350'; roundRect(c, -11, -11, 22, 22, 5); c.fill();
    c.strokeStyle = '#5b6f96'; c.lineWidth = 2; roundRect(c, -11, -11, 22, 22, 5); c.stroke();
    c.rotate(cam.angle);
    c.fillStyle = '#39466a'; roundRect(c, 2, -6, 16, 12, 3); c.fill();
    c.beginPath(); c.arc(17, 0, 4.6, 0, Math.PI * 2);
    c.fillStyle = g.systemsDown ? '#5eeaa0' : (cam.seenNow ? '#ff5b5b' : '#7fd4ff');
    c.fill();
    c.restore();
    if (cam.meter > 0.04 && !g.systemsDown) {
      c.beginPath();
      c.arc(cam.x, cam.y, 17, -Math.PI / 2, -Math.PI / 2 + cam.meter * Math.PI * 2);
      c.strokeStyle = '#ff9a3c'; c.lineWidth = 3.4; c.stroke();
    }
    c.fillStyle = 'rgba(160,220,255,0.8)';
    c.font = `700 9.5px ${SANS}`; c.textAlign = 'center';
    c.fillText('CAM', cam.x, cam.y - 17);
  }
}

function drawEffects(c, g) {
  // Noise rings: sprinting feet and landing pebbles, visible as sound.
  for (const ring of g.rings) {
    c.beginPath(); c.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
    c.strokeStyle = `rgba(160,230,255,${ring.alpha})`;
    c.lineWidth = 2.2; c.stroke();
  }
  // Pebbles in flight, with a ground shadow to aim by.
  for (const peb of g.pebbleFlights) {
    const t = peb.t;
    const x = peb.x0 + (peb.x1 - peb.x0) * t;
    const y = peb.y0 + (peb.y1 - peb.y0) * t;
    const h = Math.sin(t * Math.PI) * 46;
    c.beginPath(); c.ellipse(x, y, 5, 2.6, 0, 0, Math.PI * 2);
    c.fillStyle = 'rgba(0,0,0,0.4)'; c.fill();
    c.beginPath(); c.arc(x, y - h, 4.4, 0, Math.PI * 2);
    c.fillStyle = '#cfd8e6'; c.fill();
    c.strokeStyle = '#7a8699'; c.lineWidth = 1.4; c.stroke();
  }
  for (const p of g.particles) {
    c.globalAlpha = Math.max(0, p.life / p.maxLife);
    c.beginPath(); c.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    c.fillStyle = p.color; c.fill();
  }
  c.globalAlpha = 1;
  // Aim marker for the next pebble.
  if (g.mode === 'play' && g.player.pebbles > 0 && g.mouse.inside) {
    const { x, y } = g.mouse;
    c.save();
    c.strokeStyle = 'rgba(180,240,255,0.85)'; c.lineWidth = 1.8;
    c.setLineDash([4, 5]);
    c.beginPath(); c.arc(x, y, 13 + Math.sin(g.time * 5) * 2, 0, Math.PI * 2); c.stroke();
    c.setLineDash([]);
    c.beginPath();
    c.moveTo(x - 5, y); c.lineTo(x + 5, y);
    c.moveTo(x, y - 5); c.lineTo(x, y + 5);
    c.stroke();
    c.restore();
  }
}

function drawDarkness(c, g) {
  // A gentle night vignette; lamp pools and cones were added with 'lighter'
  // earlier, so the dark reads as shadow rather than a black overlay.
  const grad = c.createRadialGradient(640, 360, 330, 640, 360, 820);
  grad.addColorStop(0, 'rgba(4,8,20,0)');
  grad.addColorStop(1, 'rgba(4,8,20,0.52)');
  c.fillStyle = grad;
  c.fillRect(0, 0, WORLD.w, WORLD.h);
  if (g.alarmFlash > 0) {
    c.fillStyle = `rgba(232,40,40,${g.alarmFlash * 0.16})`;
    c.fillRect(0, 0, WORLD.w, WORLD.h);
  }
}

function fmtTime(sec) {
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function drawHUD(c, g) {
  const p = g.player;
  c.save();
  // Objective card, top left.
  c.fillStyle = 'rgba(8,14,30,0.78)';
  roundRect(c, 46, 46, 372, 64, 12); c.fill();
  c.strokeStyle = 'rgba(201,164,92,0.65)'; c.lineWidth = 1.6;
  roundRect(c, 46, 46, 372, 64, 12); c.stroke();
  c.textAlign = 'left';
  c.fillStyle = '#c9a45c';
  c.font = `700 12.5px ${SANS}`;
  c.fillText(g.level.name.toUpperCase(), 64, 68);
  c.fillStyle = '#f2ead8';
  c.font = `600 17.5px ${SERIF}`;
  c.fillText(p.hasGem ? '◆  Escape through the EXIT — unseen!' : `◆  Steal ${g.level.gem.label}`, 64, 94);
  // Score card, top right.
  c.fillStyle = 'rgba(8,14,30,0.78)';
  roundRect(c, 932, 46, 302, 64, 12); c.fill();
  c.strokeStyle = 'rgba(201,164,92,0.65)';
  roundRect(c, 932, 46, 302, 64, 12); c.stroke();
  c.fillStyle = '#f2ead8';
  c.font = `700 19px ${SANS}`;
  c.textAlign = 'right';
  c.fillText(`${g.score.toLocaleString()}`, 1216, 72);
  c.font = `13px ${SANS}`;
  c.fillStyle = '#aebad2';
  c.fillText(`loot ${g.lootCount}/${g.loot.length}   ·   ${fmtTime(g.levelTime)}   ·   ${g.detections === 0 ? 'GHOST' : `spotted ×${g.detections}`}`, 1216, 95);
  // Pebbles and state, bottom left.
  c.textAlign = 'left';
  c.fillStyle = 'rgba(8,14,30,0.78)';
  roundRect(c, 46, 636, 330, 44, 11); c.fill();
  c.fillStyle = '#aebad2';
  c.font = `600 13.5px ${SANS}`;
  c.fillText('PEBBLES', 62, 663);
  for (let i = 0; i < 5; i++) {
    c.beginPath(); c.arc(138 + i * 24, 658, 7.5, 0, Math.PI * 2);
    c.fillStyle = i < p.pebbles ? '#cfd8e6' : 'rgba(140,155,180,0.28)';
    c.fill();
  }
  c.fillStyle = p.hidden ? '#7fe8a8' : lightAt(p.x, p.y, g.level.lamps) > 0.45 ? '#ffd76e' : '#aebad2';
  c.font = `700 13.5px ${SANS}`;
  c.fillText(p.hidden ? 'HIDDEN 🌿' : p.crouching ? 'CROUCHED' : lightAt(p.x, p.y, g.level.lamps) > 0.45 ? 'IN THE LIGHT' : 'IN SHADOW', 268, 663);
  // Controls hint, bottom right.
  c.textAlign = 'right';
  c.fillStyle = 'rgba(190,202,224,0.82)';
  c.font = `12.5px ${SANS}`;
  c.fillText('WASD move · SHIFT crouch · hold SPACE sprint · CLICK throw pebble · E hack · P pause', 1234, 700);
  if (g.systemsDown) {
    c.textAlign = 'center';
    c.fillStyle = '#5eeaa0';
    c.font = `800 16px ${SANS}`;
    c.fillText(`⚡ CAMERAS & LASERS DOWN — ${Math.ceil(g.systemsDownFor)}s`, 640, 64);
  }
  // Banner announcements.
  if (g.banner.t > 0) {
    const a = Math.min(1, g.banner.t);
    c.globalAlpha = a;
    c.textAlign = 'center';
    c.fillStyle = '#ffe9b8';
    c.font = `700 34px ${SERIF}`;
    c.fillText(g.banner.text, 640, 150);
    if (g.banner.sub) {
      c.fillStyle = '#cdd8ee';
      c.font = `15px ${SANS}`;
      c.fillText(g.banner.sub, 640, 178);
    }
    c.globalAlpha = 1;
  }
  c.restore();
}

function panel(c, w, h) {
  const x = 640 - w / 2, y = 360 - h / 2;
  c.fillStyle = 'rgba(5,9,20,0.62)';
  c.fillRect(0, 0, WORLD.w, WORLD.h);
  c.fillStyle = 'rgba(13,20,40,0.96)';
  roundRect(c, x, y, w, h, 18); c.fill();
  c.strokeStyle = '#c9a45c'; c.lineWidth = 2.2;
  roundRect(c, x, y, w, h, 18); c.stroke();
  return { x, y };
}

function drawTitle(c, g) {
  c.fillStyle = 'rgba(5,9,20,0.44)';
  c.fillRect(0, 0, WORLD.w, WORLD.h);
  c.textAlign = 'center';
  c.fillStyle = '#9fdcff';
  c.font = `700 15px ${SANS}`;
  c.fillText('A  T I N Y   S T E A L T H   H E I S T', 640, 128);
  const grad = c.createLinearGradient(0, 140, 0, 240);
  grad.addColorStop(0, '#fff3c4');
  grad.addColorStop(0.55, '#e8c877');
  grad.addColorStop(1, '#b98a1e');
  c.fillStyle = grad;
  c.font = `800 104px ${SERIF}`;
  c.fillText('MOONVAULT', 640, 238);
  c.fillStyle = '#e8eefc';
  c.font = `italic 20px ${SERIF}`;
  c.fillText('Slip past the lanterns. Steal the Moonstone. Leave no shadow behind.', 640, 282);
  // How to play, three readable lines.
  c.font = `15.5px ${SANS}`;
  c.fillStyle = '#cdd8ee';
  const lines = [
    '👁  Gold cones are what guards see — amber means suspicion, red means run. Break sight to cool down.',
    '🌿  Hedges hide you, lamp pools betray you. Crouch under laser beams; sprinting is loud.',
    '🪨  Click to throw a pebble and pull a patrol away. Hold E at a terminal to kill cameras & lasers.',
  ];
  lines.forEach((line, i) => c.fillText(line, 640, 336 + i * 30));
  c.fillStyle = '#8fa2c4';
  c.font = `13.5px ${SANS}`;
  c.fillText('WASD / arrows move · SHIFT crouch · SPACE sprint · mouse aims the pebble · P pause · M mute', 640, 438);
  for (const b of TITLE_BUTTONS) {
    const main = b.id === 'start';
    const hover = g.mouse.inside && g.mouse.x >= b.x && g.mouse.x <= b.x + b.w && g.mouse.y >= b.y && g.mouse.y <= b.y + b.h;
    c.fillStyle = main ? (hover ? '#e8c877' : '#c9a45c') : (hover ? 'rgba(60,80,125,0.95)' : 'rgba(24,36,64,0.92)');
    roundRect(c, b.x, b.y, b.w, b.h, 13); c.fill();
    c.strokeStyle = main ? '#fff3c4' : '#5b6f96'; c.lineWidth = 1.8;
    roundRect(c, b.x, b.y, b.w, b.h, 13); c.stroke();
    c.fillStyle = main ? '#241a05' : '#e8eefc';
    c.font = main ? `800 21px ${SANS}` : `700 15px ${SANS}`;
    c.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + (main ? 7 : 5.5));
  }
  c.fillStyle = 'rgba(160,178,210,0.85)';
  c.font = `12.5px ${SANS}`;
  c.fillText('Three heists · ghost ratings · guards who investigate, cameras that sweep, lasers that bite', 640, 636);
}

function ratingStars(c, x, y, n) {
  c.textAlign = 'center';
  c.font = `34px ${SANS}`;
  for (let i = 0; i < 3; i++) {
    c.fillStyle = i < n ? '#f5c94c' : 'rgba(140,155,180,0.35)';
    c.fillText('★', x + (i - 1) * 46, y);
  }
}

function drawEndPanel(c, g) {
  const r = g.lastResult;
  if (g.mode === 'caught') {
    panel(c, 560, 380);
    c.textAlign = 'center';
    c.fillStyle = '#ff8a7a';
    c.font = `800 54px ${SERIF}`;
    c.fillText('CAUGHT!', 640, 268);
    c.fillStyle = '#e8eefc';
    c.font = `17px ${SANS}`;
    c.fillText('A hand closes on your cloak. The Moonstone stays in its case…', 640, 312);
    c.fillStyle = '#aebad2';
    c.font = `15px ${SANS}`;
    c.fillText('Watch the dotted patrol routes, throw a pebble, and try the shadows.', 640, 342);
    c.fillStyle = '#ffe9b8';
    c.font = `700 19px ${SANS}`;
    c.fillText('Press R or click to slip back in', 640, 420);
    return;
  }
  if (g.mode === 'clear' || g.mode === 'win') {
    panel(c, 600, 470);
    c.textAlign = 'center';
    c.fillStyle = '#9fdcff';
    c.font = `700 14px ${SANS}`;
    c.fillText(g.mode === 'win' ? 'THE NIGHT IS YOURS' : g.level.name.toUpperCase(), 640, 178);
    c.fillStyle = '#ffe9b8';
    c.font = `800 52px ${SERIF}`;
    c.fillText(g.mode === 'win' ? 'HEIST COMPLETE' : 'CLEAN GETAWAY', 640, 232);
    if (r) {
      ratingStars(c, 640, 282, r.stars);
      c.fillStyle = r.ghost ? '#7fe8a8' : '#e8eefc';
      c.font = `800 21px ${SANS}`;
      c.fillText(r.ghost ? '👻 GHOST — never seen' : `Rating ${r.grade}`, 640, 322);
      c.fillStyle = '#cdd8ee';
      c.font = `16px ${SANS}`;
      const rows = [
        `Moonstone secured      +1000`,
        `Loot  ${r.loot}/${r.lootTotal}      +${r.loot * 150}`,
        r.ghost ? `Ghost bonus      +600` : `Spotted ×${r.detections}      −${r.detections * 200}`,
        `Time  ${fmtTime(r.time)}      ${r.timeBonus >= 0 ? '+' : ''}${r.timeBonus}`,
      ];
      rows.forEach((row, i) => c.fillText(row, 640, 362 + i * 27));
      c.fillStyle = '#ffe9b8';
      c.font = `800 24px ${SANS}`;
      c.fillText(g.mode === 'win' ? `TOTAL  ${g.totalScore.toLocaleString()}` : `SCORE  ${r.score.toLocaleString()}`, 640, 486);
    }
    c.fillStyle = '#aebad2';
    c.font = `15.5px ${SANS}`;
    c.fillText(g.mode === 'win' ? 'Press ENTER to play again' : 'Press ENTER for the next heist', 640, 532);
  }
}

function drawPause(c, g) {
  panel(c, 520, 400);
  c.textAlign = 'center';
  c.fillStyle = '#ffe9b8';
  c.font = `800 46px ${SERIF}`;
  c.fillText('PAUSED', 640, 252);
  c.fillStyle = '#cdd8ee';
  c.font = `16px ${SANS}`;
  const lines = [
    g.level.brief,
    '',
    'WASD / arrows — move        SHIFT — crouch (duck lasers)',
    'SPACE — sprint (loud!)        CLICK — throw a pebble',
    'Hold E at a terminal — cameras & lasers down for 12s',
    'Hedges hide you · lamp pools expose you · R restart',
  ];
  lines.forEach((line, i) => c.fillText(line, 640, 300 + i * 29));
  c.fillStyle = '#8fa2c4';
  c.fillText('P / ESC to resume', 640, 500);
}

export function render(c, g, view) {
  const scale = Math.min(view.w / WORLD.w, view.h / WORLD.h);
  const ox = (view.w - WORLD.w * scale) / 2;
  const oy = (view.h - WORLD.h * scale) / 2;
  g.view = { scale, ox, oy };
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = '#070b16';
  c.fillRect(0, 0, view.w, view.h);
  c.setTransform(scale, 0, 0, scale, ox, oy);
  c.save();
  c.beginPath(); c.rect(0, 0, WORLD.w, WORLD.h); c.clip();

  drawFloor(c, g);
  drawPatrolRoutes(c, g);
  drawLampPools(c, g);
  drawExit(c, g);
  drawLoot(c, g);
  drawTerminal(c, g);
  for (const s of g.level.soft) drawSoft(c, s, g.time);
  drawCones(c, g);
  drawLasers(c, g);
  drawGem(c, g);
  // Solids after cones so walls occlude the light the way they occlude sight.
  const solids = [...g.level.solids].sort((a, b) => a.y + a.h - (b.y + b.h));
  for (const s of solids) drawSolid(c, s, g.level.theme);
  drawPaintings(c, g);
  drawCameras(c, g);
  for (const guard of g.guards) drawGuard(c, g, guard);
  drawPlayer(c, g);
  drawEffects(c, g);
  drawDarkness(c, g);

  if (g.mode === 'title') drawTitle(c, g);
  else {
    drawHUD(c, g);
    if (g.mode === 'pause') drawPause(c, g);
    if (g.mode === 'caught' || g.mode === 'clear' || g.mode === 'win') drawEndPanel(c, g);
  }
  c.restore();
  c.setTransform(1, 0, 0, 1, 0, 0);
}
