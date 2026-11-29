// audio.js — synthesized sound effects with WebAudio only.
// No audio files, no network: every sound is an oscillator or a noise burst.
var AudioFX = (function () {
  var ctx = null;
  var master = null;

  function ensure() {
    if (ctx) return true;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.35;
      master.connect(ctx.destination);
    } catch (e) {
      return false;
    }
    return true;
  }

  // Call from the first key or click so the context is allowed to start.
  function unlock() {
    if (ensure() && ctx.state === 'suspended') ctx.resume();
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ensure()) return;
    var t = ctx.currentTime;
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(vol || 0.5, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noise(dur, vol, lowFreq) {
    if (!ensure()) return;
    var t = ctx.currentTime;
    var len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ctx.createBufferSource();
    src.buffer = buf;
    var filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowFreq || 1200;
    var g = ctx.createGain();
    g.gain.setValueAtTime(vol || 0.5, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t);
  }

  function playHit(power) {
    // power 0 = light, 1 = heavy, 2 = special.
    noise(0.09 + power * 0.05, 0.5 + power * 0.2, 900 + power * 500);
    tone(160 - power * 40, 0.12 + power * 0.06, 'triangle', 0.6, 55);
  }

  function playBlock() {
    tone(620, 0.07, 'square', 0.22, 440);
    noise(0.05, 0.18, 3200);
  }

  function playSwing() {
    noise(0.11, 0.22, 2400);
  }

  function playJump() {
    tone(280, 0.14, 'sine', 0.25, 560);
  }

  function playBell() {
    tone(880, 0.7, 'sine', 0.4);
    tone(1320, 0.5, 'sine', 0.18);
  }

  function playKO() {
    tone(90, 0.7, 'sawtooth', 0.5, 32);
    noise(0.5, 0.5, 500);
  }

  function playSelect() {
    tone(520, 0.08, 'square', 0.2, 780);
  }

  return {
    unlock: unlock,
    playHit: playHit,
    playBlock: playBlock,
    playSwing: playSwing,
    playJump: playJump,
    playBell: playBell,
    playKO: playKO,
    playSelect: playSelect,
  };
})();
