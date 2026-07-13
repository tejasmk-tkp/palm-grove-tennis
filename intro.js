/* ========================================
   PALM GROVES — Intro Animation
   Black bg, white player, green ball,
   fades to reveal the site.
   ======================================== */

(function () {
  'use strict';

  var overlay = document.getElementById('intro-overlay');
  if (!overlay) return;
  var canvas = document.getElementById('intro-canvas');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  var DPR = window.devicePixelRatio || 1;

  var W, H, scale;
  var time = 0;
  var duration = 3.2; // seconds
  var fadeStart = 2.5;
  var running = true;

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    scale = Math.min(W, H) / 500;
    canvas.width = W * DPR;
    canvas.height = H * DPR;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  function dot(x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function line(x1, y1, x2, y2, color, w) {
    ctx.strokeStyle = color;
    ctx.lineWidth = w || 2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  // ── draw large player (side view) ──
  function drawPlayer(progress, swingPhase) {
    var cx = W * 0.35;
    var cy = H * 0.58;
    var s = scale;
    var col = 'rgba(255,255,255,0.9)';
    var col2 = 'rgba(255,255,255,0.6)';

    // Ground shadow
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 30 * s, 50 * s, 8 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Legs
    var legSpread = 20 * s;
    var kneeY = cy - 25 * s;
    var footY = cy + 15 * s;
    line(cx - 5*s, cy - 30*s, cx - 15*s - swingPhase*10*s, kneeY, col2, 6*s);
    line(cx - 15*s - swingPhase*10*s, kneeY, cx - legSpread - swingPhase*5*s, footY, col2, 5*s);
    line(cx + 5*s, cy - 30*s, cx + 5*s + swingPhase*5*s, kneeY, col2, 6*s);
    line(cx + 5*s + swingPhase*5*s, kneeY, cx + legSpread*0.5, footY + 5*s, col2, 5*s);

    // Torso
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.beginPath();
    ctx.moveTo(cx - 14*s, cy - 60*s);
    ctx.lineTo(cx + 14*s, cy - 60*s);
    ctx.lineTo(cx + 10*s, cy - 30*s);
    ctx.lineTo(cx - 10*s, cy - 30*s);
    ctx.closePath();
    ctx.fill();
    line(cx, cy - 70*s, cx, cy - 30*s, col, 4*s);

    // Head
    dot(cx, cy - 78*s, 11*s, col);

    // Racket arm
    var armAngle = -0.8 + swingPhase * 1.3;
    var armLen = 50 * s;
    var racketLen = 35 * s;
    var sx = cx + 12 * s;
    var sy = cy - 62 * s;
    var ex = sx + Math.cos(armAngle) * armLen;
    var ey = sy + Math.sin(armAngle) * armLen;
    var rx = ex + Math.cos(armAngle - 0.3) * racketLen;
    var ry = ey + Math.sin(armAngle - 0.3) * racketLen;

    line(sx, sy, ex, ey, col, 6 * s);
    line(ex, ey, rx, ry, '#ccff00', 7 * s);

    // Racket head
    var rAngle = Math.atan2(ry - ey, rx - ex);
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate(rAngle);
    ctx.strokeStyle = 'rgba(204,255,0,0.8)';
    ctx.lineWidth = 5 * s;
    ctx.beginPath();
    ctx.ellipse(0, 0, 14 * s, 8 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.ellipse(0, 0, 10 * s, 5.5 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Non-racket arm (raised)
    var la = 0.5;
    var lex = cx - 10 * s + Math.cos(la) * 25 * s;
    var ley = cy - 62 * s + Math.sin(la) * 25 * s;
    line(cx - 12*s, cy - 62*s, lex, ley, col2, 5*s);

    return { rx: rx, ry: ry, rAngle: rAngle };
  }

  // ── draw ball ──
  function drawBall(x, y) {
    // Glow
    var g = ctx.createRadialGradient(x, y, 0, x, y, 25 * scale);
    g.addColorStop(0, 'rgba(204,255,0,0.5)');
    g.addColorStop(1, 'rgba(204,255,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - 25*scale, y - 25*scale, 50*scale, 50*scale);

    // Ball
    ctx.shadowColor = '#ccff00';
    ctx.shadowBlur = 20;
    dot(x, y, 7 * scale, '#ccff00');
    ctx.shadowBlur = 0;

    // Seam
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, 7 * scale, -Math.PI / 3, 0);
    ctx.stroke();
  }

  // ── main loop ──
  function loop(t) {
    if (!running) return;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, W, H);

    var progress = Math.min(1, t / (duration * 1000));

    // Swing phase: -0.5 (back) to 1 (follow-through) to 0 (reset)
    var swingP;
    if (progress < 0.5) {
      swingP = -0.5 + (progress / 0.5) * 1.5; // -0.5 to 1.0
    } else if (progress < 0.7) {
      swingP = 1.0 - ((progress - 0.5) / 0.2) * 0.3; // 1.0 to 0.7
    } else {
      swingP = 0.7 * (1 - (progress - 0.7) / 0.3); // 0.7 to 0
    }

    var racketInfo = drawPlayer(progress, swingP);

    // Ball: starts from right, curves to racquet, then launches right
    if (progress < 0.15) {
      // Ball approaching from right
      var bp = progress / 0.15;
      var bx = W * 0.7 + (1 - bp) * (racketInfo.rx - W * 0.7);
      var by = racketInfo.ry + (1 - bp) * 15;
      drawBall(bx, by);
    } else if (progress > 0.2 && progress < 0.7) {
      // Ball after hit - launching right
      var bp2 = (progress - 0.2) / 0.5;
      var bx2 = racketInfo.rx + bp2 * W * 0.5;
      var by2 = racketInfo.ry - Math.sin(bp2 * Math.PI) * 80 * scale + bp2 * 20 * scale;
      // Trail
      for (var i = 0; i < 10; i++) {
        var tb = bp2 - i * 0.02;
        if (tb < 0) continue;
        var tx = racketInfo.rx + tb * W * 0.5;
        var ty = racketInfo.ry - Math.sin(tb * Math.PI) * 80 * scale + tb * 20 * scale;
        var ta = (1 - i / 10) * 0.3;
        dot(tx, ty, (5 - i * 0.3) * scale, 'rgba(204,255,0,' + ta + ')');
      }
      drawBall(bx2, by2);
    }

    // Fade out
    var alpha = 1;
    if (progress > fadeStart / duration) {
      alpha = 1 - (progress - fadeStart / duration) / ((duration - fadeStart) / duration);
      alpha = Math.max(0, alpha);
    }
    if (alpha < 1) {
      overlay.style.opacity = alpha;
    }
    if (alpha <= 0) {
      overlay.style.display = 'none';
      running = false;
      return;
    }

    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);
})();
