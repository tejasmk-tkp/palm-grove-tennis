/* ========================================
   PALM GROVES — Full-page Court Animation
   HORIZONTAL court, Y-axis rotation,
   both players hit, natural ball arc.
   ======================================== */

(function () {
  'use strict';

  const canvas = document.getElementById('court-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const DPR = window.devicePixelRatio || 1;

  // ── court space (origin at centre) ──
  const CW = 50;               // half-width  (short axis)
  const CH = 115;              // half-depth  (long axis — now horizontal)
  const NET_H = 5;

  // player positions — now left & right
  const P1 = { x: -3, y: -108 };  // left player
  const P2 = { x:  3, y:  108 };  // right player

  // ── state ──
  let W, H, scale;
  let scrollProgress = 0;
  let scrollVelocity = 0;
  let ballT = 0;
  let rallyDir = 1;             // 1 = left→right, -1 = right→left
  let playerTime = 0;
  let lastScrollY = 0;
  let lastScrollTime = 0;

  // ── camera (Y-axis rotation) ──
  // θ=0: top view → θ=85: front view
  const MIN_ANGLE = 0;
  const MAX_ANGLE = 85;

  // ── ball ──
  const BASE_SPEED = 0.0025;
  const BALL_ARC = 18;
  let ballSpeed = BASE_SPEED;

  // ── project (Y-axis rotation: court depth → screen X) ──
  function project(x, y, z) {
    const angle = MIN_ANGLE + scrollProgress * (MAX_ANGLE - MIN_ANGLE);
    const rad = angle * Math.PI / 180;
    const c = Math.cos(rad), s = Math.sin(rad);

    // rotate around Y-axis
    const xr = x * c - z * s;   // court width mixes with height
    const yr = y;                // court depth unchanged → maps to screen X
    const zr = x * s + z * c;   // for z-ordering

    return {
      x: W / 2 + yr * scale,    // court depth → screen left-right
      y: H / 2 - xr * scale,    // court width → screen up-down
      z: zr
    };
  }

  // ── helpers ──
  function line(a, b, color, w) {
    ctx.strokeStyle = color;
    ctx.lineWidth = w || 1;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  function dot(p, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // ── background ──
  function drawBg() {
    const g = ctx.createRadialGradient(W/2, H*0.45, 0, W/2, H*0.45, Math.max(W,H)*0.8);
    g.addColorStop(0,   '#1f7055');
    g.addColorStop(0.35,'#145038');
    g.addColorStop(1,   '#061e16');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  // ── court (HORIZONTAL — net runs top-bottom) ──
  function drawCourt() {
    const S = 34;
    const SL = 42;

    function p(x, y) { return project(x, y, 0); }

    // fill
    const c = [p(-CW,-CH), p(CW,-CH), p(CW,CH), p(-CW,CH)];
    ctx.beginPath();
    ctx.moveTo(c[0].x, c[0].y);
    for (let i = 1; i < 4; i++) ctx.lineTo(c[i].x, c[i].y);
    ctx.closePath();
    ctx.fillStyle = '#0f3d2e';
    ctx.fill();
    ctx.strokeStyle = 'rgba(204,255,0,0.12)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // lines
    function cl(a, b, op, w) { line(a, b, `rgba(255,255,255,${op})`, w); }

    // doubles sidelines (top & bottom — court width)
    cl(p(-CW,-CH), p(-CW,CH), 0.85, 2);
    cl(p( CW,-CH), p( CW,CH), 0.85, 2);

    // singles sidelines
    cl(p(-S,-CH), p(-S,CH), 0.55, 1.5);
    cl(p( S,-CH), p( S,CH), 0.55, 1.5);

    // baselines (left & right — court depth ends)
    cl(p(-CW,-CH), p(CW,-CH), 0.95, 3);
    cl(p(-CW, CH), p(CW, CH), 0.95, 3);

    // service lines
    cl(p(-S,-SL), p(S,-SL), 0.7, 2);
    cl(p(-S, SL), p(S, SL), 0.7, 2);

    // centre service line (runs along court depth)
    cl(p(0,-SL), p(0,0), 0.65, 1.5);
    cl(p(0, SL), p(0,0), 0.65, 1.5);

    // centre marks
    cl(p(0,-CH), p(0,-CH+5), 0.85, 2);
    cl(p(0, CH), p(0, CH-5), 0.85, 2);

    // ── net (vertical — top to bottom on screen) ──
    // Net runs along the Y-axis (court depth) at x=0
    const nBot = project(0, -CH+1, 0);
    const nTop = project(0, CH-1, 0);
    const nBotT = project(0, -CH+1, NET_H);
    const nTopT = project(0, CH-1, NET_H);

    // posts (top & bottom)
    cl(nBot, nBotT, 0.6, 3);
    cl(nTop, nTopT, 0.6, 3);

    // top band
    cl(nBotT, nTopT, 0.75, 3);

    // net mesh (horizontal strands — along court width)
    for (let x = -S+2; x <= S-2; x += 4) {
      cl(project(x, -CH+1, NET_H), project(x, -CH+1, 0), 0.12, 0.5);
      cl(project(x, CH-1, NET_H), project(x, CH-1, 0), 0.12, 0.5);
    }

    // vertical strands (along court depth)
    for (let y = -CH+5; y <= CH-5; y += 5) {
      cl(project(0, y, NET_H), project(0, y, 0), 0.08, 0.5);
    }

    // centre strap
    cl(project(0, 0, 0), project(0, 0, NET_H), 0.4, 1.5);
  }

  // ── stick-figure player ──
  function drawPlayer(pos, facing, swing, sway) {
    const HEAD_R = 3;
    const BODY_LEN = 8;
    const ARM_LEN = 6;
    const LEG_LEN = 5.5;
    const RACKET_LEN = 7;

    const head = project(pos.x, pos.y, BODY_LEN + HEAD_R);
    const shoulder = project(pos.x + sway * 0.2, pos.y, BODY_LEN * 0.7);
    const hip = project(pos.x + sway * 0.3, pos.y, 1);
    const footR = project(pos.x + 2.5 + sway * 0.2, pos.y - LEG_LEN * 0.85, 0);
    const footL = project(pos.x - 2.5 + sway * 0.2, pos.y - LEG_LEN * 0.85, 0);
    const neck = project(pos.x, pos.y, BODY_LEN * 0.85);

    // head
    dot(head, HEAD_R * 1.2, 'rgba(255,255,255,0.9)');

    // body
    line(neck, hip, 'rgba(255,255,255,0.75)', 2.5);

    // legs
    line(hip, footR, 'rgba(255,255,255,0.6)', 2);
    line(hip, footL, 'rgba(255,255,255,0.6)', 2);

    // arms
    const baseAngle = facing * 0.35;
    const swingOffset = swing * 0.9;   // ← more dramatic
    const ra = baseAngle + swingOffset;
    const la = -facing * 0.25;

    const raEnd = project(
      pos.x + Math.cos(ra) * ARM_LEN,
      pos.y,
      BODY_LEN * 0.7 + Math.sin(ra) * ARM_LEN * 0.5
    );

    const racketEnd = project(
      pos.x + Math.cos(ra) * (ARM_LEN + RACKET_LEN),
      pos.y,
      BODY_LEN * 0.7 + Math.sin(ra) * (ARM_LEN + RACKET_LEN) * 0.5
    );

    const laEnd = project(
      pos.x + Math.cos(la) * ARM_LEN * 0.8,
      pos.y,
      BODY_LEN * 0.7 + Math.sin(la) * ARM_LEN * 0.4
    );

    // arm
    line(shoulder, raEnd, 'rgba(255,255,255,0.7)', 2);

    // racket handle
    line(raEnd, racketEnd, 'rgba(204,255,0,0.8)', 2.5);

    // racket head
    const rAngle = Math.atan2(racketEnd.y - raEnd.y, racketEnd.x - raEnd.x);
    ctx.save();
    ctx.translate(racketEnd.x, racketEnd.y);
    ctx.rotate(rAngle);
    ctx.strokeStyle = 'rgba(204,255,0,0.6)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 3.5, 2.2, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, 2.6, 1.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // other arm
    line(shoulder, laEnd, 'rgba(255,255,255,0.5)', 1.5);
  }

  // ── swing: BOTH players hit back ──
  function getSwing(rallyDir, ballY, playerY) {
    // player is hitting when ball is approaching them
    const ballGoingRight = rallyDir === 1;
    const isHitter = (playerY < 0 && ballGoingRight) || (playerY > 0 && !ballGoingRight);
    if (!isHitter) return 0;

    const dist = Math.abs(ballY - playerY);
    if (dist > 55) return 0;

    // cos mapping: far → backswing (-1), close → follow-through (+1)
    return Math.cos((dist / 55) * Math.PI);
  }

  // ── ball position (natural arc, smooth accel) ──
  function ballPos(t) {
    // y: left→right with slight accel/decel
    const y = -108 + t * 216;
    // z: parabolic arc
    const z = Math.sin(t * Math.PI) * BALL_ARC;
    // x: slight lateral movement
    const x = Math.sin(t * Math.PI * 2.5) * 3;
    return { x, y, z };
  }

  // ── ball trail ──
  const trail = [];

  function drawBall(bp) {
    const p = project(bp.x, bp.y, bp.z);

    // trail
    trail.push({ x: bp.x, y: bp.y, z: bp.z });
    if (trail.length > 18) trail.shift();
    for (let i = 0; i < trail.length; i++) {
      const t = trail[i];
      const tp = project(t.x, t.y, t.z);
      const a = (i / trail.length) * 0.3;
      dot(tp, 3 * (i / trail.length), `rgba(204,255,0,${a})`);
    }

    // shadow
    const sh = project(bp.x, bp.y, 0);
    const sr = 1.5 + (1 - bp.z / BALL_ARC) * 3;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(sh.x, sh.y, sr, sr * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();

    // glow
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 18);
    g.addColorStop(0, 'rgba(204,255,0,0.5)');
    g.addColorStop(1, 'rgba(204,255,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(p.x - 18, p.y - 18, 36, 36);

    // ball
    ctx.shadowColor = '#ccff00';
    ctx.shadowBlur = 14;
    dot(p, 4.5, '#ccff00');
    ctx.shadowBlur = 0;

    // seam
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4.5, -Math.PI/3, 0);
    ctx.stroke();
  }

  // ── particles ──
  function drawParticles(t) {
    for (let i = 0; i < 12; i++) {
      const ph = (t / 3000 + i / 12) % 1;
      const px = Math.sin(ph * Math.PI * 2 + i * 1.7) * 40;
      const py = Math.cos(ph * Math.PI * 2.3 + i * 0.9) * 90 + 15;
      const pz = Math.sin(ph * Math.PI * 3 + i) * 3 + 2;
      const pp = project(px, py * 0.4, pz);
      const a = 0.08 + Math.sin(ph * Math.PI * 2) * 0.05;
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

    // both players swing
    const s1 = getSwing(rallyDir, bp.y, P1.y);
    const s2 = getSwing(rallyDir, bp.y, P2.y);
    const sw1 = Math.sin(playerTime * 1.5) * 0.5;
    const sw2 = Math.sin(playerTime * 1.5 + 1.3) * 0.5;

    // z-order: farther from viewer first (lower z after rotation)
    const p1z = project(P1.x, P1.y, 0).z;
    const p2z = project(P2.x, P2.y, 0).z;

    if (p1z < p2z) {
      drawPlayer(P1, 1, s1, sw1);
      drawBall(bp);
      drawPlayer(P2, -1, s2, sw2);
    } else {
      drawPlayer(P2, -1, s2, sw2);
      drawBall(bp);
      drawPlayer(P1, 1, s1, sw1);
    }
  }

  // ── update ──
  function update(dt) {
    // decay scroll velocity every frame
    scrollVelocity *= 0.93;

    const targetSpeed = BASE_SPEED + Math.min(scrollVelocity * 2, 0.04);
    ballSpeed += (targetSpeed - ballSpeed) * 0.1;

    ballT += ballSpeed;
    if (ballT >= 1) {
      ballT = 0;
      rallyDir *= -1;
    }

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
      const dt = now - lastScrollTime;
      const dy = Math.abs(window.scrollY - lastScrollY);
      if (dt > 5) {
        scrollVelocity = scrollVelocity * 0.7 + (dy / dt) * 0.3;
      }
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
