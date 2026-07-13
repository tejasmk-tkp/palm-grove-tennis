/* ========================================
   PALM GROVES — Scroll-driven Court Animation
   Canvas-based faux-3D tennis court that
   rotates as you scroll, with a live rally.
   ======================================== */

(function () {
  'use strict';

  const canvas = document.getElementById('court-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const DPR = window.devicePixelRatio || 1;

  // ---- court constants (local space, origin at centre) ----
  const CW = 100;             // court half-width
  const CH = 120;             // court half-depth
  const NET_H = 5;            // net height in local units
  const BALL_RISE = 16;       // max ball arc height
  const PLAYER_R = 6;         // player body radius

  // ---- state ----
  let W, H;                   // canvas logical size
  let scrollProgress = 0;     // 0 = top of hero, 1 = hero fully scrolled
  let ballT = 0;              // 0..1 rally progress
  let rallyDir = 1;           // 1 = bottom→top, -1 = top→bottom
  let playerSway = 0;         // idle animation phase

  // ---- camera ----
  const MIN_ANGLE = 12;       // degrees — starting tilt
  const MAX_ANGLE = 52;       // degrees — full scroll

  // ---- resize ----
  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    W = rect.width;
    H = rect.height;
    canvas.width = W * DPR;
    canvas.height = H * DPR;
    // scale once, not per frame
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  // ---- scroll tracking ----
  function onScroll() {
    const hero = canvas.closest('.hero');
    if (!hero) return;
    const rect = hero.getBoundingClientRect();
    const heroH = hero.offsetHeight;
    scrollProgress = Math.max(0, Math.min(1, -rect.top / heroH));
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ---- 3D projection (rotation around X-axis) ----
  function project(x, y, z) {
    const rad = ((MIN_ANGLE + scrollProgress * (MAX_ANGLE - MIN_ANGLE)) * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);

    // rotate around X-axis: y (depth) and z (height) mix
    const yr = y * cos - z * sin;
    const zr = y * sin + z * cos;

    // scale & centre on canvas
    // court half-depth CH should take up ~45% of the min canvas dimension
    const scale = Math.min(W, H) * 0.45 / CH;
    const cx = W / 2 + x * scale;
    const cy = H / 2 - yr * scale;

    return { x: cx, y: cy, z: zr };
  }

  // ---- rally ball position ----
  function ballPosition(t) {
    const y = -115 + t * 230;
    const z = Math.sin(t * Math.PI) * BALL_RISE;
    const x = Math.sin(t * Math.PI * 2) * 2.5;
    return { x, y, z };
  }

  // ---- draw helpers ----
  function drawLine(p1, p2, color, width) {
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = width || 1.5;
    ctx.stroke();
  }

  function drawPoly(points, fill, stroke, width) {
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width || 1.5; ctx.stroke(); }
  }

  // ---- drawing ----
  function drawBackground() {
    // subtle gradient
    const grad = ctx.createRadialGradient(W / 2, H * 0.45, 0, W / 2, H * 0.45, Math.max(W, H) * 0.7);
    grad.addColorStop(0, '#0f3d2e');
    grad.addColorStop(1, '#061e16');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  }

  function drawCourt() {
    // court surface polygon
    const c = [
      project(-CW, -CH, 0),
      project( CW, -CH, 0),
      project( CW,  CH, 0),
      project(-CW,  CH, 0),
    ];
    drawPoly(c, '#134d38', 'rgba(204,255,0,0.35)', 1.5);

    // ---- lines ----
    const lineOpts = { color: 'rgba(255,255,255,0.75)', width: 1.5 };

    // doubles sidelines
    drawLine(project(-CW, -CH, 0), project(-CW, CH, 0), lineOpts.color, lineOpts.width);
    drawLine(project( CW, -CH, 0), project( CW, CH, 0), lineOpts.color, lineOpts.width);

    // singles sidelines
    const S = 34; // singles half-width
    drawLine(project(-S, -CH, 0), project(-S, CH, 0), 'rgba(255,255,255,0.5)', 1.2);
    drawLine(project( S, -CH, 0), project( S, CH, 0), 'rgba(255,255,255,0.5)', 1.2);

    // baselines (thicker)
    drawLine(project(-CW, -CH, 0), project(CW, -CH, 0), 'rgba(255,255,255,0.85)', 2.5);
    drawLine(project(-CW,  CH, 0), project(CW,  CH, 0), 'rgba(255,255,255,0.85)', 2.5);

    // service lines
    const SL = 44; // service line offset from centre
    drawLine(project(-S, -SL, 0), project(S, -SL, 0), 'rgba(255,255,255,0.65)', 1.5);
    drawLine(project(-S,  SL, 0), project(S,  SL, 0), 'rgba(255,255,255,0.65)', 1.5);

    // centre service line
    drawLine(project(0, -SL, 0), project(0, 0, 0), 'rgba(255,255,255,0.6)', 1.2);
    drawLine(project(0,  SL, 0), project(0, 0, 0), 'rgba(255,255,255,0.6)', 1.2);

    // centre marks (small ticks on baselines)
    drawLine(project(0, -CH, 0), project(0, -CH + 4, 0), 'rgba(255,255,255,0.7)', 1.5);
    drawLine(project(0,  CH, 0), project(0,  CH - 4, 0), 'rgba(255,255,255,0.7)', 1.5);
  }

  function drawNet() {
    // net posts
    const npL = project(-CW + 2, 0, 0);
    const npR = project( CW - 2, 0, 0);
    const npLT = project(-CW + 2, 0, NET_H);
    const npRT = project( CW - 2, 0, NET_H);

    // posts (vertical lines visible after rotation)
    drawLine(npL, npLT, 'rgba(204,255,0,0.5)', 2.5);
    drawLine(npR, npRT, 'rgba(204,255,0,0.5)', 2.5);

    // net band (top edge of net)
    const netTop = [
      project(-CW + 2, 0, NET_H),
      project( CW - 2, 0, NET_H),
    ];
    drawLine(netTop[0], netTop[1], 'rgba(255,255,255,0.8)', 2.5);

    // net bottom (on court surface)
    const netBot = [
      project(-CW + 2, 0, 0),
      project( CW - 2, 0, 0),
    ];
    drawLine(netBot[0], netBot[1], 'rgba(255,255,255,0.2)', 0.8);

    // net mesh — vertical strands
    for (let x = -CW + 6; x <= CW - 6; x += 6) {
      const t = project(x, 0, NET_H);
      const b = project(x, 0, 0);
      drawLine(t, b, 'rgba(255,255,255,0.12)', 0.5);
    }

    // net mesh — horizontal strands
    for (let h = 1; h < NET_H; h += 1.5) {
      const l = project(-CW + 2, 0, h);
      const r = project( CW - 2, 0, h);
      drawLine(l, r, 'rgba(255,255,255,0.08)', 0.5);
    }

    // center strap
    drawLine(project(0, 0, 0), project(0, 0, NET_H), 'rgba(255,255,255,0.4)', 1.5);
  }

  function drawPlayer(xPos, yPos, isBottom, ballNear) {
    // idle sway
    const sway = Math.sin(playerSway + (isBottom ? 0 : 1.5)) * 1.2;
    // ready position — slight squat
    const squat = 1.5;

    const body = project(xPos + sway, yPos, 3);
    const feet = project(xPos + sway, yPos - squat, 0);
    const head = project(xPos + sway * 0.6, yPos, 5.5);

    // leg / body line
    drawLine(feet, head, 'rgba(255,255,255,0.6)', 2);

    // body circle
    ctx.beginPath();
    ctx.arc(body.x, body.y, PLAYER_R, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fill();

    // head
    ctx.beginPath();
    ctx.arc(head.x, head.y, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fill();

    // racket arm
    const ballToPlayer = ballNear !== null;
    let racketAngle;
    if (ballToPlayer) {
      // swing toward the ball
      const dist = ballNear; // -1..1, how close ball is
      racketAngle = isBottom
        ? -Math.PI / 4 + dist * Math.PI / 2
        : Math.PI / 4 + (1 - dist) * Math.PI / 2;
    } else {
      racketAngle = isBottom ? -Math.PI / 6 + Math.sin(playerSway * 0.7) * 0.3 : Math.PI / 6 + Math.sin(playerSway * 0.7 + 1) * 0.3;
    }

    const racketLen = 10;
    const armEnd = {
      x: body.x + Math.cos(racketAngle) * racketLen,
      y: body.y + Math.sin(racketAngle) * racketLen,
    };
    drawLine(body, armEnd, 'rgba(204,255,0,0.9)', 3);

    // racket head
    ctx.beginPath();
    ctx.ellipse(armEnd.x, armEnd.y, 3.5, 2, racketAngle + Math.PI / 2, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(204,255,0,0.7)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // racket strings
    ctx.beginPath();
    ctx.ellipse(armEnd.x, armEnd.y, 2.8, 1.3, racketAngle + Math.PI / 2, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 0.7;
    ctx.stroke();
  }

  function drawBall(pos) {
    const p = project(pos.x, pos.y, pos.z);
    const shadow = project(pos.x, pos.y, 0);

    // ball trail — last few positions
    if (!window._ballTrail) window._ballTrail = [];
    window._ballTrail.push({ x: pos.x, y: pos.y, z: pos.z });
    if (window._ballTrail.length > 12) window._ballTrail.shift();
    for (var i = 0; i < window._ballTrail.length; i++) {
      var t = window._ballTrail[i];
      var tp = project(t.x, t.y, t.z);
      var alpha = (i / window._ballTrail.length) * 0.3;
      ctx.beginPath();
      ctx.arc(tp.x, tp.y, 3 * (i / window._ballTrail.length), 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(204,255,0,' + alpha + ')';
      ctx.fill();
    }

    // ball shadow on court
    const shadowSize = 1 + (1 - pos.z / BALL_RISE) * 2.5;
    ctx.beginPath();
    ctx.ellipse(shadow.x, shadow.y, shadowSize, shadowSize * 0.6, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fill();

    // ball glow
    const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 14);
    grad.addColorStop(0, 'rgba(204,255,0,0.5)');
    grad.addColorStop(1, 'rgba(204,255,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(p.x - 14, p.y - 14, 28, 28);

    // ball
    ctx.shadowColor = '#ccff00';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = '#ccff00';
    ctx.fill();
    ctx.shadowBlur = 0;

    // ball seam line
    ctx.beginPath();
    ctx.arc(p.x, p.y, 5.5, -Math.PI / 3, 0);
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }

  function drawParticles() {
    // subtle floating particles (tennis ball dust / energy)
    const count = 12;
    for (let i = 0; i < count; i++) {
      const t = (Date.now() / 3000 + i / count) % 1;
      const x = (Math.sin(t * Math.PI * 2 + i * 1.7)) * 45;
      const y = (Math.cos(t * Math.PI * 2.3 + i * 0.9)) * 100 + 20;
      const z = Math.sin(t * Math.PI * 3 + i) * 3 + 2;
      const p = project(x, y * 0.4, z);
      const alpha = 0.08 + Math.sin(t * Math.PI * 2) * 0.05;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 1, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(204,255,0,${alpha})`;
      ctx.fill();
    }
  }

  // ---- main loop ----
  function update() {
    const speed = 0.005;
    ballT += speed;
    if (ballT >= 1) {
      ballT = 0;
      rallyDir *= -1;
    }
    playerSway += 0.025;
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);

    drawBackground();
    drawCourt();
    drawNet();
    drawParticles();

    // ball position for determining player awareness
    const bPos = ballPosition(ballT);
    const ballNearBottom = Math.max(0, 1 - Math.abs(bPos.y + 115) / 40);
    const ballNearTop = Math.max(0, 1 - Math.abs(bPos.y - 115) / 40);

    // draw players (bottom then top — correct z-order after rotation)
    drawPlayer(-4, -113, true, rallyDir === 1 ? ballNearBottom : null);
    drawPlayer(4, 113, false, rallyDir === -1 ? ballNearTop : null);

    drawBall(bPos);
  }

  function loop() {
    update();
    draw();
    requestAnimationFrame(loop);
  }

  loop();

})();
