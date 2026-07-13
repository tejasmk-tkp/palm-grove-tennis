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
    // Two-axis rotation: yaw (Y-axis) + pitch (X-axis)
    var yawRad = targetAngle * Math.PI / 180;
    var pitchRad = scrollProgress * 40 * Math.PI / 180;

    var cY = Math.cos(yawRad), sY = Math.sin(yawRad);
    var cP = Math.cos(pitchRad), sP = Math.sin(pitchRad);

    // Y-axis rotation first (yaw — swings side to side)
    var x1 = x * cY + z * sY;
    var y1 = y;
    var z1 = -x * sY + z * cY;

    // X-axis rotation (pitch — tilts forward)
    var x2 = x1;
    var y2 = y1 * cP - z1 * sP;
    var z2 = y1 * sP + z1 * cP;

    return {
      x: W / 2 + y2 * scale,
      y: H / 2 - x2 * scale,
      z: z2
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

    // net — runs along court width (x-axis) at y=0 → vertical on screen
    var nL = project(-CW+2, 0, 0), nR = project(CW-2, 0, 0);
    var nLt = project(-CW+2, 0, NET_H), nRt = project(CW-2, 0, NET_H);
    cl(nL, nLt, 0.6, 3); cl(nR, nRt, 0.6, 3); cl(nLt, nRt, 0.75, 3);
    for (var x2 = -CW+5; x2 <= CW-5; x2 += 4)
      cl(project(x2, 0, NET_H), project(x2, 0, 0), 0.1, 0.5);
    cl(project(0,0,0), project(0,0,NET_H), 0.4, 1.5);
  }

  function drawPlayer(pos, facing, swing, sway) {
    // Silhouette style — thick strokes, simple shapes (matching intro)
    var sc = scale;
    var col = 'rgba(255,255,255,0.85)';
    var col2 = 'rgba(255,255,255,0.45)';
    var colR = 'rgba(204,255,0,0.85)';
    var HR = 4.5, BL = 13, AL = 10, LL = 9, RL = 9;

    function p(x, y, z) { return project(pos.x + x, pos.y + y, z); }

    // Ground shadow
    var sh = p(0, 0, 0);
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.beginPath(); ctx.ellipse(sh.x, sh.y, 8*sc/2, 4*sc/2, 0, 0, Math.PI*2); ctx.fill();

    // Legs — mirrored stance (both have back leg away from net, relative to facing)
    function knee(s) { return p(s * 5 * facing + sway*0.4, -LL*0.5, 2); }
    function foot(s) { return p(s * 7 * facing + sway*0.5, -LL*0.8, 0); }
    var hip = p(sway*0.5, 0, 1);

    ctx.strokeStyle = col2; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(hip.x, hip.y); ctx.lineTo(knee(1).x, knee(1).y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(knee(1).x, knee(1).y); ctx.lineTo(foot(1).x, foot(1).y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hip.x, hip.y); ctx.lineTo(knee(-1).x, knee(-1).y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(knee(-1).x, knee(-1).y); ctx.lineTo(foot(-1).x, foot(-1).y); ctx.stroke();
    dot(foot(1).x, foot(1).y, 3*sc/2, col2);
    dot(foot(-1).x, foot(-1).y, 3*sc/2, col2);

    // Torso — curved thick stroke
    var neck = p(sway*0.15, 0, BL*0.85);
    var waist = p(sway*0.3, 0, BL*0.3);
    ctx.strokeStyle = col; ctx.lineWidth = 7*sc/2; ctx.lineCap = 'round';
    ctx.beginPath();
    var midX = (neck.x + waist.x) / 2 - 3;
    var midY = (neck.y + waist.y) / 2;
    ctx.moveTo(neck.x, neck.y);
    ctx.quadraticCurveTo(midX, midY, waist.x, waist.y);
    ctx.stroke();

    // Head
    var head = p(sway*0.1, 0, BL + HR);
    dot(head.x, head.y, 5*sc/2, col);

    // Racket arm
    var baseArm = facing * 0.35;
    var swingOff = swing * 1.1;
    var ra = baseArm + swingOff;

    var shoulder = p(sway*0.2, 0, BL*0.65);
    var raEnd = p(Math.cos(ra) * AL, 0, BL*0.65 + Math.sin(ra) * AL * 0.4);
    var rktEnd = p(Math.cos(ra) * (AL + RL), 0, BL*0.65 + Math.sin(ra) * (AL + RL) * 0.4);

    ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(shoulder.x, shoulder.y); ctx.lineTo(raEnd.x, raEnd.y); ctx.stroke();

    ctx.strokeStyle = colR; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(raEnd.x, raEnd.y); ctx.lineTo(rktEnd.x, rktEnd.y); ctx.stroke();

    // Racket head
    var rA = Math.atan2(rktEnd.y - raEnd.y, rktEnd.x - raEnd.x);
    ctx.save();
    ctx.translate(rktEnd.x, rktEnd.y);
    ctx.rotate(rA);
    ctx.strokeStyle = 'rgba(204,255,0,0.6)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(0, 0, 5, 3, 0, 0, Math.PI*2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.15)'; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.ellipse(0, 0, 3.5, 2, 0, 0, Math.PI*2); ctx.stroke();
    ctx.restore();

    // Other arm (relaxed)
    var la = -facing * 0.15;
    var laEnd = p(Math.cos(la) * AL * 0.6, 0, BL*0.65 + Math.sin(la) * AL * 0.3);
    ctx.strokeStyle = col2; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(shoulder.x, shoulder.y); ctx.lineTo(laEnd.x, laEnd.y); ctx.stroke();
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
      y: rallyDir * (-108 + e * 216),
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
    var sw1 = Math.sin(playerTime * 1.2) * 2;
    var sw2 = Math.sin(playerTime * 1.2 + 1.8) * 2;
    // Lateral shuffle along baseline
    var lat1 = Math.sin(playerTime * 0.7) * 6;
    var lat2 = Math.sin(playerTime * 0.7 + 2.1) * 6;
    var p1 = { x: P1.x + lat1, y: P1.y };
    var p2 = { x: P2.x + lat2, y: P2.y };

    var p1z = project(p1.x, p1.y, 0).z;
    var p2z = project(p2.x, p2.y, 0).z;

    if (p1z < p2z) {
      drawPlayer(p2, -1, s2, sw2);
      drawBall(bp);
      drawHits();
      drawPlayer(p1, 1, s1, sw1);
    } else {
      drawPlayer(p1, 1, s1, sw1);
      drawBall(bp);
      drawHits();
      drawPlayer(p2, -1, s2, sw2);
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
    // Fit court within viewport: depth (2*CH) maps to screen X, width (2*CW) to screen Y
    scale = Math.min(W / (2 * CH), H / (2 * CW)) * 0.88;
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
