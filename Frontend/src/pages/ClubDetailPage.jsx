import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft, ArrowRight, Calendar, Clock, MapPin, Users,
  Check, Plus, Lock, ShieldCheck, MessageSquare, Send,
  Heart, MessageCircle, Trash2, Edit3, X, Sparkles, LogOut,
  Compass, Coffee, Camera, Star, Upload, Flame, UserPlus
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { ContinuousTabs } from '../components/watermelon/ContinuousTabs';
import { useAuth } from '../context/AuthContext';
import { communityApi } from '../server';
import { toBackendUuid, isNetworkOfflineError } from '../lib/backendSync';
import { EXPERIENCES } from '../data/mockData';

const BOARD_TAGS = ['Going Solo', 'Carpool', 'Question', 'Gear Swap'];
const MOMENTS_STORAGE_PREFIX = 'weekend_club_moments_v1_';

const CLUB_QUICK_PROMPTS = {
  'club-racquet': [
    { tag: 'Carpool', label: 'Offering 2 seats from Wakad', text: 'Driving from Wakad at 4:35 PM — happy to pick up 2 folks along Baner Rd.' },
    { tag: 'Gear Swap', label: 'Borrow a spare paddle', text: 'Anyone have an extra carbon paddle I could test during warm-up?' },
    { tag: 'Going Solo', label: 'First-timer joining solo', text: 'Trying pickleball for the first time this Saturday — excited for rotating doubles!' },
    { tag: 'Question', label: 'Parking & water note', text: 'Is there shaded parking right outside the Baner courts?' }
  ],
  'club-bouldering': [
    { tag: 'Carpool', label: 'Offering 2 seats from Kothrud', text: 'Leaving Karve Statue at 6:05 AM — 2 seats open with crash-pad space.' },
    { tag: 'Question', label: 'Shoe recommendation', text: 'Do trail runners work well on the basalt traverses for first-timers?' },
    { tag: 'Going Solo', label: 'Joining solo at sunrise', text: 'Pulling up solo this Saturday! Down to grab Chemex right after.' },
    { tag: 'Gear Swap', label: 'Spare chalk bag to lend', text: 'Bringing an extra chalk bag and brush if anyone needs one.' }
  ],
  default: [
    { tag: 'Carpool', label: 'Offering 2 seats from nearby', text: 'Driving over 25 mins before start — reply if you want to split the ride!' },
    { tag: 'Question', label: 'First-timer question', text: 'Joining for the first time this weekend — anything specific I should bring or wear?' },
    { tag: 'Going Solo', label: 'Joining solo this weekend', text: 'Pulling up solo this weekend! Would love to say hi before we start.' },
    { tag: 'Gear Swap', label: 'Spare gear to lend', text: 'Have an extra piece of gear if anyone needs to borrow one for the session.' }
  ]
};

const CLUB_FIELD_NOTES = {
  'club-racquet': [
    { id: 'fn-r1', date: 'SAT 15 NOV', attendees: 16, by: 'Shot by Arjun N.', image: '/media/racquet-rally.jpg', caption: 'Golden-hour rotating doubles — three courts buzzing nonstop with zero ego on the net.' },
    { id: 'fn-r2', date: 'SAT 15 NOV', attendees: 16, by: 'Shot by Priya S.', image: '/media/racquet-drinks.jpg', caption: 'Courtside iced citrus electrolytes and post-match laughs after our longest tie-break.' },
    { id: 'fn-r3', date: 'SAT 08 NOV', attendees: 14, by: 'Shot by Kabir M.', image: '/media/racquet-warmup.jpg', caption: 'Fresh carbon paddles and yellow balls lined up right as the Baner shadows stretched long.' },
    { id: 'fn-r4', date: 'SAT 08 NOV', attendees: 14, by: 'Shot by Varun D.', image: '/media/exp-turf-sports.jpg', caption: 'Weekend mixed-level rally squad rotating partners every 15 minutes so nobody sits out.' },
    { id: 'fn-r5', date: 'SAT 01 NOV', attendees: 12, by: 'Shot by Sneha K.', image: '/media/racquet-rally.jpg', caption: 'Third-shot drop clinic turned four first-timers into kitchen-line regulars by round three.' },
    { id: 'fn-r6', date: 'SAT 01 NOV', attendees: 12, by: 'Shot by Karan J.', image: '/media/racquet-drinks.jpg', caption: 'Stay-back crew cooling down with lime tonic as the floodlights blinked on over Court 2.' }
  ],
  'club-bouldering': [
    { id: 'fn-b1', date: 'SUN 16 NOV', attendees: 12, by: 'Shot by Anand K.', image: '/media/bouldering-chalk.jpg', caption: 'Chalk-dusted hands locking onto cool basalt holds just as sunrise hit ARAI ridge.' },
    { id: 'fn-b2', date: 'SUN 16 NOV', attendees: 12, by: 'Shot by Rohan S.', image: '/media/exp-trek.jpg', caption: 'First-light ridge traverse before the 7 AM city wake-up — pure calm above Kothrud.' },
    { id: 'fn-b3', date: 'SAT 08 NOV', attendees: 10, by: 'Shot by Sanya D.', image: '/media/bouldering-chemex.jpg', caption: 'Hand-ground Araku Chemex poured warm on the basalt ledge after sending V2.' },
    { id: 'fn-b4', date: 'SAT 08 NOV', attendees: 10, by: 'Shot by Vikrant G.', image: '/media/bouldering-chalk.jpg', caption: 'Early-morning friction test on the shaded slab line — grippy basalt after dew cleared.' },
    { id: 'fn-b5', date: 'SAT 01 NOV', attendees: 11, by: 'Shot by Tanaya B.', image: '/media/exp-trek.jpg', caption: 'Nine solo first-timers spotting each other like old friends on the warm-up traverse.' },
    { id: 'fn-b6', date: 'SAT 01 NOV', attendees: 11, by: 'Shot by Omkar K.', image: '/media/host-community.jpg', caption: 'Trailhead debrief and mobility stretch overlooking Pune before heading down for breakfast.' }
  ],
  'club-tabletop': [
    { id: 'fn-t1', date: 'SAT 15 NOV', attendees: 14, by: 'Shot by Rishi & Tanya', image: '/media/exp-boardgames.jpg', caption: 'Eleven solo joiners turned into a three-hour Catan & Secret Hitler rematch at Lane 6.' },
    { id: 'fn-t2', date: 'SAT 15 NOV', attendees: 14, by: 'Shot by Aryan M.', image: '/media/hero-poster.jpg', caption: 'Iced pour-overs and hazelnut gelato break right between round two and the finale.' },
    { id: 'fn-t3', date: 'SAT 08 NOV', attendees: 12, by: 'Shot by Neha K.', image: '/media/exp-boardgames.jpg', caption: 'Five-minute rule teach turned total beginners into Cascadia table champions.' },
    { id: 'fn-t4', date: 'SAT 08 NOV', attendees: 12, by: 'Shot by Rhea K.', image: '/media/host-community.jpg', caption: 'Three sunlit tables running side-by-side — zero screens for three straight hours.' },
    { id: 'fn-t5', date: 'SAT 01 NOV', attendees: 10, by: 'Shot by Siddharth P.', image: '/media/hero-poster.jpg', caption: 'Warm afternoon light hitting Dice & Drip before the evening strategy crowd packed in.' },
    { id: 'fn-t6', date: 'SAT 01 NOV', attendees: 10, by: 'Shot by Kritika S.', image: '/media/exp-coffee-walk.jpg', caption: 'Post-game espresso tonic debate over who actually played the best bluff of the night.' }
  ],
  'club-clay-coffee': [
    { id: 'fn-c1', date: 'SUN 16 NOV', attendees: 8, by: 'Shot by Tanvi D.', image: '/media/exp-pottery.jpg', caption: 'Zero-experience wheel throwing, earthy terracotta slip, and eight new Sunday friends.' },
    { id: 'fn-c2', date: 'SUN 16 NOV', attendees: 8, by: 'Shot by Kavya R.', image: '/media/host-community.jpg', caption: 'Acoustic studio playlists and fresh handmade espresso tumblers cooling on the rack.' },
    { id: 'fn-c3', date: 'SUN 09 NOV', attendees: 9, by: 'Shot by Shruti S.', image: '/media/exp-coffee-walk.jpg', caption: 'Post-kiln glaze pickup morning paired with hot masala chai in the courtyard.' },
    { id: 'fn-c4', date: 'SUN 09 NOV', attendees: 9, by: 'Shot by Rutuja P.', image: '/media/exp-pottery.jpg', caption: 'Learning to center clay without rushing — slow craft resets the whole week.' },
    { id: 'fn-c5', date: 'SUN 02 NOV', attendees: 8, by: 'Shot by Pooja N.', image: '/media/hero-poster.jpg', caption: 'Mid-morning chai break comparing lopsided bowls and laughing over glaze picks.' },
    { id: 'fn-c6', date: 'SUN 02 NOV', attendees: 8, by: 'Shot by Kunal J.', image: '/media/exp-pottery.jpg', caption: 'Fresh pinch pots lined up to dry in the Aundh courtyard sunlight.' }
  ],
  'club-photowalk': [
    { id: 'fn-p1', date: 'SUN 16 NOV', attendees: 11, by: 'Shot by Vikram & Sana', image: '/media/exp-photowalk.jpg', caption: 'Carter Road coastal mist at 6:35 AM framed across 35mm film, mirrorless, and phones.' },
    { id: 'fn-p2', date: 'SUN 16 NOV', attendees: 11, by: 'Shot by Zoya A.', image: '/media/exp-coffee-walk.jpg', caption: 'Shaded Pali Hill filter-coffee stop reviewing favorite morning frames side by side.' },
    { id: 'fn-p3', date: 'SUN 09 NOV', attendees: 10, by: 'Shot by Aarav K.', image: '/media/heritage-wada.jpg', caption: 'Chasing diagonal morning shadows through quiet old bungalows before traffic woke.' },
    { id: 'fn-p4', date: 'SUN 09 NOV', attendees: 10, by: 'Shot by Tara S.', image: '/media/exp-photowalk.jpg', caption: 'Zero gear gatekeeping — our favorite frame of the walk came straight off an iPhone.' },
    { id: 'fn-p5', date: 'SUN 02 NOV', attendees: 12, by: 'Shot by Rehan M.', image: '/media/exp-trek.jpg', caption: 'Golden-hour horizon layers and breezy promenade silhouettes at Bandstand.' },
    { id: 'fn-p6', date: 'SUN 02 NOV', attendees: 12, by: 'Shot by Naina D.', image: '/media/host-community.jpg', caption: 'Quick contact-sheet chat and lens swaps before everyone headed off to Sunday brunch.' }
  ],
  'club-heritage': [
    { id: 'fn-h1', date: 'SAT 15 NOV', attendees: 13, by: 'Shot by Meera & Dev', image: '/media/heritage-wada.jpg', caption: 'Morning light slanting through carved teak pillars inside a 140-year-old Kasba Peth wada.' },
    { id: 'fn-h2', date: 'SAT 15 NOV', attendees: 13, by: 'Shot by Ananya J.', image: '/media/exp-coffee-walk.jpg', caption: 'Finishing the architectural loop with iced cold brew and warm bun maska.' },
    { id: 'fn-h3', date: 'SAT 08 NOV', attendees: 11, by: 'Shot by Soham A.', image: '/media/heritage-wada.jpg', caption: 'Slowing down to sketch courtyard brackets and brass knockers most commuters rush past.' },
    { id: 'fn-h4', date: 'SAT 08 NOV', attendees: 11, by: 'Shot by Devika R.', image: '/media/exp-photowalk.jpg', caption: 'Quiet cobbled alleys before 8 AM — Pune feels like a completely different city.' },
    { id: 'fn-h5', date: 'SAT 01 NOV', attendees: 12, by: 'Shot by Gauri L.', image: '/media/exp-coffee-walk.jpg', caption: 'Stories of old bakeries and heritage print presses shared over second-round chai.' },
    { id: 'fn-h6', date: 'SAT 01 NOV', attendees: 12, by: 'Shot by Minal K.', image: '/media/host-community.jpg', caption: 'Six solo newcomers leaving with a shared map of secret Pune courtyards.' }
  ]
};

const CLUB_EXPECTATIONS = {
  'club-bouldering': {
    skill: 'Beginner friendly (V0–V3)',
    gear: 'Chalk & crash pads provided · wear grippy shoes',
    soloPct: '72%',
    landmark: 'ARAI Hills Main Trailhead Gate',
    parking: 'Free trailside parking near Gate 1',
    refreshment: 'Araku pour-over Chemex after the climb',
    guidelines: [
      'Always shout "Spot?" before pulling onto higher basalt moves.',
      'Leave no chalk wrappers or cups behind on the ridge.',
      'Solo first-timers get paired with a regular for the warm-up.'
    ],
    pastSessions: [
      { date: 'SAT 15 NOV', title: 'Dawn Ridge Traverse & Filter Brew', went: 12, vibe: '9 first-timers' },
      { date: 'SAT 08 NOV', title: 'Banyan Grove V1/V2 Technique Jam', went: 10, vibe: 'Sunrise mist' },
      { date: 'SAT 01 NOV', title: 'Solo Climbers Social & Sourdough', went: 11, vibe: 'Full cohort' }
    ]
  },
  'club-tabletop': {
    skill: 'Zero experience needed · 5-min rule teach',
    gear: '18+ strategy & party games ready on tables',
    soloPct: '74%',
    landmark: 'Dice & Drip Lounge, Lane 6',
    parking: 'Two-wheeler bay by the bamboo gate (~12 spots)',
    refreshment: 'Hazelnut gelato & cold brew available',
    guidelines: [
      'Host runs a 5-min teach before every table starts — zero gatekeeping.',
      'Keep drinks on the side coasters away from card decks.',
      'Rotate tables after round 1 so you meet the whole room.'
    ],
    pastSessions: [
      { date: 'SAT 15 NOV', title: 'Catan & Secret Hitler Twilight Table', went: 14, vibe: '11 solo joiners' },
      { date: 'SAT 08 NOV', title: 'Azul, Splendor & Gelato Night', went: 12, vibe: '3 tables live' },
      { date: 'SAT 01 NOV', title: 'Co-op Strategy Night for Newbies', went: 10, vibe: 'Fast icebreakers' }
    ]
  },
  'club-clay-coffee': {
    skill: 'Complete beginners welcome',
    gear: 'Wheels, clay, aprons & kiln firing included',
    soloPct: '68%',
    landmark: 'Aundh Courtyard Studio, Gate 2',
    parking: 'Street parking inside the quiet lane outside Gate 2',
    refreshment: 'Hot masala chai & homemade cookies',
    guidelines: [
      'Trim nails slightly short before wheel throwing for easy centering.',
      'Wear comfy clothes you do not mind dusting with terracotta clay.',
      'Bisque + glaze pieces are ready for pickup in 12–14 days.'
    ],
    pastSessions: [
      { date: 'SUN 16 NOV', title: 'Morning Pinch Pots & Masala Chai', went: 8, vibe: 'Acoustic vinyl' },
      { date: 'SUN 09 NOV', title: 'Espresso Tumbler Wheel Session', went: 9, vibe: 'Sold out' },
      { date: 'SUN 02 NOV', title: 'Glazing & Courtyard Catch-Up', went: 8, vibe: 'Kiln pickup day' }
    ]
  },
  'club-photowalk': {
    skill: 'Phones, film & mirrorless all welcome',
    gear: 'Just bring a charged camera or phone',
    soloPct: '70%',
    landmark: 'Carter Road Amphitheatre Steps',
    parking: 'Metered bay along Carter promenade side lanes',
    refreshment: 'Filter coffee frame review on Pali Hill',
    guidelines: [
      'Ask kindly before taking close-up street portraits of locals.',
      'Zero gear talk ego — composition beats camera price every time.',
      'Stay close near the host at each 15-min regroup corner.'
    ],
    pastSessions: [
      { date: 'SUN 16 NOV', title: 'Coastal Mist & Street Shadows Walk', went: 11, vibe: 'Golden hour' },
      { date: 'SUN 09 NOV', title: 'Pali Hill Doors & Textures Loop', went: 10, vibe: 'Film heavy' },
      { date: 'SUN 02 NOV', title: 'Bandstand Sunrise Silhouette Study', went: 12, vibe: 'Zero gatekeeping' }
    ]
  },
  'club-racquet': {
    skill: 'Beginner & intermediate · mixed rallies',
    gear: 'Extra paddles & outdoor balls provided · wear sneakers',
    soloPct: '71%',
    landmark: 'Baner Pickleball Courts (Courts 2 & 3)',
    parking: 'Open parking lot directly inside the court complex',
    refreshment: 'Iced citrus electrolytes after the final rally',
    guidelines: [
      'We rotate doubles partners every 15 mins — zero waiting sidelines.',
      'Non-marking sneakers required to protect the acrylic court.',
      'Friendly line calls and good energy beat intense scorekeeping.'
    ],
    pastSessions: [
      { date: 'SAT 15 NOV', title: 'Sunset Rotating Doubles & Electrolytes', went: 16, vibe: '3 courts buzzing' },
      { date: 'SAT 08 NOV', title: 'Dinks, Drops & First-Timer Clinic', went: 14, vibe: '10 solo joiners' },
      { date: 'SAT 01 NOV', title: 'Floodlight Rally Social & Lime Tonic', went: 12, vibe: 'Zero-ego vibes' }
    ]
  },
  'club-heritage': {
    skill: 'Easy flat walk · 2.8 km morning loop',
    gear: 'Comfortable walking shoes + water bottle',
    soloPct: '69%',
    landmark: 'Shaniwar Wada Main Delhi Gate',
    parking: 'Paid basement parking opposite the garden plaza',
    refreshment: 'Cold brew & warm bun maska courtyard stop',
    guidelines: [
      'Keep voices soft when stepping into lived-in private wadas.',
      'Ask before photographing inside courtyard family spaces.',
      'Phones & compact cameras are ideal for narrow heritage lanes.'
    ],
    pastSessions: [
      { date: 'SAT 15 NOV', title: 'Secret Wada Courtyards & Cold Brew', went: 13, vibe: '140-yr courtyard' },
      { date: 'SAT 08 NOV', title: 'Kasba Peth Sketch & Story Loop', went: 11, vibe: 'Quiet alleys' },
      { date: 'SAT 01 NOV', title: 'Old Bakeries & Misal Trail', went: 12, vibe: 'Full cohort' }
    ]
  }
};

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

const getInitials = (name) => {
  const parts = String(name || 'W').trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
};

const mapClub = (c) => ({
  id: c.clubId,
  slug: c.slug,
  expId: c.experienceRef,
  name: c.name,
  host: c.hostName,
  cadence: c.cadence,
  city: c.city,
  neighborhood: c.neighborhood,
  clubTag: c.clubTag || 'Local circle',
  description: c.description,
  hostNote: c.hostNote,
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

const mapPost = (p) => ({
  id: p.postId,
  clubId: p.clubId,
  authorId: p.authorId,
  author: p.authorName,
  tag: p.tag,
  text: p.content,
  likesCount: p.likesCount || 0,
  likedByMe: Boolean(p.likedByMe),
  isPinned: Boolean(p.isPinned),
  time: formatRelativeTime(p.createdAt),
  replies: (p.replies || []).map((r) => ({
    id: r.replyId,
    author: r.authorName,
    text: r.content,
    time: formatRelativeTime(r.createdAt)
  }))
});

const mapPoll = (poll) => ({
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

const loadCustomMoments = (slug) => {
  if (typeof window === 'undefined' || !slug) return [];
  try {
    const raw = window.localStorage.getItem(`${MOMENTS_STORAGE_PREFIX}${slug}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const ClubDetailPage = ({
  clubSlug,
  experiences = EXPERIENCES,
  onBack,
  onSelectExperience,
  onBookSession,
  onOpenAuth,
  showToast
}) => {
  const { user } = useAuth();
  const activeUserUuid = user ? toBackendUuid(user?.id, user?.role || 'USER') : null;
  const activeUserName = user?.name || 'Weekend Member';

  const requireAuth = (actionLabel = 'do that') => {
    if (user && activeUserUuid) return true;
    showToast?.(`Sign in to ${actionLabel}.`);
    onOpenAuth?.({
      mode: 'signin',
      role: 'USER',
      notice: `Sign in to ${actionLabel} inside ${club?.name || 'this club'}.`
    });
    return false;
  };

  const [club, setClub] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('clubhouse');
  const [showLeaveMenu, setShowLeaveMenu] = useState(false);
  const [submittingJoin, setSubmittingJoin] = useState(false);

  // Share a Moment Modal (Field Notes)
  const [customMoments, setCustomMoments] = useState([]);
  const [showMomentModal, setShowMomentModal] = useState(false);
  const [momentCaption, setMomentCaption] = useState('');
  const [momentDate, setMomentDate] = useState('THIS WEEKEND');
  const [momentAttendees, setMomentAttendees] = useState('12');
  const [momentImage, setMomentImage] = useState('');

  // Club Exclusive State
  const [posts, setPosts] = useState([]);
  const [postTagFilter, setPostTagFilter] = useState('All');
  const [newPostTag, setNewPostTag] = useState('Going Solo');
  const [newPostText, setNewPostText] = useState('');
  const [replyOpenPostId, setReplyOpenPostId] = useState(null);
  const [replyDraft, setReplyDraft] = useState('');

  const [rsvps, setRsvps] = useState([]);
  const [rsvpNeighborhood, setRsvpNeighborhood] = useState('Kothrud');
  const [rsvpSolo, setRsvpSolo] = useState(true);

  const [clubPolls, setClubPolls] = useState([]);
  const [members, setMembers] = useState([]);

  // Host inline note edit
  const [editingHostNote, setEditingHostNote] = useState(false);
  const [hostNoteDraft, setHostNoteDraft] = useState('');

  const applyWorkspace = (ws) => {
    if (!ws?.club) {
      setClub(null);
      return;
    }
    const mappedClub = mapClub(ws.club);
    setClub(mappedClub);
    setHostNoteDraft(mappedClub.hostNote || '');
    setMembers(Array.isArray(ws.members) ? ws.members : []);
    setPosts(Array.isArray(ws.posts) ? ws.posts.map(mapPost) : []);
    setRsvps(Array.isArray(ws.rsvps) ? ws.rsvps : []);
    setClubPolls(Array.isArray(ws.polls) ? ws.polls.map(mapPoll) : []);
  };

  useEffect(() => {
    if (!clubSlug) return undefined;
    let active = true;
    setShowLeaveMenu(false);
    setCustomMoments(loadCustomMoments(clubSlug));
    setLoading(true);

    communityApi
      .getClubWorkspace(clubSlug, activeUserUuid)
      .then((ws) => {
        if (!active || !ws) return;
        applyWorkspace(ws);
      })
      .catch(() => {
        if (active) setClub(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [clubSlug, activeUserUuid]);

  const refreshWorkspace = async () => {
    if (!clubSlug) return;
    try {
      const ws = await communityApi.getClubWorkspace(clubSlug, activeUserUuid);
      applyWorkspace(ws);
    } catch {
      // ignore
    }
  };

  const membershipStatus = club?.membershipStatus || 'NOT_JOINED';
  const isApprovedMember = membershipStatus === 'APPROVED';

  useEffect(() => {
    if (!showMomentModal) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setShowMomentModal(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [showMomentModal]);

  const handleInstantJoin = async () => {
    if (!club || submittingJoin) return;
    if (!requireAuth('join this club')) return;
    setSubmittingJoin(true);
    try {
      await communityApi.joinClub(club.id, {
        userId: activeUserUuid,
        userName: activeUserName,
        neighborhood: club.city,
        experienceLevel: 'First-Timer',
        comingSolo: true
      });
      await refreshWorkspace();
      showToast?.(`Welcome to ${club.name}! Clubhouse unlocked.`);
    } catch (err) {
      showToast?.(err.message || 'Could not join club.');
    } finally {
      setSubmittingJoin(false);
    }
  };

  const handleLeaveClub = async () => {
    if (!club) return;
    setShowLeaveMenu(false);
    try {
      await communityApi.leaveClub(club.id, activeUserUuid);
      await refreshWorkspace();
      showToast?.(`Left ${club.name}`);
    } catch (err) {
      showToast?.(err.message || 'Could not leave club.');
    }
  };

  const triggerMembershipCta = () => {
    if (!club || isApprovedMember) return;
    handleInstantJoin();
  };

  const handleToggleWeekendRsvp = async () => {
    if (!club || !isApprovedMember) return;
    if (!requireAuth('check in for this weekend')) return;
    try {
      const updatedList = await communityApi.toggleWeekendRsvp(club.id, {
        userId: activeUserUuid,
        userName: activeUserName,
        neighborhood: rsvpNeighborhood.trim() || club.city,
        goingSolo: rsvpSolo
      });
      setRsvps(updatedList);
      setClub((prev) => (prev ? { ...prev, rsvpCount: updatedList.length } : prev));
      const nowGoing = updatedList.some((r) => r.userId === activeUserUuid);
      showToast?.(nowGoing ? "You're checked in for this weekend!" : 'Removed your weekend check-in');
    } catch (err) {
      showToast?.(err.message || 'Could not update check-in.');
    }
  };

  const handlePostToBoard = async (e) => {
    e.preventDefault();
    if (!club || !newPostText.trim()) return;
    if (!requireAuth('post on the club board')) return;
    try {
      const created = mapPost(
        await communityApi.createPost(club.id, {
          authorId: activeUserUuid,
          authorName: activeUserName,
          tag: newPostTag,
          content: newPostText.trim()
        })
      );
      setPosts((prev) => [created, ...prev]);
      setClub((prev) => (prev ? { ...prev, postsCount: (prev.postsCount || 0) + 1 } : prev));
      setNewPostText('');
      showToast?.('Posted to club board');
    } catch (err) {
      showToast?.(err.message || 'Could not publish note.');
    }
  };

  const handleToggleLike = async (post) => {
    if (!requireAuth('like posts')) return;
    try {
      const updated = mapPost(await communityApi.togglePostLike(post.id, activeUserUuid));
      setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    } catch (err) {
      if (!isNetworkOfflineError(err)) showToast?.(err.message || 'Could not update like.');
    }
  };

  const handleAddReply = async (e, postId) => {
    e.preventDefault();
    if (!replyDraft.trim()) return;
    if (!requireAuth('reply to threads')) return;
    try {
      const rep = await communityApi.addReply(postId, {
        authorId: activeUserUuid,
        authorName: activeUserName,
        content: replyDraft.trim()
      });
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? {
                ...p,
                replies: [
                  ...(p.replies || []),
                  { id: rep.replyId, author: rep.authorName, text: rep.content, time: 'Just now' }
                ]
              }
            : p
        )
      );
      setReplyDraft('');
      setReplyOpenPostId(null);
      showToast?.('Reply added');
    } catch (err) {
      showToast?.(err.message || 'Could not post reply.');
    }
  };

  const handleDeletePost = async (postId) => {
    try {
      await communityApi.deletePost(postId, activeUserUuid);
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      setClub((prev) => (prev ? { ...prev, postsCount: Math.max(0, (prev.postsCount || 1) - 1) } : prev));
      showToast?.('Note deleted');
    } catch (err) {
      showToast?.(err.message || 'Could not delete note.');
    }
  };

  const handleSaveHostNote = async () => {
    if (!club || !hostNoteDraft.trim()) return;
    try {
      const updated = mapClub(await communityApi.updateHostNote(club.id, hostNoteDraft.trim()));
      setClub((prev) => (prev ? { ...prev, hostNote: updated.hostNote } : prev));
      setEditingHostNote(false);
      showToast?.('Host weekly note updated');
    } catch (err) {
      showToast?.(err.message || 'Could not update host note.');
    }
  };

  const handleVoteClubPoll = async (pollId, optionId) => {
    if (!requireAuth('vote on this club poll')) return;
    const prev = clubPolls;
    setClubPolls((current) =>
      current.map((p) => {
        if (p.id !== pollId || p.userVotedOptionId === optionId) return p;
        const oldPicked = p.userVotedOptionId;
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
      const updated = mapPoll(
        await communityApi.votePoll(pollId, { userId: activeUserUuid, optionId })
      );
      setClubPolls((curr) => curr.map((p) => (p.id === updated.id ? updated : p)));
      showToast?.('Vote recorded!');
    } catch (err) {
      setClubPolls(prev);
      showToast?.(err.message || 'Could not vote.');
    }
  };

  const handleDeleteCustomMoment = (momentId) => {
    if (!club) return;
    const next = customMoments.filter((m) => m.id !== momentId);
    setCustomMoments(next);
    try {
      window.localStorage.setItem(`${MOMENTS_STORAGE_PREFIX}${club.slug}`, JSON.stringify(next));
    } catch {
      // ignore
    }
    showToast?.('Removed your moment');
  };

  const handleMomentFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setMomentImage(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleShareMoment = (e) => {
    e.preventDefault();
    if (!club || !momentCaption.trim()) return;
    const basePhotos = CLUB_FIELD_NOTES[club.slug] || CLUB_FIELD_NOTES['club-bouldering'];
    const chosenImg = momentImage || basePhotos[0].image;
    const newItem = {
      id: `custom-${Date.now()}`,
      date: momentDate.trim().toUpperCase() || 'THIS WEEKEND',
      attendees: Math.max(1, parseInt(momentAttendees, 10) || 10),
      by: `Shared by ${activeUserName}`,
      image: chosenImg,
      caption: momentCaption.trim()
    };
    const next = [newItem, ...customMoments];
    setCustomMoments(next);
    try {
      window.localStorage.setItem(`${MOMENTS_STORAGE_PREFIX}${club.slug}`, JSON.stringify(next));
    } catch {
      // ignore quota error
    }
    setMomentCaption('');
    setMomentImage('');
    setShowMomentModal(false);
    showToast?.('Moment shared to Field Notes!');
  };

  const linkedExperience = useMemo(() => {
    if (!club) return null;
    const refLower = String(club.expId || '').toLowerCase();
    return (
      experiences.find(
        (exp) =>
          exp.id === club.expId ||
          String(exp.title || '').toLowerCase() === refLower
      ) ||
      experiences.find((exp) => exp.location?.city?.toLowerCase() === club.city.toLowerCase()) ||
      experiences[0] ||
      EXPERIENCES[0]
    );
  }, [club, experiences]);

  const upcomingDrops = useMemo(() => {
    if (!linkedExperience) return [];
    const baseSessions = linkedExperience.sessions || [];
    const isExpMembersOnly = String(linkedExperience.visibility || '').toUpperCase() === 'MEMBERS';

    const list = baseSessions.map((sess) => ({
      ...sess,
      experience: linkedExperience,
      title: linkedExperience.title,
      hostName: club?.host || linkedExperience.host?.name || 'Local Host',
      price: sess.price ?? linkedExperience.price,
      visibility: isExpMembersOnly ? 'MEMBERS' : 'PUBLIC'
    }));

    return list;
  }, [linkedExperience, club]);

  const baseFieldNotes = CLUB_FIELD_NOTES[club?.slug] || CLUB_FIELD_NOTES['club-bouldering'];
  const fieldNotes = useMemo(() => [...customMoments, ...baseFieldNotes], [customMoments, baseFieldNotes]);
  const momentPresetImages = useMemo(
    () => Array.from(new Set(baseFieldNotes.map((f) => f.image))).slice(0, 4),
    [baseFieldNotes]
  );

  const expectations = CLUB_EXPECTATIONS[club?.slug] || CLUB_EXPECTATIONS['club-bouldering'];
  const quickPrompts = CLUB_QUICK_PROMPTS[club?.slug] || CLUB_QUICK_PROMPTS.default;
  const filteredPosts = posts.filter((p) => (postTagFilter === 'All' ? true : p.tag === postTagFilter));
  const isUserRsvped = rsvps.some((r) => r.userId === activeUserUuid);

  // Grouped Regulars Directory (Host / Frequent Regulars / Recent Joiners)
  const { hostMembers, frequentRegulars, recentJoiners, remainingMemberCount } = useMemo(() => {
    const hosts = [];
    const regs = [];
    const newcomers = [];
    for (const m of members) {
      if (String(m.role || '').toUpperCase() === 'HOST') {
        hosts.push(m);
      } else if ((m.sessionsAttended || 0) >= 3) {
        regs.push(m);
      } else {
        newcomers.push(m);
      }
    }
    regs.sort((a, b) => (b.sessionsAttended || 0) - (a.sessionsAttended || 0));
    const remaining = Math.max(0, (club?.memberCount || 0) - members.length);
    return {
      hostMembers: hosts,
      frequentRegulars: regs,
      recentJoiners: newcomers,
      remainingMemberCount: remaining
    };
  }, [members, club?.memberCount]);

  const totalMemberDisplay = Math.max(club?.memberCount || 0, members.length);

  const tabs = [
    { id: 'clubhouse', label: 'Clubhouse' },
    { id: 'board', label: `Board (${club?.postsCount || posts.length})` },
    { id: 'notes', label: `Field Notes (${fieldNotes.length})` },
    { id: 'regulars', label: `Regulars (${totalMemberDisplay})` }
  ];

  const renderMembersLockCard = (title, description) => (
    <div className="bg-[#F7E7C8] rounded-[28px] p-7 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5">
      <div className="flex items-start gap-4 max-w-2xl">
        <div className="w-11 h-11 rounded-2xl bg-white text-[#1A1816] flex items-center justify-center shrink-0">
          <Lock className="w-5 h-5 text-[#00A8C6]" />
        </div>
        <div className="space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5C564E] block">
            Open Join · Member Space
          </span>
          <h3 className="font-hero-display text-xl sm:text-2xl font-extrabold text-[#1A1816]">
            {title}
          </h3>
          <p className="text-sm text-[#5C564E] leading-relaxed">
            {description}
          </p>
        </div>
      </div>

      <button
        type="button"
        disabled={submittingJoin}
        onClick={triggerMembershipCta}
        className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-xs sm:text-sm font-bold whitespace-nowrap transition-colors cursor-pointer shrink-0 self-start md:self-center disabled:opacity-50"
      >
        <Plus className="w-4 h-4 text-[#F7E7C8]" />
        <span>{submittingJoin ? 'Joining...' : 'Join Club'}</span>
      </button>
    </div>
  );

  if (loading) {
    return (
      <div className="w-full bg-[#FAF9F6] pb-16">
        <section className="w-full bg-[#F7E7C8] border-b border-[#1A1816]/10">
          <div className="w-full max-w-[1800px] mx-auto px-5 sm:px-8 lg:px-10 pt-6 pb-8 space-y-6">
            <div className="h-8 w-40 rounded-full bg-white/75 animate-pulse" />
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
              <div className="lg:col-span-5 aspect-[16/10] rounded-[28px] bg-[#EED8B0] animate-pulse" />
              <div className="lg:col-span-7 space-y-4">
                <div className="h-4 w-56 rounded-full bg-white/70 animate-pulse" />
                <div className="h-12 w-3/4 rounded-full bg-white/75 animate-pulse" />
                <div className="h-16 w-full max-w-xl rounded-2xl bg-white/60 animate-pulse" />
                <div className="h-12 w-48 rounded-full bg-[#1A1816]/20 animate-pulse" />
              </div>
            </div>
          </div>
        </section>
        <div className="w-full max-w-[1800px] mx-auto px-5 sm:px-8 lg:px-10 pt-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-5">
            <div className="h-32 rounded-[28px] bg-[#EFECE6] animate-pulse" />
            <div className="h-56 rounded-[28px] bg-white animate-pulse" />
          </div>
          <div className="lg:col-span-4 space-y-5">
            <div className="h-64 rounded-[28px] bg-white animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (!club) {
    return (
      <div className="w-full max-w-3xl mx-auto px-5 sm:px-8 py-16 text-center space-y-5">
        <h1 className="font-hero-display text-3xl font-extrabold text-[#1A1816]">
          Club not found.
        </h1>
        <p className="text-sm text-[#5C564E]">
          This local club may have moved or the link might be incorrect.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#1A1816] text-white text-sm font-bold cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Community</span>
        </button>
      </div>
    );
  }

  const featuredMoment = fieldNotes[0];
  const gridMoments = fieldNotes.slice(1);

  return (
    <div className="w-full bg-[#FAF9F6] pb-16">
      {/* FULL-WIDTH EDITORIAL CLUB HERO */}
      <section className="w-full bg-[#F7E7C8] border-b border-[#1A1816]/10">
        <div className="w-full max-w-[1800px] mx-auto px-5 sm:px-8 lg:px-10 pt-6 pb-8 space-y-6">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white hover:bg-[#EFECE6] text-xs font-bold text-[#1A1816] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Community</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
            <div className="lg:col-span-5">
              <div className="relative aspect-[16/10] rounded-[28px] overflow-hidden bg-[#1A1816]">
                <img
                  src={club.image}
                  alt={club.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-4 left-4 flex flex-wrap gap-2">
                  <span className="px-3 py-1 rounded-full bg-white text-[#1A1816] text-[11px] font-bold">
                    {club.city}
                  </span>
                  <span className="px-3 py-1 rounded-full bg-[#1A1816]/85 text-white text-[11px] font-bold inline-flex items-center gap-1.5">
                    <span>Open Join</span>
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-5">
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-[#5C564E]">
                  <span className="inline-flex items-center gap-1.5 text-[#00A8C6]">
                    <Calendar className="w-3.5 h-3.5" />
                    {club.cadence}
                  </span>
                  <span>·</span>
                  <span>{club.neighborhood}</span>
                </div>

                <h1 className="font-hero-display text-3xl sm:text-5xl font-extrabold tracking-[-0.03em] leading-[1.03] text-[#1A1816]">
                  {club.name}<span className="text-[#00A8C6]">.</span>
                </h1>

                <p className="text-sm sm:text-base text-[#1A1816]/85 leading-relaxed max-w-2xl">
                  {club.description}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-[#1A1816]">
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#00A8C6]" />
                  <span>Hosted by {club.host}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white">
                  <Users className="w-3.5 h-3.5 text-[#1A1816]" />
                  <span>{totalMemberDisplay} Members</span>
                </span>
                {club.clubTag && (
                  <span className="px-3.5 py-1.5 rounded-full bg-[#1A1816]/8 text-[#1A1816]">
                    {club.clubTag}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1 relative">
                {membershipStatus === 'APPROVED' ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#00A8C6] text-white text-sm font-bold">
                      <Check className="w-4 h-4 stroke-[3]" />
                      <span>Member</span>
                    </span>

                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setShowLeaveMenu((v) => !v)}
                        className="inline-flex items-center gap-1.5 px-4 py-3.5 rounded-full bg-white hover:bg-[#EFECE6] text-[#5C564E] hover:text-[#1A1816] text-xs font-bold transition-colors cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Leave</span>
                      </button>

                      {showLeaveMenu && (
                        <div className="absolute left-0 top-full mt-2 bg-white rounded-2xl p-3 border border-[#1A1816]/10 z-20 w-52 space-y-2">
                          <p className="text-[11px] font-medium text-[#5C564E]">
                            Leave {club.name}? You&apos;ll lose access to the Board and Members-Only drops.
                          </p>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={handleLeaveClub}
                              className="flex-1 py-1.5 rounded-full bg-[#1A1816] text-white text-[11px] font-bold cursor-pointer"
                            >
                              Confirm Leave
                            </button>
                            <button
                              type="button"
                              onClick={() => setShowLeaveMenu(false)}
                              className="px-3 py-1.5 rounded-full bg-[#EFECE6] text-[#1A1816] text-[11px] font-bold cursor-pointer"
                            >
                              Stay
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={submittingJoin}
                    onClick={triggerMembershipCta}
                    className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Plus className="w-4 h-4 text-[#F7E7C8]" />
                    <span>{submittingJoin ? 'Joining...' : 'Join Club'}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FULL-WIDTH 4-TAB CLUB WORKSPACE */}
      <div className="w-full max-w-[1800px] mx-auto px-5 sm:px-8 lg:px-10 pt-8 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <ContinuousTabs
            tabs={tabs}
            activeId={activeTab}
            onChange={setActiveTab}
            layoutId="club-detail-tabs"
          />

          {isApprovedMember && (
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#007B91] bg-[#00A8C6]/12 px-3.5 py-1.5 rounded-full">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Full Member Access Unlocked</span>
            </span>
          )}
        </div>

        <AnimatePresence mode="wait">
          {/* =============================================================== */}
          {/* TAB 1: CLUBHOUSE                                                */}
          {/* =============================================================== */}
          {activeTab === 'clubhouse' && (
            <motion.div
              key="tab-clubhouse"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start"
            >
              <div className="lg:col-span-8 space-y-7">
                {/* Host's Weekly Pin */}
                <div className="bg-[#F7E7C8] rounded-[28px] p-6 sm:p-7 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#5C564E] inline-flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#00A8C6]" />
                      <span>Host&apos;s Weekly Pin · {club.host}</span>
                    </span>
                    {user?.role === 'HOST' && !editingHostNote && (
                      <button
                        type="button"
                        onClick={() => {
                          setHostNoteDraft(club.hostNote || '');
                          setEditingHostNote(true);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#1A1816] hover:text-[#00A8C6] cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit Pin</span>
                      </button>
                    )}
                  </div>

                  {editingHostNote ? (
                    <div className="space-y-2.5">
                      <textarea
                        rows={2}
                        value={hostNoteDraft}
                        onChange={(e) => setHostNoteDraft(e.target.value)}
                        className="w-full rounded-2xl bg-white px-4 py-3 text-sm font-medium text-[#1A1816] focus:outline-none"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleSaveHostNote}
                          className="px-5 py-2 rounded-full bg-[#1A1816] text-white text-xs font-bold cursor-pointer"
                        >
                          Save Note
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingHostNote(false)}
                          className="px-4 py-2 rounded-full bg-white text-[#5C564E] text-xs font-bold cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-base sm:text-lg font-semibold text-[#1A1816] leading-relaxed">
                      &ldquo;{club.hostNote || 'Welcome to our weekly weekend circle — see you there!'}&rdquo;
                    </p>
                  )}
                </div>

                {/* Live Club-Exclusive Member Poll (visible right inside Clubhouse!) */}
                {isApprovedMember && clubPolls.length > 0 && (
                  <div className="bg-[#00A8C6] rounded-[28px] p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#F7E7C8] block">
                          Members-Only Poll · Only Club Members Vote
                        </span>
                        <h3 className="font-hero-display text-xl font-extrabold text-white mt-0.5">
                          {clubPolls[0].question}
                        </h3>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-white/20 text-white text-[11px] font-bold">
                        {clubPolls[0].options.reduce((s, o) => s + o.votes, 0)} votes
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {clubPolls[0].options.map((opt) => {
                        const total = clubPolls[0].options.reduce((s, o) => s + o.votes, 0);
                        const pct = total > 0 ? Math.round((opt.votes / total) * 100) : 0;
                        const picked = clubPolls[0].userVotedOptionId === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => handleVoteClubPoll(clubPolls[0].id, opt.id)}
                            className={`relative text-left rounded-2xl p-3.5 overflow-hidden bg-white transition-transform hover:-translate-y-0.5 cursor-pointer ${
                              picked ? 'ring-2 ring-[#1A1816]' : ''
                            }`}
                          >
                            <div
                              className={`absolute inset-y-0 left-0 transition-all duration-300 ${
                                picked ? 'bg-[#00A8C6]/22' : 'bg-[#F7E7C8]/75'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                            <div className="relative z-10 space-y-1">
                              <span className="text-xs font-extrabold text-[#1A1816] flex items-center gap-1.5">
                                {picked && <Check className="w-3.5 h-3.5 text-[#00A8C6] stroke-[3] shrink-0" />}
                                <span className="line-clamp-2">{opt.label}</span>
                              </span>
                              <span className="font-mono text-[11px] font-extrabold text-[#5C564E] block">
                                {pct}% · {opt.votes}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Upcoming Drops */}
                <div className="space-y-4">
                  <div className="flex items-end justify-between px-1">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5C564E] block">
                        Schedule
                      </span>
                      <h2 className="font-hero-display text-2xl sm:text-3xl font-extrabold text-[#1A1816]">
                        Upcoming Drops<span className="text-[#00A8C6]">.</span>
                      </h2>
                    </div>
                    <span className="text-xs font-semibold text-[#5C564E]">
                      {upcomingDrops.length} scheduled
                    </span>
                  </div>

                  <div className="bg-[#EFECE6]/70 rounded-[28px] p-4 space-y-3">
                    {upcomingDrops.map((drop) => {
                      const isMembersOnly = drop.visibility === 'MEMBERS';
                      const isLocked = isMembersOnly && !isApprovedMember;
                      const spotsLeft =
                        typeof drop.availableSpots === 'number' ? drop.availableSpots : 4;

                      return (
                        <div
                          key={drop.id}
                          className="bg-white rounded-[24px] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="space-y-2 min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              {isMembersOnly ? (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F7E7C8] text-[#1A1816] text-[11px] font-extrabold">
                                  <Lock className="w-3 h-3 text-[#1A1816]" />
                                  <span>Members Only</span>
                                </span>
                              ) : (
                                <span className="px-3 py-1 rounded-full bg-[#00A8C6]/12 text-[#007B91] text-[11px] font-bold">
                                  Public Drop
                                </span>
                              )}
                              <span className="px-3 py-1 rounded-full bg-[#EFECE6] text-[#1A1816] text-[11px] font-bold">
                                {spotsLeft} {spotsLeft === 1 ? 'spot' : 'spots'} left
                              </span>
                            </div>

                            <h3 className="font-display text-lg font-extrabold text-[#1A1816]">
                              {drop.title}
                            </h3>

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-[#5C564E]">
                              <span className="inline-flex items-center gap-1.5 text-[#1A1816]">
                                <Calendar className="w-3.5 h-3.5 text-[#00A8C6]" />
                                {drop.date}
                              </span>
                              <span className="inline-flex items-center gap-1.5">
                                <Clock className="w-3.5 h-3.5 text-[#5C564E]" />
                                {drop.startTime} – {drop.endTime}
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-3 shrink-0">
                            <span className="font-hero-display text-xl font-extrabold text-[#1A1816]">
                              ₹{drop.price}
                            </span>

                            {isLocked ? (
                              <button
                                type="button"
                                onClick={triggerMembershipCta}
                                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#F7E7C8] hover:bg-[#1A1816] hover:text-white text-[#1A1816] text-xs font-bold transition-colors cursor-pointer"
                              >
                                <Lock className="w-3.5 h-3.5" />
                                <span>Join to Unlock</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  if (drop.isTeaserOnly || !onBookSession) {
                                    onSelectExperience?.(drop.experience);
                                  } else {
                                    onBookSession(drop.experience, drop, 1);
                                  }
                                }}
                                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer"
                              >
                                <span>Book Pass</span>
                                <ArrowRight className="w-4 h-4 text-[#F7E7C8]" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Who's Pulling Up This Weekend */}
                {isApprovedMember ? (
                  <div className="bg-white rounded-[28px] p-6 sm:p-7 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#00A8C6] block">
                          Weekend Check-In
                        </span>
                        <h2 className="font-hero-display text-xl sm:text-2xl font-extrabold text-[#1A1816]">
                          Who&apos;s Pulling Up ({rsvps.length})
                        </h2>
                      </div>

                      <button
                        type="button"
                        onClick={handleToggleWeekendRsvp}
                        className={`inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold transition-colors cursor-pointer self-start sm:self-auto ${
                          isUserRsvped
                            ? 'bg-[#00A8C6] text-white'
                            : 'bg-[#1A1816] hover:bg-[#2C2825] text-white'
                        }`}
                      >
                        {isUserRsvped && <Check className="w-4 h-4 stroke-[3]" />}
                        <span>{isUserRsvped ? 'Checked In' : 'Count Me In'}</span>
                      </button>
                    </div>

                    {!isUserRsvped && (
                      <div className="flex flex-wrap items-center gap-2.5">
                        <div className="relative flex-1 min-w-[200px] max-w-sm">
                          <MapPin className="w-3.5 h-3.5 text-[#5C564E] absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={rsvpNeighborhood}
                            onChange={(e) => setRsvpNeighborhood(e.target.value)}
                            placeholder="Leaving from (e.g. Kothrud, Baner)"
                            className="w-full pl-9 pr-4 py-2.5 rounded-full bg-[#EFECE6]/70 text-xs font-medium text-[#1A1816] focus:outline-none focus:bg-[#EFECE6]"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => setRsvpSolo((s) => !s)}
                          className={`px-4 py-2.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                            rsvpSolo ? 'bg-[#F7E7C8] text-[#1A1816]' : 'bg-[#EFECE6] text-[#5C564E]'
                          }`}
                        >
                          {rsvpSolo ? 'Coming Solo' : 'With Friends'}
                        </button>
                      </div>
                    )}

                    {rsvps.length === 0 ? (
                      <p className="text-xs text-[#5C564E]">
                        Be the first member to check in for this weekend!
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {rsvps.map((rsvp) => (
                          <span
                            key={rsvp.rsvpId}
                            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#FAF9F6] text-xs font-semibold text-[#1A1816]"
                          >
                            <span className="w-6 h-6 rounded-full bg-[#1A1816] text-white text-[10px] font-bold inline-flex items-center justify-center">
                              {String(rsvp.userName || 'W')[0].toUpperCase()}
                            </span>
                            <span>{rsvp.userName}</span>
                            {rsvp.neighborhood && (
                              <span className="text-[11px] text-[#5C564E]">· {rsvp.neighborhood}</span>
                            )}
                            {rsvp.goingSolo && (
                              <span className="px-2 py-0.5 rounded-full bg-[#00A8C6]/15 text-[#007B91] text-[10px] font-bold">
                                Coming Solo
                              </span>
                            )}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  renderMembersLockCard(
                    'Unlock Weekend Check-Ins',
                    'See which regulars are pulling up solo or sharing rides from your neighborhood.'
                  )
                )}

                {/* Recent Past Sessions */}
                <div className="bg-white rounded-[28px] p-6 sm:p-7 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5C564E] block">
                        Track Record
                      </span>
                      <h3 className="font-hero-display text-xl font-extrabold text-[#1A1816]">
                        Recent Past Sessions
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('notes')}
                      className="text-xs font-extrabold text-[#00A8C6] hover:text-[#1A1816] cursor-pointer"
                    >
                      All Field Notes →
                    </button>
                  </div>

                  <div className="divide-y divide-[#EFECE6]">
                    {expectations.pastSessions.map((ps, idx) => (
                      <div key={idx} className="py-3.5 first:pt-1 last:pb-1 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3.5 min-w-0">
                          <span className="px-2.5 py-1.5 rounded-xl bg-[#F7E7C8] text-[10px] font-extrabold text-[#1A1816] whitespace-nowrap shrink-0">
                            {ps.date}
                          </span>
                          <span className="font-display font-bold text-sm text-[#1A1816] truncate">
                            {ps.title}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-[11px] font-semibold shrink-0">
                          <span className="px-2.5 py-1 rounded-full bg-[#EFECE6] text-[#1A1816]">
                            {ps.went} went
                          </span>
                          <span className="px-2.5 py-1 rounded-full bg-[#00A8C6]/12 text-[#007B91]">
                            {ps.vibe}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Sticky Right Sidebar */}
              <aside className="lg:col-span-4 lg:sticky lg:top-24 self-start space-y-5">
                <div className="bg-white rounded-[28px] p-6 space-y-5">
                  <div className="space-y-1">
                    <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#00A8C6] block">
                      First-Timer Guide
                    </span>
                    <h3 className="font-hero-display text-xl font-extrabold text-[#1A1816]">
                      What to Expect<span className="text-[#00A8C6]">.</span>
                    </h3>
                  </div>

                  <div className="space-y-4 text-xs sm:text-sm">
                    <div className="flex items-start gap-3">
                      <span className="w-9 h-9 rounded-2xl bg-[#F7E7C8] flex items-center justify-center shrink-0">
                        <Compass className="w-4 h-4 text-[#1A1816]" />
                      </span>
                      <div>
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#5C564E] block">
                          Skill Level
                        </span>
                        <span className="font-bold text-[#1A1816]">{expectations.skill}</span>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <span className="w-9 h-9 rounded-2xl bg-[#EFECE6] flex items-center justify-center shrink-0">
                        <Star className="w-4 h-4 text-[#1A1816]" />
                      </span>
                      <div>
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#5C564E] block">
                          Gear &amp; Setup
                        </span>
                        <span className="font-bold text-[#1A1816]">{expectations.gear}</span>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <span className="w-9 h-9 rounded-2xl bg-[#00A8C6]/12 flex items-center justify-center shrink-0">
                        <Users className="w-4 h-4 text-[#007B91]" />
                      </span>
                      <div>
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#5C564E] block">
                          Solo Joiners
                        </span>
                        <span className="font-bold text-[#1A1816]">
                          {expectations.soloPct} arrive solo — host runs a 5-min icebreaker
                        </span>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <span className="w-9 h-9 rounded-2xl bg-[#F7E7C8] flex items-center justify-center shrink-0">
                        <Coffee className="w-4 h-4 text-[#1A1816]" />
                      </span>
                      <div>
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#5C564E] block">
                          Post-Session Hang
                        </span>
                        <span className="font-bold text-[#1A1816]">{expectations.refreshment}</span>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <span className="w-9 h-9 rounded-2xl bg-[#EFECE6] flex items-center justify-center shrink-0">
                        <MapPin className="w-4 h-4 text-[#1A1816]" />
                      </span>
                      <div>
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#5C564E] block">
                          Meetup Landmark
                        </span>
                        <span className="font-bold text-[#1A1816]">{expectations.landmark}</span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveTab('board')}
                    className="w-full py-3 rounded-full bg-[#EFECE6] hover:bg-[#1A1816] hover:text-white text-[#1A1816] text-xs font-bold transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Ask a Question on the Board</span>
                  </button>
                </div>

                {/* 3-Photo Quick Field Notes Preview */}
                <div className="bg-white rounded-[28px] p-5 space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#1A1816]">
                      <Camera className="w-4 h-4 text-[#00A8C6]" />
                      <span>Field Notes</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('notes')}
                      className="text-xs font-bold text-[#00A8C6] hover:text-[#1A1816] cursor-pointer"
                    >
                      View all ({fieldNotes.length}) →
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {fieldNotes.slice(0, 3).map((fn) => (
                      <button
                        key={fn.id}
                        type="button"
                        onClick={() => setActiveTab('notes')}
                        className="relative aspect-square rounded-2xl overflow-hidden bg-[#EFECE6] cursor-pointer group"
                      >
                        <img
                          src={fn.image}
                          alt={fn.caption}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </aside>
            </motion.div>
          )}

          {/* =============================================================== */}
          {/* TAB 2: BOARD (ASYMMETRIC THREADED FEED + STICKY SIDEBAR)        */}
          {/* =============================================================== */}
          {activeTab === 'board' && (
            <motion.div
              key="tab-board"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              {!isApprovedMember ? (
                renderMembersLockCard(
                  'Members-Only Board',
                  `Only approved members of ${club.name} can read the Host's Weekly Note, coordinate carpools, and reply to threads.`
                )
              ) : (
                <>
                  {/* Club-Exclusive Polls */}
                  {clubPolls.length > 0 && (
                    <div className="bg-[#00A8C6] rounded-[28px] p-6 sm:p-7 space-y-4">
                      <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#F7E7C8] block">
                        Members-Only Club Poll
                      </span>
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {clubPolls.map((cp) => {
                          const total = cp.options.reduce((s, o) => s + o.votes, 0);
                          return (
                            <div key={cp.id} className="bg-white rounded-[24px] p-5 space-y-3">
                              <div className="flex items-center justify-between gap-2">
                                <h4 className="font-display text-base font-extrabold text-[#1A1816]">
                                  {cp.question}
                                </h4>
                                <span className="text-xs font-semibold text-[#5C564E]">
                                  {total} {total === 1 ? 'vote' : 'votes'}
                                </span>
                              </div>
                              <div className="space-y-2">
                                {cp.options.map((opt) => {
                                  const pct = total > 0 ? Math.round((opt.votes / total) * 100) : 0;
                                  const picked = cp.userVotedOptionId === opt.id;
                                  return (
                                    <button
                                      key={opt.id}
                                      type="button"
                                      onClick={() => handleVoteClubPoll(cp.id, opt.id)}
                                      className={`relative w-full text-left rounded-2xl px-4 py-2.5 overflow-hidden cursor-pointer ${
                                        picked ? 'bg-[#EFECE6] ring-1 ring-[#00A8C6]' : 'bg-[#FAF9F6] hover:bg-[#EFECE6]'
                                      }`}
                                    >
                                      <div
                                        className={`absolute inset-y-0 left-0 transition-all duration-300 ${
                                          picked ? 'bg-[#00A8C6]/20' : 'bg-[#F7E7C8]/75'
                                        }`}
                                        style={{ width: `${pct}%` }}
                                      />
                                      <div className="relative z-10 flex items-center justify-between text-xs sm:text-sm">
                                        <span className="font-bold text-[#1A1816]">{opt.label}</span>
                                        <span className="font-mono font-bold text-[#1A1816]">
                                          {pct}% ({opt.votes})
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
                    </div>
                  )}

                  {/* Asymmetric 2-Column Layout: 8-col Single-Column Feed + 4-col Sticky Sidebar */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
                    {/* LEFT: SINGLE-COLUMN THREADED FEED (~67%) */}
                    <div className="lg:col-span-8 space-y-5">
                      {/* Composer + Filter Header */}
                      <div className="bg-white rounded-[28px] p-5 sm:p-6 space-y-5">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div>
                            <h3 className="font-display text-lg sm:text-xl font-extrabold text-[#1A1816] flex items-center gap-2">
                              <MessageSquare className="w-5 h-5 text-[#00A8C6]" />
                              <span>Member Board</span>
                            </h3>
                            <p className="text-xs text-[#5C564E] mt-0.5">
                              Carpools, solo check-ins, gear swaps, and weekend questions
                            </p>
                          </div>

                          <div className="flex flex-wrap gap-1.5">
                            {['All', ...BOARD_TAGS].map((tag) => (
                              <button
                                key={`filter-${tag}`}
                                type="button"
                                onClick={() => setPostTagFilter(tag)}
                                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                                  postTagFilter === tag
                                    ? 'bg-[#1A1816] text-white'
                                    : 'bg-[#EFECE6]/70 hover:bg-[#EFECE6] text-[#5C564E]'
                                }`}
                              >
                                {tag}
                              </button>
                            ))}
                          </div>
                        </div>

                        <form onSubmit={handlePostToBoard} className="bg-[#FAF9F6] rounded-[24px] p-4 space-y-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#5C564E] mr-1">
                              Quick start:
                            </span>
                            {quickPrompts.map((chip) => (
                              <button
                                key={chip.label}
                                type="button"
                                onClick={() => {
                                  setNewPostTag(chip.tag);
                                  setNewPostText(chip.text);
                                }}
                                className="px-3 py-1 rounded-full bg-white hover:bg-[#F7E7C8] text-[11px] font-semibold text-[#1A1816] transition-colors cursor-pointer"
                              >
                                + {chip.label}
                              </button>
                            ))}
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[#5C564E] mr-1">
                              Tag:
                            </span>
                            {BOARD_TAGS.map((tag) => (
                              <button
                                key={tag}
                                type="button"
                                onClick={() => setNewPostTag(tag)}
                                className={`px-3 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                                  newPostTag === tag
                                    ? 'bg-[#00A8C6] text-white'
                                    : 'bg-white text-[#1A1816]'
                                }`}
                              >
                                {tag}
                              </button>
                            ))}
                          </div>

                          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                            <input
                              type="text"
                              value={newPostText}
                              onChange={(e) => setNewPostText(e.target.value)}
                              placeholder={`Share a ${newPostTag.toLowerCase()} note with ${club.name}...`}
                              className="flex-1 px-4 py-3 rounded-full bg-white text-sm font-medium text-[#1A1816] focus:outline-none"
                            />
                            <button
                              type="submit"
                              className="inline-flex items-center justify-center gap-1.5 px-6 py-3 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-xs sm:text-sm font-bold cursor-pointer shrink-0"
                            >
                              <Send className="w-3.5 h-3.5 text-[#F7E7C8]" />
                              <span>Post Note</span>
                            </button>
                          </div>
                        </form>
                      </div>

                      {/* Single-Column Threaded Feed */}
                      <div className="space-y-4">
                        {filteredPosts.length === 0 ? (
                          <div className="bg-white rounded-[28px] p-10 text-center text-sm text-[#5C564E]">
                            No notes in this filter yet — pick a quick prompt above to start the thread!
                          </div>
                        ) : (
                          filteredPosts.map((post) => {
                            const isOwner = post.authorId === activeUserUuid || post.author === activeUserName;
                            const isHostPost = post.author === club.host;
                            const replies = post.replies || [];

                            return (
                              <article key={post.id} className="bg-white rounded-[26px] p-5 sm:p-6 space-y-4">
                                {/* Post Header */}
                                <div className="flex items-start justify-between gap-3">
                                  <div className="flex items-center gap-3 min-w-0">
                                    <span
                                      className={`w-10 h-10 rounded-2xl text-xs font-extrabold flex items-center justify-center shrink-0 ${
                                        isHostPost ? 'bg-[#00A8C6] text-white' : 'bg-[#F7E7C8] text-[#1A1816]'
                                      }`}
                                    >
                                      {getInitials(post.author)}
                                    </span>
                                    <div className="min-w-0">
                                      <div className="flex flex-wrap items-center gap-2">
                                        <span className="font-display font-extrabold text-sm sm:text-base text-[#1A1816]">
                                          {post.author}
                                        </span>
                                        {isHostPost && (
                                          <span className="px-2 py-0.5 rounded-full bg-[#1A1816] text-white text-[10px] font-bold">
                                            Host
                                          </span>
                                        )}
                                        <span
                                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                                            post.tag === 'Carpool'
                                              ? 'bg-[#F7E7C8] text-[#1A1816]'
                                              : post.tag === 'Going Solo'
                                                ? 'bg-[#00A8C6]/15 text-[#007B91]'
                                                : post.tag === 'Gear Swap'
                                                  ? 'bg-[#EFECE6] text-[#1A1816]'
                                                  : 'bg-[#EFECE6] text-[#5C564E]'
                                          }`}
                                        >
                                          {post.tag}
                                        </span>
                                      </div>
                                      <span className="text-[11px] font-medium text-[#5C564E]">
                                        {post.time}
                                      </span>
                                    </div>
                                  </div>

                                  {isOwner && (
                                    <button
                                      type="button"
                                      onClick={() => handleDeletePost(post.id)}
                                      aria-label="Delete post"
                                      className="text-[#5C564E] hover:text-[#C53030] cursor-pointer p-1"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  )}
                                </div>

                                {/* Post Body */}
                                <p className="text-sm sm:text-[15px] text-[#1A1816] leading-relaxed pl-0 sm:pl-[52px]">
                                  {post.text}
                                </p>

                                {/* Action Row */}
                                <div className="flex items-center gap-5 pt-2.5 border-t border-[#EFECE6] pl-0 sm:pl-[52px]">
                                  <button
                                    type="button"
                                    onClick={() => handleToggleLike(post)}
                                    className={`inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer transition-colors ${
                                      post.likedByMe ? 'text-[#00A8C6]' : 'text-[#5C564E] hover:text-[#1A1816]'
                                    }`}
                                  >
                                    <Heart className={`w-4 h-4 ${post.likedByMe ? 'fill-[#00A8C6]' : ''}`} />
                                    <span>{post.likesCount || 0}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setReplyOpenPostId((curr) => (curr === post.id ? null : post.id))}
                                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5C564E] hover:text-[#1A1816] cursor-pointer"
                                  >
                                    <MessageCircle className="w-4 h-4" />
                                    <span>
                                      {replies.length > 0
                                        ? `${replies.length} ${replies.length === 1 ? 'reply' : 'replies'} · Reply`
                                        : 'Reply'}
                                    </span>
                                  </button>
                                </div>

                                {/* Always-Visible Inline Threaded Replies */}
                                {replies.length > 0 && (
                                  <div className="ml-2 sm:ml-[52px] pl-4 border-l-2 border-[#00A8C6]/35 space-y-2.5 pt-1">
                                    {replies.map((rep) => {
                                      const repIsHost = rep.author === club.host;
                                      return (
                                        <div key={rep.id} className="bg-[#FAF9F6] rounded-2xl px-4 py-3 space-y-1">
                                          <div className="flex items-center justify-between gap-2 text-xs">
                                            <div className="flex items-center gap-1.5">
                                              <span className="font-extrabold text-[#1A1816]">{rep.author}</span>
                                              {repIsHost && (
                                                <span className="px-2 py-0.5 rounded-full bg-[#00A8C6] text-white text-[9px] font-extrabold uppercase tracking-wider">
                                                  Host
                                                </span>
                                              )}
                                            </div>
                                            <span className="text-[11px] text-[#5C564E]">{rep.time}</span>
                                          </div>
                                          <p className="text-xs sm:text-sm text-[#1A1816]/90 leading-relaxed">
                                            {rep.text}
                                          </p>
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}

                                {/* Expandable Inline Reply Composer */}
                                {replyOpenPostId === post.id && (
                                  <form
                                    onSubmit={(e) => handleAddReply(e, post.id)}
                                    className="ml-2 sm:ml-[52px] flex items-center gap-2 pt-1"
                                  >
                                    <input
                                      type="text"
                                      autoFocus
                                      value={replyDraft}
                                      onChange={(e) => setReplyDraft(e.target.value)}
                                      placeholder={`Reply to ${post.author}...`}
                                      className="flex-1 px-4 py-2.5 rounded-full bg-[#EFECE6]/70 text-xs sm:text-sm text-[#1A1816] focus:outline-none focus:bg-[#EFECE6]"
                                    />
                                    <button
                                      type="submit"
                                      className="px-5 py-2.5 rounded-full bg-[#1A1816] text-white text-xs font-bold cursor-pointer shrink-0"
                                    >
                                      Send
                                    </button>
                                  </form>
                                )}
                              </article>
                            );
                          })
                        )}
                      </div>
                    </div>

                    {/* RIGHT: STICKY SIDEBAR (~33%) */}
                    <aside className="lg:col-span-4 lg:sticky lg:top-24 self-start space-y-5">
                      {/* Pinned Host Guidelines */}
                      <div className="bg-[#F7E7C8] rounded-[28px] p-6 space-y-4">
                        <div className="space-y-1">
                          <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#5C564E] inline-flex items-center gap-1.5">
                            <ShieldCheck className="w-3.5 h-3.5 text-[#00A8C6]" />
                            <span>Pinned Host Guidelines</span>
                          </span>
                          <h4 className="font-hero-display text-lg font-extrabold text-[#1A1816]">
                            House Rules · {club.host}
                          </h4>
                        </div>

                        {club.hostNote && (
                          <p className="text-xs sm:text-sm font-semibold text-[#1A1816] bg-white/75 rounded-2xl p-3.5 leading-relaxed">
                            &ldquo;{club.hostNote}&rdquo;
                          </p>
                        )}

                        <ul className="space-y-2.5 text-xs sm:text-sm text-[#1A1816]/90">
                          {expectations.guidelines.map((rule, i) => (
                            <li key={i} className="flex items-start gap-2.5">
                              <span className="w-5 h-5 rounded-full bg-white text-[#00A8C6] text-[10px] font-extrabold inline-flex items-center justify-center shrink-0 mt-0.5">
                                {i + 1}
                              </span>
                              <span className="leading-snug">{rule}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Next Meetup Logistics */}
                      <div className="bg-white rounded-[28px] p-6 space-y-4">
                        <div className="space-y-1">
                          <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#00A8C6] block">
                            Logistics
                          </span>
                          <h4 className="font-hero-display text-lg font-extrabold text-[#1A1816]">
                            Next Meetup<span className="text-[#00A8C6]">.</span>
                          </h4>
                        </div>

                        <div className="space-y-3.5 text-xs sm:text-sm">
                          <div className="flex items-start gap-3">
                            <Calendar className="w-4 h-4 text-[#00A8C6] mt-0.5 shrink-0" />
                            <div>
                              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#5C564E] block">
                                When
                              </span>
                              <span className="font-bold text-[#1A1816]">{club.cadence}</span>
                            </div>
                          </div>

                          <div className="flex items-start gap-3">
                            <MapPin className="w-4 h-4 text-[#00A8C6] mt-0.5 shrink-0" />
                            <div>
                              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#5C564E] block">
                                Landmark
                              </span>
                              <span className="font-bold text-[#1A1816]">{expectations.landmark}</span>
                            </div>
                          </div>

                          <div className="flex items-start gap-3">
                            <Star className="w-4 h-4 text-[#00A8C6] mt-0.5 shrink-0" />
                            <div>
                              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#5C564E] block">
                                What to Bring
                              </span>
                              <span className="font-bold text-[#1A1816]">{expectations.gear}</span>
                            </div>
                          </div>

                          <div className="flex items-start gap-3">
                            <Compass className="w-4 h-4 text-[#00A8C6] mt-0.5 shrink-0" />
                            <div>
                              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#5C564E] block">
                                Parking
                              </span>
                              <span className="font-medium text-[#5C564E]">{expectations.parking}</span>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setActiveTab('clubhouse')}
                          className="w-full py-3 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-xs font-bold transition-colors cursor-pointer"
                        >
                          View Upcoming Drops →
                        </button>
                      </div>
                    </aside>
                  </div>
                </>
              )}
            </motion.div>
          )}

          {/* =============================================================== */}
          {/* TAB 3: FIELD NOTES (FEATURED HIGHLIGHT + 3-COL + SHARE MOMENT)  */}
          {/* =============================================================== */}
          {activeTab === 'notes' && (
            <motion.div
              key="tab-notes"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 px-1">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5C564E] block">
                    Past Sessions · {club.city}
                  </span>
                  <h2 className="font-hero-display text-2xl sm:text-3xl font-extrabold text-[#1A1816]">
                    Field Notes<span className="text-[#00A8C6]">.</span>
                  </h2>
                  <p className="text-xs sm:text-sm text-[#5C564E] mt-0.5">
                    Candid frames and moments straight from {club.name} sessions
                  </p>
                </div>

                {isApprovedMember ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMomentImage(momentPresetImages[0] || club.image);
                      setShowMomentModal(true);
                    }}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-xs sm:text-sm font-bold cursor-pointer self-start sm:self-auto shrink-0"
                  >
                    <Camera className="w-4 h-4 text-[#F7E7C8]" />
                    <span>Share a Moment</span>
                  </button>
                ) : (
                  <span className="text-xs font-semibold text-[#5C564E]">
                    Join club to share photos from sessions
                  </span>
                )}
              </div>

              {/* Featured Highlight Card on Top */}
              {featuredMoment && (
                <div className="relative h-[320px] sm:h-[400px] rounded-[32px] overflow-hidden bg-[#1A1816] group">
                  <img
                    src={featuredMoment.image}
                    alt={featuredMoment.caption}
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1A1816]/90 via-[#1A1816]/25 to-transparent" />

                  <div className="absolute top-5 left-5 right-5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="px-3.5 py-1.5 rounded-full bg-[#F7E7C8] text-[#1A1816] text-[10px] font-extrabold uppercase tracking-wider">
                        Featured · {featuredMoment.date}
                      </span>
                      {featuredMoment.by && (
                        <span className="px-3 py-1.5 rounded-full bg-white/90 text-[#1A1816] text-[10px] font-bold">
                          {featuredMoment.by}
                        </span>
                      )}
                    </div>
                    {featuredMoment.attendees && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white text-[#1A1816] text-[11px] font-bold">
                        <Users className="w-3.5 h-3.5 text-[#00A8C6]" />
                        <span>{featuredMoment.attendees} went</span>
                      </span>
                    )}
                  </div>

                  <div className="absolute bottom-6 left-6 right-6 max-w-3xl space-y-1.5">
                    <p className="font-hero-display text-xl sm:text-3xl font-extrabold text-white leading-tight">
                      &ldquo;{featuredMoment.caption}&rdquo;
                    </p>
                  </div>
                </div>
              )}

              {/* 3-Column Gallery Grid Below */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {gridMoments.map((item) => (
                  <div key={item.id} className="bg-white rounded-[26px] overflow-hidden flex flex-col justify-between group">
                    <div className="relative h-64 overflow-hidden bg-[#1A1816]">
                      <img
                        src={item.image}
                        alt={item.caption}
                        className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500"
                      />
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1A1816]/65 via-transparent to-transparent" />
                      <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
                        <span className="px-3 py-1 rounded-full bg-[#F7E7C8] text-[#1A1816] text-[10px] font-extrabold uppercase tracking-wider">
                          {item.date}
                        </span>
                        {item.attendees && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/95 text-[#1A1816] text-[10px] font-bold">
                            <Users className="w-3 h-3 text-[#00A8C6]" />
                            <span>{item.attendees} went</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="p-4 sm:p-5 space-y-2">
                      <p className="text-xs sm:text-sm font-semibold text-[#1A1816] leading-relaxed">
                        &ldquo;{item.caption}&rdquo;
                      </p>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-[#5C564E] block">
                          {item.by || `${club.host} · ${club.name}`}
                        </span>
                        {String(item.id).startsWith('custom-') && (
                          <button
                            type="button"
                            onClick={() => handleDeleteCustomMoment(item.id)}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-[#5C564E] hover:text-[#C53030] cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Remove</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* =============================================================== */}
          {/* TAB 4: REGULARS (HOST, FREQUENT REGULARS, RECENT JOINERS)       */}
          {/* =============================================================== */}
          {activeTab === 'regulars' && (
            <motion.div
              key="tab-regulars"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="space-y-8"
            >
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 px-1">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5C564E] block">
                    Verified Member Directory
                  </span>
                  <h2 className="font-hero-display text-2xl sm:text-3xl font-extrabold text-[#1A1816]">
                    {totalMemberDisplay} Members in {club.name}<span className="text-[#00A8C6]">.</span>
                  </h2>
                </div>
                <div className="flex flex-wrap gap-2 text-xs font-bold">
                  <span className="px-3 py-1.5 rounded-full bg-[#F7E7C8] text-[#1A1816]">
                    {hostMembers.length} Host
                  </span>
                  <span className="px-3 py-1.5 rounded-full bg-white text-[#1A1816]">
                    {frequentRegulars.length} Frequent Regulars
                  </span>
                  <span className="px-3 py-1.5 rounded-full bg-[#00A8C6]/12 text-[#007B91]">
                    {recentJoiners.length} Recent Joiners
                  </span>
                </div>
              </div>

              {members.length === 0 ? (
                <div className="bg-white rounded-[28px] p-10 text-center text-sm text-[#5C564E]">
                  No approved members listed yet.
                </div>
              ) : (
                <div className="space-y-8">
                  {/* 1. Host Highlight Section */}
                  {hostMembers.length > 0 && (
                    <section className="space-y-3">
                      <h3 className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#5C564E] px-1">
                        Club Host
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {hostMembers.map((m) => (
                          <div key={m.membershipId} className="bg-[#F7E7C8] rounded-[26px] p-5 sm:p-6 flex items-center gap-4">
                            <div className="w-14 h-14 rounded-2xl bg-[#00A8C6] text-white flex items-center justify-center font-extrabold text-base shrink-0">
                              {getInitials(m.userName)}
                            </div>
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-hero-display font-extrabold text-lg text-[#1A1816]">
                                  {m.userName}
                                </span>
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#1A1816] text-white text-[10px] font-bold">
                                  <ShieldCheck className="w-3 h-3 text-[#00A8C6]" />
                                  <span>Verified Host</span>
                                </span>
                              </div>
                              <div className="text-xs font-semibold text-[#5C564E] flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center gap-1 text-[#1A1816]">
                                  <MapPin className="w-3.5 h-3.5 text-[#00A8C6]" />
                                  {m.neighborhood || club.neighborhood}
                                </span>
                                <span>·</span>
                                <span>{m.sessionsAttended || 18} sessions hosted</span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}

                  {/* 2. Frequent Regulars */}
                  {frequentRegulars.length > 0 && (
                    <section className="space-y-3">
                      <h3 className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#5C564E] px-1">
                        Frequent Regulars ({frequentRegulars.length})
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {frequentRegulars.map((m) => (
                          <div key={m.membershipId} className="bg-white rounded-[24px] p-5 flex items-center gap-4">
                            <div className="w-12 h-12 rounded-2xl bg-[#1A1816] text-white flex items-center justify-center font-extrabold text-sm shrink-0">
                              {getInitials(m.userName)}
                            </div>

                            <div className="min-w-0 flex-1 space-y-1.5">
                              <div className="flex flex-wrap items-center justify-between gap-1.5">
                                <span className="font-display font-extrabold text-sm sm:text-base text-[#1A1816] truncate">
                                  {m.userName}
                                </span>
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F7E7C8] text-[#1A1816] text-[10px] font-extrabold shrink-0">
                                  <Flame className="w-3 h-3 text-[#00A8C6]" />
                                  <span>{m.sessionsAttended} drops</span>
                                </span>
                              </div>

                              <div className="text-xs font-medium text-[#5C564E] flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center gap-1">
                                  <MapPin className="w-3 h-3 text-[#00A8C6]" />
                                  {m.neighborhood || club.city}
                                </span>
                                {m.experienceLevel && (
                                  <span className="px-2 py-0.5 rounded-full bg-[#EFECE6] text-[#1A1816] text-[10px] font-bold">
                                    {m.experienceLevel}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}

                  {/* 3. Recent Joiners */}
                  {recentJoiners.length > 0 && (
                    <section className="space-y-3">
                      <div className="flex items-center justify-between px-1">
                        <h3 className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#5C564E] inline-flex items-center gap-1.5">
                          <UserPlus className="w-3.5 h-3.5 text-[#00A8C6]" />
                          <span>Recent Joiners ({recentJoiners.length})</span>
                        </h3>
                        <span className="text-xs text-[#5C564E]">You won&apos;t be the only new face</span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        {recentJoiners.map((m) => (
                          <div key={m.membershipId} className="bg-white rounded-[22px] p-4 flex items-center gap-3.5">
                            <div className="w-11 h-11 rounded-2xl bg-[#EFECE6] text-[#1A1816] flex items-center justify-center font-extrabold text-xs shrink-0">
                              {getInitials(m.userName)}
                            </div>

                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex items-center justify-between gap-1.5">
                                <span className="font-display font-extrabold text-sm text-[#1A1816] truncate">
                                  {m.userName}
                                </span>
                                <span className="px-2 py-0.5 rounded-full bg-[#00A8C6]/15 text-[#007B91] text-[10px] font-bold shrink-0">
                                  {(m.sessionsAttended || 0) === 0 ? 'New' : 'First-Timer'}
                                </span>
                              </div>
                              <div className="text-[11px] font-medium text-[#5C564E] flex items-center gap-1 truncate">
                                <MapPin className="w-3 h-3 text-[#00A8C6] shrink-0" />
                                <span className="truncate">
                                  {m.neighborhood || club.city}
                                  {m.comingSolo ? ' · Solo' : ''}
                                </span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}

                  {/* Footer Summary Pill */}
                  {remainingMemberCount > 0 && (
                    <div className="bg-[#EFECE6]/75 rounded-[24px] px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <span className="text-xs sm:text-sm font-bold text-[#1A1816]">
                        +{remainingMemberCount} more verified members in {club.name}
                      </span>
                      <span className="text-[11px] font-semibold text-[#5C564E]">
                        Profiles shown to members who opt in to the directory
                      </span>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* SHARE A MOMENT MODAL (FIELD NOTES) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {showMomentModal && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowMomentModal(false)}
                className="fixed inset-0 z-[110] bg-[#1A1816]/45 backdrop-blur-xs flex items-center justify-center p-4"
              >
                <motion.form
                  onSubmit={handleShareMoment}
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  onClick={(e) => e.stopPropagation()}
                  className="bg-white rounded-[32px] p-6 sm:p-7 w-full max-w-md space-y-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#00A8C6] block">
                        Member Field Notes
                      </span>
                      <h3 className="font-hero-display text-2xl font-extrabold text-[#1A1816]">
                        Share a Moment.
                      </h3>
                      <p className="text-xs text-[#5C564E]">
                        Post a candid frame from a recent {club.name} session.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowMomentModal(false)}
                      className="w-8 h-8 rounded-full bg-[#EFECE6] flex items-center justify-center cursor-pointer shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="space-y-4 text-xs">
                    <div className="space-y-2">
                      <label className="block font-bold uppercase tracking-wider text-[#5C564E]">
                        Choose Photo
                      </label>
                      <div className="grid grid-cols-4 gap-2">
                        {momentPresetImages.map((src) => (
                          <button
                            key={src}
                            type="button"
                            onClick={() => setMomentImage(src)}
                            className={`aspect-square rounded-2xl overflow-hidden cursor-pointer ${
                              momentImage === src ? 'ring-2 ring-[#00A8C6]' : 'opacity-75 hover:opacity-100'
                            }`}
                          >
                            <img src={src} alt="Preset" className="w-full h-full object-cover" />
                          </button>
                        ))}
                      </div>
                      <label className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#EFECE6] hover:bg-[#F7E7C8] text-[#1A1816] font-bold cursor-pointer transition-colors">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload from device</span>
                        <input type="file" accept="image/*" onChange={handleMomentFileChange} className="hidden" />
                      </label>
                    </div>

                    <div>
                      <label className="block font-bold uppercase tracking-wider text-[#5C564E] mb-1">
                        Caption *
                      </label>
                      <textarea
                        rows={2}
                        required
                        value={momentCaption}
                        onChange={(e) => setMomentCaption(e.target.value)}
                        placeholder="e.g. Best sunset rally yet — iced lime tonic after was elite!"
                        className="w-full px-4 py-2.5 rounded-2xl bg-[#EFECE6]/70 text-sm font-medium text-[#1A1816] focus:outline-none resize-none"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold uppercase tracking-wider text-[#5C564E] mb-1">
                          Session Date
                        </label>
                        <input
                          type="text"
                          value={momentDate}
                          onChange={(e) => setMomentDate(e.target.value)}
                          placeholder="SAT 15 NOV"
                          className="w-full px-4 py-2.5 rounded-2xl bg-[#EFECE6]/70 text-xs font-medium text-[#1A1816] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-bold uppercase tracking-wider text-[#5C564E] mb-1">
                          Who Went
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={100}
                          value={momentAttendees}
                          onChange={(e) => setMomentAttendees(e.target.value)}
                          className="w-full px-4 py-2.5 rounded-2xl bg-[#EFECE6]/70 text-xs font-medium text-[#1A1816] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-1 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowMomentModal(false)}
                      className="px-4 py-2.5 rounded-full bg-[#EFECE6] text-xs font-bold text-[#1A1816] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-6 py-2.5 rounded-full bg-[#1A1816] text-white text-xs font-bold cursor-pointer"
                    >
                      Post Moment
                    </button>
                  </div>
                </motion.form>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

    </div>
  );
};
