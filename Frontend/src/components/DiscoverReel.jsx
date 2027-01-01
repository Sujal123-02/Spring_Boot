import React, { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

const trek = { photo: 'exp-trek', label: 'Morning trek' };
const water = { photo: 'real-kayak', label: 'Kayaking' };
const game = { photo: 'exp-boardgames', label: 'Game night' };
const clay = { photo: 'exp-pottery', label: 'Pottery studio' };
const galleries = {
  'All Cities': [trek, water, game, clay],
  Pune: [trek, game, clay, { photo: 'exp-photowalk', label: 'Photo walk' }],
  Mumbai: [water, { photo: 'real-pourover', label: 'Coffee' },
    { photo: 'real-pickleball', label: 'Pickleball' }, { photo: 'real-supper', label: 'Supper' }],
};

export function DiscoverReel({ city }) {
  const scenes = galleries[city] || galleries['All Cities'];
  const reducedMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(!document.hidden);
  const running = !reducedMotion && visible;

  useEffect(() => {
    const syncVisibility = () => setVisible(!document.hidden);
    document.addEventListener('visibilitychange', syncVisibility);
    return () => document.removeEventListener('visibilitychange', syncVisibility);
  }, []);

  useEffect(() => setIndex(0), [city]);

  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => setIndex((index + 1) % scenes.length), 9500);
    return () => window.clearTimeout(timer);
  }, [running, index, scenes]);

  return (
    <div className="wc-reel" data-running={running} aria-hidden="true">
      {scenes.map(({ photo }, i) => (
        <img
          key={photo}
          src={`/media/${photo}.jpg`}
          alt=""
          fetchpriority={i === 0 ? 'high' : 'low'}
          decoding="async"
          data-current={i === index}
        />
      ))}
    </div>
  );
}
