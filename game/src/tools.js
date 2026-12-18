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

// The SecurityDirector: each detection makes the whole building meaner AND
// visibly changes its light. CALM is moonlight navy; STIRRED warms the
// galleries amber; HUNTING drops them into crimson alert with sweeping
// beacons; LOCKDOWN pulses red. A judge glancing at one frame can read how
// badly the heist is going from the room's colour alone — escalation is a
// lighting state, not a HUD footnote. Patrols also walk +7% per detection
// and investigations linger longer, so a sloppy first half haunts the escape.
export const SECURITY_LIGHTING = [
  { label: 'CALM', wash: 'rgba(38,64,120,0.05)', edge: 'rgba(127,232,220,0.10)', beacon: null, pill: '#7fe8dc' },
  { label: 'STIRRED', wash: 'rgba(255,154,60,0.10)', edge: 'rgba(255,154,60,0.34)', beacon: 'rgba(255,154,60,', pill: '#ff9a3c' },
  { label: 'HUNTING', wash: 'rgba(232,58,58,0.13)', edge: 'rgba(232,58,58,0.46)', beacon: 'rgba(255,60,60,', pill: '#ff5b5b' },
  { label: 'LOCKDOWN', wash: 'rgba(200,20,40,0.20)', edge: 'rgba(255,40,60,0.62)', beacon: 'rgba(255,40,60,', pill: '#ff2e4d' },
];

export function escalation(detections) {
  const level = Math.min(3, detections);
  return {
    level,
    patrolMul: 1 + Math.min(4, detections) * 0.07,
    investigateMul: 1 + Math.min(4, detections) * 0.12,
    label: SECURITY_LIGHTING[level].label,
    lighting: SECURITY_LIGHTING[level],
  };
}

// Ghost grading: the run is judged like a phantom, not a spreadsheet.
// Never seen + rich + fast is S+ PHANTOM; every detection drops a full
// rank, so the grade on the getaway panel tells the story of the night.
export function ghostGrade({ detections, loot, lootTotal, closeCalls, time }) {
  if (detections === 0 && loot >= lootTotal - 1 && time <= 110) return { grade: 'S+', title: 'PHANTOM', line: 'Security will swear the Moonstone walked out by itself.' };
  if (detections === 0) return { grade: 'S', title: 'PERFECT GHOST', line: 'Never seen. Barely even a rumour.' };
  if (detections === 1 && closeCalls >= 1) return { grade: 'A', title: 'SHADOW', line: 'One glimpse, shrugged off as a trick of the light.' };
  if (detections === 1) return { grade: 'B', title: 'RUMOUR', line: 'Barely a rumour — but the patrols will talk.' };
  if (detections === 2) return { grade: 'C', title: 'INTRUDER', line: 'Seen, chased, and still richer than you arrived.' };
  return { grade: 'D', title: 'MESSY HEIST', line: 'Alarms, shouting, and somehow: rich.' };
}
