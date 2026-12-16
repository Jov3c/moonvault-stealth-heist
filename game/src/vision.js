// Vision geometry for Moonvault: raycast vision cones that are clipped by
// walls, crates and hedges, plus the line-of-sight test the detection system
// uses. A cone is drawn exactly as far as the guard can really see, so what
// the player reads on screen is the truth of the simulation.

export const TAU = Math.PI * 2;

export function angleLerp(a, b, t) {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return a + d * t;
}

export function angleDiff(a, b) {
  let d = Math.abs((a - b) % TAU);
  return d > Math.PI ? TAU - d : d;
}

export const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);

// Distance from (ox,oy) along angle to the nearest blocker rect, capped.
function rayHit(ox, oy, angle, blockers, maxDist) {
  const dx = Math.cos(angle), dy = Math.sin(angle);
  let best = maxDist;
  for (const r of blockers) {
    // Slab test for ray vs axis-aligned rect.
    let tmin = 0, tmax = best;
    if (Math.abs(dx) < 1e-9) { if (ox < r.x || ox > r.x + r.w) continue; }
    else {
      let t1 = (r.x - ox) / dx, t2 = (r.x + r.w - ox) / dx;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
      if (tmin > tmax) continue;
    }
    if (Math.abs(dy) < 1e-9) { if (oy < r.y || oy > r.y + r.h) continue; }
    else {
      let t1 = (r.y - oy) / dy, t2 = (r.y + r.h - oy) / dy;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
      if (tmin > tmax) continue;
    }
    if (tmin > 0.01 && tmin < best) best = tmin;
  }
  return best;
}

// Polygon points for a vision cone: origin plus a fan of ray endpoints.
export function conePolygon(x, y, facing, halfAngle, range, blockers, rays = 26) {
  const pts = [{ x, y }];
  for (let i = 0; i <= rays; i++) {
    const a = facing - halfAngle + (2 * halfAngle * i) / rays;
    const d = rayHit(x, y, a, blockers, range);
    pts.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d });
  }
  return pts;
}

// Segment vs rect intersection (for line of sight and laser beams).
export function segmentHitsRect(x1, y1, x2, y2, r) {
  const dx = x2 - x1, dy = y2 - y1;
  let tmin = 0, tmax = 1;
  if (Math.abs(dx) < 1e-9) { if (x1 < r.x || x1 > r.x + r.w) return false; }
  else {
    let t1 = (r.x - x1) / dx, t2 = (r.x + r.w - x1) / dx;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
    if (tmin > tmax) return false;
  }
  if (Math.abs(dy) < 1e-9) { if (y1 < r.y || y1 > r.y + r.h) return false; }
  else {
    let t1 = (r.y - y1) / dy, t2 = (r.y + r.h - y1) / dy;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
    if (tmin > tmax) return false;
  }
  return tmax > 0.02 && tmin < 0.98;
}

export function hasLineOfSight(x1, y1, x2, y2, blockers) {
  for (const r of blockers) if (segmentHitsRect(x1, y1, x2, y2, r)) return false;
  return true;
}

// How lit a point is, 0 (deep shadow) to 1 (centre of a lamp pool).
export function lightAt(x, y, lamps) {
  let best = 0;
  for (const l of lamps) {
    const d = dist(x, y, l.x, l.y);
    if (d < l.r) best = Math.max(best, 1 - d / l.r);
  }
  return best;
}

export function pointInRect(x, y, r, pad = 0) {
  return x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad && y <= r.y + r.h + pad;
}
