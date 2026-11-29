// main.js — game loop and match flow: menu, round intros, the fight,
// round and match banners, rematch, and deterministic posed states for
// screenshots (?shot=menu | fight | clash | ko).
var Game = (function () {
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');

  var phase = 'menu'; // menu | intro | fight | roundEnd | matchEnd
  var mode = 'versus'; // versus | practice
  var p1 = makeFighter('kobar', 0);
  var p2 = makeFighter('raka', 1);
  var roundNo = 1;
  var timer = { frames: CFG.ROUND_TIME * 60 };
  var phaseT = 0;
  var roundResult = null; // 'ko' | 'time'
  var winner = null;
  var animT = 0;
  var poseFrozen = false; // posed screenshot: render one fixed frame

  function startMatch(m) {
    mode = m;
    p1 = makeFighter('kobar', 0);
    p2 = makeFighter('raka', 1);
    p2.ai = (m === 'practice');
    Input.resetP2Human();
    Physics.clearFx();
    roundNo = 1;
    startRound();
    AudioFX.playSelect();
  }

  function startRound() {
    resetFighterForRound(p1);
    resetFighterForRound(p2);
    Physics.clearFx();
    timer.frames = CFG.ROUND_TIME * 60;
    phase = 'intro';
    phaseT = 0;
    roundResult = null;
    winner = null;
  }

  function endRound(result) {
    roundResult = result;
    phase = 'roundEnd';
    phaseT = 0;
    var aWins = p1.hp > p2.hp;
    if (result === 'ko') aWins = p1.hp > 0;
    winner = aWins ? p1 : p2;
    winner.rounds++;
    winner.state = 'win';
    winner.stateT = 0;
    if (p1.hp <= 0) p1.state = 'ko';
    if (p2.hp <= 0) p2.state = 'ko';
    AudioFX.playBell();
  }

  function endMatch() {
    phase = 'matchEnd';
    phaseT = 0;
  }

  function update() {
    if (phase === 'menu') {
      if (Input.wasPressed('Digit1')) startMatch('versus');
      else if (Input.wasPressed('Digit2')) startMatch('practice');
      return;
    }
    if (phase === 'intro') {
      phaseT++;
      if (phaseT === 1) AudioFX.playBell();
      if (phaseT >= CFG.INTRO_FRAMES) {
        phase = 'fight';
        phaseT = 0;
        p1.state = 'idle';
        p2.state = 'idle';
      }
      return;
    }
    if (phase === 'fight') {
      var intentA = Input.readP1();
      var intentB;
      if (p2.ai && !Input.isP2Human()) intentB = Input.cpuIntent(p2, p1);
      else intentB = Input.readP2();
      if (timer.frames > 0) timer.frames--;
      var result = Physics.stepFight(p1, p2, intentA, intentB, timer);
      if (result) endRound(result);
      return;
    }
    if (phase === 'roundEnd') {
      Physics.stepFx();
      phaseT++;
      if (phaseT >= CFG.ROUND_END_FRAMES) {
        if (winner && winner.rounds >= CFG.ROUNDS_TO_WIN) endMatch();
        else { roundNo++; startRound(); }
      }
      return;
    }
    if (phase === 'matchEnd') {
      Physics.stepFx();
      phaseT++;
      if (Input.wasPressed('KeyR')) startMatch(mode);
      else if (Input.wasPressed('KeyM')) { phase = 'menu'; phaseT = 0; }
      return;
    }
  }

  function render() {
    ctx.save();
    var shake = Physics.shakeAmount();
    if (shake > 0) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    if (phase === 'menu') {
      Render.drawMenu(ctx, animT);
      ctx.restore();
      return;
    }
    Render.drawStage(ctx, animT);
    Render.drawFighter(ctx, p1, animT);
    Render.drawFighter(ctx, p2, animT);
    Render.drawSparks(ctx);
    Render.drawFloats(ctx);
    Render.drawHUD(ctx, p1, p2, timer, roundNo);
    if (phase === 'intro') {
      Render.banner(ctx, 'ROUND ' + roundNo, phaseT < 60 ? 'KOBAR  vs  RAKA' : 'FIGHT!', '#ffd23d');
    } else if (phase === 'roundEnd') {
      var big = roundResult === 'ko' ? 'K.O.!' : 'TIME UP';
      Render.banner(ctx, big, winner.def.name + ' takes the round', '#ffd23d');
    } else if (phase === 'matchEnd') {
      Render.banner(ctx, winner.def.name + ' WINS', 'Press R for a rematch  •  M for menu', winner.def.key === 'kobar' ? '#ffb347' : '#7fe8f2');
    }
    ctx.restore();
  }

  function frame() {
    if (!poseFrozen) {
      update();
      animT++;
    }
    render();
    Input.endFrame();
    requestAnimationFrame(frame);
  }

  // Menu buttons: two rectangles on the 960x540 canvas.
  canvas.addEventListener('click', function (e) {
    AudioFX.unlock();
    if (phase !== 'menu') return;
    var rect = canvas.getBoundingClientRect();
    var x = (e.clientX - rect.left) * (CFG.W / rect.width);
    var y = (e.clientY - rect.top) * (CFG.H / rect.height);
    if (x >= 250 && x <= 710 && y >= 350 && y <= 402) startMatch('versus');
    else if (x >= 250 && x <= 710 && y >= 414 && y <= 466) startMatch('practice');
  });
  canvas.addEventListener('mousedown', function () { AudioFX.unlock(); });

  // --- Posed states for screenshots: real renders of the game's own code,
  // frozen mid-scene so the shot is deterministic.
  function applyShot(shot) {
    if (shot === 'menu') {
      phase = 'menu';
      poseFrozen = true;
      animT = 120;
      return;
    }
    startMatch('versus');
    if (shot === 'fight') {
      phase = 'fight';
      p1.x = 400; p2.x = 560;
      p1.hp = 62; p1.shownHp = 62;
      p2.hp = 55; p2.shownHp = 55;
      p1.rounds = 1; p2.rounds = 0;
      timer.frames = 41 * 60;
      // KOBAR's Cinder Cleave landing as RAKA reels: hit spark on contact.
      p1.state = 'attack'; p1.move = 'heavy'; p1.moveT = 18; p1.hasHit = true;
      p2.state = 'hit'; p2.stateT = 4; p2.flash = 4;
      Physics.addSpark(540, 392, '#ff7a1a', 24, 7);
      Physics.addSpark(540, 392, '#ffd23d', 12, 5);
      Physics.addSpark(540, 392, '#ffffff', 8, 4);
    } else if (shot === 'clash') {
      phase = 'fight';
      p1.x = 410; p2.x = 550;
      p1.hp = 78; p1.shownHp = 78;
      p2.hp = 70; p2.shownHp = 70;
      timer.frames = 52 * 60;
      // Both swinging at once: sword meets storm fist.
      p1.state = 'attack'; p1.move = 'heavy'; p1.moveT = 18; p1.hasHit = true;
      p2.state = 'attack'; p2.move = 'jab'; p2.moveT = 5; p2.hasHit = true;
      Physics.addSpark(480, 390, '#ffd23d', 18, 6);
      Physics.addSpark(480, 390, '#37d6e8', 8, 4);
    } else if (shot === 'ko') {
      phase = 'matchEnd';
      p1.x = 380; p2.x = 600;
      p1.hp = 0; p1.shownHp = 0;
      p2.hp = 34; p2.shownHp = 34;
      p1.rounds = 0; p2.rounds = 2;
      timer.frames = 12 * 60;
      p1.state = 'ko'; p1.stateT = 30;
      p2.state = 'win'; p2.stateT = 30;
      winner = p2;
      roundResult = 'ko';
      Physics.addSpark(380, 450, '#ff7a1a', 10, 3);
    } else {
      return; // unknown ?shot: play normally
    }
    poseFrozen = true;
    animT = 120;
  }

  var params = new URLSearchParams(window.location.search);
  var shot = params.get('shot');
  if (shot) applyShot(shot);

  // Debug handle for automated smoke tests (read-only state view).
  window.FG_DEBUG = {
    get phase() { return phase; },
    get p1() { return p1; },
    get p2() { return p2; },
    get timer() { return timer; },
    get roundNo() { return roundNo; },
  };

  requestAnimationFrame(frame);
})();
