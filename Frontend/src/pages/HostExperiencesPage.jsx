import React, { useEffect, useMemo, useState } from 'react';
import {
  Sparkles,
  Plus,
  Calendar,
  MapPin,
  Users,
  ArrowRight,
  Search,
  Pencil,
  X,
  Check,
  Trash2,
  Image as ImageIcon,
  Clock
} from 'lucide-react';
import { motion } from 'framer-motion';
import { experienceApi, organizerApi } from '../server';
import {
  isUuid,
  VIBE_TAG_OPTIONS,
  toBackendVibeTagEnum,
  toUiVibeTagLabel,
  mapItineraryFromBackend,
  mapItineraryToBackend,
  mapExperienceFromBackend
} from '../lib/backendSync';

const URL_OR_MEDIA_REGEX = /^(https?:\/\/.+\..+|\/media\/.+)/i;

export const HostExperiencesPage = ({
  experiences = [],
  currentUser,
  onCreateExperience,
  onViewSessions,
  onUpdateExperience,
  showToast
}) => {
  const [hostOrganizerId, setHostOrganizerId] = useState(null);
  const [hostExperiences, setHostExperiences] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'LIVE' | 'DRAFT' | 'PAUSED'
  const [searchQuery, setSearchQuery] = useState('');
  const [editingExp, setEditingExp] = useState(null);
  const [editForm, setEditForm] = useState({
    title: '',
    description: '',
    coverImage: '',
    vibeTags: [],
    included: [],
    requirements: [],
    galleryImages: [],
    itinerary: []
  });
  const [editIncludedInput, setEditIncludedInput] = useState('');
  const [editReqInput, setEditReqInput] = useState('');
  const [editGalleryInput, setEditGalleryInput] = useState('');
  const [editErrors, setEditErrors] = useState({});
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    let active = true;
    if (isUuid(currentUser?.id)) {
      organizerApi
        .getByUserId(currentUser.id, currentUser?.token)
        .then(async (org) => {
          if (!active || !org?.organizerId) return;
          setHostOrganizerId(org.organizerId);
          const list = await experienceApi.getByOrganizerId(org.organizerId).catch(() => []);
          if (active && Array.isArray(list)) {
            setHostExperiences(list.map((raw) => mapExperienceFromBackend(raw, [])));
          }
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [currentUser?.id, currentUser?.token]);

  const catalog = useMemo(() => {
    if (isUuid(currentUser?.id)) {
      if (!hostOrganizerId) return [];
      const liveById = new Map(
        (experiences || [])
          .filter((exp) => exp.organizerId === hostOrganizerId || exp.host?.id === hostOrganizerId)
          .map((exp) => [exp.id, exp])
      );
      hostExperiences.forEach((draftOrExp) => {
        if (!liveById.has(draftOrExp.id)) {
          liveById.set(draftOrExp.id, draftOrExp);
        }
      });
      return Array.from(liveById.values());
    }
    const source = experiences || [];
    if (!hostOrganizerId) return source;
    const owned = source.filter(
      (exp) => exp.organizerId === hostOrganizerId || exp.host?.id === hostOrganizerId
    );
    return owned.length > 0 ? owned : source;
  }, [experiences, hostExperiences, hostOrganizerId, currentUser?.id]);

  const enriched = useMemo(
    () =>
      catalog.map((exp) => {
        const expSessions = Array.isArray(exp.sessions) ? exp.sessions : [];
        const openCount = expSessions.filter((s) => s.status === 'OPEN').length;
        const derivedStatus =
          exp.status === 'DRAFT'
            ? 'DRAFT'
            : openCount > 0
              ? 'LIVE'
              : expSessions.length > 0
                ? 'PAUSED'
                : 'DRAFT';
        const nextSess = expSessions.find((s) => s.status === 'OPEN') || expSessions[0];
        return { ...exp, derivedStatus, openCount, nextSess, totalSlots: expSessions.length };
      }),
    [catalog]
  );

  const statusCounts = useMemo(
    () => ({
      LIVE: enriched.filter((e) => e.derivedStatus === 'LIVE').length,
      DRAFT: enriched.filter((e) => e.derivedStatus === 'DRAFT').length,
      PAUSED: enriched.filter((e) => e.derivedStatus === 'PAUSED').length
    }),
    [enriched]
  );

  const filtered = enriched.filter((exp) => {
    if (statusFilter !== 'all' && exp.derivedStatus !== statusFilter) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      exp.title?.toLowerCase().includes(q) ||
      exp.location?.venueName?.toLowerCase().includes(q) ||
      exp.location?.city?.toLowerCase().includes(q)
    );
  });

  const handleOpenEdit = (exp) => {
    setEditingExp(exp);
    setEditForm({
      title: exp.title || '',
      description: exp.description || '',
      coverImage: exp.coverImage || exp.images?.[0] || '/media/exp-boardgames.jpg',
      vibeTags: Array.isArray(exp.vibeTags)
        ? exp.vibeTags.map(toUiVibeTagLabel).filter(Boolean).slice(0, 3)
        : [],
      included: Array.isArray(exp.included) ? [...exp.included] : [],
      requirements: Array.isArray(exp.requirements) ? [...exp.requirements] : [],
      galleryImages: Array.isArray(exp.galleryImages)
        ? [...exp.galleryImages]
        : Array.isArray(exp.images)
          ? exp.images.slice(1)
          : [],
      itinerary: Array.isArray(exp.itinerary)
        ? exp.itinerary.map((step, idx) => ({
            timeLabel: step.timeLabel || step.time || '',
            title: step.title || '',
            description: step.description || step.desc || '',
            sortOrder: step.sortOrder ?? idx + 1
          }))
        : []
    });
    setEditIncludedInput('');
    setEditReqInput('');
    setEditGalleryInput('');
    setEditErrors({});
  };

  const toggleEditVibe = (label) => {
    setEditForm((prev) => {
      const exists = prev.vibeTags.includes(label);
      if (exists) {
        return { ...prev, vibeTags: prev.vibeTags.filter((v) => v !== label) };
      }
      if (prev.vibeTags.length >= 3) {
        setEditErrors((e) => ({ ...e, vibeTags: 'You can pick up to 3 vibe tags.' }));
        return prev;
      }
      setEditErrors((e) => ({ ...e, vibeTags: '' }));
      return { ...prev, vibeTags: [...prev.vibeTags, label] };
    });
  };

  const handleAddEditChip = (field, rawVal, setInput, maxLen) => {
    const clean = String(rawVal || '').trim();
    if (!clean) {
      setEditErrors((e) => ({ ...e, [field]: 'Enter an item before adding.' }));
      return;
    }
    if (clean.length < 2 || clean.length > maxLen) {
      setEditErrors((e) => ({
        ...e,
        [field]: `Must be between 2 and ${maxLen} characters.`
      }));
      return;
    }
    if (editForm[field].some((x) => x.toLowerCase() === clean.toLowerCase())) {
      setEditErrors((e) => ({ ...e, [field]: 'This item is already added.' }));
      return;
    }
    setEditErrors((e) => ({ ...e, [field]: '' }));
    setEditForm((p) => ({ ...p, [field]: [...p[field], clean] }));
    setInput('');
  };

  const handleAddEditGalleryUrl = () => {
    const url = editGalleryInput.trim();
    if (!url) {
      setEditErrors((e) => ({ ...e, galleryImages: 'Paste an image URL first.' }));
      return;
    }
    if (!/^https?:\/\/.+\..+/i.test(url) || url.length > 500) {
      setEditErrors((e) => ({
        ...e,
        galleryImages: 'Enter a valid http(s):// image URL (max 500 chars).'
      }));
      return;
    }
    if (editForm.galleryImages.length >= 5) {
      setEditErrors((e) => ({ ...e, galleryImages: 'You can add up to 5 gallery photos.' }));
      return;
    }
    if (editForm.galleryImages.includes(url)) {
      setEditErrors((e) => ({ ...e, galleryImages: 'This photo is already in the gallery.' }));
      return;
    }
    setEditErrors((e) => ({ ...e, galleryImages: '' }));
    setEditForm((p) => ({ ...p, galleryImages: [...p.galleryImages, url] }));
    setEditGalleryInput('');
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingExp) return;

    const nextErr = {};
    const cleanTitle = editForm.title.trim();
    const cleanDesc = editForm.description.trim();
    const cleanCover = editForm.coverImage.trim();

    if (!cleanTitle || cleanTitle.length < 3) {
      nextErr.title = 'Title is required (at least 3 characters).';
    } else if (cleanTitle.length > 200) {
      nextErr.title = 'Title cannot exceed 200 characters.';
    }

    if (!cleanDesc || cleanDesc.length < 10) {
      nextErr.description = 'Description is required (at least 10 characters).';
    }

    if (cleanCover && (!URL_OR_MEDIA_REGEX.test(cleanCover) || cleanCover.length > 500)) {
      nextErr.coverImage = 'Enter a valid image URL starting with https:// or /media/.';
    }

    const itineraryRowErrors = {};
    editForm.itinerary.forEach((step, idx) => {
      const tLbl = String(step.timeLabel || '').trim();
      const sTitle = String(step.title || '').trim();
      const sDesc = String(step.description || '');
      if (!tLbl || tLbl.length > 30 || !sTitle || sTitle.length > 120 || sDesc.length > 400) {
        itineraryRowErrors[idx] =
          !tLbl
            ? 'Time label is required.'
            : tLbl.length > 30
              ? 'Time label max 30 chars.'
              : !sTitle
                ? 'Step title is required.'
                : sTitle.length > 120
                  ? 'Step title max 120 chars.'
                  : 'Step description max 400 chars.';
      }
    });
    if (Object.keys(itineraryRowErrors).length > 0) {
      nextErr.itineraryRows = itineraryRowErrors;
    }

    setEditErrors(nextErr);
    if (Object.keys(nextErr).length > 0) return;

    const backendVibes = editForm.vibeTags.map(toBackendVibeTagEnum).filter(Boolean);
    const backendItinerary = mapItineraryToBackend(editForm.itinerary);

    setSavingEdit(true);
    try {
      let updatedResp = null;
      if (isUuid(editingExp.id)) {
        updatedResp = await experienceApi.update(editingExp.id, {
          venueId: editingExp.venueId || null,
          title: cleanTitle,
          description: cleanDesc,
          coverImage: cleanCover || editingExp.coverImage || editingExp.images?.[0],
          vibeTags: backendVibes,
          included: editForm.included,
          requirements: editForm.requirements,
          galleryImages: editForm.galleryImages,
          itinerary: backendItinerary
        });
      }

      const combinedImages = [];
      const finalCover = updatedResp?.coverImage || cleanCover || editingExp.images?.[0];
      if (finalCover) combinedImages.push(finalCover);
      (updatedResp?.galleryImages || editForm.galleryImages).forEach((u) => {
        if (u && !combinedImages.includes(u)) combinedImages.push(u);
      });

      onUpdateExperience?.(editingExp.id, {
        title: updatedResp?.title || cleanTitle,
        description: updatedResp?.description || cleanDesc,
        coverImage: finalCover,
        galleryImages: updatedResp?.galleryImages || editForm.galleryImages,
        images: combinedImages.length > 0 ? combinedImages : editingExp.images,
        vibeTags: updatedResp?.vibeTags
          ? updatedResp.vibeTags.map(toUiVibeTagLabel)
          : editForm.vibeTags,
        included: updatedResp?.included || editForm.included,
        requirements: updatedResp?.requirements || editForm.requirements,
        itinerary: updatedResp?.itinerary
          ? mapItineraryFromBackend(updatedResp.itinerary)
          : mapItineraryFromBackend(backendItinerary)
      });
      setEditingExp(null);
      showToast?.('Experience template updated.');
    } catch (err) {
      showToast?.(err?.message || 'Could not update experience.', 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div className="w-full">
      {/* Seamless Warm-Sand Header Band matching Host Studio & Polls */}
      <section className="bg-[#F7E7C8] border-b border-[#E5DDD0] py-4 sm:py-5">
        <div className="w-full px-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5C564E] block">
              EXPERIENCE TEMPLATES
            </span>
            <h1 className="font-hero-display text-2xl sm:text-3xl font-extrabold text-[#1A1816]">
              Your Experiences<span className="text-[#00A8C6]">.</span>
            </h1>
            <p className="text-xs sm:text-sm text-[#5C564E]">
              Reusable experience templates—story, venue, photos, and pricing. Click any card to manage its weekend sessions.
            </p>
          </div>

          <button
            type="button"
            onClick={onCreateExperience}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-xs sm:text-sm font-bold shrink-0 cursor-pointer self-start sm:self-center"
          >
            <Plus className="w-4 h-4 text-[#F7E7C8]" />
            <span>New Experience</span>
          </button>
        </div>
      </section>

      <div className="bg-[#F9F9F7] py-8">
        <div className="w-full px-4 sm:px-6 space-y-6">

      {/* Filter & Search Bar */}
      <div className="bg-[#EFECE6] rounded-[24px] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 bg-white p-1.5 rounded-full self-start">
          {[
            { id: 'all', label: `All (${enriched.length})` },
            { id: 'LIVE', label: `Live (${statusCounts.LIVE})` },
            { id: 'DRAFT', label: `Draft (${statusCounts.DRAFT})` },
            { id: 'PAUSED', label: `Paused (${statusCounts.PAUSED})` }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-[#1A1816] text-white'
                  : 'text-[#5C564E] hover:text-[#1A1816]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-[#5C564E]" />
          <input
            type="text"
            placeholder="Search experiences or venues..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white border border-transparent focus:border-[#1A1816]/30 focus:outline-none text-xs text-[#1A1816]"
          />
        </div>
      </div>

      {/* Experience Catalog */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-[#1A1816]/8 rounded-[28px] p-12 text-center space-y-3">
          <Sparkles className="w-8 h-8 text-[#00A8C6] mx-auto" />
          <p className="text-sm font-bold text-[#1A1816]">No experiences match this filter</p>
          <p className="text-xs text-[#5C564E]">
            Create a new experience template or switch filters to see all listings.
          </p>
          <button
            type="button"
            onClick={onCreateExperience}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#1A1816] text-white text-xs font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#F7E7C8]" />
            <span>Create Experience</span>
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((exp) => (
            <motion.div
              key={exp.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white border border-[#1A1816]/8 rounded-[24px] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:border-[#1A1816]/20 transition-colors"
            >
              <div
                onClick={() => onViewSessions?.(exp.id)}
                className="flex items-start sm:items-center gap-4 min-w-0 flex-1 cursor-pointer"
              >
                <img
                  src={exp.images?.[0] || '/media/exp-boardgames.jpg'}
                  alt={exp.title}
                  className="w-20 h-20 rounded-2xl object-cover shrink-0 bg-[#EFECE6]"
                />

                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        exp.derivedStatus === 'LIVE'
                          ? 'bg-emerald-50 text-emerald-700'
                          : exp.derivedStatus === 'PAUSED'
                            ? 'bg-[#F7E7C8] text-[#1A1816]'
                            : 'bg-[#EFECE6] text-[#5C564E]'
                      }`}
                    >
                      {exp.derivedStatus === 'LIVE'
                        ? 'Live'
                        : exp.derivedStatus === 'PAUSED'
                          ? 'Paused'
                          : 'Draft'}
                    </span>
                    <span className="text-[11px] font-bold text-[#5C564E]">
                      {exp.categoryLabel || exp.category || 'Experience'}
                      {exp.nextSess?.price ? ` · ₹${exp.nextSess.price}` : ''}
                    </span>
                  </div>

                  <h2 className="font-display text-base sm:text-lg font-extrabold text-[#1A1816] leading-snug">
                    {exp.title}
                  </h2>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5C564E]">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#00A8C6]" />
                      {exp.location?.venueName || 'Venue'}, {exp.location?.city || 'Pune'}
                    </span>
                    {exp.nextSess?.capacity && (
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-[#00A8C6]" />
                        {exp.nextSess.capacity} seats / slot
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 font-semibold text-[#1A1816]">
                      <Calendar className="w-3.5 h-3.5 text-[#00A8C6]" />
                      {exp.totalSlots} {exp.totalSlots === 1 ? 'session' : 'sessions'}
                      {exp.nextSess ? ` · Next: ${exp.nextSess.date}` : ''}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleOpenEdit(exp)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full border border-[#1A1816]/15 hover:border-[#1A1816] text-xs font-bold text-[#1A1816] cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit Story</span>
                </button>
                <button
                  type="button"
                  onClick={() => onViewSessions?.(exp.id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-xs font-bold cursor-pointer"
                >
                  <span>View Sessions</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#F7E7C8]" />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Quick Edit Experience Modal */}
      {editingExp && (
        <div className="fixed inset-0 z-50 bg-[#1A1816]/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FAF9F6] border border-[#1A1816]/12 rounded-[28px] max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-7 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-hero-display text-xl font-extrabold text-[#1A1816]">
                  Edit Experience Template
                </h3>
                <p className="text-xs text-[#5C564E] mt-0.5">
                  Updates story, vibe tags, ticket inclusions, requirements, gallery, and itinerary.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingExp(null)}
                className="p-1.5 rounded-full hover:bg-[#EFECE6] text-[#5C564E] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} noValidate className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E] mb-1">
                  Experience Title *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Saturday Wheel Pottery & Courtyard Chai"
                  value={editForm.title}
                  onChange={(e) => {
                    setEditForm((p) => ({ ...p, title: e.target.value }));
                    setEditErrors((err) => ({ ...err, title: '' }));
                  }}
                  className={`w-full bg-white border rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#1A1816] focus:outline-none ${
                    editErrors.title ? 'border-[#C53030]' : 'border-[#1A1816]/15 focus:border-[#1A1816]'
                  }`}
                />
                {editErrors.title && (
                  <p className="mt-1 text-[11px] font-semibold text-[#C53030]">{editErrors.title}</p>
                )}
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E] mb-1">
                  Story &amp; What Guests Will Do *
                </label>
                <textarea
                  rows={3}
                  placeholder="Describe the session flow from welcome icebreaker to wrap-up..."
                  value={editForm.description}
                  onChange={(e) => {
                    setEditForm((p) => ({ ...p, description: e.target.value }));
                    setEditErrors((err) => ({ ...err, description: '' }));
                  }}
                  className={`w-full bg-white border rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#1A1816] focus:outline-none ${
                    editErrors.description
                      ? 'border-[#C53030]'
                      : 'border-[#1A1816]/15 focus:border-[#1A1816]'
                  }`}
                />
                {editErrors.description && (
                  <p className="mt-1 text-[11px] font-semibold text-[#C53030]">
                    {editErrors.description}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E] mb-1">
                  Cover Image URL
                </label>
                <input
                  type="url"
                  placeholder="https://images.unsplash.com/..."
                  value={editForm.coverImage}
                  onChange={(e) => {
                    setEditForm((p) => ({ ...p, coverImage: e.target.value }));
                    setEditErrors((err) => ({ ...err, coverImage: '' }));
                  }}
                  className={`w-full bg-white border rounded-xl px-3.5 py-2.5 text-xs font-mono text-[#1A1816] focus:outline-none ${
                    editErrors.coverImage
                      ? 'border-[#C53030]'
                      : 'border-[#1A1816]/15 focus:border-[#1A1816]'
                  }`}
                />
                {editErrors.coverImage && (
                  <p className="mt-1 text-[11px] font-semibold text-[#C53030]">
                    {editErrors.coverImage}
                  </p>
                )}
              </div>

              {/* Vibe Tags (Max 3) */}
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E]">
                  Vibe Tags (Pick up to 3)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {VIBE_TAG_OPTIONS.map((opt) => {
                    const active = editForm.vibeTags.includes(opt.label);
                    return (
                      <button
                        key={opt.enumValue}
                        type="button"
                        onClick={() => toggleEditVibe(opt.label)}
                        className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#F7E7C8] text-[#1A1816] ring-1 ring-[#1A1816]/25'
                            : 'bg-[#EFECE6] text-[#5C564E] hover:text-[#1A1816]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                {editErrors.vibeTags && (
                  <p className="text-[11px] font-semibold text-[#C53030]">{editErrors.vibeTags}</p>
                )}
              </div>

              {/* Ticket Inclusions (What's Included) */}
              <div className="space-y-2">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E]">
                  What&apos;s Included in the Ticket
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {editForm.included.map((item, idx) => (
                    <span
                      key={`${item}-${idx}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1A1816] text-white text-xs font-semibold"
                    >
                      <span>{item}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setEditForm((p) => ({
                            ...p,
                            included: p.included.filter((_, i) => i !== idx)
                          }))
                        }
                        className="hover:text-[#F7E7C8] cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="e.g. All terracotta clay, apron & kiln firing"
                    value={editIncludedInput}
                    onChange={(e) => setEditIncludedInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddEditChip('included', editIncludedInput, setEditIncludedInput, 150);
                      }
                    }}
                    className="flex-1 bg-white border border-[#1A1816]/15 rounded-xl px-3.5 py-2 text-xs text-[#1A1816]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      handleAddEditChip('included', editIncludedInput, setEditIncludedInput, 150)
                    }
                    className="px-3.5 py-2 rounded-xl bg-[#EFECE6] hover:bg-[#F7E7C8] text-xs font-bold text-[#1A1816] cursor-pointer"
                  >
                    + Add
                  </button>
                </div>
                {editErrors.included && (
                  <p className="text-[11px] font-semibold text-[#C53030]">{editErrors.included}</p>
                )}
              </div>

              {/* Before You Arrive / Requirements */}
              <div className="space-y-2">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E]">
                  Before You Arrive / Requirements
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {editForm.requirements.map((item, idx) => (
                    <span
                      key={`${item}-${idx}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F7E7C8] text-[#1A1816] text-xs font-semibold"
                    >
                      <span>{item}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setEditForm((p) => ({
                            ...p,
                            requirements: p.requirements.filter((_, i) => i !== idx)
                          }))
                        }
                        className="hover:text-[#C53030] cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="e.g. Wear comfortable shoes & carry a 1L water bottle"
                    value={editReqInput}
                    onChange={(e) => setEditReqInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddEditChip('requirements', editReqInput, setEditReqInput, 200);
                      }
                    }}
                    className="flex-1 bg-white border border-[#1A1816]/15 rounded-xl px-3.5 py-2 text-xs text-[#1A1816]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      handleAddEditChip('requirements', editReqInput, setEditReqInput, 200)
                    }
                    className="px-3.5 py-2 rounded-xl bg-[#EFECE6] hover:bg-[#F7E7C8] text-xs font-bold text-[#1A1816] cursor-pointer"
                  >
                    + Add
                  </button>
                </div>
                {editErrors.requirements && (
                  <p className="text-[11px] font-semibold text-[#C53030]">
                    {editErrors.requirements}
                  </p>
                )}
              </div>

              {/* Extra Gallery Images */}
              <div className="space-y-2">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E] flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-[#00A8C6]" />
                  <span>Extra Gallery Photos (Up to 5 URLs)</span>
                </label>
                {editForm.galleryImages.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {editForm.galleryImages.map((url, idx) => (
                      <div key={url} className="relative w-16 h-16 rounded-xl overflow-hidden border border-[#1A1816]/12">
                        <img src={url} alt={`Gallery ${idx + 1}`} className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() =>
                            setEditForm((p) => ({
                              ...p,
                              galleryImages: p.galleryImages.filter((_, i) => i !== idx)
                            }))
                          }
                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-[#1A1816]/80 text-white flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex gap-2">
                  <input
                    type="url"
                    placeholder="Paste extra activity photo URL (https://...)"
                    value={editGalleryInput}
                    onChange={(e) => setEditGalleryInput(e.target.value)}
                    className="flex-1 bg-white border border-[#1A1816]/15 rounded-xl px-3.5 py-2 text-xs font-mono text-[#1A1816]"
                  />
                  <button
                    type="button"
                    onClick={handleAddEditGalleryUrl}
                    className="px-3.5 py-2 rounded-xl bg-[#EFECE6] hover:bg-[#F7E7C8] text-xs font-bold text-[#1A1816] cursor-pointer"
                  >
                    + Add Photo
                  </button>
                </div>
                {editErrors.galleryImages && (
                  <p className="text-[11px] font-semibold text-[#C53030]">
                    {editErrors.galleryImages}
                  </p>
                )}
              </div>

              {/* Activity Itinerary Steps */}
              <div className="space-y-2.5 pt-2 border-t border-[#EFECE6]">
                <div className="flex items-center justify-between">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E] flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#00A8C6]" />
                    <span>Activity Itinerary Steps</span>
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setEditForm((p) => ({
                        ...p,
                        itinerary: [
                          ...p.itinerary,
                          {
                            timeLabel: '',
                            title: '',
                            description: '',
                            sortOrder: p.itinerary.length + 1
                          }
                        ]
                      }))
                    }
                    className="px-3 py-1 rounded-full bg-[#EFECE6] hover:bg-[#F7E7C8] text-[11px] font-bold text-[#1A1816] cursor-pointer"
                  >
                    + Add Step
                  </button>
                </div>

                {editForm.itinerary.map((step, idx) => (
                  <div
                    key={idx}
                    className="bg-white border border-[#1A1816]/10 rounded-2xl p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-extrabold text-[#00A8C6]">
                        Step {idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setEditForm((p) => ({
                            ...p,
                            itinerary: p.itinerary.filter((_, i) => i !== idx)
                          }))
                        }
                        className="p-1 text-[#5C564E] hover:text-[#C53030] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        placeholder="e.g. First 20 mins"
                        value={step.timeLabel}
                        onChange={(e) =>
                          setEditForm((p) => ({
                            ...p,
                            itinerary: p.itinerary.map((it, i) =>
                              i === idx ? { ...it, timeLabel: e.target.value } : it
                            )
                          }))
                        }
                        className="bg-[#FAF9F6] border border-[#1A1816]/12 rounded-xl px-3 py-2 text-xs font-semibold text-[#1A1816]"
                      />
                      <input
                        type="text"
                        placeholder="e.g. Welcome chai & warm-up"
                        value={step.title}
                        onChange={(e) =>
                          setEditForm((p) => ({
                            ...p,
                            itinerary: p.itinerary.map((it, i) =>
                              i === idx ? { ...it, title: e.target.value } : it
                            )
                          }))
                        }
                        className="sm:col-span-2 bg-[#FAF9F6] border border-[#1A1816]/12 rounded-xl px-3 py-2 text-xs font-semibold text-[#1A1816]"
                      />
                    </div>
                    <input
                      type="text"
                      placeholder="e.g. Meet at the studio gate, tie on aprons, and do an easy 5-min icebreaker."
                      value={step.description}
                      onChange={(e) =>
                        setEditForm((p) => ({
                          ...p,
                          itinerary: p.itinerary.map((it, i) =>
                            i === idx ? { ...it, description: e.target.value } : it
                          )
                        }))
                      }
                      className="w-full bg-[#FAF9F6] border border-[#1A1816]/12 rounded-xl px-3 py-2 text-xs text-[#1A1816]"
                    />
                    {editErrors.itineraryRows?.[idx] && (
                      <p className="text-[11px] font-semibold text-[#C53030]">
                        {editErrors.itineraryRows[idx]}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingExp(null)}
                  className="px-4 py-2 rounded-full border border-[#1A1816]/15 text-xs font-bold text-[#5C564E] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#1A1816] text-white text-xs font-bold disabled:opacity-60 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5 text-[#00A8C6]" />
                  <span>{savingEdit ? 'Saving...' : 'Save Changes'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
        </div>
      </div>
    </div>
  );
};
