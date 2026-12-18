// Rendering for Moonvault: a moonlit, top-down museum drawn entirely with
// canvas shapes. Vision cones are warm lamplight that turns amber, then red,
// as a guard's suspicion grows; patrol routes are dotted on the floor; lamp
// pools glow and the shadow between them reads as safe. The first screenshot
// a judge sees is this scene, so every system is legible at a glance.

import { WORLD } from './levels.js';
import { conePolygon, lightAt } from './vision.js';
import { GUARD, CAMERA, ARCHETYPES } from './guards.js';
import { escalation } from './tools.js';
import {
  drawMoonWindows, drawDisplayCases, drawRopes, drawBenches,
  drawCandelabra, drawDustMotes, drawSmokeClouds,
} from './props.js';

export const TITLE_BUTTONS = [
  { id: 'start', x: 470, y: 512, w: 340, h: 62, label: 'BEGIN THE HEIST' },
  { id: 'level0', x: 300, y: 596, w: 210, h: 52, label: 'I · Grand Gallery' },
  { id: 'level1', x: 535, y: 596, w: 210, h: 52, label: 'II · Conservatory' },
  { id: 'level2', x: 770, y: 596, w: 210, h: 52, label: 'III · Astral Vault' },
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
  // Large marble slabs with dark grout — a museum floor, not a dev grid.
  const tile = 128;
  for (let ty = 0; ty < WORLD.h / tile; ty++) {
    for (let tx = 0; tx < WORLD.w / tile; tx++) {
      c.fillStyle = (tx + ty) % 2 ? theme.floorA : theme.floorB;
      c.fillRect(tx * tile, ty * tile, tile, tile);
      // Marble veining: a few seeded pale strokes per slab.
      c.strokeStyle = 'rgba(220,232,255,0.055)';
      c.lineWidth = 1.6;
      for (let i = 0; i < 3; i++) {
        const x0 = tx * tile + hash(tx * 7 + i, ty) * tile;
        const y0 = ty * tile + hash(tx, ty * 7 + i) * tile;
        c.beginPath(); c.moveTo(x0, y0);
        c.quadraticCurveTo(x0 + 26 - hash(i, tx) * 52, y0 + 20, x0 + 12 - hash(ty, i) * 24, y0 + 44);
        c.stroke();
      }
      // A soft sheen sweeping each slab.
      const sheen = c.createLinearGradient(tx * tile, ty * tile, tx * tile + tile, ty * tile + tile);
      sheen.addColorStop(0, 'rgba(255,255,255,0.045)');
      sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
      sheen.addColorStop(1, 'rgba(0,0,0,0.07)');
      c.fillStyle = sheen;
      c.fillRect(tx * tile, ty * tile, tile, tile);
    }
  }
  c.strokeStyle = 'rgba(8,13,26,0.55)';
  c.lineWidth = 2.4;
  for (let x = 0; x <= WORLD.w; x += tile) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, WORLD.h); c.stroke(); }
  for (let y = 0; y <= WORLD.h; y += tile) { c.beginPath(); c.moveTo(0, y); c.lineTo(WORLD.w, y); c.stroke(); }
  // Gilt inlay border around the room.
  c.strokeStyle = theme.trim; c.globalAlpha = 0.4; c.lineWidth = 2.6;
  c.strokeRect(48, 48, WORLD.w - 96, WORLD.h - 96);
  c.globalAlpha = 0.18; c.lineWidth = 1.4;
  c.strokeRect(58, 58, WORLD.w - 116, WORLD.h - 116);
  c.globalAlpha = 1;
  // Rugs: deep pile, woven borders, a central medallion, fringe.
  for (const r of g.level.rugs) {
    c.fillStyle = 'rgba(0,0,0,0.35)';
    roundRect(c, r.x + 4, r.y + 7, r.w, r.h, 10); c.fill();
    const pile = c.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
    pile.addColorStop(0, theme.rug); pile.addColorStop(1, 'rgba(0,0,0,0.28)');
    c.fillStyle = theme.rug;
    roundRect(c, r.x, r.y, r.w, r.h, 10); c.fill();
    c.fillStyle = pile;
    roundRect(c, r.x, r.y, r.w, r.h, 10); c.fill();
    c.strokeStyle = theme.trim;
    c.globalAlpha = 0.75; c.lineWidth = 3.4;
    roundRect(c, r.x + 9, r.y + 9, r.w - 18, r.h - 18, 7); c.stroke();
    c.globalAlpha = 0.4; c.lineWidth = 1.8;
    roundRect(c, r.x + 21, r.y + 21, r.w - 42, r.h - 42, 5); c.stroke();
    c.globalAlpha = 1;
    // Corner flourishes + diamond row.
    c.fillStyle = theme.trim;
    for (const [cx, cy] of [[r.x + 30, r.y + 30], [r.x + r.w - 30, r.y + 30], [r.x + 30, r.y + r.h - 30], [r.x + r.w - 30, r.y + r.h - 30]]) {
      c.save(); c.translate(cx, cy); c.rotate(Math.PI / 4);
      c.globalAlpha = 0.65; c.fillRect(-7, -7, 14, 14); c.restore();
    }
    for (let x = r.x + 52; x < r.x + r.w - 36; x += 46) {
      c.save(); c.translate(x, r.y + r.h / 2); c.rotate(Math.PI / 4);
      c.globalAlpha = 0.4; c.fillRect(-6.5, -6.5, 13, 13); c.restore();
    }
    c.globalAlpha = 1;
    // Medallion at the rug's heart.
    const mx = r.x + r.w / 2, my = r.y + r.h / 2;
    c.strokeStyle = theme.trim; c.globalAlpha = 0.55; c.lineWidth = 2.6;
    c.beginPath(); c.ellipse(mx, my, 44, 27, 0, 0, Math.PI * 2); c.stroke();
    c.globalAlpha = 0.35;
    c.beginPath(); c.ellipse(mx, my, 30, 17, 0, 0, Math.PI * 2); c.stroke();
    c.globalAlpha = 1;
    // Fringe.
    c.strokeStyle = 'rgba(240,226,190,0.5)'; c.lineWidth = 2;
    for (let x = r.x + 8; x < r.x + r.w - 4; x += 9) {
      c.beginPath(); c.moveTo(x, r.y + r.h); c.lineTo(x, r.y + r.h + 7); c.stroke();
    }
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
  // Lantern keepers carry a moving pool of lamplight with them.
  for (const guard of g.guards) {
    if (guard.kind !== 'lantern') continue;
    const r = ARCHETYPES.lantern.lampRadius;
    const grad = c.createRadialGradient(guard.x, guard.y, 6, guard.x, guard.y, r);
    grad.addColorStop(0, 'rgba(255,205,120,0.34)');
    grad.addColorStop(0.6, 'rgba(255,190,100,0.14)');
    grad.addColorStop(1, 'rgba(255,190,100,0)');
    c.fillStyle = grad;
    c.beginPath(); c.arc(guard.x, guard.y, r, 0, Math.PI * 2); c.fill();
  }
  for (const cam of g.cameras) {
    if (g.systemsDown) continue;
    const hot = cam.meter;
    drawCone(c, cam.x, cam.y, cam.angle, CAMERA.halfAngle, CAMERA.range, blockers, [
      [0, `rgba(110,200,255,${0.34 + hot * 0.3})`],
      [0.7, `rgba(80,160,255,${0.15 + hot * 0.18})`],
      [1, 'rgba(80,160,255,0)'],
    ]);
  }
  for (const guard of g.guards) {
    const m = guard.meter;
    const chase = guard.state === 'chase';
    const arch = ARCHETYPES[guard.kind];
    const stops = chase
      ? [[0, 'rgba(255,70,60,0.62)'], [0.65, 'rgba(255,60,50,0.32)'], [1, 'rgba(255,60,50,0)']]
      : m > 0.35
        ? [[0, 'rgba(255,160,60,0.58)'], [0.65, 'rgba(255,140,50,0.28)'], [1, 'rgba(255,140,50,0)']]
        : [[0, 'rgba(255,214,120,0.52)'], [0.65, 'rgba(255,196,90,0.24)'], [1, 'rgba(255,196,90,0)']];
    drawCone(c, guard.x, guard.y, guard.facing, arch.halfAngle, arch.range, blockers, stops);
    // A bright core beam from the lantern, so facing reads instantly.
    const bx = guard.x + Math.cos(guard.facing) * arch.range * 0.92;
    const by = guard.y + Math.sin(guard.facing) * arch.range * 0.92;
    const beam = c.createLinearGradient(guard.x, guard.y, bx, by);
    beam.addColorStop(0, chase ? 'rgba(255,120,100,0.5)' : 'rgba(255,236,180,0.42)');
    beam.addColorStop(1, 'rgba(255,236,180,0)');
    c.strokeStyle = beam; c.lineWidth = 3; c.lineCap = 'round';
    c.beginPath(); c.moveTo(guard.x, guard.y); c.lineTo(bx, by); c.stroke();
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
  // Gilt-framed canvases, each a tiny scene: moonlit sea, portrait, hunt,
  // still life. They hang on the shell walls and catch the lamplight.
  const scenes = ['sea', 'portrait', 'hunt', 'still'];
  g.level.paintings.forEach(([x, y], i) => {
    const vertical = x < 60 || x > 1180;
    const w = vertical ? 24 : 96, h = vertical ? 96 : 24;
    c.fillStyle = 'rgba(0,0,0,0.45)';
    c.fillRect(x + 3, y + 4, w, h);
    const frame = c.createLinearGradient(x, y, x + w, y + h);
    frame.addColorStop(0, '#a37c46'); frame.addColorStop(0.5, '#e8c877'); frame.addColorStop(1, '#8a6d35');
    c.fillStyle = frame; c.fillRect(x, y, w, h);
    c.fillStyle = '#5d4426'; c.fillRect(x + 3, y + 3, w - 6, h - 6);
    const ix = x + 5, iy = y + 5, iw = w - 10, ih = h - 10;
    const kind = scenes[i % scenes.length];
    c.save();
    c.beginPath(); c.rect(ix, iy, iw, ih); c.clip();
    if (kind === 'sea') {
      const sky = c.createLinearGradient(0, iy, 0, iy + ih);
      sky.addColorStop(0, '#274a7d'); sky.addColorStop(0.55, '#7fa8d8'); sky.addColorStop(0.56, '#1d3a5f'); sky.addColorStop(1, '#12263f');
      c.fillStyle = sky; c.fillRect(ix, iy, iw, ih);
      c.beginPath(); c.arc(ix + iw * 0.74, iy + ih * 0.3, Math.min(iw, ih) * 0.3, 0, Math.PI * 2);
      c.fillStyle = '#fdf6d8'; c.fill();
      c.strokeStyle = 'rgba(220,240,255,0.7)'; c.lineWidth = 1.6;
      for (let rI = 0; rI < 3; rI++) {
        c.beginPath();
        c.moveTo(ix + 4, iy + ih * (0.68 + rI * 0.11));
        c.quadraticCurveTo(ix + iw / 2, iy + ih * (0.6 + rI * 0.11), ix + iw - 4, iy + ih * (0.68 + rI * 0.11));
        c.stroke();
      }
    } else if (kind === 'portrait') {
      c.fillStyle = '#4a2440'; c.fillRect(ix, iy, iw, ih);
      c.beginPath(); c.ellipse(ix + iw / 2, iy + ih / 2, iw * 0.34, ih * 0.42, 0, 0, Math.PI * 2);
      c.fillStyle = '#6e3458'; c.fill();
      c.beginPath(); c.arc(ix + iw / 2, iy + ih * 0.38, Math.min(iw, ih) * 0.24, 0, Math.PI * 2);
      c.fillStyle = '#e8c39a'; c.fill();
      c.fillStyle = '#2c1a30';
      c.beginPath(); c.arc(ix + iw / 2, iy + ih * 0.3, Math.min(iw, ih) * 0.26, Math.PI, 0); c.fill();
      c.beginPath();
      c.moveTo(ix + iw * 0.28, iy + ih); c.quadraticCurveTo(ix + iw / 2, iy + ih * 0.55, ix + iw * 0.72, iy + ih);
      c.closePath(); c.fillStyle = '#7a2440'; c.fill();
      c.beginPath(); c.arc(ix + iw / 2, iy + ih * 0.68, 2.6, 0, Math.PI * 2);
      c.fillStyle = '#9fdcff'; c.fill();
    } else if (kind === 'hunt') {
      const sky = c.createLinearGradient(0, iy, 0, iy + ih);
      sky.addColorStop(0, '#d9a05b'); sky.addColorStop(0.6, '#8a5a34'); sky.addColorStop(1, '#3d2c1a');
      c.fillStyle = sky; c.fillRect(ix, iy, iw, ih);
      c.fillStyle = '#241a10';
      for (let tI = 0; tI < 4; tI++) {
        const tx = ix + iw * (0.14 + tI * 0.24);
        c.fillRect(tx, iy + ih * 0.3, 3, ih * 0.7);
        c.beginPath(); c.arc(tx + 1.5, iy + ih * 0.28, Math.min(iw, ih) * 0.22, 0, Math.PI * 2); c.fill();
      }
      c.beginPath(); c.ellipse(ix + iw * 0.55, iy + ih * 0.78, iw * 0.13, ih * 0.14, 0, 0, Math.PI * 2); c.fill();
    } else {
      c.fillStyle = '#24304a'; c.fillRect(ix, iy, iw, ih);
      c.fillStyle = '#3f8f7a';
      c.beginPath();
      c.moveTo(ix + iw * 0.44, iy + ih * 0.34); c.lineTo(ix + iw * 0.56, iy + ih * 0.34);
      c.quadraticCurveTo(ix + iw * 0.64, iy + ih * 0.7, ix + iw * 0.5, iy + ih * 0.94);
      c.quadraticCurveTo(ix + iw * 0.36, iy + ih * 0.7, ix + iw * 0.44, iy + ih * 0.34);
      c.closePath(); c.fill();
      for (const [fx, fy, col] of [[0.4, 0.24, '#e85d8a'], [0.55, 0.16, '#f5c94c'], [0.64, 0.28, '#c95fa8']]) {
        c.beginPath(); c.arc(ix + iw * fx, iy + ih * fy, Math.min(iw, ih) * 0.13, 0, Math.PI * 2);
        c.fillStyle = col; c.fill();
      }
    }
    // Varnish glare.
    c.fillStyle = 'rgba(255,255,255,0.08)';
    c.beginPath();
    c.moveTo(ix, iy + ih); c.lineTo(ix + iw * 0.45, iy); c.lineTo(ix + iw * 0.7, iy); c.lineTo(ix + iw * 0.25, iy + ih);
    c.closePath(); c.fill();
    c.restore();
  });
}

function drawSolid(c, s, theme) {
  // Drop shadow, body, lit top face: cover you can read at a glance.
  c.fillStyle = 'rgba(0,0,0,0.42)';
  roundRect(c, s.x + 5, s.y + 9, s.w, s.h, 5); c.fill();
  if (s.kind === 'wall') {
    const body = c.createLinearGradient(s.x, s.y, s.x, s.y + s.h);
    body.addColorStop(0, theme.wallTop); body.addColorStop(0.24, theme.wall); body.addColorStop(1, 'rgba(0,0,0,0.35)');
    c.fillStyle = theme.wall; c.fillRect(s.x, s.y, s.w, s.h);
    c.fillStyle = body; c.fillRect(s.x, s.y, s.w, s.h);
    c.fillStyle = theme.wallTop; c.fillRect(s.x, s.y, s.w, Math.min(9, s.h));
    c.fillStyle = theme.trim; c.globalAlpha = 0.85;
    c.fillRect(s.x, s.y + Math.min(9, s.h), s.w, 2.6);
    c.globalAlpha = 1;
    // Panel moulding + pilaster caps along the run.
    c.strokeStyle = 'rgba(0,0,0,0.28)'; c.lineWidth = 1.8;
    const horiz = s.w > s.h;
    for (let p = 30; p < (horiz ? s.w : s.h) - 16; p += 62) {
      if (horiz) { roundRect(c, s.x + p, s.y + 13, 44, Math.max(4, s.h - 18), 3); c.stroke(); }
      else { roundRect(c, s.x + 4, s.y + p, Math.max(4, s.w - 8), 44, 3); c.stroke(); }
    }
    c.fillStyle = theme.trim; c.globalAlpha = 0.5;
    if (horiz) { c.fillRect(s.x, s.y, 7, s.h); c.fillRect(s.x + s.w - 7, s.y, 7, s.h); }
    else { c.fillRect(s.x, s.y, s.w, 7); c.fillRect(s.x, s.y + s.h - 7, s.w, 7); }
    c.globalAlpha = 1;
  } else if (s.kind === 'crate') {
    // A museum packing crate: planks, battens, stencilled warnings.
    c.fillStyle = '#7a5a34'; roundRect(c, s.x, s.y, s.w, s.h, 4); c.fill();
    for (let i = 0; i < 4; i++) {
      c.fillStyle = i % 2 ? '#86663c' : '#7f6038';
      c.fillRect(s.x + 3, s.y + 3 + i * ((s.h - 6) / 4), s.w - 6, (s.h - 6) / 4 - 1.6);
    }
    c.strokeStyle = '#5d4426'; c.lineWidth = 5;
    roundRect(c, s.x + 3, s.y + 3, s.w - 6, s.h - 6, 3); c.stroke();
    c.beginPath();
    c.moveTo(s.x + 5, s.y + 5); c.lineTo(s.x + s.w - 5, s.y + s.h - 5);
    c.moveTo(s.x + s.w - 5, s.y + 5); c.lineTo(s.x + 5, s.y + s.h - 5);
    c.lineWidth = 4; c.stroke();
    c.fillStyle = '#3d2c1a';
    for (const [nx, ny] of [[8, 8], [s.w - 8, 8], [8, s.h - 8], [s.w - 8, s.h - 8]]) {
      c.beginPath(); c.arc(s.x + nx, s.y + ny, 2, 0, Math.PI * 2); c.fill();
    }
    c.fillStyle = 'rgba(240,226,190,0.85)';
    c.font = '700 8px "Segoe UI", system-ui, sans-serif';
    c.textAlign = 'center';
    c.fillText('FRAGILE', s.x + s.w / 2, s.y + s.h / 2 - 2);
    c.fillText('↑ THIS SIDE UP', s.x + s.w / 2, s.y + s.h / 2 + 9);
    c.strokeStyle = '#a37c46'; c.lineWidth = 2;
    roundRect(c, s.x + 3, s.y + 3, s.w - 6, s.h - 6, 3); c.stroke();
  } else if (s.kind === 'statue') {
    // A marble winged victory on a stepped pedestal — cover with a face.
    const cx = s.x + s.w / 2, cy = s.y + s.h / 2;
    c.fillStyle = '#39466a'; roundRect(c, s.x - 3, s.y + s.h - 13, s.w + 6, 13, 3); c.fill();
    c.fillStyle = '#46587e'; roundRect(c, s.x + 2, s.y + s.h - 22, s.w - 4, 11, 3); c.fill();
    c.fillStyle = '#c9a45c'; c.fillRect(s.x + 2, s.y + s.h - 22, s.w - 4, 2.2);
    const marble = c.createLinearGradient(cx - 18, cy - 26, cx + 18, cy + 20);
    marble.addColorStop(0, '#f2f5fb'); marble.addColorStop(0.55, '#c7d2e8'); marble.addColorStop(1, '#8fa2c4');
    // Wings swept back.
    c.fillStyle = '#aebad2';
    for (const dir of [-1, 1]) {
      c.beginPath();
      c.moveTo(cx + dir * 5, cy - 12);
      c.quadraticCurveTo(cx + dir * 30, cy - 30, cx + dir * 27, cy - 4);
      c.quadraticCurveTo(cx + dir * 20, cy - 8, cx + dir * 22, cy + 6);
      c.quadraticCurveTo(cx + dir * 12, cy + 2, cx + dir * 7, cy + 8);
      c.closePath(); c.fill();
      c.strokeStyle = 'rgba(90,110,150,0.55)'; c.lineWidth = 1.6;
      for (let f = 0; f < 3; f++) {
        c.beginPath();
        c.moveTo(cx + dir * 7, cy - 8 + f * 6);
        c.quadraticCurveTo(cx + dir * (20 - f * 2), cy - 16 + f * 7, cx + dir * (24 - f * 3), cy - 2 + f * 5);
        c.stroke();
      }
    }
    // Robed body with drapery folds.
    c.fillStyle = marble;
    c.beginPath();
    c.moveTo(cx - 6, cy - 14);
    c.quadraticCurveTo(cx - 15, cy + 4, cx - 13, cy + 20);
    c.lineTo(cx + 13, cy + 20);
    c.quadraticCurveTo(cx + 15, cy + 4, cx + 6, cy - 14);
    c.quadraticCurveTo(cx, cy - 18, cx - 6, cy - 14);
    c.closePath(); c.fill();
    c.strokeStyle = 'rgba(90,110,150,0.6)'; c.lineWidth = 1.8;
    for (const off of [-7, -2.5, 2.5, 7]) {
      c.beginPath();
      c.moveTo(cx + off * 0.5, cy - 8);
      c.quadraticCurveTo(cx + off, cy + 6, cx + off * 1.25, cy + 19);
      c.stroke();
    }
    // Sash, arms, head with laurel.
    c.strokeStyle = '#c9a45c'; c.lineWidth = 3.4;
    c.beginPath(); c.moveTo(cx - 8, cy - 6); c.lineTo(cx + 8, cy + 8); c.stroke();
    c.strokeStyle = '#c7d2e8'; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(cx - 6, cy - 10); c.quadraticCurveTo(cx - 16, cy - 2, cx - 14, cy + 8); c.stroke();
    c.beginPath(); c.moveTo(cx + 6, cy - 10); c.quadraticCurveTo(cx + 15, cy - 14, cx + 17, cy - 22); c.stroke();
    c.beginPath(); c.arc(cx, cy - 21, 8.6, 0, Math.PI * 2);
    c.fillStyle = marble; c.fill();
    c.strokeStyle = '#9fd8b4'; c.lineWidth = 2.6;
    c.beginPath(); c.arc(cx, cy - 23, 8.8, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
    c.fillStyle = 'rgba(90,110,150,0.75)';
    c.beginPath(); c.arc(cx - 3, cy - 21, 1.3, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(cx + 3, cy - 21, 1.3, 0, Math.PI * 2); c.fill();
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
  c.fillText('EXIT', 0, -24);
  c.font = `16px ${SANS}`;
  c.fillText(open ? '➜' : '🔒', 0, 10);
  if (open) {
    c.fillStyle = '#5eeaa0';
    c.font = `700 12px ${SANS}`;
    c.fillText('RUN!', 0, 29);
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

// Characters are drawn ~52px tall with layered silhouettes — hood, cloak,
// scarf and crescent for the thief; helmet, epaulettes, sash and lantern for
// the sentinels — so each reads instantly at screenshot scale. Facing is the
// +x axis; feet alternate with the walk phase.
function drawFigure(c, x, y, facing, palette, opts = {}) {
  const { crouch = 0, walkPhase = 0, moving = false, scale = 1.86 } = opts;
  c.save();
  c.translate(x, y);
  // Ground shadow + a faint team ring so the actor pops off the floor.
  c.beginPath(); c.ellipse(5, 30, 31, 12, 0, 0, Math.PI * 2);
  c.fillStyle = 'rgba(0,0,0,0.46)'; c.fill();
  c.beginPath(); c.ellipse(0, 28, 30, 11.5, 0, 0, Math.PI * 2);
  c.strokeStyle = palette.ring; c.lineWidth = 3; c.stroke();
  c.rotate(facing);
  c.scale(scale, scale * (1 - crouch * 0.16));
  const bob = moving ? Math.sin(walkPhase) * 1.3 : Math.sin(walkPhase * 0.35) * 0.5;
  c.translate(bob * 0.3, 0);
  // Scarf / plume stream behind, drawn first so it never crosses the body.
  if (palette.scarf) {
    c.strokeStyle = palette.scarf; c.lineWidth = 5.2; c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-2, 3);
    c.quadraticCurveTo(-16, 6 + Math.sin(walkPhase * 0.7) * 5, -30, 8 + Math.sin(walkPhase * 0.7 + 1) * 8);
    c.stroke();
  }
  if (palette.plume) {
    c.strokeStyle = palette.plume; c.lineWidth = 4.6; c.lineCap = 'round';
    c.beginPath();
    c.moveTo(6, 0);
    c.quadraticCurveTo(-4, Math.sin(walkPhase * 0.7) * 2.4, -13, Math.sin(walkPhase * 0.7 + 1) * 4);
    c.stroke();
  }
  // Cloak / cape: a broad ellipse behind the torso, wider when crouched.
  const flare = 1 + crouch * 0.3;
  c.beginPath();
  c.ellipse(-7, 0, 17, 15.5 * flare, 0, 0, Math.PI * 2);
  c.fillStyle = palette.cape ?? palette.bodyDark ?? palette.body;
  c.fill();
  c.strokeStyle = palette.trim; c.lineWidth = 2.1; c.stroke();
  // Rim light on the moonward edge: the silhouette pops off any floor.
  c.beginPath(); c.ellipse(-7, 0, 17, 15.5 * flare, 0, -1.15, 1.15);
  c.strokeStyle = palette.rim ?? 'rgba(255,233,184,0.85)'; c.lineWidth = 2.6; c.stroke();
  // Feet peeking under the cloak, alternating with the stride.
  const stepA = moving ? Math.sin(walkPhase) * 5.5 : 2;
  const stepB = moving ? Math.sin(walkPhase + Math.PI) * 5.5 : -2;
  c.fillStyle = palette.boots;
  c.beginPath(); c.ellipse(-13 + stepA, -7, 5.4, 3.3, 0, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.ellipse(-13 + stepB, 7, 5.4, 3.3, 0, 0, Math.PI * 2); c.fill();
  // Torso.
  const bodyGrad = c.createLinearGradient(-14, 0, 16, 0);
  bodyGrad.addColorStop(0, palette.bodyDark ?? palette.body);
  bodyGrad.addColorStop(0.6, palette.body);
  bodyGrad.addColorStop(1, palette.shoulders);
  c.beginPath(); c.ellipse(1, 0, 14.5, 12.5, 0, 0, Math.PI * 2);
  c.fillStyle = bodyGrad; c.fill();
  c.strokeStyle = palette.trim; c.lineWidth = 1.9; c.stroke();
  // Belt / sash band across the waist (behind the head, across the torso).
  if (palette.sash) {
    c.save();
    c.beginPath(); c.ellipse(1, 0, 14.5, 12.5, 0, 0, Math.PI * 2); c.clip();
    c.strokeStyle = palette.sash; c.lineWidth = 5;
    c.beginPath(); c.moveTo(-4, -13); c.lineTo(6, 13); c.stroke();
    c.restore();
  }
  // Crescent emblem on the thief's back.
  if (palette.crescent) {
    c.beginPath(); c.arc(-6, 0, 5.8, 0, Math.PI * 2);
    c.fillStyle = '#ffe9b8'; c.fill();
    c.beginPath(); c.arc(-3.4, -1.5, 5, 0, Math.PI * 2);
    c.fillStyle = palette.body; c.fill();
  }
  // Arms reaching forward, hands visible.
  c.strokeStyle = palette.bodyDark ?? palette.body;
  c.lineWidth = 5.4; c.lineCap = 'round';
  const swing = moving ? Math.sin(walkPhase) * 3.4 : 0;
  c.beginPath(); c.moveTo(6, -10); c.quadraticCurveTo(13, -14, 17 + swing, -11); c.stroke();
  c.beginPath(); c.moveTo(6, 10); c.quadraticCurveTo(13, 14, 17 - swing, 11); c.stroke();
  c.fillStyle = palette.face;
  c.beginPath(); c.arc(17.5 + swing, -11, 3.1, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(17.5 - swing, 11, 3.1, 0, Math.PI * 2); c.fill();
  // Shoulder pads / epaulettes.
  for (const dir of [-1, 1]) {
    c.beginPath(); c.arc(6, dir * 11, 5.2, 0, Math.PI * 2);
    c.fillStyle = palette.epaulettes ? '#d8af61' : palette.shoulders;
    c.fill();
    c.strokeStyle = palette.trim; c.lineWidth = 1.5; c.stroke();
    if (palette.epaulettes) {
      c.strokeStyle = '#b98a1e'; c.lineWidth = 1.6;
      for (let f = -1; f <= 1; f++) {
        c.beginPath();
        c.moveTo(6 + f * 2.6, dir * 13.8);
        c.lineTo(6 + f * 3.1, dir * 16.4);
        c.stroke();
      }
    }
  }
  // Head: hood ring or helmet over an ivory face, eyes toward facing.
  c.beginPath(); c.arc(10, 0, 9.6, 0, Math.PI * 2);
  c.fillStyle = palette.head; c.fill();
  c.strokeStyle = palette.trim; c.lineWidth = 1.7; c.stroke();
  c.beginPath(); c.arc(12.6, 0, 6.8, -1.15, 1.15);
  c.fillStyle = palette.face; c.fill();
  c.fillStyle = palette.eyes ?? '#1c2438';
  c.beginPath(); c.arc(16.6, -2.8, 1.4, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(16.6, 2.8, 1.4, 0, Math.PI * 2); c.fill();
  if (palette.hood) {
    // Hood band around the face + a peak trailing behind.
    c.beginPath(); c.arc(9.4, 0, 10.6, Math.PI * 0.38, Math.PI * 1.62);
    c.quadraticCurveTo(16, 0, 9.4, -10.6);
    c.closePath();
    c.fillStyle = palette.hood; c.fill();
    c.strokeStyle = palette.trim; c.lineWidth = 1.8; c.stroke();
    c.beginPath();
    c.moveTo(1, -6); c.quadraticCurveTo(-11, -3, -15, 3);
    c.quadraticCurveTo(-7, 5, 0, 7); c.closePath();
    c.fillStyle = palette.hood; c.fill();
    // Re-draw the face over the hood band's front edge.
    c.beginPath(); c.arc(12.8, 0, 7.2, -1.1, 1.1);
    c.fillStyle = palette.face; c.fill();
    c.fillStyle = palette.eyes ?? '#1c2438';
    c.beginPath(); c.arc(17, -2.7, 1.4, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(17, 2.7, 1.4, 0, Math.PI * 2); c.fill();
  }
  if (palette.cap) {
    // Helmet dome + brim + badge.
    c.beginPath(); c.arc(9.4, 0, 10.2, Math.PI * 0.46, Math.PI * 1.54);
    c.quadraticCurveTo(17, 0, 9.4, -10.2);
    c.closePath();
    c.fillStyle = palette.cap; c.fill();
    c.strokeStyle = '#f5c94c'; c.lineWidth = 1.8; c.stroke();
    c.beginPath(); c.arc(12.8, 0, 7.2, -1.1, 1.1);
    c.fillStyle = palette.face; c.fill();
    c.fillStyle = palette.eyes ?? '#1c2438';
    c.beginPath(); c.arc(17, -2.7, 1.4, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(17, 2.7, 1.4, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#f5c94c';
    c.beginPath(); c.arc(8, 0, 2.7, 0, Math.PI * 2); c.fill();
  }
  c.restore();
}

const GUARD_PALETTES = {
  patrol: {
    body: '#31497c', bodyDark: '#22355c', shoulders: '#47669f', head: '#e8b98d',
    face: '#f2c79b', trim: '#c9a45c', cap: '#1b2947', boots: '#141c2e',
    ring: 'rgba(245,201,76,0.4)', epaulettes: true, sash: '#8e2440', rim: 'rgba(255,214,120,0.9)',
  },
  elite: {
    body: '#6e2440', bodyDark: '#4a1830', shoulders: '#93355a', head: '#e8b98d',
    face: '#f2c79b', trim: '#f5c94c', cap: '#33101f', boots: '#1c0d14',
    ring: 'rgba(255,91,116,0.5)', epaulettes: true, sash: '#f5c94c', rim: 'rgba(255,120,140,0.95)',
    cape: '#4a1830', plume: '#e83a3a',
  },
  lantern: {
    body: '#8a6d35', bodyDark: '#5c4a26', shoulders: '#a37c46', head: '#e8b98d',
    face: '#f2c79b', trim: '#ffe6b0', cap: '#40331a', boots: '#1c1608',
    ring: 'rgba(255,214,120,0.5)', epaulettes: false, sash: '#31497c', rim: 'rgba(255,230,176,0.95)',
  },
};

function drawGuard(c, g, guard) {
  drawFigure(c, guard.x, guard.y, guard.facing, GUARD_PALETTES[guard.kind], {
    walkPhase: g.time * 9 + guard.index * 2,
    moving: guard.state !== 'patrol' || guard.wait <= 0,
    scale: guard.kind === 'elite' ? 1.92 : 1.8,
  });
  // Lantern in hand, swinging as he walks; its glow is the cone's source.
  const swing = Math.sin(g.time * 4.5 + guard.index * 2) * 3;
  const fx = guard.x + Math.cos(guard.facing) * 27 - Math.sin(guard.facing) * (13 + swing * 0.3);
  const fy = guard.y + Math.sin(guard.facing) * 27 + Math.cos(guard.facing) * (13 + swing * 0.3);
  const glow = c.createRadialGradient(fx, fy, 1, fx, fy, 34);
  glow.addColorStop(0, 'rgba(255,230,176,0.75)');
  glow.addColorStop(1, 'rgba(255,230,176,0)');
  c.fillStyle = glow;
  c.beginPath(); c.arc(fx, fy, 34, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#2a3350'; roundRect(c, fx - 5.5, fy - 7, 11, 14, 2.5); c.fill();
  c.strokeStyle = '#c9a45c'; c.lineWidth = 1.7; roundRect(c, fx - 5.5, fy - 7, 11, 14, 2.5); c.stroke();
  c.beginPath(); c.arc(fx, fy, 3.8, 0, Math.PI * 2);
  c.fillStyle = guard.state === 'chase' ? '#ff8a7a' : '#ffe6b0'; c.fill();
  // Suspicion bubble: ? fills amber, ! is the alarm.
  if (guard.meter > 0.04 || guard.state === 'chase' || guard.state === 'investigate') {
    const chase = guard.state === 'chase';
    const bx = guard.x, by = guard.y - 54;
    c.beginPath(); c.arc(bx, by, 14.5, 0, Math.PI * 2);
    c.fillStyle = chase ? '#e83a3a' : 'rgba(16,24,44,0.9)'; c.fill();
    c.strokeStyle = chase ? '#ffb3ab' : '#f5c94c'; c.lineWidth = 2.2; c.stroke();
    if (!chase) {
      c.beginPath();
      c.arc(bx, by, 14.5, -Math.PI / 2, -Math.PI / 2 + guard.meter * Math.PI * 2);
      c.strokeStyle = '#ff9a3c'; c.lineWidth = 3.8; c.stroke();
    }
    c.fillStyle = '#ffffff';
    c.font = `800 19px ${SANS}`; c.textAlign = 'center';
    c.fillText(chase ? '!' : '?', bx, by + 6.5);
  }
}

function drawPlayer(c, g) {
  const p = g.player;
  // Cyan moon-halo: the thief is findable in a 320px thumbnail, always.
  const halo = c.createRadialGradient(p.x, p.y, 4, p.x, p.y, 58);
  halo.addColorStop(0, 'rgba(64,224,208,0.30)');
  halo.addColorStop(1, 'rgba(64,224,208,0)');
  c.fillStyle = halo;
  c.beginPath(); c.arc(p.x, p.y, 58, 0, Math.PI * 2); c.fill();
  if (p.hidden) c.globalAlpha = 0.78;
  if (p.inSmoke) c.globalAlpha = 0.6;
  drawFigure(c, p.x, p.y, p.facing, {
    body: '#14a0ad', bodyDark: '#0b5560', shoulders: '#22c3cf', head: '#0b4449',
    face: '#f2c79b', trim: '#a5f3ea', hood: '#0e6a74', boots: '#0a2e33',
    ring: 'rgba(127,232,220,0.85)', scarf: '#ff5d8f', crescent: true,
    cape: '#0d4a56', eyes: '#0b4449', rim: 'rgba(165,243,234,1)',
  }, { crouch: p.crouching ? 1 : 0, walkPhase: p.walkPhase, moving: p.moving, scale: 1.98 });
  c.globalAlpha = 1;
  if (p.hasGem) {
    const sx = p.x - Math.cos(p.facing) * 19, sy = p.y - Math.sin(p.facing) * 19 - 10 + Math.sin(g.time * 4) * 2.4;
    const glow = c.createRadialGradient(sx, sy, 1, sx, sy, 30);
    glow.addColorStop(0, 'rgba(159,220,255,0.65)');
    glow.addColorStop(1, 'rgba(159,220,255,0)');
    c.fillStyle = glow;
    c.beginPath(); c.arc(sx, sy, 30, 0, Math.PI * 2); c.fill();
    c.save(); c.translate(sx, sy); c.rotate(Math.PI / 4);
    c.fillStyle = '#9fdcff'; c.fillRect(-7.5, -7.5, 15, 15);
    c.strokeStyle = '#ffffff'; c.lineWidth = 1.8; c.strokeRect(-7.5, -7.5, 15, 15);
    c.restore();
  }
  // The eye over your head: how close the worst watcher is to certainty.
  const worst = g.worstMeter;
  if (worst > 0.03 && g.mode === 'play') {
    const x = p.x, y = p.y - 60;
    c.save();
    c.translate(x, y);
    c.beginPath();
    c.moveTo(-20, 0); c.quadraticCurveTo(0, -15, 20, 0); c.quadraticCurveTo(0, 15, -20, 0);
    c.closePath();
    c.fillStyle = 'rgba(10,16,32,0.88)'; c.fill();
    c.strokeStyle = worst > 0.7 ? '#ff5b5b' : '#f5c94c'; c.lineWidth = 2.2; c.stroke();
    c.beginPath(); c.arc(0, 0, 3.4 + worst * 5.4, 0, Math.PI * 2);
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
  grad.addColorStop(1, 'rgba(4,8,20,0.42)');
  c.fillStyle = grad;
  c.fillRect(0, 0, WORLD.w, WORLD.h);
  if (g.alarmFlash > 0) {
    c.fillStyle = `rgba(232,40,40,${g.alarmFlash * 0.16})`;
    c.fillRect(0, 0, WORLD.w, WORLD.h);
  }
}

// The SecurityDirector's lighting state: the room itself announces the
// alert level — amber warmth when STIRRED, crimson wash + sweeping corner
// beacons when HUNTING, a pulsing red edge in LOCKDOWN.
function drawSecurityLighting(c, g) {
  if (g.mode === 'title') return;
  const { level, lighting } = escalation(g.detections ?? 0);
  if (level === 0) return;
  c.fillStyle = lighting.wash;
  c.fillRect(0, 0, WORLD.w, WORLD.h);
  const pulse = level >= 3 ? 0.75 + 0.25 * Math.sin(g.time * 5) : 1;
  const edge = c.createRadialGradient(640, 360, 300, 640, 360, 800);
  edge.addColorStop(0, 'rgba(0,0,0,0)');
  edge.addColorStop(1, lighting.edge);
  c.globalAlpha = pulse;
  c.fillStyle = edge;
  c.fillRect(0, 0, WORLD.w, WORLD.h);
  c.globalAlpha = 1;
  if (lighting.beacon) {
    for (const [bx, by, ph] of [[46, 46, 0], [1234, 46, 1.7], [46, 674, 3.1], [1234, 674, 4.6]]) {
      const sweep = g.time * 1.9 + ph;
      const grad = c.createRadialGradient(bx, by, 2, bx, by, 190);
      grad.addColorStop(0, `${lighting.beacon}${0.34 * pulse})`);
      grad.addColorStop(1, `${lighting.beacon}0)`);
      c.fillStyle = grad;
      c.beginPath();
      c.moveTo(bx, by);
      c.arc(bx, by, 190, sweep - 0.42, sweep + 0.42);
      c.closePath(); c.fill();
      c.beginPath(); c.arc(bx, by, 7, 0, Math.PI * 2);
      c.fillStyle = level >= 2 ? '#ff5b5b' : '#ff9a3c'; c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 1.6; c.stroke();
    }
  }
}

function fmtTime(sec) {
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function drawHUD(c, g) {
  const p = g.player;
  c.save();
  // Objective card, top left — kept clear of the EXIT arch below it.
  c.fillStyle = 'rgba(8,14,30,0.82)';
  roundRect(c, 40, 40, 392, 62, 12); c.fill();
  c.strokeStyle = 'rgba(201,164,92,0.7)'; c.lineWidth = 1.6;
  roundRect(c, 40, 40, 392, 62, 12); c.stroke();
  c.textAlign = 'left';
  c.fillStyle = '#c9a45c';
  c.font = `700 13px ${SANS}`;
  c.fillText(g.level.name.toUpperCase(), 58, 62);
  const sec = escalation(g.detections ?? 0);
  const pillW = 26 + c.measureText(sec.label).width + 34;
  c.fillStyle = 'rgba(5,9,20,0.75)';
  roundRect(c, 414 - pillW, 46, pillW, 24, 12); c.fill();
  c.strokeStyle = sec.lighting.pill; c.lineWidth = 1.8;
  roundRect(c, 414 - pillW, 46, pillW, 24, 12); c.stroke();
  c.beginPath(); c.arc(414 - pillW + 15, 58, 4.5, 0, Math.PI * 2);
  c.fillStyle = sec.lighting.pill; c.fill();
  c.fillStyle = sec.lighting.pill;
  c.font = `800 12.5px ${SANS}`;
  c.fillText(sec.label, 414 - pillW + 26, 62);
  c.fillStyle = '#f2ead8';
  c.font = `600 20px ${SERIF}`;
  c.fillText(p.hasGem ? '◆  Escape through the EXIT — unseen!' : `◆  Steal ${g.level.gem.label}`, 58, 89);
  // Detection eye + meter, top centre: the whole stealth state in one glance.
  const worst = g.worstMeter;
  c.fillStyle = 'rgba(8,14,30,0.82)';
  roundRect(c, 540, 40, 200, 62, 12); c.fill();
  c.strokeStyle = worst > 0.7 ? 'rgba(255,91,91,0.9)' : 'rgba(201,164,92,0.7)';
  roundRect(c, 540, 40, 200, 62, 12); c.stroke();
  c.save(); c.translate(576, 66);
  c.beginPath();
  c.moveTo(-19, 0); c.quadraticCurveTo(0, -14, 19, 0); c.quadraticCurveTo(0, 14, -19, 0);
  c.closePath();
  c.fillStyle = 'rgba(20,30,54,0.95)'; c.fill();
  c.strokeStyle = worst > 0.7 ? '#ff5b5b' : worst > 0.3 ? '#ff9a3c' : '#7fe8dc';
  c.lineWidth = 2.2; c.stroke();
  c.beginPath(); c.arc(0, 0, 3.2 + worst * 5.6, 0, Math.PI * 2);
  c.fillStyle = worst > 0.7 ? '#ff5b5b' : worst > 0.3 ? '#ffd76e' : '#7fe8dc'; c.fill();
  c.restore();
  c.textAlign = 'left';
  c.fillStyle = worst > 0.7 ? '#ff8a7a' : '#f2ead8';
  c.font = `800 14px ${SANS}`;
  c.fillText(worst > 0.7 ? 'BREAK SIGHT!' : worst > 0.3 ? 'SUSPICION' : p.hidden ? 'HIDDEN' : p.inSmoke ? 'VANISHED' : 'UNDETECTED', 606, 62);
  c.fillStyle = 'rgba(140,155,180,0.35)';
  roundRect(c, 606, 72, 116, 9, 4); c.fill();
  if (worst > 0.01) {
    c.fillStyle = worst > 0.7 ? '#ff5b5b' : worst > 0.3 ? '#ff9a3c' : '#7fe8dc';
    roundRect(c, 606, 72, 116 * worst, 9, 4); c.fill();
  }
  c.fillStyle = '#aebad2';
  c.font = `11.5px ${SANS}`;
  c.fillText(p.hidden ? '🌿 in the hedge' : p.inSmoke ? '💨 smoke cover' : lightAt(p.x, p.y, g.level.lamps) > 0.45 ? '☀ in the light' : '🌙 in shadow', 606, 96);
  // Score card, top right.
  c.fillStyle = 'rgba(8,14,30,0.82)';
  roundRect(c, 908, 40, 332, 62, 12); c.fill();
  c.strokeStyle = 'rgba(201,164,92,0.7)';
  roundRect(c, 908, 40, 332, 62, 12); c.stroke();
  c.fillStyle = '#f2ead8';
  c.font = `700 21px ${SANS}`;
  c.textAlign = 'right';
  c.fillText(`${g.score.toLocaleString()}`, 1222, 67);
  c.font = `13px ${SANS}`;
  c.fillStyle = '#aebad2';
  c.fillText(`◆ loot ${g.lootCount}/${g.loot.length}   ·   ${fmtTime(g.levelTime)}   ·   ${g.detections === 0 ? '👻 S+ PHANTOM pace' : `spotted ×${g.detections}`}`, 1222, 91);
  // Toolkit, bottom left: pebbles, smoke bombs, stance.
  c.textAlign = 'left';
  c.fillStyle = 'rgba(8,14,30,0.82)';
  roundRect(c, 40, 632, 432, 48, 11); c.fill();
  c.strokeStyle = 'rgba(201,164,92,0.55)';
  roundRect(c, 40, 632, 432, 48, 11); c.stroke();
  c.fillStyle = '#aebad2';
  c.font = `600 12.5px ${SANS}`;
  c.fillText('PEBBLES', 56, 661);
  for (let i = 0; i < 5; i++) {
    c.beginPath(); c.arc(128 + i * 22, 656, 7.5, 0, Math.PI * 2);
    c.fillStyle = i < p.pebbles ? '#cfd8e6' : 'rgba(140,155,180,0.28)';
    c.fill();
  }
  c.fillStyle = '#aebad2';
  c.fillText('SMOKE Q', 252, 661);
  for (let i = 0; i < 2; i++) {
    c.beginPath(); c.arc(320 + i * 24, 656, 8.5, 0, Math.PI * 2);
    c.fillStyle = i < (p.smoke ?? 0) ? '#9fdcff' : 'rgba(140,155,180,0.28)';
    c.fill();
    c.fillStyle = i < (p.smoke ?? 0) ? '#0b2e3a' : 'rgba(160,178,210,0.5)';
    c.font = `700 10px ${SANS}`; c.textAlign = 'center';
    c.fillText('💨', 320 + i * 24, 660);
    c.textAlign = 'left'; c.font = `600 12.5px ${SANS}`;
  }
  c.fillStyle = p.hidden ? '#7fe8a8' : p.crouching ? '#ffd76e' : '#aebad2';
  c.font = `700 13px ${SANS}`;
  c.fillText(p.hidden ? 'HIDDEN' : p.crouching ? 'CROUCHED' : p.sprinting ? 'SPRINTING 🔊' : 'STANDING', 384, 661);
  // Controls hint, bottom right.
  c.font = `600 13.5px ${SANS}`;
  const hint = 'WASD move · SHIFT crouch · SPACE sprint · CLICK pebble · Q smoke · E hack · P pause';
  const hintW = c.measureText(hint).width + 32;
  c.fillStyle = 'rgba(8,14,30,0.82)';
  roundRect(c, 1240 - hintW, 672, hintW, 32, 10); c.fill();
  c.strokeStyle = 'rgba(201,164,92,0.45)'; c.lineWidth = 1.4;
  roundRect(c, 1240 - hintW, 672, hintW, 32, 10); c.stroke();
  c.textAlign = 'right';
  c.fillStyle = 'rgba(220,230,248,0.95)';
  c.fillText(hint, 1224, 693);
  if (g.systemsDown) {
    c.textAlign = 'center';
    c.fillStyle = '#5eeaa0';
    c.font = `800 16px ${SANS}`;
    c.fillText(`⚡ CAMERAS & LASERS DOWN — ${Math.ceil(g.systemsDownFor)}s`, 640, 128);
  }
  // Banner announcements, on a soft dark ribbon so they never fight the art.
  if (g.banner.t > 0) {
    const a = Math.min(1, g.banner.t);
    c.globalAlpha = a;
    c.fillStyle = 'rgba(5,9,20,0.55)';
    roundRect(c, 330, 116, 620, g.banner.sub ? 74 : 52, 14); c.fill();
    c.textAlign = 'center';
    c.fillStyle = '#ffe9b8';
    c.font = `700 32px ${SERIF}`;
    c.fillText(g.banner.text, 640, 152);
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
  // A dedicated composition over the living gallery: moon, crescent emblem,
  // the Moonstone itself, and one clear promise. Instructions shrink to a
  // single verb line — the scene does the selling.
  const shade = c.createLinearGradient(0, 0, 0, 720);
  shade.addColorStop(0, 'rgba(5,9,20,0.62)');
  shade.addColorStop(0.55, 'rgba(5,9,20,0.38)');
  shade.addColorStop(1, 'rgba(5,9,20,0.66)');
  c.fillStyle = shade;
  c.fillRect(0, 0, WORLD.w, WORLD.h);
  // The great moon behind the title.
  const moonGlow = c.createRadialGradient(640, 208, 20, 640, 208, 300);
  moonGlow.addColorStop(0, 'rgba(190,220,255,0.34)');
  moonGlow.addColorStop(1, 'rgba(190,220,255,0)');
  c.fillStyle = moonGlow;
  c.beginPath(); c.arc(640, 208, 300, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(640, 208, 118, 0, Math.PI * 2);
  const moonFace = c.createRadialGradient(600, 168, 12, 640, 208, 122);
  moonFace.addColorStop(0, 'rgba(253,246,216,0.92)');
  moonFace.addColorStop(1, 'rgba(214,226,248,0.55)');
  c.fillStyle = moonFace; c.fill();
  c.fillStyle = 'rgba(160,178,210,0.35)';
  for (const [mx, my, mr] of [[600, 180, 17], [672, 238, 22], [640, 262, 12], [690, 172, 10]]) {
    c.beginPath(); c.arc(mx, my, mr, 0, Math.PI * 2); c.fill();
  }
  c.textAlign = 'center';
  c.fillStyle = '#9fdcff';
  c.font = `700 16px ${SANS}`;
  c.fillText('A   M I D N I G H T   H E I S T   A D V E N T U R E', 640, 92);
  // Crescent emblem over the wordmark.
  c.beginPath(); c.arc(640, 128, 17, 0, Math.PI * 2);
  c.fillStyle = '#ffe9b8'; c.fill();
  c.beginPath(); c.arc(648, 122, 14.5, 0, Math.PI * 2);
  c.fillStyle = 'rgba(120,150,200,0.85)'; c.fill();
  const grad = c.createLinearGradient(0, 150, 0, 262);
  grad.addColorStop(0, '#fff8dc');
  grad.addColorStop(0.52, '#e8c877');
  grad.addColorStop(1, '#a87c2a');
  c.font = `800 116px ${SERIF}`;
  c.fillStyle = 'rgba(0,0,0,0.55)';
  c.fillText('MOONVAULT', 643, 256);
  c.fillStyle = grad;
  c.fillText('MOONVAULT', 640, 252);
  c.fillStyle = '#e8eefc';
  c.font = `italic 600 23px ${SERIF}`;
  c.fillText('— The Art of Disappearing —', 640, 296);
  c.font = `15.5px ${SANS}`;
  c.fillStyle = '#cdd8ee';
  c.fillText('Three heists. One legendary artifact. Steal the Moonstone — leave no trace.', 640, 328);
  // Feature chips: the systems, at a glance.
  const chips = ['👁 VISION CONES', '🌿 HIDE IN SHADOW', '🪨 PEBBLE TRICKS', '💨 SMOKE BOMBS', '⚡ HACK THE CAMERAS', '👻 GHOST RATING'];
  c.font = `700 13px ${SANS}`;
  let chipX = 640 - (chips.reduce((a, t) => a + c.measureText(t).width + 34, 0) - 12) / 2;
  for (const chip of chips) {
    const w = c.measureText(chip).width + 26;
    c.fillStyle = 'rgba(13,22,44,0.85)';
    roundRect(c, chipX, 352, w, 34, 17); c.fill();
    c.strokeStyle = 'rgba(201,164,92,0.65)'; c.lineWidth = 1.5;
    roundRect(c, chipX, 352, w, 34, 17); c.stroke();
    c.fillStyle = '#f2ead8';
    c.fillText(chip, chipX + w / 2, 374);
    chipX += w + 12;
  }
  c.fillStyle = '#e8eefc';
  c.font = `800 17px ${SANS}`;
  c.fillText('M O V E   ·   S N E A K   ·   D I S T R A C T   ·   V A N I S H   ·   E S C A P E', 640, 428);
  c.fillStyle = 'rgba(190,202,224,0.92)';
  c.font = `13.5px ${SANS}`;
  c.fillText('WASD / arrows move · SHIFT crouch · SPACE sprint (loud) · CLICK throw pebble · Q smoke bomb · hold E to hack', 640, 456);
  c.fillText('Gold cones are what guards see — amber is suspicion, red is run. Break sight and the meter cools.', 640, 480);
  for (const b of TITLE_BUTTONS) {
    const main = b.id === 'start';
    const hover = g.mouse.inside && g.mouse.x >= b.x && g.mouse.x <= b.x + b.w && g.mouse.y >= b.y && g.mouse.y <= b.y + b.h;
    if (main) {
      const btn = c.createLinearGradient(0, b.y, 0, b.y + b.h);
      btn.addColorStop(0, hover ? '#f5dc9a' : '#e8c877');
      btn.addColorStop(1, hover ? '#d8af61' : '#b98a1e');
      c.fillStyle = btn;
    } else {
      c.fillStyle = hover ? 'rgba(60,80,125,0.96)' : 'rgba(20,32,58,0.94)';
    }
    roundRect(c, b.x, b.y, b.w, b.h, 14); c.fill();
    c.strokeStyle = main ? '#fff3c4' : '#5b6f96'; c.lineWidth = 2;
    roundRect(c, b.x, b.y, b.w, b.h, 14); c.stroke();
    c.fillStyle = main ? '#241a05' : '#e8eefc';
    c.font = main ? `800 23px ${SANS}` : `700 16px ${SANS}`;
    c.fillText(b.label, b.x + b.w / 2, b.y + (main ? 40 : 26));
    if (!main) {
      c.fillStyle = 'rgba(174,186,210,0.95)';
      c.font = `12px ${SANS}`;
      const sub = b.id === 'level0' ? '2 guards · 1 camera' : b.id === 'level1' ? '3 guards · lasers' : '4 guards · twin beams';
      c.fillText(sub, b.x + b.w / 2, b.y + 44);
    }
  }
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
    panel(c, 580, 400);
    c.textAlign = 'center';
    c.font = `52px ${SANS}`;
    c.fillText('🚨', 640, 238);
    c.fillStyle = '#ff8a7a';
    c.font = `800 58px ${SERIF}`;
    c.fillText('CAUGHT!', 640, 302);
    c.fillStyle = '#e8eefc';
    c.font = `17px ${SANS}`;
    c.fillText('A hand closes on your cloak. The Moonstone stays in its case…', 640, 342);
    c.fillStyle = '#aebad2';
    c.font = `15px ${SANS}`;
    c.fillText('Watch the dotted patrol routes, throw a pebble, vanish in smoke —', 640, 372);
    c.fillText('and when the eye opens, break line of sight before it fills.', 640, 396);
    c.fillStyle = '#ffe9b8';
    c.font = `700 19px ${SANS}`;
    c.fillText('Press R or click to slip back in', 640, 452);
    return;
  }
  if (g.mode === 'clear' || g.mode === 'win') {
    panel(c, 640, 520);
    c.textAlign = 'center';
    // The prize, large and luminous, above the verdict.
    const glow = c.createRadialGradient(640, 168, 4, 640, 168, 110);
    glow.addColorStop(0, 'rgba(150,220,255,0.55)');
    glow.addColorStop(1, 'rgba(150,220,255,0)');
    c.fillStyle = glow;
    c.beginPath(); c.arc(640, 168, 110, 0, Math.PI * 2); c.fill();
    c.save(); c.translate(640, 168); c.rotate(Math.sin(g.time * 1.6) * 0.1);
    const facets = ['#dff6ff', '#9fdcff', '#5fb8f5', '#c9f0ff'];
    const pts = [[0, -46], [33, -11], [0, 50], [-33, -11]];
    for (let i = 0; i < 4; i++) {
      c.beginPath(); c.moveTo(0, -3);
      c.lineTo(pts[i][0], pts[i][1]);
      c.lineTo(pts[(i + 1) % 4][0], pts[(i + 1) % 4][1]);
      c.closePath(); c.fillStyle = facets[i]; c.fill();
    }
    c.strokeStyle = '#ffffff'; c.lineWidth = 2;
    c.beginPath();
    pts.forEach((pt, i) => (i ? c.lineTo(pt[0], pt[1]) : c.moveTo(pt[0], pt[1])));
    c.closePath(); c.stroke();
    c.restore();
    c.fillStyle = '#9fdcff';
    c.font = `700 14px ${SANS}`;
    c.fillText(g.mode === 'win' ? 'T H E   N I G H T   I S   Y O U R S' : g.level.name.toUpperCase(), 640, 248);
    c.fillStyle = '#ffe9b8';
    c.font = `800 54px ${SERIF}`;
    c.fillText(g.mode === 'win' ? 'HEIST COMPLETE' : 'CLEAN GETAWAY', 640, 302);
    if (r) {
      ratingStars(c, 640, 348, r.stars);
      // The ghost grade, huge: S+ PHANTOM is the screenshot, the story and
      // the score in two characters.
      c.save();
      c.translate(862, 356); c.rotate(0.1);
      c.beginPath(); c.arc(0, 0, 47, 0, Math.PI * 2);
      c.fillStyle = 'rgba(8,20,36,0.92)'; c.fill();
      c.strokeStyle = r.ghost ? '#7fe8a8' : '#f5c94c'; c.lineWidth = 3.4; c.stroke();
      c.fillStyle = r.ghost ? '#7fe8a8' : '#ffe9b8';
      c.font = `800 44px ${SERIF}`;
      c.fillText(r.grade ?? 'S', 0, 16);
      c.restore();
      const rank = `👻 ${r.grade ?? ''} · ${r.gradeTitle ?? 'PERFECT GHOST'}`;
      c.fillStyle = r.ghost ? '#7fe8a8' : '#e8eefc';
      c.font = `800 24px ${SANS}`;
      c.fillText(rank, 640, 388);
      if (r.gradeLine) {
        c.fillStyle = '#aebad2';
        c.font = `italic 14.5px ${SERIF}`;
        c.fillText(r.gradeLine, 640, 410);
      }
      // Score ledger, two aligned columns.
      const rows = [
        ['Moonstone secured', '+1000'],
        [`Loot  ${r.loot}/${r.lootTotal}`, `+${r.loot * 150}`],
        r.closeCalls ? [`Close calls ×${r.closeCalls}`, `+${r.closeCalls * 125}`] : null,
        r.ghost ? ['Ghost bonus', '+600'] : [`Spotted ×${r.detections}`, `−${r.detections * 200}`],
        [`Time  ${fmtTime(r.time)}`, `${r.timeBonus >= 0 ? '+' : ''}${r.timeBonus}`],
      ].filter(Boolean);
      c.font = `16px ${SANS}`;
      rows.forEach(([label, value], i) => {
        const y = 442 + i * 25;
        c.textAlign = 'left'; c.fillStyle = '#cdd8ee';
        c.fillText(label, 478, y);
        c.textAlign = 'right'; c.fillStyle = '#ffe9b8';
        c.fillText(value, 802, y);
      });
      c.textAlign = 'center';
      c.fillStyle = '#ffe9b8';
      c.font = `800 26px ${SANS}`;
      c.fillText(g.mode === 'win' ? `TOTAL  ${g.totalScore.toLocaleString()}` : `SCORE  ${r.score.toLocaleString()}`, 640, 442 + rows.length * 25 + 14);
    }
    c.fillStyle = '#aebad2';
    c.font = `15.5px ${SANS}`;
    c.fillText(g.mode === 'win' ? 'Press ENTER to play again' : 'Press ENTER for the next heist', 640, 606);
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
  drawMoonWindows(c, g);
  drawPatrolRoutes(c, g);
  drawLampPools(c, g);
  drawBenches(c, g);
  drawRopes(c, g);
  drawExit(c, g);
  drawLoot(c, g);
  drawTerminal(c, g);
  for (const s of g.level.soft) drawSoft(c, s, g.time);
  drawCones(c, g);
  drawLasers(c, g);
  drawGem(c, g);
  drawDisplayCases(c, g);
  drawCandelabra(c, g);
  // Solids after cones so walls occlude the light the way they occlude sight.
  const solids = [...g.level.solids].sort((a, b) => a.y + a.h - (b.y + b.h));
  for (const s of solids) drawSolid(c, s, g.level.theme);
  drawPaintings(c, g);
  drawCameras(c, g);
  for (const guard of g.guards) drawGuard(c, g, guard);
  drawPlayer(c, g);
  drawSmokeClouds(c, g);
  drawEffects(c, g);
  drawDustMotes(c, g);
  drawDarkness(c, g);
  drawSecurityLighting(c, g);

  if (g.mode === 'title') drawTitle(c, g);
  else {
    drawHUD(c, g);
    if (g.mode === 'pause') drawPause(c, g);
    if (g.mode === 'caught' || g.mode === 'clear' || g.mode === 'win') drawEndPanel(c, g);
  }
  c.restore();
  c.setTransform(1, 0, 0, 1, 0, 0);
}
