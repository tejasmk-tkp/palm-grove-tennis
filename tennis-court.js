/* ========================================
   PALM GROVES — Court Animation v4
   Section-based views, ease-out ball,
   both players visibly hit.
   ======================================== */

(function () {
  'use strict';

  const canvas = document.getElementById('court-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const DPR = window.devicePixelRatio || 1;

  const CW = 50;
  const CH = 115;
  const NET_H = 5;

  const P1 = { x: -4, y: -108 };
  const P2 = { x:  4, y:  108 };

  let W, H, scale;
  let scrollProgress = 0;
  let scrollVelocity = 0;
  let ballT = 0;
  let rallyDir = 1;
  let playerTime = 0;
  let lastScrollY = 0;
  let lastScrollTime = 0;
  let targetAngle = 0;

  // ── section-based view angles ──
  const VIEWS = [
    { start: 0.00, end: 0.14, angle: 0 },
    { start: 0.14, end: 0.33, angle: 22 },
    { start: 0.33, end: 0.52, angle: 40 },
    { start: 0.52, end: 0.70, angle: 58 },
    { start: 0.70, end: 0.87, angle: 74 },
    { start: 0.87, end: 1.00, angle: 85 },
  ];

  function getViewAngle(progress) {
    let totalW = 0, weighted = 0;
    for (const v of VIEWS) {
      const c = (v.start + v.end) / 2;
      const hw = (v.end - v.start) / 2 + 0.04;
      const d = Math.abs(progress - c);
      const w = Math.max(0, 1 - d / hw);
      weighted += v.angle * w;
      totalW += w;
    }
    return totalW > 0 ? weighted / totalW : 85;
  }

  // ── hit particles ──
  const hits = [];

  // ── project (Y-axis rotation) ──
  function project(x, y, z) {
    const rad = targetAngle * Math.PI / 180;
    const c = Math.cos(rad), s = Math.sin(rad);
    const xr = x * c - z * s;
    const yr = y;
    const zr = x * s + z * c;
    return {
      x: W / 2 + yr * scale,
      y: H / 2 - xr * scale,
      z: zr
    };
  }

  // ── helpers ──
  function line(a, b, color, w) {
    ctx.strokeStyle = color;
    ctx.lineWidth = w || 1;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  function dot(p, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
  }

  // ── background ──
  function drawBg() {
    const g = ctx.createRadialGradient(W/2, H*0.45, 0, W/2, H*0.45, Math.max(W,H)*0.8);
    g.addColorStop(0, '#1f7055'); g.addColorStop(0.35, '#145038'); g.addColorStop(1, '#061e16');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }

  // ── court ──
  function drawCourt() {
    const S = 34, SL = 42;
    const p = (x, y) => project(x, y, 0);
    const cl = (a, b, op, w) => line(a, b, `rgba(255,255,255,${op})`, w);

    const c = [p(-CW,-CH), p(CW,-CH), p(CW,CH), p(-CW,CH)];
    ctx.beginPath(); ctx.moveTo(c[0].x, c[0].y);
    for (let i = 1; i < 4; i++) ctx.lineTo(c[i].x, c[i].y);
    ctx.closePath();
    ctx.fillStyle = '#0f3d2e'; ctx.fill();
    ctx.strokeStyle = 'rgba(204,255,0,0.1)'; ctx.lineWidth = 1; ctx.stroke();

    cl(p(-CW,-CH), p(-CW,CH), 0.85, 2);
    cl(p( CW,-CH), p( CW,CH), 0.85, 2);
    cl(p(-S,-CH),  p(-S,CH),  0.55, 1.5);
    cl(p( S,-CH),  p( S,CH),  0.55, 1.5);
    cl(p(-CW,-CH), p(CW,-CH), 0.95, 3);
    cl(p(-CW, CH), p(CW, CH), 0.95, 3);
    cl(p(-S,-SL),  p(S,-SL),  0.7,  2);
    cl(p(-S, SL),  p(S, SL),  0.7,  2);
    cl(p(0,-SL),   p(0,0),    0.65, 1.5);
    cl(p(0, SL),   p(0,0),    0.65, 1.5);
    cl(p(0,-CH),   p(0,-CH+5),0.85, 2);
    cl(p(0, CH),   p(0, CH-5),0.85, 2);

    // net
    const nB = project(0, -CH+1, 0), nT = project(0, CH-1, 0);
    const nBt = project(0, -CH+1, NET_H), nTt = project(0, CH-1, NET_H);
    cl(nB, nBt, 0.6, 3); cl(nT, nTt, 0.6, 3); cl(nBt, nTt, 0.75, 3);
    for (let y = -CH+6; y <= CH-6; y += 5)
      cl(project(0, y, NET_H), project(0, y, 0), 0.1, 0.5);
    cl(project(0,0,0), project(0,0,NET_H), 0.4, 1.5);
  }

  // ── stick figure (bigger, more movement) ──
  function drawPlayer(pos, facing, swing, sway) {
    const HR = 3.5, BL = 9, AL = 7, LL = 6, RL = 8;

    const head = project(pos.x, pos.y, BL + HR);
    const shoulder = project(pos.x + sway*0.3, pos.y, BL*0.7);
    const hip = project(pos.x + sway*0.4, pos.y, 1);
    const footR = project(pos.x + 3 + sway*0.3, pos.y - LL*0.85, 0);
    const footL = project(pos.x - 3 + sway*0.3, pos.y - LL*0.85, 0);
    const neck = project(pos.x, pos.y, BL*0.85);

    // head
    dot(head, HR*1.2, 'rgba(255,255,255,0.9)');

    // body
    line(neck, hip, 'rgba(255,255,255,0.75)', 3);

    // legs
    line(hip, footR, 'rgba(255,255,255,0.6)', 2.5);
    line(hip, footL, 'rgba(255,255,255,0.6)', 2.5);

    // arm angles
    const base = facing * 0.35;
    const swOff = swing * 1.0;
    const ra = base + swOff;
    const la = -facing * 0.25 + Math.sin(playerTime * 2) * 0.1;

    const raEnd = project(pos.x + Math.cos(ra)*AL, pos.y, BL*0.7 + Math.sin(ra)*AL*0.5);
    const rktEnd = project(pos.x + Math.cos(ra)*(AL+RL), pos.y, BL*0.7 + Math.sin(ra)*(AL+RL)*0.5);
    const laEnd = project(pos.x + Math.cos(la)*AL*0.8, pos.y, BL*0.7 + Math.sin(la)*AL*0.4);

    // racket arm
    line(shoulder, raEnd, 'rgba(255,255,255,0.7)', 2.5);

    // racket handle
    line(raEnd, rktEnd, 'rgba(204,255,0,0.9)', 3);

    // racket head
    const rA = Math.atan2(rktEnd.y - raEnd.y, rktEnd.x - raEnd.x);
    ctx.save();
    ctx.translate(rktEnd.x, rktEnd.y);
    ctx.rotate(rA);
    ctx.strokeStyle = 'rgba(204,255,0,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 0, 4, 2.5, 0, 0, Math.PI*2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.ellipse(0, 0, 3, 1.8, 0, 0, Math.PI*2); ctx.stroke();
    ctx.restore();

    // other arm
    line(shoulder, laEnd, 'rgba(255,255,255,0.5)', 2);
  }

  // ── swing ──
  function getSwing(rallyDir, ballY, playerY) {
    const goingRight = rallyDir === 1;
    const isMe = (playerY < 0 && goingRight) || (playerY > 0 && !goingRight);
    if (!isMe) return 0;
    const dist = Math.abs(ballY - playerY);
    if (dist > 60) return 0;
    // -1 (backswing at dist=60) → +1 (follow-through at dist=0)
    return Math.cos((dist / 60) * Math.PI);
  }

  // ── ball (ease-out: fast off the racquet, slow at receiver) ──
  function ballPos(t) {
    const e = 1 - Math.pow(1 - t, 2); // ease-out
    const y = -108 + e * 216;
    const z = Math.sin(t * Math.PI) * BALL_ARC;
    const x = Math.sin(t * Math.PI * 2.5) * 3;
    return { x, y, z };
  }

  // ── trail ──
  const trail = [];

  function drawBall(bp) {
    const p = project(bp.x, bp.y, bp.z);

    trail.push({ x: bp.x, y: bp.y, z: bp.z });
    if (trail.length > 20) trail.shift();
    for (let i = 0; i < trail.length; i++) {
      const t = trail[i];
      const tp = project(t.x, t.y, t.z);
      const a = (i / trail.length) * 0.3;
      dot(tp, 3.5 * (i / trail.length), `rgba(204,255,0,${a})`);
    }

    // shadow
    const sh = project(bp.x, bp.y, 0);
    const sr = 1.5 + (1 - bp.z / BALL_ARC) * 3.5;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(sh.x, sh.y, sr, sr*0.6, 0, 0, Math.PI*2); ctx.fill();

    // glow
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 20);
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

  // ── hit flash ──
  function drawHits() {
    for (let i = hits.length - 1; i >= 0; i--) {
      const h = hits[i];
      h.life -= 0.025;
      if (h.life <= 0) { hits.splice(i, 1); continue; }
      const hp = project(h.x, h.y, h.z + h.life * 5);
      const r = (1 - h.life) * 8 + 2;
      const a = h.life * 0.7;
      ctx.strokeStyle = `rgba(204,255,0,${a})`;
      ctx.lineWidth = 2;
      for (let j = 0; j < 4; j++) {
        const ang = j * Math.PI / 2 + h.life * 0.5;
        ctx.beginPath();
        ctx.moveTo(hp.x + Math.cos(ang)*r*0.3, hp.y + Math.sin(ang)*r*0.3);
        ctx.lineTo(hp.x + Math.cos(ang)*r, hp.y + Math.sin(ang)*r);
        ctx.stroke();
      }
    }
  }

  // ── particles ──
  function drawParticles(tm) {
    for (let i = 0; i < 12; i++) {
      const ph = (tm / 3000 + i / 12) % 1;
      const px = Math.sin(ph*Math.PI*2 + i*1.7) * 40;
      const py = Math.cos(ph*Math.PI*2.3 + i*0.9) * 90 + 15;
      const pz = Math.sin(ph*Math.PI*3 + i) * 3 + 2;
      const pp = project(px, py*0.4, pz);
      const a = 0.08 + Math.sin(ph*Math.PI*2)*0.05;
      dot(pp, 1, `rgba(204,255,0,${a})`);
    }
  }

  // ── draw ──
  function draw(time) {
    ctx.clearRect(0, 0, W, H);
    drawBg();
    drawCourt();
    drawParticles(time);

    const bp = ballPos(ballT);

    // swing
    const s1 = getSwing(rallyDir, bp.y, P1.y);
    const s2 = getSwing(rallyDir, bp.y, P2.y);
    const sw1 = Math.sin(playerTime * 1.5) * 0.6;
    const sw2 = Math.sin(playerTime * 1.5 + 1.3) * 0.6;

    // z-order
    const p1z = project(P1.x, P1.y, 0).z;
    const p2z = project(P2.x, P2.y, 0).z;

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

  // ── update ──
  let lastDir = 1;
  function update(dt) {
    scrollVelocity *= 0.93;
    const target = BASE_SPEED + Math.min(scrollVelocity * 2, 0.04);
    ballSpeed += (target - ballSpeed) * 0.1;

    ballT += ballSpeed;
    if (ballT >= 1) {
      ballT = 0;
      rallyDir *= -1;

      // spawn hit flash at the player who just hit
      const hitterY = rallyDir === 1 ? P1.y : P2.y;
      hits.push({ x: 0, y: hitterY, z: 2, life: 1 });
    }

    targetAngle = getViewAngle(scrollProgress);
    playerTime += dt * 0.001;
  }

  // ── resize ──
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

  // ── scroll ──
  function onScroll() {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    scrollProgress = Math.max(0, Math.min(1, window.scrollY / maxScroll));
    const now = performance.now();
    if (lastScrollTime > 0) {
      const dt = now - lastScrollTime, dy = Math.abs(window.scrollY - lastScrollY);
      if (dt > 5) scrollVelocity = scrollVelocity * 0.7 + (dy / dt) * 0.3;
    }
    lastScrollY = window.scrollY;
    lastScrollTime = now;
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ── loop ──
  let prevTime = 0;
  function loop(time) {
    const dt = prevTime ? time - prevTime : 16;
    prevTime = time;
    update(dt);
    draw(time);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
