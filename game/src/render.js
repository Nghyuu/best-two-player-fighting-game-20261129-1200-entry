// render.js — everything the player sees: the dusk-shore stage, the two
// fighters drawn in canvas code, health bars, sparks and banners.
var Render = (function () {
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawStage(ctx, t) {
    // Dusk sky: violet above, ember orange at the horizon.
    var sky = ctx.createLinearGradient(0, 0, 0, CFG.H);
    sky.addColorStop(0, '#1b1035');
    sky.addColorStop(0.45, '#5b2350');
    sky.addColorStop(0.72, '#c65a2e');
    sky.addColorStop(1, '#2a1608');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, CFG.W, CFG.H);
    // Low ember sun.
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(700, 330, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,179,71,0.25)';
    ctx.beginPath();
    ctx.arc(700, 330, 70, 0, Math.PI * 2);
    ctx.fill();
    // Distant mountains.
    ctx.fillStyle = '#3a1d4d';
    ctx.beginPath();
    ctx.moveTo(0, 380); ctx.lineTo(140, 250); ctx.lineTo(280, 380);
    ctx.lineTo(420, 280); ctx.lineTo(560, 380); ctx.lineTo(700, 260);
    ctx.lineTo(840, 380); ctx.lineTo(960, 300); ctx.lineTo(960, 380);
    ctx.closePath(); ctx.fill();
    // Sea band with slow wave lines.
    ctx.fillStyle = '#123a5c';
    ctx.fillRect(0, 380, CFG.W, 40);
    ctx.strokeStyle = 'rgba(120,220,255,0.5)';
    ctx.lineWidth = 2;
    for (var w = 0; w < 3; w++) {
      ctx.beginPath();
      for (var x = 0; x <= CFG.W; x += 24) {
        var y = 390 + w * 9 + Math.sin(x / 90 + t / 22 + w * 2) * 3;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // Wooden dock planks.
    ctx.fillStyle = '#4a2c17';
    ctx.fillRect(0, 420, CFG.W, CFG.H - 420);
    ctx.fillStyle = '#5d3a20';
    for (var p = 0; p < 12; p++) ctx.fillRect(p * 80 + 2, 420, 76, CFG.H - 420);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(0, 420, CFG.W, 5);
    // Torch flames at both ends, flickering with time.
    drawTorch(ctx, 46, 420, t, 0);
    drawTorch(ctx, CFG.W - 46, 420, t, 7);
  }

  function drawTorch(ctx, x, baseY, t, phase) {
    ctx.strokeStyle = '#2e1a12';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.lineTo(x, baseY - 52);
    ctx.stroke();
    var fl = 1 + Math.sin(t / 9 + phase) * 0.18;
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath();
    ctx.moveTo(x, baseY - 52 - 26 * fl);
    ctx.quadraticCurveTo(x + 11, baseY - 62, x, baseY - 48);
    ctx.quadraticCurveTo(x - 11, baseY - 62, x, baseY - 52 - 26 * fl);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,180,80,0.35)';
    ctx.beginPath();
    ctx.arc(x, baseY - 58, 26 + Math.sin(t / 7 + phase) * 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Draw one fighter. Local space faces right; facing flips the canvas.
  function drawFighter(ctx, f, t) {
    var c = f.def.colors;
    var bob = f.state === 'idle' ? Math.sin((t + f.slot * 40) / 18) * 2 : 0;
    var flash = f.flash > 0;
    ctx.save();
    ctx.translate(f.x, f.y);
    if (f.state === 'ko') {
      // Lying flat on the dock.
      ctx.rotate(f.facing === 1 ? -Math.PI / 2 * 0.94 : Math.PI / 2 * 0.94);
      ctx.translate(0, 6);
      drawBody(ctx, f, c, t, bob, true);
      ctx.restore();
      return;
    }
    ctx.scale(f.facing, 1);
    if (f.state === 'hit') ctx.rotate(-0.14);
    if (f.state === 'win') ctx.translate(0, -4);
    drawBody(ctx, f, c, t, bob, false);
    if (flash) {
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = '#ffffff';
      rr(ctx, -f.w / 2 - 2, -f.h - 4, f.w + 4, f.h + 4, 16);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    // Block shield reads clearly: a bright arc in front of the guard.
    if (f.state === 'block') {
      ctx.save();
      ctx.translate(f.x + f.facing * (f.w / 2 + 12), f.y - f.h * 0.55);
      ctx.strokeStyle = 'rgba(127,212,255,0.95)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, 42, -Math.PI / 2.4, Math.PI / 2.4);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(127,212,255,0.35)';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(0, 0, 42, -Math.PI / 2.4, Math.PI / 2.4);
      ctx.stroke();
      ctx.restore();
    }
  }

  function limb(ctx, x1, y1, x2, y2, w, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  function drawBody(ctx, f, c, t, bob, lying) {
    var h = f.h;
    var hipY = -52 + bob * 0.4;
    var shoulderY = -h + 26 + bob;
    var headY = -h + 8 + bob;
    var step = f.state === 'walk' ? Math.sin((t + f.slot * 30) / 6) * 10 : 0;
    var air = f.state === 'jump';

    // Legs.
    if (air) {
      limb(ctx, 0, hipY, -14, hipY + 30, 9, c.cloth);
      limb(ctx, 0, hipY, 16, hipY + 24, 9, c.cloth);
    } else if (lying) {
      limb(ctx, 0, hipY, -34, hipY + 4, 9, c.cloth);
      limb(ctx, 0, hipY, -30, hipY + 16, 9, c.cloth);
    } else {
      limb(ctx, 0, hipY, -12 + step, 0, 10, c.cloth);
      limb(ctx, 0, hipY, 12 - step, 0, 10, c.cloth);
    }
    // Torso.
    ctx.fillStyle = c.armor;
    ctx.beginPath();
    ctx.moveTo(-20, shoulderY + 8);
    ctx.lineTo(20, shoulderY + 8);
    ctx.lineTo(14, hipY + 4);
    ctx.lineTo(-14, hipY + 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = c.armorDark;
    ctx.fillRect(-20, shoulderY + 8, 40, 7);
    // Belt / sash.
    ctx.fillStyle = c.trim;
    ctx.fillRect(-15, hipY - 2, 30, 6);

    if (f.def.key === 'kobar') drawKobarGear(ctx, f, c, shoulderY, headY, t);
    else drawRakaGear(ctx, f, c, shoulderY, headY, t);
  }

  // KOBAR: horned helm, broad pauldrons, big sword arm.
  function drawKobarGear(ctx, f, c, shoulderY, headY, t) {
    // Pauldrons.
    ctx.fillStyle = c.helm;
    ctx.beginPath(); ctx.arc(-20, shoulderY + 10, 11, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(20, shoulderY + 10, 11, 0, Math.PI * 2); ctx.fill();
    // Head + horned helm.
    ctx.fillStyle = c.skin;
    ctx.beginPath(); ctx.arc(0, headY, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = c.helm;
    ctx.beginPath(); ctx.arc(0, headY - 3, 13, Math.PI, 0); ctx.fill();
    ctx.fillRect(-13, headY - 5, 26, 5);
    ctx.beginPath();
    ctx.moveTo(-12, headY - 8); ctx.lineTo(-24, headY - 22); ctx.lineTo(-6, headY - 12);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(12, headY - 8); ctx.lineTo(24, headY - 22); ctx.lineTo(6, headY - 12);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = c.glow;
    ctx.fillRect(4, headY - 2, 7, 3);
    // Arms + sword. The swing angle follows the move's phase.
    var swing = 0.5;
    if (f.state === 'attack' && f.move) {
      var m = MOVES.kobar[f.move];
      var p = f.moveT / moveTotal(m);
      if (f.moveT < m.startup) swing = 0.5 + (p / (m.startup / moveTotal(m))) * 1.1;
      else if (f.moveT < m.startup + m.active) swing = 1.7 - (f.moveT - m.startup) * 0.22;
      else swing = 0.9;
    } else if (f.state === 'block') swing = 1.15;
    else if (f.state === 'hit') swing = -0.4;
    else if (f.state === 'win') swing = -1.2;
    var hx = 18 + Math.cos(swing) * 30;
    var hy = shoulderY + 12 + Math.sin(swing) * 30;
    limb(ctx, 16, shoulderY + 12, hx, hy, 9, c.armorDark);
    // Sword from the hand.
    var ang = swing - 0.5;
    var sx = hx + Math.cos(ang) * 26;
    var sy = hy + Math.sin(ang) * 26;
    var tx = hx + Math.cos(ang) * 62;
    var ty = hy + Math.sin(ang) * 62;
    limb(ctx, hx, hy, sx, sy, 6, '#6b4a2a');
    limb(ctx, sx, sy, tx, ty, 7, '#e8e8f0');
    ctx.fillStyle = c.glow;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(tx + Math.cos(ang + 0.5) * 12, ty + Math.sin(ang + 0.5) * 12);
    ctx.lineTo(tx + Math.cos(ang - 0.5) * 12, ty + Math.sin(ang - 0.5) * 12);
    ctx.closePath(); ctx.fill();
    // Rear arm in guard.
    limb(ctx, -14, shoulderY + 12, -26, shoulderY + 34, 8, c.armorDark);
  }

  // RAKA: headband, slim robes, fast fists and a high kick.
  function drawRakaGear(ctx, f, c, shoulderY, headY, t) {
    // Head + headband with trailing ties.
    ctx.fillStyle = c.skin;
    ctx.beginPath(); ctx.arc(0, headY, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = c.helm;
    ctx.fillRect(-12, headY - 8, 24, 6);
    var wave = Math.sin(t / 8) * 3;
    ctx.strokeStyle = c.helm;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-12, headY - 5);
    ctx.quadraticCurveTo(-26, headY - 2 + wave, -34, headY + 8 + wave);
    ctx.stroke();
    // Arms. Jab extends the lead fist; heavy lifts the leg.
    var ext = 0;
    if (f.state === 'attack' && f.move) {
      var m = MOVES.raka[f.move];
      if (f.moveT < m.startup) ext = (f.moveT / m.startup) * 8;
      else if (f.moveT < m.startup + m.active) ext = 30;
      else ext = 10;
    } else if (f.state === 'block') ext = -6;
    else if (f.state === 'win') ext = -14;
    limb(ctx, 14, shoulderY + 12, 30 + ext, shoulderY + 22, 8, c.skin);
    limb(ctx, -12, shoulderY + 12, -24, shoulderY + 34, 8, c.skin);
    // Fist glow on special.
    if (f.state === 'attack' && f.move === 'special') {
      ctx.fillStyle = 'rgba(55,214,232,0.8)';
      ctx.beginPath(); ctx.arc(30 + ext, shoulderY + 22, 10, 0, Math.PI * 2); ctx.fill();
    }
    // Heavy kick: lead leg snaps forward.
    if (f.state === 'attack' && f.move === 'heavy') {
      var mm = MOVES.raka.heavy;
      if (f.moveT >= mm.startup && f.moveT < mm.startup + mm.active) {
        limb(ctx, 0, -52, 44, -34, 9, c.cloth);
      }
    }
    // Sash tails.
    ctx.strokeStyle = c.trim;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-8, -48);
    ctx.quadraticCurveTo(-20, -30 + Math.sin(t / 10) * 3, -14, -14);
    ctx.stroke();
  }

  function drawSparks(ctx) {
    var list = Physics.sparks();
    for (var i = 0; i < list.length; i++) {
      var s = list[i];
      ctx.globalAlpha = Math.max(0, s.life / s.max);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(s.x - s.vx * 1.6, s.y - s.vy * 1.6);
      ctx.lineTo(s.x, s.y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    var projs = Physics.projectiles();
    for (var j = 0; j < projs.length; j++) {
      var p = projs[j];
      ctx.fillStyle = '#ff7a1a';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd23d';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawFloats(ctx) {
    var list = Physics.floats();
    ctx.textAlign = 'center';
    ctx.font = 'bold 20px sans-serif';
    for (var i = 0; i < list.length; i++) {
      var fl = list[i];
      ctx.globalAlpha = Math.max(0, fl.life / 45);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, fl.x, fl.y);
    }
    ctx.globalAlpha = 1;
  }

  function healthBar(ctx, x, y, w, flip, f) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    rr(ctx, x - 3, y - 3, w + 6, 26, 6);
    ctx.fill();
    ctx.fillStyle = '#3a0d0d';
    ctx.fillRect(x, y, w, 20);
    var shownW = (w * Math.max(0, f.shownHp)) / CFG.MAX_HP;
    var hpW = (w * Math.max(0, f.hp)) / CFG.MAX_HP;
    ctx.fillStyle = '#ffffff';
    if (flip) ctx.fillRect(x + w - shownW, y, shownW, 20);
    else ctx.fillRect(x, y, shownW, 20);
    var grad = ctx.createLinearGradient(x, y, x + w, y);
    if (flip) { grad.addColorStop(0, '#37d6e8'); grad.addColorStop(1, '#0f7d7a'); }
    else { grad.addColorStop(0, '#ff7a1a'); grad.addColorStop(1, '#c33d12'); }
    ctx.fillStyle = grad;
    if (flip) ctx.fillRect(x + w - hpW, y, hpW, 20);
    else ctx.fillRect(x, y, hpW, 20);
    ctx.strokeStyle = '#0c0c14';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, 20);
  }

  function drawHUD(ctx, a, b, timer, roundNo) {
    healthBar(ctx, 24, 20, 380, false, a);
    healthBar(ctx, CFG.W - 404, 20, 380, true, b);
    ctx.textAlign = 'left';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillStyle = '#ffb347';
    ctx.fillText('KOBAR', 26, 66);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#7fe8f2';
    ctx.fillText('RAKA', CFG.W - 26, 66);
    ctx.textAlign = 'left';
    ctx.font = '13px sans-serif';
    ctx.fillStyle = '#e8dcc8';
    ctx.fillText('Ember Knight  •  P1: A/D move, W jump, S block, F/G/H strike', 26, 86);
    ctx.textAlign = 'right';
    ctx.fillText('Storm Monk  •  P2: Arrows move  •  , light  •  . heavy  •  / dash', CFG.W - 26, 86);
    // Round pips.
    for (var i = 0; i < CFG.ROUNDS_TO_WIN; i++) {
      ctx.fillStyle = i < a.rounds ? '#ffb347' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(40 + i * 26, 104, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = i < b.rounds ? '#7fe8f2' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(CFG.W - 40 - i * 26, 104, 8, 0, Math.PI * 2); ctx.fill();
    }
    // Timer.
    var secs = Math.max(0, Math.ceil(timer.frames / 60));
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.beginPath(); ctx.arc(CFG.W / 2, 46, 30, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = secs <= 10 ? '#ff4444' : '#e8dcc8';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(CFG.W / 2, 46, 30, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = secs <= 10 ? '#ff6666' : '#ffffff';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(secs), CFG.W / 2, 55);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#e8dcc8';
    ctx.fillText('ROUND ' + roundNo, CFG.W / 2, 96);
  }

  function banner(ctx, big, small, color) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 64px sans-serif';
    ctx.lineWidth = 10;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(0,0,0,0.8)';
    ctx.strokeText(big, CFG.W / 2, 240);
    ctx.fillStyle = color || '#ffd23d';
    ctx.fillText(big, CFG.W / 2, 240);
    if (small) {
      ctx.font = 'bold 24px sans-serif';
      ctx.lineWidth = 6;
      ctx.strokeText(small, CFG.W / 2, 282);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(small, CFG.W / 2, 282);
    }
  }

  function drawMenu(ctx, t) {
    drawStage(ctx, t);
    // Title.
    ctx.textAlign = 'center';
    ctx.font = 'bold 72px sans-serif';
    ctx.lineWidth = 12;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(0,0,0,0.85)';
    ctx.strokeText('EMBER vs TIDE', CFG.W / 2, 150);
    var g = ctx.createLinearGradient(CFG.W / 2 - 260, 0, CFG.W / 2 + 260, 0);
    g.addColorStop(0, '#ff7a1a');
    g.addColorStop(1, '#37d6e8');
    ctx.fillStyle = g;
    ctx.fillText('EMBER vs TIDE', CFG.W / 2, 150);
    ctx.font = 'bold 22px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('A two-player fighting game  •  Best of 3 rounds  •  60 seconds', CFG.W / 2, 190);
    // Fighter cards.
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    rr(ctx, 180, 220, 260, 96, 12); ctx.fill();
    rr(ctx, 520, 220, 260, 96, 12); ctx.fill();
    ctx.textAlign = 'left';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillStyle = '#ffb347';
    ctx.fillText('KOBAR', 200, 256);
    ctx.fillStyle = '#7fe8f2';
    ctx.fillText('RAKA', 540, 256);
    ctx.font = '15px sans-serif';
    ctx.fillStyle = '#e8dcc8';
    ctx.fillText('Ember Knight — long reach,', 200, 282);
    ctx.fillText('slow heavy sword swings.', 200, 302);
    ctx.fillText('Storm Monk — fast jabs,', 540, 282);
    ctx.fillText('dash strike, quick feet.', 540, 302);
    // Buttons (clickable; also keys 1 and 2).
    menuButton(ctx, 250, 350, 460, 52, '1 — TWO PLAYERS (same keyboard)', '#c33d12');
    menuButton(ctx, 250, 414, 460, 52, '2 — PRACTICE vs CPU', '#0f7d7a');
    ctx.textAlign = 'center';
    ctx.font = '15px sans-serif';
    ctx.fillStyle = '#e8dcc8';
    ctx.fillText('P1: A/D move  •  W jump  •  S block  •  F light  •  G heavy  •  H Flame Wave', CFG.W / 2, 500);
    ctx.fillText('P2: ←/→ move  •  ↑ jump  •  ↓ block  •  , light  •  . heavy  •  / Tempest Dash', CFG.W / 2, 522);
  }

  function menuButton(ctx, x, y, w, h, label, color) {
    ctx.fillStyle = color;
    rr(ctx, x, y, w, h, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 2;
    rr(ctx, x, y, w, h, 10);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 19px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x + w / 2, y + 33);
  }

  return {
    drawStage: drawStage,
    drawFighter: drawFighter,
    drawSparks: drawSparks,
    drawFloats: drawFloats,
    drawHUD: drawHUD,
    banner: banner,
    drawMenu: drawMenu,
  };
})();
