import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, GalleryHorizontal, List, Pause, Play } from 'lucide-react';
import { useInView, useReducedMotion } from 'framer-motion';

// One physical button per listing. Wrap offscreen positions instead of cloning
// the links, so tabbing through the gallery visits every listing exactly once.
const wrap = (n, size) => n - size * Math.floor(n / size + .5);

function usePhotoTrail(count, running, reduced, setPaused) {
  const rail = useRef(null);
  const controls = useRef(null);
  const position = useRef(0);
  const moving = useRef(running);
  const visible = useInView(rail);
  moving.current = running && visible;

  useEffect(() => {
    const el = rail.current;
    if (!el || !count) return;
    const cards = [...el.children];
    let step, width, compact, frame, lastTime;
    let drag = null;
    let destination = null;
    let hovered = false;
    let preventOpen = false;

    function paint() {
      cards.forEach((card, i) => {
        const offset = wrap(i - position.current, count);
        const x = offset * step;
        const t = Math.min(1.4, Math.max(-1.4, 2 * x / width));
        const y = (compact ? 14 : 44) * t * t;
        const tilt = t * (compact ? 3 : 6);
        card.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) rotate(' + tilt + 'deg)';
      });
    }

    function measure() {
      width = el.clientWidth;
      if (!width) return;
      compact = width < 760;
      step = cards[0].offsetWidth + (compact ? 16 : 24);
      paint();
    }

    function tick(now) {
      frame = null;
      const dt = Math.min(50, now - lastTime);
      lastTime = now;
      if (drag || document.hidden || !step) return;
      if (destination !== null) {
        position.current += (destination - position.current) * (1 - Math.exp(-dt / 105));
        if (Math.abs(destination - position.current) < .001) {
          position.current = destination;
          destination = null;
        }
      } else if (moving.current && !hovered) {
        position.current += dt * (compact ? .024 : .043) / step;
      } else return;
      paint();
      frame = requestAnimationFrame(tick);
    }

    function wake() {
      if (frame == null && !document.hidden) {
        lastTime = performance.now();
        frame = requestAnimationFrame(tick);
      }
    }

    function go(target, instant = false) {
      if (instant || reduced) {
        destination = null;
        position.current = target;
        paint();
      } else {
        destination = target;
        wake();
      }
    }

    function start(e) {
      if (drag || !e.isPrimary || e.button !== 0) return;
      preventOpen = false;
      destination = null;
      drag = { id: e.pointerId, x: e.clientX, last: e.clientX, time: e.timeStamp, speed: 0 };
    }

    function move(e) {
      if (!drag || drag.id !== e.pointerId) return;
      if (!preventOpen && Math.abs(e.clientX - drag.x) < 7) return;
      if (!preventOpen) {
        el.setPointerCapture(e.pointerId);
        el.dataset.dragging = 'true';
        preventOpen = true;
      }
      const dx = drag.last - e.clientX;
      drag.speed = dx / Math.max(8, e.timeStamp - drag.time);
      drag.time = e.timeStamp;
      drag.last = e.clientX;
      position.current += dx / step;
      paint();
    }

    function end(e) {
      if (!drag || drag.id !== e.pointerId) return;
      if (preventOpen) {
        const speed = reduced || e.timeStamp - drag.time > 70 ? 0 : drag.speed;
        const glide = Math.max(-1.5, Math.min(1.5, speed * 145 / step));
        go(Math.round(position.current + glide));
      }
      if (preventOpen && e.pointerType === 'touch') setPaused(true);
      drag = null;
      delete el.dataset.dragging;
      wake();
    }

    function guard(e) {
      if (preventOpen && e.detail !== 0) {
        e.preventDefault();
        e.stopPropagation();
        preventOpen = false;
      }
    }

    controls.current = {
      wake,
      hover(value) { hovered = value; wake(); },
      shift(direction) { go(Math.round(destination ?? position.current) + direction); },
      focus(index) { go(position.current + wrap(index - position.current, count), true); },
    };

    const resize = new ResizeObserver(measure);
    resize.observe(el);
    measure();
    wake();
    el.addEventListener('pointerdown', start);
    el.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    el.addEventListener('click', guard, true);
    document.addEventListener('visibilitychange', wake);
    return () => {
      controls.current = null;
      cards.forEach(card => card.style.removeProperty("transform"));
      resize.disconnect();
      cancelAnimationFrame(frame);
      el.removeEventListener('pointerdown', start);
      el.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      el.removeEventListener('click', guard, true);
      document.removeEventListener('visibilitychange', wake);
    };
  }, [count, reduced, setPaused]);

  useEffect(() => { controls.current?.wake(); }, [visible, running]);
  return { rail, controls };
}

function Plan({ pick }) {
  return (
    <>
      <img src={pick.cover} alt="" loading="lazy" draggable="false" onError={event => {
        if (event.target.getAttribute('src') !== pick.photo) event.target.src = pick.photo;
      }} />
      <span className="we-plan-label">
        <strong>{pick.name}</strong>
        <span>{pick.place}</span>
      </span>
      <span className="we-time">{pick.timing}</span>
      <span className="we-price">{pick.price}</span>
      <ArrowUpRight aria-hidden="true" />
    </>
  );
}

export function ExperienceTrail({ picks, open, explore }) {
  const reduced = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const [list, setList] = useState(false);
  const inList = list || picks.length < 5;
  const { rail, controls } = usePhotoTrail(inList ? 0 : picks.length, !paused && !reduced, reduced, setPaused);

  function step(direction) {
    setPaused(true);
    controls.current?.shift(direction);
  }

  return (
    <section className="we-discover" aria-labelledby="we-plans">
      <div className="we-wrap we-trail-head">
        <h2 id="we-plans">Pick a plan.</h2>
        {picks.length >= 5 && (
          <div className="we-trail-actions">
            <button className="we-view" onClick={() => setList(!list)}>
              {list ? <GalleryHorizontal /> : <List />}
              {list ? 'Gallery' : 'List view'}
            </button>
            {!list && <>
              {!reduced && <button onClick={() => setPaused(!paused)}
                aria-label={paused ? 'Play photo trail' : 'Pause photo trail'}>
                {paused ? <Play /> : <Pause />}
              </button>}
              <button aria-label="Previous experiences" onClick={() => step(-1)}><ArrowLeft /></button>
              <button aria-label="Next experiences" onClick={() => step(1)}><ArrowRight /></button>
            </>}
          </div>
        )}
      </div>

      <div className={inList ? 'we-wrap we-list' : 'we-trail'} ref={rail}
        onPointerEnter={e => { if (e.pointerType === 'mouse') controls.current?.hover(true); }}
        onPointerLeave={() => controls.current?.hover(false)}>
        {picks.map((pick, index) => (
          <button className="we-plan" key={pick.id} onClick={() => open(pick.id)}
            onFocus={e => {
              if (!inList && e.currentTarget.matches(':focus-visible')) {
                setPaused(true);
                controls.current?.focus(index);
              }
            }}
            onKeyDown={e => {
              if (inList || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
              e.preventDefault();
              const next = (index + (e.key === 'ArrowLeft' ? -1 : 1) + picks.length) % picks.length;
              rail.current.children[next].focus({ preventScroll: true });
            }}>
            <Plan pick={pick} />
          </button>
        ))}
      </div>
      <button className="we-text" onClick={explore}>See all experiences <ArrowRight /></button>
    </section>
  );
}
