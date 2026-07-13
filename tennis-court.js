/* ========================================
   PALM GROVES — Court Animation
   ======================================== */

(function () {
  'use strict';
  var canvas = document.getElementById('court-canvas');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');

  // ── debug helper ──
  function debug(msg) {
    ctx.fillStyle = '#ff0000';
    ctx.font = '12px monospace';
    ctx.fillText(msg, 10, 20);
  }

  try {

  var DPR = window.devicePixelRatio || 1;
  var CW = 50, CH = 115, NET_H = 5;
  var P1 = { x: -4, y: -108 }, P2 = { x: 4, y: 108 };

  var W, H, scale;
  var scrollProgress = 0;
  var scrollVelocity = 0;
  var ballT = 0;
  var rallyDir = 1;
  var playerTime = 0;
  var lastScrollY = 0;
  var lastScrollTime = 0;
  var targetAngle = 0;

  var BASE_SPEED = 0.0025;
  var BALL_ARC = 18;
  var ballSpeed = BASE_SPEED;
  var hits = [];
  var hitPuffs = [];
  var trail = [];

  var VIEWS = [
    { start: 0.00, end: 0.14, angle: 0 },
    { start: 0.14, end: 0.33, angle: 22 },
    { start: 0.33, end: 0.52, angle: 40 },
    { start: 0.52, end: 0.70, angle: 58 },
    { start: 0.70, end: 0.87, angle: 74 },
    { start: 0.87, end: 1.00, angle: 85 },
  ];

  function getViewAngle(progress) {
    var totalW = 0, weighted = 0, v, c, hw, d, w;
    for (var i = 0; i < VIEWS.length; i++) {
      v = VIEWS[i];
      c = (v.start + v.end) / 2;
      hw = (v.end - v.start) / 2 + 0.04;
      d = Math.abs(progress - c);
      w = Math.max(0, 1 - d / hw);
      weighted += v.angle * w;
      totalW += w;
    }
    return totalW > 0 ? weighted / totalW : 85;
  }

  function project(x, y, z) {
    var rad = targetAngle * Math.PI / 180;
    var c = Math.cos(rad), s = Math.sin(rad);
    // Y-axis rotation: x (width) mixes with z (height) for vertical axis
    // z > 0 lifts the ball UP on screen
    var xr = x * c + z * s;
    var yr = y;
    var zr = -x * s + z * c;
    return {
      x: W / 2 + yr * scale,
      y: H / 2 - xr * scale,
      z: zr
    };
  }

  function line(a, b, color, w) {
    ctx.strokeStyle = color;
    ctx.lineWidth = w || 1;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }

  function dot(p, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
  }

  function drawBg() {
    var g = ctx.createRadialGradient(W/2, H*0.45, 0, W/2, H*0.45, Math.max(W,H)*0.8);
    g.addColorStop(0, '#1f7055'); g.addColorStop(0.35,'#145038'); g.addColorStop(1,'#061e16');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }

  function drawCourt() {
    var S = 34, SL = 42;
    var px, py, c, i;
    var _p = function(x, y) { return project(x, y, 0); };
    var cl = function(a, b, op, w) { line(a, b, 'rgba(255,255,255,'+op+')', w); };

    var corners = [_p(-CW,-CH), _p(CW,-CH), _p(CW,CH), _p(-CW,CH)];
    ctx.beginPath(); ctx.moveTo(corners[0].x, corners[0].y);
    for (i = 1; i < 4; i++) ctx.lineTo(corners[i].x, corners[i].y);
    ctx.closePath();
    ctx.fillStyle = '#0f3d2e'; ctx.fill();
    ctx.strokeStyle = 'rgba(204,255,0,0.1)'; ctx.lineWidth = 1; ctx.stroke();

    cl(_p(-CW,-CH), _p(-CW,CH), 0.85, 2);
    cl(_p( CW,-CH), _p( CW,CH), 0.85, 2);
    cl(_p(-S,-CH),  _p(-S,CH),  0.55, 1.5);
    cl(_p( S,-CH),  _p( S,CH),  0.55, 1.5);
    cl(_p(-CW,-CH), _p(CW,-CH), 0.95, 3);
    cl(_p(-CW, CH), _p(CW, CH), 0.95, 3);
    cl(_p(-S,-SL),  _p(S,-SL),  0.7,  2);
    cl(_p(-S, SL),  _p(S, SL),  0.7,  2);
    cl(_p(0,-SL),   _p(0,0),    0.65, 1.5);
    cl(_p(0, SL),   _p(0,0),    0.65, 1.5);
    cl(_p(0,-CH),   _p(0,-CH+5),0.85, 2);
    cl(_p(0, CH),   _p(0, CH-5),0.85, 2);

    // net
    var nB = project(0, -CH+1, 0), nT = project(0, CH-1, 0);
    var nBt = project(0, -CH+1, NET_H), nTt = project(0, CH-1, NET_H);
    cl(nB, nBt, 0.6, 3); cl(nT, nTt, 0.6, 3); cl(nBt, nTt, 0.75, 3);
    for (var y2 = -CH+6; y2 <= CH-6; y2 += 5)
      cl(project(0, y2, NET_H), project(0, y2, 0), 0.1, 0.5);
    cl(project(0,0,0), project(0,0,NET_H), 0.4, 1.5);
  }

  function drawPlayer(pos, facing, swing, sway) {
    // Bigger proportions
    var HR = 5.5, BL = 14, AL = 11, LL = 10, RL = 10;

    var head = project(pos.x, pos.y, BL + HR);
    var neck = project(pos.x + sway*0.2, pos.y, BL * 0.82);
    var shoulder = project(pos.x + sway*0.3, pos.y, BL * 0.65);
    var chest = project(pos.x + sway*0.35, pos.y, BL * 0.5);
    var waist = project(pos.x + sway*0.35, pos.y, BL * 0.3);
    var hip = project(pos.x + sway*0.4, pos.y, 1);

    // Wide ready stance with bent knees
    var footSpread = 5.5;
    var kneeBend = 3;
    var footR = project(pos.x + footSpread + sway*0.3, pos.y - LL * 0.75, 0);
    var footL = project(pos.x - footSpread + sway*0.3, pos.y - LL * 0.75, 0);
    var kneeR = project(pos.x + footSpread*0.6 + sway*0.2, pos.y - LL * 0.45, kneeBend);
    var kneeL = project(pos.x - footSpread*0.6 + sway*0.2, pos.y - LL * 0.45, kneeBend);

    // Ground shadow
    var shadow = project(pos.x, pos.y, 0);
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath(); ctx.ellipse(shadow.x, shadow.y, 10 * scale/3, 5 * scale/3, 0, 0, Math.PI*2); ctx.fill();

    // Head
    dot(head, HR * 1.3, 'rgba(255,255,255,0.9)');

    // Torso: filled shape with gradient
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.beginPath();
    ctx.moveTo(shoulder.x - 7, shoulder.y);
    ctx.lineTo(shoulder.x + 7, shoulder.y);
    ctx.lineTo(waist.x + 4, waist.y);
    ctx.lineTo(waist.x - 4, waist.y);
    ctx.closePath(); ctx.fill();
    // Spine
    line(neck, hip, 'rgba(255,255,255,0.55)', 2.5);

    // Legs with knee joints
    line(hip, kneeR, 'rgba(255,255,255,0.5)', 3);
    line(kneeR, footR, 'rgba(255,255,255,0.45)', 2.5);
    line(hip, kneeL, 'rgba(255,255,255,0.5)', 3);
    line(kneeL, footL, 'rgba(255,255,255,0.45)', 2.5);

    // Racket arm
    var baseArm = facing * 0.35;
    var swingOff = swing * 1.2;
    var ra = baseArm + swingOff;

    // Non-racket arm
    var la = -facing * 0.2 + Math.sin(playerTime * 1.5) * 0.15;

    var raEnd = project(
      pos.x + Math.cos(ra) * AL,
      pos.y,
      BL * 0.65 + Math.sin(ra) * AL * 0.45
    );
    var rktEnd = project(
      pos.x + Math.cos(ra) * (AL + RL),
      pos.y,
      BL * 0.65 + Math.sin(ra) * (AL + RL) * 0.45
    );
    var laEnd = project(
      pos.x + Math.cos(la) * AL * 0.7,
      pos.y,
      BL * 0.65 + Math.sin(la) * AL * 0.35
    );

    // Racket arm (thicker)
    line(shoulder, raEnd, 'rgba(255,255,255,0.65)', 3);

    // Racket handle (bright lime)
    line(raEnd, rktEnd, 'rgba(204,255,0,0.9)', 3.5);

    // Racket head
    var rA = Math.atan2(rktEnd.y - raEnd.y, rktEnd.x - raEnd.x);
    ctx.save();
    ctx.translate(rktEnd.x, rktEnd.y);
    ctx.rotate(rA);
    ctx.strokeStyle = 'rgba(204,255,0,0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 0, 6, 3.5, 0, 0, Math.PI*2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(0, 0, 4, 2.2, 0, 0, Math.PI*2); ctx.stroke();
    ctx.restore();

    // Other arm
    line(shoulder, laEnd, 'rgba(255,255,255,0.45)', 2.5);
  }

  function getSwing(rallyDir, ballY, playerY) {
    var goingRight = rallyDir === 1;
    var isMe = (playerY < 0 && goingRight) || (playerY > 0 && !goingRight);
    if (!isMe) return 0;
    var dist = Math.abs(ballY - playerY);
    if (dist > 60) return 0;
    return Math.cos((dist / 60) * Math.PI);
  }

  function ballPos(t) {
    var e = 1 - Math.pow(1 - t, 2);
    // Ball starts/ends at racquet height (~9 units above court)
    var hitZ = 9;
    var z = hitZ + Math.sin(t * Math.PI) * (BALL_ARC - hitZ);
    return {
      y: -108 + e * 216,
      z: z,
      x: Math.sin(t * Math.PI * 2.5) * 3
    };
  }

  function drawBall(bp) {
    var p = project(bp.x, bp.y, bp.z);
    var tp, sh, i, a, g;

    trail.push({ x: bp.x, y: bp.y, z: bp.z });
    if (trail.length > 20) trail.shift();
    for (i = 0; i < trail.length; i++) {
      tp = project(trail[i].x, trail[i].y, trail[i].z);
      a = (i / trail.length) * 0.3;
      dot(tp, 3.5 * (i / trail.length), 'rgba(204,255,0,'+a+')');
    }

    sh = project(bp.x, bp.y, 0);
    var sr = 1.5 + (1 - bp.z / BALL_ARC) * 3.5;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(sh.x, sh.y, sr, sr*0.6, 0, 0, Math.PI*2); ctx.fill();

    g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 20);
    g.addColorStop(0, 'rgba(204,255,0,0.45)');
    g.addColorStop(1, 'rgba(204,255,0,0)');
    ctx.fillStyle = g; ctx.fillRect(p.x-20, p.y-20, 40, 40);

    ctx.shadowColor = '#ccff00'; ctx.shadowBlur = 16;
    dot(p, 5, '#ccff00');
    ctx.shadowBlur = 0;

    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(p.x, p.y, 5, -Math.PI/3, 0); ctx.stroke();
  }

  function drawHits() {
    for (var i = hits.length - 1; i >= 0; i--) {
      var h = hits[i];
      h.life -= 0.025;
      if (h.life <= 0) { hits.splice(i, 1); continue; }
      var hp = project(h.x, h.y, h.z + h.life * 5);
      var r = (1 - h.life) * 10 + 3;
      var a = h.life * 0.8;
      ctx.strokeStyle = 'rgba(204,255,0,'+a+')';
      ctx.lineWidth = 2;
      for (var j = 0; j < 6; j++) {
        var ang = j * Math.PI / 3 + h.life * 0.8;
        ctx.beginPath();
        ctx.moveTo(hp.x + Math.cos(ang)*r*0.3, hp.y + Math.sin(ang)*r*0.3);
        ctx.lineTo(hp.x + Math.cos(ang)*r, hp.y + Math.sin(ang)*r);
        ctx.stroke();
      }
    }
    // Puffs
    for (var k = hitPuffs.length - 1; k >= 0; k--) {
      var p = hitPuffs[k];
      p.x += p.vx; p.y += p.vy; p.z += p.vz; p.vy -= 0.03;
      p.life -= 0.03;
      if (p.life <= 0) { hitPuffs.splice(k, 1); continue; }
      var pp = project(p.x, p.y, p.z);
      var pa = p.life * 0.6;
      var pr = p.life * 3 + 1;
      dot(pp, pr, 'rgba(204,255,0,'+pa+')');
    }
  }

  function drawParticles(tm) {
    for (var i = 0; i < 12; i++) {
      var ph = (tm / 3000 + i / 12) % 1;
      var px = Math.sin(ph*Math.PI*2 + i*1.7) * 40;
      var py = Math.cos(ph*Math.PI*2.3 + i*0.9) * 90 + 15;
      var pz = Math.sin(ph*Math.PI*3 + i) * 3 + 2;
      var pp = project(px, py*0.4, pz);
      var a = 0.08 + Math.sin(ph*Math.PI*2)*0.05;
      dot(pp, 1, 'rgba(204,255,0,'+a+')');
    }
  }

  function draw(time) {
    ctx.clearRect(0, 0, W, H);
    drawBg();
    drawCourt();
    drawParticles(time);

    var bp = ballPos(ballT);
    var s1 = getSwing(rallyDir, bp.y, P1.y);
    var s2 = getSwing(rallyDir, bp.y, P2.y);
    var sw1 = Math.sin(playerTime * 1.5) * 0.6;
    var sw2 = Math.sin(playerTime * 1.5 + 1.3) * 0.6;

    var p1z = project(P1.x, P1.y, 0).z;
    var p2z = project(P2.x, P2.y, 0).z;

    if (p1z < p2z) {
      drawPlayer(P2, -1, s2, sw2);
      drawBall(bp);
      drawHits();
      drawPlayer(P1, 1, s1, sw1);
    } else {
      drawPlayer(P1, 1, s1, sw1);
      drawBall(bp);
      drawHits();
      drawPlayer(P2, -1, s2, sw2);
    }
  }

  function update(dt) {
    scrollVelocity *= 0.93;
    var target = BASE_SPEED + Math.min(scrollVelocity * 2, 0.04);
    ballSpeed += (target - ballSpeed) * 0.1;

    ballT += ballSpeed;
    if (ballT >= 1) {
      ballT = 0;
      rallyDir *= -1;
      var hitterY = rallyDir === 1 ? P1.y : P2.y;
      hits.push({ x: 0, y: hitterY, z: 2, life: 1 });
      // spawn puff particles
      for (var pj = 0; pj < 10; pj++) { hitPuffs.push({
        x: (Math.random()-0.5)*3, y: hitterY + (Math.random()-0.5)*3, z: 2 + Math.random()*3,
        vx: (Math.random()-0.5)*0.4, vy: rallyDir * (0.2+Math.random()*0.3), vz: (Math.random()-0.5)*0.3,
        life: 0.6 + Math.random()*0.4
      }); }
    }

    targetAngle = getViewAngle(scrollProgress);
    playerTime += dt * 0.001;
  }

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    scale = Math.min(W, H) * 0.8 / CH;
    canvas.width = W * DPR;
    canvas.height = H * DPR;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  function onScroll() {
    var maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    scrollProgress = Math.max(0, Math.min(1, window.scrollY / maxScroll));
    var now = performance.now();
    if (lastScrollTime > 0) {
      var dt = now - lastScrollTime, dy = Math.abs(window.scrollY - lastScrollY);
      if (dt > 5) scrollVelocity = scrollVelocity * 0.7 + (dy / dt) * 0.3;
    }
    lastScrollY = window.scrollY;
    lastScrollTime = now;
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  var prevTime = 0;
  function loop(time) {
    var dt = prevTime ? time - prevTime : 16;
    prevTime = time;
    try {
      update(dt);
      draw(time);
    } catch(e) { debug('LOOP: '+e.message); }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  } catch(e) {
    debug('INIT: '+e.message);
  }

})();
