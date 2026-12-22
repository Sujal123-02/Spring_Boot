import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RotateCcw, Sparkles, ArrowRight, Compass, Trophy } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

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
    name: 'Board Games',
    color: '#EAB308',
    text: '#1A1816',
    tag: 'Sat · 6 PM',
    expId: 'exp-bg',
    category: 'boardgames',
    title: 'KP Board Game Social',
    meta: 'Koregaon Park · ₹399 · Sat 6 PM',
    image: '/media/real-boardgames.jpg',
  },
  {
    label: '2',
    name: 'Pottery',
    color: '#E07A5F',
    text: '#FFFFFF',
    tag: 'Sun · 10:30 AM',
    expId: 'exp-3',
    category: 'crafts',
    title: 'Terracotta Wheel Pottery',
    meta: 'Aundh Studio · ₹899 · Sun 10:30 AM',
    image: '/media/real-pottery.jpg',
  },
  {
    label: '3',
    name: 'Kayaking',
    color: '#38BDF8',
    text: '#1A1816',
    tag: 'Sun · 4 PM',
    expId: 'exp-4',
    category: 'outdoors',
    title: 'Mulshi Kayak & Jam',
    meta: 'Mulshi Lake · ₹1,199 · Sun 4 PM',
    image: '/media/real-kayak.jpg',
  },
  {
    label: '4',
    name: 'Coffee Lab',
    color: '#C49A6C',
    text: '#1A1816',
    tag: 'Sat · 7:30 AM',
    expId: 'exp-mum-2',
    category: 'coffee',
    title: 'Pali Hill Coffee Cupping',
    meta: 'Bandra West · ₹449 · Sat 7:30 AM',
    image: '/media/real-pourover.jpg',
  },
  {
    label: '5',
    name: 'Trails',
    color: '#34D399',
    text: '#1A1816',
    tag: 'Sat · 6:30 AM',
    expId: 'exp-1',
    category: 'outdoors',
    title: 'Sunrise Bouldering & Chemex',
    meta: 'ARAI Hills · ₹799 · Sat 6:30 AM',
    image: '/media/real-bouldering.jpg',
  },
  {
    label: '8',
    name: 'Supper',
    color: '#1A1816',
    text: '#F7E7C8',
    tag: 'Sun · 7 PM',
    expId: 'exp-6',
    category: 'food',
    title: 'Old Pune Heritage & Misal Walk',
    meta: 'Kasba Peth · ₹599 · Sun 7 PM',
    image: '/media/real-supper.jpg',
  },
];

const CONFETTI_COLORS = ['#F7E7C8', '#FAF9F6', '#EAB308', '#E07A5F', '#38BDF8', '#34D399', '#0891B2'];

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

export const WeekendPoolTable = ({ onExplore, onSelectCategory, onSelectExperience }) => {
  const canvasRef = useRef(null);
  const sectionRef = useRef(null);
  const ballsRef = useRef(createRack());
  const rafRef = useRef(null);
  const aimRef = useRef({ angle: 0, active: false, cuePull: 0 });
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
    feltGrad.addColorStop(0, '#0E8DA2');
    feltGrad.addColorStop(1, '#086475');
    ctx.fillStyle = feltGrad;
    ctx.beginPath();
    ctx.roundRect(RAIL, RAIL, W - RAIL * 2, H - RAIL * 2, 14);
    ctx.fill();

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
      ctx.fillStyle = '#0F0E0D';
      ctx.beginPath();
      ctx.arc(p.x, p.y, POCKET_R, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(247, 231, 200, 0.3)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, POCKET_R + 1, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 3b. Subtle pocket-sink ripple rings
    for (const rp of ripplesRef.current) {
      ctx.strokeStyle = `rgba(247, 231, 200, ${rp.alpha.toFixed(3)})`;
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
      const stickEnd = stickStart + 165;
      const sx1 = cue.x - Math.cos(ang) * stickStart;
      const sy1 = cue.y - Math.sin(ang) * stickStart;
      const sx2 = cue.x - Math.cos(ang) * stickEnd;
      const sy2 = cue.y - Math.sin(ang) * stickEnd;

      ctx.strokeStyle = '#EED8B0';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx1, sy1);
      ctx.lineTo(sx2, sy2);
      ctx.stroke();

      // Dark espresso butt wrap
      ctx.strokeStyle = '#2C2825';
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(cue.x - Math.cos(ang) * (stickStart + 110), cue.y - Math.sin(ang) * (stickStart + 110));
      ctx.lineTo(sx2, sy2);
      ctx.stroke();

      // Chalked tip
      ctx.strokeStyle = '#00A8C6';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(sx1, sy1);
      ctx.lineTo(cue.x - Math.cos(ang) * (stickStart + 6), cue.y - Math.sin(ang) * (stickStart + 6));
      ctx.stroke();
    }

    // 5. Draw balls with crisp grounded shadow & matte-satin specular highlight
    for (const b of ballsRef.current) {
      if (b.pocketed) continue;

      // Grounded shadow
      ctx.fillStyle = 'rgba(10, 20, 24, 0.34)';
      ctx.beginPath();
      ctx.ellipse(b.x + 2.5, b.y + 4, b.r * 0.96, b.r * 0.85, 0, 0, Math.PI * 2);
      ctx.fill();

      // Main ball body
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();

      // Subtle rim ring
      ctx.strokeStyle = b.isCue ? 'rgba(26,24,22,0.18)' : 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Inner badge / label
      if (b.isCue) {
        ctx.fillStyle = '#0891B2';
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
          ripplesRef.current.push({ x: p.x, y: p.y, r: POCKET_R * 0.65, alpha: 0.85 });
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
    strike(angle, 14.5);
  };

  return (
    <section
      ref={sectionRef}
      className="bg-[#FAF9F6] py-12 md:py-16 border-t border-[#E5DDD0]"
    >
      <div className="w-full max-w-[1800px] mx-auto px-5 sm:px-8 lg:px-12">
        <div className="bg-[#F7E7C8] rounded-[32px] p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Editorial Column (5 cols) */}
          <div className="lg:col-span-5 space-y-5">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#5C564E]">
              <Sparkles className="w-3.5 h-3.5 text-[#0891B2]" />
              <span>The Weekend Effect</span>
            </div>

            <h2 className="font-hero-display text-3xl sm:text-5xl text-[#1A1816] tracking-[-0.03em] leading-[1.02]">
              One break starts the whole circle<span className="text-[#0891B2]">.</span>
            </h2>

            <p className="text-sm sm:text-base text-[#1A1816]/85 leading-relaxed max-w-md">
              Show up solo, break the ice in five minutes, and watch one simple hello turn into a Saturday crew.
            </p>

            {/* Vibe balls sparked pills (clickable to preview Discover experiences) */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {VIBE_BALLS.map((vb) => {
                const isHit = sparked.some((s) => s.label === vb.label);
                const isSelected = featuredVibe?.label === vb.label;
                return (
                  <button
                    key={vb.label}
                    type="button"
                    onClick={() => setFeaturedVibe(vb)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold transition-all duration-200 cursor-pointer ${
                      isHit
                        ? 'bg-[#1A1816] text-white scale-[1.03]'
                        : isSelected
                        ? 'bg-white text-[#1A1816] ring-1 ring-[#1A1816]/25'
                        : 'bg-white/75 hover:bg-white text-[#5C564E]'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: vb.color }}
                    />
                    <span>{vb.name}</span>
                  </button>
                );
              })}
            </div>

            {/* Interactive Controls */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleBreak}
                disabled={isMoving}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer disabled:opacity-75 disabled:cursor-wait"
              >
                <span>
                  {sparked.length === VIBE_BALLS.length
                    ? 'Re-rack & Break'
                    : isMoving
                    ? 'Rolling...'
                    : sparked.length > 0
                    ? 'Take next shot'
                    : 'Break the rack'}
                </span>
                <ArrowRight className="w-4 h-4 text-[#F7E7C8]" />
              </button>

              <button
                type="button"
                onClick={handleRerack}
                className="inline-flex items-center gap-1.5 px-4 py-3.5 rounded-full bg-white hover:bg-[#EFECE6] text-[#1A1816] text-xs font-bold transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Re-rack</span>
              </button>
            </div>

            {/* Live Discover Experience Ad Card synced to pocketed/selected vibe */}
            {featuredVibe && (
              <AnimatePresence mode="wait">
                <motion.div
                  key={featuredVibe.label}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
                  transition={{ duration: 0.22, ease: 'easeOut' }}
                  className="bg-white rounded-[22px] p-3 flex items-center gap-3.5 max-w-md"
                >
                  <button
                    type="button"
                    onClick={() => onSelectExperience?.(featuredVibe.expId)}
                    className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl overflow-hidden shrink-0 bg-[#EFECE6] cursor-pointer"
                    aria-label={`Preview ${featuredVibe.title}`}
                  >
                    <img
                      src={featuredVibe.image}
                      alt={featuredVibe.title}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                    />
                  </button>

                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em]">
                      <span
                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                          sparked.some((s) => s.label === featuredVibe.label)
                            ? 'bg-[#0891B2]'
                            : 'bg-[#E07A5F]'
                        }`}
                      />
                      <span className="text-[#0891B2] truncate">
                        {sparked.some((s) => s.label === featuredVibe.label)
                          ? 'Unlocked on Discover'
                          : 'Featured on Discover'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectExperience?.(featuredVibe.expId)}
                      className="block text-left font-display text-sm font-extrabold text-[#1A1816] hover:text-[#0891B2] transition-colors truncate w-full cursor-pointer"
                    >
                      {featuredVibe.title}
                    </button>
                    <p className="text-[11px] font-medium text-[#5C564E] truncate">
                      {featuredVibe.meta}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onSelectCategory ? onSelectCategory(featuredVibe.category) : onExplore?.()
                    }
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-[#EFECE6] hover:bg-[#1A1816] text-[#1A1816] hover:text-white text-[11px] font-bold transition-colors shrink-0 cursor-pointer"
                  >
                    <span>Explore</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </motion.div>
              </AnimatePresence>
            )}

            <p className="text-[11px] font-semibold text-[#1A1816]/75">
              {lastSpark
                ? `Nice shot! Aim & click the table to unlock another weekend drop.`
                : 'Tip: Move your cursor across the table to aim, click to shoot, or tap any vibe.'}
            </p>
          </div>

          {/* Right Interactive Snooker Table (7 cols) */}
          <div className="lg:col-span-7 space-y-3">
            <div className="relative w-full aspect-[720/380] rounded-[28px] overflow-hidden cursor-crosshair select-none">
              <canvas
                ref={canvasRef}
                onPointerMove={handlePointerMove}
                onClick={handleCanvasClick}
                className="w-full h-full block"
                aria-label="Interactive Weekend snooker break table"
              />

              {/* Celebratory overlay when all 6 vibe balls are cleared */}
              <AnimatePresence>
                {isCleared && (
                  <motion.div
                    initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute inset-0 flex items-center justify-center bg-[#1A1816]/25 backdrop-blur-[1px] p-5 cursor-default"
                  >
                    <div className="bg-[#FAF9F6] rounded-[28px] px-6 py-6 sm:px-8 sm:py-7 max-w-sm w-full text-center space-y-4">
                      <motion.div
                        initial={prefersReducedMotion ? false : { scale: 0.5, rotate: -14 }}
                        animate={{ scale: 1, rotate: 0 }}
                        transition={{ type: 'spring', stiffness: 360, damping: 18, delay: 0.08 }}
                        className="w-12 h-12 mx-auto rounded-full bg-[#F7E7C8] flex items-center justify-center text-[#1A1816]"
                      >
                        <Trophy className="w-6 h-6 text-[#0891B2]" />
                      </motion.div>

                      <div className="space-y-1">
                        <span className="inline-block text-[10px] font-bold uppercase tracking-[0.16em] text-[#0891B2]">
                          6 / 6 Vibes Cleared
                        </span>
                        <h3 className="font-hero-display text-2xl sm:text-[26px] text-[#1A1816] leading-tight">
                          Weekend unlocked<span className="text-[#0891B2]">.</span>
                        </h3>
                        <p className="text-xs sm:text-sm text-[#5C564E] leading-relaxed">
                          Nice run! Pick one of the drops you just cleared and join it IRL this Sat &amp; Sun.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={onExplore}
                          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-xs font-bold transition-colors cursor-pointer"
                        >
                          <span>Explore Discover</span>
                          <ArrowRight className="w-3.5 h-3.5 text-[#F7E7C8]" />
                        </button>
                        <button
                          type="button"
                          onClick={handleRerack}
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#EFECE6] hover:bg-[#E5DDD0] text-[#1A1816] text-xs font-bold transition-colors cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Play Again</span>
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 px-2 text-[11px] font-bold text-[#5C564E]">
              <span>{sparked.length} / {VIBE_BALLS.length} weekend vibes sparked</span>
              <button
                type="button"
                onClick={onExplore}
                className="inline-flex items-center gap-1 text-[#0891B2] hover:text-[#1A1816] transition-colors cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Explore all on Discover →</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
