(function () {
  'use strict';

  var ENTRY_PASSWORD = '20060921';
  var ADMIN_PASSWORD = '123456';
  var LS_KEY = 'xmas_wishes_v1';

  function $(id) { return document.getElementById(id); }

  function hexA(hex, a) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  function pad(n) { return String(n).padStart(2, '0'); }

  function fmtTime(t) {
    var d = new Date(t);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  function clamp(v, a, b) {
    return v < a ? a : (v > b ? b : v);
  }

  var SCREENS = ['intro', 'password', 'main'];
  var treeRunning = false;

  function showScreen(name) {
    for (var i = 0; i < SCREENS.length; i++) {
      var el = $('screen-' + SCREENS[i]);
      if (el) el.classList.toggle('active', SCREENS[i] === name);
    }
    treeRunning = name === 'main';
    if (treeRunning) {
      ensureTree();
      startMusic();
    } else if (typeof tctx !== 'undefined' && tctx) {
      tctx.clearRect(0, 0, TW, TH);
    }
  }

  var bgCanvas = $('bg');
  var bgCtx = bgCanvas.getContext('2d');
  var BW = 0, BH = 0, BDPR = 1;
  var stars = [];
  var flakes = [];
  var bigStars = [];
  var meteors = [];

  function makeFlake(top) {
    return {
      x: Math.random() * BW,
      y: top ? Math.random() * BH : -10,
      r: 0.7 + Math.random() * 2.3,
      vy: 14 + Math.random() * 34,
      sway: Math.random() * 6.2832,
      swaySpeed: 0.4 + Math.random() * 0.9,
      alpha: 0.2 + Math.random() * 0.55
    };
  }

  function resizeBG() {
    BDPR = Math.min(window.devicePixelRatio || 1, 2);
    BW = window.innerWidth;
    BH = window.innerHeight;
    bgCanvas.width = Math.round(BW * BDPR);
    bgCanvas.height = Math.round(BH * BDPR);
    bgCtx.setTransform(BDPR, 0, 0, BDPR, 0, 0);
    stars.length = 0;
    var sn = Math.round(BW * BH / 10500);
    for (var i = 0; i < sn; i++) {
      stars.push({
        x: Math.random() * BW,
        y: Math.random() * BH,
        r: 0.3 + Math.random() * 1.15,
        ph: Math.random() * 6.2832,
        sp: 0.4 + Math.random() * 1.6
      });
    }
    flakes.length = 0;
    var fn = Math.round(BW * BH / 24000);
    for (var j = 0; j < fn; j++) flakes.push(makeFlake(true));
    bigStars.length = 0;
    for (var b = 0; b < 7; b++) {
      bigStars.push({
        x: (0.24 + Math.random() * 0.68) * BW,
        y: (0.07 + Math.random() * 0.5) * BH,
        r: 1.5 + Math.random() * 1.6,
        ph: Math.random() * 6.2832,
        sp: 0.5 + Math.random() * 0.8
      });
    }
  }

  function drawMoon(time) {
    var mx = BW * 0.16;
    var my = BH * 0.2;
    var mr = Math.min(BW, BH) * 0.06;
    var halo = bgCtx.createRadialGradient(mx, my, mr * 0.6, mx, my, mr * 3.6);
    halo.addColorStop(0, 'rgba(210,225,255,0.18)');
    halo.addColorStop(0.45, 'rgba(180,200,255,0.06)');
    halo.addColorStop(1, 'rgba(150,180,255,0)');
    bgCtx.fillStyle = halo;
    bgCtx.beginPath();
    bgCtx.arc(mx, my, mr * 3.6, 0, 6.2832);
    bgCtx.fill();
    var body = bgCtx.createRadialGradient(mx - mr * 0.3, my - mr * 0.3, mr * 0.1, mx, my, mr);
    body.addColorStop(0, 'rgba(255,252,240,0.95)');
    body.addColorStop(0.75, 'rgba(235,240,255,0.82)');
    body.addColorStop(1, 'rgba(205,220,255,0.55)');
    bgCtx.fillStyle = body;
    bgCtx.beginPath();
    bgCtx.arc(mx, my, mr, 0, 6.2832);
    bgCtx.fill();
    bgCtx.globalAlpha = 0.1;
    bgCtx.fillStyle = '#9fb4e0';
    bgCtx.beginPath();
    bgCtx.arc(mx + mr * 0.25, my + mr * 0.1, mr * 0.28, 0, 6.2832);
    bgCtx.fill();
    bgCtx.beginPath();
    bgCtx.arc(mx - mr * 0.3, my + mr * 0.35, mr * 0.18, 0, 6.2832);
    bgCtx.fill();
    bgCtx.beginPath();
    bgCtx.arc(mx - mr * 0.05, my - mr * 0.35, mr * 0.14, 0, 6.2832);
    bgCtx.fill();
    bgCtx.globalAlpha = 1;
  }

  function drawBG(dt, time) {
    bgCtx.clearRect(0, 0, BW, BH);
    drawMoon(time);

    var i, s;
    for (i = 0; i < stars.length; i++) {
      s = stars[i];
      bgCtx.globalAlpha = (0.2 + 0.55 * Math.abs(Math.sin(time * s.sp + s.ph))) * 0.6;
      bgCtx.fillStyle = '#fff6d8';
      bgCtx.beginPath();
      bgCtx.arc(s.x, s.y, s.r, 0, 6.2832);
      bgCtx.fill();
    }

    var b, bs, btw, blen;
    for (b = 0; b < bigStars.length; b++) {
      bs = bigStars[b];
      btw = 0.35 + 0.65 * Math.abs(Math.sin(time * bs.sp + bs.ph));
      bgCtx.globalAlpha = btw;
      bgCtx.strokeStyle = 'rgba(255,246,214,0.85)';
      bgCtx.lineWidth = 1;
      blen = bs.r * 4.2 * (0.6 + 0.4 * btw);
      bgCtx.beginPath();
      bgCtx.moveTo(bs.x - blen, bs.y);
      bgCtx.lineTo(bs.x + blen, bs.y);
      bgCtx.moveTo(bs.x, bs.y - blen);
      bgCtx.lineTo(bs.x, bs.y + blen);
      bgCtx.stroke();
      bgCtx.fillStyle = '#fff8dc';
      bgCtx.beginPath();
      bgCtx.arc(bs.x, bs.y, bs.r * 0.9, 0, 6.2832);
      bgCtx.fill();
    }

    var j, f, x;
    for (j = 0; j < flakes.length; j++) {
      f = flakes[j];
      f.y += f.vy * dt;
      f.sway += f.swaySpeed * dt;
      x = f.x + Math.sin(f.sway) * 18;
      if (f.y > BH + 12) {
        flakes[j] = makeFlake(false);
        flakes[j].x = Math.random() * BW;
        continue;
      }
      bgCtx.globalAlpha = f.alpha;
      bgCtx.fillStyle = '#eaf2ff';
      bgCtx.beginPath();
      bgCtx.arc(x, f.y, f.r, 0, 6.2832);
      bgCtx.fill();
    }

    if (Math.random() < dt * 0.22 && meteors.length < 2) {
      var ang = Math.PI * (0.62 + Math.random() * 0.1);
      var speed = 420 + Math.random() * 330;
      meteors.push({
        x: BW * (0.32 + Math.random() * 0.66),
        y: BH * (0.04 + Math.random() * 0.26),
        vx: Math.cos(ang) * speed,
        vy: -Math.sin(ang) * speed * -1,
        life: 0,
        maxLife: 0.9 + Math.random() * 0.6,
        len: 120 + Math.random() * 140
      });
    }
    for (i = meteors.length - 1; i >= 0; i--) {
      var m = meteors[i];
      m.life += dt;
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      var k = m.life / m.maxLife;
      if (k >= 1 || m.x < -260 || m.y > BH + 260) {
        meteors.splice(i, 1);
        continue;
      }
      var ma = Math.sin(Math.PI * k) * 0.9;
      var norm = Math.hypot(m.vx, m.vy) || 1;
      var tx = m.x - (m.vx / norm) * m.len;
      var ty = m.y - (m.vy / norm) * m.len;
      var mg = bgCtx.createLinearGradient(m.x, m.y, tx, ty);
      mg.addColorStop(0, 'rgba(255,248,220,' + ma.toFixed(3) + ')');
      mg.addColorStop(0.25, 'rgba(200,220,255,' + (ma * 0.4).toFixed(3) + ')');
      mg.addColorStop(1, 'rgba(180,200,255,0)');
      bgCtx.strokeStyle = mg;
      bgCtx.lineWidth = 2;
      bgCtx.lineCap = 'round';
      bgCtx.beginPath();
      bgCtx.moveTo(m.x, m.y);
      bgCtx.lineTo(tx, ty);
      bgCtx.stroke();
      bgCtx.fillStyle = 'rgba(255,252,235,' + ma.toFixed(3) + ')';
      bgCtx.beginPath();
      bgCtx.arc(m.x, m.y, 1.8, 0, 6.2832);
      bgCtx.fill();
    }
    bgCtx.globalAlpha = 1;
  }

  var treeCanvas = $('tree');
  var tctx = treeCanvas.getContext('2d');
  var TW = 0, TH = 0, TDPR = 1;
  var tree = { H: 0, R: 0, cx: 0, cy: 0 };
  var treeBuilt = false;
  var foliage = [];
  var lights = [];
  var dust = [];
  var orbs = [];
  var ringStars = [];
  var baseSparkles = [];
  var angle = 0;
  var spriteCache = new Map();

  var FOLIAGE_COLORS = ['#2fbf71', '#1f8a55', '#16704a', '#3ddc84', '#0f5b3d'];
  var LIGHT_COLORS = ['#ffd166', '#ff5d73', '#5be7ff', '#fff2c4', '#ff9ff3', '#8affc1'];

  function glowSprite(color, alphaMul, soft) {
    var key = color + '|' + alphaMul + '|' + (soft ? 1 : 0);
    if (spriteCache.has(key)) return spriteCache.get(key);
    var S = 64;
    var c = document.createElement('canvas');
    c.width = S;
    c.height = S;
    var g = c.getContext('2d');
    var grad = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    if (soft) {
      grad.addColorStop(0, hexA(color, 0.85 * alphaMul));
      grad.addColorStop(0.45, hexA(color, 0.34 * alphaMul));
      grad.addColorStop(1, hexA(color, 0));
    } else {
      grad.addColorStop(0, 'rgba(255,255,255,' + (0.95 * alphaMul) + ')');
      grad.addColorStop(0.16, hexA(color, 0.9 * alphaMul));
      grad.addColorStop(0.42, hexA(color, 0.34 * alphaMul));
      grad.addColorStop(1, hexA(color, 0));
    }
    g.fillStyle = grad;
    g.beginPath();
    g.arc(S / 2, S / 2, S / 2, 0, 6.2832);
    g.fill();
    spriteCache.set(key, c);
    return c;
  }

  function newOrb(initial) {
    var R = tree.R || 200;
    var H = tree.H || 500;
    return {
      x: tree.cx + (Math.random() - 0.5) * R * 3.2,
      y: initial ? tree.cy + (Math.random() - 0.5) * H * 1.25 : tree.cy + H * 0.62,
      vy: 10 + Math.random() * 22,
      r: 6 + Math.random() * 14,
      color: Math.random() < 0.5 ? '#ffd166' : '#fff2c4',
      ph: Math.random() * 6.2832,
      sp: 0.5 + Math.random() * 1.1
    };
  }

  function buildTree() {
    foliage.length = 0;
    lights.length = 0;
    dust.length = 0;
    orbs.length = 0;
    ringStars.length = 0;
    baseSparkles.length = 0;
    var H = Math.min(TH * 0.68, 700);
    var R = H * 0.35;
    var maxR = (TW / 2 - 12) / 1.22;
    if (R > maxR) {
      R = maxR;
      H = R / 0.35;
    }
    tree.H = H;
    tree.R = R;
    tree.cx = TW / 2;
    tree.cy = TH * 0.5 + H * 0.04;
    tree.ringR = Math.min(R * 1.24, TW / 2 - 26);

    var i, t, y, rr, a2;
    for (i = 0; i < 820; i++) {
      t = Math.sqrt(Math.random());
      y = -H / 2 + t * H + (Math.random() - 0.5) * H * 0.02;
      rr = R * t * (0.3 + 0.7 * Math.random());
      a2 = Math.random() * 6.2832;
      foliage.push({
        x: Math.cos(a2) * rr,
        z: Math.sin(a2) * rr,
        y: y,
        size: (8 + Math.random() * 20) * (0.7 + 0.55 * t),
        color: FOLIAGE_COLORS[(Math.random() * FOLIAGE_COLORS.length) | 0],
        ph: Math.random() * 6.2832,
        tw: 0.5 + Math.random() * 1.2,
        base: 0.28 + Math.random() * 0.34
      });
    }

    var arms = 3;
    var per = 74;
    var k;
    for (k = 0; k < arms; k++) {
      for (i = 0; i < per; i++) {
        t = 0.03 + (i / (per - 1)) * 0.95;
        a2 = t * 6.2832 * 3.15 + k * 6.2832 / arms;
        rr = R * t * 1.03;
        lights.push({
          x: Math.cos(a2) * rr,
          z: Math.sin(a2) * rr,
          y: -H / 2 + t * H,
          size: 15 + Math.random() * 10,
          color: LIGHT_COLORS[(i + k * 2) % LIGHT_COLORS.length],
          ph: Math.random() * 6.2832,
          tw: 1.6 + Math.random() * 1.8,
          base: 0.9,
          chase: true,
          arm: k,
          wave: t
        });
      }
    }
    for (i = 0; i < 110; i++) {
      t = 0.05 + Math.random() * 0.95;
      a2 = Math.random() * 6.2832;
      rr = R * t * (0.72 + 0.32 * Math.random());
      lights.push({
        x: Math.cos(a2) * rr,
        z: Math.sin(a2) * rr,
        y: -H / 2 + t * H,
        size: 12 + Math.random() * 9,
        color: LIGHT_COLORS[(Math.random() * LIGHT_COLORS.length) | 0],
        ph: Math.random() * 6.2832,
        tw: 1.4 + Math.random() * 2,
        base: 0.8
      });
    }
    for (i = 0; i < 130; i++) {
      t = Math.random();
      a2 = Math.random() * 6.2832;
      rr = R * t * 1.2 * (0.35 + 0.65 * Math.random());
      dust.push({
        x: Math.cos(a2) * rr,
        z: Math.sin(a2) * rr,
        y: -H / 2 + t * H,
        size: 5 + Math.random() * 9,
        ph: Math.random() * 6.2832,
        tw: 0.8 + Math.random() * 1.6,
        base: 0.3 + Math.random() * 0.4
      });
    }
    for (i = 0; i < 26; i++) orbs.push(newOrb(true));

    var ringColors = ['#fff2c4', '#ffd166', '#bfe8ff'];
    for (i = 0; i < 18; i++) {
      ringStars.push({
        ph: Math.random() * 6.2832,
        size: 7 + Math.random() * 8,
        color: ringColors[i % 3]
      });
    }

    for (i = 0; i < 24; i++) {
      baseSparkles.push({
        ox: -1.18 + Math.random() * 2.36,
        dy: -6 + Math.random() * 20,
        size: 4 + Math.random() * 7,
        ph: Math.random() * 6.2832,
        sp: 0.6 + Math.random() * 1.6
      });
    }
    treeBuilt = true;
  }

  function drawStar(x, y, time) {
    var pulse = 0.85 + 0.15 * Math.sin(time * 2.6);
    var r1 = clamp(tree.H * 0.045, 14, 32);
    var glow = tctx.createRadialGradient(x, y, 0, x, y, r1 * 6.5);
    glow.addColorStop(0, 'rgba(255,250,220,0.95)');
    glow.addColorStop(0.18, 'rgba(255,216,120,0.55)');
    glow.addColorStop(0.5, 'rgba(255,170,50,0.16)');
    glow.addColorStop(1, 'rgba(255,150,40,0)');
    tctx.fillStyle = glow;
    tctx.beginPath();
    tctx.arc(x, y, r1 * 6.5, 0, 6.2832);
    tctx.fill();

    tctx.save();
    tctx.translate(x, y);
    tctx.rotate(Math.sin(time * 0.5) * 0.14);
    tctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var rad = i % 2 === 0 ? r1 * pulse : r1 * 0.44;
      var ang = -Math.PI / 2 + i * Math.PI / 5;
      var sx = Math.cos(ang) * rad;
      var sy = Math.sin(ang) * rad;
      if (i === 0) tctx.moveTo(sx, sy);
      else tctx.lineTo(sx, sy);
    }
    tctx.closePath();
    tctx.fillStyle = 'rgba(255,250,226,0.98)';
    tctx.shadowColor = 'rgba(255,200,90,0.95)';
    tctx.shadowBlur = r1 * 1.8;
    tctx.fill();
    tctx.shadowBlur = 0;

    tctx.strokeStyle = 'rgba(255,236,180,' + (0.55 + 0.35 * pulse).toFixed(3) + ')';
    tctx.lineWidth = Math.max(1, r1 * 0.07);
    var ray = r1 * 2.8 * pulse;
    tctx.beginPath();
    tctx.moveTo(-ray, 0);
    tctx.lineTo(ray, 0);
    tctx.moveTo(0, -ray);
    tctx.lineTo(0, ray);
    tctx.stroke();

    tctx.lineCap = 'round';
    tctx.strokeStyle = 'rgba(255,224,150,0.08)';
    for (var k = 0; k < 8; k++) {
      var ra = time * 0.18 + k * Math.PI / 4;
      var rl = r1 * (3.4 + 1.8 * Math.sin(time * 1.3 + k * 1.7));
      tctx.lineWidth = r1 * 0.13;
      tctx.beginPath();
      tctx.moveTo(0, 0);
      tctx.lineTo(Math.cos(ra) * rl, Math.sin(ra) * rl);
      tctx.stroke();
    }
    tctx.lineCap = 'butt';
    tctx.restore();
  }

  function drawTree(dt, time) {
    if (!treeBuilt) return;
    tctx.clearRect(0, 0, TW, TH);

    var cx = tree.cx;
    var cy = tree.cy;
    var H = tree.H;
    var R = tree.R;
    angle += dt * 0.28;
    var cosA = Math.cos(angle);
    var sinA = Math.sin(angle);
    var fov = 1000 + H * 0.55;

    tctx.globalCompositeOperation = 'lighter';
    tctx.globalAlpha = 1;

    var aura = tctx.createRadialGradient(cx, cy, 0, cx, cy, H * 0.72);
    aura.addColorStop(0, 'rgba(255,180,70,0.06)');
    aura.addColorStop(0.55, 'rgba(255,150,60,0.03)');
    aura.addColorStop(1, 'rgba(255,130,40,0)');
    tctx.fillStyle = aura;
    tctx.beginPath();
    tctx.arc(cx, cy, H * 0.72, 0, 6.2832);
    tctx.fill();

    var gy = cy + H * 0.52;
    tctx.save();
    tctx.translate(cx, gy);
    tctx.scale(1, 0.3);
    var ground = tctx.createRadialGradient(0, 0, 0, 0, 0, R * 1.9);
    ground.addColorStop(0, 'rgba(255,190,90,0.28)');
    ground.addColorStop(0.45, 'rgba(255,150,60,0.08)');
    ground.addColorStop(1, 'rgba(255,120,40,0)');
    tctx.fillStyle = ground;
    tctx.beginPath();
    tctx.arc(0, 0, R * 1.9, 0, 6.2832);
    tctx.fill();
    tctx.restore();

    function project(p) {
      var x2 = p.x * cosA - p.z * sinA;
      var z2 = p.x * sinA + p.z * cosA;
      var s = fov / (fov + z2);
      return {
        x: cx + x2 * s,
        y: cy + p.y * s,
        s: s,
        d: clamp((s - 0.8) / 0.41, 0, 1)
      };
    }

    tctx.lineWidth = 1.3;
    tctx.strokeStyle = 'rgba(255,210,140,0.1)';
    var i, k, q, p, a, sz, tw, pulse;
    for (k = 0; k < 3; k++) {
      tctx.beginPath();
      for (i = 0; i < 74; i++) {
        q = project(lights[k * 74 + i]);
        if (i === 0) tctx.moveTo(q.x, q.y);
        else tctx.lineTo(q.x, q.y);
      }
      tctx.stroke();
    }

    for (i = 0; i < foliage.length; i++) {
      p = foliage[i];
      q = project(p);
      if (q.x < -90 || q.x > TW + 90 || q.y < -90 || q.y > TH + 90) continue;
      tw = 0.68 + 0.32 * Math.sin(time * p.tw + p.ph);
      a = p.base * tw * (0.3 + 0.7 * q.d);
      tctx.globalAlpha = clamp(a, 0, 1);
      sz = p.size * q.s;
      tctx.drawImage(glowSprite(p.color, 1, true), q.x - sz / 2, q.y - sz / 2, sz, sz);
    }

    for (i = 0; i < lights.length; i++) {
      p = lights[i];
      q = project(p);
      if (q.x < -90 || q.x > TW + 90 || q.y < -90 || q.y > TH + 90) continue;
      pulse = p.chase
        ? 0.5 + 0.5 * Math.sin(time * 2.1 + p.wave * 9 - p.arm * 2.4)
        : 0.5 + 0.5 * Math.sin(time * p.tw + p.ph);
      a = clamp(p.base * (0.3 + 0.7 * q.d) * (0.45 + 0.75 * pulse), 0, 1);
      sz = p.size * q.s * (0.85 + 0.4 * pulse);
      tctx.globalAlpha = a;
      tctx.drawImage(glowSprite(p.color, 1, false), q.x - sz / 2, q.y - sz / 2, sz, sz);
      tctx.globalAlpha = a * 0.85;
      tctx.fillStyle = '#fffdf2';
      tctx.beginPath();
      tctx.arc(q.x, q.y, Math.max(1.1, sz * 0.1), 0, 6.2832);
      tctx.fill();
    }

    for (i = 0; i < dust.length; i++) {
      p = dust[i];
      p.y -= (8 + 6 * Math.sin(p.ph)) * dt;
      if (p.y < -H * 0.75) p.y += H * 1.4;
      q = project(p);
      if (q.x < -60 || q.x > TW + 60 || q.y < -60 || q.y > TH + 60) continue;
      a = p.base * q.d * (0.4 + 0.6 * Math.sin(time * p.tw + p.ph));
      tctx.globalAlpha = clamp(a, 0, 1) * 0.8;
      sz = p.size * q.s;
      tctx.drawImage(glowSprite('#ffe9b0', 1, false), q.x - sz / 2, q.y - sz / 2, sz, sz);
    }

    for (i = 0; i < orbs.length; i++) {
      var o = orbs[i];
      o.y -= o.vy * dt;
      o.ph += dt * o.sp;
      if (o.y < tree.cy - tree.H * 0.65) {
        o.y = tree.cy + tree.H * 0.6;
        o.x = TW / 2 + (Math.random() - 0.5) * R * 3.4;
      }
      tctx.globalAlpha = clamp(0.16 + 0.16 * Math.sin(o.ph), 0, 1);
      tctx.drawImage(glowSprite(o.color, 1, false), o.x - o.r / 2, o.y - o.r / 2, o.r, o.r);
    }

    for (i = 0; i < baseSparkles.length; i++) {
      var bsp = baseSparkles[i];
      var bx = cx + bsp.ox * R;
      var by = cy + H * 0.52 + bsp.dy;
      var btw = 0.3 + 0.7 * Math.abs(Math.sin(time * bsp.sp + bsp.ph));
      tctx.globalAlpha = btw * 0.75;
      tctx.drawImage(glowSprite('#ffe9b0', 1, false), bx - bsp.size / 2, by - bsp.size / 2, bsp.size, bsp.size);
    }

    var ringT = time * 0.5;
    for (i = 0; i < ringStars.length; i++) {
      var rs = ringStars[i];
      var ra = ringT + i * 6.2832 / ringStars.length;
      var rx = cx + Math.cos(ra) * tree.ringR;
      var ry = cy + H * 0.13 + Math.sin(ra) * R * 0.34;
      var rDepth = (Math.sin(ra) + 1) / 2;
      var rSize = rs.size * (0.7 + 0.6 * rDepth);
      tctx.globalAlpha = clamp((0.35 + 0.65 * rDepth) * (0.7 + 0.3 * Math.sin(time * 2 + rs.ph)), 0, 1);
      tctx.drawImage(glowSprite(rs.color, 1, false), rx - rSize / 2, ry - rSize / 2, rSize, rSize);
      if (i % 3 === 0) {
        tctx.strokeStyle = rs.color;
        tctx.lineWidth = 1;
        var cr = rSize * 0.9;
        tctx.beginPath();
        tctx.moveTo(rx - cr, ry);
        tctx.lineTo(rx + cr, ry);
        tctx.moveTo(rx, ry - cr);
        tctx.lineTo(rx, ry + cr);
        tctx.stroke();
      }
    }

    var baseY = cy + H * 0.52;
    for (i = 0; i < lights.length; i++) {
      p = lights[i];
      q = project(p);
      if (q.x < -80 || q.x > TW + 80) continue;
      var dist = (baseY - q.y) / H;
      if (dist < 0 || dist > 0.6) continue;
      pulse = p.chase
        ? 0.5 + 0.5 * Math.sin(time * 2.1 + p.wave * 9 - p.arm * 2.4)
        : 0.5 + 0.5 * Math.sin(time * p.tw + p.ph);
      var fade = 1 - dist / 0.6;
      fade *= fade;
      var ry2 = baseY + (baseY - q.y) * 0.55 + Math.sin(time * 2 + q.x * 0.04) * 1.6;
      var rsz2 = p.size * q.s * 0.72 * (0.85 + 0.3 * pulse);
      tctx.globalAlpha = clamp(0.04 + 0.24 * fade * (0.4 + 0.6 * pulse), 0, 1);
      tctx.drawImage(glowSprite(p.color, 1, false), q.x - rsz2 / 2, ry2 - rsz2 / 2, rsz2, rsz2);
    }

    tctx.globalAlpha = 1;
    drawStar(cx, cy - H / 2 - H * 0.03, time);
    tctx.globalCompositeOperation = 'source-over';
    tctx.globalAlpha = 1;
  }

  function resizeTree() {
    TDPR = Math.min(window.devicePixelRatio || 1, 2);
    TW = window.innerWidth;
    TH = window.innerHeight;
    treeCanvas.width = Math.round(TW * TDPR);
    treeCanvas.height = Math.round(TH * TDPR);
    tctx.setTransform(TDPR, 0, 0, TDPR, 0, 0);
    buildTree();
  }

  function ensureTree() {
    if (!treeBuilt || TW !== window.innerWidth || TH !== window.innerHeight) resizeTree();
  }

  var NOTE = {
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0,
    A4: 440.0, Bb4: 466.16, B4: 493.88, C5: 523.25, D5: 587.33,
    E5: 659.25, F5: 698.46, G5: 783.99
  };

  var MELODY = [
    ['C4', 1], ['C4', 1], ['D4', 1], ['C4', 1], ['F4', 1], ['E4', 2],
    ['C4', 1], ['C4', 1], ['D4', 1], ['C4', 1], ['G4', 1], ['F4', 2],
    ['C4', 1], ['C4', 1], ['C5', 1], ['A4', 1], ['F4', 1], ['E4', 1], ['D4', 2],
    ['Bb4', 1], ['Bb4', 1], ['A4', 1], ['F4', 1], ['G4', 1], ['F4', 2]
  ];

  var BEAT = 0.42;
  var audioCtx = null;
  var master = null;
  var musicOn = false;
  var schedTimer = null;
  var noteIdx = 0;
  var nextTime = 0;
  var liveOsc = new Set();

  function ensureAudio() {
    if (audioCtx) return;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    audioCtx = new AC();
    master = audioCtx.createGain();
    master.gain.value = 0.6;
    master.connect(audioCtx.destination);
  }

  function bell(freq, when, dur) {
    var partials = [[1, 0.2], [2, 0.06], [3.01, 0.025]];
    for (var i = 0; i < partials.length; i++) {
      var m = partials[i][0];
      var amp = partials[i][1];
      var o = audioCtx.createOscillator();
      var g = audioCtx.createGain();
      o.type = 'sine';
      o.frequency.value = freq * m;
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(amp, when + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, when + dur * 1.8 + 0.35);
      o.connect(g);
      g.connect(master);
      o.onended = function () {};
      liveOsc.add(o);
      (function (osc) {
        osc.onended = function () { liveOsc.delete(osc); };
      })(o);
      o.start(when);
      o.stop(when + dur * 1.8 + 0.4);
    }
  }

  function scheduleAhead() {
    if (!musicOn || !audioCtx) return;
    var horizon = audioCtx.currentTime + 0.6;
    while (nextTime < horizon) {
      var note = MELODY[noteIdx];
      var dur = note[1] * BEAT;
      bell(NOTE[note[0]], nextTime, dur);
      nextTime += dur;
      noteIdx = (noteIdx + 1) % MELODY.length;
      if (noteIdx === 0) nextTime += 0.9;
    }
  }

  function startMusic() {
    ensureAudio();
    if (!audioCtx || musicOn) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();
    musicOn = true;
    master.gain.cancelScheduledValues(audioCtx.currentTime);
    master.gain.setValueAtTime(0.6, audioCtx.currentTime);
    noteIdx = 0;
    nextTime = audioCtx.currentTime + 0.25;
    schedTimer = setInterval(scheduleAhead, 130);
    scheduleAhead();
    updateMusicBtn();
  }

  function stopMusic() {
    if (!musicOn) return;
    musicOn = false;
    clearInterval(schedTimer);
    schedTimer = null;
    if (audioCtx) {
      var t = audioCtx.currentTime;
      master.gain.cancelScheduledValues(t);
      master.gain.setValueAtTime(master.gain.value, t);
      master.gain.linearRampToValueAtTime(0.0001, t + 0.18);
      liveOsc.forEach(function (o) {
        try { o.stop(t + 0.2); } catch (e) {}
      });
      liveOsc.clear();
    }
    updateMusicBtn();
  }

  var musicBtn = $('btn-music');

  function updateMusicBtn() {
    musicBtn.classList.toggle('muted', !musicOn);
    musicBtn.setAttribute('aria-label', musicOn ? '关闭音乐' : '开启音乐');
  }

  musicBtn.addEventListener('click', function () {
    if (musicOn) stopMusic();
    else startMusic();
  });

  var store = {
    hasServer: false,
    detect: function () {
      var self = this;
      fetch('/api/ping', { cache: 'no-store' }).then(function (r) {
        return r.json().catch(function () { return {}; });
      }).then(function (data) {
        self.hasServer = data && data.ok === true;
      }).catch(function () {
        self.hasServer = false;
      });
    },
    readLocal: function () {
      try {
        var arr = JSON.parse(localStorage.getItem(LS_KEY) || '[]');
        return Array.isArray(arr) ? arr : [];
      } catch (e) {
        return [];
      }
    },
    add: function (wish) {
      var self = this;
      if (this.hasServer) {
        return fetch('/api/wish', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(wish)
        }).then(function (r) {
          if (!r.ok) throw new Error('server');
        });
      }
      var arr = this.readLocal();
      arr.push(wish);
      try {
        localStorage.setItem(LS_KEY, JSON.stringify(arr));
      } catch (e) {}
      return Promise.resolve();
    },
    list: function () {
      var self = this;
      if (this.hasServer) {
        return fetch('/api/wishes?key=' + encodeURIComponent(ADMIN_PASSWORD), { cache: 'no-store' })
          .then(function (r) {
            if (!r.ok) throw new Error('forbidden');
            return r.json();
          })
          .then(function (data) {
            return Array.isArray(data.wishes) ? data.wishes : [];
          })
          .catch(function () {
            return self.readLocal();
          });
      }
      return Promise.resolve(this.readLocal());
    },
    clearAll: function () {
      if (this.hasServer) {
        return fetch('/api/wishes?key=' + encodeURIComponent(ADMIN_PASSWORD), { method: 'DELETE' })
          .catch(function () {})
          .then(function () {
            try { localStorage.removeItem(LS_KEY); } catch (e) {}
          });
      }
      try { localStorage.removeItem(LS_KEY); } catch (e) {}
      return Promise.resolve();
    }
  };

  var wishMask = $('wish-mask');
  var wishText = $('wish-text');
  var wishErr = $('wish-error');
  var doneMask = $('done-mask');
  var doneTimer = null;

  function openWish() {
    wishErr.textContent = '';
    wishMask.classList.add('open');
    setTimeout(function () { wishText.focus(); }, 380);
  }

  $('btn-envelope').addEventListener('click', openWish);
  $('btn-wish-cancel').addEventListener('click', function () {
    wishMask.classList.remove('open');
  });

  $('btn-wish-submit').addEventListener('click', function () {
    if (!treeRunning) return;
    var text = wishText.value.trim();
    var modal = wishMask.querySelector('.modal');
    if (!text) {
      wishErr.textContent = '先写下一个愿望吧';
      modal.classList.remove('shake');
      void modal.offsetWidth;
      modal.classList.add('shake');
      wishText.focus();
      return;
    }
    var btn = $('btn-wish-submit');
    btn.disabled = true;
    btn.textContent = '提交中...';
    wishErr.textContent = '';
    store.add({ text: text.slice(0, 300), time: Date.now() })
      .then(function () {
        wishText.value = '';
        wishMask.classList.remove('open');
        doneMask.classList.add('open');
        clearTimeout(doneTimer);
        doneTimer = setTimeout(function () { doneMask.classList.remove('open'); }, 3400);
      })
      .catch(function () {
        wishErr.textContent = '提交失败了，请稍后再试';
      })
      .then(function () {
        btn.disabled = false;
        btn.textContent = '提交';
      });
  });

  $('btn-done-ok').addEventListener('click', function () {
    doneMask.classList.remove('open');
  });

  var adminMask = $('admin-mask');
  var adminAuthed = false;

  function openAdmin() {
    if (!treeRunning) return;
    adminMask.classList.add('open');
    if (adminAuthed) {
      showAdminList();
      return;
    }
    $('admin-login').hidden = false;
    $('admin-list-wrap').hidden = true;
    $('admin-error').textContent = '';
    $('admin-pwd').value = '';
    setTimeout(function () { $('admin-pwd').focus(); }, 380);
  }

  function showAdminList() {
    $('admin-login').hidden = true;
    $('admin-list-wrap').hidden = false;
    var listEl = $('wish-list');
    listEl.innerHTML = '';
    var loading = document.createElement('p');
    loading.className = 'muted';
    loading.textContent = '加载中...';
    listEl.appendChild(loading);
    store.list().then(function (wishes) {
      wishes = wishes.slice().sort(function (a, b) { return b.time - a.time; });
      $('wish-count').textContent = '共 ' + wishes.length + ' 条愿望';
      listEl.innerHTML = '';
      if (!wishes.length) {
        var empty = document.createElement('p');
        empty.className = 'muted';
        empty.textContent = '还没有人写下愿望';
        listEl.appendChild(empty);
        return;
      }
      var frag = document.createDocumentFragment();
      for (var i = 0; i < wishes.length; i++) {
        var item = document.createElement('div');
        item.className = 'wish-item';
        var txt = document.createElement('div');
        txt.className = 'txt';
        txt.textContent = wishes[i].text;
        var meta = document.createElement('div');
        meta.className = 'meta';
        meta.textContent = fmtTime(wishes[i].time);
        item.appendChild(txt);
        item.appendChild(meta);
        frag.appendChild(item);
      }
      listEl.appendChild(frag);
    });
  }

  function tryAdminLogin() {
    var v = $('admin-pwd').value.trim();
    if (v === ADMIN_PASSWORD) {
      adminAuthed = true;
      showAdminList();
    } else {
      $('admin-error').textContent = '密码错误';
      $('admin-pwd').value = '';
      $('admin-pwd').focus();
    }
  }

  $('admin-login-btn').addEventListener('click', tryAdminLogin);
  $('admin-pwd').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') tryAdminLogin();
  });
  $('btn-admin').addEventListener('click', openAdmin);
  $('btn-clear').addEventListener('click', function () {
    if (!confirm('确定清空所有愿望吗？此操作不可恢复。')) return;
    store.clearAll().then(function () { showAdminList(); });
  });

  var closeBtns = document.querySelectorAll('[data-close]');
  for (var ci = 0; ci < closeBtns.length; ci++) {
    (function (b) {
      b.addEventListener('click', function () {
        $(b.getAttribute('data-close')).classList.remove('open');
      });
    })(closeBtns[ci]);
  }

  var masks = document.querySelectorAll('.modal-mask');
  for (var mi = 0; mi < masks.length; mi++) {
    (function (m) {
      m.addEventListener('click', function (e) {
        if (e.target === m) m.classList.remove('open');
      });
    })(masks[mi]);
  }

  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey && e.shiftKey && (e.key === 'A' || e.key === 'a')) {
      e.preventDefault();
      openAdmin();
    }
    if (e.key === 'Escape') {
      var opened = document.querySelectorAll('.modal-mask.open');
      for (var i = 0; i < opened.length; i++) opened[i].classList.remove('open');
    }
  });

  $('btn-enter').addEventListener('click', function () {
    showScreen('password');
    setTimeout(function () { $('pwd').focus(); }, 500);
  });

  var pwdInput = $('pwd');
  var pwdErr = $('pwd-error');
  var pwdCard = document.querySelector('#screen-password .card');

  function tryUnlock() {
    if (pwdInput.value.trim() === ENTRY_PASSWORD) {
      pwdErr.textContent = '';
      pwdInput.blur();
      showScreen('main');
    } else {
      pwdErr.textContent = '密码不对哦，再想想～';
      pwdCard.classList.remove('shake');
      void pwdCard.offsetWidth;
      pwdCard.classList.add('shake');
      pwdInput.value = '';
      pwdInput.focus();
    }
  }

  $('btn-unlock').addEventListener('click', tryUnlock);
  pwdInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') tryUnlock();
  });

  var lastFrame = performance.now();

  function loop(now) {
    var dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    var time = now / 1000;
    drawBG(dt, time);
    if (treeRunning) drawTree(dt, time);
    requestAnimationFrame(loop);
  }

  var resizeTimer = null;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      resizeBG();
      resizeTree();
    }, 180);
  });

  resizeBG();
  resizeTree();
  updateMusicBtn();
  store.detect();
  requestAnimationFrame(loop);
})();