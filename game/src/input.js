// input.js — keyboard for both players, mouse menu buttons, and the
// practice-mode CPU that drives player 2 until a human takes over.
var Input = (function () {
  var keys = {}; // currently held, by e.code
  var pressed = {}; // pressed this frame, by e.code (cleared each frame)
  var p2Human = false; // becomes true the first time a P2 key is pressed

  var P1 = {
    left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
    jab: 'KeyF', heavy: 'KeyG', special: 'KeyH',
  };
  var P2 = {
    left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
    jab: 'Comma', heavy: 'Period', special: 'Slash',
  };
  var P2_CODES = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Comma', 'Period', 'Slash'];

  var GAME_KEYS = ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyF', 'KeyG', 'KeyH',
    'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Comma', 'Period', 'Slash',
    'Space', 'Enter', 'KeyR', 'KeyM', 'Digit1', 'Digit2'];

  function onKeyDown(e) {
    if (GAME_KEYS.indexOf(e.code) !== -1) e.preventDefault();
    if (!e.repeat) pressed[e.code] = true;
    keys[e.code] = true;
    if (P2_CODES.indexOf(e.code) !== -1) p2Human = true;
    AudioFX.unlock();
  }

  function onKeyUp(e) {
    keys[e.code] = false;
  }

  // Read one player's held/pressed buttons into a plain intent object.
  function readPlayer(map) {
    return {
      left: !!keys[map.left],
      right: !!keys[map.right],
      jump: !!pressed[map.jump],
      block: !!keys[map.block],
      jab: !!pressed[map.jab],
      heavy: !!pressed[map.heavy],
      special: !!pressed[map.special],
    };
  }

  function readP1() { return readPlayer(P1); }
  function readP2() { return readPlayer(P2); }

  function wasPressed(code) { return !!pressed[code]; }
  function endFrame() { pressed = {}; }
  function isP2Human() { return p2Human; }
  function resetP2Human() { p2Human = false; }

  // --- Practice CPU: a simple readable opponent. It approaches, pokes when
  // in range, sometimes jumps in, and sometimes blocks an incoming swing.
  function cpuIntent(me, foe) {
    var intent = { left: false, right: false, jump: false, block: false, jab: false, heavy: false, special: false };
    var dist = Math.abs(foe.x - me.x);
    var toward = foe.x > me.x ? 'right' : 'left';
    if (me.aiT <= 0) {
      me.aiT = 10 + Math.floor(Math.random() * 14);
      var roll = Math.random();
      if (foe.state === 'attack' && dist < 170 && roll < 0.45) me.aiPlan = 'block';
      else if (dist > 130) me.aiPlan = roll < 0.12 ? 'jumpIn' : 'approach';
      else if (dist > 95) me.aiPlan = roll < 0.5 ? 'poke' : 'approach';
      else me.aiPlan = roll < 0.55 ? 'jab' : roll < 0.8 ? 'heavy' : 'special';
    }
    me.aiT--;
    if (me.aiPlan === 'block') {
      intent.block = true;
    } else if (me.aiPlan === 'approach' || me.aiPlan === 'poke') {
      intent[toward] = true;
      if (me.aiPlan === 'poke' && dist < 110) intent.jab = true;
    } else if (me.aiPlan === 'jumpIn') {
      intent[toward] = true;
      intent.jump = me.onGround;
    } else if (me.aiPlan === 'jab') {
      if (dist < 95) intent.jab = true; else intent[toward] = true;
    } else if (me.aiPlan === 'heavy') {
      if (dist < 130) intent.heavy = true; else intent[toward] = true;
    } else if (me.aiPlan === 'special') {
      if (dist < 150) intent.special = true; else intent[toward] = true;
    }
    return intent;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  return {
    readP1: readP1,
    readP2: readP2,
    cpuIntent: cpuIntent,
    wasPressed: wasPressed,
    endFrame: endFrame,
    isP2Human: isP2Human,
    resetP2Human: resetP2Human,
  };
})();
