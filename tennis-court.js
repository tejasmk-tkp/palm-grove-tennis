/* ========================================
   PALM GROVES — Full-page Court Animation
   Scroll-driven rotation, stick figures,
   ball speed linked to scroll velocity.
   ======================================== */

(function () {
  'use strict';

  const canvas = document.getElementById('court-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const DPR = window.devicePixelRatio || 1;

  // ---- court space (origin at centre) ----
  const CW = 50;               // half-width
  const CH = 115;              // half-depth
  const NET_H = 5;             // net height

  // player positions (court coordinates)
  const P1 = { x: -3, y: -108 };  // bottom baseline
  const P2 = { x:  3, y:  108 };  // top baseline

  // ---- state ----
  let W, H;
  let scrollY = 0;
  let scrollProgress = 0;
  let scrollVelocity = 0;       // px/ms, smoothed
  let ballT = 0;                // 0..1 rally progress
  let rallyDir = 1;
  let playerTime = 0;           // idle / swing animation clock
  let lastScrollY = 0;
  let lastScrollTime = 0;
  let prevVelocity = 0;
  let frameId = null;

  // ---- camera ----
  const MIN_ANGLE = 8;
  const MAX_ANGLE = 55;

  // ---- ball ----
  const BASE_SPEED = 0.0025;
  const BALL_ARC = 16;
  const BALL_R = 3.5;
  let ballSpeed = BASE_SPEED;

  // ---- project 3D → 2D (rotate around X-axis) ----
  function project(x, y, z) {
    const angle = MIN_ANGLE + scrollProgress * (MAX_ANGLE - MIN_ANGLE);
    const rad = angle * Math.PI / 180;
    const c = Math.cos(rad), s = Math.sin(rad);
    const yr = y * c - z * s;
    const zr = y * s + z * c;
    const scale = Math.min(W, H) * 0.42 / CH;
    return {
      x: W / 2 + x * scale,
      y: H / 2 - yr * scale,
      z: zr
    };
  }

  // ---- helpers ----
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

  // ---- draw background ----
  function drawBg() {
    const g = ctx.createRadialGradient(W/2, H*0.45, 0, W/2, H*0.45, Math.max(W,H)*0.7);
    g.addColorStop(0,   '#1a6b4d');
    g.addColorStop(0.4, '#0f3d2e');
    g.addColorStop(1,   '#061e16');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  // ---- draw court lines ----
  function drawCourt() {
    const S = 34; // singles half-width
    const SL = 42; // service line offset

    function lp(x, y) { return project(x, y, 0); }

    // court fill
    const c = [lp(-CW,-CH), lp(CW,-CH), lp(CW,CH), lp(-CW,CH)];
    ctx.beginPath();
    ctx.moveTo(c[0].x, c[0].y);
    for (let i = 1; i < 4; i++) ctx.lineTo(c[i].x, c[i].y);
    ctx.closePath();
    ctx.fillStyle = '#145038';
    ctx.fill();
    ctx.strokeStyle = 'rgba(204,255,0,0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // doubles sidelines
    line(lp(-CW,-CH), lp(-CW,CH), 'rgba(255,255,255,0.85)', 1.5);
    line(lp( CW,-CH), lp( CW,CH), 'rgba(255,255,255,0.85)', 1.5);

    // singles sidelines
    line(lp(-S,-CH), lp(-S,CH), 'rgba(255,255,255,0.5)', 1);
    line(lp( S,-CH), lp( S,CH), 'rgba(255,255,255,0.5)', 1);

    // baselines
    line(lp(-CW,-CH), lp(CW,-CH), 'rgba(255,255,255,0.9)', 2.5);
    line(lp(-CW, CH), lp(CW, CH), 'rgba(255,255,255,0.9)', 2.5);

    // service lines
    line(lp(-S,-SL), lp(S,-SL), 'rgba(255,255,255,0.7)', 1.5);
    line(lp(-S, SL), lp(S, SL), 'rgba(255,255,255,0.7)', 1.5);

    // centre service line
    line(lp(0,-SL), lp(0,0), 'rgba(255,255,255,0.6)', 1.2);
    line(lp(0, SL), lp(0,0), 'rgba(255,255,255,0.6)', 1.2);

    // centre marks
    line(lp(0,-CH), lp(0,-CH+4), 'rgba(255,255,255,0.8)', 1.5);
    line(lp(0, CH), lp(0, CH-4), 'rgba(255,255,255,0.8)', 1.5);

    // ---- net ----
    const npL = project(-CW+2, 0, 0);
    const npR = project( CW-2, 0, 0);
    const npLT = project(-CW+2, 0, NET_H);
    const npRT = project( CW-2, 0, NET_H);

    // posts
    line(npL, npLT, 'rgba(204,255,0,0.5)', 2.5);
    line(npR, npRT, 'rgba(204,255,0,0.5)', 2.5);

    // top band
    line(npLT, npRT, 'rgba(255,255,255,0.7)', 2.5);

    // net mesh (vertical strands)
    for (let x = -CW+5; x <= CW-5; x += 5) {
      line(project(x,0,NET_H), project(x,0,0), 'rgba(255,255,255,0.1)', 0.4);
    }
    // horizontal strands
    for (let h = 1.5; h < NET_H; h += 1.5) {
      line(project(-CW+2,0,h), project(CW-2,0,h), 'rgba(255,255,255,0.07)', 0.4);
    }

    // centre strap
    line(project(0,0,0), project(0,0,NET_H), 'rgba(255,255,255,0.35)', 1.2);
  }

  // ---- draw stick-figure player ----
  function drawPlayer(pos, facing, state) {
    // state: { swing: -1..1 (0=idle), sway: number }
    const HEAD_R = 2.2;
    const BODY_LEN = 6;
    const ARM_LEN = 5;
    const LEG_LEN = 4.5;
    const RACKET_LEN = 6;

    // Project body joints
    const head = project(pos.x, pos.y, BODY_LEN + HEAD_R);
    const shoulder = project(pos.x, pos.y, BODY_LEN * 0.7);
    const hip = project(pos.x + state.sway * 0.3, pos.y, 1);
    const footR = project(pos.x + 2 + state.sway * 0.2, pos.y - LEG_LEN * 0.85, 0);
    const footL = project(pos.x - 2 + state.sway * 0.2, pos.y - LEG_LEN * 0.85, 0);

    // Head
    dot(head, HEAD_R * 1.1, 'rgba(255,255,255,0.85)');

    // Body (neck → hip)
    const neck = project(pos.x, pos.y, BODY_LEN * 0.85);
    line(neck, hip, 'rgba(255,255,255,0.7)', 2);

    // Legs
    line(hip, footR, 'rgba(255,255,255,0.6)', 1.5);
    line(hip, footL, 'rgba(255,255,255,0.6)', 1.5);

    // ---- arms & racket ----
    // racquet arm angle depends on swing state
    const swing = state.swing || 0;
    const baseArmAngle = facing * 0.4; // ready position
    const swingOffset = swing * 0.8;   // -0.8 backswing, +0.8 follow-through
    const raAngle = baseArmAngle + swingOffset;
    const laAngle = -facing * 0.3;      // non-racket arm

    const raEnd = project(
      pos.x + Math.cos(raAngle) * ARM_LEN,
      pos.y,
      BODY_LEN * 0.7 + Math.sin(raAngle) * ARM_LEN * 0.5
    );

    const racketEnd = project(
      pos.x + Math.cos(raAngle) * (ARM_LEN + RACKET_LEN),
      pos.y,
      BODY_LEN * 0.7 + Math.sin(raAngle) * (ARM_LEN + RACKET_LEN) * 0.5
    );

    const laEnd = project(
      pos.x + Math.cos(laAngle) * ARM_LEN * 0.8,
      pos.y,
      BODY_LEN * 0.7 + Math.sin(laAngle) * ARM_LEN * 0.4
    );

    // Racket arm
    line(shoulder, raEnd, 'rgba(255,255,255,0.65)', 1.8);

    // Racket handle
    line(raEnd, racketEnd, 'rgba(204,255,0,0.7)', 2);

    // Racket head (ellipse at end)
    ctx.save();
    const racketAngle = Math.atan2(racketEnd.y - raEnd.y, racketEnd.x - raEnd.x);
    ctx.translate(racketEnd.x, racketEnd.y);
    ctx.rotate(racketAngle);
    ctx.strokeStyle = 'rgba(204,255,0,0.5)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 3, 1.8, 0, 0, Math.PI * 2);
    ctx.stroke();
    // strings
    ctx.strokeStyle = 'rgba(255,255,255,0.15)';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 2.3, 1.2, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Non-racket arm
    line(shoulder, laEnd, 'rgba(255,255,255,0.5)', 1.5);
  }

  // ---- compute player state from ball position ----
  function getPlayerState(playerY, ballY, ballApproaching, t, offset) {
    const dist = Math.abs(ballY - playerY);
    const approaching = ballApproaching === (playerY < 0 ? 1 : -1);
    const phase = t + offset;

    if (dist < 40 && approaching) {
      // Ball is coming — swing
      const normalizedDist = dist / 40; // 1 (far) to 0 (close)
      // Backswing when ball is farther, follow-through when close
      const swing = Math.sin((1 - normalizedDist) * Math.PI) * 0.8;
      return { swing: swing * (playerY < 0 ? 1 : -1), sway: Math.sin(phase * 2) * 0.3 };
    }

    // Idle — slight sway, ready position
    return { swing: 0, sway: Math.sin(phase * 1.5) * 0.4 };
  }

  // ---- ball position at time t (0..1) ----
  function ballPos(t) {
    const y = -110 + t * 220;
    const z = Math.sin(t * Math.PI) * BALL_ARC;
    const x = Math.sin(t * Math.PI * 2) * 2;
    return { x, y, z };
  }

  // ---- ball trail ----
  const trail = [];

  // ---- draw ball ----
  function drawBall(bp) {
    const p = project(bp.x, bp.y, bp.z);

    // trail
    trail.push({ x: bp.x, y: bp.y, z: bp.z });
    if (trail.length > 15) trail.shift();
    for (let i = 0; i < trail.length; i++) {
      const t = trail[i];
      const tp = project(t.x, t.y, t.z);
      const a = (i / trail.length) * 0.35;
      dot(tp, 2.5 * (i / trail.length), `rgba(204,255,0,${a})`);
    }

    // shadow
    const sh = project(bp.x, bp.y, 0);
    const sr = 1 + (1 - bp.z / BALL_ARC) * 2.5;
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath();
    ctx.ellipse(sh.x, sh.y, sr, sr * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();

    // glow
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 14);
    g.addColorStop(0, 'rgba(204,255,0,0.5)');
    g.addColorStop(1, 'rgba(204,255,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(p.x - 14, p.y - 14, 28, 28);

    // ball
    ctx.shadowColor = '#ccff00';
    ctx.shadowBlur = 12;
    dot(p, BALL_R, '#ccff00');
    ctx.shadowBlur = 0;

    // seam
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.arc(p.x, p.y, BALL_R, -Math.PI/3, 0);
    ctx.stroke();
  }

  // ---- floating particles ----
  function drawParticles(t) {
    for (let i = 0; i < 10; i++) {
      const ph = (t / 3000 + i / 10) % 1;
      const px = Math.sin(ph * Math.PI * 2 + i * 1.7) * 40;
      const py = Math.cos(ph * Math.PI * 2.3 + i * 0.9) * 90 + 15;
      const pz = Math.sin(ph * Math.PI * 3 + i) * 3 + 2;
      const pp = project(px, py * 0.4, pz);
      const a = 0.06 + Math.sin(ph * Math.PI * 2) * 0.04;
      dot(pp, 0.8, `rgba(204,255,0,${a})`);
    }
  }

  // ---- main draw ----
  function draw(time) {
    ctx.clearRect(0, 0, W, H);
    drawBg();
    drawCourt();
    drawParticles(time);

    // ball
    const bp = ballPos(ballT);
    const ballIsBottomToTop = rallyDir === 1;

    // player states
    const p1State = getPlayerState(P1.y, bp.y, ballIsBottomToTop, playerTime, 0);
    const p2State = getPlayerState(P2.y, bp.y, !ballIsBottomToTop, playerTime, 1.3);

    // Z-order: draw bottom player first, then ball, then top player
    // (bottom is at y=-108 which projects to lower screen)
    // Determine who's "in front" based on projected Y
    const p1proj = project(P1.x, P1.y, 0);
    const p2proj = project(P2.x, P2.y, 0);

    // Draw bottom player (lower on screen)
    drawPlayer(P1, 1, p1State);
    drawBall(bp);
    drawPlayer(P2, -1, p2State);
  }

  // ---- update ----
  function update(dt) {
    // decay previous speed toward base
    const targetSpeed = BASE_SPEED + Math.min(scrollVelocity * 1.5, 0.03);
    ballSpeed += (targetSpeed - ballSpeed) * 0.08;

    ballT += ballSpeed;
    if (ballT >= 1) {
      ballT = 0;
      rallyDir *= -1;
    }

    playerTime += dt * 0.001;
  }

  // ---- resize ----
  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * DPR;
    canvas.height = H * DPR;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  // ---- scroll tracking ----
  function onScroll() {
    scrollY = window.scrollY;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    scrollProgress = Math.max(0, Math.min(1, scrollY / maxScroll));

    // velocity
    const now = performance.now();
    if (lastScrollTime > 0) {
      const dt = now - lastScrollTime;
      const dy = Math.abs(scrollY - lastScrollY);
      if (dt > 5) {
        const rawVel = dy / dt;
        prevVelocity = prevVelocity * 0.7 + rawVel * 0.3;
        scrollVelocity = prevVelocity;
      }
    }
    lastScrollY = scrollY;
    lastScrollTime = now;
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ---- main loop ----
  let prevTime = 0;

  function loop(time) {
    const dt = prevTime ? time - prevTime : 16;
    prevTime = time;

    update(dt);
    draw(time);
    frameId = requestAnimationFrame(loop);
  }

  frameId = requestAnimationFrame(loop);
})();
