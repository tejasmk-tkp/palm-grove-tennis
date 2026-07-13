/* ========================================
   PALM GROVES — Intro Animation
   Silhouette tennis serve on black.
   White figure, green ball.
   ======================================== */

(function () {
  'use strict';

  var overlay = document.getElementById('intro-overlay');
  var canvas = document.getElementById('intro-canvas');
  if (!overlay || !canvas) return;
  var ctx = canvas.getContext('2d');
  var DPR = window.devicePixelRatio || 1;

  var W, H, s;
  var startTime = -1;
  var fadeStart = 2.8;
  var duration = 3.5;
  var running = true;

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    s = Math.min(W, H) / 600;
    canvas.width = W * DPR;
    canvas.height = H * DPR;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  // ── helpers ──
  function dot(x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  function path(pts, color, w, close) {
    ctx.strokeStyle = color;
    ctx.lineWidth = w || 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    if (close) ctx.closePath();
    ctx.stroke();
  }

  // ── draw silhouette player ──
  function drawPlayer(swingT, ballX, ballY) {
    var cx = W * 0.38;
    var cy = H * 0.55;
    var col = 'rgba(255,255,255,0.92)';
    var col2 = 'rgba(255,255,255,0.5)';

    // Shadow on ground
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 35*s, 45*s, 7*s, 0, 0, Math.PI*2);
    ctx.fill();

    // ── Legs (bent, athletic stance) ──
    // Left leg (back)
    path([
      [cx - 4*s, cy - 32*s],
      [cx - 14*s, cy - 10*s],
      [cx - 22*s, cy + 30*s]
    ], col2, 9*s);
    // Right leg (front, bent)
    path([
      [cx + 4*s, cy - 32*s],
      [cx + 6*s, cy - 8*s],
      [cx + 18*s, cy + 25*s]
    ], col2, 9*s);
    // Feet
    dot(cx - 22*s, cy + 30*s, 5*s, col2);
    dot(cx + 18*s, cy + 25*s, 5*s, col2);

    // ── Torso (curved back — serving arch) ──
    var arch = -4 * s * swingT;
    path([
      [cx - 10*s, cy - 64*s],
      [cx + 5*s, cy - 55*s],
      [cx + 12*s + arch, cy - 40*s],
      [cx + 10*s, cy - 32*s]
    ], col, 14*s);

    // ── Head ──
    dot(cx - 5*s, cy - 76*s, 11*s, col);

    // ── Left arm (racket arm — pulling back, ready to swing) ──
    var laA = 2.0 + swingT * 0.8; // starts pulled back, comes forward on swing
    var laLen = 38 * s;
    var lsx = cx + 10*s + arch;
    var lsy = cy - 58*s;
    var lex = lsx + Math.cos(laA) * laLen;
    var ley = lsy + Math.sin(laA) * laLen;
    path([[lsx, lsy], [lex, ley]], col, 8*s);

    // Racket handle
    var rLen = 28 * s;
    var rx = lex + Math.cos(laA - 0.2) * rLen;
    var ry = ley + Math.sin(laA - 0.2) * rLen;
    path([[lex, ley], [rx, ry]], 'rgba(204,255,0,0.85)', 8*s);

    // Racket head
    var rAngle = Math.atan2(ry - ley, rx - lex);
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate(rAngle);
    ctx.strokeStyle = 'rgba(204,255,0,0.7)';
    ctx.lineWidth = 5*s;
    ctx.beginPath(); ctx.ellipse(0, 0, 16*s, 9*s, 0, 0, Math.PI*2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.15)';
    ctx.lineWidth = 2*s;
    ctx.beginPath(); ctx.ellipse(0, 0, 11*s, 6*s, 0, 0, Math.PI*2); ctx.stroke();
    ctx.restore();

    // ── Right arm (reaching UP for the ball toss) ──
    var raA = -1.7 + swingT * 0.3;
    var raLen = 34 * s;
    var rsx = cx - 8*s + arch*0.5;
    var rsy = cy - 62*s;
    var rex = rsx + Math.cos(raA) * raLen * 0.9;
    var rey = rsy + Math.sin(raA) * raLen;
    // Extended arm pointing up
    path([[rsx, rsy], [rex, rey]], col, 7*s);
    // Fingers/hand
    dot(rex, rey, 4*s, col);
  }

  // ── draw ball ──
  function drawBall(x, y) {
    // Glow
    var g = ctx.createRadialGradient(x, y, 0, x, y, 28*s);
    g.addColorStop(0, 'rgba(204,255,0,0.4)');
    g.addColorStop(1, 'rgba(204,255,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - 28*s, y - 28*s, 56*s, 56*s);

    // Ball
    ctx.shadowColor = '#ccff00';
    ctx.shadowBlur = 18;
    dot(x, y, 7*s, '#ccff00');
    ctx.shadowBlur = 0;

    // Seam
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, 7*s, -Math.PI/3, 0);
    ctx.stroke();
  }

  // ── loop ──
  function loop(ts) {
    if (!running) return;
    if (startTime < 0) startTime = ts;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, W, H);

    var t = (ts - startTime) / 1000;
    var progress = Math.min(1, t / duration);

    // Swing phase
    var swingT = 0;
    if (progress < 0.35) {
      // Wind-up
      swingT = progress / 0.35 * 0.6;
    } else if (progress < 0.55) {
      // Swing forward
      swingT = 0.6 + ((progress - 0.35) / 0.2) * 0.4;
    } else {
      // Follow through
      swingT = Math.max(0, 1 - (progress - 0.55) / 0.15);
    }

    // Ball position (serving: tossed up, then hit)
    var ballX = W * 0.55;
    var ballY = H * 0.25;

    if (progress < 0.2) {
      // Ball on way up
      var bp = progress / 0.2;
      ballY = H * 0.55 - bp * H * 0.3;
      ballX = W * 0.5 + bp * W * 0.05;
    } else if (progress < 0.35) {
      // Ball at peak, slightly forward
      var bp2 = (progress - 0.2) / 0.15;
      ballY = H * 0.25 - bp2 * H * 0.02;
      ballX = W * 0.55 + bp2 * W * 0.03;
    } else if (progress < 0.55) {
      // Ball getting hit - move it into contact zone
      var bp3 = (progress - 0.35) / 0.2;
      ballY = H * 0.23 - bp3 * H * 0.05;
      ballX = W * 0.58 + bp3 * W * 0.02;
    } else if (progress < 0.7) {
      // Ball launched away
      var bp4 = (progress - 0.55) / 0.15;
      ballX = W * 0.6 + bp4 * W * 0.35;
      ballY = H * 0.18 - bp4 * H * 0.08;
      // Trail
      for (var i = 0; i < 12; i++) {
        var tb = bp4 - i * 0.02;
        if (tb < 0) continue;
        var tx = W * 0.6 + tb * W * 0.35;
        var ty = H * 0.18 - tb * H * 0.08;
        dot(tx, ty, (5 - i * 0.3) * s, 'rgba(204,255,0,' + ((1 - i/12) * 0.3) + ')');
      }
    }

    drawPlayer(swingT, ballX, ballY);
    drawBall(ballX, ballY);

    // ── BOTTOM TEXT ──
    if (progress < 0.8) {
      ctx.fillStyle = 'rgba(255,255,255,' + (0.08 + 0.3 * (1 - progress/0.8)) + ')';
      ctx.font = (18 * s) + 'px "Playfair Display", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('Serve. Rally. Champion.', W/2, H * 0.88);
    }

    // ── Fade out ──
    var alpha = 1;
    if (progress > fadeStart / duration) {
      alpha = 1 - (progress - fadeStart / duration) / ((duration - fadeStart) / duration);
      alpha = Math.max(0, alpha);
    }
    overlay.style.opacity = alpha;

    if (alpha <= 0) {
      overlay.style.display = 'none';
      running = false;
      return;
    }

    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);
})();
