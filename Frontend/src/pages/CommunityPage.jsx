import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowRight, Check, Users, Sparkles, Search,
  Calendar, MessageSquare, Car, HelpCircle, Package
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { communityApi } from '../server';
import { isUuid, toBackendUuid, isNetworkOfflineError } from '../lib/backendSync';
import { EXPERIENCES } from '../data/mockData';

const mapClubFromBackend = (c) => ({
  id: c.clubId,
  slug: c.slug,
  experienceRef: c.experienceRef || null,
  name: c.name,
  host: c.hostName,
  cadence: c.cadence,
  city: c.city,
  neighborhood: c.neighborhood,
  clubTag: c.clubTag || 'Local circle',
  description: c.description,
  image: c.imageUrl || '/media/exp-trek.jpg',
  memberCount: c.memberCount || 0,
  postsCount: c.postsCount || 0,
  rsvpCount: c.rsvpCount || 0,
  pendingRequestsCount: c.pendingRequestsCount || 0,
  joinPolicy: c.joinPolicy || 'OPEN',
  membershipStatus: c.membershipStatus || (c.isJoined ? 'APPROVED' : 'NOT_JOINED'),
  isJoined: Boolean(c.isJoined),
  pullingUpInitials: Array.isArray(c.pullingUpInitials) ? c.pullingUpInitials : [],
  pullingUpNames: Array.isArray(c.pullingUpNames) ? c.pullingUpNames : []
});

const mapPollFromBackend = (poll) => ({
  id: poll.pollId,
  clubId: poll.clubId || null,
  city: poll.city,
  question: poll.question,
  createdByName: poll.createdByName || 'Verified Host',
  userVotedOptionId: poll.userVotedOptionId || null,
  options: (poll.options || []).map((o) => ({
    id: o.optionId,
    label: o.label,
    votes: o.votes || 0
  }))
});

const formatRelativeTime = (isoOrText) => {
  if (!isoOrText) return 'Recently';
  if (!String(isoOrText).includes('T')) return isoOrText;
  const diffMs = Date.now() - new Date(isoOrText).getTime();
  if (Number.isNaN(diffMs) || diffMs < 60000) return 'Just now';
  const mins = Math.floor(diffMs / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 20) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days <= 1) return 'Yesterday';
  return `${days}d ago`;
};

const getTagStyle = (tag) => {
  switch (tag) {
    case 'Carpool':
      return { bg: 'bg-[#F7E7C8] text-[#1A1816]', icon: Car };
    case 'Going Solo':
      return { bg: 'bg-[#00A8C6]/15 text-[#007B91]', icon: Users };
    case 'Gear Swap':
      return { bg: 'bg-[#EFECE6] text-[#1A1816]', icon: Package };
    default:
      return { bg: 'bg-[#EFECE6] text-[#5C564E]', icon: HelpCircle };
  }
};

const AvatarStack = ({ initials = [], total = 0 }) => {
  const shown = initials.slice(0, 4);
  if (shown.length === 0) return null;
  const palette = [
    'bg-[#1A1816] text-white',
    'bg-[#00A8C6] text-white',
    'bg-[#F7E7C8] text-[#1A1816]',
    'bg-[#EFECE6] text-[#1A1816]'
  ];
  const extra = Math.max(0, total - shown.length);

  return (
    <div className="flex items-center">
      <div className="flex -space-x-2">
        {shown.map((letter, idx) => (
          <span
            key={`${letter}-${idx}`}
            className={`w-6 h-6 rounded-full ring-2 ring-white text-[10px] font-extrabold inline-flex items-center justify-center ${
              palette[idx % palette.length]
            }`}
          >
            {String(letter).slice(0, 1).toUpperCase()}
          </span>
        ))}
      </div>
      {extra > 0 && (
        <span className="ml-1.5 text-[11px] font-bold text-[#5C564E]">+{extra}</span>
      )}
    </div>
  );
};

export const CommunityPage = ({ experiences = EXPERIENCES, onOpenClub, onOpenAuth, showToast }) => {
  const { user } = useAuth();
  const activeUserUuid = user ? toBackendUuid(user?.id, user?.role || 'USER') : null;

  const [cityFilter, setCityFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [clubs, setClubs] = useState([]);
  const [polls, setPolls] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);
  const [fieldNotes, setFieldNotes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setLoadError(false);

    communityApi
      .getHub({ userId: activeUserUuid })
      .then((hub) => {
        if (!active || !hub) return;
        setClubs(Array.isArray(hub.clubs) ? hub.clubs.map(mapClubFromBackend) : []);
        setPolls(Array.isArray(hub.polls) ? hub.polls.map(mapPollFromBackend) : []);
        setRecentActivity(Array.isArray(hub.recentActivity) ? hub.recentActivity : []);
        setFieldNotes(Array.isArray(hub.fieldNotes) ? hub.fieldNotes : []);
      })
      .catch(() => {
        if (!active) return;
        setLoadError(true);
      })
      .finally(() => {
        if (!active) return;
        setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeUserUuid]);

  const handleVote = async (pollId, optionId) => {
    if (!user || !activeUserUuid) {
      showToast?.('Sign in to cast your vote on this weekend\'s drop.');
      onOpenAuth?.({
        mode: 'signin',
        role: 'USER',
        notice: 'Sign in to vote on weekend polls and join local clubs.'
      });
      return;
    }
    if (!isUuid(pollId) || !isUuid(optionId)) return;

    const prevPolls = polls;
    setPolls((current) =>
      current.map((p) => {
        if (p.id !== pollId) return p;
        const oldPicked = p.userVotedOptionId;
        if (oldPicked === optionId) return p;
        return {
          ...p,
          userVotedOptionId: optionId,
          options: p.options.map((opt) => {
            if (opt.id === optionId) return { ...opt, votes: (opt.votes || 0) + 1 };
            if (opt.id === oldPicked) return { ...opt, votes: Math.max(0, (opt.votes || 0) - 1) };
            return opt;
          })
        };
      })
    );

    try {
      const updated = mapPollFromBackend(
        await communityApi.votePoll(pollId, { userId: activeUserUuid, optionId })
      );
      setPolls((current) => current.map((p) => (p.id === updated.id ? updated : p)));
      showToast?.('Vote recorded for next weekend!');
    } catch (err) {
      setPolls(prevPolls);
      if (!isNetworkOfflineError(err)) {
        showToast?.(err.message || 'Could not record vote.');
      }
    }
  };

  const getNextDropForClub = (club) => {
    const refLower = String(club.experienceRef || '').toLowerCase();
    const matchedExp =
      experiences.find(
        (exp) =>
          exp.id === club.experienceRef ||
          String(exp.title || '').toLowerCase() === refLower
      ) ||
      experiences.find((exp) => exp.location?.city?.toLowerCase() === club.city?.toLowerCase());

    const firstSession = matchedExp?.sessions?.[0];

    if (firstSession) {
      return {
        label: 'Next Drop',
        date: firstSession.date,
        time: firstSession.startTime,
        spotsLeft: typeof firstSession.availableSpots === 'number' ? firstSession.availableSpots : 4
      };
    }

    return {
      label: 'Next Drop',
      date: club.cadence.replace('Every ', ''),
      time: null,
      spotsLeft: null
    };
  };

  const approvedClubs = clubs.filter((c) => c.membershipStatus === 'APPROVED');

  const visibleClubs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return clubs.filter((club) => {
      const cityMatch = cityFilter === 'All' || club.city.toLowerCase() === cityFilter.toLowerCase();
      if (!cityMatch) return false;
      if (!q) return true;
      return [club.name, club.neighborhood, club.host, club.clubTag, club.description]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [clubs, cityFilter, searchQuery]);

  const visiblePolls = useMemo(
    () =>
      polls.filter((p) =>
        cityFilter === 'All' ? true : p.city.toLowerCase() === cityFilter.toLowerCase()
      ),
    [polls, cityFilter]
  );

  const visiblePulse = useMemo(
    () =>
      recentActivity.filter((item) =>
        cityFilter === 'All' ? true : String(item.city || '').toLowerCase() === cityFilter.toLowerCase()
      ),
    [recentActivity, cityFilter]
  );

  const visibleFieldNotes = useMemo(
    () =>
      fieldNotes.filter((item) =>
        cityFilter === 'All' ? true : String(item.city || '').toLowerCase() === cityFilter.toLowerCase()
      ),
    [fieldNotes, cityFilter]
  );

  const totalMembersCount = clubs.reduce((sum, c) => sum + (c.memberCount || 0), 0);
  const totalRsvpsCount = clubs.reduce((sum, c) => sum + (c.rsvpCount || 0), 0);

  return (
    <div className="w-full bg-[#FAF9F6]">
      {/* 1. SEAMLESS FULL-BLEED WARM-SAND HERO */}
      <section className="w-full bg-[#F7E7C8] relative overflow-hidden border-b border-[#1A1816]/10">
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

        <div className="relative z-10 w-full max-w-[1800px] mx-auto px-5 sm:px-8 lg:px-10 pt-10 pb-10 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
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

            <div className="lg:col-span-5 flex flex-col lg:items-end justify-end space-y-4">
              <p className="text-sm sm:text-base font-medium text-[#1A1816]/85 leading-relaxed max-w-md lg:text-right">
                Explore host-led local clubs, unlock members-only drops, coordinate carpools, and vote on Thursday routes.
              </p>

              <div className="inline-flex items-center gap-1.5 bg-white rounded-full p-1.5 self-start lg:self-end shrink-0">
                {['All', 'Pune', 'Mumbai'].map((city) => {
                  const isActive = cityFilter === city;
                  const count =
                    city === 'All'
                      ? clubs.length
                      : clubs.filter((c) => c.city.toLowerCase() === city.toLowerCase()).length;
                  return (
                    <button
                      key={city}
                      type="button"
                      onClick={() => setCityFilter(city)}
                      className={`px-4 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        isActive
                          ? 'bg-[#1A1816] text-white'
                          : 'text-[#5C564E] hover:text-[#1A1816]'
                      }`}
                    >
                      {city}{!isLoading && clubs.length > 0 ? ` (${count})` : ''}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-2">
            <div className="relative w-full md:max-w-md">
              <Search className="w-4 h-4 text-[#5C564E] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search clubs, neighborhoods, or hosts..."
                className="w-full pl-11 pr-4 py-3 rounded-full bg-white text-xs sm:text-sm font-medium text-[#1A1816] placeholder:text-[#5C564E]/75 focus:outline-none focus:ring-2 focus:ring-[#1A1816]/20"
              />
            </div>

            {isLoading ? (
              <div className="flex flex-wrap items-center gap-2">
                {[1, 2, 3, 4].map((i) => (
                  <span key={i} className="h-7 w-24 rounded-full bg-white/70 animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#1A1816]">
                <span className="px-3.5 py-1.5 rounded-full bg-white/85">
                  {clubs.length} Local Clubs
                </span>
                <span className="px-3.5 py-1.5 rounded-full bg-white/85">
                  {totalMembersCount} Regulars
                </span>
                <span className="px-3.5 py-1.5 rounded-full bg-white/85">
                  {totalRsvpsCount} Pulling Up This Weekend
                </span>
                {polls.length > 0 && (
                  <span className="px-3.5 py-1.5 rounded-full bg-white/85">
                    {polls.length} Live {polls.length === 1 ? 'Poll' : 'Polls'}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* MAIN CONTENT BODY */}
      <div className="w-full max-w-[1800px] mx-auto px-5 sm:px-8 lg:px-10 pt-10 pb-14 space-y-14">
        {loadError && !isLoading && clubs.length === 0 && (
          <div className="bg-[#F7E7C8] rounded-[28px] p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-hero-display text-xl font-extrabold text-[#1A1816]">
                Could not reach Community Service.
              </h2>
              <p className="text-sm text-[#5C564E]">
                Make sure the community service is running on port 9010, then retry.
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-3 rounded-full bg-[#1A1816] text-white text-xs font-bold cursor-pointer shrink-0"
            >
              Retry Load
            </button>
          </div>
        )}

        {/* 2. YOUR JOINED & PENDING CLUBS */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 px-1">
            <div>
              <h2 className="font-hero-display text-xl sm:text-2xl font-extrabold text-[#1A1816]">
                Your Clubs ({isLoading ? '–' : approvedClubs.length})
              </h2>
              <p className="text-xs sm:text-sm text-[#5C564E]">
                Jump straight into your dedicated club pages for drops, carpools &amp; check-ins
              </p>
            </div>
          </div>

          {isLoading ? (
            <div className="bg-[#EFECE6]/70 rounded-[28px] p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2].map((i) => (
                <div key={i} className="bg-white rounded-[22px] p-5 flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-[#EFECE6] animate-pulse shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-2/3 rounded-full bg-[#EFECE6] animate-pulse" />
                    <div className="h-3 w-1/2 rounded-full bg-[#EFECE6] animate-pulse" />
                  </div>
                </div>
              ))}
            </div>
          ) : approvedClubs.length === 0 ? (
            <div className="bg-[#F7E7C8] rounded-[24px] px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-sm font-semibold text-[#1A1816]">
                You haven&apos;t joined a local club yet — open any club below to join in one click.
              </p>
              <span className="px-3.5 py-1.5 rounded-full bg-white text-xs font-bold text-[#1A1816] shrink-0">
                0 Joined
              </span>
            </div>
          ) : (
            <div className="bg-[#EFECE6]/70 rounded-[28px] p-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {approvedClubs.map((club) => (
                  <div
                    key={`joined-${club.id}`}
                    onClick={() => onOpenClub?.(club)}
                    className="bg-white rounded-[22px] p-4 sm:p-5 flex items-center justify-between gap-4 cursor-pointer hover:bg-[#FAF9F6] transition-colors"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <img
                        src={club.image}
                        alt={club.name}
                        className="w-16 h-16 rounded-2xl object-cover shrink-0 bg-[#EFECE6]"
                      />
                      <div className="min-w-0 space-y-1.5">
                        <h3 className="font-display text-sm sm:text-base font-extrabold text-[#1A1816] leading-snug line-clamp-2">
                          {club.name}
                        </h3>
                        <div className="flex flex-wrap items-center gap-2 text-[11px]">
                          <span className="font-medium text-[#5C564E]">
                            {club.cadence.replace('Every ', '')}
                          </span>
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#00A8C6]/12 text-[#007B91] text-[10px] font-bold">
                            <Check className="w-3 h-3 stroke-[3]" />
                            <span>Member</span>
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-[#F7E7C8] text-[#1A1816] text-[10px] font-bold">
                            {club.memberCount} regulars
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenClub?.(club);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-xs font-bold whitespace-nowrap transition-colors cursor-pointer shrink-0"
                    >
                      <span>Open</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#F7E7C8]" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* 3. THIS WEEKEND'S PULSE (LIVE CARPOOLS, GEAR SHARES & SOLO CHECK-INS) */}
        {(isLoading || visiblePulse.length > 0) && (
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 px-1">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#00A8C6] block">
                  Live Across Circles
                </span>
                <h2 className="font-hero-display text-xl sm:text-2xl font-extrabold text-[#1A1816]">
                  This Weekend&apos;s Pulse<span className="text-[#00A8C6]">.</span>
                </h2>
              </div>
              <span className="text-xs font-semibold text-[#5C564E]">
                Carpool seats, gear swaps &amp; solo check-ins from the boards
              </span>
            </div>

            {isLoading ? (
              <div className="flex gap-4 overflow-hidden">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="min-w-[300px] flex-1 bg-white rounded-[24px] p-5 h-36 animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="flex gap-4 overflow-x-auto pb-2 -mx-1 px-1 snap-x snap-mandatory">
                {visiblePulse.map((item) => {
                  const tagMeta = getTagStyle(item.tag);
                  const TagIcon = tagMeta.icon;
                  return (
                    <button
                      key={item.postId}
                      type="button"
                      onClick={() => onOpenClub?.(item.clubSlug)}
                      className="snap-start text-left min-w-[290px] sm:min-w-[320px] max-w-[360px] flex-1 bg-white rounded-[24px] p-5 flex flex-col justify-between gap-3.5 hover:bg-[#F7E7C8]/35 transition-colors cursor-pointer shrink-0 group"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-extrabold ${tagMeta.bg}`}>
                            <TagIcon className="w-3 h-3" />
                            <span>{item.tag}</span>
                          </span>
                          <span className="text-[11px] font-medium text-[#5C564E]">
                            {formatRelativeTime(item.createdAt)}
                          </span>
                        </div>

                        <p className="text-xs sm:text-sm font-medium text-[#1A1816] leading-relaxed line-clamp-2">
                          &ldquo;{item.content}&rdquo;
                        </p>
                      </div>

                      <div className="pt-2.5 border-t border-[#EFECE6] flex items-center justify-between gap-2 text-[11px]">
                        <div className="min-w-0">
                          <span className="font-extrabold text-[#1A1816] block truncate">
                            {item.authorName}
                          </span>
                          <span className="text-[#5C564E] truncate block">
                            {item.clubName}
                          </span>
                        </div>
                        <span className="inline-flex items-center gap-1 text-[#00A8C6] font-extrabold shrink-0 group-hover:translate-x-0.5 transition-transform">
                          <span>Board</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* 4. EXPLORE LOCAL CLUBS */}
        <section className="space-y-5">
          <div className="flex items-end justify-between gap-3 px-1">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5C564E] block">
                Discover Clubs
              </span>
              <h2 className="font-hero-display text-2xl sm:text-3xl font-extrabold text-[#1A1816]">
                Explore Local Clubs<span className="text-[#00A8C6]">.</span>
              </h2>
            </div>
            {!isLoading && (
              <span className="text-xs font-semibold text-[#5C564E]">
                {visibleClubs.length} {visibleClubs.length === 1 ? 'club' : 'clubs'} in {cityFilter}
              </span>
            )}
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="bg-white rounded-[28px] overflow-hidden">
                  <div className="h-60 bg-[#EFECE6] animate-pulse" />
                  <div className="p-6 space-y-3">
                    <div className="h-5 w-2/3 rounded-full bg-[#EFECE6] animate-pulse" />
                    <div className="h-3.5 w-1/2 rounded-full bg-[#EFECE6] animate-pulse" />
                    <div className="h-11 rounded-2xl bg-[#EFECE6]/70 animate-pulse" />
                  </div>
                </div>
              ))}
            </div>
          ) : loadError && clubs.length === 0 ? (
            <div className="bg-white rounded-[28px] p-8 text-center text-sm text-[#5C564E]">
              Waiting for Community Service on port 9010.
            </div>
          ) : visibleClubs.length === 0 ? (
            <div className="bg-white rounded-[28px] p-10 text-center space-y-4">
              <p className="text-sm text-[#5C564E]">
                No clubs match &ldquo;{searchQuery}&rdquo; in {cityFilter}.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCityFilter('All');
                }}
                className="px-5 py-2.5 rounded-full bg-[#1A1816] text-white text-xs font-bold cursor-pointer"
              >
                Show All Clubs
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {visibleClubs.map((club) => {
                const status = club.membershipStatus || 'NOT_JOINED';
                const nextDrop = getNextDropForClub(club);

                return (
                  <div
                    key={club.id}
                    onClick={() => onOpenClub?.(club)}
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
                        <div className="absolute top-3.5 left-3.5 flex flex-wrap gap-2">
                          <span className="px-3 py-1 rounded-full bg-white text-[#1A1816] text-[10px] font-extrabold uppercase tracking-wider inline-flex items-center gap-1">
                            <span>Open Join</span>
                          </span>
                        </div>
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

                      <div className="p-6 pb-4 space-y-3.5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-0.5 min-w-0">
                            <h3 className="font-display text-lg sm:text-xl font-extrabold text-[#1A1816] group-hover:text-[#00A8C6] transition-colors">
                              {club.name}
                            </h3>
                            <p className="text-xs font-semibold text-[#5C564E] flex items-center gap-1.5">
                              <Users className="w-3.5 h-3.5 text-[#00A8C6] shrink-0" />
                              <span className="truncate">
                                Hosted by {club.host} · {club.neighborhood}
                              </span>
                            </p>
                          </div>
                          <span className="px-2.5 py-1 rounded-full bg-[#EFECE6] text-[11px] font-bold text-[#1A1816] shrink-0">
                            {club.memberCount} regulars
                          </span>
                        </div>

                        <p className="text-xs sm:text-sm text-[#5C564E] leading-relaxed line-clamp-2">
                          {club.description}
                        </p>

                        {/* Next Drop Strip */}
                        <div className="rounded-2xl px-4 py-2.5 flex items-center justify-between gap-3 text-xs bg-[#FAF9F6]">
                          <div className="flex items-center gap-2 min-w-0">
                            <Calendar className="w-3.5 h-3.5 text-[#00A8C6] shrink-0" />
                            <span className="font-extrabold text-[#1A1816] shrink-0">
                              {nextDrop.label}:
                            </span>
                            <span className="font-medium text-[#5C564E] truncate">
                              {nextDrop.date}
                              {nextDrop.time ? ` · ${nextDrop.time}` : ''}
                            </span>
                          </div>
                          {nextDrop.spotsLeft !== null && (
                            <span className="px-2.5 py-0.5 rounded-full bg-white text-[10px] font-bold text-[#1A1816] shrink-0">
                              {nextDrop.spotsLeft} left
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="px-6 pb-5 pt-3 border-t border-[#EFECE6] flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <AvatarStack
                          initials={club.pullingUpInitials}
                          total={club.rsvpCount || club.memberCount}
                        />
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#5C564E]">
                          <MessageSquare className="w-3.5 h-3.5 text-[#00A8C6]" />
                          <span>
                            {club.postsCount} {club.postsCount === 1 ? 'note' : 'notes'}
                          </span>
                        </span>
                      </div>

                      {status === 'APPROVED' ? (
                        <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#00A8C6] text-white text-xs font-bold">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                          <span>Member</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F7E7C8] text-[#1A1816] text-xs font-bold">
                          <span>Join Club</span>
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 5. BOLD BRAND-AQUA "VOTE NEXT WEEKEND'S DROP." SECTION (Hidden if no polls loaded) */}
        {(isLoading || visiblePolls.length > 0) && (
          <section className="bg-[#00A8C6] rounded-[32px] p-7 sm:p-10 relative overflow-hidden space-y-6">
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

            <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#F7E7C8]">
                  <Sparkles className="w-3.5 h-3.5" />
                  Shape Next Weekend
                </span>
                <h2 className="font-hero-display text-2xl sm:text-4xl font-extrabold text-white">
                  Vote Next Weekend&apos;s Drop.
                </h2>
                <p className="text-xs sm:text-sm text-white/85">
                  Host-curated routes — top-voted picks lock in every Thursday.
                </p>
              </div>

              <span className="self-start sm:self-auto px-4 py-2 rounded-full bg-white/15 text-white text-xs font-bold shrink-0">
                {user ? 'Signed in · 1 vote per poll' : 'Sign in to vote · Results live'}
              </span>
            </div>

            {isLoading ? (
              <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-6">
                {[1, 2].map((i) => (
                  <div key={i} className="bg-white/95 rounded-[24px] p-6 h-56 animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-6">
                {visiblePolls.map((poll) => {
                  const totalVotes = poll.options.reduce((sum, opt) => sum + opt.votes, 0);
                  const selectedOptionId = poll.userVotedOptionId;

                  return (
                    <div key={poll.id} className="bg-white rounded-[24px] p-6 space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="px-3 py-1 rounded-full bg-[#F7E7C8] text-[10px] font-extrabold uppercase tracking-wider text-[#1A1816]">
                            {poll.city} Poll
                          </span>
                          {poll.clubId && (
                            <span className="px-2.5 py-0.5 rounded-full bg-[#00A8C6]/15 text-[#007B91] text-[10px] font-bold">
                              Club Exclusive
                            </span>
                          )}
                          {selectedOptionId && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#1A1816] text-white text-[10px] font-bold">
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                              <span>Voted</span>
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] font-semibold text-[#5C564E]">
                          {totalVotes} {totalVotes === 1 ? 'vote' : 'votes'}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <h3 className="font-display text-lg font-extrabold text-[#1A1816]">
                          {poll.question}
                        </h3>
                        <p className="text-[11px] font-medium text-[#5C564E]">
                          Curated by {poll.createdByName} · Locks Thu 8 PM · Click to {selectedOptionId ? 'change' : 'cast'} vote
                        </p>
                      </div>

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
                                  {pct}%{' '}
                                  <span className="text-[#5C564E] font-medium">({opt.votes})</span>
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
            )}
          </section>
        )}

        {/* 6. LAST WEEKEND IN PUNE & MUMBAI — FIELD NOTES WALL */}
        {(isLoading || visibleFieldNotes.length > 0) && (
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

            {isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-80 rounded-[28px] bg-[#EFECE6] animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {visibleFieldNotes.map((item) => {
                  const matchedClub = clubs.find(
                    (c) => c.slug === item.clubSlug || c.id === item.clubSlug
                  );
                  const targetSlug = matchedClub?.slug || item.clubSlug;
                  const displayClubName = matchedClub?.name || item.clubName;

                  return (
                    <div key={item.id} className="space-y-3">
                      <div
                        onClick={() => targetSlug && onOpenClub?.(targetSlug)}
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

                        <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2">
                          <span className="px-3 py-1 rounded-full bg-[#F7E7C8] text-[#1A1816] text-[10px] font-extrabold uppercase tracking-wider">
                            {item.dateLabel}
                          </span>
                          {item.attendeeCount && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/90 text-[#1A1816] text-[10px] font-bold">
                              <Users className="w-3 h-3 text-[#00A8C6]" />
                              <span>{item.attendeeCount} went</span>
                            </span>
                          )}
                        </div>

                        <p className="absolute bottom-5 left-5 right-5 text-sm sm:text-base font-bold text-white leading-snug">
                          &ldquo;{item.moment}&rdquo;
                        </p>
                      </div>

                      <div className="px-2 flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#5C564E] truncate">
                          {displayClubName}
                        </span>
                        <button
                          type="button"
                          onClick={() => targetSlug && onOpenClub?.(targetSlug)}
                          className="inline-flex items-center gap-1 text-xs font-extrabold text-[#00A8C6] hover:text-[#1A1816] transition-colors shrink-0 cursor-pointer"
                        >
                          <span>Visit club</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
};
