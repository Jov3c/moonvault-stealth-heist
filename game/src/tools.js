// The thief's toolkit and the scoring drama around it.
//
// Smoke bombs: two per heist, dropped at your feet (Q). The cloud is real
// cover — watchers inside or behind it cannot build a detection meter, so a
// bomb turns a chase into a vanishing act, at the price of a loud hiss that
// pulls nearby patrols to the spot you vanished from.
//
// Close calls: when the worst detection meter climbs past 0.7 and then cools
// back below 0.25 without an alarm, the game pays a "close call" bonus and
// says so. Risk is a currency here, not just a failure state.
//
// Alarm escalation: every detection makes the building meaner — patrols walk
// faster and investigate longer — so a sloppy first half haunts the escape.

export const SMOKE = { perLevel: 2, radius: 118, seconds: 4.6, hissRadius: 210 };
export const CLOSE_CALL = { armAt: 0.7, payAt: 0.25, bonus: 125 };

export function makeSmokeCloud(x, y) {
  const puffs = [];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + (i % 5) * 0.37;
    const r = 12 + (i % 7) * 13;
    puffs.push({
      x: x + Math.cos(a) * r, y: y + Math.sin(a) * r * 0.72,
      r: 22 + (i % 6) * 7, drift: 0.4 + (i % 4) * 0.22, phase: i * 1.31,
    });
  }
  return { x, y, t: 0, life: SMOKE.seconds, puffs };
}

// True while the player stands inside a live cloud: no meter can build.
export function playerInSmoke(player, clouds) {
  return clouds.some((cl) => {
    const grow = Math.min(1, cl.t * 2.4);
    const fade = cl.life - cl.t < 0.9 ? Math.max(0, (cl.life - cl.t) / 0.9) : 1;
    return Math.hypot(player.x - cl.x, player.y - cl.y) < SMOKE.radius * grow * fade;
  });
}

export function stepSmoke(clouds, dt) {
  for (const cl of clouds) cl.t += dt;
  return clouds.filter((cl) => cl.t < cl.life);
}

// Tracks the worst meter and pays out when a near-discovery cools down.
export function makeCloseCallTracker() {
  return { armed: false, peak: 0, paid: 0 };
}

export function stepCloseCall(tracker, worstMeter, alarmed) {
  if (alarmed) { tracker.armed = false; tracker.peak = 0; return 0; }
  tracker.peak = Math.max(tracker.peak, worstMeter);
  if (worstMeter >= CLOSE_CALL.armAt) tracker.armed = true;
  if (tracker.armed && worstMeter <= CLOSE_CALL.payAt) {
    tracker.armed = false;
    const peak = tracker.peak;
    tracker.peak = 0;
    tracker.paid++;
    return { bonus: CLOSE_CALL.bonus, peak };
  }
  if (worstMeter <= 0.03) tracker.peak = 0;
  return 0;
}

// Each detection: patrols +7% speed, investigations linger longer.
export function escalation(detections) {
  return {
    patrolMul: 1 + Math.min(4, detections) * 0.07,
    investigateMul: 1 + Math.min(4, detections) * 0.12,
    label: detections === 0 ? 'CALM' : detections === 1 ? 'STIRRED' : detections === 2 ? 'HUNTING' : 'LOCKDOWN',
  };
}
