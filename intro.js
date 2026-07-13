/* ========================================
   PALM GROVES — Intro Animation v3
   Clean joint-based silhouette serve.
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
  var running = true;

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    s = Math.min(W, H) / 550;
    canvas.width = W * DPR;
    canvas.height = H * DPR;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  function dot(x, y, r, c) {
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI*2); ctx.fill();
  }
  function thickLine(x1, y1, x2, y2, c, w) {
    ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }

  // ── Pose: array of [x, y] relative to body centre ──
  // Index: 0=head, 1=shoulder, 2=hip, 3=r-knee, 4=r-foot, 5=l-knee, 6=l-foot,
  //        7=r-hand (racket), 8=r-elbow, 9=l-hand (up), 10=l-elbow
  var POSES = {
    // Wind-up: racket back, left arm up reaching
    windup: [
      [0, -70], [0, -55], [0, -30],
      [8, -8], [14, 35],
      [-8, -10], [-16, 30],
      [-40, -20], [-20, -32],  // racket arm (elbow, hand)
      [20, -88], [12, -68]       // reaching arm (hand high right, elbow)
    ],
    // Contact: racket up, ball contact
    contact: [
      [0, -70], [0, -55], [0, -28],
      [6, -5], [10, 38],
      [-6, -8], [-14, 32],
      [45, -80], [26, -62],    // racket arm (hand UP right, elbow)
      [18, -90], [10, -70]       // reaching arm
    ],
    // Follow-through: racket forward
    follow: [
      [0, -70], [0, -55], [0, -28],
      [4, -2], [8, 40],
      [-4, -6], [-12, 34],
      [58, -52], [36, -58],    // racket arm (hand forward)
      [14, -82], [8, -68]        // reaching arm
    ]
  };

  function lerp(a, b, t) { return a + (b - a) * t; }

  function getPose(t) {
    var poseA, poseB, blend;
    if (t < 0.4) {
      // Wind-up
      poseA = POSES.windup;
      poseB = POSES.windup;
      blend = t / 0.4;
    } else if (t < 0.6) {
      // Wind-up → Contact (the swing)
      poseA = POSES.windup;
      poseB = POSES.contact;
      blend = (t - 0.4) / 0.2;
    } else if (t < 0.75) {
      // Contact → Follow-through
      poseA = POSES.contact;
      poseB = POSES.follow;
      blend = (t - 0.6) / 0.15;
    } else {
      // Hold follow-through
      poseA = POSES.follow;
      poseB = POSES.follow;
      blend = 1;
    }

    var result = [];
    for (var i = 0; i < poseA.length; i++) {
      result.push([
        lerp(poseA[i][0], poseB[i][0], blend),
        lerp(poseA[i][1], poseB[i][1], blend)
      ]);
    }
    return result;
  }

  // ── Draw from pose joints ──
  function drawPose(pose, cx, cy) {
    var sc = s;
    var col = 'rgba(255,255,255,0.9)';
    var col2 = 'rgba(255,255,255,0.5)';
    var colR = 'rgba(204,255,0,0.85)';

    function p(i) { return { x: cx + pose[i][0]*sc, y: cy + pose[i][1]*sc }; }

    // Ground shadow
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 45*sc, 50*sc, 8*sc, 0, 0, Math.PI*2);
    ctx.fill();

    // Legs
    var hip = p(2);
    thickLine(hip.x, hip.y, p(3).x, p(3).y, col2, 10*s);
    thickLine(p(3).x, p(3).y, p(4).x, p(4).y, col2, 8*s);
    thickLine(hip.x, hip.y, p(5).x, p(5).y, col2, 10*s);
    thickLine(p(5).x, p(5).y, p(6).x, p(6).y, col2, 8*s);
    dot(p(4).x, p(4).y, 5*s, col2);
    dot(p(6).x, p(6).y, 5*s, col2);

    // Torso (arching curve)
    var sh = p(1);
    var hi = p(2);
    ctx.strokeStyle = col;
    ctx.lineWidth = 16*s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    var midX = (sh.x + hi.x) / 2 - 5*s;
    var midY = (sh.y + hi.y) / 2;
    ctx.moveTo(sh.x, sh.y);
    ctx.quadraticCurveTo(midX, midY, hi.x, hi.y);
    ctx.stroke();

    // Head
    dot(p(0).x, p(0).y, 12*s, col);

    // Reaching arm (left arm, index 9-10)
    thickLine(p(1).x - 5*s, p(1).y, p(10).x, p(10).y, col, 8*s);
    thickLine(p(10).x, p(10).y, p(9).x, p(9).y, col, 7*s);

    // Racket arm (right arm, index 7-8)
    thickLine(p(1).x + 5*s, p(1).y, p(8).x, p(8).y, col, 8*s);
    thickLine(p(8).x, p(8).y, p(7).x, p(7).y, col, 7*s);

    // Racket from hand
    var hand = p(7);
    var racketAngle = Math.atan2(hand.y - p(8).y, hand.x - p(8).x);
    var rLen = 30*s;
    var rx = hand.x + Math.cos(racketAngle - 0.2) * rLen;
    var ry = hand.y + Math.sin(racketAngle - 0.2) * rLen;
    thickLine(hand.x, hand.y, rx, ry, colR, 8*s);

    // Racket head
    var rA = Math.atan2(ry - hand.y, rx - hand.x);
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate(rA);
    ctx.strokeStyle = 'rgba(204,255,0,0.7)';
    ctx.lineWidth = 5*s;
    ctx.beginPath(); ctx.ellipse(0, 0, 16*s, 9*s, 0, 0, Math.PI*2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.15)';
    ctx.lineWidth = 2*s;
    ctx.beginPath(); ctx.ellipse(0, 0, 11*s, 6*s, 0, 0, Math.PI*2); ctx.stroke();
    ctx.restore();

    return hand;
  }

  function drawBall(x, y, trail) {
    if (trail) {
      for (var i = 0; i < trail.length; i++) {
        var a = (1 - i / trail.length) * 0.3;
        dot(trail[i].x, trail[i].y, (5 - i * 0.25) * s, 'rgba(204,255,0,'+a+')');
      }
    }

    var g = ctx.createRadialGradient(x, y, 0, x, y, 25*s);
    g.addColorStop(0, 'rgba(204,255,0,0.4)');
    g.addColorStop(1, 'rgba(204,255,0,0)');
    ctx.fillStyle = g; ctx.fillRect(x - 25*s, y - 25*s, 50*s, 50*s);

    ctx.shadowColor = '#ccff00'; ctx.shadowBlur = 18;
    dot(x, y, 7*s, '#ccff00');
    ctx.shadowBlur = 0;

    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(x, y, 7*s, -Math.PI/3, 0); ctx.stroke();
  }

  // ── hit flash ──
  function drawHit(x, y, life) {
    if (life <= 0) return;
    var r = (1 - life) * 18 + 5;
    var a = life * 0.9;
    ctx.strokeStyle = 'rgba(204,255,0,'+a+')';
    ctx.lineWidth = 3;
    for (var j = 0; j < 8; j++) {
      var ang = j * Math.PI / 4 + (1-life) * 1.5;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(ang)*r*0.3, y + Math.sin(ang)*r*0.3);
      ctx.lineTo(x + Math.cos(ang)*r, y + Math.sin(ang)*r);
      ctx.stroke();
    }
  }

  // ── ball trail ──
  var trail = [];

  // ── loop ──
  function loop(ts) {
    if (!running) return;
    if (startTime < 0) startTime = ts;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);

    var t = (ts - startTime) / 1000;
    var duration = 3.8;
    var progress = Math.min(1, t / duration);

    // Player pose
    var poseT = progress < 0.7 ? progress / 0.7 : 1;
    var cx = W * 0.4;
    var cy = H * 0.55;
    var pose = getPose(poseT);
    var handPos = drawPose(pose, cx, cy);

    // Ball trajectory
    var bx, by;
    var hitContact = false;
    var hitLife = 0;

    if (progress < 0.15) {
      // Ball in hand (rising)
      var bp = progress / 0.15;
      bx = cx + 8*s + bp * 5*s;
      by = cy - 65*s - bp * 35*s;
    } else if (progress < 0.35) {
      // Ball tossed up, hanging
      var bp2 = (progress - 0.15) / 0.2;
      bx = cx + 13*s + bp2 * 8*s;
      by = cy - 100*s - bp2 * 20*s;
    } else if (progress < 0.5) {
      // Ball at peak, beginning to drop slightly into hitting zone
      var bp3 = (progress - 0.35) / 0.15;
      bx = cx + 21*s + bp3 * 15*s;
      by = cy - 120*s + bp3 * 25*s;
    } else if (progress < 0.55) {
      // CONTACT! Ball meets racket
      var bp4 = (progress - 0.5) / 0.05;
      bx = handPos.x;
      by = handPos.y;
      hitContact = true;
      hitLife = 1;
    } else if (progress < 0.8) {
      // Ball launched — arcs forward and upward then starts dropping
      var bp5 = (progress - 0.55) / 0.25;
      // Smooth arc: rises then falls (showing half the curve before exit)
      bx = handPos.x + bp5 * W * 0.55;
      by = handPos.y - Math.sin(bp5 * Math.PI * 0.65) * H * 0.14 + bp5 * H * 0.025;
      // Trail
      trail.push({ x: bx, y: by });
      if (trail.length > 15) trail.shift();
    } else {
      bx = handPos.x + 0.25 * W * 0.5;
      by = handPos.y - 0.25 * H * 0.12;
    }

    drawBall(bx, by, trail);
    if (hitContact) drawHit(bx, by, 1 - (progress - 0.5) / 0.05);

    // Bottom text
    ctx.fillStyle = 'rgba(255,255,255,' + Math.min(0.3, (1 - progress/0.8) * 0.4) + ')';
    ctx.font = (18*s) + 'px "Playfair Display", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Serve. Rally. Champion.', W/2, H * 0.88);

    // Fade out
    var fadeStart = 3.0;
    var alpha = 1;
    if (t > fadeStart) {
      alpha = 1 - (t - fadeStart) / (duration - fadeStart);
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
