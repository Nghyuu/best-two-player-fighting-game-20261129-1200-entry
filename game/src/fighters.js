// fighters.js — the two fighters: who they are and what their bodies do.
// KOBAR, the slow heavy ember knight, and RAKA, the fast storm monk.
// Original characters drawn entirely in canvas code.
var FIGHTERS = {
  kobar: {
    key: 'kobar',
    name: 'KOBAR',
    title: 'Ember Knight',
    tagline: 'Slow. Heavy. Unstoppable.',
    walkSpeed: 2.5,
    jumpV: -13.6,
    width: 72,
    height: 118,
    colors: {
      armor: '#c33d12',
      armorDark: '#5e1f0a',
      trim: '#ffb347',
      cloth: '#2e1a12',
      skin: '#e8b48a',
      helm: '#8a2a08',
      glow: '#ff7a1a',
    },
  },
  raka: {
    key: 'raka',
    name: 'RAKA',
    title: 'Storm Monk',
    tagline: 'Fast hands. Faster feet.',
    walkSpeed: 3.7,
    jumpV: -15.2,
    width: 60,
    height: 108,
    colors: {
      armor: '#0f7d7a',
      armorDark: '#0a3d4d',
      trim: '#bfefff',
      cloth: '#123a5c',
      skin: '#d9a06f',
      helm: '#e8f6ff',
      glow: '#37d6e8',
    },
  },
};

// makeFighter builds a fresh combatant for a match. x is the centre, y the feet.
function makeFighter(defKey, slot) {
  var def = FIGHTERS[defKey];
  return {
    def: def,
    slot: slot, // 0 = left player, 1 = right player
    x: slot === 0 ? 300 : 660,
    y: CFG.GROUND,
    vx: 0,
    vy: 0,
    w: def.width,
    h: def.height,
    hp: CFG.MAX_HP,
    shownHp: CFG.MAX_HP, // drains behind hp for the HUD lag bar
    facing: slot === 0 ? 1 : -1,
    state: 'intro', // intro | idle | walk | jump | block | attack | hit | ko | win
    stateT: 0,
    move: null, // active move key from MOVES, or null
    moveT: 0, // frames since the move started
    hasHit: false,
    rounds: 0,
    onGround: true,
    flash: 0, // white hit-flash frames
    ai: false, // practice mode: CPU drives this fighter
    aiT: 0,
    aiPlan: 'approach',
  };
}

function resetFighterForRound(f) {
  f.x = f.slot === 0 ? 300 : 660;
  f.y = CFG.GROUND;
  f.vx = 0;
  f.vy = 0;
  f.hp = CFG.MAX_HP;
  f.shownHp = CFG.MAX_HP;
  f.facing = f.slot === 0 ? 1 : -1;
  f.state = 'intro';
  f.stateT = 0;
  f.move = null;
  f.moveT = 0;
  f.hasHit = false;
  f.onGround = true;
  f.flash = 0;
}

// A fighter's hurt box: [left, top, right, bottom] in stage space.
function hurtBox(f) {
  var top = f.state === 'ko' ? f.y - 26 : f.y - f.h;
  return [f.x - f.w / 2, top, f.x + f.w / 2, f.y];
}
