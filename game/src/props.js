// Museum set dressing for Moonvault, all drawn with canvas shapes: glass
// display cases holding named treasures, velvet rope barriers, marble
// benches, candelabra, arched moon-windows that throw light shafts across
// the floor, and dust motes drifting in the lamplight. None of it collides —
// it exists so every room reads as a place worth robbing, and so the dark
// between the light shafts reads as the thief's road.

function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function hash(x, y) {
  let n = (x * 374761393 + y * 668265263) | 0;
  n = (n ^ (n >> 13)) | 0;
  return ((n * 1274126177) >>> 0) / 4294967295;
}

// Arched windows in the north wall + the moonlight shafts they pour in.
// Shafts are drawn with 'lighter' so cones and lamp pools layer over them.
export function drawMoonWindows(c, g) {
  const wins = g.level.decor?.windows ?? [];
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (const x of wins) {
    const grad = c.createLinearGradient(x, 30, x + 190, 470);
    grad.addColorStop(0, 'rgba(150,195,255,0.20)');
    grad.addColorStop(0.6, 'rgba(140,185,255,0.07)');
    grad.addColorStop(1, 'rgba(140,185,255,0)');
    c.fillStyle = grad;
    c.beginPath();
    c.moveTo(x - 44, 34); c.lineTo(x + 44, 34);
    c.lineTo(x + 250, 478); c.lineTo(x + 96, 478);
    c.closePath(); c.fill();
  }
  c.restore();
  for (const x of wins) {
    // Stone arch, mullions, a fat moon behind glass.
    c.fillStyle = '#0d1730';
    c.beginPath();
    c.moveTo(x - 46, 36); c.lineTo(x - 46, -6);
    c.quadraticCurveTo(x, -34, x + 46, -6);
    c.lineTo(x + 46, 36); c.closePath(); c.fill();
    const sky = c.createLinearGradient(0, -30, 0, 36);
    sky.addColorStop(0, '#274a7d'); sky.addColorStop(1, '#7fa8d8');
    c.fillStyle = sky;
    c.beginPath();
    c.moveTo(x - 38, 34); c.lineTo(x - 38, -4);
    c.quadraticCurveTo(x, -26, x + 38, -4);
    c.lineTo(x + 38, 34); c.closePath(); c.fill();
    c.beginPath(); c.arc(x + 14, 2, 13, 0, Math.PI * 2);
    c.fillStyle = '#fdf6d8'; c.fill();
    c.beginPath(); c.arc(x + 8, -2, 11, 0, Math.PI * 2);
    c.fillStyle = 'rgba(90,130,190,0.55)'; c.fill();
    c.fillStyle = '#fff8e0';
    for (let i = 0; i < 7; i++) {
      c.fillRect(x - 32 + hash(x, i) * 62, -14 + hash(i, x) * 40, 2, 2);
    }
    c.strokeStyle = 'rgba(20,32,58,0.9)'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(x, -22); c.lineTo(x, 34); c.stroke();
    c.beginPath(); c.moveTo(x - 38, 12); c.lineTo(x + 38, 12); c.stroke();
    c.strokeStyle = '#c9a45c'; c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(x - 46, 36); c.lineTo(x - 46, -6);
    c.quadraticCurveTo(x, -34, x + 46, -6);
    c.lineTo(x + 46, 36); c.stroke();
  }
}

const ARTIFACTS = {
  vase(c, t) {
    c.fillStyle = '#3f8f7a';
    c.beginPath();
    c.moveTo(-6, -20); c.lineTo(6, -20); c.quadraticCurveTo(15, -6, 12, 8);
    c.quadraticCurveTo(9, 18, 0, 18); c.quadraticCurveTo(-9, 18, -12, 8);
    c.quadraticCurveTo(-15, -6, -6, -20); c.closePath(); c.fill();
    c.strokeStyle = '#f5c94c'; c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(-11, -2); c.quadraticCurveTo(0, 5, 11, -2); c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(-8, -16, 3.4, 26);
  },
  crown(c) {
    c.fillStyle = '#f5c94c';
    c.beginPath();
    c.moveTo(-17, 12); c.lineTo(-17, -8); c.lineTo(-8, 2); c.lineTo(0, -15);
    c.lineTo(8, 2); c.lineTo(17, -8); c.lineTo(17, 12); c.closePath(); c.fill();
    c.fillStyle = '#b98a1e'; c.fillRect(-17, 8, 34, 5);
    for (const [x, col] of [[-11, '#e85d8a'], [0, '#5fb8f5'], [11, '#7fe8a8']]) {
      c.beginPath(); c.arc(x, 3, 3.6, 0, Math.PI * 2); c.fillStyle = col; c.fill();
    }
  },
  mask(c) {
    c.fillStyle = '#e8c877';
    c.beginPath(); c.ellipse(0, 0, 14, 19, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#8a6d35';
    c.beginPath(); c.ellipse(-5.5, -4, 3.4, 2.2, -0.3, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.ellipse(5.5, -4, 3.4, 2.2, 0.3, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#8a6d35'; c.lineWidth = 2.2;
    c.beginPath(); c.arc(0, 7, 6, 0.25, Math.PI - 0.25); c.stroke();
    c.beginPath(); c.moveTo(0, -19); c.lineTo(0, -10); c.stroke();
  },
  sword(c) {
    c.save(); c.rotate(-0.7);
    c.fillStyle = '#dfe9f5';
    c.beginPath(); c.moveTo(-3, 14); c.lineTo(0, -26); c.lineTo(3, 14); c.closePath(); c.fill();
    c.fillStyle = '#c9a45c'; c.fillRect(-11, 13, 22, 4.4);
    c.fillStyle = '#5a3a22'; c.fillRect(-2.6, 17, 5.2, 11);
    c.beginPath(); c.arc(0, 31, 4, 0, Math.PI * 2); c.fillStyle = '#e85d8a'; c.fill();
    c.restore();
  },
  egg(c) {
    const grad = c.createLinearGradient(-12, 0, 12, 0);
    grad.addColorStop(0, '#7a3a6e'); grad.addColorStop(0.5, '#c95fa8'); grad.addColorStop(1, '#5e2a54');
    c.fillStyle = grad;
    c.beginPath(); c.ellipse(0, 0, 12.5, 17, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#f5c94c'; c.lineWidth = 2;
    c.beginPath(); c.ellipse(0, 0, 8, 12.5, 0, 0, Math.PI * 2); c.stroke();
    c.fillStyle = '#ffe9b8';
    for (const [x, y] of [[0, -8], [-5, 2], [5, 2], [0, 9]]) {
      c.beginPath(); c.arc(x, y, 2.2, 0, Math.PI * 2); c.fill();
    }
  },
  chalice(c) {
    c.fillStyle = '#e8c877';
    c.beginPath();
    c.moveTo(-13, -16); c.quadraticCurveTo(-11, 2, 0, 4);
    c.quadraticCurveTo(11, 2, 13, -16); c.closePath(); c.fill();
    c.fillRect(-2.4, 4, 4.8, 10);
    c.beginPath(); c.ellipse(0, 17, 11, 3.4, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#b98a1e'; c.fillRect(-13, -17, 26, 3.4);
    c.beginPath(); c.arc(0, -6, 3.8, 0, Math.PI * 2); c.fillStyle = '#e83a3a'; c.fill();
  },
  orb(c, t) {
    const grad = c.createRadialGradient(-5, -7, 2, 0, 0, 17);
    grad.addColorStop(0, '#eaf7ff'); grad.addColorStop(0.55, '#7fc4f0'); grad.addColorStop(1, '#2a5a9e');
    c.fillStyle = grad;
    c.beginPath(); c.arc(0, -2, 15, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#f5c94c'; c.lineWidth = 2.6;
    c.beginPath(); c.ellipse(0, -2, 19, 6.5, -0.35 + Math.sin(t) * 0.06, 0, Math.PI * 2); c.stroke();
    c.fillStyle = '#39466a'; c.fillRect(-10, 13, 20, 6);
  },
};

// Glass vitrines along the walls, each with a treasure and a brass plaque.
export function drawDisplayCases(c, g) {
  for (const [x, y, kind, label] of g.level.decor?.cases ?? []) {
    c.save(); c.translate(x, y);
    c.fillStyle = 'rgba(0,0,0,0.42)';
    roundRect(c, -36, 22, 78, 16, 6); c.fill();
    // Plinth.
    c.fillStyle = '#2c3a5c'; roundRect(c, -38, 8, 76, 26, 4); c.fill();
    c.fillStyle = '#3d5484'; roundRect(c, -38, 8, 76, 7, 3); c.fill();
    c.fillStyle = '#c9a45c'; c.fillRect(-38, 15, 76, 2.2);
    // Treasure on a cushion.
    c.fillStyle = '#6e2440'; roundRect(c, -20, 0, 40, 9, 4); c.fill();
    c.save(); c.translate(0, -14 + Math.sin(g.time * 1.6 + x * 0.02) * 1.6);
    (ARTIFACTS[kind] ?? ARTIFACTS.vase)(c, g.time);
    c.restore();
    // Glass box with a diagonal shine.
    c.fillStyle = 'rgba(170,220,255,0.10)';
    roundRect(c, -34, -44, 68, 54, 5); c.fill();
    c.strokeStyle = 'rgba(190,230,255,0.55)'; c.lineWidth = 2;
    roundRect(c, -34, -44, 68, 54, 5); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.34)'; c.lineWidth = 5;
    c.beginPath(); c.moveTo(-22, 6); c.lineTo(6, -40); c.stroke();
    c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(-8, 6); c.lineTo(14, -32); c.stroke();
    // Plaque.
    c.fillStyle = '#8a6d35'; roundRect(c, -24, 38, 48, 13, 3); c.fill();
    c.fillStyle = '#fff3c4';
    c.font = '700 8.5px "Segoe UI", system-ui, sans-serif';
    c.textAlign = 'center';
    c.fillText(label, 0, 47.5);
    c.restore();
  }
}

// Velvet ropes on brass stanchions: "do not cross" made visible.
export function drawRopes(c, g) {
  for (const [x1, y1, x2, y2] of g.level.decor?.ropes ?? []) {
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 + 17;
    c.strokeStyle = '#8e2440'; c.lineWidth = 6.5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x1, y1 - 16); c.quadraticCurveTo(mx, my, x2, y2 - 16); c.stroke();
    c.strokeStyle = '#c93a5e'; c.lineWidth = 2.6;
    c.beginPath(); c.moveTo(x1, y1 - 18); c.quadraticCurveTo(mx, my - 2, x2, y2 - 18); c.stroke();
    for (const [x, y] of [[x1, y1], [x2, y2]]) {
      c.beginPath(); c.ellipse(x, y + 8, 11, 4, 0, 0, Math.PI * 2);
      c.fillStyle = 'rgba(0,0,0,0.4)'; c.fill();
      c.fillStyle = '#c9a45c'; c.fillRect(x - 2.6, y - 18, 5.2, 26);
      c.beginPath(); c.arc(x, y - 21, 5.4, 0, Math.PI * 2);
      c.fillStyle = '#f5c94c'; c.fill();
      c.beginPath(); c.ellipse(x, y + 8, 9, 3.4, 0, 0, Math.PI * 2);
      c.fillStyle = '#8a6d35'; c.fill();
    }
  }
}

export function drawBenches(c, g) {
  for (const [x, y, rot] of g.level.decor?.benches ?? []) {
    c.save(); c.translate(x, y); c.rotate(rot ?? 0);
    c.fillStyle = 'rgba(0,0,0,0.4)';
    roundRect(c, -52, -6, 110, 30, 8); c.fill();
    c.fillStyle = '#46587e'; roundRect(c, -56, -15, 112, 30, 8); c.fill();
    c.fillStyle = '#5d74a3'; roundRect(c, -56, -15, 112, 11, 6); c.fill();
    c.strokeStyle = 'rgba(201,164,92,0.8)'; c.lineWidth = 2;
    roundRect(c, -49, -9, 98, 18, 6); c.stroke();
    c.fillStyle = '#2c3a5c';
    c.fillRect(-46, 15, 10, 8); c.fillRect(36, 15, 10, 8);
    c.restore();
  }
}

export function drawCandelabra(c, g) {
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (const [x, y] of g.level.decor?.candelabra ?? []) {
    const grad = c.createRadialGradient(x, y - 26, 3, x, y - 26, 92);
    grad.addColorStop(0, 'rgba(255,196,110,0.34)');
    grad.addColorStop(1, 'rgba(255,196,110,0)');
    c.fillStyle = grad;
    c.beginPath(); c.arc(x, y - 26, 92, 0, Math.PI * 2); c.fill();
  }
  c.restore();
  for (const [x, y] of g.level.decor?.candelabra ?? []) {
    c.save(); c.translate(x, y);
    c.beginPath(); c.ellipse(0, 16, 14, 5, 0, 0, Math.PI * 2);
    c.fillStyle = 'rgba(0,0,0,0.42)'; c.fill();
    c.strokeStyle = '#c9a45c'; c.lineWidth = 3.4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, 14); c.lineTo(0, -22); c.stroke();
    c.beginPath(); c.moveTo(0, -8); c.quadraticCurveTo(-17, -10, -17, -24); c.stroke();
    c.beginPath(); c.moveTo(0, -8); c.quadraticCurveTo(17, -10, 17, -24); c.stroke();
    c.beginPath(); c.ellipse(0, 15, 12, 4, 0, 0, Math.PI * 2);
    c.fillStyle = '#8a6d35'; c.fill();
    for (const [cx, cy] of [[-17, -24], [0, -30], [17, -24]]) {
      c.fillStyle = '#f2ead8'; c.fillRect(cx - 2.6, cy - 9, 5.2, 11);
      const fl = Math.sin(g.time * 9 + cx * 1.7 + x) * 1.3;
      c.beginPath();
      c.ellipse(cx + fl * 0.4, cy - 15, 3.4, 6.4 + fl, fl * 0.06, 0, Math.PI * 2);
      c.fillStyle = '#ffb84c'; c.fill();
      c.beginPath(); c.ellipse(cx + fl * 0.4, cy - 13, 1.7, 3.6, 0, 0, Math.PI * 2);
      c.fillStyle = '#fff3c4'; c.fill();
    }
    c.restore();
  }
}

// Dust motes drifting through the light — cheap atmosphere, seeded so the
// field is stable and only the drift animates.
export function drawDustMotes(c, g) {
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 70; i++) {
    const bx = hash(i, 7) * 1280, by = hash(3, i) * 720;
    const x = bx + Math.sin(g.time * 0.24 + i * 1.7) * 16;
    const y = by + Math.cos(g.time * 0.18 + i * 2.3) * 11;
    const tw = 0.25 + 0.55 * Math.abs(Math.sin(g.time * 0.9 + i * 2.9));
    c.beginPath(); c.arc(x, y, 1.5 + hash(i, i) * 1.6, 0, Math.PI * 2);
    c.fillStyle = `rgba(255,236,190,${0.16 * tw})`;
    c.fill();
  }
  c.restore();
}

// The smoke-bomb cloud: layered puffs that billow out, churn, then thin.
export function drawSmokeClouds(c, g) {
  for (const cl of g.smoke ?? []) {
    const grow = Math.min(1, cl.t * 2.6);
    const fade = cl.life - cl.t < 1.1 ? Math.max(0, (cl.life - cl.t) / 1.1) : 1;
    for (const p of cl.puffs) {
      const churn = Math.sin(g.time * p.drift * 2.2 + p.phase) * 7;
      const x = cl.x + (p.x - cl.x) * grow + churn;
      const y = cl.y + (p.y - cl.y) * grow + Math.cos(g.time * p.drift * 1.8 + p.phase) * 4 - cl.t * 3;
      const r = p.r * (0.55 + grow * 0.65);
      const grad = c.createRadialGradient(x, y - r * 0.25, 2, x, y, r);
      grad.addColorStop(0, `rgba(214,226,240,${0.34 * fade})`);
      grad.addColorStop(0.7, `rgba(168,184,208,${0.22 * fade})`);
      grad.addColorStop(1, 'rgba(150,168,196,0)');
      c.fillStyle = grad;
      c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    }
    c.fillStyle = `rgba(230,240,252,${0.75 * fade})`;
    c.font = '700 11px "Segoe UI", system-ui, sans-serif';
    c.textAlign = 'center';
    c.fillText('💨 VANISHED', cl.x, cl.y - 66 * grow);
  }
}
