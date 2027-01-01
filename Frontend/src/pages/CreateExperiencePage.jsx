import React, { useState, useEffect } from 'react';
import {
  MapPin, ShieldCheck, CheckCircle2, Users, Calendar, Heart, Eye, Phone,
  Image as ImageIcon, AlertCircle, ArrowRight, ArrowLeft, Plus, ChevronDown, X, Trash2, Check
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '../components/Button';
import { BrandLogo } from '../components/BrandLogo';
import { MorphingButton } from '../components/watermelon/MorphingButton';
import { CarouselSlider } from '../components/watermelon/CarouselSlider';
import { TiltCard3D } from '../components/TiltCard3D';
import { CATEGORIES } from '../constants/categories';
import { experienceApi, organizerApi, venueApi, venueImageApi } from '../server';
import {
  isUuid,
  toBackendUuid,
  getDefaultVenueUuid,
  saveExperienceMeta,
  mapExperienceFromBackend,
  isNetworkOfflineError,
  VIBE_TAG_OPTIONS,
  toBackendVibeTagEnum,
  toBackendCategoryEnum,
  mapItineraryToBackend,
  mapItineraryFromBackend
} from '../lib/backendSync';

const VIBE_TAG_PRESETS = VIBE_TAG_OPTIONS.map((v) => v.label);

// Strictly ticket/activity inclusions (physical facilities stay on Venue.amenities)
const DEFAULT_INCLUDED = [
  'All Materials & Gear',
  'Guided Instruction',
  'Welcome Chai / Coffee',
  'Light Snacks & Refreshments',
  'Tasting Menu / Samples',
  'Take-Home Creation',
  'Equipment / Court Rental',
  'Safety Gear & First Aid',
  'Curated Prompts / Games',
  'Digital Group Photos',
  'Entry / Trail Permits',
  'Printed Workbook / Guide'
];

const DEFAULT_REQUIREMENTS = [
  'Comfortable clothing',
  'Closed-toe or trekking shoes',
  'Bring a water bottle',
  'Arrive 10 mins early',
  'No prior experience needed',
  'Carry valid Govt. ID',
  'Bring your own yoga mat',
  'Carry sun protection / cap',
  '18+ cohort only',
  'Light jacket for evening'
];

const URL_OR_MEDIA_REGEX = /^(https?:\/\/.+\..+|\/media\/.+)/i;

const VISIBILITY_OPTIONS = [
  { id: 'PUBLIC', label: 'Public', desc: 'Listed on Discover for everyone' },
  { id: 'MEMBERS', label: 'Verified Members', desc: 'Only verified accounts can book' },
  { id: 'PRIVATE', label: 'Private Link', desc: 'Hidden from search, invite only' }
];

const GUIDE_STEPS = [
  { id: 1, num: '01', title: 'Story & Vibe' },
  { id: 2, num: '02', title: 'Venue & Publish' }
];

const VENUE_TYPE_OPTIONS = [
  { value: 'WORKSHOP_STUDIO', label: 'Workshop / Craft Studio' },
  { value: 'WELLNESS_STUDIO', label: 'Wellness / Yoga Studio' },
  { value: 'HOME_STUDIO', label: 'Home Studio / Private Space' },
  { value: 'CAFE', label: 'Cafe / Coffee Space' },
  { value: 'ROOFTOP_OR_TERRACE', label: 'Rooftop / Terrace' },
  { value: 'OUTDOOR_LOCATION', label: 'Outdoor Location / Trailhead' },
  { value: 'FARM_OR_RETREAT', label: 'Farm / Nature Retreat' },
  { value: 'CULTURAL_SPACE', label: 'Gallery / Bookstore / Cultural Space' },
  { value: 'SPORTS_FACILITY', label: 'Sports & Fitness Facility' },
  { value: 'EVENT_SPACE', label: 'Event Space / Hall' },
  { value: 'CO_WORKING_SPACE', label: 'Co-working Space' },
  { value: 'RESTAURANT', label: 'Restaurant / Kitchen' },
  { value: 'AUDITORIUM', label: 'Auditorium' },
  { value: 'OTHER', label: 'Other' }
];

const readTempExperienceDraft = (storageKey) => {
  if (typeof window === 'undefined' || !storageKey) return null;
  try {
    const raw = window.sessionStorage.getItem(storageKey);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const CreateExperiencePage = ({ onBack, onViewChange, onExperienceCreated, currentUser }) => {
  const draftStorageKey = `weekend_create_exp_draft_${currentUser?.id || 'guest'}`;
  const initialDraft = readTempExperienceDraft(draftStorageKey);

  const [activeStep, setActiveStep] = useState(
    initialDraft?.activeStep === 2 ? 2 : 1
  );
  const hostDisplayName = currentUser?.name || 'You · Founding Host';

  // Step 1: The Vibe
  const [title, setTitle] = useState(initialDraft?.title || '');
  const [categoryId, setCategoryId] = useState(initialDraft?.categoryId || '');
  const [customCategory, setCustomCategory] = useState(initialDraft?.customCategory || '');
  const [vibeTags, setVibeTags] = useState(
    Array.isArray(initialDraft?.vibeTags) ? initialDraft.vibeTags : []
  );
  const [availableVibeTags, setAvailableVibeTags] = useState(
    Array.isArray(initialDraft?.availableVibeTags) && initialDraft.availableVibeTags.length > 0
      ? initialDraft.availableVibeTags
      : VIBE_TAG_PRESETS
  );
  const [customVibeInput, setCustomVibeInput] = useState('');
  const [description, setDescription] = useState(initialDraft?.description || '');
  const [coverImage, setCoverImage] = useState(initialDraft?.coverImage || '');
  const [galleryImages, setGalleryImages] = useState(
    Array.isArray(initialDraft?.galleryImages) ? initialDraft.galleryImages : []
  );
  const [galleryUrlInput, setGalleryUrlInput] = useState('');

  // Step 2: Saved Venue, Ticket Inclusions, Requirements, Itinerary & Publish
  const [hostOrganizerId, setHostOrganizerId] = useState(null);
  const [hostOrganizer, setHostOrganizer] = useState(null);
  const [hostVerificationStatus, setHostVerificationStatus] = useState('PENDING');
  const [savedVenues, setSavedVenues] = useState([]);
  const [venueImagesById, setVenueImagesById] = useState({});
  const [loadingVenues, setLoadingVenues] = useState(false);
  const [venueLoadError, setVenueLoadError] = useState('');
  const [selectedVenueId, setSelectedVenueId] = useState(initialDraft?.selectedVenueId || '');

  const [venueName, setVenueName] = useState('');
  const [city, setCity] = useState('Pune');
  const [address, setAddress] = useState('');
  const [latitude, setLatitude] = useState('18.5284');
  const [longitude, setLongitude] = useState('73.8188');
  const [availablePerks, setAvailablePerks] = useState(
    Array.isArray(initialDraft?.availablePerks) && initialDraft.availablePerks.length > 0
      ? initialDraft.availablePerks
      : DEFAULT_INCLUDED
  );
  const [selectedPerks, setSelectedPerks] = useState(
    Array.isArray(initialDraft?.selectedPerks) ? initialDraft.selectedPerks : []
  );
  const [customPerkInput, setCustomPerkInput] = useState('');

  const [availableRequirements, setAvailableRequirements] = useState(
    Array.isArray(initialDraft?.availableRequirements) && initialDraft.availableRequirements.length > 0
      ? initialDraft.availableRequirements
      : DEFAULT_REQUIREMENTS
  );
  const [selectedRequirements, setSelectedRequirements] = useState(
    Array.isArray(initialDraft?.selectedRequirements) ? initialDraft.selectedRequirements : []
  );
  const [customRequirementInput, setCustomRequirementInput] = useState('');

  const [itineraryItems, setItineraryItems] = useState(
    Array.isArray(initialDraft?.itineraryItems) ? initialDraft.itineraryItems : []
  );

  // Publish visibility (Experience entity)
  const [visibility, setVisibility] = useState(initialDraft?.visibility || 'PUBLIC');

  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [showFullPreviewModal, setShowFullPreviewModal] = useState(false);

  const persistTempDraft = () => {
    if (typeof window === 'undefined') return;
    try {
      window.sessionStorage.setItem(
        draftStorageKey,
        JSON.stringify({
          activeStep,
          title,
          categoryId,
          customCategory,
          vibeTags,
          availableVibeTags,
          description,
          coverImage,
          galleryImages,
          selectedVenueId,
          availablePerks,
          selectedPerks,
          availableRequirements,
          selectedRequirements,
          itineraryItems,
          visibility
        })
      );
    } catch {
      // ignore storage quota errors
    }
  };

  const clearTempDraft = () => {
    if (typeof window === 'undefined') return;
    try {
      window.sessionStorage.removeItem(draftStorageKey);
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    persistTempDraft();
  }, [
    draftStorageKey,
    activeStep,
    title,
    categoryId,
    customCategory,
    vibeTags,
    availableVibeTags,
    description,
    coverImage,
    galleryImages,
    selectedVenueId,
    availablePerks,
    selectedPerks,
    availableRequirements,
    selectedRequirements,
    itineraryItems,
    visibility
  ]);

  // Allow Escape key to dismiss the Full Guest Preview
  useEffect(() => {
    if (!showFullPreviewModal) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setShowFullPreviewModal(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showFullPreviewModal]);

  const loadHostVenues = async (isMountedCheck = () => true) => {
    if (!isUuid(currentUser?.id)) return;
    setLoadingVenues(true);
    setVenueLoadError('');
    try {
      const org = await organizerApi.getByUserId(currentUser.id, currentUser?.token);
      if (!isMountedCheck() || !org?.organizerId) return;
      setHostOrganizer(org);
      setHostOrganizerId(org.organizerId);
      if (org?.verificationStatus) {
        setHostVerificationStatus(org.verificationStatus);
      }

      let list;
      try {
        list = await venueApi.getByOrganizerId(org.organizerId, currentUser?.token);
      } catch {
        // Retry once cleanly in case organizer-service/venue-service Eureka sync is still warming up
        await new Promise((r) => setTimeout(r, 1500));
        list = await venueApi.getByOrganizerId(org.organizerId, currentUser?.token);
      }

      if (!isMountedCheck()) return;
      const activeList = (Array.isArray(list) ? list : []).filter((v) => v.venueStatus === 'ACTIVE');
      setSavedVenues(activeList);

      if (activeList.length > 0) {
        const imgEntries = await Promise.all(
          activeList.map(async (v) => {
            const imgs = await venueImageApi.getByVenueId(v.venueId, currentUser?.token).catch(() => []);
            return [v.venueId, Array.isArray(imgs) ? imgs : []];
          })
        );
        if (isMountedCheck()) {
          setVenueImagesById(Object.fromEntries(imgEntries));
        }
        const preferred = activeList.find((v) => v.venueId === selectedVenueId) || activeList[0];
        setSelectedVenueId(preferred.venueId);
        setVenueName(preferred.venueName || '');
        setCity(preferred.city || 'Pune');
        setAddress(preferred.address || '');
        if (preferred.latitude != null) setLatitude(String(preferred.latitude));
        if (preferred.longitude != null) setLongitude(String(preferred.longitude));
      }
    } catch (err) {
      if (isMountedCheck()) {
        setVenueLoadError(err?.message || 'Could not load your saved venues right now.');
      }
    } finally {
      if (isMountedCheck()) setLoadingVenues(false);
    }
  };

  // Load Host's Organizer ID, Saved Venues & Venue Images
  useEffect(() => {
    let active = true;
    loadHostVenues(() => active);
    return () => {
      active = false;
    };
  }, [currentUser?.id, currentUser?.token]);

  const selectedVenue = savedVenues.find((v) => v.venueId === selectedVenueId) || null;
  const selectedVenueImages = selectedVenue ? (venueImagesById[selectedVenue.venueId] || []) : [];

  const handleSelectSavedVenue = (v) => {
    setSelectedVenueId(v.venueId);
    setVenueName(v.venueName || '');
    setCity(v.city || 'Pune');
    setAddress(v.address || '');
    if (v.latitude != null) setLatitude(String(v.latitude));
    if (v.longitude != null) setLongitude(String(v.longitude));
    setFieldErrors((prev) => ({ ...prev, venue: '' }));
  };

  const handleGoToHostVenues = () => {
    persistTempDraft();
    onViewChange?.('profile', 'venues');
  };

  const currentCategory = !categoryId
    ? 'Category'
    : categoryId === 'other' && customCategory.trim()
      ? customCategory.trim()
      : CATEGORIES.find((c) => c.id === categoryId)?.name || 'Other';
  const isHostVerified = hostVerificationStatus === 'VERIFIED';

  const handleCitySelect = (nextCity) => {
    setCity(nextCity);
    if (nextCity === 'Mumbai') {
      setLatitude('19.0596');
      setLongitude('72.8295');
    } else {
      setLatitude('18.5284');
      setLongitude('73.8188');
    }
  };

  const togglePerk = (perk) => {
    setSelectedPerks((prev) =>
      prev.includes(perk) ? prev.filter((item) => item !== perk) : [...prev, perk]
    );
    setFieldErrors((prev) => ({ ...prev, included: '' }));
  };

  const toggleRequirement = (req) => {
    setSelectedRequirements((prev) =>
      prev.includes(req) ? prev.filter((item) => item !== req) : [...prev, req]
    );
    setFieldErrors((prev) => ({ ...prev, requirements: '' }));
  };

  const toggleVibeTag = (tag) => {
    setVibeTags((prev) => {
      if (prev.includes(tag)) {
        setFieldErrors((e) => ({ ...e, vibeTags: '' }));
        return prev.filter((item) => item !== tag);
      }
      if (prev.length >= 3) {
        setFieldErrors((e) => ({ ...e, vibeTags: 'You can pick up to 3 vibe tags.' }));
        return prev;
      }
      setFieldErrors((e) => ({ ...e, vibeTags: '' }));
      return [...prev, tag];
    });
  };

  const handleAddCustomVibeTag = () => {
    const clean = customVibeInput.trim();
    if (!clean) {
      setFieldErrors((e) => ({ ...e, vibeTags: 'Enter a vibe tag before clicking Add.' }));
      return;
    }
    if (clean.length < 2 || clean.length > 40) {
      setFieldErrors((e) => ({
        ...e,
        vibeTags: 'Vibe tag must be between 2 and 40 characters.'
      }));
      return;
    }
    if (!availableVibeTags.some((t) => t.toLowerCase() === clean.toLowerCase())) {
      setAvailableVibeTags((prev) => [...prev, clean]);
    }
    if (!vibeTags.some((t) => t.toLowerCase() === clean.toLowerCase())) {
      if (vibeTags.length >= 3) {
        setFieldErrors((e) => ({
          ...e,
          vibeTags: 'You can pick up to 3 vibe tags. Deselect one first.'
        }));
        return;
      }
      setVibeTags((prev) => [...prev, clean]);
    }
    setFieldErrors((e) => ({ ...e, vibeTags: '' }));
    setCustomVibeInput('');
  };

  const handleAddGalleryImage = () => {
    const clean = galleryUrlInput.trim();
    if (!clean) {
      setFieldErrors((e) => ({ ...e, gallery: 'Paste an image URL starting with https:// first.' }));
      return;
    }
    if (!/^https?:\/\/.+\..+/i.test(clean) || clean.length > 500) {
      setFieldErrors((e) => ({
        ...e,
        gallery: 'Enter a valid http(s):// photo URL (max 500 characters).'
      }));
      return;
    }
    if (galleryImages.length >= 5) {
      setFieldErrors((e) => ({ ...e, gallery: 'You can add up to 5 extra gallery photos.' }));
      return;
    }
    if (clean === coverImage || galleryImages.includes(clean)) {
      setFieldErrors((e) => ({ ...e, gallery: 'This image URL is already added.' }));
      return;
    }
    setFieldErrors((e) => ({ ...e, gallery: '' }));
    setGalleryImages((prev) => [...prev, clean]);
    setGalleryUrlInput('');
  };

  const handleAddCustomPerk = () => {
    const clean = customPerkInput.trim();
    if (!clean) {
      setFieldErrors((e) => ({ ...e, included: 'Enter what is included before clicking Add.' }));
      return;
    }
    if (clean.length < 2 || clean.length > 150) {
      setFieldErrors((e) => ({
        ...e,
        included: 'Included item must be between 2 and 150 characters.'
      }));
      return;
    }
    setFieldErrors((e) => ({ ...e, included: '' }));
    if (!availablePerks.some((p) => p.toLowerCase() === clean.toLowerCase())) {
      setAvailablePerks((prev) => [...prev, clean]);
    }
    if (!selectedPerks.some((p) => p.toLowerCase() === clean.toLowerCase())) {
      setSelectedPerks((prev) => [...prev, clean]);
    }
    setCustomPerkInput('');
  };

  const handleAddCustomRequirement = () => {
    const clean = customRequirementInput.trim();
    if (!clean) {
      setFieldErrors((e) => ({
        ...e,
        requirements: 'Enter a guest preparation note before clicking Add.'
      }));
      return;
    }
    if (clean.length < 2 || clean.length > 200) {
      setFieldErrors((e) => ({
        ...e,
        requirements: 'Requirement note must be between 2 and 200 characters.'
      }));
      return;
    }
    setFieldErrors((e) => ({ ...e, requirements: '' }));
    if (!availableRequirements.some((r) => r.toLowerCase() === clean.toLowerCase())) {
      setAvailableRequirements((prev) => [...prev, clean]);
    }
    if (!selectedRequirements.some((r) => r.toLowerCase() === clean.toLowerCase())) {
      setSelectedRequirements((prev) => [...prev, clean]);
    }
    setCustomRequirementInput('');
  };

  const validateStep1Fields = () => {
    const errs = {};
    const cleanTitle = title.trim();
    const cleanDesc = description.trim();
    const cleanCover = coverImage.trim();

    if (!cleanTitle || cleanTitle.length < 3) {
      errs.title = 'Experience title is mandatory (at least 3 characters).';
    } else if (cleanTitle.length > 200) {
      errs.title = 'Experience title cannot exceed 200 characters.';
    }

    if (!categoryId) {
      errs.category = 'Please choose a category.';
    } else if (categoryId === 'other') {
      const cleanCustom = customCategory.trim();
      if (!cleanCustom || cleanCustom.length < 2) {
        errs.customCategory = 'Enter a custom category name (at least 2 characters).';
      } else if (cleanCustom.length > 40) {
        errs.customCategory = 'Custom category cannot exceed 40 characters.';
      }
    }

    if (!cleanDesc || cleanDesc.length < 10) {
      errs.description = 'Description is mandatory (at least 10 characters).';
    } else if (cleanDesc.length > 2000) {
      errs.description = 'Description cannot exceed 2000 characters.';
    }

    if (!cleanCover || !URL_OR_MEDIA_REGEX.test(cleanCover) || cleanCover.length > 500) {
      errs.coverImage = 'Select a cover preset or enter a valid https:// image URL (max 500 chars).';
    }

    return errs;
  };

  const validateStep2Fields = (status = 'PUBLISHED') => {
    const errs = {};
    if (status === 'PUBLISHED' && !selectedVenue && (!venueName.trim() || !address.trim())) {
      errs.venue = 'Please select a saved venue (or add one) before publishing.';
    }

    const rowErrors = {};
    itineraryItems.forEach((step, idx) => {
      const tLbl = String(step.timeLabel || '').trim();
      const sTitle = String(step.title || '').trim();
      const sDesc = String(step.description || '');
      if (!tLbl) {
        rowErrors[idx] = 'Time label is required (e.g. First 20 mins).';
      } else if (tLbl.length > 30) {
        rowErrors[idx] = 'Time label cannot exceed 30 characters.';
      } else if (!sTitle) {
        rowErrors[idx] = 'Step title is required.';
      } else if (sTitle.length > 120) {
        rowErrors[idx] = 'Step title cannot exceed 120 characters.';
      } else if (sDesc.length > 400) {
        rowErrors[idx] = 'Step description cannot exceed 400 characters.';
      }
    });
    if (Object.keys(rowErrors).length > 0) {
      errs.itineraryRows = rowErrors;
    }

    return errs;
  };

  const handleStepNext = () => {
    setFormError('');
    if (activeStep === 1) {
      const step1Errs = validateStep1Fields();
      setFieldErrors((prev) => ({
        ...prev,
        title: step1Errs.title || '',
        category: step1Errs.category || '',
        customCategory: step1Errs.customCategory || '',
        description: step1Errs.description || '',
        coverImage: step1Errs.coverImage || ''
      }));
      if (Object.keys(step1Errs).length > 0) {
        setFormError(Object.values(step1Errs)[0]);
        return;
      }
    }
    setActiveStep((prev) => Math.min(2, prev + 1));
  };

  const handleSubmit = async (e, status = 'PUBLISHED') => {
    if (e && e.preventDefault) e.preventDefault();
    setFormError('');

    const step1Errs =
      status === 'PUBLISHED'
        ? validateStep1Fields()
        : !title.trim() || title.trim().length < 3
          ? { title: 'Experience title is mandatory (at least 3 characters).' }
          : {};

    const step2Errs = status === 'PUBLISHED' ? validateStep2Fields('PUBLISHED') : validateStep2Fields('DRAFT');

    const mergedErrs = { ...step1Errs, ...step2Errs };
    setFieldErrors(mergedErrs);

    if (Object.keys(step1Errs).length > 0) {
      setActiveStep(1);
      setFormError(Object.values(step1Errs)[0]);
      if (status === 'PUBLISHED') throw new Error('Validation failed');
      return;
    }
    if (Object.keys(step2Errs).length > 0) {
      setActiveStep(2);
      const firstMsg = step2Errs.itineraryRows
        ? 'Fix the highlighted itinerary step fields before saving.'
        : Object.values(step2Errs)[0];
      setFormError(firstMsg);
      if (status === 'PUBLISHED') throw new Error('Validation failed');
      return;
    }

    const backendVibeTags = vibeTags.map(toBackendVibeTagEnum).filter(Boolean);
    const backendItinerary = mapItineraryToBackend(itineraryItems);
    const combinedImages = [coverImage.trim(), ...galleryImages].filter(Boolean);
    const venueFacilities = Array.isArray(selectedVenue?.amenities) && selectedVenue.amenities.length > 0
      ? selectedVenue.amenities
      : ['Verified Venue'];

    const richMeta = {
      tagline: title.trim(),
      category: categoryId,
      customCategory: categoryId === 'other' ? customCategory.trim() : '',
      categoryLabel: currentCategory,
      visibility,
      status,
      approvalStatus: 'APPROVED',
      urgencyBadge: vibeTags[0] || 'Pull up solo',
      vibeTags: vibeTags.length > 0 ? vibeTags : ['Pull up solo', 'Zero gatekeeping'],
      included: selectedPerks,
      location: {
        venueName: selectedVenue?.venueName || venueName.trim() || 'Trailhead Reserve',
        address: selectedVenue?.address || address.trim() || 'Off Main Road',
        city: selectedVenue?.city || city,
        coordinates: {
          lat: Number(selectedVenue?.latitude ?? latitude) || 18.5284,
          lng: Number(selectedVenue?.longitude ?? longitude) || 73.8188
        },
        amenities: venueFacilities
      },
      host: {
        id: currentUser?.id || 'host-1',
        name: hostDisplayName,
        title: 'Founding Local Host',
        avatar: '/media/host-community.jpg',
        bio: 'Local weekend creator and community host.',
        isVerified: isHostVerified,
        badge: isHostVerified ? 'Verified Host' : 'Verification Pending'
      },
      coverImage: coverImage.trim(),
      galleryImages,
      images: combinedImages,
      description: description.trim() || title.trim(),
      requirements: selectedRequirements,
      itinerary: mapItineraryFromBackend(backendItinerary),
      reviews: []
    };

    try {
      const backendResp = await experienceApi.create({
        organizerId: hostOrganizerId || toBackendUuid(currentUser?.id, 'HOST'),
        category: toBackendCategoryEnum(categoryId),
        customCategory: categoryId === 'other' ? customCategory.trim() : null,
        venueId: selectedVenue?.venueId || getDefaultVenueUuid(),
        title: title.trim(),
        description: description.trim() || title.trim(),
        coverImage: coverImage.trim(),
        vibeTags: backendVibeTags,
        included: selectedPerks,
        requirements: selectedRequirements,
        galleryImages,
        itinerary: backendItinerary,
        visibility: visibility || 'PUBLIC',
        status: status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT'
      });

      const createdId = backendResp.experienceId || backendResp.id;
      saveExperienceMeta(createdId, richMeta);
      clearTempDraft();
      const newExp = mapExperienceFromBackend(backendResp, [], richMeta);
      onExperienceCreated(newExp);
      return;
    } catch (err) {
      if (!isNetworkOfflineError(err)) {
        setFormError(err.message || 'Could not save experience to backend.');
        throw err;
      }
    }

    const fallbackExp = {
      id: `exp-${Date.now()}`,
      title: title.trim(),
      sessions: [],
      ...richMeta
    };
    clearTempDraft();
    onExperienceCreated(fallbackExp);
  };

  const inputClass =
    'w-full px-4 py-3.5 rounded-2xl bg-[#EFECE6]/70 border border-[#1A1816]/15 focus:border-[#1A1816]/45 focus:bg-white focus:outline-none text-sm text-[#1A1816] font-medium transition-all duration-150';
  const labelClass = 'block text-xs font-bold uppercase tracking-wider text-[#5C564E] mb-2';

  const readinessFields = [
    title.trim(),
    description.trim(),
    coverImage.trim(),
    selectedVenue || venueName.trim() ? 'venue' : '',
    vibeTags.length > 0 ? 'vibes' : ''
  ];
  const readinessPercent = Math.round((readinessFields.filter(Boolean).length / 5) * 100);

  return (
    <div className="min-h-screen bg-[#FAF9F6]">
      {/* Minimal Distraction-Free Focus Header */}
      <header className="border-b border-[#1A1816]/8 bg-white/90 backdrop-blur-md px-5 sm:px-8 lg:px-10 h-16 flex items-center justify-between">
        <BrandLogo variant="default" size="nav" showSubtitle={false} />
        <button
          type="button"
          onClick={() => {
            clearTempDraft();
            if (onBack) onBack();
            else onViewChange?.('host-experiences');
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#1A1816]/15 hover:border-[#1A1816] text-xs font-bold text-[#1A1816] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Experiences</span>
        </button>
      </header>

      <div className="w-full max-w-[1800px] mx-auto px-5 sm:px-8 lg:px-10 pt-5 pb-10 space-y-5">
      {/* Sleek Single-Row Warm Sand Studio Header */}
      <div className="bg-[#F7E7C8] rounded-[24px] px-7 py-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#5C564E]">
            <span>Host Studio</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#1A1816]">Draft Auto-saved</span>
          </div>
          <h1 className="font-hero-display text-2xl sm:text-3xl font-extrabold text-[#1A1816] tracking-tight">
            Create a New Weekend Experience<span className="text-[#00A8C6]">.</span>
          </h1>
        </div>

        <div className="w-full md:w-56 shrink-0 bg-white/75 rounded-2xl px-4 py-3 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-[#5C564E]">Setup Readiness:</span>
            <span className="text-[#1A1816]">{readinessPercent}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-[#1A1816]/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#00A8C6] transition-all duration-300"
              style={{ width: `${readinessPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* SPLIT WORKSPACE: STICKY LEFT PREVIEW / RIGHT 3-STEP GUIDED STUDIO */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ============================================================== */}
        {/* LEFT COLUMN (lg:col-span-5): DISCOVER CARD PREVIEW             */}
        {/* ============================================================== */}
        <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-24 self-start">
          <div className="flex items-center px-1">
            <span className="text-xs font-bold uppercase tracking-wider text-[#5C564E] select-none">
              Discover Card Preview
            </span>
          </div>

          {/* LIVE DISCOVER-MATCHING CARD PREVIEW */}
          <div className="bg-white rounded-[28px] overflow-hidden flex flex-col p-3 pb-0">
            {/* Inset Rounded Cover Photo */}
            <div className="relative aspect-[16/10] rounded-[22px] overflow-hidden bg-[#EFECE6]">
              {coverImage.trim() ? (
                <img
                  src={coverImage.trim()}
                  alt={title || 'Cover Photo'}
                  className="w-full h-full object-cover transition-all duration-300"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-[#5C564E] px-4 text-center">
                  <ImageIcon className="w-7 h-7 text-[#5C564E]/60" />
                  <span className="text-xs font-bold text-[#1A1816]">Cover Photo</span>
                  <span className="text-[11px] text-[#5C564E]">
                    Add a cover photo URL to preview
                  </span>
                </div>
              )}

              {/* Top-Left: Session / Vibe Tag */}
              <div className="absolute top-3 left-3 z-10 px-3 py-1 rounded-full bg-white/95 text-[11px] font-bold text-[#1A1816] tracking-wide">
                {vibeTags[0] || 'Vibe Tag'}
              </div>

              {/* Top-Right: Save Icon (Non-interactive preview) */}
              <div className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-white/90 flex items-center justify-center text-[#1A1816]/70">
                <Heart className="w-4 h-4" />
              </div>
            </div>

            {/* Card Body (Exact Discover ExperienceCard Layout) */}
            <div className="px-2.5 sm:px-3 py-4 sm:py-5 flex-1 flex flex-col justify-between space-y-3">
              <div className="space-y-2">
                {/* Metadata Row: Category • Group Size • City */}
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#00A8C6] truncate">
                      {currentCategory}
                    </span>
                    <span className="text-[#1A1816]/25">•</span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5C564E] shrink-0">
                      <Users className="w-3 h-3 text-[#5C564E]" />
                      Group Size
                    </span>
                  </div>

                  <span className="flex items-center gap-1 text-[11px] text-[#5C564E] font-medium truncate max-w-[130px] shrink-0">
                    <MapPin className="w-3 h-3 text-[#5C564E] shrink-0" />
                    {selectedVenue || venueName ? city : 'City'}
                  </span>
                </div>

                {/* Title */}
                <h3 className="font-display font-extrabold text-base sm:text-[17px] text-[#1A1816] leading-snug line-clamp-2 min-h-[2.5rem] sm:min-h-[2.75rem]">
                  {title.trim() || 'Experience Title'}
                </h3>

                {/* Vibe Tags (max 2) */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {vibeTags.length > 0 ? (
                    vibeTags.slice(0, 2).map((tag) => (
                      <span
                        key={tag}
                        className="px-2.5 py-0.5 rounded-full bg-[#EFECE6]/75 text-[#5C564E] text-[10px] font-semibold"
                      >
                        {tag}
                      </span>
                    ))
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full bg-[#EFECE6]/75 text-[#5C564E] text-[10px] font-semibold">
                      Vibe Tags
                    </span>
                  )}
                </div>

                {/* Session Timing & Spots Left Pill (Field names shown until session is added) */}
                <div className="flex items-center justify-between gap-2 text-xs text-[#5C564E] pt-0.5">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#00A8C6] shrink-0" />
                    <span className="font-medium text-[#1A1816]">Day</span>
                    <span>•</span>
                    <span>Start Time</span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#EFECE6] text-[#1A1816] text-[11px] font-bold">
                    Spots Left
                  </span>
                </div>
              </div>

              {/* Footer: Host & Pricing */}
              <div className="pt-3 border-t border-[#EFECE6] flex items-center justify-between">
                <div className="flex items-center gap-2 min-w-0">
                  <img
                    src="/media/host-community.jpg"
                    alt={hostDisplayName}
                    className="w-6 h-6 rounded-full object-cover shrink-0"
                  />
                  <span className="text-xs text-[#5C564E] font-medium truncate max-w-[130px]">
                    {hostDisplayName}
                  </span>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-[10px] text-[#5C564E] uppercase tracking-wider block leading-none">
                    Pass
                  </span>
                  <span className="font-display text-base font-extrabold text-[#1A1816]">
                    Price
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ============================================================== */}
        {/* RIGHT COLUMN (lg:col-span-7): 2-STEP GUIDED STUDIO             */}
        {/* ============================================================== */}
        <div className="lg:col-span-7">
          <div className="bg-white rounded-[32px] p-6 sm:p-7 space-y-5">
            {/* Calm Top Step Bar (Display-only progress, unclickable) */}
            <div className="bg-[#EFECE6] rounded-[22px] p-1.5 grid grid-cols-2 gap-1.5 max-w-md mx-auto">
              {GUIDE_STEPS.map((st) => {
                const isCurrent = activeStep === st.id;
                const isCompleted = activeStep > st.id;
                return (
                  <div
                    key={st.id}
                    aria-current={isCurrent ? 'step' : undefined}
                    className={`py-2.5 px-3 rounded-[18px] text-xs font-bold flex items-center justify-center gap-1.5 select-none ${isCurrent
                      ? 'bg-[#1A1816] text-white'
                      : isCompleted
                        ? 'bg-white text-[#1A1816]'
                        : 'text-[#5C564E]'
                      }`}
                  >
                    <span className={isCurrent ? 'text-[#F7E7C8]' : 'text-[#00A8C6]'}>{st.num}.</span>
                    <span className="truncate">{st.title}</span>
                  </div>
                );
              })}
            </div>

            <form onSubmit={(e) => handleSubmit(e, 'PUBLISHED')} noValidate className="space-y-5">
              <AnimatePresence mode="wait">
                {/* ---------------------------------------------------------- */}
                {/* STEP 1: THE VIBE (CONCEPT, STORY, VIBES & PHOTOS)          */}
                {/* ---------------------------------------------------------- */}
                {activeStep === 1 && (
                  <motion.div
                    key="step1"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-5"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className={`${labelClass} mb-0`}>Experience Title *</label>
                        <span className="text-[11px] font-semibold text-[#5C564E] tabular-nums">
                          {title.length}/200
                        </span>
                      </div>
                      <input
                        type="text"
                        placeholder="Type your unique category"
                        value={title}
                        onChange={(e) => {
                          const val = e.target.value;
                          setTitle(val);
                          setFieldErrors((prev) => ({
                            ...prev,
                            title:
                              val.trim().length > 40
                                ? 'Title cannot exceed 40 characters.'
                                : val.trim().length >= 3
                                  ? ''
                                  : prev.title
                          }));
                        }}
                        onBlur={() => {
                          const t = title.trim();
                          setFieldErrors((prev) => ({
                            ...prev,
                            title:
                              !t || t.length < 3
                                ? 'Experience title is mandatory (at least 3 characters).'
                                : t.length > 40
                                  ? 'Title cannot exceed 40 characters.'
                                  : ''
                          }));
                        }}
                        className={`${inputClass} text-base font-bold py-3 ${
                          fieldErrors.title ? 'border-[#C53030] bg-white' : ''
                        }`}
                      />
                      {fieldErrors.title && (
                        <p className="mt-1 text-[11px] font-semibold text-[#C53030]">
                          {fieldErrors.title}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className={labelClass}>Choose a Category *</label>
                      <div className="flex flex-wrap gap-2">
                        {CATEGORIES.filter((c) => c.id !== 'all').map((cat) => {
                          const isSelected = categoryId === cat.id;
                          return (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => {
                                setCategoryId(cat.id);
                                setFieldErrors((prev) => ({
                                  ...prev,
                                  category: '',
                                  ...(cat.id !== 'other' ? { customCategory: '' } : {})
                                }));
                              }}
                              className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ${isSelected
                                ? 'bg-[#1A1816] text-white'
                                : 'bg-[#EFECE6]/80 hover:bg-[#EFECE6] text-[#1A1816]'
                                }`}
                            >
                              {cat.name}
                            </button>
                          );
                        })}
                      </div>
                      {fieldErrors.category && (
                        <p className="mt-1.5 text-[11px] font-semibold text-[#C53030]">
                          {fieldErrors.category}
                        </p>
                      )}

                      {categoryId === 'other' && (
                        <div className="mt-3">
                          <div className="flex items-center justify-between mb-1.5">
                            <label className="text-[11px] font-bold uppercase tracking-wider text-[#5C564E]">
                              Your Custom Category *
                            </label>
                            <span className="text-[11px] font-semibold text-[#5C564E] tabular-nums">
                              {customCategory.length}/40
                            </span>
                          </div>
                          <input
                            type="text"
                            maxLength={40}
                            placeholder="e.g. Silent Book Club, Vinyl Listening, Birding"
                            value={customCategory}
                            onChange={(e) => {
                              const val = e.target.value;
                              setCustomCategory(val);
                              const trimmed = val.trim();
                              setFieldErrors((prev) => ({
                                ...prev,
                                customCategory:
                                  trimmed.length > 40
                                    ? 'Custom category cannot exceed 40 characters.'
                                    : trimmed.length >= 2
                                      ? ''
                                      : prev.customCategory
                              }));
                            }}
                            onBlur={() => {
                              const trimmed = customCategory.trim();
                              setFieldErrors((prev) => ({
                                ...prev,
                                customCategory:
                                  !trimmed || trimmed.length < 2
                                    ? 'Enter a custom category name (at least 2 characters).'
                                    : trimmed.length > 40
                                      ? 'Custom category cannot exceed 40 characters.'
                                      : ''
                              }));
                            }}
                            className={`${inputClass} py-2.5 ${
                              fieldErrors.customCategory ? 'border-[#C53030] bg-white' : ''
                            }`}
                          />
                          {fieldErrors.customCategory && (
                            <p className="mt-1 text-[11px] font-semibold text-[#C53030]">
                              {fieldErrors.customCategory}
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className={`${labelClass} mb-0`}>Vibe Tags (Pick up to 3)</label>
                        <span className="text-[11px] font-semibold text-[#5C564E] tabular-nums">
                          {vibeTags.length}/3 selected
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {availableVibeTags.map((tag) => {
                          const isSelected = vibeTags.includes(tag);
                          return (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => toggleVibeTag(tag)}
                              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${isSelected
                                ? 'bg-[#F7E7C8] text-[#1A1816] ring-1 ring-[#1A1816]/25'
                                : 'bg-[#EFECE6]/80 hover:bg-[#EFECE6] text-[#5C564E] hover:text-[#1A1816]'
                                }`}
                            >
                              {tag}
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex items-center gap-2 max-w-md mt-2.5">
                        <input
                          type="text"
                          maxLength={40}
                          placeholder="Add a custom vibe tag (e.g. Women-only circle)"
                          value={customVibeInput}
                          onChange={(e) => {
                            setCustomVibeInput(e.target.value);
                            setFieldErrors((prev) => ({ ...prev, vibeTags: '' }));
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddCustomVibeTag();
                            }
                          }}
                          className="flex-1 px-4 py-2 rounded-full bg-[#EFECE6]/70 focus:bg-white border border-[#1A1816]/15 focus:border-[#1A1816]/45 focus:outline-none text-xs text-[#1A1816] font-medium"
                        />
                        <button
                          type="button"
                          onClick={handleAddCustomVibeTag}
                          className="px-4 py-2 rounded-full bg-[#EFECE6] hover:bg-[#F7E7C8] text-xs font-bold text-[#1A1816] inline-flex items-center gap-1 transition-colors shrink-0 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add
                        </button>
                      </div>
                      {fieldErrors.vibeTags && (
                        <p className="mt-1 text-[11px] font-semibold text-[#C53030]">
                          {fieldErrors.vibeTags}
                        </p>
                      )}
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className={`${labelClass} mb-0`}>Experience Overview *</label>
                        <span className="text-[11px] font-semibold text-[#5C564E] tabular-nums">
                          {description.length}/2000
                        </span>
                      </div>
                      <textarea
                        rows={3}
                        placeholder="Summarize the concept, vibe, and who it's for (save the step-by-step timeline for Activity Itinerary in Step 2)..."
                        value={description}
                        onChange={(e) => {
                          const val = e.target.value;
                          setDescription(val);
                          setFieldErrors((prev) => ({
                            ...prev,
                            description:
                              val.trim().length > 2000
                                ? 'Description cannot exceed 2000 characters.'
                                : val.trim().length >= 10
                                  ? ''
                                  : prev.description
                          }));
                        }}
                        onBlur={() => {
                          const d = description.trim();
                          setFieldErrors((prev) => ({
                            ...prev,
                            description:
                              !d || d.length < 10
                                ? 'Story / description is mandatory (at least 10 characters).'
                                : d.length > 2000
                                  ? 'Description cannot exceed 2000 characters.'
                                  : ''
                          }));
                        }}
                        className={`${inputClass} resize-none leading-relaxed py-3 ${
                          fieldErrors.description ? 'border-[#C53030] bg-white' : ''
                        }`}
                      />
                      {fieldErrors.description && (
                        <p className="mt-1 text-[11px] font-semibold text-[#C53030]">
                          {fieldErrors.description}
                        </p>
                      )}
                    </div>

                    {/* Cover Photo Input (No presets; host uploads/pastes own cover) */}
                    <div className="space-y-2.5">
                      <label className={`${labelClass} mb-0 flex items-center gap-1.5`}>
                        <ImageIcon className="w-3.5 h-3.5 text-[#00A8C6]" />
                        Cover Photography *
                      </label>

                      <input
                        type="url"
                        placeholder="Paste cover image URL (https://...)"
                        value={coverImage}
                        onChange={(e) => {
                          setCoverImage(e.target.value);
                          setFieldErrors((prev) => ({ ...prev, coverImage: '' }));
                        }}
                        onBlur={() => {
                          const clean = coverImage.trim();
                          setFieldErrors((prev) => ({
                            ...prev,
                            coverImage:
                              !clean || !URL_OR_MEDIA_REGEX.test(clean) || clean.length > 500
                                ? 'Enter a valid https:// image URL (max 500 chars).'
                                : ''
                          }));
                        }}
                        className={`${inputClass} font-mono text-xs py-3 ${
                          fieldErrors.coverImage ? 'border-[#C53030] bg-white' : ''
                        }`}
                      />
                      {fieldErrors.coverImage && (
                        <p className="text-[11px] font-semibold text-[#C53030]">
                          {fieldErrors.coverImage}
                        </p>
                      )}
                    </div>

                    {/* Optional Extra Gallery Photos */}
                    <div className="space-y-2.5 pt-2 border-t border-[#EFECE6]">
                      <div className="flex items-center justify-between">
                        <label className={`${labelClass} mb-0`}>
                          Extra Activity Gallery Photos (Optional, up to 5)
                        </label>
                        <span className="text-[11px] font-semibold text-[#5C564E] tabular-nums">
                          {galleryImages.length}/5 added
                        </span>
                      </div>

                      {galleryImages.length > 0 && (
                        <div className="flex flex-wrap gap-2.5">
                          {galleryImages.map((url, idx) => (
                            <div
                              key={url}
                              className="relative w-20 h-16 rounded-xl overflow-hidden border border-[#1A1816]/12 bg-[#EFECE6]"
                            >
                              <img src={url} alt={`Gallery ${idx + 1}`} className="w-full h-full object-cover" />
                              <button
                                type="button"
                                onClick={() =>
                                  setGalleryImages((prev) => prev.filter((_, i) => i !== idx))
                                }
                                aria-label="Remove gallery photo"
                                className="absolute top-1 right-1 w-5 h-5 rounded-full bg-[#1A1816]/80 text-white flex items-center justify-center cursor-pointer"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="flex items-center gap-2">
                        <input
                          type="url"
                          placeholder="Paste an extra photo URL (https://...) showing the activity in action"
                          value={galleryUrlInput}
                          onChange={(e) => {
                            setGalleryUrlInput(e.target.value);
                            setFieldErrors((prev) => ({ ...prev, gallery: '' }));
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddGalleryImage();
                            }
                          }}
                          className="flex-1 px-4 py-2.5 rounded-full bg-[#EFECE6]/70 focus:bg-white border border-[#1A1816]/15 focus:border-[#1A1816]/45 focus:outline-none text-xs font-mono text-[#1A1816]"
                        />
                        <button
                          type="button"
                          onClick={handleAddGalleryImage}
                          className="px-4 py-2.5 rounded-full bg-[#EFECE6] hover:bg-[#F7E7C8] text-xs font-bold text-[#1A1816] inline-flex items-center gap-1 transition-colors shrink-0 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add Photo
                        </button>
                      </div>
                      {fieldErrors.gallery && (
                        <p className="text-[11px] font-semibold text-[#C53030]">
                          {fieldErrors.gallery}
                        </p>
                      )}
                    </div>
                  </motion.div>
                )}

                {/* ---------------------------------------------------------- */}
                {/* STEP 2: VENUE PICKER, PERKS, PASS & PUBLISH                */}
                {/* ---------------------------------------------------------- */}
                {activeStep === 2 && (
                  <motion.div
                    key="step2"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-6"
                  >
                    {/* Saved Venue Picker */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <label className={`${labelClass} mb-0`}>Select a Saved Venue *</label>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => loadHostVenues(() => true)}
                            disabled={loadingVenues}
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white border border-[#1A1816]/12 hover:border-[#1A1816] text-[11px] font-bold text-[#5C564E] hover:text-[#1A1816] transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <span>{loadingVenues ? 'Refreshing...' : 'Refresh'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={handleGoToHostVenues}
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#EFECE6] hover:bg-[#F7E7C8] text-[11px] font-bold text-[#1A1816] transition-colors cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5 text-[#00A8C6]" />
                            <span>Add Venue</span>
                          </button>
                        </div>
                      </div>

                      {loadingVenues ? (
                        <div className="h-20 rounded-2xl bg-[#EFECE6]/70 animate-pulse" />
                      ) : venueLoadError ? (
                        <div className="bg-[#FFF7ED] border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-center gap-2 text-xs text-[#9A5B13] font-semibold">
                            <AlertCircle className="w-4 h-4 shrink-0" />
                            <span>{venueLoadError}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => loadHostVenues(() => true)}
                            className="px-4 py-1.5 rounded-full bg-[#1A1816] text-white text-xs font-bold shrink-0 cursor-pointer"
                          >
                            Retry
                          </button>
                        </div>
                      ) : savedVenues.length > 0 ? (
                        <div className="space-y-3">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {savedVenues.map((v) => {
                              const active = selectedVenueId === v.venueId;
                              return (
                                <button
                                  key={v.venueId}
                                  type="button"
                                  onClick={() => handleSelectSavedVenue(v)}
                                  className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                                    active
                                      ? 'bg-[#F7E7C8]/70 border-[#1A1816] shadow-xs'
                                      : 'bg-[#FAF9F6] border-[#1A1816]/10 hover:border-[#1A1816]/35'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-sm font-extrabold text-[#1A1816] truncate">
                                      {v.venueName}
                                    </span>
                                    {active && <CheckCircle2 className="w-4 h-4 text-[#00A8C6] shrink-0" />}
                                  </div>
                                  <p className="text-xs text-[#5C564E] truncate mt-1">
                                    {v.address}, {v.city}
                                  </p>
                                  <p className="text-[11px] font-semibold text-[#1A1816] mt-1.5">
                                    Capacity: {v.totalCapacity || 0} guests
                                  </p>
                                </button>
                              );
                            })}
                          </div>

                          {/* Complete Venue Entity Snapshot for Selected Venue */}
                          {selectedVenue && (
                            <div className="rounded-2xl border border-[#1A1816]/12 bg-[#FAF9F6] p-4 space-y-3">
                              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1A1816]/8 pb-2.5">
                                <div>
                                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C564E] block">
                                    Selected Venue Details
                                  </span>
                                  <h4 className="text-sm font-extrabold text-[#1A1816]">
                                    {selectedVenue.venueName}
                                  </h4>
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="px-2.5 py-0.5 rounded-full bg-[#EFECE6] text-[10px] font-bold text-[#1A1816]">
                                    {VENUE_TYPE_OPTIONS.find((t) => t.value === selectedVenue.venueType)?.label || selectedVenue.venueType}
                                  </span>
                                  <span className="px-2.5 py-0.5 rounded-full bg-[#00A8C6]/15 text-[10px] font-bold text-[#007B91]">
                                    {selectedVenue.venueStatus}
                                  </span>
                                </div>
                              </div>

                              {selectedVenue.description && (
                                <p className="text-xs text-[#5C564E] leading-relaxed">
                                  {selectedVenue.description}
                                </p>
                              )}

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                                <div className="space-y-0.5">
                                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C564E] block">
                                    Address &amp; City
                                  </span>
                                  <span className="font-semibold text-[#1A1816]">
                                    {selectedVenue.address}, {selectedVenue.city}
                                  </span>
                                </div>

                                <div className="space-y-0.5">
                                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C564E] block">
                                    Total Capacity
                                  </span>
                                  <span className="font-semibold text-[#1A1816]">
                                    {selectedVenue.totalCapacity || 0} guests
                                  </span>
                                </div>

                                <div className="space-y-0.5">
                                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C564E] block">
                                    Contact Number
                                  </span>
                                  <span className="font-semibold text-[#1A1816]">
                                    {selectedVenue.contactNumber || 'Uses Host Account Contact'}
                                  </span>
                                </div>

                                <div className="space-y-0.5">
                                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C564E] block">
                                    Map Coordinates
                                  </span>
                                  <span className="font-mono text-[11px] font-semibold text-[#1A1816]">
                                    {selectedVenue.latitude != null && selectedVenue.longitude != null
                                      ? `${selectedVenue.latitude}, ${selectedVenue.longitude}`
                                      : 'Not pinned on map'}
                                  </span>
                                </div>
                              </div>

                              {Array.isArray(selectedVenue.amenities) && selectedVenue.amenities.length > 0 && (
                                <div className="space-y-1.5 pt-1">
                                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C564E] block">
                                    Venue Amenities ({selectedVenue.amenities.length})
                                  </span>
                                  <div className="flex flex-wrap gap-1.5">
                                    {selectedVenue.amenities.map((amenity, idx) => (
                                      <span
                                        key={`${amenity}-${idx}`}
                                        className="px-2.5 py-0.5 rounded-full bg-white border border-[#1A1816]/10 text-[11px] font-semibold text-[#1A1816]"
                                      >
                                        {amenity}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {selectedVenueImages.length > 0 && (
                                <div className="space-y-1.5 pt-1">
                                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C564E] block">
                                    Venue Photos ({selectedVenueImages.length})
                                  </span>
                                  <div className="flex flex-wrap gap-2">
                                    {selectedVenueImages.map((img, idx) => (
                                      <span
                                        key={img.imageId || img.storageKey || idx}
                                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-[#1A1816]/10 text-[11px] font-semibold text-[#1A1816]"
                                      >
                                        <ImageIcon className="w-3 h-3 text-[#00A8C6]" />
                                        <span>Photo {idx + 1}</span>
                                        {img.primary && (
                                          <span className="px-1.5 py-0.2 rounded-full bg-[#00A8C6] text-white text-[9px] font-bold">
                                            Cover
                                          </span>
                                        )}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="bg-[#FAF9F6] border border-[#1A1816]/10 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div>
                            <p className="text-xs sm:text-sm font-bold text-[#1A1816]">
                              No saved venues yet
                            </p>
                            <p className="text-xs text-[#5C564E]">
                              Add your studio, cafe, or outdoor spot in Host Profile → Venues and reuse it here.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={handleGoToHostVenues}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1A1816] text-white text-xs font-bold shrink-0 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5 text-[#F7E7C8]" />
                            <span>Add First Venue</span>
                          </button>
                        </div>
                      )}
                      {fieldErrors.venue && (
                        <p className="text-[11px] font-semibold text-[#C53030]">
                          {fieldErrors.venue}
                        </p>
                      )}
                    </div>

                    {/* One-Tap Ticket Inclusions (Strictly Activity Perks, not Venue facilities) */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <label className={`${labelClass} mb-0`}>What&apos;s Included in the Ticket</label>
                        <span className="text-[11px] text-[#5C564E]">
                          Venue facilities (Wi-Fi, Parking) come automatically from your Venue
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {availablePerks.map((perk) => {
                          const isSelected = selectedPerks.includes(perk);
                          return (
                            <button
                              key={perk}
                              type="button"
                              onClick={() => togglePerk(perk)}
                              className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer ${isSelected
                                ? 'bg-[#1A1816] text-white'
                                : 'bg-[#EFECE6]/80 hover:bg-[#EFECE6] text-[#1A1816]'
                                }`}
                            >
                              {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-[#00A8C6]" />}
                              <span>{perk}</span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex items-center gap-2 max-w-md pt-1">
                        <input
                          type="text"
                          placeholder="e.g. All terracotta clay, apron & kiln firing"
                          value={customPerkInput}
                          onChange={(e) => {
                            setCustomPerkInput(e.target.value);
                            setFieldErrors((prev) => ({ ...prev, included: '' }));
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddCustomPerk();
                            }
                          }}
                          className="flex-1 px-4 py-2.5 rounded-full bg-[#EFECE6]/70 focus:bg-white border border-[#1A1816]/15 focus:border-[#1A1816]/45 focus:outline-none text-xs text-[#1A1816] font-medium"
                        />
                        <button
                          type="button"
                          onClick={handleAddCustomPerk}
                          className="px-4 py-2.5 rounded-full bg-[#EFECE6] hover:bg-[#F7E7C8] text-xs font-bold text-[#1A1816] inline-flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add
                        </button>
                      </div>
                      {fieldErrors.included && (
                        <p className="text-[11px] font-semibold text-[#C53030]">
                          {fieldErrors.included}
                        </p>
                      )}
                    </div>

                    {/* Before You Arrive / Requirements */}
                    <div className="space-y-3 pt-2 border-t border-[#EFECE6]">
                      <label className={`${labelClass} mb-0`}>Before You Arrive / Requirements</label>
                      <div className="flex flex-wrap gap-2">
                        {availableRequirements.map((req) => {
                          const isSelected = selectedRequirements.includes(req);
                          return (
                            <button
                              key={req}
                              type="button"
                              onClick={() => toggleRequirement(req)}
                              className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer ${isSelected
                                ? 'bg-[#F7E7C8] text-[#1A1816] ring-1 ring-[#1A1816]/25'
                                : 'bg-[#EFECE6]/80 hover:bg-[#EFECE6] text-[#1A1816]'
                                }`}
                            >
                              {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-[#00A8C6]" />}
                              <span>{req}</span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex items-center gap-2 max-w-md pt-1">
                        <input
                          type="text"
                          placeholder="e.g. Wear comfortable shoes & carry a 1L water bottle"
                          value={customRequirementInput}
                          onChange={(e) => {
                            setCustomRequirementInput(e.target.value);
                            setFieldErrors((prev) => ({ ...prev, requirements: '' }));
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddCustomRequirement();
                            }
                          }}
                          className="flex-1 px-4 py-2.5 rounded-full bg-[#EFECE6]/70 focus:bg-white border border-[#1A1816]/15 focus:border-[#1A1816]/45 focus:outline-none text-xs text-[#1A1816] font-medium"
                        />
                        <button
                          type="button"
                          onClick={handleAddCustomRequirement}
                          className="px-4 py-2.5 rounded-full bg-[#EFECE6] hover:bg-[#F7E7C8] text-xs font-bold text-[#1A1816] inline-flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add
                        </button>
                      </div>
                      {fieldErrors.requirements && (
                        <p className="text-[11px] font-semibold text-[#C53030]">
                          {fieldErrors.requirements}
                        </p>
                      )}
                    </div>

                    {/* Step-by-Step Activity Itinerary */}
                    <div className="space-y-3 pt-2 border-t border-[#EFECE6]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <label className={`${labelClass} mb-0`}>Activity Itinerary (Optional)</label>
                          <p className="text-[11px] text-[#5C564E]">
                            Show guests how the session flows step by step.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setItineraryItems((prev) => [
                              ...prev,
                              { timeLabel: '', title: '', description: '' }
                            ])
                          }
                          className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#EFECE6] hover:bg-[#F7E7C8] text-xs font-bold text-[#1A1816] transition-colors cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5 text-[#00A8C6]" />
                          <span>Add Itinerary Step</span>
                        </button>
                      </div>

                      {itineraryItems.length > 0 && (
                        <div className="space-y-2.5">
                          {itineraryItems.map((step, idx) => (
                            <div
                              key={idx}
                              className="bg-[#FAF9F6] border border-[#1A1816]/10 rounded-2xl p-3.5 space-y-2.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-extrabold text-[#00A8C6] uppercase tracking-wider">
                                  Step {idx + 1}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setItineraryItems((prev) => prev.filter((_, i) => i !== idx))
                                  }
                                  className="p-1 text-[#5C564E] hover:text-[#C53030] cursor-pointer"
                                  aria-label={`Remove step ${idx + 1}`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                <div>
                                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E] mb-1">
                                    Time / Window *
                                  </label>
                                  <input
                                    type="text"
                                    placeholder="e.g. First 20 mins"
                                    value={step.timeLabel}
                                    onChange={(e) =>
                                      setItineraryItems((prev) =>
                                        prev.map((it, i) =>
                                          i === idx ? { ...it, timeLabel: e.target.value } : it
                                        )
                                      )
                                    }
                                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#1A1816]/15 text-xs font-semibold text-[#1A1816] focus:outline-none focus:border-[#1A1816]"
                                  />
                                </div>
                                <div className="sm:col-span-2">
                                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E] mb-1">
                                    Step Title *
                                  </label>
                                  <input
                                    type="text"
                                    placeholder="e.g. Welcome chai & warm-up circle"
                                    value={step.title}
                                    onChange={(e) =>
                                      setItineraryItems((prev) =>
                                        prev.map((it, i) =>
                                          i === idx ? { ...it, title: e.target.value } : it
                                        )
                                      )
                                    }
                                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#1A1816]/15 text-xs font-semibold text-[#1A1816] focus:outline-none focus:border-[#1A1816]"
                                  />
                                </div>
                              </div>

                              <div>
                                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E] mb-1">
                                  What Happens (Optional)
                                </label>
                                <input
                                  type="text"
                                  placeholder="e.g. Meet your host at the studio gate, tie on your apron, and meet the cohort."
                                  value={step.description}
                                  onChange={(e) =>
                                    setItineraryItems((prev) =>
                                      prev.map((it, i) =>
                                        i === idx ? { ...it, description: e.target.value } : it
                                      )
                                    )
                                  }
                                  className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#1A1816]/15 text-xs text-[#1A1816] focus:outline-none focus:border-[#1A1816]"
                                />
                              </div>

                              {fieldErrors.itineraryRows?.[idx] && (
                                <p className="text-[11px] font-semibold text-[#C53030]">
                                  {fieldErrors.itineraryRows[idx]}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Visibility 3-Card Radio Selector */}
                    <div className="space-y-2.5 pt-2 border-t border-[#EFECE6]">
                      <label className={labelClass}>Visibility</label>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {VISIBILITY_OPTIONS.map((opt) => {
                          const isSelected = visibility === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setVisibility(opt.id)}
                              className={`p-4 rounded-[22px] text-left transition-colors flex flex-col justify-between gap-1.5 ${isSelected
                                ? 'bg-[#1A1816] text-white'
                                : 'bg-[#EFECE6]/70 hover:bg-[#EFECE6] text-[#1A1816]'
                                }`}
                            >
                              <span className="text-xs font-extrabold block">{opt.label}</span>
                              <span className={`text-[11px] leading-snug ${isSelected ? 'text-white/80' : 'text-[#5C564E]'}`}>
                                {opt.desc}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {formError && (
                <div className="p-3.5 rounded-2xl bg-[#FFF7ED] text-xs font-semibold text-[#EA580C] flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Bottom Step Controls */}
              <div className="pt-4 border-t border-[#EFECE6] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  {activeStep > 1 && (
                    <Button
                      type="button"
                      variant="secondary"
                      icon={ArrowLeft}
                      onClick={() => {
                        setFormError('');
                        setActiveStep((prev) => Math.max(1, prev - 1));
                      }}
                    >
                      Back
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={(e) => handleSubmit(e, 'DRAFT')}
                  >
                    Save as Draft
                  </Button>
                </div>

                {activeStep < 2 ? (
                  <button
                    type="button"
                    onClick={handleStepNext}
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-xs sm:text-sm font-bold transition-colors group"
                  >
                    <span>Next: Venue &amp; Publish</span>
                    <ArrowRight className="w-4 h-4 text-[#F7E7C8] group-hover:translate-x-0.5 transition-transform" />
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setShowFullPreviewModal(true)}
                      className="inline-flex items-center gap-2 px-4 py-3 rounded-full border border-[#1A1816]/20 hover:border-[#1A1816] bg-white text-xs sm:text-sm font-bold text-[#1A1816] transition-colors cursor-pointer"
                    >
                      <Eye className="w-4 h-4 text-[#00A8C6]" />
                      <span>Live Guest Card Preview</span>
                    </button>
                    <MorphingButton
                      onClick={(e) => handleSubmit(e, 'PUBLISHED')}
                      variant="primary"
                      successText="Published! Opening Sessions..."
                    >
                      Publish &amp; Add Sessions →
                    </MorphingButton>
                  </div>
                )}
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* FULL-SCREEN DISCOVER-MATCHING GUEST DETAIL PREVIEW */}
      <AnimatePresence>
        {showFullPreviewModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            role="dialog"
            aria-modal="true"
            aria-label="Full Guest Experience Preview"
            className="fixed inset-0 z-50 w-full bg-[#F4EFE6] min-h-screen overflow-y-auto pb-14"
          >
            {/* FULL-BLEED WARM SUNLIT SAND HERO BAND (Matches ExperienceDetailPage) */}
            <section className="w-full bg-[#F7E7C8] relative overflow-hidden pt-5 sm:pt-7 pb-8 border-b border-[#1A1816]/8">
              <svg
                aria-hidden="true"
                viewBox="0 0 560 220"
                fill="none"
                className="pointer-events-none select-none absolute -right-16 -top-6 w-[380px] sm:w-[500px] h-auto text-[#EAD3AD]"
              >
                <path
                  d="M20 42C68 170 116 200 168 84C214 -16 270 192 324 94C374 12 436 178 504 58"
                  stroke="currentColor"
                  strokeWidth="44"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>

              <div className="relative z-10 w-full max-w-[1800px] mx-auto px-5 sm:px-8 lg:px-10 space-y-5">
                {/* Top Navigation Bar */}
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setShowFullPreviewModal(false)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/90 hover:bg-[#1A1816] text-xs font-bold text-[#1A1816] hover:text-white transition-colors duration-150 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" /> Back to editor
                  </button>

                  <span className="px-3.5 py-1.5 rounded-full bg-white/90 text-[11px] font-bold uppercase tracking-wider text-[#1A1816]">
                    Guest View Preview
                  </span>
                </div>

                {/* Header & Title Section */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                  <div className="space-y-3 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#5C564E]">
                      <span className="px-3 py-1 rounded-full bg-[#1A1816] text-[#F7E7C8] font-bold uppercase tracking-wider text-[10px]">
                        {currentCategory}
                      </span>
                      <span className="font-bold text-[#1A1816]">Group Size</span>
                      <span>•</span>
                      <span className="font-semibold text-[#5C564E]">Duration</span>
                    </div>

                    <h1 className="font-hero-display text-3xl sm:text-5xl text-[#1A1816] leading-[1.03]">
                      {title.trim() || 'Experience Title'}
                    </h1>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-x-5 gap-y-1.5 text-xs sm:text-sm text-[#5C564E]">
                      <p className="flex items-center gap-1.5 font-bold text-[#1A1816] shrink-0">
                        <MapPin className="w-4 h-4 text-[#0891B2] shrink-0" />
                        {selectedVenue
                          ? `${selectedVenue.venueName}, ${selectedVenue.city}`
                          : 'Venue Name, City'}
                      </p>
                    </div>

                    {/* Optional Vibe Tags — only shown when host selected at least 1 */}
                    {vibeTags.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {vibeTags.map((tag) => (
                          <span
                            key={tag}
                            className="px-3 py-1 rounded-full bg-[#0891B2]/15 text-[#066378] text-xs font-bold"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </section>

            <div className="w-full max-w-[1800px] mx-auto px-5 sm:px-8 lg:px-10 pt-8 space-y-8">
              {/* Cover & Gallery Photos (Mandatory Cover Photo shows field name if empty; optional gallery only when added) */}
              {(() => {
                const previewImages = [coverImage.trim(), ...galleryImages].filter(Boolean);
                return previewImages.length > 0 ? (
                  <CarouselSlider images={previewImages} title={title.trim() || 'Experience Title'} />
                ) : (
                  <div className="h-64 sm:h-80 rounded-[28px] bg-[#EFECE6] border border-[#1A1816]/8 flex flex-col items-center justify-center gap-2 text-[#5C564E]">
                    <ImageIcon className="w-9 h-9 text-[#5C564E]/60" />
                    <span className="text-base font-extrabold text-[#1A1816]">Cover Photo</span>
                  </div>
                );
              })()}

              {/* TWO-COLUMN EDITORIAL LAYOUT (Matches ExperienceDetailPage) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
                {/* LEFT COLUMN (lg:col-span-7) */}
                <div className="lg:col-span-7 space-y-6">
                  {/* 1. Meet Your Host */}
                  <div className="p-6 sm:p-7 rounded-[28px] bg-[#F7E7C8] space-y-4">
                    <div className="flex items-center gap-4">
                      <img
                        src={hostOrganizer?.logoUrl || '/media/host-community.jpg'}
                        alt={hostOrganizer?.organizerName || hostDisplayName}
                        className="w-14 h-14 sm:w-16 sm:h-16 rounded-full object-cover ring-3 ring-white shrink-0"
                      />
                      <div className="space-y-0.5">
                        <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#5C564E] block">
                          Meet Your Host
                        </span>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-display font-extrabold text-lg sm:text-xl text-[#1A1816]">
                            Hosted by {hostOrganizer?.organizerName || hostDisplayName}
                          </h3>
                          {isHostVerified && (
                            <span className="px-2.5 py-0.5 rounded-full bg-[#1A1816] text-[#F7E7C8] text-[10px] font-bold">
                              Verified Host
                            </span>
                          )}
                        </div>
                        {(hostOrganizer?.city || selectedVenue?.city) && (
                          <p className="text-xs text-[#5C564E] font-medium">
                            {hostOrganizer?.city || selectedVenue?.city}
                          </p>
                        )}
                      </div>
                    </div>

                    {hostOrganizer?.description && (
                      <p className="text-xs sm:text-sm text-[#1A1816]/85 leading-relaxed rounded-2xl bg-white/75 p-4">
                        {hostOrganizer.description}
                      </p>
                    )}
                  </div>

                  {/* 2. Experience Overview (Mandatory — shows field name if empty) */}
                  <div className="p-7 sm:p-8 rounded-[28px] bg-[#E3EEF2] space-y-3">
                    <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#0A5E6E] block">
                      About This Experience
                    </span>
                    <h3 className="font-hero-display text-2xl sm:text-3xl text-[#1A1816] tracking-tight">
                      Experience Overview
                    </h3>
                    <div className="text-sm sm:text-[15px] text-[#1A1816]/85 leading-relaxed whitespace-pre-line font-medium">
                      {description.trim() || 'Experience Overview'}
                    </div>
                  </div>

                  {/* 3. Optional Activity Itinerary — completely omitted if host added none */}
                  {itineraryItems.filter((s) => s.timeLabel?.trim() && s.title?.trim()).length > 0 && (
                    <div className="bg-[#1A1816] text-[#FAF9F6] p-6 sm:p-7 rounded-[28px] space-y-5">
                      <div className="space-y-0.5">
                        <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#00A8C6] block">
                          Step by step
                        </span>
                        <h3 className="font-display text-xl font-extrabold text-white tracking-tight">
                          Activity Itinerary
                        </h3>
                      </div>

                      <div className="relative pl-9 ml-2 space-y-4">
                        <div
                          className="absolute left-[11px] top-3 bottom-3 w-[2.5px] rounded-full bg-white/15"
                          aria-hidden="true"
                        />
                        {itineraryItems
                          .filter((s) => s.timeLabel?.trim() && s.title?.trim())
                          .map((step, idx) => (
                            <div key={idx} className="relative">
                              <span
                                aria-hidden="true"
                                className="absolute -left-[37px] top-1.5 w-6 h-6 rounded-full bg-[#F7E7C8] text-[#1A1816] text-[11px] font-extrabold flex items-center justify-center ring-4 ring-[#1A1816]"
                              >
                                {idx + 1}
                              </span>
                              <div className="rounded-2xl bg-white/[0.07] p-4 space-y-1.5">
                                <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#00A8C6]/20 text-[#7CE4F5] font-mono text-[11px] font-bold">
                                  {step.timeLabel}
                                </span>
                                <h4 className="text-sm sm:text-base font-extrabold text-white">
                                  {step.title}
                                </h4>
                                {step.description?.trim() && (
                                  <p className="text-xs sm:text-sm text-[#CFC8BE] leading-relaxed">
                                    {step.description}
                                  </p>
                                )}
                              </div>
                            </div>
                          ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* RIGHT COLUMN (lg:col-span-5): TACTILE 3D-TILT WEEKEND PASS PREVIEW */}
                <div className="lg:col-span-5 lg:sticky lg:top-8 self-start px-3 -mx-3 py-2 -my-2">
                  <TiltCard3D maxTilt={4.5} sheen={true}>
                    <div className="overflow-visible rounded-[28px] shadow-[0_24px_48px_-20px_rgba(26,24,22,0.22)]">
                      {/* TICKET TOP HALF */}
                      <div className="bg-[#F7E7C8] rounded-t-[28px] p-5 sm:p-6 space-y-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#5C564E]">
                            Weekend Pass · {selectedVenue?.city || 'City'}
                          </span>
                          <span className="px-3 py-1 rounded-full bg-white text-[#1A1816] text-[11px] font-bold">
                            {VISIBILITY_OPTIONS.find((v) => v.id === visibility)?.label || 'Visibility'}
                          </span>
                        </div>

                        {/* Session Price Field Name */}
                        <div className="flex items-baseline justify-between gap-2 pb-3.5 border-b border-[#1A1816]/12">
                          <div className="flex items-baseline gap-2">
                            <span className="font-hero-display text-3xl sm:text-4xl font-extrabold text-[#1A1816] leading-none">
                              Price
                            </span>
                            <span className="text-xs font-semibold text-[#5C564E]">per pass</span>
                          </div>
                          <span className="text-[11px] font-semibold text-[#5C564E]">
                            Duration
                          </span>
                        </div>

                        {/* Session Date / Time / Spots Field Names */}
                        <div className="space-y-2">
                          <span className="block text-[10px] font-bold uppercase tracking-[0.12em] text-[#5C564E]">
                            Session Schedule
                          </span>
                          <div className="w-full rounded-2xl px-3.5 py-2.5 bg-white/85 flex items-center justify-between gap-2 text-left">
                            <span className="text-xs font-extrabold text-[#1A1816]">
                              Session Date · Start Time
                            </span>
                            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#EFECE6] text-[#1A1816] shrink-0">
                              Spots Left
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* PERFORATED TICKET TEAR LINE */}
                      <div className="relative h-7 bg-gradient-to-b from-[#F7E7C8] from-50% to-white to-50% flex items-center">
                        <div className="w-3.5 h-7 rounded-r-full bg-[#F4EFE6] shrink-0" />
                        <div className="flex-1 border-t-2 border-dashed border-[#1A1816]/20 mx-1.5" />
                        <div className="w-3.5 h-7 rounded-l-full bg-[#F4EFE6] shrink-0" />
                      </div>

                      {/* TICKET BOTTOM HALF */}
                      <div className="bg-white rounded-b-[28px] p-5 sm:p-6 pt-3 space-y-3.5">
                        <div className="pt-1 flex items-center justify-between gap-4">
                          <div>
                            <span className="text-[10px] uppercase tracking-[0.12em] text-[#5C564E] font-bold block">
                              Total Price
                            </span>
                            <span className="font-hero-display text-2xl sm:text-3xl font-extrabold text-[#1A1816]">
                              Price
                            </span>
                          </div>
                          <svg
                            viewBox="0 0 92 22"
                            aria-hidden="true"
                            className="w-20 h-5 text-[#1A1816]/25 shrink-0"
                            fill="currentColor"
                          >
                            <rect x="0" y="2" width="2" height="18" />
                            <rect x="4" y="2" width="1" height="18" />
                            <rect x="7" y="2" width="3" height="18" />
                            <rect x="12" y="2" width="1.5" height="18" />
                            <rect x="16" y="2" width="2.5" height="18" />
                            <rect x="21" y="2" width="1" height="18" />
                            <rect x="24" y="2" width="3.5" height="18" />
                            <rect x="30" y="2" width="1" height="18" />
                            <rect x="33" y="2" width="2" height="18" />
                            <rect x="38" y="2" width="1.5" height="18" />
                            <rect x="42" y="2" width="3" height="18" />
                            <rect x="47" y="2" width="1" height="18" />
                            <rect x="51" y="2" width="2.5" height="18" />
                            <rect x="56" y="2" width="1.5" height="18" />
                            <rect x="60" y="2" width="3" height="18" />
                            <rect x="65" y="2" width="1" height="18" />
                            <rect x="69" y="2" width="2" height="18" />
                            <rect x="73" y="2" width="3.5" height="18" />
                            <rect x="79" y="2" width="1.5" height="18" />
                            <rect x="83" y="2" width="2" height="18" />
                            <rect x="88" y="2" width="3" height="18" />
                          </svg>
                        </div>

                        <button
                          type="button"
                          disabled
                          className="w-full py-3.5 px-6 rounded-full bg-[#1A1816] text-white font-semibold text-sm flex items-center justify-center gap-2 opacity-90 cursor-not-allowed"
                        >
                          <span>Claim Your Pass — Price</span>
                          <ArrowRight className="w-4 h-4 text-[#F7E7C8]" />
                        </button>
                      </div>
                    </div>
                  </TiltCard3D>
                </div>
              </div>

              {/* BOTTOM BENTO ROW: Optional Included, Optional Requirements, Mandatory Venue */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {selectedPerks.length > 0 && (
                  <div className="p-6 sm:p-7 rounded-[28px] bg-[#0A5E6E] text-white space-y-3">
                    <h4 className="text-xs font-bold uppercase tracking-[0.14em] text-[#F7E7C8] flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-[#F7E7C8]" />
                      What&apos;s included
                    </h4>
                    <ul className="space-y-2.5 text-xs sm:text-sm text-white/90 font-medium">
                      {selectedPerks.map((item, i) => (
                        <li key={i} className="flex items-start gap-2.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#F7E7C8] mt-1.5 shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {selectedRequirements.length > 0 && (
                  <div className="p-6 sm:p-7 rounded-[28px] bg-[#F7E7C8] space-y-3">
                    <h4 className="text-xs font-bold uppercase tracking-[0.14em] text-[#1A1816] flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-[#0891B2]" />
                      Good to know
                    </h4>
                    <ul className="space-y-2.5 text-xs sm:text-sm text-[#1A1816]/80 font-medium">
                      {selectedRequirements.map((req, i) => (
                        <li key={i} className="flex items-start gap-2.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#1A1816] mt-1.5 shrink-0" />
                          <span>{req}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="p-6 sm:p-7 rounded-[28px] bg-[#1A1816] text-white space-y-3 flex flex-col justify-between">
                  <div className="space-y-2.5">
                    <h4 className="text-xs font-bold uppercase tracking-[0.14em] text-[#00A8C6] flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-[#00A8C6]" />
                      Venue &amp; Location
                    </h4>
                    <p className="text-base font-extrabold text-white">
                      {selectedVenue ? selectedVenue.venueName : 'Venue Name'}
                    </p>
                    <p className="text-xs sm:text-sm text-[#CFC8BE] leading-relaxed">
                      {selectedVenue
                        ? `${selectedVenue.address}, ${selectedVenue.city}`
                        : 'Venue Address, City'}
                    </p>
                    {selectedVenue?.venueType && (
                      <p className="text-xs font-semibold text-[#F7E7C8]">
                        {VENUE_TYPE_OPTIONS.find((t) => t.value === selectedVenue.venueType)?.label || selectedVenue.venueType}
                        {selectedVenue.totalCapacity ? ` · Capacity: ${selectedVenue.totalCapacity}` : ''}
                      </p>
                    )}
                    {selectedVenue?.contactNumber && (
                      <p className="text-xs text-[#CFC8BE] inline-flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-[#00A8C6]" />
                        <span>{selectedVenue.contactNumber}</span>
                      </p>
                    )}
                    {Array.isArray(selectedVenue?.amenities) && selectedVenue.amenities.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {selectedVenue.amenities.map((facility, idx) => (
                          <span
                            key={idx}
                            className="px-2.5 py-0.5 rounded-full bg-white/10 text-[11px] font-semibold text-[#F7E7C8]"
                          >
                            {facility}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      </div>
    </div>
  );
};
