import React, { useState } from 'react';
import { ArrowRight, ArrowUpRight, MapPin, Shuffle } from 'lucide-react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { EASE_OUT_EXPO } from '../lib/motion';
import { MagneticButton } from '../components/MagneticButton';
import { WeekendPoolTable } from '../components/WeekendPoolTable';
import { HeroWeekendScene } from '../components/HeroWeekendScene';
import { homeExperiences } from './homeExperiences';
import { ExperienceTrail } from '../components/ExperienceTrail';
import { SoloGuide, CommunityAlbum } from '../components/WeekendStories';
import { WeekendHorizon } from '../components/WeekendHorizon';
import './weekend-home.css';

const prints = [
  ['exp-bg', 'Game night'],
  ['exp-3', 'Pottery'],
  ['exp-mum-5', 'Morning trek'],
  ['exp-5', 'Pickleball'],
  ['exp-4', 'Kayaking'],
  ['exp-mum-2', 'Coffee walk'],
  ['exp-1', 'Bouldering'],
  ['exp-6', 'Heritage walk'],
  ['exp-2', 'Dawn birding'],
];

function Welcome({ picks, open, explore }) {
  const reduced = useReducedMotion();
  const [offset, setOffset] = useState(0);
  const visible = [...prints.slice(offset), ...prints.slice(0, offset)].slice(0, 4);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const shiftX = useSpring(x, { stiffness: 65, damping: 19 });
  const shiftY = useSpring(y, { stiffness: 65, damping: 19 });

  function follow(event) {
    if (reduced || event.pointerType !== 'mouse') return;
    const box = event.currentTarget.getBoundingClientRect();
    x.set(((event.clientX - box.left) / box.width - .5) * 18);
    y.set(((event.clientY - box.top) / box.height - .5) * 14);
  }

  return (
    <section className="we-hero" aria-labelledby="welcome">
      <WeekendHorizon />
      <motion.div className="we-stage" onPointerMove={follow}
        onPointerLeave={() => { x.set(0); y.set(0); }}
        style={{ '--shift-x': shiftX, '--shift-y': shiftY }}>
        <motion.div className="we-intro" initial={reduced ? false : { y: 12, opacity: 0.6 }}
          animate={{ y: 0, opacity: 1 }} transition={{ duration: .45, ease: EASE_OUT_EXPO }}>
          <div className="we-cities"><MapPin size={17} /> Pune &amp; Mumbai</div>
          <h1 id="welcome">Real weekends<br />with <em>real people.
            <svg aria-hidden="true" viewBox="0 0 440 32">
              <path d="M6 12 Q220 28 434 14 Q245 30 92 22" />
            </svg>
          </em></h1>
          <p>Join a small group for pottery, pickleball or a trek. Come solo or bring a friend.</p>
          <div className="we-hero-actions">
            <MagneticButton strength={reduced ? 0 : .09} className="we-action" onClick={explore}>
              Explore this weekend <ArrowRight />
            </MagneticButton>
            <button className="we-deal" aria-label="Shuffle experience photos"
              onClick={() => setOffset(i => (i + 4) % prints.length)}>
              <Shuffle size={21} />
              <span aria-hidden="true">Shuffle photos</span>
            </button>
          </div>
        </motion.div>
        <div className="we-photos" role="group" aria-label="Weekend experiences" aria-live="polite" aria-atomic="true">
          {visible.map(([id, caption]) => {
            const pick = picks.find(entry => entry.key === id || entry.id === id);
            if (!pick) return null;
            return (
              <button key={id} className="we-print" onClick={() => open(id)}
                aria-label={['Explore ' + pick.name, pick.place, pick.price].filter(Boolean).join(', ')}>
                <img src={pick.photo} alt="" draggable="false" />
                <span>{caption}</span>
                <small>{[pick.place, pick.price].filter(Boolean).join(' · ')}</small>
              </button>
            );
          })}
        </div>
        <div className="we-physics"><HeroWeekendScene /></div>
      </motion.div>
    </section>
  );
}

export const LandingPage = ({ onSelectExperience, onSelectCategory, onViewChange, onOpenClub, experiences = [] }) => {
  const picks = homeExperiences(experiences);
  const explore = () => onSelectCategory ? onSelectCategory('all') : onViewChange?.('discover');
  const open = id => {
    const item = picks.find(pick => pick.key === id || pick.id === id)?.item;
    if (item) onSelectExperience?.(item);
    else explore();
  };
  const plans = [...picks.slice(4), ...picks.slice(0, 4)].filter(pick => pick.item);

  return (
    <div className="we-home">
      <Welcome picks={picks} open={open} explore={explore} />
      <div className="we-flow">
        <ExperienceTrail picks={plans} open={open} explore={explore} />
        <div className="we-daylight">
          <SoloGuide picks={picks} open={open} />
          <WeekendPoolTable picks={picks} onExplore={explore} onSelectCategory={onSelectCategory} onSelectExperience={open} />
        </div>
      </div>

      <CommunityAlbum onOpenClub={onOpenClub} onExplore={() => onViewChange?.('community')} />

      <section id="weekend-host" className="we-host">
        <img loading="lazy" src="/media/host-community.jpg" alt="" />
        <div>
          <h2>Have a hobby you love?<br />Bring people along.</h2>
          <p>Show someone how to brew a pour-over, lead a walk through your neighbourhood or host a game night.</p>
          <button className="we-action" onClick={() => onViewChange?.('create-experience')}>Become a host <ArrowUpRight /></button>
        </div>
      </section>
      <section className="we-wrap we-end">
        <div className="we-ticket-body">
          <h2>So, what are you doing<br />this weekend?</h2>
          <button className="we-action" onClick={explore}>Explore experiences <ArrowRight /></button>
        </div>
        <div className="we-stub" aria-hidden="true">
          <svg viewBox="0 0 300 162" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="183" cy="64" r="38" fill="#fff5df" stroke="none" />
            <path d="M51 39q10 -3 18 7q3 -12 16 -15M88 19q6 -1 12 5q4 -8 10 -9" />
            <path fill="var(--aqua)" d="M10 99Q44 90 72 67L93 61L118 77L135 74L173 96L226 60L242 61L254 50L290 83V112H10" stroke="none" />
            <path d="M10 99Q44 90 72 67L93 61L118 77L135 74L173 96M129 106L161 90L176 93L226 60L242 61L254 50L290 83M42 105Q81 92 95 82L135 102M208 103L251 81L279 96" />
            <path d="M6 111H294M32 121H112M132 121H165M217 121H279M73 131H93M103 131H196M211 131H248M118 142H165M184 142H204M147 152H177" />
          </svg>
          <strong>weekend.</strong>
        </div>
      </section>
    </div>
  );
};
