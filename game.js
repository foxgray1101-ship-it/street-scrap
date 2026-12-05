/* ===========================================================================
 *  NES17 engine prelude — shared by every game at build time.
 *  Vanilla JS, one canvas, no dependencies, no network.
 * ========================================================================= */
var NES = (function () {
  "use strict";

  var cvs = document.getElementById("game");
  var ctx = cvs.getContext("2d", { alpha: false });
  var W = 256, H = 240;
  ctx.imageSmoothingEnabled = false;

  var C = {
    black: "#0b0b10", white: "#f4f4f4", gray: "#8b8b93", dark: "#2a2a33",
    red: "#e04040", green: "#5ac45a", blue: "#4a6ee0", yellow: "#f2d24b",
    cyan: "#59d6d6", magenta: "#d05ad0", orange: "#e08a3c", brown: "#8a5a2b",
    navy: "#1a2340", sky: "#5c94fc", grass: "#4a9a3a", dirt: "#a06a3a"
  };

  /* ---------- input ---------- */
  var keymap = {
    ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down",
    KeyA: "left", KeyD: "right", KeyW: "up", KeyS: "down",
    KeyZ: "a", KeyX: "b", KeyJ: "a", KeyK: "b",
    Enter: "start", Space: "a"
  };
  var keys = { left: false, right: false, up: false, down: false, a: false, b: false, start: false };
  var pressed = {};

  function setKey(name, v) {
    if (!name) return;
    if (v && !keys[name]) pressed[name] = true;
    keys[name] = v;
  }

  function onDown(e) {
    var k = keymap[e.code];
    if (!k) return;
    e.preventDefault();
    unlock();
    setKey(k, true);
  }
  function onUp(e) {
    var k = keymap[e.code];
    if (!k) return;
    e.preventDefault();
    setKey(k, false);
  }
  addEventListener("keydown", onDown);
  addEventListener("keyup", onUp);
  addEventListener("blur", function () {
    for (var k in keys) keys[k] = false;
  });

  [].forEach.call(document.querySelectorAll("[data-key]"), function (b) {
    var k = b.getAttribute("data-key");
    var down = function (e) { e.preventDefault(); unlock(); setKey(k, true); b.classList.add("on"); };
    var up = function (e) { e.preventDefault(); setKey(k, false); b.classList.remove("on"); };
    b.addEventListener("pointerdown", down);
    b.addEventListener("pointerup", up);
    b.addEventListener("pointercancel", up);
    b.addEventListener("pointerleave", up);
    b.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  });

  function just(k) { return !!pressed[k]; }

  /* ---------- audio ---------- */
  var ac = null;
  function unlock() {
    if (ac) {
      try { if (ac.state === "suspended") ac.resume(); } catch (e) {}
      return;
    }
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ac = new AC();
    } catch (e) {}
  }
  function tone(freq, dur, type, vol) {
    if (!ac) return;
    try {
      var t0 = ac.currentTime;
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = type || "square";
      o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(vol == null ? 0.045 : vol, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g).connect(ac.destination);
      o.start(t0);
      o.stop(t0 + dur + 0.02);
    } catch (e) {}
  }
  function noise(dur, vol) {
    if (!ac) return;
    try {
      var n = Math.max(1, Math.floor(ac.sampleRate * dur));
      var buf = ac.createBuffer(1, n, ac.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
      var src = ac.createBufferSource(), g = ac.createGain();
      g.gain.value = vol == null ? 0.05 : vol;
      src.buffer = buf;
      src.connect(g).connect(ac.destination);
      src.start();
    } catch (e) {}
  }
  function jingle(kind) {
    var seqs = {
      start: [[523, 0.07], [659, 0.07], [784, 0.1], [1047, 0.14]],
      win: [[523, 0.1], [659, 0.1], [784, 0.1], [1047, 0.25], [784, 0.1], [1047, 0.3]],
      lose: [[392, 0.12], [330, 0.12], [262, 0.2], [196, 0.3]],
      hit: [[180, 0.05], [120, 0.08]]
    };
    var seq = seqs[kind] || seqs.start;
    seq.forEach(function (s, i) {
      setTimeout(function () { tone(s[0], s[1], "square", 0.05); }, i * 90);
    });
  }

  /* ---------- drawing helpers ---------- */
  function text(str, x, y, color, size, align) {
    ctx.fillStyle = color || C.white;
    ctx.font = "bold " + (size || 8) + "px monospace";
    ctx.textAlign = align || "left";
    ctx.textBaseline = "top";
    ctx.fillText(String(str), Math.round(x), Math.round(y));
  }
  function rect(x, y, w, h, color) {
    ctx.fillStyle = color || C.white;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  function strokeRect(x, y, w, h, color, lw) {
    ctx.strokeStyle = color || C.white;
    ctx.lineWidth = lw || 1;
    ctx.strokeRect(Math.round(x) + 0.5, Math.round(y) + 0.5, Math.round(w) - 1, Math.round(h) - 1);
  }
  function circle(x, y, r, color) {
    ctx.fillStyle = color || C.white;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  function line(x1, y1, x2, y2, color, lw) {
    ctx.strokeStyle = color || C.white;
    ctx.lineWidth = lw || 1;
    ctx.beginPath();
    ctx.moveTo(Math.round(x1) + 0.5, Math.round(y1) + 0.5);
    ctx.lineTo(Math.round(x2) + 0.5, Math.round(y2) + 0.5);
    ctx.stroke();
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function randi(a, b) { return Math.floor(rand(a, b + 1)); }
  function dist(x1, y1, x2, y2) { var dx = x2 - x1, dy = y2 - y1; return Math.sqrt(dx * dx + dy * dy); }
  function overlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  /* ---------- lifecycle ---------- */
  var mode = "title";
  var score = 0, lives = 3, t = 0, frameN = 0;
  var overMsg = "";
  var game = null;

  function startGame() {
    mode = "play";
    score = 0;
    lives = 3;
    t = 0;
    overMsg = "";
    if (game && game.start) game.start();
    jingle("start");
  }
  function end(win, msg) {
    if (mode !== "play") return;
    mode = win ? "win" : "over";
    overMsg = msg || (win ? "YOU WIN" : "GAME OVER");
    jingle(win ? "win" : "lose");
  }
  function addScore(n) { score += n | 0; }

  function drawHUD() {
    var label = "SCORE " + String(score).padStart(6, "0");
    text(label, 6, 5, C.white, 8);
    for (var i = 0; i < lives; i++) {
      rect(W - 10 - i * 10, 6, 6, 6, C.red);
    }
  }

  function drawTitle() {
    rect(0, 0, W, H, C.black);
    for (var i = 0; i < 60; i++) {
      var x = (i * 73 + frameN * (0.2 + (i % 3) * 0.1)) % W;
      var y = (i * 37) % H;
      rect(x, y, 1, 1, i % 4 ? "#23233a" : "#3c3c5a");
    }
    if (game && game.titleDraw) game.titleDraw(frameN);
    // title plate
    rect(10, 74, W - 20, 66, "rgba(8,8,14,0.86)");
    strokeRect(10, 74, W - 20, 66, C.gray, 1);
    text(game.title || "GAME", W / 2, 86, C.yellow, 18, "center");
    text(game.tagline || "", W / 2, 110, C.cyan, 8, "center");
    var blink = Math.floor(frameN / 24) % 2 === 0;
    if (blink) text("PRESS ENTER / TAP START", W / 2, 126, C.white, 8, "center");
    text(game.controls || "", W / 2, 162, C.gray, 8, "center");
    text("ORIGINAL 8-BIT HOMAGE", W / 2, 190, "#4a4a5e", 8, "center");
  }

  function drawOverlay() {
    rect(0, 0, W, H, "rgba(4,4,8,0.72)");
    var win = mode === "win";
    text(win ? "YOU WIN" : "GAME OVER", W / 2, 78, win ? C.yellow : C.red, 20, "center");
    if (overMsg) text(overMsg, W / 2, 108, C.white, 8, "center");
    text("SCORE " + String(score).padStart(6, "0"), W / 2, 126, C.cyan, 10, "center");
    if (Math.floor(frameN / 24) % 2 === 0) {
      text("PRESS ENTER TO PLAY AGAIN", W / 2, 156, C.white, 8, "center");
    }
  }

  function snapshot() {
    try {
      var d = ctx.getImageData(0, 0, W, H).data;
      var sum = 0, n = 0;
      for (var i = 0; i < d.length; i += 4 * 89) {
        sum += d[i] + d[i + 1] + d[i + 2];
        n++;
      }
      return n ? sum / n : 0;
    } catch (e) { return 0; }
  }

  function tick(dt) {
    frameN++;
    if (mode === "title") {
      if (pressed.start || pressed.a || pressed.b) startGame();
    } else if (mode === "play") {
      t += dt;
      if (game.update) game.update(dt);
    } else {
      if (pressed.start || pressed.a || pressed.b) startGame();
    }
    pressed = {};
  }

  function render() {
    if (mode === "title") {
      drawTitle();
      return;
    }
    rect(0, 0, W, H, C.black);
    if (game.draw) game.draw();
    drawHUD();
    if (mode === "over" || mode === "win") drawOverlay();
  }

  var last = 0, acc = 0;
  function loop(ts) {
    if (!last) last = ts;
    var elapsed = Math.min(120, ts - last);
    last = ts;
    acc += elapsed;
    var step = 1000 / 60;
    var guard = 0;
    while (acc >= step && guard++ < 5) {
      tick(step / 1000);
      acc -= step;
    }
    render();
    requestAnimationFrame(loop);
  }

  function boot(cfg) {
    game = cfg || {};
    requestAnimationFrame(loop);
  }

  var api = {
    W: W, H: H, ctx: ctx, cvs: cvs, C: C, keys: keys, just: just,
    sfx: tone, noise: noise, jingle: jingle,
    text: text, rect: rect, strokeRect: strokeRect, circle: circle, line: line,
    clamp: clamp, lerp: lerp, rand: rand, randi: randi, dist: dist, overlap: overlap,
    boot: boot, end: end, addScore: addScore,
    get score() { return score; }, set score(v) { score = v | 0; },
    get lives() { return lives; }, set lives(v) { lives = v | 0; },
    get time() { return t; },
    get frame() { return frameN; },
    get state() { return mode; },
    snapshot: snapshot,
    step: tick,
    paint: render
  };
  window.__NES = api;
  window.NES = api;
  return api;
})();


/* ===== game: street-scrap ===== */
/* Street Scrap — three waves, one alley. */
(function () {
  var px, health, facing, wave, enemies, waveT, cdA, cdB, dead, won, msg, hitFlash;
  var WAVES = [
    [{ hp: 2 }, { hp: 2 }],
    [{ hp: 2 }, { hp: 2 }, { hp: 2 }],
    [{ hp: 9, boss: true }]
  ];

  function reset() {
    px = 64; health = 6; facing = 1; wave = 0; enemies = []; waveT = 0.8;
    cdA = 0; cdB = 0; dead = false; won = false; msg = "WAVE 1"; hitFlash = 0;
    NES.lives = 0;
    spawnWave();
  }

  function spawnWave() {
    enemies = [];
    var list = WAVES[wave];
    for (var i = 0; i < list.length; i++) {
      enemies.push({
        x: 196 + i * 22, hp: list[i].hp, maxhp: list[i].hp,
        boss: !!list[i].boss, t: NES.rand(1.2, 2.2), tele: 0, flash: 0, dead: false
      });
    }
    msg = list[0].boss ? "THE ONE AT THE END" : "WAVE " + (wave + 1);
    NES.sfx(520, 0.08);
  }

  function hurtPlayer(n) {
    if (dead) return;
    health -= n;
    hitFlash = 0.15;
    NES.noise(0.1, 0.06);
    if (health <= 0) { dead = true; NES.end(false, "THE ALLEY WINS"); }
  }

  function attack(kind) {
    var range = kind === "kick" ? 30 : 22;
    var dmg = kind === "kick" ? 2 : 1;
    var any = false;
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      if (e.dead) continue;
      var dx = e.x - px;
      if (Math.abs(dx) < range && dx * facing > -4) {
        e.hp -= dmg; e.flash = 0.15; any = true;
        NES.addScore(20);
        NES.sfx(kind === "kick" ? 140 : 220, 0.06);
        if (e.hp <= 0) {
          e.dead = true; NES.addScore(e.boss ? 400 : 120);
          NES.sfx(180, 0.12);
        }
      }
    }
    if (any) NES.sfx(300, 0.03);
  }

  function update(dt) {
    if (dead || won) return;
    hitFlash = Math.max(0, hitFlash - dt);
    cdA = Math.max(0, cdA - dt);
    cdB = Math.max(0, cdB - dt);

    var move = (NES.keys.right ? 1 : 0) - (NES.keys.left ? 1 : 0);
    if (move) { px = NES.clamp(px + move * 82 * dt, 16, 200); facing = move; }

    if (NES.just("a") && cdA <= 0) { cdA = 0.28; attack("punch"); }
    if (NES.just("b") && cdB <= 0) { cdB = 0.5; attack("kick"); }

    var alive = 0;
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      if (e.dead) continue;
      alive++;
      e.flash = Math.max(0, e.flash - dt);
      var dx = px - e.x;
      var reach = e.boss ? 30 : 24;
      if (Math.abs(dx) > reach) {
        e.x += Math.sign(dx) * (e.boss ? 18 : 26) * dt;
      } else {
        if (e.tele <= 0) {
          e.t -= dt;
          if (e.t <= 0) { e.tele = 0.34; e.t = NES.rand(1.3, 2.4); NES.sfx(300, 0.04); }
        } else {
          e.tele -= dt;
          if (e.tele <= 0) {
            if (Math.abs(px - e.x) < reach + 4) hurtPlayer(e.boss ? 2 : 1);
            e.tele = 0;
          }
        }
      }
    }

    if (alive === 0) {
      waveT -= dt;
      if (waveT <= 0) {
        wave++;
        if (wave >= WAVES.length) {
          won = true;
          NES.addScore(500);
          NES.end(true, "ALLEY CLEARED");
          return;
        }
        health = Math.min(6, health + 1); NES.lives = health;
        waveT = 1.2;
        spawnWave();
      }
    }
  }

  function drawFighter(x, y, boss, flash, tele) {
    var body = boss ? "#6a2a4a" : "#4a3a6a";
    var skin = "#e0b080";
    NES.rect(x - 8, y - 26, 16, 26, flash > 0 ? "#ffffff" : body);
    NES.rect(x - 6, y - 36, 12, 10, skin);
    NES.rect(x - 6, y - 38, 12, 4, boss ? "#2a1020" : "#2a2a3a");
    NES.rect(x - 10, y - 24, 4, 12, skin);
    NES.rect(x + 6, y - 24, 4, 12, tele > 0 ? "#f2d24b" : skin);
    NES.rect(x - 7, y, 6, 8, "#20202a");
    NES.rect(x + 1, y, 6, 8, "#20202a");
    if (boss) {
      NES.rect(x - 12, y - 34, 24, 3, "#d05ad0");
    }
  }

  function draw() {
    NES.rect(0, 0, 256, 240, "#141018");
    // brick wall
    NES.rect(0, 0, 256, 100, "#2a1a1a");
    for (var y = 0; y < 100; y += 10) {
      for (var x = 0; x < 256; x += 20) {
        NES.rect(x + ((y / 10) % 2 ? 10 : 0), y, 18, 8, "#3a2222");
      }
    }
    NES.rect(0, 100, 256, 6, "#4a2a2a");
    // sidewalk
    NES.rect(0, 106, 256, 134, "#3a3440");
    for (var l = 0; l < 256; l += 32) NES.rect(l, 106, 2, 134, "#2e2a34");
    NES.rect(0, 224, 256, 16, "#24202a");

    // props
    NES.rect(20, 92, 18, 22, "#2a2a34");
    NES.rect(18, 88, 22, 6, "#3a3a44");
    NES.rect(220, 92, 18, 22, "#2a2a34");
    NES.rect(218, 88, 22, 6, "#3a3a44");
    NES.text("SCRAP", 224, 76, "#5a3a3a", 6, "center");

    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      if (e.dead) continue;
      drawFighter(e.x, 176, e.boss, e.flash, e.tele);
      var w = e.boss ? 34 : 24;
      NES.rect(e.x - w / 2, 186, w, 4, "#201820");
      NES.rect(e.x - w / 2, 186, w * Math.max(0, e.hp) / e.maxhp, 4, e.boss ? "#d05ad0" : "#e04040");
      if (e.tele > 0 && Math.floor(NES.time * 16) % 2 === 0) NES.text("!", e.x, 120, "#f2d24b", 12, "center");
    }

    var blink = hitFlash > 0;
    drawFighter(px, 176, false, blink, 0);

    NES.text(msg, 128, 6, "#f2d24b", 8, "center");
    for (var h = 0; h < health; h++) NES.rect(10 + h * 8, 18, 6, 6, "#e04040");
  }

  NES.boot({
    title: "STREET SCRAP",
    tagline: "THREE WAVES, ONE ALLEY.",
    controls: "LEFT/RIGHT MOVE · A PUNCH · B KICK",
    start: reset,
    update: update,
    draw: draw
  });
})();
