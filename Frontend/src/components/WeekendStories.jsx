import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Plus, ChevronDown, UsersRound } from 'lucide-react';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { communityApi } from '../server';

const stories = [
  {
    id: 'exp-bg', label: 'Game night', title: 'How do I break the ice?', cover: 'exp-boardgames',
    intro: 'At a board game night, your first conversation can be as simple as “Whose turn is it?”',
    photos: ['exp-boardgames', 'real-boardgames', 'exp-boardgames', 'real-boardgames'],
    sample: [
      ['Find your table', 'Meet the host over a drink. Tell them what you like to play, or ask for a game you can learn as you go.'],
      ['Play the first round', 'The host walks everyone through the rules. Take a turn and get to know the person across from you.'],
      ['Take a gelato break', 'Compare strategies over a scoop of gelato. Stay with your table or try a different game.'],
      ['Join the final game', 'The tables come together for one last round. Ask your favourite teammate what they’re trying next.'],
    ],
  },
  {
    id: 'exp-5', label: 'Pickleball', title: 'What if I’m new?', cover: 'racquet-rally',
    intro: 'Ask someone to show you a serve. By the end of your first rally, you’ve already met a doubles partner.',
    photos: ['racquet-warmup', 'racquet-rally', 'racquet-drinks'],
    sample: [
      ['Meet at the court', 'Introduce yourself to the host, grab a paddle and pair up for a few practice shots.'],
      ['Swap partners', 'Play a short doubles game. Rotate after each round so you get to play alongside someone new.'],
      ['Cool down together', 'Grab a drink by the court and find out who’s up for another game next weekend.'],
    ],
  },
  {
    id: 'exp-1', label: 'Bouldering', title: 'Can I come solo?', cover: 'real-bouldering',
    intro: 'Yes. Pick a route, watch someone give it a go and ask how they found that next foothold.',
    photos: ['bouldering-chalk', 'real-bouldering', 'bouldering-chemex'],
    sample: [
      ['Meet your group', 'Start with the host’s introduction and get to know the people climbing with you.'],
      ['Watch a route unfold', 'Take turns trying a short route. Compare notes on the move that has everyone thinking.'],
      ['Share a fresh brew', 'Gather around the Chemex and chat over coffee with a view of the hills.'],
    ],
  },
];

function Pager({ index, total, change, name }) {
  return (
    <div className="we-pager">
      <button onClick={() => change((index + total - 1) % total)} aria-label={'Previous ' + name}><ArrowLeft /></button>
      <span>{String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}</span>
      <button onClick={() => change((index + 1) % total)} aria-label={'Next ' + name}><ArrowRight /></button>
    </div>
  );
}

function swipe(info, index, total, change) {
  if (Math.abs(info.offset.x) < 48) return;
  change((index + (info.offset.x < 0 ? 1 : -1) + total) % total);
}

export function SoloGuide({ picks, open }) {
  const [selected, setSelected] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [current, setCurrent] = useState(0);
  const story = stories[selected];
  const choose = index => {
    setSelected(index);
    setExpanded(false);
    setCurrent(0);
  };
  const pick = picks.find(entry => entry.id === story.id || entry.key === story.id);
  const itinerary = pick?.item?.itinerary?.filter(step => step.title && step.desc);
  const provided = Boolean(itinerary?.length);
  const steps = provided ? itinerary : story.sample.map(([title, desc]) => ({ title, desc }));
  const active = steps[current] ? current : 0;
  const picture = expanded ? story.photos[active % story.photos.length] : story.cover;

  return (
    <section className="we-wrap we-solo" aria-labelledby="we-solo-title">
      <div className="we-story-heading">
        <h2 id="we-solo-title">Coming alone?<br />You’re in <em>good company.</em></h2>
        <Pager index={selected} total={stories.length} change={choose} name="story" />
      </div>
      <motion.div className="we-stories" onPanEnd={(_, info) => swipe(info, selected, stories.length, choose)}>
        {stories.map((item, index) => {
          const chosen = selected === index;
          return (
            <article className="we-chapter" key={item.id} data-active={chosen}>
              {[...new Set([item.cover, ...item.photos])].map(photo => (
                <img key={photo} src={'/media/' + photo + '.jpg'} draggable={false} loading="lazy"
                  alt="" aria-hidden={photo !== (chosen ? picture : item.cover)} />
              ))}
              <span className="we-chapter-label">{item.label}</span>
              {chosen ? (
                <div className="we-chapter-copy" aria-live="polite">
                  <h3>{item.title}</h3>
                  <p>{item.intro}</p>
                  <div>
                    <button className="we-action" onClick={() => open(item.id)}>
                      Explore {item.label.toLowerCase()} <ArrowUpRight />
                    </button>
                    <button className="we-plan-toggle" aria-expanded={expanded} aria-controls="we-plan"
                      onClick={() => setExpanded(!expanded)}>
                      {expanded ? 'Hide plan' : provided ? 'Host itinerary' : 'Example plan'} <ChevronDown size={17} />
                    </button>
                  </div>
                </div>
              ) : (
                <button className="we-chapter-open" aria-label={item.label + ' · ' + item.title}
                  onClick={event => {
                    const panel = event.currentTarget.parentElement;
                    choose(index);
                    if (event.detail === 0) requestAnimationFrame(() => panel.querySelector('.we-action')?.focus({ preventScroll: true }));
                  }}>
                  <span>{item.title}</span><Plus />
                </button>
              )}
            </article>
          );
        })}
      </motion.div>
      <div className="we-story-select" role="group" aria-label="Choose a story">
        {stories.map((item, index) => (
          <button key={item.id} aria-pressed={index === selected} onClick={() => choose(index)}>
            <img src={'/media/' + item.cover + '.jpg'} loading="lazy" alt="" />{item.label}
          </button>
        ))}
      </div>
      <div id="we-plan" hidden={!expanded}>
        <div className="we-plan-heading">
          <strong>{provided ? 'Host itinerary' : 'Example itinerary'} · {story.label}</strong>
          <Pager index={active} total={steps.length} change={setCurrent} name="moment" />
        </div>
        <div className="we-steps">
          {steps.map((step, index) => (
            <button key={index} aria-pressed={active === index} onClick={() => setCurrent(index)}>
              <span>{step.time || String(index + 1).padStart(2, '0')}</span>{step.title}
            </button>
          ))}
        </div>
        <p aria-live="polite">{steps[active].desc}</p>
      </div>
    </section>
  );
}

// Editorial photos explain how clubs work without implying live activity.
const album = [
  { imageUrl: '/media/exp-coffee-walk.jpg', name: 'Coffee walks',
    description: 'Found a café worth a second visit? Join a coffee club and vote on where to meet for the next cup.' },
  { imageUrl: '/media/racquet-drinks.jpg', name: 'After the rally',
    description: 'Keep in touch after the last rally. Find a doubles partner in a club and plan your next game together.' },
  { imageUrl: '/media/exp-trek.jpg', name: 'Morning trails',
    description: 'Find people who like an early start. Trade trail ideas, compare routes and pick a Sunday to head out.' }
];

function AlbumStamp() {
  return (
    <svg className="we-stamp" viewBox="0 0 120 120" aria-hidden="true">
      <defs>
        <path id="we-stamp-top" d="M16 63a44 44 0 0 1 88 0" />
        <path id="we-stamp-bottom" d="M10 60a50 50 0 0 0 100 0" />
      </defs>
      <circle cx="60" cy="60" r="57" fill="var(--ticket-aqua)" stroke="var(--ink)" strokeWidth="2"/>
      <circle cx="60" cy="60" r="36" fill="none" stroke="currentColor" strokeWidth="1.4"/>
      <text><textPath href="#we-stamp-top" startOffset="50%">WEEKEND</textPath></text>
      <text><textPath href="#we-stamp-bottom" startOffset="50%">COMMUNITY</textPath></text>
      <g fill="currentColor">
        <circle cx="13" cy="60" r="2.5"/><circle cx="107" cy="60" r="2.5"/>
        <circle cx="60" cy="42" r="5"/><circle cx="60" cy="80" r="2.7"/>
      </g>
      <path d="M37 73L49 52L60 68L71 52L83 73" stroke="currentColor" strokeWidth="7" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

export function CommunityAlbum({ onExplore, onOpenClub }) {
  const section = useRef(null);
  const interacted = useRef(false);
  const near = useInView(section, { once: true, margin: '650px 0px' });
  const [slides, setSlides] = useState(album);
  const [front, setFront] = useState(0);
  const reduced = useReducedMotion();

  const canOpenClub = Boolean(onOpenClub);
  useEffect(() => {
    if (!near || !canOpenClub) return;
    let cancelled = false;
    communityApi.getClubs().then(async data => {
      if (cancelled || interacted.current || !Array.isArray(data)) return;
      const clubs = data.filter(c => c?.slug && c.name && c.imageUrl).slice(0, 3);
      const loaded = await Promise.all(clubs.map(async club => {
        const image = new Image();
        image.src = club.imageUrl;
        try {
          await image.decode();
          return club;
        } catch {
          return null;
        }
      }));
      const ready = loaded.filter(Boolean);
      if (!cancelled && !interacted.current && ready.length) setSlides(ready);
    }).catch(() => {
      // The editorial album remains usable when the public directory is unavailable.
    });
    return () => { cancelled = true; };
  }, [near, canOpenClub]);

  function show(index) {
    interacted.current = true;
    setFront((index + slides.length) % slides.length);
  }

  const active = slides[front];
  return (
    <section ref={section} id="weekend-clubs" className="we-clubs" aria-labelledby="we-club-title">
      <div className="we-wrap we-community">
        <div className="we-invite">
          <div className="we-club-kicker"><UsersRound size={19} />Weekend clubs</div>
          <h2 id="we-club-title">One weekend is<br />just the <em>beginning.</em></h2>
          <div className="we-club-story" aria-live="polite" aria-atomic="true">
            {active.slug ? (
              <>
                <p>Join a local club, vote on the next plan and see familiar faces when you come back.</p>
                <button className="we-club-link" onClick={() => onOpenClub(active.slug)}>
                  <span><strong>{active.name}</strong>
                    <small>{[active.neighborhood, active.city, active.cadence].filter(Boolean).join(' · ')}</small>
                  </span>
                  <ArrowUpRight />
                </button>
              </>
            ) : <p key={active.name}>{active.description}</p>}
          </div>
        </div>
        <div className="we-deck" role="group" aria-label="Community photos"
          onKeyDown={event => {
            if (event.key === 'ArrowLeft') show(front - 1);
            if (event.key === 'ArrowRight') show(front + 1);
          }}>
          <div className="we-album">
            {slides.map(({ imageUrl, name, slug }, i) => {
              const depth = (i - front + slides.length) % slides.length;
              return (
                <motion.figure key={slug || imageUrl} aria-hidden={depth !== 0} style={{ zIndex: 3 - depth }}
                  drag={!depth && slides.length > 1 && !reduced ? 'x' : false}
                  dragConstraints={{ left: 0, right: 0 }} dragElastic={.5} dragMomentum={false}
                  onDragStart={() => { interacted.current = true; }}
                  onDragEnd={(_, info) => swipe(info, front, slides.length, show)}
                  initial={false}
                  animate={{ rotate: [2, -10, 11][depth], left: ['13%', '.5%', '25.5%'][depth], scale: depth ? .88 : 1 }}
                  transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 155, damping: 22 }}>
                  <img src={imageUrl} loading="lazy" draggable="false" alt="" />
                  <figcaption>{name}</figcaption>
                </motion.figure>
              );
            })}
            <AlbumStamp />
            {slides.length > 1 && <>
              <button className="we-prev" aria-label="Previous community photo" onClick={() => show(front - 1)}><ArrowLeft /></button>
              <button className="we-next" aria-label="Next community photo" onClick={() => show(front + 1)}><ArrowRight /></button>
            </>}
          </div>
        </div>
        <button className="we-action" onClick={onExplore}>Explore communities <ArrowRight /></button>
      </div>
    </section>
  );
}
