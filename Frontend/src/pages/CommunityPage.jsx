import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Calendar, ArrowRight, Check, Plus, Users, X,
  MessageSquare, Send, Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { EXPERIENCES } from '../data/mockData';
import { useAuth } from '../context/AuthContext';

const FOLLOWED_CLUBS_KEY = 'weekend_followed_clubs';
const CLUB_BOARD_KEY = 'weekend_club_board_v1';
const COMMUNITY_POLLS_KEY = 'weekend_community_polls_v1';

const LOCAL_CLUBS = [
  {
    id: 'club-bouldering',
    expId: 'exp-1',
    name: 'ARAI Dawn Bouldering Collective',
    host: 'Anand Kulkarni',
    cadence: 'Every Saturday · 6:30 AM',
    city: 'Pune',
    clubTag: 'Solo-first circle',
    neighborhood: 'ARAI Hills Trailhead',
    description: 'First-light volcanic rock climbs followed by hand-ground Araku pour-overs under the banyan grove.',
    hostNote: 'Bring grippy closed-toe shoes this Saturday — the morning dew clears by 6:45 AM and the basalt friction is awesome right now.',
    image: '/media/exp-trek.jpg',
    starterPosts: [
      { id: 'p-1', author: 'Rohan S.', tag: 'Carpool', text: 'Driving from Kothrud (Karve Statue) at 6:05 AM — 2 spots open!', time: '2h ago' },
      { id: 'p-2', author: 'Aditi M.', tag: 'Going Solo', text: 'First time bouldering this Saturday, excited to meet everyone at the gate.', time: '5h ago' }
    ]
  },
  {
    id: 'club-tabletop',
    expId: 'exp-bg',
    name: 'Koregaon Park Tabletop Society',
    host: 'Rishi & Tanya',
    cadence: 'Every Saturday · 6:00 PM',
    city: 'Pune',
    clubTag: 'Zero gatekeeping',
    neighborhood: 'Lane 6, Koregaon Park',
    description: 'Strategy & social deduction tables with 5-minute rule coaching and cold brew pairings. 70% join solo.',
    hostNote: 'We added two fresh copies of Cascadia and Wavelength to the vault this week. Come 10 mins early for iced pour-overs!',
    image: '/media/exp-boardgames.jpg',
    starterPosts: [
      { id: 'p-3', author: 'Siddharth P.', tag: 'Going Solo', text: 'Coming solo from Viman Nagar — down for Catan or Secret Hitler!', time: '3h ago' },
      { id: 'p-4', author: 'Neha K.', tag: 'Question', text: 'Is Lane 6 two-wheeler parking right outside Dice & Drip?', time: 'Yesterday' }
    ]
  },
  {
    id: 'club-clay-coffee',
    expId: 'exp-3',
    name: 'Pune Pour-Over & Clay Club',
    host: 'Tanvi Deshpande',
    cadence: 'Every Sunday · 10:30 AM',
    city: 'Pune',
    clubTag: 'Slow craft & yap',
    neighborhood: 'Aundh Ceramic Studio',
    description: 'Unhurried wheel-throwing mornings paired with warm masala chai and acoustic studio playlists.',
    hostNote: 'Trim your nails short before Sunday morning if possible — makes centering terracotta clay on the wheel way easier.',
    image: '/media/exp-pottery.jpg',
    starterPosts: [
      { id: 'p-5', author: 'Kavya R.', tag: 'Carpool', text: 'Taking a cab from Baner High Street around 10:05 AM if anyone wants to split.', time: '4h ago' },
      { id: 'p-6', author: 'Varun D.', tag: 'Going Solo', text: 'Zero pottery experience here, looking forward to Sunday!', time: '1d ago' }
    ]
  },
  {
    id: 'club-heritage',
    expId: 'exp-6',
    name: 'Old Pune Heritage Walkers',
    host: 'Meera & Dev',
    cadence: 'Every Saturday · 7:30 AM',
    city: 'Pune',
    clubTag: 'Sunday reset',
    neighborhood: 'Kasba Peth & Shaniwar Wada',
    description: 'Early morning architectural alleys, wada courtyards, and specialty roast flights before traffic wakes.',
    hostNote: 'We are finishing Saturday’s walk inside a 140-year-old courtyard for cold brew and warm bun maska.',
    image: '/media/exp-coffee-walk.jpg',
    starterPosts: [
      { id: 'p-7', author: 'Ananya J.', tag: 'Question', text: 'Are phone cameras fine or should I bring my mirrorless?', time: '6h ago' }
    ]
  },
  {
    id: 'club-photowalk',
    expId: 'exp-2',
    name: 'Golden Hour Street & Birding Circle',
    host: 'Vikram & Sana',
    cadence: 'Every Sunday · 6:15 AM',
    city: 'Mumbai',
    clubTag: 'Film + phone friendly',
    neighborhood: 'Pali Hill & Carter Promenade',
    description: 'Framing early-morning street life and coastal light across analog, mirrorless, and phone cameras.',
    hostNote: 'Sunrise hits Carter Road around 6:35 AM this week — meet near the amphitheatre steps for a quick 5-min lens briefing.',
    image: '/media/exp-photowalk.jpg',
    starterPosts: [
      { id: 'p-8', author: 'Zoya A.', tag: 'Going Solo', text: 'Bringing a 35mm film camera from Bandra West — happy to walk together!', time: '2h ago' }
    ]
  },
  {
    id: 'club-racquet',
    expId: 'exp-5',
    name: 'Baner Sunset Racquet Social',
    host: 'Kabir Mehta',
    cadence: 'Every Saturday · 5:00 PM',
    city: 'Pune',
    clubTag: 'Zero-ego rallies',
    neighborhood: 'Baner Pickleball Courts',
    description: 'Friendly rotating doubles rallies for beginners and intermediates followed by iced electrolytes.',
    hostNote: 'Extra Selkirk paddles and court balls are already packed — just wear non-marking sneakers and bring water.',
    image: '/media/exp-turf-sports.jpg',
    starterPosts: [
      { id: 'p-9', author: 'Arjun N.', tag: 'Carpool', text: 'Heading from Wakad at 4:35 PM, can pick up 2 folks along Baner Road.', time: '5h ago' }
    ]
  }
];

const DEFAULT_POLLS = [
  {
    id: 'poll-pune',
    city: 'Pune',
    question: "Next Sunday's Morning Route?",
    options: [
      { id: 'arai', label: 'ARAI Hills + Chemex', votes: 18 },
      { id: 'vetal', label: 'Vetal Tekdi + Filter Coffee', votes: 14 },
      { id: 'pashan', label: 'Pashan Lake Birding', votes: 9 }
    ]
  },
  {
    id: 'poll-mumbai',
    city: 'Mumbai',
    question: "Next Saturday's Evening Social?",
    options: [
      { id: 'bandra-games', label: 'Bandra Board Games', votes: 21 },
      { id: 'carter-walk', label: 'Carter Road Photowalk', votes: 15 },
      { id: 'juhu-pottery', label: 'Juhu Pottery & Chai', votes: 12 }
    ]
  }
];

const DISPATCH_RECAPS = [
  {
    id: 'dispatch-1',
    clubId: 'club-tabletop',
    dateLabel: 'SAT 15 NOV · PUNE',
    image: '/media/exp-boardgames.jpg',
    moment: '11 solo joiners turned into a 3-hour Catan rematch at Lane 6'
  },
  {
    id: 'dispatch-2',
    clubId: 'club-bouldering',
    dateLabel: 'SUN 16 NOV · PUNE',
    image: '/media/exp-trek.jpg',
    moment: 'First-light ridge climbs followed by hand-ground Araku pour-overs'
  },
  {
    id: 'dispatch-3',
    clubId: 'club-clay-coffee',
    dateLabel: 'SUN 16 NOV · AUNDH',
    image: '/media/exp-pottery.jpg',
    moment: 'Zero-experience wheel throwing, warm masala chai, and 8 new studio friends'
  }
];

const BOARD_TAGS = ['Going Solo', 'Carpool', 'Question'];

export const CommunityPage = ({ experiences = EXPERIENCES, onSelectExperience, showToast }) => {
  const { user } = useAuth();
  const [cityFilter, setCityFilter] = useState('All');
  const [activeClub, setActiveClub] = useState(null);

  // Followed clubs state (localStorage)
  const [followedClubIds, setFollowedClubIds] = useState(() => {
    if (typeof window === 'undefined') return ['club-bouldering', 'club-tabletop'];
    try {
      const saved = window.localStorage.getItem(FOLLOWED_CLUBS_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore storage errors
    }
    return ['club-bouldering', 'club-tabletop'];
  });

  // Club Solo-Buddy & Carpool Board posts (localStorage)
  const [boardPostsByClub, setBoardPostsByClub] = useState(() => {
    const initial = {};
    LOCAL_CLUBS.forEach((c) => {
      initial[c.id] = c.starterPosts;
    });
    if (typeof window === 'undefined') return initial;
    try {
      const saved = window.localStorage.getItem(CLUB_BOARD_KEY);
      if (saved) return { ...initial, ...JSON.parse(saved) };
    } catch {
      // ignore storage errors
    }
    return initial;
  });

  const [newPostTag, setNewPostTag] = useState('Going Solo');
  const [newPostText, setNewPostText] = useState('');

  // Interactive Polls state (localStorage)
  const [pollState, setPollState] = useState(() => {
    const fallback = { polls: DEFAULT_POLLS, userVotes: {} };
    if (typeof window === 'undefined') return fallback;
    try {
      const saved = window.localStorage.getItem(COMMUNITY_POLLS_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore storage errors
    }
    return fallback;
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(FOLLOWED_CLUBS_KEY, JSON.stringify(followedClubIds));
    } catch {
      // ignore
    }
  }, [followedClubIds]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(CLUB_BOARD_KEY, JSON.stringify(boardPostsByClub));
    } catch {
      // ignore
    }
  }, [boardPostsByClub]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(COMMUNITY_POLLS_KEY, JSON.stringify(pollState));
    } catch {
      // ignore
    }
  }, [pollState]);

  useEffect(() => {
    if (!activeClub) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKey = (e) => {
      if (e.key === 'Escape') setActiveClub(null);
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [activeClub]);

  const toggleFollowClub = (club) => {
    const isFollowing = followedClubIds.includes(club.id);
    setFollowedClubIds((prev) =>
      isFollowing ? prev.filter((id) => id !== club.id) : [...prev, club.id]
    );
    showToast?.(
      isFollowing
        ? `Unfollowed ${club.name}`
        : `Following ${club.name}`
    );
  };

  const handleVote = (pollId, optionId) => {
    setPollState((prev) => {
      const previousVote = prev.userVotes[pollId];
      if (previousVote === optionId) return prev;

      const updatedPolls = prev.polls.map((poll) => {
        if (poll.id !== pollId) return poll;
        return {
          ...poll,
          options: poll.options.map((opt) => {
            if (opt.id === optionId) return { ...opt, votes: opt.votes + 1 };
            if (opt.id === previousVote) return { ...opt, votes: Math.max(0, opt.votes - 1) };
            return opt;
          })
        };
      });

      return {
        polls: updatedPolls,
        userVotes: { ...prev.userVotes, [pollId]: optionId }
      };
    });
    showToast?.('Vote recorded for next weekend!');
  };

  const handlePostToBoard = (e) => {
    e.preventDefault();
    if (!activeClub || !newPostText.trim()) return;

    const nextPost = {
      id: `post-${Date.now()}`,
      author: user?.name || 'Parth Deshmukh',
      tag: newPostTag,
      text: newPostText.trim(),
      time: 'Just now'
    };

    setBoardPostsByClub((prev) => ({
      ...prev,
      [activeClub.id]: [nextPost, ...(prev[activeClub.id] || [])]
    }));
    setNewPostText('');
    showToast?.('Posted to club board');
  };

  const resolveExp = (expId) =>
    experiences.find((item) => item.id === expId) || experiences[0] || EXPERIENCES[0];

  const followedClubs = LOCAL_CLUBS.filter((club) => followedClubIds.includes(club.id));
  const visibleClubs = LOCAL_CLUBS.filter((club) =>
    cityFilter === 'All' ? true : club.city === cityFilter
  );

  const activeClubExp = activeClub ? resolveExp(activeClub.expId) : null;
  const activeClubNextSession = activeClubExp
    ? (activeClubExp.sessions || []).find((s) => s.status === 'OPEN' && s.availableSpots > 0) ||
      activeClubExp.sessions?.[0] ||
      null
    : null;

  return (
    <div className="w-full bg-[#FAF9F6]">
      {/* 1. SEAMLESS FULL-BLEED WARM-SAND HERO (Matches Home Page) */}
      <section className="w-full bg-[#F7E7C8] relative overflow-hidden border-b border-[#1A1816]/10">
        {/* Soft Tonal W Wave Graphic (#EED8B0) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 560 280"
          fill="none"
          className="pointer-events-none select-none absolute -right-10 -bottom-10 w-[340px] sm:w-[480px] h-auto text-[#EED8B0]"
        >
          <path
            d="M24 52C74 198 130 232 186 96C236 -20 294 220 350 108C402 10 464 204 532 68"
            stroke="currentColor"
            strokeWidth="56"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        <div className="relative z-10 w-full max-w-[1800px] mx-auto px-5 sm:px-8 lg:px-10 pt-10 pb-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            {/* Left (lg:col-span-7): Eyebrow + Oversized Display Headline */}
            <div className="lg:col-span-7 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.12em] uppercase text-[#5C564E]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#00A8C6] shrink-0" />
                <span>COMMUNITY · PUNE &amp; MUMBAI</span>
              </div>

              <h1 className="font-hero-display text-5xl sm:text-6xl font-extrabold tracking-[-0.03em] leading-[1.02] text-[#1A1816]">
                Find your weekend
                <br />
                regulars,{' '}
                <span className="text-[#00A8C6]">every week.</span>
              </h1>
            </div>

            {/* Right (lg:col-span-5): Subtitle + Clean White Pill City Filter */}
            <div className="lg:col-span-5 flex flex-col lg:items-end justify-end space-y-4">
              <p className="text-sm sm:text-base font-medium text-[#1A1816]/85 leading-relaxed max-w-md lg:text-right">
                Follow local circles for host notes, solo carpools, and Thursday route polls.
              </p>

              <div className="inline-flex items-center gap-1.5 bg-white rounded-full p-1.5 self-start lg:self-end shrink-0">
                {['All', 'Pune', 'Mumbai'].map((city) => {
                  const isActive = cityFilter === city;
                  return (
                    <button
                      key={city}
                      type="button"
                      onClick={() => setCityFilter(city)}
                      className={`px-4 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        isActive
                          ? 'bg-[#1A1816] text-white'
                          : 'text-[#5C564E] hover:text-[#1A1816] hover:bg-[#EFECE6]/70'
                      }`}
                    >
                      {city}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* MAIN CONTENT BODY */}
      <div className="w-full max-w-[1800px] mx-auto px-5 sm:px-8 lg:px-10 pt-10 pb-12 space-y-14">
        {/* 2. YOUR FOLLOWED CLUBS (2-Col Balanced Grid, Zero Truncation) */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 px-1">
            <div>
              <h2 className="font-hero-display text-xl sm:text-2xl font-extrabold text-[#1A1816]">
                Your Followed Clubs ({followedClubs.length})
              </h2>
              <p className="text-xs sm:text-sm text-[#5C564E]">
                Quick access to your active circles &amp; carpool boards
              </p>
            </div>
          </div>

          {followedClubs.length === 0 ? (
            <div className="bg-[#F7E7C8] rounded-[24px] px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-sm font-semibold text-[#1A1816]">
                You haven&apos;t joined a local circle yet — follow a club below to track host notes and carpools.
              </p>
              <span className="px-3.5 py-1.5 rounded-full bg-white text-xs font-bold text-[#1A1816] shrink-0 self-start sm:self-auto">
                0 Following
              </span>
            </div>
          ) : (
            <div className="bg-[#EFECE6]/70 rounded-[28px] p-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {followedClubs.map((club) => {
                  const boardCount = (boardPostsByClub[club.id] || []).length;
                  return (
                    <div
                      key={`followed-${club.id}`}
                      className="bg-white rounded-[22px] p-4 sm:p-5 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <img
                          src={club.image}
                          alt={club.name}
                          className="w-16 h-16 rounded-2xl object-cover shrink-0 bg-[#EFECE6]"
                        />
                        <div className="min-w-0 space-y-1">
                          <h3 className="font-display text-sm sm:text-base font-extrabold text-[#1A1816] leading-snug line-clamp-2">
                            {club.name}
                          </h3>
                          <div className="flex flex-wrap items-center gap-2 text-[11px]">
                            <span className="font-medium text-[#5C564E]">
                              {club.cadence.replace('Every ', '')}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-full bg-[#00A8C6]/12 text-[#007B91] text-[10px] font-bold">
                              {boardCount} {boardCount === 1 ? 'note' : 'notes'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setActiveClub(club)}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-xs font-bold whitespace-nowrap transition-colors cursor-pointer shrink-0"
                      >
                        <span>Open</span>
                        <ArrowRight className="w-3.5 h-3.5 text-[#F7E7C8]" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* 3. EXPLORE LOCAL CLUBS (EDITORIAL MAGAZINE CARDS) */}
        <section className="space-y-5">
          <div className="flex items-end justify-between gap-3 px-1">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5C564E] block">
                Discover Circles
              </span>
              <h2 className="font-hero-display text-2xl sm:text-3xl font-extrabold text-[#1A1816]">
                Explore Local Clubs<span className="text-[#00A8C6]">.</span>
              </h2>
            </div>
            <span className="text-xs font-semibold text-[#5C564E]">
              {visibleClubs.length} {visibleClubs.length === 1 ? 'club' : 'clubs'} in {cityFilter}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {visibleClubs.map((club) => {
              const isFollowing = followedClubIds.includes(club.id);
              const boardCount = (boardPostsByClub[club.id] || []).length;

              return (
                <div
                  key={club.id}
                  onClick={() => setActiveClub(club)}
                  className="bg-white rounded-[28px] overflow-hidden flex flex-col justify-between cursor-pointer group hover:-translate-y-0.5 transition-transform duration-200"
                >
                  <div>
                    <div className="relative h-60 w-full overflow-hidden bg-[#EFECE6]">
                      <img
                        src={club.image}
                        alt={club.name}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/15 to-transparent pointer-events-none" />
                      <div className="absolute bottom-3.5 left-4 right-4 flex flex-wrap items-center gap-2">
                        <span className="px-3 py-1 rounded-full bg-white text-[#1A1816] text-[11px] font-bold">
                          {club.city}
                        </span>
                        <span className="px-3 py-1 rounded-full bg-[#1A1816]/80 text-white text-[11px] font-semibold">
                          {club.cadence}
                        </span>
                        {club.clubTag && (
                          <span className="px-3 py-1 rounded-full bg-[#F7E7C8] text-[#1A1816] text-[11px] font-bold">
                            {club.clubTag}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="p-6 pb-4 space-y-2.5">
                      <div className="space-y-0.5">
                        <h3 className="font-display text-lg sm:text-xl font-extrabold text-[#1A1816] group-hover:text-[#00A8C6] transition-colors">
                          {club.name}
                        </h3>
                        <p className="text-xs font-semibold text-[#5C564E] flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-[#00A8C6] shrink-0" />
                          <span>Hosted by {club.host} · {club.neighborhood}</span>
                        </p>
                      </div>

                      <p className="text-xs sm:text-sm text-[#5C564E] leading-relaxed line-clamp-2">
                        {club.description}
                      </p>
                    </div>
                  </div>

                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="px-6 pb-5 pt-3 border-t border-[#EFECE6] flex flex-wrap items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => setActiveClub(club)}
                      className="inline-flex items-center gap-2 text-xs font-extrabold text-[#1A1816] hover:text-[#00A8C6] transition-colors cursor-pointer group/btn"
                    >
                      <span>Open Club Space</span>
                      <span className="px-2 py-0.5 rounded-full bg-[#EFECE6] text-[10px] font-bold text-[#5C564E]">
                        {boardCount} {boardCount === 1 ? 'note' : 'notes'}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover/btn:translate-x-0.5 transition-transform" />
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleFollowClub(club)}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                        isFollowing
                          ? 'bg-[#00A8C6] text-white'
                          : 'bg-[#EFECE6] hover:bg-[#F7E7C8] text-[#1A1816]'
                      }`}
                    >
                      {isFollowing ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Following</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          <span>Follow Club</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 4. BOLD BRAND-AQUA "VOTE NEXT WEEKEND'S DROP." SECTION */}
        <section className="bg-[#00A8C6] rounded-[32px] p-7 sm:p-10 relative overflow-hidden space-y-6">
          {/* Tonal Sculptural W Wave */}
          <svg
            aria-hidden="true"
            viewBox="0 0 600 280"
            fill="none"
            className="pointer-events-none select-none absolute -right-10 -bottom-10 w-[380px] sm:w-[540px] h-auto text-[#0090AA]"
          >
            <path
              d="M24 52C74 198 130 232 186 96C236 -20 294 220 350 108C402 10 464 204 532 68"
              stroke="currentColor"
              strokeWidth="58"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#F7E7C8]">
                <Sparkles className="w-3.5 h-3.5" />
                Shape Next Weekend
              </span>
              <h2 className="font-hero-display text-2xl sm:text-4xl font-extrabold text-white">
                Vote Next Weekend&apos;s Drop.
              </h2>
            </div>
            <span className="text-xs font-semibold text-white/90">
              Top-voted routes lock in every Thursday.
            </span>
          </div>

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-6">
            {pollState.polls.map((poll) => {
              const totalVotes = poll.options.reduce((sum, opt) => sum + opt.votes, 0);
              const selectedOptionId = pollState.userVotes[poll.id];

              return (
                <div key={poll.id} className="bg-white rounded-[24px] p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-3 py-1 rounded-full bg-[#F7E7C8] text-[10px] font-extrabold uppercase tracking-wider text-[#1A1816]">
                      {poll.city} Poll
                    </span>
                    <span className="text-[11px] font-semibold text-[#5C564E]">
                      {totalVotes} votes
                    </span>
                  </div>

                  <h3 className="font-display text-lg font-extrabold text-[#1A1816]">
                    {poll.question}
                  </h3>

                  <div className="space-y-2.5">
                    {poll.options.map((opt) => {
                      const pct = totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;
                      const isPicked = selectedOptionId === opt.id;

                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleVote(poll.id, opt.id)}
                          className={`relative w-full text-left rounded-2xl p-3.5 overflow-hidden transition-colors cursor-pointer ${
                            isPicked
                              ? 'bg-[#EFECE6]/90 ring-1 ring-[#00A8C6]'
                              : 'bg-[#EFECE6]/55 hover:bg-[#EFECE6]'
                          }`}
                        >
                          <div
                            className={`absolute inset-y-0 left-0 transition-all duration-300 ease-out ${
                              isPicked ? 'bg-[#00A8C6]/22' : 'bg-[#F7E7C8]/75'
                            }`}
                            style={{ width: `${pct}%` }}
                          />

                          <div className="relative z-10 flex items-center justify-between gap-3 text-xs sm:text-sm">
                            <span className="font-bold text-[#1A1816] flex items-center gap-2">
                              {isPicked && (
                                <span className="w-4 h-4 rounded-full bg-[#00A8C6] text-white inline-flex items-center justify-center shrink-0">
                                  <Check className="w-2.5 h-2.5 stroke-[3]" />
                                </span>
                              )}
                              <span>{opt.label}</span>
                            </span>

                            <span className="font-mono text-xs font-extrabold text-[#1A1816] shrink-0">
                              {pct}% <span className="text-[#5C564E] font-medium">({opt.votes})</span>
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 5. LAST WEEKEND IN PUNE & MUMBAI — EDITORIAL PHOTO WALL */}
        <section className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 px-1">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5C564E] block">
                Field Notes
              </span>
              <h2 className="font-hero-display text-2xl sm:text-3xl font-extrabold text-[#1A1816]">
                Last Weekend in Pune &amp; Mumbai<span className="text-[#00A8C6]">.</span>
              </h2>
            </div>
            <span className="text-xs font-semibold text-[#5C564E]">
              Candid moments from our local circles
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {DISPATCH_RECAPS.map((item) => {
              const club = LOCAL_CLUBS.find((c) => c.id === item.clubId) || LOCAL_CLUBS[0];
              return (
                <div key={item.id} className="space-y-3">
                  <div
                    onClick={() => setActiveClub(club)}
                    className="relative h-80 rounded-[28px] overflow-hidden group bg-[#1A1816] cursor-pointer"
                  >
                    <img
                      src={item.image}
                      alt={item.moment}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1A1816]/90 via-[#1A1816]/35 to-transparent"
                    />

                    <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-[#F7E7C8] text-[#1A1816] text-[10px] font-extrabold uppercase tracking-wider">
                      {item.dateLabel}
                    </span>

                    <p className="absolute bottom-5 left-5 right-5 text-sm sm:text-base font-bold text-white leading-snug">
                      &ldquo;{item.moment}&rdquo;
                    </p>
                  </div>

                  <div className="px-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#5C564E] truncate">
                      {club.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveClub(club)}
                      className="inline-flex items-center gap-1 text-xs font-extrabold text-[#00A8C6] hover:text-[#1A1816] transition-colors shrink-0 cursor-pointer"
                    >
                      <span>Join this club</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* CLUB SPACE SLIDE-OVER DRAWER (Portaled to body above sticky navbar) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {activeClub && (
              <>
                <motion.div
                  key="club-backdrop"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  onClick={() => setActiveClub(null)}
                  className="fixed inset-0 z-[100] bg-[#1A1816]/40 backdrop-blur-xs"
                />

                <motion.aside
                  key="club-drawer"
                  role="dialog"
                  aria-modal="true"
                  aria-label={activeClub.name}
                  initial={{ x: '100%' }}
                  animate={{ x: 0 }}
                  exit={{ x: '100%' }}
                  transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  className="fixed right-0 top-0 bottom-0 z-[100] w-full max-w-xl bg-[#FAF9F6] overflow-y-auto"
                >
                  {/* Sticky Drawer Header */}
                  <div className="sticky top-0 z-10 bg-[#FAF9F6]/95 backdrop-blur-sm px-6 py-4 border-b border-[#1A1816]/10 flex items-start justify-between gap-4">
                    <div className="space-y-0.5 min-w-0">
                      <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#00A8C6] block">
                        {activeClub.city.toUpperCase()} · {activeClub.cadence.toUpperCase()}
                      </span>
                      <h2 className="font-hero-display text-xl sm:text-2xl font-extrabold text-[#1A1816] truncate">
                        {activeClub.name}
                      </h2>
                      <p className="text-xs font-semibold text-[#5C564E] truncate">
                        Hosted by {activeClub.host} · {activeClub.neighborhood}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveClub(null)}
                      aria-label="Close club space"
                      className="w-9 h-9 rounded-full bg-[#EFECE6] hover:bg-[#E5DDD0] text-[#1A1816] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Drawer Body */}
                  <div className="p-5 sm:p-6 space-y-5">
                    {/* Cover Banner */}
                    <div className="relative h-40 rounded-[24px] overflow-hidden bg-[#EFECE6]">
                      <img
                        src={activeClub.image}
                        alt={activeClub.name}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute bottom-3 right-3">
                        <button
                          type="button"
                          onClick={() => toggleFollowClub(activeClub)}
                          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                            followedClubIds.includes(activeClub.id)
                              ? 'bg-[#00A8C6] text-white'
                              : 'bg-white text-[#1A1816]'
                          }`}
                        >
                          {followedClubIds.includes(activeClub.id) ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>Following</span>
                            </>
                          ) : (
                            <>
                              <Plus className="w-3.5 h-3.5" />
                              <span>Follow Club</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* 1. Host's Weekly Note */}
                    <div className="bg-[#F7E7C8] rounded-[24px] p-5 space-y-2">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#5C564E] block">
                        Host&apos;s Weekly Note · {activeClub.host}
                      </span>
                      <p className="text-sm font-semibold text-[#1A1816] leading-relaxed">
                        &ldquo;{activeClub.hostNote}&rdquo;
                      </p>
                    </div>

                    {/* 2. Solo-Buddy & Carpool Board */}
                    <div className="bg-white rounded-[24px] p-5 space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold uppercase tracking-wider text-[#1A1816] flex items-center gap-1.5">
                          <MessageSquare className="w-4 h-4 text-[#00A8C6]" />
                          Solo-Buddy &amp; Carpool Board
                        </span>
                        <span className="text-[11px] font-semibold text-[#5C564E]">
                          {(boardPostsByClub[activeClub.id] || []).length}{' '}
                          {(boardPostsByClub[activeClub.id] || []).length === 1 ? 'note' : 'notes'}
                        </span>
                      </div>

                      {/* Post Composer */}
                      <form onSubmit={handlePostToBoard} className="space-y-2.5">
                        <div className="flex flex-wrap gap-1.5">
                          {BOARD_TAGS.map((tag) => {
                            const isActive = newPostTag === tag;
                            return (
                              <button
                                key={tag}
                                type="button"
                                onClick={() => setNewPostTag(tag)}
                                className={`px-3 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
                                  isActive
                                    ? 'bg-[#1A1816] text-white'
                                    : 'bg-[#EFECE6] hover:bg-[#F7E7C8] text-[#1A1816]'
                                }`}
                              >
                                {tag}
                              </button>
                            );
                          })}
                        </div>

                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            placeholder={`Post a ${newPostTag.toLowerCase()} note...`}
                            value={newPostText}
                            onChange={(e) => setNewPostText(e.target.value)}
                            className="flex-1 px-4 py-2.5 rounded-full bg-[#EFECE6]/70 focus:bg-white border border-transparent focus:border-[#1A1816]/25 focus:outline-none text-xs sm:text-sm text-[#1A1816] font-medium"
                          />
                          <button
                            type="submit"
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#00A8C6] hover:bg-[#0092AD] text-white text-xs font-bold transition-colors cursor-pointer shrink-0"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>Post</span>
                          </button>
                        </div>
                      </form>

                      {/* Board Messages */}
                      <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                        {(boardPostsByClub[activeClub.id] || []).map((post) => (
                          <div key={post.id} className="rounded-2xl bg-[#FAF9F6] p-3.5 space-y-1">
                            <div className="flex items-center justify-between gap-2 text-[11px]">
                              <div className="flex items-center gap-2">
                                <span className="font-extrabold text-[#1A1816]">{post.author}</span>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    post.tag === 'Carpool'
                                      ? 'bg-[#F7E7C8] text-[#1A1816]'
                                      : post.tag === 'Going Solo'
                                        ? 'bg-[#00A8C6]/15 text-[#007B91]'
                                        : 'bg-[#EFECE6] text-[#5C564E]'
                                  }`}
                                >
                                  {post.tag}
                                </span>
                              </div>
                              <span className="text-[#5C564E]">{post.time}</span>
                            </div>
                            <p className="text-xs text-[#1A1816] leading-relaxed">{post.text}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* 3. Next Scheduled Drop */}
                    {activeClubExp && (
                      <div className="bg-[#EFECE6] rounded-[24px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1 min-w-0">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#5C564E] block">
                            Next Scheduled Drop
                          </span>
                          <p className="text-sm font-extrabold text-[#1A1816] truncate">
                            {activeClubExp.title}
                          </p>
                          <p className="text-xs font-medium text-[#5C564E] flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-[#00A8C6] shrink-0" />
                            <span>
                              {activeClubNextSession
                                ? `${activeClubNextSession.date} · ${activeClubNextSession.startTime}`
                                : activeClub.cadence}
                            </span>
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setActiveClub(null);
                            onSelectExperience?.(activeClubExp);
                          }}
                          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer shrink-0"
                        >
                          <span>Book Next Session</span>
                          <ArrowRight className="w-4 h-4 text-[#F7E7C8]" />
                        </button>
                      </div>
                    )}
                  </div>
                </motion.aside>
              </>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
};
