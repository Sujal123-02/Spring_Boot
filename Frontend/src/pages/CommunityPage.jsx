import React, { useState, useEffect } from 'react';
import { Calendar, Clock, MapPin, ArrowRight, Check, Plus, Users } from 'lucide-react';
import { EXPERIENCES } from '../data/mockData';

const FOLLOWED_CLUBS_KEY = 'weekend_followed_clubs';

const LOCAL_CLUBS = [
  {
    id: 'club-bouldering',
    expId: 'exp-1',
    name: 'ARAI Dawn Bouldering Collective',
    host: 'Anand Kulkarni',
    cadence: 'Every Saturday · 6:30 AM',
    city: 'Pune',
    neighborhood: 'ARAI Hills Trailhead',
    description: 'First-light volcanic rock climbs followed by hand-ground Araku pour-overs under the banyan grove.',
    image: '/media/exp-trek.jpg'
  },
  {
    id: 'club-tabletop',
    expId: 'exp-bg',
    name: 'Koregaon Park Tabletop Society',
    host: 'Rishi & Tanya',
    cadence: 'Every Saturday · 6:00 PM',
    city: 'Pune',
    neighborhood: 'Lane 6, Koregaon Park',
    description: 'Strategy & social deduction tables with 5-minute rule coaching and cold brew pairings. 70% join solo.',
    image: '/media/exp-boardgames.jpg'
  },
  {
    id: 'club-clay-coffee',
    expId: 'exp-3',
    name: 'Pune Pour-Over & Clay Club',
    host: 'Tanvi Deshpande',
    cadence: 'Every Sunday · 10:30 AM',
    city: 'Pune',
    neighborhood: 'Aundh Ceramic Studio',
    description: 'Unhurried wheel-throwing mornings paired with warm masala chai and acoustic studio playlists.',
    image: '/media/exp-pottery.jpg'
  },
  {
    id: 'club-heritage',
    expId: 'exp-6',
    name: 'Old Pune Heritage Walkers',
    host: 'Meera & Dev',
    cadence: 'Every Saturday · 7:30 AM',
    city: 'Pune',
    neighborhood: 'Kasba Peth & Shaniwar Wada',
    description: 'Early morning architectural alleys, wada courtyards, and specialty roast flights before traffic wakes.',
    image: '/media/exp-coffee-walk.jpg'
  },
  {
    id: 'club-photowalk',
    expId: 'exp-2',
    name: 'Golden Hour Street & Birding Circle',
    host: 'Vikram & Sana',
    cadence: 'Every Sunday · 6:15 AM',
    city: 'Mumbai',
    neighborhood: 'Pali Hill & Carter Promenade',
    description: 'Framing early-morning street life and coastal light across analog, mirrorless, and phone cameras.',
    image: '/media/exp-photowalk.jpg'
  },
  {
    id: 'club-racquet',
    expId: 'exp-5',
    name: 'Baner Sunset Racquet Social',
    host: 'Kabir Mehta',
    cadence: 'Every Saturday · 5:00 PM',
    city: 'Pune',
    neighborhood: 'Baner Pickleball Courts',
    description: 'Friendly rotating doubles rallies for beginners and intermediates followed by iced electrolytes.',
    image: '/media/exp-turf-sports.jpg'
  }
];

export const CommunityPage = ({ experiences = EXPERIENCES, onSelectExperience, showToast }) => {
  const [cityFilter, setCityFilter] = useState('All');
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

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(FOLLOWED_CLUBS_KEY, JSON.stringify(followedClubIds));
    } catch {
      // ignore storage errors
    }
  }, [followedClubIds]);

  const toggleFollowClub = (club) => {
    const isFollowing = followedClubIds.includes(club.id);
    setFollowedClubIds((prev) =>
      isFollowing ? prev.filter((id) => id !== club.id) : [...prev, club.id]
    );
    showToast?.(
      isFollowing
        ? `Unfollowed ${club.name}`
        : `Following ${club.name} — new weekend drops highlighted!`
    );
  };

  const resolveExp = (expId) =>
    experiences.find((item) => item.id === expId) || experiences[0] || EXPERIENCES[0];

  const visibleClubs = LOCAL_CLUBS.filter((club) =>
    cityFilter === 'All' ? true : club.city === cityFilter
  );

  // Upcoming open drops linked directly to clubs
  const communityDrops = visibleClubs
    .map((club) => {
      const exp = resolveExp(club.expId);
      const nextSession =
        (exp.sessions || []).find((s) => s.status === 'OPEN' && s.availableSpots > 0) ||
        exp.sessions?.[0] ||
        null;
      return { club, exp, nextSession };
    })
    .filter((item) => item.exp);

  return (
    <div className="w-full max-w-[1800px] mx-auto px-5 sm:px-8 lg:px-10 py-6 sm:py-8 space-y-8">
      {/* Compact Warm-Sand Header */}
      <div className="bg-[#F7E7C8] rounded-[28px] px-7 py-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5C564E] block">
            COMMUNITY · PUNE &amp; MUMBAI
          </span>
          <h1 className="font-hero-display text-3xl sm:text-5xl font-extrabold text-[#1A1816]">
            Find your weekend regulars<span className="text-[#00A8C6]">.</span>
          </h1>
          <p className="text-xs sm:text-sm text-[#5C564E] max-w-xl">
            Follow small recurring local clubs across coffee walks, bouldering, pottery, and tabletop nights.
          </p>
        </div>

        {/* City Filter Pills */}
        <div className="inline-flex items-center gap-1.5 bg-white/80 rounded-full p-1.5 self-start md:self-auto shrink-0">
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

      {/* Featured Local Clubs Grid (2-col borderless bg-white rounded-[28px]) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {visibleClubs.map((club) => {
          const exp = resolveExp(club.expId);
          const isFollowing = followedClubIds.includes(club.id);

          return (
            <div
              key={club.id}
              className="bg-white rounded-[28px] p-4 sm:p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-4">
                <div className="relative aspect-[16/9] rounded-[22px] overflow-hidden bg-[#EFECE6]">
                  <img
                    src={club.image}
                    alt={club.name}
                    className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent pointer-events-none" />
                  <div className="absolute top-3 left-3 flex flex-wrap items-center gap-2">
                    <span className="px-3 py-1 rounded-full bg-white text-[#1A1816] text-[11px] font-bold">
                      {club.city}
                    </span>
                    <span className="px-3 py-1 rounded-full bg-[#1A1816]/80 text-white text-[11px] font-semibold">
                      {club.cadence}
                    </span>
                  </div>
                </div>

                <div className="px-1 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-0.5">
                      <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#1A1816]">
                        {club.name}
                      </h2>
                      <p className="text-xs font-semibold text-[#5C564E] flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-[#00A8C6] shrink-0" />
                        <span>Hosted by {club.host} · {club.neighborhood}</span>
                      </p>
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-[#5C564E] leading-relaxed">
                    {club.description}
                  </p>
                </div>
              </div>

              <div className="px-1 pt-3 border-t border-[#EFECE6] flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onSelectExperience?.(exp)}
                  className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#1A1816] hover:text-[#00A8C6] transition-colors cursor-pointer group"
                >
                  <span>Next Upcoming Session</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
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

      {/* Upcoming Community Drops Strip */}
      <div className="bg-[#EFECE6]/75 rounded-[28px] p-5 sm:p-7 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#5C564E] block">
              Open This Weekend
            </span>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#1A1816]">
              Upcoming Community Drops
            </h2>
          </div>
          <span className="text-xs font-semibold text-[#5C564E]">
            {followedClubIds.length} clubs followed
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {communityDrops.map(({ club, exp, nextSession }) => (
            <button
              key={`drop-${club.id}`}
              type="button"
              onClick={() => onSelectExperience?.(exp)}
              className="bg-white hover:bg-[#FAF9F6] rounded-[22px] p-4 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={club.image}
                  alt={exp.title}
                  className="w-12 h-12 rounded-xl object-cover shrink-0 bg-[#EFECE6]"
                />
                <div className="min-w-0 space-y-0.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#00A8C6] block truncate">
                    {club.name}
                  </span>
                  <span className="text-xs sm:text-sm font-extrabold text-[#1A1816] block truncate">
                    {exp.title}
                  </span>
                  <div className="flex items-center gap-2 text-[11px] text-[#5C564E] font-medium">
                    <span className="inline-flex items-center gap-1 truncate">
                      <Calendar className="w-3 h-3 shrink-0" />
                      {nextSession?.date || 'This Saturday'}
                    </span>
                    {nextSession?.availableSpots > 0 && (
                      <span className="text-[#1A1816] font-bold shrink-0">
                        · {nextSession.availableSpots} left
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <span className="w-8 h-8 rounded-full bg-[#EFECE6] group-hover:bg-[#1A1816] group-hover:text-white text-[#1A1816] flex items-center justify-center shrink-0 transition-colors">
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
