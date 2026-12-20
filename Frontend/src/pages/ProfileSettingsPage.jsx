import React, { useState, useEffect, useRef } from 'react';
import {
  Mail,
  Phone,
  ShieldCheck,
  ArrowRight,
  LogOut,
  Pencil,
  Check,
  X,
  Ticket,
  Bookmark,
  Flame,
  AlertCircle,
  Trash2,
  Building2,
  Landmark,
  FileCheck2,
  Camera,
  MapPin,
  Calendar,
  User as UserIcon,
  Settings as SettingsIcon,
  CheckCircle2,
  Circle,
  AlertTriangle,
  Users,
  Plus,
  Clock
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useWishlist } from '../context/WishlistContext';
import { InputOTP } from '../components/watermelon/InputOTP';

const NAME_REGEX = /^[A-Za-z][A-Za-z\s'-]{0,49}$/;
const EMAIL_REGEX = /^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const MOBILE_REGEX = /^(?!(\d)\1{9})[6-9]\d{9}$/;
const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;

const HOME_HUBS = ['Pune', 'Mumbai'];
const RELATIONSHIP_OPTIONS = ['Friend', 'Partner', 'Family', 'Colleague'];

const buildGuestInitials = (name = '') => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'WG';
  return parts.map((p) => p[0]).join('').slice(0, 2).toUpperCase();
};

const splitFullName = (fullName = '') => {
  const parts = String(fullName).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { firstName: '', lastName: '' };
  if (parts.length === 1) return { firstName: parts[0], lastName: '' };
  return { firstName: parts[0], lastName: parts.slice(1).join(' ') };
};

const formatMemberSince = (createdAt) => {
  const date = createdAt ? new Date(createdAt) : new Date();
  if (Number.isNaN(date.getTime())) return 'Dec 2026';
  return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
};

export const ProfileSettingsPage = ({
  experiences = [],
  onSelectExperience,
  onSwitchToHost,
  onSwitchToGuest,
  onOpenPasses,
  onOpenDiscover,
  onLogout,
  showToast
}) => {
  const {
    user,
    passes,
    savedGuests,
    saveCircleGuest,
    removeCircleGuest,
    sendOtp,
    updateProfile,
    verifyAndAttachContact,
    updateSocialProfile,
    deactivateAccount,
    submitOrganizerOnboarding
  } = useAuth();

  const { wishlistIds, toggleWishlist } = useWishlist();
  const isHost = user?.role === 'HOST';
  const fileInputRef = useRef(null);
  const contactPanelRef = useRef(null);

  const [activeTab, setActiveTab] = useState('profile');
  const [checklistDismissed, setChecklistDismissed] = useState(false);

  // Social Profile Edit State
  const [editingProfile, setEditingProfile] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [bio, setBio] = useState('');
  const [homeHub, setHomeHub] = useState('');
  const [profileError, setProfileError] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // Settings: Add & Verify Contact State
  const [verifyingField, setVerifyingField] = useState(null);
  const [contactInput, setContactInput] = useState('');
  const [contactOtpStep, setContactOtpStep] = useState('input');
  const [contactOtp, setContactOtp] = useState('');
  const [contactError, setContactError] = useState('');
  const [contactBusy, setContactBusy] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);

  // Host Onboarding Modal
  const [showHostModal, setShowHostModal] = useState(false);
  const [hostForm, setHostForm] = useState({
    organizerName: '',
    description: '',
    accountHolderName: '',
    accountNumber: '',
    ifsc: '',
    upiId: '',
    documentType: 'IDENTITY_PROOF',
    storageKey: ''
  });
  const [hostError, setHostError] = useState('');
  const [submittingHost, setSubmittingHost] = useState(false);

  // Deactivate Account Modal
  const [showDeactivateModal, setShowDeactivateModal] = useState(false);
  const [deactivating, setDeactivating] = useState(false);
  const [deactivateError, setDeactivateError] = useState('');

  // My Circle (Saved Guests) Modal
  const [showGuestModal, setShowGuestModal] = useState(false);
  const [guestForm, setGuestForm] = useState({
    id: null,
    fullName: '',
    mobileNumber: '',
    email: '',
    relationship: ''
  });
  const [guestError, setGuestError] = useState('');

  useEffect(() => {
    const parsed = splitFullName(user?.name);
    setFirstName(parsed.firstName);
    setLastName(parsed.lastName);
    setBio(user?.bio || '');
    setHomeHub(user?.homeHub || '');
  }, [user?.name, user?.bio, user?.homeHub]);

  useEffect(() => {
    if (contactOtpStep !== 'otp' || resendTimer <= 0) return;
    const timer = setInterval(() => {
      setResendTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [contactOtpStep, resendTimer]);

  const savedExperiences = experiences.filter((exp) => wishlistIds.includes(exp.id));
  const savedPreview = savedExperiences.slice(0, 2);
  const trendingExperiences = experiences.slice(0, 2);
  const upcomingPasses = passes.filter((p) => !p.isPast);
  const pastPasses = passes.filter((p) => p.isPast);
  const nextPass = upcomingPasses[0] || null;

  // Trust & Completion checklist
  const completionItems = [
    {
      id: 'photo',
      label: 'Add a photo',
      done: Boolean(user?.avatarUrl),
      onClick: () => fileInputRef.current?.click()
    },
    {
      id: 'city',
      label: 'Pick your city',
      done: Boolean(user?.homeHub),
      onClick: () => {
        setActiveTab('profile');
        setEditingProfile(true);
      }
    },
    {
      id: 'bio',
      label: 'Add a short bio',
      done: Boolean(user?.bio?.trim()),
      onClick: () => {
        setActiveTab('profile');
        setEditingProfile(true);
      }
    },
    {
      id: 'email',
      label: 'Verify email',
      done: Boolean(user?.email),
      onClick: () => jumpToVerifyContact('email')
    }
  ];
  const completedCount = completionItems.filter((item) => item.done).length;
  const completionPercent = Math.round((completedCount / completionItems.length) * 100);

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast?.('Please select an image file.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      showToast?.('Please pick a photo smaller than 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      updateSocialProfile({ avatarUrl: String(reader.result || '') });
      showToast?.('Profile photo updated.');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const f = firstName.trim();
    const l = lastName.trim();
    if (!NAME_REGEX.test(f) || !NAME_REGEX.test(l)) {
      setProfileError('Enter valid first and last names (letters, spaces, or hyphens only).');
      return;
    }

    setSavingProfile(true);
    setProfileError('');
    try {
      await updateProfile({
        firstName: f,
        lastName: l,
        bio: bio.trim(),
        homeHub
      });
      setEditingProfile(false);
      showToast?.('Profile updated.');
    } catch (err) {
      setProfileError(err?.message || 'Could not update your profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const openContactVerification = (field) => {
    setVerifyingField(field);
    setContactInput('');
    setContactOtpStep('input');
    setContactOtp('');
    setContactError('');
    setResendTimer(0);
  };

  const jumpToVerifyContact = (field) => {
    setActiveTab('settings');
    openContactVerification(field);
    setTimeout(() => {
      contactPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      contactPanelRef.current?.querySelector('input')?.focus();
    }, 60);
  };

  const handleSendContactOtp = async (e) => {
    e?.preventDefault?.();
    const isEmail = verifyingField === 'email';
    const normalized = isEmail
      ? contactInput.trim().toLowerCase()
      : contactInput.replace(/\D/g, '');

    if (isEmail && !EMAIL_REGEX.test(normalized)) {
      setContactError('Please enter a valid email address.');
      return;
    }
    if (!isEmail && !MOBILE_REGEX.test(normalized)) {
      setContactError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    setContactBusy(true);
    setContactError('');
    try {
      const res = await sendOtp({
        channel: isEmail ? 'EMAIL' : 'SMS',
        target: normalized,
        purpose: 'ADD_CONTACT'
      });
      setContactOtpStep('otp');
      setContactOtp('');
      setResendTimer(res?.cooldownSeconds || 30);
    } catch (err) {
      setContactError(err?.message || 'Failed to send verification code.');
    } finally {
      setContactBusy(false);
    }
  };

  const handleSaveVerifiedContact = async (e) => {
    e.preventDefault();
    if (!contactOtp || contactOtp.length < 6) {
      setContactError('Please enter the 6-digit verification code.');
      return;
    }

    const isEmail = verifyingField === 'email';
    const target = isEmail
      ? contactInput.trim().toLowerCase()
      : contactInput.replace(/\D/g, '');

    setContactBusy(true);
    setContactError('');
    try {
      await verifyAndAttachContact({
        channel: isEmail ? 'EMAIL' : 'SMS',
        target,
        otp: contactOtp
      });
      setVerifyingField(null);
      showToast?.(isEmail ? 'Email address verified & saved.' : 'Mobile number verified & saved.');
    } catch (err) {
      setContactError(err?.message || 'Could not verify and save contact details.');
    } finally {
      setContactBusy(false);
    }
  };

  const handleBecomeHostClick = () => {
    if (user?.organizerId) {
      onSwitchToHost?.();
      return;
    }
    setHostForm((prev) => ({
      ...prev,
      organizerName: prev.organizerName || user?.name || '',
      accountHolderName: prev.accountHolderName || user?.name || ''
    }));
    setHostError('');
    setShowHostModal(true);
  };

  const handleSubmitHostOnboarding = async (e) => {
    e.preventDefault();
    if (!hostForm.organizerName.trim() || hostForm.description.trim().length < 10) {
      setHostError('Provide an organizer name and a brief description (at least 10 characters).');
      return;
    }
    if (
      !hostForm.accountHolderName.trim() ||
      !/^\d{9,18}$/.test(hostForm.accountNumber.trim()) ||
      !IFSC_REGEX.test(hostForm.ifsc.trim().toUpperCase())
    ) {
      setHostError('Enter valid bank details (9–18 digit account number and 11-character IFSC).');
      return;
    }
    if (!hostForm.storageKey.trim()) {
      setHostError('Provide a KYC document reference / file key.');
      return;
    }

    setSubmittingHost(true);
    setHostError('');
    try {
      await submitOrganizerOnboarding({
        organizerName: hostForm.organizerName,
        description: hostForm.description,
        bankAccount: {
          accountHolderName: hostForm.accountHolderName,
          accountNumber: hostForm.accountNumber,
          ifsc: hostForm.ifsc,
          upiId: hostForm.upiId
        },
        document: {
          documentType: hostForm.documentType,
          storageKey: hostForm.storageKey
        }
      });
      setShowHostModal(false);
      showToast?.('Welcome to Weekend Host Studio!');
      onSwitchToHost?.();
    } catch (err) {
      setHostError(err?.message || 'Could not complete organizer onboarding.');
    } finally {
      setSubmittingHost(false);
    }
  };

  const handleConfirmDeactivate = async () => {
    setDeactivating(true);
    setDeactivateError('');
    try {
      await deactivateAccount();
      setShowDeactivateModal(false);
      onLogout?.();
    } catch (err) {
      setDeactivateError(err?.message || 'Could not deactivate account.');
    } finally {
      setDeactivating(false);
    }
  };

  const openAddGuestModal = () => {
    setGuestForm({
      id: null,
      fullName: '',
      mobileNumber: '',
      email: '',
      relationship: ''
    });
    setGuestError('');
    setShowGuestModal(true);
  };

  const openEditGuestModal = (guest) => {
    setGuestForm({
      id: guest.id,
      fullName: guest.fullName || '',
      mobileNumber: String(guest.mobileNumber || '').replace(/^\+91\s*/, '').replace(/\D/g, ''),
      email: guest.email || '',
      relationship: guest.relationship || ''
    });
    setGuestError('');
    setShowGuestModal(true);
  };

  const handleSaveGuest = async (e) => {
    e.preventDefault();
    const cleanName = guestForm.fullName.trim();
    const cleanDigits = guestForm.mobileNumber.replace(/\D/g, '');
    const cleanEmail = guestForm.email.trim().toLowerCase();

    if (!NAME_REGEX.test(cleanName)) {
      setGuestError('Enter a valid full name (letters, spaces, or hyphens only).');
      return;
    }
    if (!MOBILE_REGEX.test(cleanDigits)) {
      setGuestError('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (cleanEmail && !EMAIL_REGEX.test(cleanEmail)) {
      setGuestError('Enter a valid email address or leave it blank.');
      return;
    }

    setGuestError('');
    try {
      await saveCircleGuest({
        id: guestForm.id,
        fullName: cleanName,
        mobileNumber: `+91 ${cleanDigits}`,
        email: cleanEmail,
        relationship: guestForm.relationship
      });
      setShowGuestModal(false);
      showToast?.(guestForm.id ? 'Guest updated in My Circle.' : 'Guest added to My Circle.');
    } catch (err) {
      setGuestError(err?.message || 'Could not save guest.');
    }
  };

  const handleRemoveGuest = async (guest) => {
    try {
      await removeCircleGuest(guest.id);
      showToast?.(`Removed ${guest.fullName} from My Circle.`);
    } catch (err) {
      showToast?.(err?.message || 'Could not remove guest.');
    }
  };

  const inputClass =
    'w-full bg-white border border-[#1A1816]/15 focus:border-[#1A1816] rounded-xl px-3.5 py-2.5 text-sm text-[#1A1816] font-medium focus:outline-none transition-colors';

  const renderExperienceCard = (exp, { isSavedCard }) => {
    const nextSession =
      exp.sessions?.find((s) => s.status === 'OPEN' && s.availableSpots > 0) || exp.sessions?.[0];
    return (
      <div
        key={exp.id}
        className="bg-white border border-[#1A1816]/8 rounded-[24px] overflow-hidden flex flex-col justify-between"
      >
        <div className="flex gap-3.5 p-4">
          <img
            src={exp.images?.[0] || '/media/exp-boardgames.jpg'}
            alt={exp.title}
            className="w-20 h-20 rounded-2xl object-cover shrink-0 bg-[#EFECE6]"
          />
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#00A8C6]">
                {exp.location?.city || 'Pune'} · ₹{exp.price}
              </span>
              {isSavedCard && (
                <button
                  type="button"
                  onClick={() => toggleWishlist(exp.id)}
                  title="Remove from saved"
                  className="text-[#5C564E] hover:text-[#1A1816] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <h3 className="text-sm font-extrabold text-[#1A1816] line-clamp-2 leading-snug">
              {exp.title}
            </h3>
            {nextSession && (
              <p className="text-[11px] text-[#5C564E] flex items-center gap-1 truncate">
                <Calendar className="w-3 h-3 text-[#00A8C6] shrink-0" />
                <span className="truncate">
                  {nextSession.date} · {nextSession.startTime}
                </span>
              </p>
            )}
          </div>
        </div>

        <div className="px-4 pb-4 pt-0">
          <button
            type="button"
            onClick={() => onSelectExperience?.(exp)}
            className="w-full py-2.5 px-4 rounded-full bg-[#1A1816] hover:bg-[#00A8C6] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <span>View &amp; Book</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="w-full px-4 sm:px-6 py-8 space-y-6">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handlePhotoUpload}
      />

      {/* 1. Full-Width Top: Hero Card */}
      <div
        className={`rounded-[28px] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5 ${
          isHost ? 'bg-[#00A8C6] text-white' : 'bg-[#F7E7C8] text-[#1A1816]'
        }`}
      >
        <div className="flex items-center gap-5">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Upload profile photo"
            className={`relative w-18 h-18 rounded-2xl overflow-hidden flex items-center justify-center font-hero-display text-2xl font-extrabold shrink-0 group cursor-pointer shadow-sm ${
              isHost ? 'bg-white text-[#1A1816]' : 'bg-[#1A1816] text-white'
            }`}
          >
            {user?.avatarUrl ? (
              <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
            ) : (
              <span>{user?.avatarInitials || 'WM'}</span>
            )}
            <span className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <Camera className="w-5 h-5 text-white" />
            </span>
          </button>

          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-block px-3 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                  isHost ? 'bg-white/20 text-white' : 'bg-white text-[#1A1816]'
                }`}
              >
                {isHost ? 'HOST' : 'GUEST'}
              </span>
              {user?.isVerified && (
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                    isHost ? 'bg-[#F7E7C8] text-[#1A1816]' : 'bg-[#00A8C6] text-white'
                  }`}
                >
                  ✓ Verified
                </span>
              )}
            </div>

            <h1 className="font-hero-display text-2xl sm:text-3xl font-extrabold leading-tight">
              {user?.name || 'Weekend Member'}
            </h1>

            <p
              className={`text-xs sm:text-sm font-medium flex flex-wrap items-center gap-1.5 ${
                isHost ? 'text-white/90' : 'text-[#5C564E]'
              }`}
            >
              <MapPin className={`w-3.5 h-3.5 ${isHost ? 'text-[#F7E7C8]' : 'text-[#00A8C6]'}`} />
              <span>{user?.homeHub || 'Pune & Mumbai'}</span>
              <span>•</span>
              <span>Member since {formatMemberSince(user?.createdAt)}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-center">
          {isHost ? (
            <button
              type="button"
              onClick={onSwitchToHost}
              className="text-xs font-bold underline underline-offset-4 text-white hover:text-[#F7E7C8] cursor-pointer whitespace-nowrap"
            >
              Open Host Studio →
            </button>
          ) : (
            <button
              type="button"
              onClick={handleBecomeHostClick}
              className="text-xs font-bold text-[#5C564E] hover:text-[#1A1816] underline underline-offset-4 cursor-pointer whitespace-nowrap"
            >
              Become a Host →
            </button>
          )}
        </div>
      </div>

      {/* 2. Full-Width Tabs */}
      <div className="flex items-center gap-2 border-b border-[#1A1816]/10 pb-2">
        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
            activeTab === 'profile'
              ? 'bg-[#1A1816] text-white'
              : 'text-[#5C564E] hover:text-[#1A1816] hover:bg-[#EFECE6]/70'
          }`}
        >
          <UserIcon className="w-4 h-4" />
          <span>Profile</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('circle')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
            activeTab === 'circle'
              ? 'bg-[#1A1816] text-white'
              : 'text-[#5C564E] hover:text-[#1A1816] hover:bg-[#EFECE6]/70'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>My Circle</span>
          {savedGuests.length > 0 && (
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                activeTab === 'circle'
                  ? 'bg-white/20 text-white'
                  : 'bg-[#F7E7C8] text-[#1A1816]'
              }`}
            >
              {savedGuests.length}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('settings')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
            activeTab === 'settings'
              ? 'bg-[#1A1816] text-white'
              : 'text-[#5C564E] hover:text-[#1A1816] hover:bg-[#EFECE6]/70'
          }`}
        >
          <SettingsIcon className="w-4 h-4" />
          <span>Login &amp; Security</span>
        </button>
      </div>

      {activeTab === 'profile' ? (
        <div className="space-y-6">
          {/* 3. Full-Width Conditional Completion Banner (hides at 100% or dismissed) */}
          {!checklistDismissed && completedCount < completionItems.length && (
            <div className="bg-white border border-[#1A1816]/10 rounded-[24px] p-5 space-y-3.5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-extrabold text-[#1A1816]">
                      Complete your Weekend profile
                    </span>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#F7E7C8] text-[#1A1816]">
                      {completionPercent}%
                    </span>
                  </div>
                  <p className="text-xs text-[#5C564E] mt-0.5">
                    Hosts running small-group cohorts love knowing who is joining the circle.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setChecklistDismissed(true)}
                  aria-label="Dismiss profile checklist"
                  className="p-1.5 rounded-full hover:bg-[#EFECE6] text-[#5C564E] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="w-full h-1.5 bg-[#EFECE6] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#00A8C6] transition-all duration-300"
                  style={{ width: `${completionPercent}%` }}
                />
              </div>

              <div className="flex flex-wrap gap-2">
                {completionItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    disabled={item.done}
                    onClick={item.onClick}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                      item.done
                        ? 'bg-[#EFECE6]/60 border-transparent text-[#5C564E] line-through'
                        : 'bg-[#FAF9F6] border-[#1A1816]/15 hover:border-[#00A8C6] text-[#1A1816] cursor-pointer'
                    }`}
                  >
                    {item.done ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#00A8C6]" />
                    ) : (
                      <Circle className="w-3.5 h-3.5 text-[#5C564E]" />
                    )}
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 4. Asymmetric 1/3 - 2/3 Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:items-start">
            {/* Left Column (4 cols): Sticky About You */}
            <aside className="lg:col-span-4 lg:sticky lg:top-24 order-2 lg:order-1">
              <div className="bg-white border border-[#1A1816]/8 rounded-[28px] p-6 space-y-5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-extrabold text-[#1A1816]">
                      About You
                    </h2>
                    <p className="text-[11px] text-[#5C564E]">
                      Shared with hosts when you RSVP
                    </p>
                  </div>
                  {!editingProfile && (
                    <button
                      type="button"
                      onClick={() => {
                        setProfileError('');
                        setEditingProfile(true);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#1A1816]/15 hover:border-[#1A1816] text-xs font-bold text-[#1A1816] cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                  )}
                </div>

                {editingProfile ? (
                  <form onSubmit={handleSaveProfile} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E] mb-1">
                          First Name
                        </label>
                        <input
                          type="text"
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          className={inputClass}
                          placeholder="First name"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E] mb-1">
                          Last Name
                        </label>
                        <input
                          type="text"
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          className={inputClass}
                          placeholder="Last name"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E] mb-1.5">
                        Home Hub
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {HOME_HUBS.map((city) => (
                          <button
                            key={city}
                            type="button"
                            onClick={() => setHomeHub(city)}
                            className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                              homeHub === city
                                ? 'bg-[#1A1816] text-white border-[#1A1816]'
                                : 'bg-[#FAF9F6] text-[#5C564E] border-[#1A1816]/15 hover:text-[#1A1816]'
                            }`}
                          >
                            {city}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E] mb-1">
                        Short Bio ({bio.length}/200)
                      </label>
                      <textarea
                        rows={3}
                        maxLength={200}
                        value={bio}
                        onChange={(e) => setBio(e.target.value)}
                        placeholder="e.g. Product designer into strategy board games, filter coffee, and Sunday treks."
                        className={inputClass}
                      />
                    </div>

                    {profileError && (
                      <p className="text-xs font-semibold text-[#C53030] flex items-center gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{profileError}</span>
                      </p>
                    )}

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          const parsed = splitFullName(user?.name);
                          setFirstName(parsed.firstName);
                          setLastName(parsed.lastName);
                          setBio(user?.bio || '');
                          setHomeHub(user?.homeHub || '');
                          setEditingProfile(false);
                        }}
                        className="px-3.5 py-2 rounded-full border border-[#1A1816]/15 text-xs font-bold text-[#5C564E] hover:text-[#1A1816] cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={savingProfile}
                        className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-xs font-bold disabled:opacity-60 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5 text-[#00A8C6]" />
                        <span>{savingProfile ? 'Saving...' : 'Save'}</span>
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="space-y-4">
                    <div className="bg-[#FAF9F6] rounded-2xl p-3.5 space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C564E]">
                        Bio
                      </span>
                      <p className="text-xs sm:text-sm text-[#1A1816] leading-relaxed">
                        {user?.bio || (
                          <span className="text-[#5C564E]">
                            Tell hosts what brings you to Weekend.
                          </span>
                        )}
                      </p>
                    </div>

                    <div className="bg-[#FAF9F6] rounded-2xl p-3.5 space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C564E]">
                        Home Hub
                      </span>
                      <p className="text-sm font-bold text-[#1A1816]">
                        {user?.homeHub || (
                          <span className="text-[#5C564E] font-medium">Not selected yet</span>
                        )}
                      </p>
                    </div>

                    {/* Trust & Verification Badges */}
                    <div className="pt-3 border-t border-[#EFECE6] space-y-2.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C564E] block">
                        Trust &amp; Verification
                      </span>
                      <div className="flex flex-col gap-2 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-[#1A1816] font-medium">
                            {user?.email ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#00A8C6]" />
                            ) : (
                              <Circle className="w-3.5 h-3.5 text-[#5C564E]" />
                            )}
                            <span>{user?.email ? 'Email verified' : 'Email not verified'}</span>
                          </span>
                          {!user?.email && (
                            <button
                              type="button"
                              onClick={() => jumpToVerifyContact('email')}
                              className="text-[11px] font-bold text-[#00A8C6] hover:underline cursor-pointer"
                            >
                              Verify →
                            </button>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-[#1A1816] font-medium">
                            {user?.phone ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#00A8C6]" />
                            ) : (
                              <Circle className="w-3.5 h-3.5 text-[#5C564E]" />
                            )}
                            <span>{user?.phone ? 'Mobile verified' : 'Mobile not verified'}</span>
                          </span>
                          {!user?.phone && (
                            <button
                              type="button"
                              onClick={() => jumpToVerifyContact('phone')}
                              className="text-[11px] font-bold text-[#00A8C6] hover:underline cursor-pointer"
                            >
                              Verify →
                            </button>
                          )}
                        </div>

                        <span className="inline-flex items-center gap-1.5 text-[#1A1816] font-medium">
                          <ShieldCheck
                            className={`w-3.5 h-3.5 ${
                              user?.isVerified ? 'text-[#00A8C6]' : 'text-[#5C564E]'
                            }`}
                          />
                          <span>
                            {user?.isVerified
                              ? `ID Verified (${user.verifiedSuffix || 'Aadhaar'})`
                              : 'ID verified at checkout'}
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </aside>

            {/* Right Column (8 cols): Lightweight Previews linking to /my-passes */}
            <main className="lg:col-span-8 space-y-6 order-1 lg:order-2">
              {/* 1. Next Up (Max 1 Pass, or slim 1-line banner if 0) */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-extrabold text-[#1A1816] flex items-center gap-2">
                    <Ticket className="w-4 h-4 text-[#00A8C6]" />
                    <span>Next Up</span>
                  </h2>
                  {upcomingPasses.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onOpenPasses?.('upcoming')}
                      className="text-xs font-bold text-[#00A8C6] hover:underline cursor-pointer"
                    >
                      View all passes →
                    </button>
                  )}
                </div>

                {nextPass ? (
                  <div className="bg-[#F7E7C8] border border-[#1A1816]/8 rounded-[24px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4 min-w-0">
                      <img
                        src={nextPass.coverImage || '/media/exp-boardgames.jpg'}
                        alt={nextPass.experienceTitle}
                        className="w-16 h-16 rounded-2xl object-cover shrink-0 bg-[#EFECE6]"
                      />
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded-full bg-white text-[#1A1816] text-[10px] font-extrabold uppercase tracking-wider">
                            ADMIT {nextPass.guestCount || 1}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-[#00A8C6] text-white text-[10px] font-bold">
                            Confirmed
                          </span>
                        </div>
                        <h3 className="text-sm font-extrabold text-[#1A1816] truncate">
                          {nextPass.experienceTitle}
                        </h3>
                        <p className="text-xs text-[#5C564E] flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-[#00A8C6]" />
                            {nextPass.date}
                          </span>
                          {nextPass.time && (
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3 h-3 text-[#00A8C6]" />
                              {nextPass.time}
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenPasses?.('upcoming')}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-xs font-bold shrink-0 cursor-pointer self-start sm:self-center"
                    >
                      <span>Open Pass</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#F7E7C8]" />
                    </button>
                  </div>
                ) : (
                  <div className="bg-white border border-[#1A1816]/8 rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs sm:text-sm font-medium text-[#5C564E]">
                      No upcoming passes yet — grab a spot for this Saturday or Sunday.
                    </span>
                    <button
                      type="button"
                      onClick={onOpenDiscover}
                      className="text-xs font-bold text-[#00A8C6] hover:underline cursor-pointer shrink-0"
                    >
                      Find your first weekend plan →
                    </button>
                  </div>
                )}
              </section>

              {/* 2. Saved Preview (Max 2 Cards, or Trending this weekend when empty) */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-extrabold text-[#1A1816] flex items-center gap-2">
                    {savedExperiences.length > 0 ? (
                      <>
                        <Bookmark className="w-4 h-4 text-[#00A8C6]" />
                        <span>Saved Preview</span>
                      </>
                    ) : (
                      <>
                        <Flame className="w-4 h-4 text-[#00A8C6]" />
                        <span>Trending this weekend</span>
                      </>
                    )}
                  </h2>

                  {savedExperiences.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onOpenPasses?.('saved')}
                      className="text-xs font-bold text-[#00A8C6] hover:underline cursor-pointer"
                    >
                      View all ({savedExperiences.length}) →
                    </button>
                  )}
                </div>

                {savedExperiences.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {savedPreview.map((exp) => renderExperienceCard(exp, { isSavedCard: true }))}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {trendingExperiences.map((exp) => renderExperienceCard(exp, { isSavedCard: false }))}
                  </div>
                )}
              </section>

              {/* 3. Activity Snapshot (links to /my-passes?tab=past) */}
              <button
                type="button"
                onClick={() => onOpenPasses?.('past')}
                className="w-full bg-white hover:bg-[#FAF9F6] border border-[#1A1816]/8 rounded-2xl px-5 py-4 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
              >
                <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-bold text-[#1A1816]">
                  <span>{pastPasses.length} {pastPasses.length === 1 ? 'Weekend' : 'Weekends'} Attended</span>
                  <span className="text-[#5C564E]">•</span>
                  <span>{savedExperiences.length} Saved</span>
                </div>
                <span className="text-xs font-bold text-[#00A8C6] shrink-0">
                  Past weekends →
                </span>
              </button>
            </main>
          </div>
        </div>
      ) : activeTab === 'circle' ? (
        /* My Circle Tab */
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-extrabold text-[#1A1816]">
                My Circle
              </h2>
              <p className="text-xs sm:text-sm text-[#5C564E]">
                Save friends you often book with for 1-click checkout.
              </p>
            </div>
            <button
              type="button"
              onClick={openAddGuestModal}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#1A1816] hover:bg-[#00A8C6] text-white text-xs font-bold transition-colors cursor-pointer self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>Add Guest</span>
            </button>
          </div>

          {savedGuests.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {savedGuests.map((guest) => (
                <div
                  key={guest.id}
                  className="bg-white border border-[#1A1816]/8 rounded-[24px] p-5 flex items-start justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="w-12 h-12 rounded-2xl bg-[#F7E7C8] text-[#1A1816] flex items-center justify-center font-hero-display text-base font-extrabold shrink-0">
                      {buildGuestInitials(guest.fullName)}
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-extrabold text-[#1A1816] truncate">
                          {guest.fullName}
                        </h3>
                        {guest.relationship && (
                          <span className="px-2.5 py-0.5 rounded-full bg-[#EFECE6] text-[10px] font-bold text-[#5C564E]">
                            {guest.relationship}
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-medium text-[#5C564E] flex items-center gap-1.5">
                        <Phone className="w-3 h-3 text-[#00A8C6] shrink-0" />
                        <span>{guest.mobileNumber}</span>
                      </p>
                      {guest.email && (
                        <p className="text-xs text-[#5C564E] flex items-center gap-1.5 truncate">
                          <Mail className="w-3 h-3 text-[#00A8C6] shrink-0" />
                          <span className="truncate">{guest.email}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditGuestModal(guest)}
                      title="Edit guest"
                      className="p-2 rounded-full hover:bg-[#EFECE6] text-[#5C564E] hover:text-[#1A1816] transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveGuest(guest)}
                      title="Remove guest"
                      className="p-2 rounded-full hover:bg-[#FFF5F5] text-[#5C564E] hover:text-[#C53030] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white border border-[#1A1816]/8 rounded-[28px] p-8 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#F7E7C8] text-[#1A1816] flex items-center justify-center mx-auto">
                <Users className="w-5 h-5" />
              </div>
              <div className="space-y-1 max-w-md mx-auto">
                <h3 className="text-sm font-extrabold text-[#1A1816]">
                  Your circle is empty
                </h3>
                <p className="text-xs text-[#5C564E]">
                  Add friends or partners you regularly attend Weekend circles with so you can add them at checkout in one click.
                </p>
              </div>
              <button
                type="button"
                onClick={openAddGuestModal}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#00A8C6] hover:bg-[#0092AD] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add your first guest</span>
              </button>
            </div>
          )}
        </div>
      ) : (
        /* Login & Security Tab (8 / 4 asymmetric layout) */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:items-start">
          {/* Left (8 cols): Contact & Verification + Danger Zone */}
          <div className="lg:col-span-8 space-y-6">
            <div className="bg-white border border-[#1A1816]/8 rounded-[28px] p-6 sm:p-8 space-y-6">
              <div>
                <h2 className="font-display text-lg font-extrabold text-[#1A1816]">
                  Contact &amp; Verification
                </h2>
                <p className="text-xs text-[#5C564E]">
                  Private details used for OTP sign-in and booking passes.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-[#EFECE6]/60 rounded-2xl p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C564E] flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-[#00A8C6]" /> Email Address
                    </span>
                    {!user?.email && verifyingField !== 'email' && (
                      <button
                        type="button"
                        onClick={() => openContactVerification('email')}
                        className="text-[11px] font-bold text-[#00A8C6] hover:underline cursor-pointer"
                      >
                        Add &amp; Verify
                      </button>
                    )}
                  </div>
                  <span className="text-sm font-bold text-[#1A1816] block truncate">
                    {user?.email || <span className="text-[#5C564E] font-medium">Not added yet</span>}
                  </span>
                </div>

                <div className="bg-[#EFECE6]/60 rounded-2xl p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C564E] flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-[#00A8C6]" /> Mobile Number
                    </span>
                    {!user?.phone && verifyingField !== 'phone' && (
                      <button
                        type="button"
                        onClick={() => openContactVerification('phone')}
                        className="text-[11px] font-bold text-[#00A8C6] hover:underline cursor-pointer"
                      >
                        Add &amp; Verify
                      </button>
                    )}
                  </div>
                  <span className="text-sm font-bold text-[#1A1816] block">
                    {user?.phone || <span className="text-[#5C564E] font-medium">Not added yet</span>}
                  </span>
                </div>
              </div>

              {verifyingField && (
                <div
                  ref={contactPanelRef}
                  className="bg-[#FAF9F6] border border-[#00A8C6]/35 rounded-2xl p-5 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-extrabold text-[#1A1816]">
                      {verifyingField === 'email'
                        ? 'Add & Verify Email Address'
                        : 'Add & Verify Mobile Number'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setVerifyingField(null)}
                      className="text-xs font-bold text-[#5C564E] hover:text-[#1A1816] cursor-pointer"
                    >
                      Close
                    </button>
                  </div>

                  {contactOtpStep === 'input' ? (
                    <form onSubmit={handleSendContactOtp} className="flex flex-col sm:flex-row gap-3">
                      {verifyingField === 'phone' ? (
                        <div className="flex flex-1 items-center rounded-xl border border-[#1A1816]/15 bg-white overflow-hidden">
                          <span className="px-3 py-2.5 bg-[#EFECE6]/70 border-r border-[#1A1816]/12 text-xs font-bold text-[#1A1816]">
                            +91
                          </span>
                          <input
                            type="tel"
                            inputMode="numeric"
                            maxLength={10}
                            placeholder="9822144021"
                            value={contactInput}
                            onChange={(e) => setContactInput(e.target.value.replace(/\D/g, '').slice(0, 10))}
                            className="flex-1 px-3.5 py-2.5 text-sm text-[#1A1816] focus:outline-none"
                          />
                        </div>
                      ) : (
                        <input
                          type="email"
                          placeholder="you@example.com"
                          value={contactInput}
                          onChange={(e) => setContactInput(e.target.value)}
                          className={`${inputClass} flex-1`}
                        />
                      )}
                      <button
                        type="submit"
                        disabled={contactBusy}
                        className="px-5 py-2.5 rounded-full bg-[#00A8C6] hover:bg-[#0092AD] text-white text-xs font-bold disabled:opacity-60 cursor-pointer shrink-0"
                      >
                        {contactBusy ? 'Sending OTP...' : 'Send Code'}
                      </button>
                    </form>
                  ) : (
                    <form onSubmit={handleSaveVerifiedContact} className="space-y-4">
                      <p className="text-xs text-[#5C564E]">
                        Enter the 6-digit code sent to{' '}
                        <strong className="text-[#1A1816]">
                          {verifyingField === 'phone' ? `+91 ${contactInput}` : contactInput.trim()}
                        </strong>
                      </p>
                      <InputOTP
                        length={6}
                        value={contactOtp}
                        autoFocus
                        disabled={contactBusy}
                        hasError={Boolean(contactError)}
                        onChange={(val) => {
                          setContactOtp(val);
                          if (contactError) setContactError('');
                        }}
                      />
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        {resendTimer > 0 ? (
                          <span className="text-xs text-[#5C564E]">Resend in {resendTimer}s</span>
                        ) : (
                          <button
                            type="button"
                            disabled={contactBusy}
                            onClick={handleSendContactOtp}
                            className="text-xs font-bold text-[#1A1816] hover:text-[#00A8C6] underline underline-offset-4 cursor-pointer"
                          >
                            Resend code
                          </button>
                        )}
                        <button
                          type="submit"
                          disabled={contactBusy}
                          className="px-5 py-2.5 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-xs font-bold disabled:opacity-60 cursor-pointer"
                        >
                          {contactBusy ? 'Verifying...' : 'Verify & Save'}
                        </button>
                      </div>
                    </form>
                  )}

                  {contactError && (
                    <p className="text-xs font-semibold text-[#C53030] flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{contactError}</span>
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Isolated Danger Zone */}
            <div className="bg-[#FFFFFF]/70 border border-[#C53030]/20 rounded-[28px] p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#C53030]">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>KEEP OUT</span>
                </div>
                <p className="text-xs text-[#5C564E]">
                  Deactivating your account signs you out and disables your Weekend profile.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setDeactivateError('');
                  setShowDeactivateModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white border border-[#C53030]/35 hover:bg-[#C53030] hover:text-white text-xs font-bold text-[#C53030] transition-colors cursor-pointer shrink-0 self-start sm:self-auto"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Deactivate Account</span>
              </button>
            </div>
          </div>

          {/* Right (4 cols): Contextual Trust & Session Cards */}
          <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
            {/* Right Card 1: Trust & Privacy */}
            <div className="bg-white border border-[#1A1816]/8 rounded-[28px] p-6 space-y-3">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#1A1816]">
                <ShieldCheck className="w-4 h-4 text-[#00A8C6]" />
                <span>Trust &amp; Privacy</span>
              </div>
              <p className="text-xs font-semibold text-[#1A1816]">
                {user?.isVerified
                  ? `Identity Verified (${user.verifiedSuffix || 'DigiLocker / Aadhaar'})`
                  : 'Identity Verification available at booking checkout'}
              </p>
              <p className="text-xs text-[#5C564E] leading-relaxed">
                Your phone number and email are kept private and are only shared with a host after you book a pass.
              </p>
            </div>

            {/* Right Card 2: Session & Hosting */}
            <div className="bg-white border border-[#1A1816]/8 rounded-[28px] p-6 space-y-4">
              <div className="space-y-1">
                <h3 className="text-sm font-extrabold text-[#1A1816]">Session &amp; Hosting</h3>
                <p className="text-xs text-[#5C564E]">
                  Switch between guest &amp; host modes or sign out of this device.
                </p>
              </div>

              <div className="space-y-2.5">
                {isHost ? (
                  <button
                    type="button"
                    onClick={onSwitchToGuest}
                    className="w-full py-2.5 px-4 rounded-full border border-[#1A1816]/15 hover:border-[#1A1816] text-xs font-bold text-[#1A1816] flex items-center justify-between transition-colors cursor-pointer"
                  >
                    <span>Switch to Guest view</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#00A8C6]" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleBecomeHostClick}
                    className="w-full py-2.5 px-4 rounded-full border border-[#00A8C6]/35 hover:bg-[#00A8C6]/8 text-xs font-bold text-[#00A8C6] flex items-center justify-between transition-colors cursor-pointer"
                  >
                    <span>Apply to become a Weekend Host</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={onLogout}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#EFECE6] hover:bg-[#E4DFD6] text-xs font-bold text-[#1A1816] transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Become a Host / Organizer Onboarding Modal */}
      {showHostModal && (
        <div className="fixed inset-0 z-50 bg-[#1A1816]/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FAF9F6] border border-[#1A1816]/12 rounded-[28px] max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="inline-block px-3 py-1 rounded-full bg-[#F7E7C8] text-[11px] font-bold uppercase tracking-wider text-[#1A1816] mb-2">
                  Organizer Onboarding
                </span>
                <h3 className="font-hero-display text-2xl font-extrabold text-[#1A1816]">
                  Become a Weekend Host
                </h3>
                <p className="text-xs text-[#5C564E] mt-1">
                  Set up your organizer profile, payout account, and KYC details to publish experiences.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowHostModal(false)}
                className="p-2 rounded-full hover:bg-[#EFECE6] text-[#5C564E] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitHostOnboarding} className="space-y-5">
              <div className="bg-white rounded-2xl p-4 space-y-3 border border-[#1A1816]/8">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#1A1816]">
                  <Building2 className="w-4 h-4 text-[#00A8C6]" />
                  <span>Organizer Profile</span>
                </div>
                <input
                  type="text"
                  placeholder="Organizer / Studio Name"
                  value={hostForm.organizerName}
                  onChange={(e) => setHostForm((p) => ({ ...p, organizerName: e.target.value }))}
                  className={inputClass}
                />
                <textarea
                  rows={2}
                  placeholder="Tell guests what kinds of weekend circles you host..."
                  value={hostForm.description}
                  onChange={(e) => setHostForm((p) => ({ ...p, description: e.target.value }))}
                  className={inputClass}
                />
              </div>

              <div className="bg-white rounded-2xl p-4 space-y-3 border border-[#1A1816]/8">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#1A1816]">
                  <Landmark className="w-4 h-4 text-[#00A8C6]" />
                  <span>Primary Payout Bank Account</span>
                </div>
                <input
                  type="text"
                  placeholder="Account Holder Name"
                  value={hostForm.accountHolderName}
                  onChange={(e) => setHostForm((p) => ({ ...p, accountHolderName: e.target.value }))}
                  className={inputClass}
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Account Number"
                    value={hostForm.accountNumber}
                    onChange={(e) =>
                      setHostForm((p) => ({ ...p, accountNumber: e.target.value.replace(/\D/g, '') }))
                    }
                    className={inputClass}
                  />
                  <input
                    type="text"
                    maxLength={11}
                    placeholder="IFSC (e.g. HDFC0001234)"
                    value={hostForm.ifsc}
                    onChange={(e) =>
                      setHostForm((p) => ({ ...p, ifsc: e.target.value.toUpperCase() }))
                    }
                    className={inputClass}
                  />
                </div>
                <input
                  type="text"
                  placeholder="UPI ID (optional, e.g. name@okaxis)"
                  value={hostForm.upiId}
                  onChange={(e) => setHostForm((p) => ({ ...p, upiId: e.target.value }))}
                  className={inputClass}
                />
              </div>

              <div className="bg-white rounded-2xl p-4 space-y-3 border border-[#1A1816]/8">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#1A1816]">
                  <FileCheck2 className="w-4 h-4 text-[#00A8C6]" />
                  <span>KYC Verification Document</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <select
                    value={hostForm.documentType}
                    onChange={(e) => setHostForm((p) => ({ ...p, documentType: e.target.value }))}
                    className={inputClass}
                  >
                    <option value="IDENTITY_PROOF">Identity Proof (PAN / Aadhaar)</option>
                    <option value="ADDRESS_PROOF">Address Proof</option>
                    <option value="BUSINESS_REGISTRATION">Business Registration</option>
                    <option value="OTHER">Other</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Document Ref / Storage Key"
                    value={hostForm.storageKey}
                    onChange={(e) => setHostForm((p) => ({ ...p, storageKey: e.target.value }))}
                    className={inputClass}
                  />
                </div>
              </div>

              {hostError && (
                <p className="text-xs font-semibold text-[#C53030] flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{hostError}</span>
                </p>
              )}

              <div className="flex items-center justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setShowHostModal(false)}
                  className="px-5 py-2.5 rounded-full border border-[#1A1816]/15 text-xs font-bold text-[#5C564E] hover:text-[#1A1816] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingHost}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#00A8C6] hover:bg-[#0092AD] text-white text-xs font-bold disabled:opacity-60 cursor-pointer"
                >
                  <span>{submittingHost ? 'Setting up Studio...' : 'Submit & Open Host Studio'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Deactivate Account Confirmation Modal */}
      {showDeactivateModal && (
        <div className="fixed inset-0 z-50 bg-[#1A1816]/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FAF9F6] border border-[#1A1816]/12 rounded-[28px] max-w-md w-full p-6 sm:p-7 space-y-4 shadow-2xl">
            <h3 className="font-hero-display text-xl font-extrabold text-[#1A1816]">
              Deactivate your account?
            </h3>
            <p className="text-xs text-[#5C564E] leading-relaxed">
              Your Weekend profile will be marked as deactivated and you will be signed out immediately.
            </p>
            {deactivateError && (
              <p className="text-xs font-semibold text-[#C53030] flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{deactivateError}</span>
              </p>
            )}
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowDeactivateModal(false)}
                className="px-4 py-2 rounded-full border border-[#1A1816]/15 text-xs font-bold text-[#5C564E] hover:text-[#1A1816] cursor-pointer"
              >
                Keep Account
              </button>
              <button
                type="button"
                disabled={deactivating}
                onClick={handleConfirmDeactivate}
                className="px-5 py-2 rounded-full bg-[#C53030] hover:bg-[#9B2C2C] text-white text-xs font-bold disabled:opacity-60 cursor-pointer"
              >
                {deactivating ? 'Deactivating...' : 'Yes, Deactivate'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Guest Modal (My Circle) */}
      {showGuestModal && (
        <div className="fixed inset-0 z-50 bg-[#1A1816]/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FAF9F6] border border-[#1A1816]/12 rounded-[28px] max-w-md w-full p-6 sm:p-7 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-hero-display text-xl font-extrabold text-[#1A1816]">
                  {guestForm.id ? 'Edit Saved Guest' : 'Add to My Circle'}
                </h3>
                <p className="text-xs text-[#5C564E] mt-0.5">
                  Save their details for 1-click checkout on future weekend plans.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuestModal(false)}
                className="p-2 rounded-full hover:bg-[#EFECE6] text-[#5C564E] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveGuest} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E] mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  autoFocus
                  placeholder="Riya Sharma"
                  value={guestForm.fullName}
                  onChange={(e) => setGuestForm((p) => ({ ...p, fullName: e.target.value }))}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E] mb-1">
                  Mobile Number *
                </label>
                <div className="flex items-center rounded-xl border border-[#1A1816]/15 bg-white overflow-hidden focus-within:border-[#1A1816]">
                  <span className="px-3 py-2.5 bg-[#EFECE6]/70 border-r border-[#1A1816]/12 text-xs font-bold text-[#1A1816]">
                    +91
                  </span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="9822144021"
                    value={guestForm.mobileNumber}
                    onChange={(e) =>
                      setGuestForm((p) => ({
                        ...p,
                        mobileNumber: e.target.value.replace(/\D/g, '').slice(0, 10)
                      }))
                    }
                    className="flex-1 px-3.5 py-2.5 text-sm text-[#1A1816] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E] mb-1">
                  Email (optional)
                </label>
                <input
                  type="email"
                  placeholder="riya@example.com"
                  value={guestForm.email}
                  onChange={(e) => setGuestForm((p) => ({ ...p, email: e.target.value }))}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E] mb-1.5">
                  Relationship (optional)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {RELATIONSHIP_OPTIONS.map((rel) => {
                    const active = guestForm.relationship === rel;
                    return (
                      <button
                        key={rel}
                        type="button"
                        onClick={() =>
                          setGuestForm((p) => ({ ...p, relationship: active ? '' : rel }))
                        }
                        className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#1A1816] text-white border-[#1A1816]'
                            : 'bg-white text-[#5C564E] border-[#1A1816]/15 hover:text-[#1A1816]'
                        }`}
                      >
                        {rel}
                      </button>
                    );
                  })}
                </div>
              </div>

              {guestError && (
                <p className="text-xs font-semibold text-[#C53030] flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{guestError}</span>
                </p>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setShowGuestModal(false)}
                  className="px-4 py-2 rounded-full border border-[#1A1816]/15 text-xs font-bold text-[#5C564E] hover:text-[#1A1816] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-[#1A1816] hover:bg-[#00A8C6] text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  {guestForm.id ? 'Save Changes' : 'Save Guest'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
