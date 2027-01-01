import React, { useEffect, useRef, useState } from 'react';
import Matter from 'matter-js';
import { useReducedMotion } from 'framer-motion';

const STICKERS = [
  ['Small groups', 118, '#1A1816', '#FAF9F6'],
  ['Pottery', 86, '#FFBA87'],
  ['Solo-friendly', 116, '#71e1e9'],
  ['Game nights', 112, '#FFFBEE'],
  ['Local hosts', 106, '#FFFBEE'],
  ['Coffee walks', 116, '#ffca7a'],
  ['Sat & Sun', 94, '#00748a', '#FFF'],
  ['Trails', 78, '#FFFBEE'],
  ['W.', 38, '#71e1e9'],
].map(([label, w, bg, fg = '#1A1816']) => ({
  id: label, label, w, bg, fg, h: 38, r: 19, isCircle: w === 38,
}));

/**
 * Unboxed, interactive 2D rigid-body physics playground (Matter.js)
 * rendered with razor-sharp DOM pills synced directly to physics bodies.
 * Zero duplicate photography — complements the sliding marquee right below.
 */
export const HeroWeekendScene = () => {
  const containerRef = useRef(null);
  const pillRefs = useRef([]);
  const engineRef = useRef(null);
  const bodiesRef = useRef([]);
  const rafRef = useRef(null);
  const prefersReduced = useReducedMotion();
  const [layout, setLayout] = useState(0);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || prefersReduced) return undefined;

    const { Engine, Bodies, Composite, Mouse, MouseConstraint, Body, Events, Sleeping } = Matter;
    const width = container.clientWidth || 480;
    const height = container.clientHeight || 180;

    const engine = Engine.create({
      gravity: { x: 0, y: 1.3 },
      enableSleeping: true,
      positionIterations: 10,
      velocityIterations: 8,
      constraintIterations: 4,
    });
    engineRef.current = engine;

    const wallOpts = {
      isStatic: true,
      restitution: 0.25,
      friction: 0.85,
      slop: 0.02,
      render: { visible: false },
    };
    const thick = 60;
    const floor = Bodies.rectangle(width / 2, height + thick / 2 - 2, width + 120, thick, wallOpts);
    const leftWall = Bodies.rectangle(-thick / 2, height / 2 - 200, thick, height + 600, wallOpts);
    const rightWall = Bodies.rectangle(width + thick / 2, height / 2 - 200, thick, height + 600, wallOpts);
    const ceiling = Bodies.rectangle(width / 2, -240, width + 120, thick, wallOpts);
    Composite.add(engine.world, [floor, leftWall, rightWall, ceiling]);

    // Responsive pill scale so pills stack cleanly across laptop/mobile widths
    const scale = Math.max(.76, Math.min(1, width / 440));

    // Create chamfered pill rigid bodies staggered cleanly so all land upright & visible
    const cols = 4;
    const bodies = STICKERS.map((s, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const cellW = (width - 72) / cols;
      const x = 36 + cellW * col + cellW * 0.5 + (Math.random() - 0.5) * 14;
      const y = -20 - row * 48 - Math.random() * 14;
      const angle = (Math.random() - 0.5) * 0.18;
      const bw = s.w * scale;
      const bh = s.h * scale;

      const body = s.isCircle
        ? Bodies.circle(x, y, bw / 2, {
            restitution: 0.3,
            friction: 0.8,
            frictionAir: 0.028,
            slop: 0.02,
            sleepThreshold: 40,
            angle,
          })
        : Bodies.rectangle(x, y, bw, bh, {
            chamfer: { radius: (s.r * scale) - 1 },
            restitution: 0.25,
            friction: 0.85,
            frictionAir: 0.03,
            slop: 0.02,
            sleepThreshold: 40,
            angle,
          });

      // Higher rotational inertia keeps pills tilted playfully instead of flipping upside-down
      Body.setInertia(body, body.inertia * 2.4);
      Body.setAngularVelocity(body, (Math.random() - 0.5) * 0.02);
      return body;
    });

    bodiesRef.current = bodies;
    Composite.add(engine.world, bodies);

    // Enable natural mouse / touch drag-and-throw
    const mouse = Mouse.create(container);
    // Do NOT hijack page scrolling when wheeling over the pills
    mouse.element.removeEventListener('mousewheel', mouse.mousewheel);
    mouse.element.removeEventListener('DOMMouseScroll', mouse.mousewheel);
    mouse.element.removeEventListener('wheel', mouse.mousewheel);

    const mouseConstraint = MouseConstraint.create(engine, {
      mouse,
      constraint: {
        stiffness: 0.22,
        damping: 0.12,
        render: { visible: false },
      },
    });
    Composite.add(engine.world, mouseConstraint);

    // Gentle self-righting ONLY while a pill is moving/tumbling freely —
    // never fights floor/neighbor contacts once settled (eliminates all jitter).
    Events.on(engine, 'beforeUpdate', () => {
      const dragged = mouseConstraint.body;
      for (const b of bodies) {
        if (b === dragged || b.isSleeping) continue;
        const speed = Math.hypot(b.velocity.x, b.velocity.y);
        let diff = b.angle % (Math.PI * 2);
        if (diff > Math.PI) diff -= Math.PI * 2;
        if (diff < -Math.PI) diff += Math.PI * 2;

        if (speed > 0.7 && Math.abs(diff) > 0.32) {
          // Smoothly rotate tossed pills back toward upright mid-flight
          Body.setAngularVelocity(b, b.angularVelocity * 0.9 - diff * 0.008);
        } else if (speed < 0.25 && Math.abs(b.angularVelocity) < 0.04) {
          // Calm micro-wobble right before Matter.js puts the body to sleep
          Body.setAngularVelocity(b, b.angularVelocity * 0.6);
        }
      }
    });

    // Wake ONLY the grabbed pill — Matter.js naturally wakes neighbors it bumps into
    Events.on(mouseConstraint, 'startdrag', (evt) => {
      if (evt.body) Sleeping.set(evt.body, false);
    });

    // Single unified requestAnimationFrame loop (no separate Matter.Runner)
    // Eliminates dual-loop desync & removes the Matter.Runner deprecation warning.
    const FIXED_DT = 1000 / 60;
    let lastTime = performance.now();
    let accumulator = 0;

    const writeTransform = (el, b, s) => {
      const tx = Math.round((b.position.x - s.w / 2) * 10) / 10;
      const ty = Math.round((b.position.y - s.h / 2) * 10) / 10;
      const ang = Math.round(b.angle * 1000) / 1000;
      el.style.transform = `translate3d(${tx}px, ${ty}px, 0) rotate(${ang}rad) scale(${scale})`;
    };

    const lastSleeping = new Array(bodies.length).fill(false);

    const tick = (now) => {
      const rawDt = now - lastTime;
      lastTime = now;
      accumulator += Math.min(rawDt, 34); // cap frame spike when tab refocuses

      while (accumulator >= FIXED_DT) {
        Engine.update(engine, FIXED_DT);
        accumulator -= FIXED_DT;
      }

      for (let i = 0; i < bodies.length; i++) {
        const el = pillRefs.current[i];
        const b = bodies[i];
        if (!el || !b) continue;
        // Skip DOM writes completely for pills that remain asleep (0 jitter, 0 repaint)
        if (b.isSleeping && lastSleeping[i]) continue;
        writeTransform(el, b, STICKERS[i]);
        lastSleeping[i] = b.isSleeping;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    // Rebuild walls, scaled pills and drag coordinates as a single unit on resize.
    let resizeTimer;
    const observer = new ResizeObserver(() => {
      clearTimeout(resizeTimer);
      if (container.clientWidth !== width || container.clientHeight !== height) {
        resizeTimer = setTimeout(() => setLayout(value => value + 1), 120);
      }
    });
    observer.observe(container);

    return () => {
      observer.disconnect();
      clearTimeout(resizeTimer);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      for (const [type, handler] of Object.entries({
        mousemove: mouse.mousemove, mousedown: mouse.mousedown, mouseup: mouse.mouseup,
        touchmove: mouse.mousemove, touchstart: mouse.mousedown, touchend: mouse.mouseup,
      })) container.removeEventListener(type, handler);
      Events.off(engine);
      Events.off(mouseConstraint);
      Composite.clear(engine.world, false);
      Engine.clear(engine);
      engineRef.current = null;
    };
  }, [prefersReduced, layout]);

  // Accessible static playful cluster when reduced motion is enabled
  if (prefersReduced) {
    return (
      <div className="we-static flex flex-wrap gap-2 w-full max-w-[520px] pb-3 border-b border-[#1A1816]/12">
        {STICKERS.filter((s) => !s.isCircle).map((s) => (
          <span
            key={s.id}
            style={{ backgroundColor: s.bg, color: s.fg }}
            className={`inline-flex items-center justify-center rounded-full px-3.5 py-1.5 text-xs font-extrabold ${
              s.border ? 'ring-1 ring-[#1A1816]/10' : ''
            }`}
          >
            {s.label}
          </span>
        ))}
      </div>
    );
  }

  return (
    <div className="relative w-full max-w-[520px] select-none">
      {/* Clean open-air physics stage — no control bar or reset gimmick */}
      <div
        ref={containerRef}
        className="relative w-full h-[176px] sm:h-[188px] overflow-hidden border-b border-[#1A1816]/12 cursor-grab active:cursor-grabbing touch-none"
        aria-label="Drag and toss the Weekend activities"
      >
        {STICKERS.map((s, idx) => (
          <div
            key={s.id}
            ref={(el) => {
              pillRefs.current[idx] = el;
            }}
            style={{
              width: s.w,
              height: s.h,
              backgroundColor: s.bg,
              color: s.fg,
              transform: 'translate3d(-999px, -999px, 0)',
              willChange: 'transform',
            }}
            className={`absolute top-0 left-0 flex items-center justify-center font-display font-extrabold text-[14px] tracking-[-0.01em] whitespace-nowrap rounded-full pointer-events-none shadow-[0_8px_18px_-8px_rgba(26,24,22,0.28)] ${
              s.border ? 'ring-1 ring-[#1A1816]/10' : ''
            } ${s.isCircle ? 'text-[13px]' : ''}`}
          >
            {s.label}
          </div>
        ))}
      </div>
    </div>
  );
};
