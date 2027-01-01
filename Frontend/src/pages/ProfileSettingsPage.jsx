import React, { useState, useEffect, useRef } from 'react';
import {
  Mail,
  Phone,
  ArrowRight,
  LogOut,
  Pencil,
  Check,
  X,
  Ticket,
  Bookmark,
  ChevronRight,
  Compass,
  AlertCircle,
  Trash2,
  Camera,
  MapPin,
  User as UserIcon,
  Settings as SettingsIcon,
  AlertTriangle,
  Users,
  Plus,
  Clock
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { bookingApi } from '../server';
import { isUuid } from '../lib/backendSync';
import './weekend-profile.css';
import { InputOTP } from '../components/watermelon/InputOTP';

const NAME_REGEX = /^[A-Za-z][A-Za-z\s'-]{0,49}$/;
const EMAIL_REGEX = /^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const MOBILE_REGEX = /^(?!(\d)\1{9})[6-9]\d{9}$/;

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

const profileSections = [
  ['profile', UserIcon, 'My Profile'],
  ['circle', Users, 'My Circle'],
  ['settings', SettingsIcon, 'Login & Security']
];

function NextPlan({ user, experiences, onOpenPasses, onOpenDiscover, onSelectExperience }) {
  const [result, setResult] = useState(null);
  const owner = user?.token && isUuid(user.id) ? user.id : null;

  useEffect(() => {
    if (!owner) return;
    let cancelled = false;
    bookingApi.getByUserId(owner).then(rows => {
      if (!cancelled && Array.isArray(rows)) setResult({ owner, rows });
    }).catch(() => {
      // Keep the navigation available if bookings cannot be loaded.
      if (!cancelled) setResult(null);
    });
    return () => { cancelled = true; };
  }, [owner]);

  const confirmed = new Set(result?.owner === owner && owner
    ? result.rows.filter(b => b.userId === owner && b.sessionId && b.bookingStatus === 'CONFIRMED').map(b => b.sessionId)
    : []);
  const plans = [];
  for (const exp of experiences) {
    for (const session of exp.sessions || []) {
      if (!confirmed.has(session.id) || !session.startDateTime || !exp.title) continue;
      const stamp = session.startDateTime;
      const time = Date.parse(/(Z|[+-]\d\d:?\d\d)$/i.test(stamp) ? stamp : stamp + '+05:30');
      if (time > Date.now()) plans.push({ exp, time });
    }
  }
  const next = plans.sort((a, b) => a.time - b.time)[0];

  return (
    <aside className="wp-plans">
      <div className="wp-ticket">
        <Ticket aria-hidden="true" className="wp-outline" strokeWidth={1.1} />
        <div><Ticket size={21} />{next ? 'Next up' : 'Weekend plans'}</div>
        <h2>{next ? next.exp.title : 'Your passes'}</h2>
        <p>{next ? new Date(next.time).toLocaleString('en-IN', {
          timeZone: 'Asia/Kolkata', weekday: 'short', day: 'numeric', month: 'short',
          hour: 'numeric', minute: '2-digit'
        }) : 'Find your bookings and open your digital passes.'}</p>
        <button onClick={() => onOpenPasses('upcoming')}>Upcoming passes <ArrowRight size={18} /></button>
      </div>
      <div className="wp-links">
        {next && <button onClick={() => onSelectExperience(next.exp)}><Compass />Experience details<ChevronRight /></button>}
        <button onClick={() => onOpenPasses('saved')}><Bookmark />Saved experiences<ChevronRight /></button>
        <button onClick={() => onOpenPasses('past')}><Clock />Past weekends<ChevronRight /></button>
        {!next && <button onClick={onOpenDiscover}><Compass />Discover experiences<ChevronRight /></button>}
      </div>
    </aside>
  );
}

export const ProfileSettingsPage = ({
  experiences = [],
  onSelectExperience,
  onBecomeHost,
  onSwitchToHost,
  activeTab,
  setActiveTab,
  onOpenPasses,
  onOpenDiscover,
  onLogout,
  showToast
}) => {
  const {
    user,
    circleStatus,
    savedGuests,
    saveCircleGuest,
    removeCircleGuest,
    sendOtp,
    updateProfile,
    verifyAndAttachContact,
    updateSocialProfile,
    deactivateAccount,
    fetchHostProfile
  } = useAuth();

  const isHost = user?.role === 'HOST';
  const fileInputRef = useRef(null);

  // Social Profile Edit State
  const [editingProfile, setEditingProfile] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [age, setAge] = useState('');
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
    age: '',
    relationship: ''
  });
  const [guestError, setGuestError] = useState('');

  useEffect(() => {
    const parsed = splitFullName(user?.name);
    setFirstName(parsed.firstName);
    setLastName(parsed.lastName);
    setAge(user?.age !== null && user?.age !== undefined && user?.age !== '' ? String(user.age) : '');
    setHomeHub(user?.homeHub || '');
  }, [user?.name, user?.age, user?.homeHub]);

  useEffect(() => {
    if (contactOtpStep !== 'otp' || resendTimer <= 0) return;
    const timer = setInterval(() => {
      setResendTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [contactOtpStep, resendTimer]);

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
      showToast?.('Photo updated in this browser.');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const f = firstName.trim();
    const l = lastName.trim();
    const rawAge = String(age ?? '').trim();
    const parsedAge = rawAge === '' ? null : Number(rawAge);
    if (!NAME_REGEX.test(f) || (l && !NAME_REGEX.test(l))) {
      setProfileError('Enter valid first and last names (letters, spaces, or hyphens only).');
      return;
    }
    if (parsedAge !== null && (!Number.isInteger(parsedAge) || parsedAge < 1 || parsedAge > 120)) {
      setProfileError('Enter a valid age between 1 and 120.');
      return;
    }

    setSavingProfile(true);
    setProfileError('');
    try {
      await updateProfile({
        firstName: f,
        lastName: l,
        age: parsedAge,
        homeHub
      });
      setEditingProfile(false);
      showToast?.(circleStatus === 'local' ? 'Profile saved in this browser.' : 'Profile updated.');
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

  const handleBecomeHostClick = async () => {
    if (user?.organizerId) {
      onSwitchToHost?.();
      return;
    }
    try {
      const existing = await fetchHostProfile?.();
      if (existing?.organizerId) {
        onSwitchToHost?.();
        return;
      }
    } catch {
      // Organizer service unavailable or not onboarded yet — continue to signup
    }
    onBecomeHost?.();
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
      age: '',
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
      age: guest.age !== null && guest.age !== undefined ? String(guest.age) : '',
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
    const rawAge = String(guestForm.age ?? '').trim();
    const parsedAge = rawAge === '' ? null : Number(rawAge);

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
    if (parsedAge !== null && (!Number.isInteger(parsedAge) || parsedAge < 1 || parsedAge > 120)) {
      setGuestError('Enter a valid age between 1 and 120 (or leave it blank).');
      return;
    }

    setGuestError('');
    try {
      await saveCircleGuest({
        id: guestForm.id,
        fullName: cleanName,
        mobileNumber: `+91 ${cleanDigits}`,
        email: cleanEmail,
        age: parsedAge,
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

  const email = user?.email?.trim();
  const mobile = user?.phone?.replace(/\D/g, '');
  const localPhoto = user?.avatarUrl?.startsWith('data:');
  const [showContact, setShowContact] = useState(false);
  const startEditing = (field = 'firstName') => {
    setProfileError('');
    setActiveTab('profile');
    setEditingProfile(true);
    requestAnimationFrame(() => document.getElementById('weekend-' + field)?.focus());
  };

  return (
    <div className="wp-profile">
      <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
      <div className="wp-cover" aria-hidden="true">
        <img src="/media/exp-trek.jpg" alt="" />
        <svg viewBox="0 0 450 175" fill="none">
          <path d="M0 167Q131 68 197 106C278 148 233 46 204 77S265 148 356 75" stroke="currentColor" strokeDasharray="6 6" strokeWidth="2" />
          <g transform="translate(365 77) rotate(12)" stroke="currentColor" strokeWidth="2">
            <circle r="60"/><circle r="54" strokeDasharray="1 3"/>
            <path d="M-27 0L-11-18L0-7L10-14L28 0M-33 5H33M-18 11H14M-7 16H6"/>
            <circle cx="8" cy="-26" r="6" fill="currentColor"/>
            <text y="35" textAnchor="middle" fill="currentColor" stroke="none">weekend.</text>
          </g>
        </svg>
      </div>
      <div className="wp-identity">
        <button className="wp-avatar" aria-label="Change photo on this browser" title="Change photo on this browser" onClick={() => fileInputRef.current?.click()}>
          {user?.avatarUrl ? <img src={user.avatarUrl} alt="" /> : buildGuestInitials(user?.name)}
          <span><Camera size={18} /></span>
        </button>
        <div>
          <h1>{user?.name}</h1>
          <p>{user?.homeHub && <><MapPin size={15} />{user.homeHub}<span>·</span></>}
            {circleStatus === 'local' ? 'Saved on this device' : 'Guest profile'}
          </p>
        </div>
        <button className="wp-edit" onClick={() => startEditing()}><Pencil size={16} /> Edit profile</button>
      </div>
      <nav className="wp-tabs" aria-label="Profile sections">
        {profileSections.map(([id, Icon, label]) => (
          <button key={id} aria-current={activeTab === id ? 'page' : undefined}
            onClick={() => setActiveTab(id)}><Icon size={18} />{label}</button>
        ))}
      </nav>

      {activeTab === 'profile' ? (
        <div className="wp-overview">
          <section className="wp-about">
            <h2>{editingProfile ? 'Edit profile' : 'Personal details'}</h2>
            {localPhoto && <p className="wp-note">This photo is saved in your browser only.</p>}
            {editingProfile ? (
                  <form onSubmit={handleSaveProfile} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2  gap-3">
                      <div>
                        <label htmlFor="weekend-firstName" className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E] mb-1">
                          First Name
                        </label>
                        <input
                          type="text"
                          id="weekend-firstName" value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          className={inputClass}
                          placeholder="First name"
                        />
                      </div>
                      <div>
                        <label htmlFor="weekend-lastName" className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E] mb-1">
                          Last Name
                        </label>
                        <input
                          type="text"
                          id="weekend-lastName" value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          className={inputClass}
                          placeholder="Last name"
                        />
                      </div>
                      <div>
                        <label htmlFor="weekend-age" className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E] mb-1">
                          Age
                        </label>
                        <input
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={120}
                          id="weekend-age" value={age}
                          onChange={(e) => setAge(e.target.value.replace(/\D/g, '').slice(0, 3))}
                          className={inputClass}
                          placeholder="e.g. 26"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E] mb-1.5">
                        Home city
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {HOME_HUBS.map((city) => (
                          <button
                            key={city}
                            type="button"
                            id={city === HOME_HUBS[0] ? 'weekend-city' : undefined} aria-pressed={homeHub === city} onClick={() => setHomeHub(city)}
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
                          setAge(user?.age !== null && user?.age !== undefined && user?.age !== '' ? String(user.age) : '');
                          setHomeHub(user?.homeHub || '');
                          setProfileError('');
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
              <>
                <dl>
                  <div><dt>Full name</dt><dd>{user?.name}</dd></div>
                  <div><dt>Home city</dt><dd>{user?.homeHub || <button onClick={() => startEditing("city")}>Choose a city <Plus size={16} /></button>}</dd></div>
                  <div><dt>Age</dt><dd>{user?.age || <button onClick={() => startEditing("age")}>Add age <Plus size={16} /></button>}</dd></div>
                </dl>
                {circleStatus !== 'local' && (
                  <div className="wp-contact">
                    <div>
                      <h3>Contact details</h3>
                      {(email || mobile) && <button aria-pressed={showContact} onClick={() => setShowContact(v => !v)}>
                        {showContact ? 'Hide details' : 'Show details'}
                      </button>}
                    </div>
                    <button onClick={() => setActiveTab('settings')}>
                      <Mail />{email ? showContact ? email : email[0] + '•••' + email.slice(email.lastIndexOf('@')) : 'Add email'}<ChevronRight />
                    </button>
                    <button onClick={() => setActiveTab('settings')}>
                      <Phone />{mobile ? showContact ? user.phone : '•••••• ' + mobile.slice(-4) : 'Add mobile number'}<ChevronRight />
                    </button>
                  </div>
                )}
                <button className="wp-circle-link" onClick={() => setActiveTab('circle')}>
                  <Users size={22} />
                  <span><strong>My Circle</strong>
                    <small>{circleStatus === 'ready' && savedGuests.length
                      ? savedGuests.length + (savedGuests.length === 1 ? ' saved guest' : ' saved guests')
                      : 'Manage the people you book with.'}</small>
                  </span>
                  <ArrowRight size={20} />
                </button>
              </>
            )}
          </section>
          <NextPlan {...{ user, experiences, onOpenPasses, onOpenDiscover, onSelectExperience }} />
        </div>
      ) : activeTab === 'circle' ? (
        /* My Circle Tab */
        <div className="wp-circle space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-extrabold text-[#1A1816]">
                My Circle
              </h2>
              <p className="text-xs sm:text-sm text-[#5C564E]">
                {circleStatus === 'local' ? 'Guests are saved in this browser only.' : 'Save guest details to fill them in faster when you book.'}
              </p>
            </div>
            <button
              type="button"
              disabled={['loading', 'error'].includes(circleStatus)} onClick={openAddGuestModal}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#1A1816] hover:bg-[#00A8C6] text-white text-xs font-bold transition-colors cursor-pointer self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>Add Guest</span>
            </button>
          </div>

          {circleStatus === 'loading' ? <p role="status">Loading your circle…</p>
            : circleStatus === 'error' ? <p role="alert">We couldn’t load your guests. Refresh to try again.</p>
            : savedGuests.length > 0 ? (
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
                        {guest.age ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-[#F7E7C8] text-[10px] font-bold text-[#1A1816]">
                            Age {guest.age}
                          </span>
                        ) : null}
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
                  Add someone you often bring along. You can select them the next time you book.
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
        <div className="wp-settings grid grid-cols-1 lg:grid-cols-12 gap-6 lg:items-start">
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
                            placeholder="10-digit mobile number"
                            value={contactInput}
                            onChange={(e) => setContactInput(e.target.value.replace(/\D/g, '').slice(0, 10))}
                            className="flex-1 px-3.5 py-2.5 text-sm text-[#1A1816] focus:outline-none"
                          />
                        </div>
                      ) : (
                        <input
                          type="email"
                          placeholder="Email address"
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
                  <span>Account deactivation</span>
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
                    onClick={onSwitchToHost}
                    className="w-full py-2.5 px-4 rounded-full border border-[#00A8C6]/35 hover:bg-[#00A8C6]/8 text-xs font-bold text-[#007B91] flex items-center justify-between transition-colors cursor-pointer"
                  >
                    <span>Switch to Host Mode</span>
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
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-8">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E] mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    autoFocus
                    placeholder="Full name"
                    value={guestForm.fullName}
                    onChange={(e) => setGuestForm((p) => ({ ...p, fullName: e.target.value }))}
                    className={inputClass}
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E] mb-1">
                    Age
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={120}
                    placeholder="e.g. 24"
                    value={guestForm.age}
                    onChange={(e) =>
                      setGuestForm((p) => ({
                        ...p,
                        age: e.target.value.replace(/\D/g, '').slice(0, 3)
                      }))
                    }
                    className={inputClass}
                  />
                </div>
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
                    placeholder="10-digit mobile number"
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
                  placeholder="Email address (optional)"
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
