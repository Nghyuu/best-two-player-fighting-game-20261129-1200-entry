// physics.js — the combat engine: movement, gravity, hit detection,
// hitstop, projectiles, sparks, rounds and the timer. No drawing here.
var Physics = (function () {
  var sparks = []; // {x,y,vx,vy,life,max,color,size}
  var projectiles = []; // {x,y,vx,owner,dmg,life}
  var floats = []; // floating combat text {x,y,text,life,color}
  var hitstop = 0;
  var shake = 0;

  function clearFx() {
    sparks = [];
    projectiles = [];
    floats = [];
    hitstop = 0;
    shake = 0;
  }

  function addSpark(x, y, color, n, speed) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2;
      var s = (0.5 + Math.random()) * (speed || 5);
      sparks.push({
        x: x, y: y,
        vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1.5,
        life: 14 + Math.floor(Math.random() * 10), max: 24,
        color: color, size: 2 + Math.random() * 3,
      });
    }
  }

  function addFloat(x, y, text, color) {
    floats.push({ x: x, y: y, text: text, life: 45, color: color });
  }

  function boxesOverlap(a, b) {
    return a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
  }

  function startAttack(f, moveKey) {
    var m = MOVES[f.def.key][moveKey];
    f.state = 'attack';
    f.stateT = 0;
    f.move = moveKey;
    f.moveT = 0;
    f.hasHit = false;
    f.vx = 0;
    AudioFX.playSwing();
  }

  function applyHit(attacker, defender, m, hx, hy) {
    var blocked = defender.state === 'block' && defender.onGround &&
      Math.sign(defender.x - attacker.x) === defender.facing;
    if (blocked) {
      defender.hp = Math.max(0, defender.hp - m.chip);
      defender.vx = attacker.facing * 2.2;
      addSpark(hx, hy, '#7fd4ff', 7, 3.5);
      addFloat(defender.x, defender.y - defender.h - 14, 'BLOCK', '#7fd4ff');
      AudioFX.playBlock();
      hitstop = Math.max(hitstop, 2);
      shake = Math.max(shake, 2);
    } else {
      defender.hp = Math.max(0, defender.hp - m.dmg);
      defender.state = 'hit';
      defender.stateT = 0;
      defender.move = null;
      defender.vx = attacker.facing * m.knockback;
      defender.vy = m.power >= 1 ? -3.2 : 0;
      defender.onGround = defender.vy === 0 ? defender.onGround : false;
      defender.flash = 6;
      addSpark(hx, hy, attacker.def.colors.glow, 10 + m.power * 5, 4 + m.power * 2);
      addSpark(hx, hy, '#ffffff', 4, 3);
      AudioFX.playHit(m.power);
      hitstop = Math.max(hitstop, m.hitstop);
      shake = Math.max(shake, 2 + m.power * 2);
      if (defender.hp <= 0) {
        defender.state = 'ko';
        defender.stateT = 0;
        AudioFX.playKO();
      }
    }
  }

  // One attack's active frames against the other fighter.
  function resolveAttacks(a, b) {
    var box = attackBox(a);
    if (box && !a.hasHit && b.state !== 'ko') {
      if (boxesOverlap(box, hurtBox(b))) {
        a.hasHit = true;
        var m = MOVES[a.def.key][a.move];
        var hx = b.x - a.facing * b.w * 0.3;
        var hy = b.y - m.lift;
        applyHit(a, b, m, hx, hy);
        if (m.projectile) return; // the wave itself is spawned below
      }
    }
    // KOBAR's Flame Wave leaves his hands on the first active frame.
    if (a.state === 'attack' && a.move === 'special' && a.def.key === 'kobar' &&
        a.moveT === MOVES.kobar.special.startup && !a.hasHit) {
      a.hasHit = true; // one wave per swing
      projectiles.push({
        x: a.x + a.facing * 60, y: a.y - 70, vx: a.facing * 7,
        owner: a, dmg: MOVES.kobar.special.dmg, life: 70,
      });
      addSpark(a.x + a.facing * 60, a.y - 70, '#ff7a1a', 8, 3);
    }
  }

  function resolveProjectiles(a, b) {
    for (var i = projectiles.length - 1; i >= 0; i--) {
      var p = projectiles[i];
      p.x += p.vx;
      p.life--;
      addSpark(p.x, p.y, '#ff9a3d', 1, 1);
      if (p.life <= 0 || p.x < 20 || p.x > CFG.W - 20) { projectiles.splice(i, 1); continue; }
      var foe = p.owner === a ? b : a;
      if (foe.state !== 'ko' && boxesOverlap([p.x - 14, p.y - 20, p.x + 14, p.y + 20], hurtBox(foe))) {
        applyHit(p.owner, foe, MOVES.kobar.special, p.x, p.y);
        projectiles.splice(i, 1);
      }
    }
  }

  function stepFighter(f, foe, intent, canAct) {
    if (f.state === 'ko' || f.state === 'win') return;
    if (f.flash > 0) f.flash--;
    var def = f.def;

    // Facing: always turn toward the foe when free to act.
    if (f.state !== 'attack' && f.state !== 'hit') {
      f.facing = foe.x >= f.x ? 1 : -1;
    }

    if (f.state === 'hit') {
      f.stateT++;
      if (f.stateT >= 16) { f.state = 'idle'; f.stateT = 0; }
    } else if (f.state === 'attack') {
      f.moveT++;
      var m = MOVES[def.key][f.move];
      if (m.dash && f.moveT >= m.startup && f.moveT < m.startup + m.active) {
        f.x += f.facing * m.dash;
      }
      if (f.moveT >= moveTotal(m)) {
        f.state = 'idle'; f.stateT = 0; f.move = null; f.moveT = 0;
      }
    } else if (canAct) {
      if (intent.block && f.onGround) {
        if (f.state !== 'block') { f.state = 'block'; f.stateT = 0; }
        f.vx = 0;
      } else {
        if (intent.jab) startAttack(f, 'jab');
        else if (intent.heavy) startAttack(f, 'heavy');
        else if (intent.special) startAttack(f, 'special');
        else if (intent.jump && f.onGround) {
          f.vy = def.jumpV;
          f.onGround = false;
          f.state = 'jump';
          f.stateT = 0;
          AudioFX.playJump();
        } else if (intent.left || intent.right) {
          var dir = intent.left ? -1 : 1;
          f.vx = dir * def.walkSpeed;
          if (f.onGround) { f.state = 'walk'; f.stateT++; }
        } else {
          f.vx = 0;
          if (f.onGround) { f.state = 'idle'; f.stateT++; }
        }
      }
    }

    // Gravity and floor.
    f.vy += CFG.GRAVITY;
    f.x += f.vx;
    f.y += f.vy;
    if (f.y >= CFG.GROUND) {
      f.y = CFG.GROUND;
      f.vy = 0;
      if (!f.onGround) { f.onGround = true; if (f.state === 'jump') { f.state = 'idle'; f.stateT = 0; } }
    }
    if (f.x < CFG.LEFT_WALL) f.x = CFG.LEFT_WALL;
    if (f.x > CFG.RIGHT_WALL) f.x = CFG.RIGHT_WALL;
    // Friction on the ground when not walking.
    if (f.onGround && f.state !== 'walk' && f.state !== 'attack') f.vx *= 0.7;
    if (f.state === 'attack') f.vx = 0;
  }

  // Keep bodies from overlapping: push both apart.
  function separate(a, b) {
    if (a.state === 'ko' || b.state === 'ko') return;
    var minDist = (a.w + b.w) / 2 - 6;
    var dx = b.x - a.x;
    if (Math.abs(dx) < minDist) {
      var push = (minDist - Math.abs(dx)) / 2;
      var dir = dx >= 0 ? 1 : -1;
      a.x -= dir * push;
      b.x += dir * push;
    }
  }

  function stepFx() {
    for (var i = sparks.length - 1; i >= 0; i--) {
      var s = sparks[i];
      s.x += s.vx; s.y += s.vy; s.vy += 0.25; s.life--;
      if (s.life <= 0) sparks.splice(i, 1);
    }
    for (var j = floats.length - 1; j >= 0; j--) {
      floats[j].y -= 0.7;
      floats[j].life--;
      if (floats[j].life <= 0) floats.splice(j, 1);
    }
    if (shake > 0) shake--;
  }

  // Advance one frame of a fight. Returns 'ko' | 'time' | null.
  function stepFight(a, b, intentA, intentB, timer) {
    if (hitstop > 0) {
      hitstop--;
      return null;
    }
    stepFighter(a, b, intentA, true);
    stepFighter(b, a, intentB, true);
    separate(a, b);
    resolveAttacks(a, b);
    resolveAttacks(b, a);
    resolveProjectiles(a, b);
    stepFx();
    // HUD lag bars catch up to real HP.
    if (a.shownHp > a.hp) a.shownHp = Math.max(a.hp, a.shownHp - 0.6);
    if (b.shownHp > b.hp) b.shownHp = Math.max(b.hp, b.shownHp - 0.6);
    if (a.hp <= 0 || b.hp <= 0) return 'ko';
    if (timer.frames <= 0) return 'time';
    return null;
  }

  return {
    clearFx: clearFx,
    stepFight: stepFight,
    stepFx: stepFx,
    addSpark: addSpark,
    addFloat: addFloat,
    sparks: function () { return sparks; },
    projectiles: function () { return projectiles; },
    floats: function () { return floats; },
    shakeAmount: function () { return shake; },
    isHitstop: function () { return hitstop > 0; },
  };
})();
