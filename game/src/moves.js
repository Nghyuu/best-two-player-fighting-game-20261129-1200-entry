// moves.js — every attack in the game: reach, speed, damage, recovery.
// The match-up lives here: KOBAR wins at long range with slow, heavy swings;
// RAKA wins up close with fast jabs and a lunging dash.
var MOVES = {
  kobar: {
    jab: {
      label: 'Ember Jab',
      startup: 6, active: 4, recovery: 11,
      reach: 82, height: 34, lift: 78,
      dmg: 5, chip: 1, knockback: 3.2, hitstop: 4, stun: 14, power: 0,
    },
    heavy: {
      label: 'Cinder Cleave',
      startup: 16, active: 6, recovery: 26,
      reach: 126, height: 44, lift: 82,
      dmg: 12, chip: 2, knockback: 7.5, hitstop: 9, stun: 26, power: 1,
    },
    special: {
      label: 'Flame Wave',
      startup: 20, active: 4, recovery: 32,
      reach: 92, height: 40, lift: 70,
      dmg: 9, chip: 2, knockback: 6, hitstop: 8, stun: 22, power: 2,
      projectile: true, // launches a travelling ember wave on the active frame
    },
  },
  raka: {
    jab: {
      label: 'Storm Jab',
      startup: 4, active: 3, recovery: 7,
      reach: 68, height: 30, lift: 76,
      dmg: 4, chip: 1, knockback: 2.4, hitstop: 3, stun: 11, power: 0,
    },
    heavy: {
      label: 'Gale Kick',
      startup: 12, active: 5, recovery: 17,
      reach: 104, height: 36, lift: 62,
      dmg: 9, chip: 2, knockback: 5.5, hitstop: 7, stun: 20, power: 1,
    },
    special: {
      label: 'Tempest Dash',
      startup: 10, active: 9, recovery: 19,
      reach: 74, height: 38, lift: 72,
      dmg: 8, chip: 1, knockback: 8, hitstop: 8, stun: 22, power: 2,
      dash: 9.5, // lunges forward through the active frames
    },
  },
};

// The attack box of a fighter mid-swing, or null when no active frames.
function attackBox(f) {
  if (f.state !== 'attack' || !f.move) return null;
  var m = MOVES[f.def.key][f.move];
  var t = f.moveT;
  if (t < m.startup || t >= m.startup + m.active) return null;
  var front = f.x + (f.facing * f.w) / 2;
  var left = f.facing === 1 ? front : front - m.reach;
  var top = f.y - m.lift - m.height / 2;
  return [left, top, left + m.reach, top + m.height];
}

function moveTotal(m) {
  return m.startup + m.active + m.recovery;
}
