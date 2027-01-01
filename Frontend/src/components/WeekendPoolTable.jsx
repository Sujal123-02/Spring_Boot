import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RotateCcw, ArrowRight, ArrowUpRight } from 'lucide-react';
import { useReducedMotion } from 'framer-motion';

// Logical canvas coordinate space (scaled crisply with devicePixelRatio)
const W = 720;
const H = 380;
const RAIL = 28;
const R = 14;
const POCKET_R = 24;
const POCKET_CATCH_R = 25;
const FRICTION = 0.99;
const RESTITUTION = 0.9;

const POCKETS = [
  { x: RAIL + 2, y: RAIL + 2 },
  { x: W / 2, y: RAIL - 2 },
  { x: W - RAIL - 2, y: RAIL + 2 },
  { x: RAIL + 2, y: H - RAIL - 2 },
  { x: W / 2, y: H - RAIL + 2 },
  { x: W - RAIL - 2, y: H - RAIL - 2 },
];

const VIBE_BALLS = [
  {
    label: '1',
    name: 'Board games',
    color: '#EAB308',
    text: '#1A1816',
    expId: 'exp-bg',
    category: 'boardgames',
  },
  {
    label: '2',
    name: 'Pottery',
    color: '#E07A5F',
    text: '#FFFFFF',
    expId: 'exp-3',
    category: 'crafts',
  },
  {
    label: '3',
    name: 'Kayaking',
    color: '#38BDF8',
    text: '#1A1816',
    expId: 'exp-4',
    category: 'outdoors',
  },
  {
    label: '4',
    name: 'Coffee',
    color: '#C49A6C',
    text: '#1A1816',
    expId: 'exp-mum-2',
    category: 'coffee',
  },
  {
    label: '5',
    name: 'Bouldering',
    color: '#AC98FF',
    text: '#1A1816',
    expId: 'exp-1',
    category: 'outdoors',
  },
  {
    label: '8',
    name: 'Misal walk',
    color: '#1A1816',
    text: '#F7E7C8',
    expId: 'exp-6',
    category: 'food',
  },
];

const CONFETTI_COLORS = ['#F7E7C8', '#FAF9F6', '#EAB308', '#E07A5F', '#38BDF8', '#AC98FF', '#008dc9'];

function createConfettiBurst() {
  return Array.from({ length: 72 }, (_, i) => {
    const side = i % 2 === 0 ? -1 : 1;
    const angle = -Math.PI / 2 + side * (0.15 + Math.random() * 0.85);
    const speed = 5.5 + Math.random() * 7.5;
    return {
      x: W / 2 + (Math.random() - 0.5) * 140,
      y: H * 0.58 + (Math.random() - 0.5) * 40,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1.5,
      w: 5 + Math.random() * 6,
      h: 4 + Math.random() * 4,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.24,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      alpha: 1,
      shape: i % 3 === 0 ? 'circle' : 'rect',
    };
  });
}

function createRack() {
  const startX = W * 0.64;
  const startY = H / 2;
  const dx = R * 1.75;
  const dy = R * 1.02;

  // Crisp 3-row triangle (6 balls representing Weekend vibes)
  const positions = [
    { x: startX, y: startY },
    { x: startX + dx, y: startY - dy },
    { x: startX + dx, y: startY + dy },
    { x: startX + dx * 2, y: startY - dy * 2 },
    { x: startX + dx * 2, y: startY },
    { x: startX + dx * 2, y: startY + dy * 2 },
  ];

  const cue = {
    id: 'cue',
    isCue: true,
    x: W * 0.23,
    y: H / 2,
    vx: 0,
    vy: 0,
    r: R,
    color: '#FAF9F6',
    text: '#1A1816',
    label: 'YOU',
    pocketed: false,
  };

  const objects = VIBE_BALLS.map((meta, i) => ({
    id: `ball-${i}`,
    isCue: false,
    ...meta,
    x: positions[i].x,
    y: positions[i].y,
    vx: 0,
    vy: 0,
    r: R,
    pocketed: false,
  }));

  return [cue, ...objects];
}

function makeSurface(scale) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(W * scale);
  canvas.height = Math.round(H * scale);
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  // 1. Warm espresso outer table frame
  ctx.fillStyle = '#1A1816';
  ctx.beginPath();
  ctx.roundRect(0, 0, W, H, 28);
  ctx.fill();

  // Subtle brushed brass inner rail bevel
  ctx.strokeStyle = 'rgba(247, 231, 200, 0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(8, 8, W - 16, H - 16, 22);
  ctx.stroke();

  // 2. Matte coastal-teal billiard felt (on-brand Weekend palette)
  const feltGrad = ctx.createRadialGradient(W * 0.45, H * 0.42, 40, W / 2, H / 2, W * 0.62);
  feltGrad.addColorStop(0, '#09B5D0');
  feltGrad.addColorStop(1, '#006789');
  ctx.fillStyle = feltGrad;
  ctx.beginPath();
  ctx.roundRect(RAIL, RAIL, W - RAIL * 2, H - RAIL * 2, 14);
  ctx.fill();

  // Render the cloth once. No random grain changes between frames.
  ctx.save();
  ctx.clip();
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const grain = Math.round(Math.random() * 17 - 8);
    for (let c = 0; c < 3; c++) pixels.data[i + c] += grain;
  }
  ctx.putImageData(pixels, 0, 0);
  ctx.shadowColor = '#001b22cc';
  ctx.shadowBlur = 16;
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#052e59';
  ctx.stroke();
  ctx.restore();

  // Chamfered cushions with a narrow highlight on the top edge.
  for (let side = 0; side < 2; side++) {
    ctx.save();
    if (side) { ctx.translate(W, H); ctx.rotate(Math.PI); }
    for (const x of [45, W / 2 + 16]) {
      ctx.fillStyle = '#03485F';
      ctx.beginPath();
      ctx.moveTo(x, 17);
      ctx.lineTo(x + 299, 17);
      ctx.lineTo(x + 290, RAIL);
      ctx.lineTo(x + 9, RAIL);
      ctx.fill();
      ctx.fillStyle = '#5DD9E9';
      ctx.fillRect(x, 17, 299, 2);
      for (let j = 0; j < 3; j++) {
        ctx.fillStyle = '#dabf8b';
        ctx.fillRect(x + 66 + j * 82, 7, 4, 4);
      }
    }
    ctx.fillStyle = '#03485F';
    ctx.fillRect(17, 51, 11, H - 102);
    ctx.fillStyle = '#5DD9E9';
    ctx.fillRect(17, 51, 2, H - 102);
    ctx.restore();
  }

  // Crisp subtle baulk line & D-arc
  const baulkX = W * 0.23;
  ctx.strokeStyle = 'rgba(250, 249, 246, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(baulkX, RAIL + 4);
  ctx.lineTo(baulkX, H - RAIL - 4);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(baulkX, H / 2, 54, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();

  // Foot spot dot
  ctx.fillStyle = 'rgba(247, 231, 200, 0.45)';
  ctx.beginPath();
  ctx.arc(W * 0.67, H / 2, 3.5, 0, Math.PI * 2);
  ctx.fill();

  // 3. Recessed pockets + brass rim highlights
  for (const p of POCKETS) {
    const well = ctx.createRadialGradient(p.x, p.y - 4, 10, p.x, p.y, POCKET_R);
    well.addColorStop(0, '#050506');
    well.addColorStop(.78, '#110f0e');
    well.addColorStop(1, '#443931');
    ctx.fillStyle = well;
    ctx.beginPath();
    ctx.arc(p.x, p.y, POCKET_R, 0, Math.PI * 2);
    ctx.fill();

    const rim = ctx.createLinearGradient(0, p.y - 24, 0, p.y + 24);
    rim.addColorStop(0, '#e0c192');
    rim.addColorStop(.65, '#483730');
    rim.addColorStop(1, '#ac8b61');
    ctx.strokeStyle = rim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, POCKET_R + 1, 0, Math.PI * 2);
    ctx.stroke();
  }

  return canvas;
}

export const WeekendPoolTable = ({ picks, onExplore, onSelectCategory, onSelectExperience }) => {
  const canvasRef = useRef(null);
  const sectionRef = useRef(null);
  const ballsRef = useRef(createRack());
  const rafRef = useRef(null);
  const aimRef = useRef({ angle: 0, active: false, cuePull: 0 });
  const surfaceRef = useRef(null);
  const ripplesRef = useRef([]);
  const confettiRef = useRef([]);
  const hasCelebratedRef = useRef(false);
  const autoBreakTimerRef = useRef(null);
  const hasAutoBrokenRef = useRef(false);
  const prefersReducedMotion = useReducedMotion();

  const [sparked, setSparked] = useState([]);
  const [lastSpark, setLastSpark] = useState(null);
  const [featuredVibe, setFeaturedVibe] = useState(VIBE_BALLS[0]);
  const [isMoving, setIsMoving] = useState(false);
  const [isCleared, setIsCleared] = useState(false);

  const checkAnyMoving = useCallback(() => {
    return ballsRef.current.some(
      (b) => !b.pocketed && (Math.abs(b.vx) > 0.08 || Math.abs(b.vy) > 0.08)
    );
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, W, H);

    if (!surfaceRef.current || surfaceRef.current.width !== canvas.width) {
      surfaceRef.current = makeSurface(canvas.width / W);
    }
    ctx.drawImage(surfaceRef.current, 0, 0, W, H);

    // 3b. Subtle pocket-sink ripple rings
    for (const rp of ripplesRef.current) {
      ctx.strokeStyle = `rgba(134, 253, 250, ${rp.alpha.toFixed(3)})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 4. Aiming guide & wooden cue stick (when cue ball is stationary)
    const cue = ballsRef.current[0];
    const moving = checkAnyMoving();
    if (cue && !cue.pocketed && !moving) {
      const ang = aimRef.current.angle;
      const pull = aimRef.current.cuePull;

      // Dashed faint aim line
      ctx.save();
      ctx.setLineDash([5, 7]);
      ctx.strokeStyle = 'rgba(247, 231, 200, 0.45)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cue.x + Math.cos(ang) * (R + 6), cue.y + Math.sin(ang) * (R + 6));
      ctx.lineTo(cue.x + Math.cos(ang) * 190, cue.y + Math.sin(ang) * 190);
      ctx.stroke();
      ctx.restore();

      // Tactile wooden cue stick behind the cue ball
      const stickStart = R + 12 + pull;
      ctx.save();
      ctx.translate(cue.x, cue.y);
      ctx.rotate(ang + Math.PI);
      ctx.translate(stickStart, 0);
      const maple = ctx.createLinearGradient(0, -4, 0, 4);
      maple.addColorStop(0, '#976331');
      maple.addColorStop(.38, '#fff1cf');
      maple.addColorStop(1, '#a9713d');
      ctx.fillStyle = maple;
      ctx.shadowColor = '#08232799';
      ctx.shadowBlur = 6;
      ctx.shadowOffsetY = 4;
      ctx.beginPath();
      ctx.moveTo(0, -2);
      ctx.lineTo(165, -4.5);
      ctx.lineTo(165, 4.5);
      ctx.lineTo(0, 2);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = '#211c19';
      ctx.fillRect(108, -4, 57, 8);
      ctx.fillStyle = '#e4bd7b';
      for (const x of [109, 113, 159]) ctx.fillRect(x, -4, 2, 8);
      ctx.fillStyle = '#fff7de';
      ctx.fillRect(0, -2, 9, 4);
      ctx.fillStyle = '#38cfff';
      ctx.fillRect(0, -2, 3, 4);
      ctx.restore();
    }

    // 5. Draw balls with crisp grounded shadow & matte-satin specular highlight
    for (const b of ballsRef.current) {
      if (b.pocketed) continue;

      // Grounded shadow
      const shadow = ctx.createRadialGradient(b.x + 2, b.y + 4, 6, b.x + 3, b.y + 5, b.r * 1.35);
      shadow.addColorStop(0, '#00171b9c');
      shadow.addColorStop(1, '#00171b00');
      ctx.fillStyle = shadow;
      ctx.beginPath();
      ctx.ellipse(b.x + 2.5, b.y + 4, b.r * 1.4, b.r * 1.3, 0, 0, Math.PI * 2);
      ctx.fill();

      // Main ball body
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();

      const light = ctx.createRadialGradient(b.x - 5, b.y - 6, 0, b.x, b.y, b.r);
      light.addColorStop(0, '#ffffff78');
      light.addColorStop(.5, '#ffffff00');
      light.addColorStop(1, '#14101370');
      ctx.fillStyle = light;
      ctx.fill();

      // Subtle rim ring
      ctx.strokeStyle = b.isCue ? 'rgba(26,24,22,0.18)' : 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Inner badge / label
      if (b.isCue) {
        ctx.fillStyle = '#008dc9';
        ctx.font = '800 7.5px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('YOU', b.x, b.y + 0.5);
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r * 0.48, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#1A1816';
        ctx.font = '800 9.5px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(b.label, b.x, b.y + 0.5);
      }

      // Soft satin specular gleam
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.beginPath();
      ctx.ellipse(b.x - b.r * 0.32, b.y - b.r * 0.34, b.r * 0.28, b.r * 0.16, -0.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // 6. Celebration confetti burst when all 6 vibe balls are cleared
    for (const c of confettiRef.current) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, c.alpha);
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = c.color;
      if (c.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(0, 0, c.w * 0.45, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      }
      ctx.restore();
    }
  }, [checkAnyMoving]);

  const stepPhysics = useCallback(() => {
    const balls = ballsRef.current;
    const newlyPocketed = [];

    // Move & cushion bounce
    for (const b of balls) {
      if (b.pocketed) continue;
      b.x += b.vx;
      b.y += b.vy;
      b.vx *= FRICTION;
      b.vy *= FRICTION;

      if (Math.abs(b.vx) < 0.05) b.vx = 0;
      if (Math.abs(b.vy) < 0.05) b.vy = 0;

      // Pocket check
      let fell = false;
      for (const p of POCKETS) {
        const d = Math.hypot(b.x - p.x, b.y - p.y);
        if (d < POCKET_CATCH_R) {
          if (!prefersReducedMotion) ripplesRef.current.push({ x: p.x, y: p.y, r: POCKET_R * 0.65, alpha: 0.85 });
          if (b.isCue) {
            // Re-spot cue ball safely on the baulk line after scratch
            b.x = W * 0.23;
            b.y = H / 2;
            b.vx = 0;
            b.vy = 0;
          } else {
            b.pocketed = true;
            b.vx = 0;
            b.vy = 0;
            newlyPocketed.push(b);
          }
          fell = true;
          break;
        }
      }
      if (fell) continue;

      // Rail bounce
      if (b.x - b.r < RAIL) {
        b.x = RAIL + b.r;
        b.vx = Math.abs(b.vx) * RESTITUTION;
      } else if (b.x + b.r > W - RAIL) {
        b.x = W - RAIL - b.r;
        b.vx = -Math.abs(b.vx) * RESTITUTION;
      }
      if (b.y - b.r < RAIL) {
        b.y = RAIL + b.r;
        b.vy = Math.abs(b.vy) * RESTITUTION;
      } else if (b.y + b.r > H - RAIL) {
        b.y = H - RAIL - b.r;
        b.vy = -Math.abs(b.vy) * RESTITUTION;
      }
    }

    // Ball-to-ball elastic collisions
    for (let i = 0; i < balls.length; i++) {
      const a = balls[i];
      if (a.pocketed) continue;
      for (let j = i + 1; j < balls.length; j++) {
        const b = balls[j];
        if (b.pocketed) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        const minDist = a.r + b.r;

        if (dist > 0 && dist < minDist) {
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = (minDist - dist) * 0.5;
          a.x -= nx * overlap;
          a.y -= ny * overlap;
          b.x += nx * overlap;
          b.y += ny * overlap;

          const dvx = a.vx - b.vx;
          const dvy = a.vy - b.vy;
          const impact = dvx * nx + dvy * ny;
          if (impact > 0) {
            const impulse = impact * RESTITUTION;
            a.vx -= impulse * nx;
            a.vy -= impulse * ny;
            b.vx += impulse * nx;
            b.vy += impulse * ny;
          }
        }
      }
    }

    if (newlyPocketed.length > 0) {
      setSparked((prev) => {
        const seen = new Set(prev.map((x) => x.id));
        const additions = newlyPocketed.filter((x) => !seen.has(x.id));
        if (additions.length > 0) {
          const latest = additions[additions.length - 1];
          setLastSpark(latest);
          setFeaturedVibe(latest);
        }
        const next = [...prev, ...additions];
        if (next.length === VIBE_BALLS.length && !hasCelebratedRef.current) {
          hasCelebratedRef.current = true;
          setIsCleared(true);
          if (!prefersReducedMotion) {
            confettiRef.current = createConfettiBurst();
          }
        }
        return next;
      });
    }

    // Advance sink ripples
    if (ripplesRef.current.length > 0) {
      ripplesRef.current = ripplesRef.current
        .map((rp) => ({ ...rp, r: rp.r + 1.8, alpha: rp.alpha - 0.035 }))
        .filter((rp) => rp.alpha > 0.02);
    }

    // Advance celebration confetti particles
    if (confettiRef.current.length > 0) {
      confettiRef.current = confettiRef.current
        .map((c) => ({
          ...c,
          x: c.x + c.vx,
          y: c.y + c.vy,
          vx: c.vx * 0.985,
          vy: c.vy + 0.18,
          rot: c.rot + c.vrot,
          alpha: c.alpha - 0.0085,
        }))
        .filter((c) => c.alpha > 0.03 && c.y < H + 30);
    }

    draw();

    if (checkAnyMoving() || ripplesRef.current.length > 0 || confettiRef.current.length > 0) {
      rafRef.current = requestAnimationFrame(stepPhysics);
    } else {
      rafRef.current = null;
      setIsMoving(false);
    }
  }, [draw, checkAnyMoving, prefersReducedMotion]);

  const strike = useCallback((angle, power = 14.8) => {
    const cue = ballsRef.current[0];
    if (!cue || cue.pocketed || checkAnyMoving()) return;
    cue.vx = Math.cos(angle) * power;
    cue.vy = Math.sin(angle) * power;
    setIsMoving(true);
    if (!rafRef.current) {
      rafRef.current = requestAnimationFrame(stepPhysics);
    }
  }, [checkAnyMoving, stepPhysics]);

  const handleBreak = useCallback(() => {
    const remaining = ballsRef.current.slice(1).filter((b) => !b.pocketed);
    if (remaining.length === 0) {
      ripplesRef.current = [];
      confettiRef.current = [];
      hasCelebratedRef.current = false;
      setIsCleared(false);
      ballsRef.current = createRack();
      aimRef.current.angle = 0;
      setSparked([]);
      setLastSpark(null);
      draw();
      return;
    }
    const cue = ballsRef.current[0];
    if (!cue) return;
    // On a fresh rack aim at the apex ball with a natural break nudge; mid-rack aim at nearest live ball
    const isFreshRack = remaining.length === VIBE_BALLS.length && Math.abs(cue.x - W * 0.23) < 2;
    const target = isFreshRack
      ? remaining[0]
      : remaining.reduce((best, b) =>
          Math.hypot(b.x - cue.x, b.y - cue.y) < Math.hypot(best.x - cue.x, best.y - cue.y) ? b : best
        );
    const baseAngle = Math.atan2(target.y - cue.y, target.x - cue.x);
    const nudge = isFreshRack ? (Math.random() < 0.5 ? -0.02 : 0.02) : 0;
    const angle = baseAngle + nudge;
    aimRef.current.angle = angle;
    strike(angle, isFreshRack ? 18.8 : 15.8);
  }, [draw, strike]);

  const handleRerack = () => {
    if (autoBreakTimerRef.current) {
      clearTimeout(autoBreakTimerRef.current);
      autoBreakTimerRef.current = null;
    }
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    ripplesRef.current = [];
    confettiRef.current = [];
    hasCelebratedRef.current = false;
    setIsCleared(false);
    ballsRef.current = createRack();
    aimRef.current.angle = 0;
    setSparked([]);
    setLastSpark(null);
    setIsMoving(false);
    draw();
  };

  // Scale canvas crisply for Retina displays & initial draw
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.scale(dpr, dpr);
    draw();
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [draw]);

  // Subtle auto-break once when scrolled into view (respects reduced motion)
  useEffect(() => {
    if (prefersReducedMotion) return undefined;
    const el = sectionRef.current;
    if (!el) return undefined;

    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !hasAutoBrokenRef.current) {
          hasAutoBrokenRef.current = true;
          autoBreakTimerRef.current = setTimeout(() => {
            autoBreakTimerRef.current = null;
            handleBreak();
          }, 420);
        }
      },
      { threshold: 0.45 }
    );
    obs.observe(el);
    return () => {
      obs.disconnect();
      if (autoBreakTimerRef.current) {
        clearTimeout(autoBreakTimerRef.current);
        autoBreakTimerRef.current = null;
      }
    };
  }, [handleBreak, prefersReducedMotion]);

  const handlePointerMove = (e) => {
    const canvas = canvasRef.current;
    if (!canvas || isMoving) return;
    const rect = canvas.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const py = ((e.clientY - rect.top) / rect.height) * H;
    const cue = ballsRef.current[0];
    if (!cue || cue.pocketed) return;
    aimRef.current.angle = Math.atan2(py - cue.y, px - cue.x);
    draw();
  };

  const handleCanvasClick = (e) => {
    if (isMoving) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const py = ((e.clientY - rect.top) / rect.height) * H;
    const cue = ballsRef.current[0];
    if (!cue || cue.pocketed) return;
    const angle = Math.atan2(py - cue.y, px - cue.x);
    aimRef.current.angle = angle;
    clearTimeout(autoBreakTimerRef.current);
    strike(angle, 14.5);
  };

  const pick = picks.find(entry => entry.key === featuredVibe.expId || entry.id === featuredVibe.expId);
  const choose = vibe => {
    hasAutoBrokenRef.current = true;
    clearTimeout(autoBreakTimerRef.current);
    setFeaturedVibe(vibe);
  };

  return (
    <section ref={sectionRef} id="weekend-game" className="we-pool">
      <div className="we-wrap we-game">
        <div className="we-game-head">
          <h2>Can’t decide? Take a shot.</h2>
          <p>Sink a ball to pick an experience, or choose one yourself.</p>
        </div>
        <div className="we-options">
          {VIBE_BALLS.map(vibe => (
            <button key={vibe.label} aria-pressed={vibe.label === featuredVibe.label}
              onClick={() => choose(vibe)}>
              <span style={{ background: vibe.color, color: vibe.label === '8' ? '#fff' : '#1a1816' }}>
                {vibe.label}
              </span>
              {vibe.name}
            </button>
          ))}
        </div>
        <div className="we-recommendation">
          <div aria-live="polite">
            {pick && (
              <button className="we-result" onClick={() => onSelectExperience(pick.id)}>
                <img key={pick.id} src={pick.key === 'exp-bg' ? '/media/real-boardgames.jpg' : pick.photo} loading="lazy" alt="" />
                <span className="we-ball" style={{background:featuredVibe.color,color:featuredVibe.label === '8' ? '#fff' : '#1a1816'}}>{featuredVibe.label}</span>
                <span key={pick.id + "-info"} className="we-result-copy">
                  <small>Your pick</small>
                  <strong>{pick.name}</strong>
                  <span>{[pick.place, pick.timing, pick.price].filter(Boolean).join(' · ')}</span>
                </span>
                <ArrowUpRight />
              </button>
            )}
          </div>
          <button className="we-text" onClick={() => onSelectCategory ? onSelectCategory(featuredVibe.category) : onExplore()}>
            Browse this category <ArrowRight />
          </button>
        </div>
        <div className="we-board">
          <div className="relative aspect-[720/380] overflow-hidden rounded-[6%/11%]">
            <canvas ref={canvasRef} className="block w-full h-full cursor-crosshair"
              onPointerMove={handlePointerMove} onClick={handleCanvasClick}
              aria-label="Pool table. Tap to shoot or use the shot button below." />
            {isCleared && <div className="absolute inset-0 grid place-items-center bg-black/25">
              <button className="we-action" onClick={onExplore}>Explore experiences <ArrowRight /></button>
            </div>}
          </div>
          <div className="we-play">
            <button className="we-action" disabled={isMoving || isCleared}
              onClick={() => { clearTimeout(autoBreakTimerRef.current); handleBreak(); }}>
              {isCleared ? 'Cleared' : isMoving ? 'In play' : 'Take a shot'}
            </button>
            <button onClick={handleRerack}><RotateCcw size={16} /> Re-rack</button>
            <span>{sparked.length} / {VIBE_BALLS.length} sunk</span>
          </div>
          <p>{lastSpark ? 'Last ball · ' + lastSpark.name : 'Tap the table to shoot, or use the button to aim for the nearest ball.'}</p>
        </div>
      </div>
    </section>
  );
};
