import React, { useState, useEffect, useRef } from 'react';
import {
  Building2,
  Landmark,
  FileCheck2,
  ShieldCheck,
  ArrowRight,
  LogOut,
  Pencil,
  Check,
  X,
  Mail,
  Phone,
  MapPin,
  Instagram,
  Globe,
  CheckCircle2,
  Circle,
  Clock,
  AlertCircle,
  AlertTriangle,
  Trash2,
  Upload,
  Plus,
  Sparkles,
  Calendar,
  Settings as SettingsIcon,
  MoreHorizontal,
  Eye,
  RefreshCw,
  Lock,
  ExternalLink,
  Users,
  Image as ImageIcon,
  Power
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { organizerApi, authApi, venueApi, venueImageApi } from '../server';
import { isUuid } from '../lib/backendSync';
import { InputOTP } from '../components/watermelon/InputOTP';
import { MapPinPickerModal } from '../components/MapPinPickerModal';

const ORGANIZER_NAME_REGEX = /^[A-Za-z0-9][A-Za-z0-9\s&'.,-]{1,119}$/;
const HOLDER_NAME_REGEX = /^[A-Za-z][A-Za-z\s.'-]{1,99}$/;
const ACCOUNT_NUM_REGEX = /^(?!(\d)\1+$)\d{9,18}$/;
const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const UPI_REGEX = /^[A-Za-z0-9._-]{2,}@[A-Za-z]{2,}$/;
const IG_REGEX = /^@?[A-Za-z0-9._]{1,30}$/;
const URL_REGEX = /^https?:\/\/.+\..+/i;
const EMAIL_REGEX = /^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const MOBILE_REGEX = /^(?!(\d)\1{9})[6-9]\d{9}$/;
const ADDRESS_REGEX = /^[A-Za-z0-9\s,.\-/#()'&:]{5,255}$/;
const ADDRESS_CHAR_REGEX = /^[A-Za-z0-9\s,.\-/#()'&:]*$/;

const validateVenueInput = (field, rawValue, { onBlur = false } = {}) => {
  const val = String(rawValue ?? '');
  const trimmed = val.trim();

  if (field === 'venueName') {
    if (!trimmed) return onBlur ? 'Venue name is required.' : '';
    if (trimmed.length < 2) return 'Venue name must be at least 2 characters.';
    if (trimmed.length > 150) return 'Venue name cannot exceed 150 characters.';
    return '';
  }

  if (field === 'totalCapacity') {
    if (/\D/.test(val)) return 'Numbers only — enter a capacity of at least 1.';
    if (!val) return onBlur ? 'Total capacity is required.' : '';
    const num = parseInt(val, 10);
    if (Number.isNaN(num) || num < 1) return 'Total capacity must be at least 1.';
    if (num > 5000) return 'Total capacity cannot exceed 5000.';
    return '';
  }

  if (field === 'contactNumber') {
    if (/\D/.test(val)) return 'Digits only — enter a 10-digit mobile number.';
    if (!val) return '';
    if (!/^[6-9]/.test(val)) return 'Mobile number must start with 6, 7, 8, or 9.';
    if (val.length === 10 && !MOBILE_REGEX.test(val)) {
      return 'Enter a valid 10-digit mobile number (digits cannot all be the same).';
    }
    if (onBlur && val.length < 10) return 'Enter all 10 digits or leave blank.';
    return '';
  }

  if (field === 'address') {
    if (!ADDRESS_CHAR_REGEX.test(val)) {
      return 'Only letters, numbers, spaces, and , . - / # ( ) \' & : are allowed.';
    }
    if (!trimmed) return onBlur ? 'Address is required.' : '';
    if (trimmed.length > 255) return 'Address cannot exceed 255 characters.';
    if (onBlur && trimmed.length < 5) return 'Address must be at least 5 characters.';
    return '';
  }

  return '';
};

const countWords = (text = '') => {
  const trimmed = String(text || '').trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
};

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

const VENUE_AMENITY_PRESETS = [
  'Wi-Fi',
  'Parking',
  'Washrooms',
  'Drinking Water',
  'Air Conditioning',
  'Wheelchair Accessible',
  'First Aid Kit'
];

const formatVenueType = (val) =>
  VENUE_TYPE_OPTIONS.find((o) => o.value === val)?.label ||
  String(val || 'Venue')
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/\b[a-z]/g, (c) => c.toUpperCase());

const CITIES = ['Pune', 'Mumbai'];
const STARTER_CATEGORIES = [
  'Outdoors & Sports',
  'Craft & Pottery',
  'Board Games',
  'Food & Coffee',
  'Photo Walks',
  'Yoga & Breathwork',
  'Music & Jams'
];

const BANK_PREFIX_MAP = {
  HDFC: 'HDFC Bank',
  ICIC: 'ICICI Bank',
  SBIN: 'State Bank of India',
  AXIS: 'Axis Bank',
  KKBK: 'Kotak Mahindra Bank',
  UTIB: 'Axis Bank',
  PUNB: 'Punjab National Bank',
  BARB: 'Bank of Baroda',
  CNRB: 'Canara Bank',
  IDFB: 'IDFC FIRST Bank',
  YESB: 'Yes Bank',
  INDB: 'IndusInd Bank'
};

const REQUIRED_DOC_TYPES = [
  { type: 'IDENTITY_PROOF', label: 'Identity Proof (PAN / Aadhaar)', optionalForSolo: false },
  { type: 'ADDRESS_PROOF', label: 'Address Proof', optionalForSolo: false },
  { type: 'BUSINESS_REGISTRATION', label: 'Business Registration / GST', optionalForSolo: true }
];

const buildInitials = (name = '') => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'HS';
  return parts.map((p) => p[0]).join('').slice(0, 2).toUpperCase();
};

const formatMemberSince = (createdAt) => {
  const date = createdAt ? new Date(createdAt) : new Date();
  if (Number.isNaN(date.getTime())) return 'Dec 2026';
  return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
};

const formatIndianMobile = (raw = '') => {
  const digits = String(raw).replace(/^\+?91\s*/, '').replace(/\D/g, '');
  if (!digits) return '';
  return `+91 ${digits}`;
};

const maskMobileForOtp = (raw = '') => {
  const digits = String(raw).replace(/^\+?91\s*/, '').replace(/\D/g, '');
  if (digits.length < 4) return raw || 'your contact';
  return `+91 ••••• •${digits.slice(-4)}`;
};

const maskAccountNumber = (num = '') => {
  const clean = String(num).replace(/\s+/g, '');
  if (clean.length <= 4) return clean;
  return `•••• •••• •••• ${clean.slice(-4)}`;
};

const parseDescriptionAndTags = (raw = '') => {
  const str = String(raw || '').trim();
  const match = str.match(/^\[([^\]]+)\]\s*(.*)$/s);
  if (!match) return { tags: [], bio: str };
  const tags = match[1]
    .split(/[•,|]/)
    .map((t) => t.trim())
    .filter(Boolean);
  return { tags, bio: match[2].trim() };
};

const toTitleCase = (str = '') =>
  String(str)
    .toLowerCase()
    .replace(/\b[a-z]/g, (c) => c.toUpperCase());

const formatBranchName = (branch = '', city = '') => {
  let raw = String(branch || '').trim();
  if (!raw) return '';
  const cleanCity = String(city || '').trim();
  if (cleanCity) {
    const cityUpper = cleanCity.toUpperCase();
    const rawUpper = raw.toUpperCase();
    if (rawUpper.startsWith(cityUpper) && rawUpper.length > cityUpper.length) {
      const rest = raw.slice(cleanCity.length).replace(/^[\s,-]+/, '').trim();
      if (rest) {
        return `${toTitleCase(rest)}, ${toTitleCase(cleanCity)}`;
      }
    }
  }
  const formatted = toTitleCase(raw.replace(/\s+/g, ' '));
  if (cleanCity && !formatted.toLowerCase().includes(cleanCity.toLowerCase())) {
    return `${formatted}, ${toTitleCase(cleanCity)}`;
  }
  return formatted;
};

const getFallbackBankName = (ifsc = '') => {
  const prefix = String(ifsc).toUpperCase().slice(0, 4);
  return BANK_PREFIX_MAP[prefix] || `${prefix || 'Bank'} Account`;
};

const formatDocStatus = (status) => {
  if (status === 'VERIFIED') return 'Verified';
  if (status === 'REJECTED') return 'Needs attention';
  return 'Pending review';
};

export const HostProfile = ({
  experiences = [],
  initialTab = 'studio',
  onOpenStudio,
  onOpenExperiences,
  onCreateExperience,
  onSelectExperience,
  onSwitchToGuest,
  onOpenPublicDiscover,
  onStartSignup,
  onLogout,
  showToast
}) => {
  const {
    user,
    fetchHostProfile,
    sendOtp,
    verifyAndAttachContact,
    deactivateAccount
  } = useAuth();

  const contactPanelRef = useRef(null);
  const [activeTab, setActiveTab] = useState(
    ['studio', 'venues', 'payouts', 'security'].includes(initialTab) ? initialTab : 'studio'
  );

  useEffect(() => {
    if (initialTab && ['studio', 'venues', 'payouts', 'security'].includes(initialTab)) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  // Organizer Data
  const [loading, setLoading] = useState(true);
  const [host, setHost] = useState(null);
  const [bankAccounts, setBankAccounts] = useState([]);
  const [bankNamesByIfsc, setBankNamesByIfsc] = useState({});
  const [documents, setDocuments] = useState([]);

  // Venues Data & Modal State
  const [venues, setVenues] = useState([]);
  const [venueImagesById, setVenueImagesById] = useState({});
  const [showVenueModal, setShowVenueModal] = useState(false);
  const [editingVenue, setEditingVenue] = useState(null);
  const [venueForm, setVenueForm] = useState({
    venueName: '',
    venueType: 'WORKSHOP_STUDIO',
    description: '',
    contactNumber: '',
    address: '',
    city: 'Pune',
    latitude: '',
    longitude: '',
    totalCapacity: '',
    amenities: [],
    images: []
  });
  const [customAmenityInput, setCustomAmenityInput] = useState('');
  const [venueErrors, setVenueErrors] = useState({});
  const [savingVenue, setSavingVenue] = useState(false);
  const [showVenueMapPicker, setShowVenueMapPicker] = useState(false);
  const [venueDeleteTarget, setVenueDeleteTarget] = useState(null);
  const [deletingVenue, setDeletingVenue] = useState(false);

  // Edit Studio Form
  const [editingStudio, setEditingStudio] = useState(false);
  const [studioForm, setStudioForm] = useState({
    organizerName: '',
    city: 'Pune',
    tags: [],
    description: '',
    instagramHandle: '',
    websiteUrl: '',
    logoUrl: ''
  });
  const [customTagInput, setCustomTagInput] = useState('');
  const [studioErrors, setStudioErrors] = useState({});
  const [savingStudio, setSavingStudio] = useState(false);

  // Add / Replace Bank Account State
  const [showAddBank, setShowAddBank] = useState(false);
  const [bankForm, setBankForm] = useState({
    accountHolderName: '',
    accountNumber: '',
    confirmAccountNumber: '',
    ifsc: '',
    upiId: '',
    isPrimary: true
  });
  const [bankErrors, setBankErrors] = useState({});
  const [ifscLookup, setIfscLookup] = useState({ status: 'idle', label: '' });
  const [savingBank, setSavingBank] = useState(false);
  const [openBankMenuId, setOpenBankMenuId] = useState(null);

  // Step-Up OTP Modal for Bank Removal / Replacement / Primary Swap
  const [bankActionModal, setBankActionModal] = useState(null); // { mode: 'remove' | 'replace' | 'primary', bank }
  const [stepUpStep, setStepUpStep] = useState('confirm'); // 'confirm' | 'otp'
  const [stepUpOtp, setStepUpOtp] = useState('');
  const [stepUpError, setStepUpError] = useState('');
  const [stepUpBusy, setStepUpBusy] = useState(false);
  const [replaceForm, setReplaceForm] = useState({
    accountHolderName: '',
    accountNumber: '',
    confirmAccountNumber: '',
    ifsc: '',
    upiId: ''
  });
  const [replaceErrors, setReplaceErrors] = useState({});

  // KYC Upload / Replace & Preview Modal
  const [activeDocUpload, setActiveDocUpload] = useState(null);
  const [docMockChecked, setDocMockChecked] = useState(false);
  const [docStorageKey, setDocStorageKey] = useState('');
  const [savingDoc, setSavingDoc] = useState(false);
  const [previewDoc, setPreviewDoc] = useState(null);

  // Login & Security: Add / Change Contact
  const [verifyingField, setVerifyingField] = useState(null);
  const [contactInput, setContactInput] = useState('');
  const [contactOtpStep, setContactOtpStep] = useState('input');
  const [contactOtp, setContactOtp] = useState('');
  const [contactError, setContactError] = useState('');
  const [contactBusy, setContactBusy] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);

  // Deactivate Modal
  const [showDeactivateModal, setShowDeactivateModal] = useState(false);
  const [deactivating, setDeactivating] = useState(false);
  const [deactivateError, setDeactivateError] = useState('');

  useEffect(() => {
    if (['studio', 'payouts', 'security'].includes(initialTab)) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  // Close bank ⋯ menu on outside click
  useEffect(() => {
    const closeMenu = () => setOpenBankMenuId(null);
    if (!openBankMenuId) return undefined;
    window.addEventListener('click', closeMenu);
    return () => window.removeEventListener('click', closeMenu);
  }, [openBankMenuId]);

  const loadHostData = async () => {
    setLoading(true);
    try {
      const hostData = await fetchHostProfile();
      if (!hostData) {
        setHost(null);
        setLoading(false);
        return;
      }
      setHost(hostData);
      const parsedStudio = parseDescriptionAndTags(hostData.description);
      setStudioForm({
        organizerName: hostData.organizerName || '',
        city: hostData.city || 'Pune',
        tags: parsedStudio.tags,
        description: parsedStudio.bio,
        instagramHandle: hostData.instagramHandle || '',
        websiteUrl: hostData.websiteUrl || '',
        logoUrl: hostData.logoUrl || ''
      });

      if (isUuid(hostData.organizerId)) {
        const [banks, docs, hostVenues] = await Promise.all([
          organizerApi.getBankAccounts(hostData.organizerId, user?.token).catch(() => []),
          organizerApi.getDocuments(hostData.organizerId, user?.token).catch(() => []),
          venueApi.getByOrganizerId(hostData.organizerId, user?.token).catch(() => [])
        ]);
        const bankList = Array.isArray(banks) ? banks : [];
        const venueList = Array.isArray(hostVenues) ? hostVenues : [];
        setBankAccounts(bankList);
        setDocuments(Array.isArray(docs) ? docs : []);
        setVenues(venueList);

        if (venueList.length > 0) {
          const imgEntries = await Promise.all(
            venueList.map(async (v) => {
              const imgs = await venueImageApi.getByVenueId(v.venueId, user?.token).catch(() => []);
              return [v.venueId, Array.isArray(imgs) ? imgs : []];
            })
          );
          setVenueImagesById(Object.fromEntries(imgEntries));
        }

        // Resolve bank names from IFSC safely
        bankList.forEach((b) => {
          const code = String(b.ifsc || '').toUpperCase();
          if (IFSC_REGEX.test(code) && !bankNamesByIfsc[code]) {
            fetch(`https://ifsc.razorpay.com/${code}`)
              .then((r) => (r.ok ? r.json() : null))
              .then((d) => {
                if (d?.BANK) {
                  setBankNamesByIfsc((prev) => ({
                    ...prev,
                    [code]: {
                      bankName: d.BANK,
                      branch: formatBranchName(d.BRANCH, d.CITY)
                    }
                  }));
                }
              })
              .catch(() => { });
          }
        });
      }
    } catch (err) {
      showToast?.(err?.message || 'Could not load host profile.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHostData();
  }, [user?.id]);

  // Auto-verify IFSC for Add Bank Account
  useEffect(() => {
    const cleanIfsc = bankForm.ifsc.trim().toUpperCase();
    if (cleanIfsc.length !== 11 || !IFSC_REGEX.test(cleanIfsc)) {
      setIfscLookup({ status: 'idle', label: '' });
      return undefined;
    }

    let cancelled = false;
    setIfscLookup({ status: 'loading', label: 'Verifying IFSC...' });

    fetch(`https://ifsc.razorpay.com/${cleanIfsc}`)
      .then(async (res) => {
        if (cancelled) return;
        if (res.status === 404) {
          setIfscLookup({ status: 'invalid', label: '' });
          setBankErrors((prev) => ({
            ...prev,
            ifsc: 'IFSC code not found. Double-check the 11-character code.'
          }));
          return;
        }
        if (!res.ok) {
          setIfscLookup({ status: 'idle', label: '' });
          return;
        }
        const data = await res.json();
        if (cancelled) return;
        const branchLabel = formatBranchName(data.BRANCH, data.CITY);
        const summary = [data.BANK, branchLabel].filter(Boolean).join(' · ');
        setIfscLookup({ status: 'valid', label: summary });
        setBankErrors((prev) => {
          const next = { ...prev };
          delete next.ifsc;
          return next;
        });
      })
      .catch(() => {
        if (!cancelled) setIfscLookup({ status: 'idle', label: '' });
      });

    return () => {
      cancelled = true;
    };
  }, [bankForm.ifsc]);

  useEffect(() => {
    if (contactOtpStep !== 'otp' || resendTimer <= 0) return;
    const timer = setInterval(() => {
      setResendTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [contactOtpStep, resendTimer]);

  const handleSaveStudio = async (e) => {
    e.preventDefault();
    const nextErr = {};
    if (!ORGANIZER_NAME_REGEX.test(studioForm.organizerName.trim())) {
      nextErr.organizerName = 'Enter a valid studio name (2–120 characters).';
    }
    if (studioForm.description.trim().length < 10) {
      nextErr.description = 'Description must be at least 10 characters.';
    }
    if (studioForm.instagramHandle.trim() && !IG_REGEX.test(studioForm.instagramHandle.trim())) {
      nextErr.instagramHandle = 'Enter a valid Instagram handle.';
    }
    if (studioForm.websiteUrl.trim() && !URL_REGEX.test(studioForm.websiteUrl.trim())) {
      nextErr.websiteUrl = 'Enter a valid URL starting with https:// or http://.';
    }

    setStudioErrors(nextErr);
    if (Object.keys(nextErr).length > 0) return;

    setSavingStudio(true);
    try {
      const tagsPrefix =
        studioForm.tags.length > 0 ? `[${studioForm.tags.join(' • ')}] ` : '';
      const combinedDescription = `${tagsPrefix}${studioForm.description.trim()}`;
      const updated = await organizerApi.update(
        host.organizerId,
        {
          organizerName: studioForm.organizerName.trim(),
          city: studioForm.city,
          description: combinedDescription,
          instagramHandle: studioForm.instagramHandle.trim() || null,
          websiteUrl: studioForm.websiteUrl.trim() || null,
          logoUrl: studioForm.logoUrl.trim() || null
        },
        user?.token
      );
      setHost((prev) => ({ ...prev, ...updated }));
      setEditingStudio(false);
      showToast?.('Host Studio profile updated.');
    } catch (err) {
      setStudioErrors({ form: err?.message || 'Failed to update studio profile.' });
    } finally {
      setSavingStudio(false);
    }
  };

  const handleAddBankAccount = async (e) => {
    e.preventDefault();
    const nextErr = {};
    if (!HOLDER_NAME_REGEX.test(bankForm.accountHolderName.trim())) {
      nextErr.accountHolderName = 'Account holder name must contain letters only.';
    }
    if (!ACCOUNT_NUM_REGEX.test(bankForm.accountNumber.trim())) {
      nextErr.accountNumber = 'Enter a valid 9 to 18 digit account number.';
    }
    if (bankForm.confirmAccountNumber.trim() !== bankForm.accountNumber.trim()) {
      nextErr.confirmAccountNumber = 'Account numbers do not match.';
    }
    if (!IFSC_REGEX.test(bankForm.ifsc.trim().toUpperCase())) {
      nextErr.ifsc = 'Enter a valid 11-character IFSC code.';
    } else if (ifscLookup.status === 'invalid') {
      nextErr.ifsc = 'IFSC code not found.';
    }
    if (bankForm.upiId.trim() && !UPI_REGEX.test(bankForm.upiId.trim())) {
      nextErr.upiId = 'Enter a valid UPI ID (e.g. handle@bank).';
    }

    setBankErrors(nextErr);
    if (Object.keys(nextErr).length > 0) return;

    setSavingBank(true);
    try {
      await organizerApi.addBankAccount(
        {
          organizerId: host.organizerId,
          accountHolderName: bankForm.accountHolderName.trim(),
          accountNumber: bankForm.accountNumber.trim(),
          ifsc: bankForm.ifsc.trim().toUpperCase(),
          upiId: bankForm.upiId.trim() || null,
          isPrimary: bankAccounts.length === 0 ? true : bankForm.isPrimary
        },
        user?.token
      );
      setShowAddBank(false);
      setBankForm({
        accountHolderName: '',
        accountNumber: '',
        confirmAccountNumber: '',
        ifsc: '',
        upiId: '',
        isPrimary: true
      });
      showToast?.('Bank account added.');
      loadHostData();
    } catch (err) {
      setBankErrors({ form: err?.message || 'Could not add bank account.' });
    } finally {
      setSavingBank(false);
    }
  };

  const openBankStepUpModal = (mode, bank) => {
    setOpenBankMenuId(null);
    setBankActionModal({ mode, bank });
    setStepUpStep('confirm');
    setStepUpOtp('');
    setStepUpError('');
    setReplaceErrors({});
    setReplaceForm({
      accountHolderName: bank.accountHolderName || '',
      accountNumber: '',
      confirmAccountNumber: '',
      ifsc: '',
      upiId: bank.upiId || ''
    });
  };

  const getOtpChannelAndTarget = () => {
    const cleanPhone = String(user?.phone || '').replace(/^\+?91\s*/, '').replace(/\D/g, '');
    if (MOBILE_REGEX.test(cleanPhone)) {
      return { channel: 'SMS', target: cleanPhone, display: maskMobileForOtp(cleanPhone) };
    }
    if (user?.email) {
      return { channel: 'EMAIL', target: user.email, display: user.email };
    }
    return null;
  };

  const handleRequestBankStepUpOtp = async () => {
    if (bankActionModal?.mode === 'replace') {
      const nextErr = {};
      if (!HOLDER_NAME_REGEX.test(replaceForm.accountHolderName.trim())) {
        nextErr.accountHolderName = 'Account holder name must contain letters only.';
      }
      if (!ACCOUNT_NUM_REGEX.test(replaceForm.accountNumber.trim())) {
        nextErr.accountNumber = 'Enter a valid 9 to 18 digit account number.';
      }
      if (replaceForm.confirmAccountNumber.trim() !== replaceForm.accountNumber.trim()) {
        nextErr.confirmAccountNumber = 'Account numbers do not match.';
      }
      if (!IFSC_REGEX.test(replaceForm.ifsc.trim().toUpperCase())) {
        nextErr.ifsc = 'Enter a valid 11-character IFSC code.';
      }
      if (replaceForm.upiId.trim() && !UPI_REGEX.test(replaceForm.upiId.trim())) {
        nextErr.upiId = 'Enter a valid UPI ID.';
      }
      setReplaceErrors(nextErr);
      if (Object.keys(nextErr).length > 0) return;
    }

    const contact = getOtpChannelAndTarget();
    if (!contact) {
      setStepUpError('Verify a mobile number or email under Login & Security before modifying payout accounts.');
      return;
    }

    setStepUpBusy(true);
    setStepUpError('');
    try {
      await sendOtp({
        channel: contact.channel,
        target: contact.target,
        purpose: 'LOGIN'
      });
      setStepUpStep('otp');
    } catch (err) {
      setStepUpError(err?.message || 'Could not send verification OTP.');
    } finally {
      setStepUpBusy(false);
    }
  };

  const handleConfirmBankStepUp = async (e) => {
    e.preventDefault();
    if (!stepUpOtp || stepUpOtp.length < 6) {
      setStepUpError('Enter the 6-digit verification code.');
      return;
    }

    const contact = getOtpChannelAndTarget();
    if (!contact) {
      setStepUpError('Verified contact not found. Please re-open and try again.');
      return;
    }

    const { mode, bank } = bankActionModal;
    setStepUpBusy(true);
    setStepUpError('');
    try {
      await authApi.loginOtp({
        channel: contact.channel,
        target: contact.target,
        otp: stepUpOtp
      });

      if (mode === 'primary') {
        await organizerApi.makePrimaryBankAccount(bank.bankAccountId, user?.token);
        showToast?.('Primary payout bank updated.');
      } else if (mode === 'remove') {
        await organizerApi.deleteBankAccount(bank.bankAccountId, user?.token);
        showToast?.('Bank account removed. Past payout records remain unaffected.');
      } else if (mode === 'replace') {
        const added = await organizerApi.addBankAccount(
          {
            organizerId: host.organizerId,
            accountHolderName: replaceForm.accountHolderName.trim(),
            accountNumber: replaceForm.accountNumber.trim(),
            ifsc: replaceForm.ifsc.trim().toUpperCase(),
            upiId: replaceForm.upiId.trim() || null,
            isPrimary: bank.primary
          },
          user?.token
        );
        if (bank.primary && added?.bankAccountId) {
          await organizerApi.makePrimaryBankAccount(added.bankAccountId, user?.token);
        }
        await organizerApi.deleteBankAccount(bank.bankAccountId, user?.token);
        showToast?.('Payout bank account replaced successfully.');
      }
      setBankActionModal(null);
      loadHostData();
    } catch (err) {
      setStepUpError(err?.message || 'Action failed. Please check details and try again.');
    } finally {
      setStepUpBusy(false);
    }
  };

  const handleSubmitDocument = async () => {
    if (!docStorageKey.trim()) {
      showToast?.('Check the temporary upload box or enter a storage key.');
      return;
    }
    setSavingDoc(true);
    try {
      if (activeDocUpload.mode === 'reupload') {
        await organizerApi.reUploadDocument(
          activeDocUpload.documentId,
          { storageKey: docStorageKey.trim() },
          user?.token
        );
        showToast?.('Replacement document submitted for review.');
      } else {
        await organizerApi.addDocument(
          {
            organizerId: host.organizerId,
            documentType: activeDocUpload.docType,
            storageKey: docStorageKey.trim()
          },
          user?.token
        );
        showToast?.('Document uploaded for review.');
      }
      setActiveDocUpload(null);
      setDocMockChecked(false);
      setDocStorageKey('');
      loadHostData();
    } catch (err) {
      showToast?.(err?.message || 'Document submission failed.');
    } finally {
      setSavingDoc(false);
    }
  };

  // Contact Verification (Login & Security)
  const openContactVerification = (field) => {
    setVerifyingField(field);
    setContactInput('');
    setContactOtpStep('input');
    setContactOtp('');
    setContactError('');
    setResendTimer(0);
  };

  const jumpToVerifyContact = (field) => {
    setActiveTab('security');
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

  // Venue CRUD Handlers
  const openCreateVenueModal = () => {
    setEditingVenue(null);
    setVenueForm({
      venueName: '',
      venueType: 'WORKSHOP_STUDIO',
      description: '',
      contactNumber: '',
      address: '',
      city: host?.city || 'Pune',
      latitude: '',
      longitude: '',
      totalCapacity: '',
      amenities: [],
      images: []
    });
    setCustomAmenityInput('');
    setVenueErrors({});
    setShowVenueModal(true);
  };

  const openEditVenueModal = (venue) => {
    const existingImages = venueImagesById[venue.venueId] || [];
    setEditingVenue(venue);
    setVenueForm({
      venueName: venue.venueName || '',
      venueType: venue.venueType || 'WORKSHOP_STUDIO',
      description: venue.description || '',
      contactNumber: String(venue.contactNumber || '').replace(/^\+?91\s*/, '').replace(/\D/g, ''),
      address: venue.address || '',
      city: venue.city || 'Pune',
      latitude: venue.latitude != null ? String(venue.latitude) : '',
      longitude: venue.longitude != null ? String(venue.longitude) : '',
      totalCapacity: venue.totalCapacity != null ? String(venue.totalCapacity) : '',
      amenities: Array.isArray(venue.amenities) ? venue.amenities : [],
      images: existingImages
    });
    setCustomAmenityInput('');
    setVenueErrors({});
    setShowVenueModal(true);
  };

  const updateVenueField = (field, rawValue, sanitizeDigits = false) => {
    const err = validateVenueInput(field, rawValue, { onBlur: false });
    const nextVal = sanitizeDigits ? String(rawValue).replace(/\D/g, '') : rawValue;
    setVenueForm((p) => ({ ...p, [field]: nextVal }));
    setVenueErrors((prev) => {
      const next = { ...prev };
      if (err) next[field] = err;
      else delete next[field];
      return next;
    });
  };

  const blurVenueField = (field, rawValue) => {
    const err = validateVenueInput(field, rawValue, { onBlur: true });
    setVenueErrors((prev) => {
      const next = { ...prev };
      if (err) next[field] = err;
      else delete next[field];
      return next;
    });
  };

  const handleSaveVenue = async (e) => {
    e.preventDefault();
    const nextErr = {};
    const cleanPhone = venueForm.contactNumber.replace(/\D/g, '');
    const cleanAddress = venueForm.address.trim();
    const capNum = parseInt(venueForm.totalCapacity, 10);

    if (venueForm.venueName.trim().length < 2 || venueForm.venueName.trim().length > 150) {
      nextErr.venueName = 'Enter a venue name between 2 and 150 characters.';
    }
    if (cleanPhone && !MOBILE_REGEX.test(cleanPhone)) {
      nextErr.contactNumber = 'Enter a valid 10-digit Indian mobile number or leave blank.';
    }
    if (cleanAddress.length < 5 || cleanAddress.length > 255) {
      nextErr.address = 'Address must be between 5 and 255 characters.';
    } else if (!ADDRESS_REGEX.test(cleanAddress)) {
      nextErr.address = 'Address can only contain letters, numbers, spaces, and , . - / # ( ) \' & :';
    }
    if (!venueForm.city.trim()) {
      nextErr.city = 'City is required.';
    }
    if (!venueForm.totalCapacity || Number.isNaN(capNum) || capNum < 1) {
      nextErr.totalCapacity = 'Total capacity must be a number of at least 1.';
    } else if (capNum > 5000) {
      nextErr.totalCapacity = 'Total capacity cannot exceed 5000.';
    }
    if (!venueForm.images || venueForm.images.length === 0) {
      nextErr.images = 'Please add at least one venue photo.';
    }

    setVenueErrors(nextErr);
    if (Object.keys(nextErr).length > 0) return;

    const latNum = venueForm.latitude.trim() ? parseFloat(venueForm.latitude) : null;
    const lngNum = venueForm.longitude.trim() ? parseFloat(venueForm.longitude) : null;

    setSavingVenue(true);
    try {
      const payload = {
        ...(editingVenue ? {} : { organizerId: host.organizerId }),
        venueName: venueForm.venueName.trim(),
        venueType: venueForm.venueType,
        description: venueForm.description.trim() || null,
        contactNumber: cleanPhone ? `+91 ${cleanPhone}` : null,
        address: venueForm.address.trim(),
        city: venueForm.city.trim(),
        latitude: Number.isFinite(latNum) ? latNum : null,
        longitude: Number.isFinite(lngNum) ? lngNum : null,
        totalCapacity: capNum,
        amenities: venueForm.amenities
      };

      const saved = editingVenue
        ? await venueApi.update(editingVenue.venueId, payload, user?.token)
        : await venueApi.create(payload, user?.token);

      const savedId = saved?.venueId || editingVenue?.venueId;
      if (savedId) {
        const existingImages = venueImagesById[savedId] || [];
        const desiredImages = venueForm.images || [];

        const toAddImages = desiredImages.filter((img) => !img.imageId);
        const toDeleteImages = existingImages.filter(
          (img) => img?.imageId && !desiredImages.some((d) => d.imageId === img.imageId)
        );
        const toMakePrimary = desiredImages.find(
          (img) =>
            img?.imageId &&
            img.primary &&
            !existingImages.find((eImg) => eImg.imageId === img.imageId)?.primary
        );

        await Promise.all([
          ...toAddImages.map((img) =>
            venueImageApi.create(
              {
                venueId: savedId,
                storageKey: img.storageKey,
                primary: Boolean(img.primary)
              },
              user?.token
            )
          ),
          ...toDeleteImages.map((img) => venueImageApi.delete(img.imageId, user?.token)),
          ...(toMakePrimary ? [venueImageApi.makePrimary(toMakePrimary.imageId, user?.token)] : [])
        ]);
      }

      setShowVenueModal(false);
      showToast?.(editingVenue ? 'Venue updated.' : 'Venue saved and ready for your experiences.');
      loadHostData();
    } catch (err) {
      setVenueErrors({ form: err?.message || 'Could not save venue.' });
    } finally {
      setSavingVenue(false);
    }
  };

  const handleToggleVenueStatus = async (venue) => {
    const nextStatus = venue.venueStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    try {
      const updated = await venueApi.changeStatus(venue.venueId, nextStatus, user?.token);
      setVenues((prev) =>
        prev.map((v) => (v.venueId === venue.venueId ? { ...v, ...updated, venueStatus: nextStatus } : v))
      );
      showToast?.(`Venue ${nextStatus === 'ACTIVE' ? 'activated' : 'paused'}.`);
    } catch (err) {
      showToast?.(err?.message || 'Could not update venue status.');
    }
  };

  const handleConfirmDeleteVenue = async () => {
    if (!venueDeleteTarget) return;
    setDeletingVenue(true);
    try {
      await venueApi.delete(venueDeleteTarget.venueId, user?.token);
      setVenues((prev) => prev.filter((v) => v.venueId !== venueDeleteTarget.venueId));
      setVenueDeleteTarget(null);
      showToast?.('Venue removed.');
    } catch (err) {
      showToast?.(err?.message || 'Could not remove venue.');
    } finally {
      setDeletingVenue(false);
    }
  };

  const inputClass =
    'w-full bg-white border border-[#1A1816]/15 focus:border-[#1A1816] rounded-xl px-3.5 py-2.5 text-sm text-[#1A1816] font-medium focus:outline-none transition-colors';

  // Skeleton Screen for Loading
  if (loading) {
    return (
      <div className="w-full px-4 sm:px-6 py-8 space-y-6 animate-pulse">
        <div className="h-36 rounded-[28px] bg-[#EFECE6]" />
        <div className="flex gap-3">
          <div className="h-10 w-36 rounded-full bg-[#EFECE6]" />
          <div className="h-10 w-36 rounded-full bg-[#EFECE6]" />
          <div className="h-10 w-36 rounded-full bg-[#EFECE6]" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-4">
            <div className="h-24 rounded-[24px] bg-[#EFECE6]" />
            <div className="h-28 rounded-[24px] bg-[#EFECE6]" />
            <div className="h-28 rounded-[24px] bg-[#EFECE6]" />
          </div>
          <div className="lg:col-span-4">
            <div className="h-72 rounded-[28px] bg-[#EFECE6]" />
          </div>
        </div>
      </div>
    );
  }

  if (!host) {
    return (
      <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-[#1A1816]/8 rounded-[28px] p-8 text-center space-y-4">
          <h1 className="font-hero-display text-2xl font-extrabold text-[#1A1816]">
            Finish setting up your Host Studio
          </h1>
          <p className="text-xs sm:text-sm text-[#5C564E]">
            Complete Host Signup to unlock your Studio profile, payouts, and KYC verification.
          </p>
          <button
            type="button"
            onClick={onStartSignup}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#00A8C6] text-white text-xs font-bold cursor-pointer"
          >
            <span>Start Host Signup</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  const hostExperiences = isUuid(user?.id)
    ? (host?.organizerId
        ? experiences.filter(
            (exp) => exp.organizerId === host.organizerId || exp.host?.id === host.organizerId
          )
        : [])
    : experiences.slice(0, 4);
  const { tags: studioTags, bio: cleanStudioBio } = parseDescriptionAndTags(host.description);

  const submittedCoreDocs = ['IDENTITY_PROOF', 'ADDRESS_PROOF'].filter((t) =>
    documents.some((d) => d.documentType === t)
  ).length;
  const rejectedDocsCount = documents.filter((d) => d.verificationStatus === 'REJECTED').length;

  const verificationBadge =
    host.verificationStatus === 'VERIFIED'
      ? { bg: 'bg-[#F7E7C8] text-[#1A1816]', label: '✓ Verified Host' }
      : host.verificationStatus === 'REJECTED' || rejectedDocsCount > 0
        ? { bg: 'bg-[#C53030] text-white', label: 'Action Needed' }
        : { bg: 'bg-white/20 text-white', label: 'Verification Pending' };

  const formattedPhone = formatIndianMobile(user?.phone);
  const hasUpcomingCohorts = hostExperiences.some((exp) =>
    exp.sessions?.some((s) => s.status === 'OPEN')
  );

  return (
    <div className="w-full px-4 sm:px-6 py-8 space-y-6">
      {/* 1. Full-Width Host Hero Card */}
      <div className="bg-[#00A8C6] text-white rounded-[28px] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-5">
          {/* High-contrast Avatar Container */}
          <div className="w-[108px] h-[108px] rounded-2xl bg-[#1A1816] text-[#F7E7C8] ring-4 ring-white/35 flex items-center justify-center font-hero-display text-4xl font-extrabold shrink-0 overflow-hidden shadow-md">
            {host.logoUrl && !host.logoUrl.includes('cdn.weekend.local') ? (
              <img src={host.logoUrl} alt={host.organizerName} className="w-full h-full object-cover" />
            ) : (
              <span>{buildInitials(host.organizerName)}</span>
            )}
          </div>

          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-0.5 rounded-full bg-white text-[#1A1816] text-[11px] font-extrabold uppercase tracking-wider">
                HOST PROFILE
              </span>
              <span className={`px-3 py-0.5 rounded-full text-[11px] font-bold ${verificationBadge.bg}`}>
                {verificationBadge.label}
              </span>
            </div>

            <h1 className="font-hero-display text-2xl sm:text-3xl font-extrabold leading-tight">
              {host.organizerName}
            </h1>

            <p className="text-xs sm:text-sm text-white/90 font-medium flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#F7E7C8]" />
                {host.city || 'Pune & Mumbai'}
              </span>
              <span>•</span>
              <span>Hosting since {formatMemberSince(host.createdAt)}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-center">
          <button
            type="button"
            onClick={onOpenStudio}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-xs font-bold transition-colors cursor-pointer"
          >
            <span>Open Host Studio</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#F7E7C8]" />
          </button>
          <button
            type="button"
            onClick={onSwitchToGuest}
            className="px-4 py-2.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition-colors cursor-pointer"
          >
            Browse as Guest
          </button>
        </div>
      </div>

      {/* 2. Host Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#1A1816]/10 pb-2">
        <button
          type="button"
          onClick={() => setActiveTab('studio')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-colors cursor-pointer ${activeTab === 'studio'
            ? 'bg-[#1A1816] text-white'
            : 'text-[#5C564E] hover:text-[#1A1816] hover:bg-[#EFECE6]/70'
            }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Studio Profile</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('venues')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-colors cursor-pointer ${activeTab === 'venues'
            ? 'bg-[#1A1816] text-white'
            : 'text-[#5C564E] hover:text-[#1A1816] hover:bg-[#EFECE6]/70'
            }`}
        >
          <MapPin className="w-4 h-4" />
          <span>Venues</span>
          {venues.length > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-[#F7E7C8] text-[#1A1816] text-[10px] font-bold">
              {venues.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('payouts')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-colors cursor-pointer ${activeTab === 'payouts'
            ? 'bg-[#1A1816] text-white'
            : 'text-[#5C564E] hover:text-[#1A1816] hover:bg-[#EFECE6]/70'
            }`}
        >
          <Landmark className="w-4 h-4" />
          <span>Payouts &amp; KYC</span>
          {host.verificationStatus !== 'VERIFIED' && (
            <span className="px-2 py-0.5 rounded-full bg-[#F7E7C8] text-[#1A1816] text-[10px] font-bold">
              {host.verificationStatus === 'REJECTED' || rejectedDocsCount > 0
                ? 'Action needed'
                : 'Pending review'}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('security')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-colors cursor-pointer ${activeTab === 'security'
            ? 'bg-[#1A1816] text-white'
            : 'text-[#5C564E] hover:text-[#1A1816] hover:bg-[#EFECE6]/70'
            }`}
        >
          <SettingsIcon className="w-4 h-4" />
          <span>Login &amp; Security</span>
        </button>
      </div>

      {/* TAB 1: STUDIO & LISTINGS (Consistent 8/4 split: Primary Left / Context Right) */}
      {activeTab === 'studio' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:items-start">
          {/* Left (8 cols): Verification Banner + Operational Experience Rows */}
          <main className="lg:col-span-8 space-y-6">
            {host.verificationStatus !== 'VERIFIED' && (
              <div className="bg-[#F7E7C8] border border-[#1A1816]/10 rounded-[24px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm font-extrabold text-[#1A1816]">
                    <Clock className="w-4 h-4 text-[#00A8C6]" />
                    <span>
                      {rejectedDocsCount > 0
                        ? 'Document replacement needed'
                        : submittedCoreDocs < 2 || bankAccounts.length === 0
                          ? 'Complete Payouts & Identity Verification'
                          : 'Verification under review (24–48 hrs)'}
                    </span>
                  </div>
                  <p className="text-xs text-[#5C564E]">
                    {submittedCoreDocs < 2 || bankAccounts.length === 0
                      ? `Action needed from you: add ${bankAccounts.length === 0 ? 'a payout bank account' : ''
                      }${bankAccounts.length === 0 && submittedCoreDocs < 2 ? ' and ' : ''}${submittedCoreDocs < 2 ? 'Identity & Address proof' : ''
                      }. Business Registration is optional for solo hosts.`
                      : 'Waiting on Weekend review — your Payout Bank, Identity Proof, and Address Proof are queued.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('payouts')}
                  className="px-5 py-2.5 rounded-full bg-[#1A1816] text-white text-xs font-bold shrink-0 cursor-pointer self-start sm:self-center"
                >
                  Review Payouts &amp; KYC →
                </button>
              </div>
            )}

            <section className="bg-white border border-[#1A1816]/8 rounded-[28px] p-6 sm:p-7 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-extrabold text-[#1A1816] flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#00A8C6]" />
                    <span>Experiences &amp; Weekend Sessions</span>
                  </h2>
                  <p className="text-xs text-[#5C564E] mt-0.5">
                    Your experience catalog and weekend schedules now live in their own dedicated Host workspaces.
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full bg-[#F7E7C8] text-[11px] font-bold text-[#1A1816]">
                  {hostExperiences.length} Experiences
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onOpenExperiences?.()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  <span>Open Experiences Catalog</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#F7E7C8]" />
                </button>
                <button
                  type="button"
                  onClick={() => onSelectExperience?.()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-[#1A1816]/15 hover:border-[#1A1816] text-xs font-bold text-[#1A1816] transition-colors cursor-pointer"
                >
                  <Calendar className="w-3.5 h-3.5 text-[#00A8C6]" />
                  <span>Manage Sessions</span>
                </button>
                <button
                  type="button"
                  onClick={onCreateExperience}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#FAF9F6] hover:bg-[#EFECE6] text-xs font-bold text-[#007B91] transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New Experience</span>
                </button>
              </div>
            </section>
          </main>

          {/* Right (4 cols): About the Studio */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24">
            <div className="bg-white border border-[#1A1816]/8 rounded-[28px] p-6 space-y-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-extrabold text-[#1A1816]">
                    About the Studio
                  </h2>
                  <p className="text-[11px] text-[#5C564E]">Public info shown on your experiences</p>
                </div>
                {!editingStudio && (
                  <button
                    type="button"
                    onClick={() => {
                      const parsed = parseDescriptionAndTags(host.description);
                      setStudioForm({
                        organizerName: host.organizerName || '',
                        city: host.city || 'Pune',
                        tags: parsed.tags,
                        description: parsed.bio,
                        instagramHandle: host.instagramHandle || '',
                        websiteUrl: host.websiteUrl || '',
                        logoUrl: host.logoUrl || ''
                      });
                      setCustomTagInput('');
                      setStudioErrors({});
                      setEditingStudio(true);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#1A1816]/15 hover:border-[#1A1816] text-xs font-bold text-[#1A1816] cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                )}
              </div>

              {editingStudio ? (
                <form onSubmit={handleSaveStudio} className="space-y-3.5">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E] mb-1">
                      Studio Name *
                    </label>
                    <input
                      type="text"
                      value={studioForm.organizerName}
                      onChange={(e) => setStudioForm((p) => ({ ...p, organizerName: e.target.value }))}
                      className={inputClass}
                    />
                    {studioErrors.organizerName && (
                      <p className="mt-1 text-[11px] font-semibold text-[#C53030]">
                        {studioErrors.organizerName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E] mb-1">
                      City
                    </label>
                    <div className="flex gap-2">
                      {CITIES.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setStudioForm((p) => ({ ...p, city: c }))}
                          className={`px-3.5 py-1.5 rounded-full text-xs font-bold border cursor-pointer ${studioForm.city === c
                            ? 'bg-[#1A1816] text-white border-[#1A1816]'
                            : 'bg-[#FAF9F6] text-[#5C564E] border-[#1A1816]/15'
                            }`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E]">
                        Studio Category Tags (up to 3)
                      </label>
                      <span className="text-[10px] font-bold text-[#5C564E]">
                        {studioForm.tags.length}/3
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {STARTER_CATEGORIES.map((cat) => {
                        const active = studioForm.tags.includes(cat);
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => {
                              setStudioForm((p) => {
                                if (p.tags.includes(cat)) {
                                  return { ...p, tags: p.tags.filter((t) => t !== cat) };
                                }
                                if (p.tags.length >= 3) return p;
                                return { ...p, tags: [...p.tags, cat] };
                              });
                            }}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors cursor-pointer ${active
                              ? 'bg-[#1A1816] text-white border-[#1A1816]'
                              : 'bg-[#FAF9F6] text-[#5C564E] border-[#1A1816]/12 hover:border-[#1A1816]/30'
                              }`}
                          >
                            {cat}
                          </button>
                        );
                      })}
                      {studioForm.tags
                        .filter((t) => !STARTER_CATEGORIES.includes(t))
                        .map((custom) => (
                          <button
                            key={custom}
                            type="button"
                            onClick={() =>
                              setStudioForm((p) => ({
                                ...p,
                                tags: p.tags.filter((t) => t !== custom)
                              }))
                            }
                            className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#00A8C6] text-white border border-[#00A8C6] cursor-pointer"
                          >
                            {custom} ×
                          </button>
                        ))}
                    </div>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        placeholder="+ Add custom tag"
                        value={customTagInput}
                        onChange={(e) => setCustomTagInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            const clean = customTagInput.trim();
                            if (!clean || studioForm.tags.length >= 3) return;
                            if (!studioForm.tags.some((t) => t.toLowerCase() === clean.toLowerCase())) {
                              setStudioForm((p) => ({ ...p, tags: [...p.tags, clean] }));
                            }
                            setCustomTagInput('');
                          }
                        }}
                        className="flex-1 bg-white border border-[#1A1816]/15 focus:border-[#1A1816] rounded-xl px-3 py-1.5 text-xs text-[#1A1816] font-medium focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={!customTagInput.trim() || studioForm.tags.length >= 3}
                        onClick={() => {
                          const clean = customTagInput.trim();
                          if (!clean || studioForm.tags.length >= 3) return;
                          if (!studioForm.tags.some((t) => t.toLowerCase() === clean.toLowerCase())) {
                            setStudioForm((p) => ({ ...p, tags: [...p.tags, clean] }));
                          }
                          setCustomTagInput('');
                        }}
                        className="px-3 py-1.5 rounded-xl bg-[#EFECE6] hover:bg-[#E4DFD6] text-xs font-bold text-[#1A1816] disabled:opacity-40 cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E] mb-1">
                      Description *
                    </label>
                    <textarea
                      rows={3}
                      value={studioForm.description}
                      onChange={(e) => setStudioForm((p) => ({ ...p, description: e.target.value }))}
                      className={inputClass}
                    />
                    {studioErrors.description && (
                      <p className="mt-1 text-[11px] font-semibold text-[#C53030]">
                        {studioErrors.description}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E] mb-1">
                      Instagram Handle
                    </label>
                    <input
                      type="text"
                      placeholder="@handle"
                      value={studioForm.instagramHandle}
                      onChange={(e) => setStudioForm((p) => ({ ...p, instagramHandle: e.target.value }))}
                      className={inputClass}
                    />
                    {studioErrors.instagramHandle && (
                      <p className="mt-1 text-[11px] font-semibold text-[#C53030]">
                        {studioErrors.instagramHandle}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E] mb-1">
                      Website URL
                    </label>
                    <input
                      type="url"
                      placeholder="https://..."
                      value={studioForm.websiteUrl}
                      onChange={(e) => setStudioForm((p) => ({ ...p, websiteUrl: e.target.value }))}
                      className={inputClass}
                    />
                    {studioErrors.websiteUrl && (
                      <p className="mt-1 text-[11px] font-semibold text-[#C53030]">
                        {studioErrors.websiteUrl}
                      </p>
                    )}
                  </div>

                  {studioErrors.form && (
                    <p className="text-xs font-semibold text-[#C53030]">{studioErrors.form}</p>
                  )}

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setEditingStudio(false)}
                      className="px-3.5 py-2 rounded-full border border-[#1A1816]/15 text-xs font-bold text-[#5C564E] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingStudio}
                      className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-[#1A1816] text-white text-xs font-bold disabled:opacity-60 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5 text-[#00A8C6]" />
                      <span>{savingStudio ? 'Saving...' : 'Save'}</span>
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C564E]">
                        Studio Vibe
                      </span>
                      {studioTags.length === 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const parsed = parseDescriptionAndTags(host.description);
                            setStudioForm({
                              organizerName: host.organizerName || '',
                              city: host.city || 'Pune',
                              tags: parsed.tags,
                              description: parsed.bio,
                              instagramHandle: host.instagramHandle || '',
                              websiteUrl: host.websiteUrl || '',
                              logoUrl: host.logoUrl || ''
                            });
                            setCustomTagInput('');
                            setStudioErrors({});
                            setEditingStudio(true);
                          }}
                          className="text-[11px] font-bold text-[#00A8C6] hover:underline cursor-pointer"
                        >
                          + Add tags
                        </button>
                      )}
                    </div>
                    {studioTags.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {studioTags.map((tag) => (
                          <span
                            key={tag}
                            className="px-2.5 py-1 rounded-full bg-[#F7E7C8] text-[#1A1816] text-[11px] font-bold"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-[#5C564E]">
                        Add up to 3 category tags so guests get your vibe at a glance.
                      </p>
                    )}
                  </div>

                  <div className="bg-[#FAF9F6] rounded-2xl p-3.5 space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C564E]">
                      Studio Bio
                    </span>
                    <p className="text-xs sm:text-sm text-[#1A1816] leading-relaxed">
                      {cleanStudioBio || 'No description added yet.'}
                    </p>
                  </div>

                  <div className="space-y-2 text-xs font-semibold">
                    <div className="flex items-center gap-2 text-[#1A1816]">
                      <Instagram className="w-3.5 h-3.5 text-[#00A8C6] shrink-0" />
                      <span className={host.instagramHandle ? 'text-[#1A1816]' : 'text-[#5C564E]'}>
                        {host.instagramHandle || 'No Instagram linked yet'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 truncate text-[#1A1816]">
                      <Globe className="w-3.5 h-3.5 text-[#00A8C6] shrink-0" />
                      <span className={`truncate ${host.websiteUrl ? 'text-[#1A1816]' : 'text-[#5C564E]'}`}>
                        {host.websiteUrl || 'No website linked yet'}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onOpenPublicDiscover ? onOpenPublicDiscover() : onSwitchToGuest?.()
                    }
                    className="w-full py-2 px-3 rounded-xl bg-[#FAF9F6] hover:bg-[#EFECE6] text-xs font-bold text-[#00A8C6] flex items-center justify-between transition-colors cursor-pointer"
                  >
                    <span>View public studio page</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>

                  <div className="pt-3 border-t border-[#EFECE6] space-y-2 text-xs">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C564E] block">
                      Owner Account Trust
                    </span>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#1A1816]">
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
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#1A1816]">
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
                  </div>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* TAB: VENUES (Unified Venue + Amenities + Photos CRUD) */}
      {activeTab === 'venues' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:items-start">
          {/* Left (8 cols): Saved Venues */}
          <main className="lg:col-span-8 space-y-5">
            <div className="bg-white border border-[#1A1816]/8 rounded-[28px] p-6 sm:p-7 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-extrabold text-[#1A1816] flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[#00A8C6]" />
                    <span>Saved Venues</span>
                  </h2>
                  <p className="text-xs text-[#5C564E] mt-0.5">
                    Add studios, cafes, or outdoor spots you host at. Reuse them across any weekend experience.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openCreateVenueModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-[#F7E7C8]" />
                  <span>Add Venue</span>
                </button>
              </div>

              {venues.length > 0 ? (
                <div className="space-y-3">
                  {venues.map((v) => {
                    const amenities = Array.isArray(v.amenities) ? v.amenities : [];
                    const photos = venueImagesById[v.venueId] || [];
                    const isActive = v.venueStatus === 'ACTIVE';

                    return (
                      <div
                        key={v.venueId}
                        className="bg-[#FAF9F6] border border-[#1A1816]/8 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                      >
                        <div className="space-y-2 min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm sm:text-base font-extrabold text-[#1A1816]">
                              {v.venueName}
                            </h3>
                            <span className="px-2.5 py-0.5 rounded-full bg-[#EFECE6] text-[#1A1816] text-[10px] font-bold">
                              {formatVenueType(v.venueType)}
                            </span>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${isActive
                                ? 'bg-[#00A8C6]/15 text-[#007B91]'
                                : 'bg-[#EFECE6] text-[#5C564E]'
                                }`}
                            >
                              {isActive ? 'Active' : 'Paused'}
                            </span>
                          </div>

                          <p className="text-xs text-[#5C564E]">
                            {v.address}, {v.city}
                          </p>

                          <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-[#5C564E]">
                            <span className="inline-flex items-center gap-1 text-[#1A1816]">
                              <Users className="w-3.5 h-3.5 text-[#00A8C6]" />
                              Up to {v.totalCapacity || 0} guests
                            </span>
                            <span>
                              {v.contactNumber
                                ? `Secondary: ${v.contactNumber}`
                                : `Host contact: ${formattedPhone || user?.email || 'Account verified'}`}
                            </span>
                            {photos.length > 0 && (
                              <span className="inline-flex items-center gap-1">
                                <ImageIcon className="w-3.5 h-3.5 text-[#00A8C6]" />
                                {photos.length} {photos.length === 1 ? 'photo' : 'photos'}
                              </span>
                            )}
                          </div>

                          {amenities.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {amenities.map((a) => {
                                const label = typeof a === 'string' ? a : a.amenityName;
                                return (
                                  <span
                                    key={a.amenityId || label}
                                    className="px-2 py-0.5 rounded-full bg-white border border-[#1A1816]/10 text-[10px] font-semibold text-[#1A1816]"
                                  >
                                    {label}
                                  </span>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditVenueModal(v)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#1A1816]/15 hover:border-[#1A1816] text-xs font-bold text-[#1A1816] cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleVenueStatus(v)}
                            title={isActive ? 'Pause Venue' : 'Activate Venue'}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#1A1816]/15 hover:border-[#1A1816] text-xs font-bold text-[#5C564E] hover:text-[#1A1816] cursor-pointer"
                          >
                            <Power className="w-3 h-3" />
                            <span>{isActive ? 'Pause' : 'Activate'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setVenueDeleteTarget(v)}
                            aria-label={`Delete ${v.venueName}`}
                            className="p-1.5 rounded-full text-[#5C564E] hover:text-[#C53030] hover:bg-rose-50 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="bg-[#FAF9F6] border border-[#1A1816]/8 rounded-2xl p-8 text-center space-y-3">
                  <p className="text-sm font-bold text-[#1A1816]">No venues saved yet</p>
                  <p className="text-xs text-[#5C564E] max-w-md mx-auto">
                    Add your studio, cafe, or outdoor meeting point once and reuse it across all your weekend experiences.
                  </p>
                  <button
                    type="button"
                    onClick={openCreateVenueModal}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#00A8C6] text-white text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Your First Venue</span>
                  </button>
                </div>
              )}
            </div>
          </main>

          {/* Right (4 cols): Venue Summary */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-4">
            <div className="bg-white border border-[#1A1816]/8 rounded-[28px] p-6 space-y-4">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#1A1816]">
                <ShieldCheck className="w-4 h-4 text-[#00A8C6]" />
                <span>Venue Readiness</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-[#FAF9F6] rounded-2xl p-3.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C564E] block">
                    Total Venues
                  </span>
                  <span className="font-hero-display text-2xl font-extrabold text-[#1A1816]">
                    {venues.length}
                  </span>
                </div>
                <div className="bg-[#FAF9F6] rounded-2xl p-3.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C564E] block">
                    Active Spaces
                  </span>
                  <span className="font-hero-display text-2xl font-extrabold text-[#007B91]">
                    {venues.filter((v) => v.venueStatus === 'ACTIVE').length}
                  </span>
                </div>
              </div>

              <p className="text-xs text-[#5C564E] leading-relaxed">
                Accurate address, pincode, and capacity help guests find the exact meeting point and keep cohort check-ins smooth.
              </p>
            </div>
          </aside>
        </div>
      )}

      {/* TAB 2: PAYOUTS & KYC (Consistent 8/4 split: Primary Left / Payout Terms Right) */}
      {activeTab === 'payouts' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:items-start">
          {/* Left (8 cols): Payout Bank Accounts + KYC Documents */}
          <main className="lg:col-span-8 space-y-6">
            {/* Payout Bank Accounts */}
            <div className="bg-white border border-[#1A1816]/8 rounded-[28px] p-6 sm:p-7 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-base font-extrabold text-[#1A1816]">
                  <Landmark className="w-4 h-4 text-[#00A8C6]" />
                  <span>Payout Bank Accounts</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setBankErrors({});
                    setShowAddBank((prev) => !prev);
                  }}
                  className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#1A1816] text-white text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{showAddBank ? 'Close' : 'Add Bank'}</span>
                </button>
              </div>

              {showAddBank && (
                <form
                  onSubmit={handleAddBankAccount}
                  className="bg-[#FAF9F6] border border-[#1A1816]/10 rounded-2xl p-4 space-y-3"
                >
                  <div>
                    <input
                      type="text"
                      placeholder="Account holder name"
                      value={bankForm.accountHolderName}
                      onChange={(e) =>
                        setBankForm((p) => ({ ...p, accountHolderName: e.target.value }))
                      }
                      className={inputClass}
                    />
                    {bankErrors.accountHolderName && (
                      <p className="mt-1 text-[11px] font-semibold text-[#C53030]">
                        {bankErrors.accountHolderName}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder="Account number"
                        value={bankForm.accountNumber}
                        onChange={(e) =>
                          setBankForm((p) => ({
                            ...p,
                            accountNumber: e.target.value.replace(/\D/g, '')
                          }))
                        }
                        className={inputClass}
                      />
                      {bankErrors.accountNumber && (
                        <p className="mt-1 text-[11px] font-semibold text-[#C53030]">
                          {bankErrors.accountNumber}
                        </p>
                      )}
                    </div>

                    <div>
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder="Re-enter account number"
                        value={bankForm.confirmAccountNumber}
                        onPaste={(e) => e.preventDefault()}
                        onChange={(e) =>
                          setBankForm((p) => ({
                            ...p,
                            confirmAccountNumber: e.target.value.replace(/\D/g, '')
                          }))
                        }
                        className={inputClass}
                      />
                      {bankErrors.confirmAccountNumber && (
                        <p className="mt-1 text-[11px] font-semibold text-[#C53030]">
                          {bankErrors.confirmAccountNumber}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <input
                        type="text"
                        maxLength={11}
                        placeholder="IFSC code"
                        value={bankForm.ifsc}
                        onChange={(e) =>
                          setBankForm((p) => ({ ...p, ifsc: e.target.value.toUpperCase() }))
                        }
                        className={inputClass}
                      />
                      {ifscLookup.status === 'valid' && (
                        <p className="mt-1 text-[11px] font-semibold text-emerald-700">
                          ✓ {ifscLookup.label}
                        </p>
                      )}
                      {bankErrors.ifsc && (
                        <p className="mt-1 text-[11px] font-semibold text-[#C53030]">
                          {bankErrors.ifsc}
                        </p>
                      )}
                    </div>

                    <div>
                      <input
                        type="text"
                        placeholder="UPI ID (optional)"
                        value={bankForm.upiId}
                        onChange={(e) => setBankForm((p) => ({ ...p, upiId: e.target.value }))}
                        className={inputClass}
                      />
                      {bankErrors.upiId && (
                        <p className="mt-1 text-[11px] font-semibold text-[#C53030]">
                          {bankErrors.upiId}
                        </p>
                      )}
                    </div>
                  </div>

                  {bankErrors.form && (
                    <p className="text-xs font-semibold text-[#C53030]">{bankErrors.form}</p>
                  )}

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={savingBank}
                      className="px-5 py-2 rounded-full bg-[#00A8C6] text-white text-xs font-bold disabled:opacity-60 cursor-pointer"
                    >
                      {savingBank ? 'Saving...' : 'Save Bank Account'}
                    </button>
                  </div>
                </form>
              )}

              {bankAccounts.length > 0 ? (
                <div className="space-y-3">
                  {bankAccounts.map((b) => {
                    const bankInfo = bankNamesByIfsc[String(b.ifsc || '').toUpperCase()];
                    const bankLabel =
                      (typeof bankInfo === 'string' ? bankInfo : bankInfo?.bankName) ||
                      getFallbackBankName(b.ifsc);
                    const branchLabel =
                      typeof bankInfo === 'object' ? bankInfo?.branch : '';
                    const maskedNum = maskAccountNumber(b.accountNumber);
                    const isSolePrimary = bankAccounts.length === 1 && b.primary;
                    const isProcessing = b.payoutStatus === 'PROCESSING';

                    return (
                      <div
                        key={b.bankAccountId}
                        className="bg-[#FAF9F6] border border-[#1A1816]/8 rounded-2xl p-4 flex items-start justify-between gap-3 relative"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-extrabold text-[#1A1816]">
                              {bankLabel}
                            </span>
                            {b.primary && (
                              <span className="px-2.5 py-0.5 rounded-full bg-[#00A8C6]/15 text-[#007B91] text-[10px] font-bold">
                                Primary
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-semibold text-[#1A1816]">
                            {maskedNum} · {b.accountHolderName}
                          </p>
                          <p className="text-[11px] text-[#5C564E]">
                            {branchLabel ? `${branchLabel} · ` : ''}IFSC: {b.ifsc}
                            {b.upiId ? ` · UPI: ${b.upiId}` : ''}
                          </p>
                          {isProcessing && (
                            <p className="text-[11px] font-semibold text-amber-700">
                              Cannot remove while a payout is in transit
                            </p>
                          )}
                        </div>

                        {/* Sole Primary uses clean Replace button; 2+ accounts use state-aware ⋯ menu */}
                        <div className="shrink-0 relative" onClick={(e) => e.stopPropagation()}>
                          {isSolePrimary ? (
                            <button
                              type="button"
                              onClick={() => openBankStepUpModal('replace', b)}
                              className="px-3.5 py-1.5 rounded-full border border-[#1A1816]/15 hover:border-[#1A1816] text-xs font-bold text-[#1A1816] transition-colors cursor-pointer"
                            >
                              Replace
                            </button>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenBankMenuId((prev) =>
                                    prev === b.bankAccountId ? null : b.bankAccountId
                                  )
                                }
                                aria-label="Bank account actions"
                                className="p-2 rounded-full hover:bg-[#EFECE6] text-[#5C564E] hover:text-[#1A1816] cursor-pointer"
                              >
                                <MoreHorizontal className="w-4 h-4" />
                              </button>

                              {openBankMenuId === b.bankAccountId && (
                                <div className="absolute right-0 mt-1 w-60 bg-white border border-[#1A1816]/10 rounded-2xl shadow-lg p-1.5 z-30 space-y-0.5 text-left">
                                  {b.primary ? (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => openBankStepUpModal('replace', b)}
                                        className="w-full px-3 py-2 rounded-xl text-left text-xs font-semibold text-[#1A1816] hover:bg-[#FAF9F6] cursor-pointer"
                                      >
                                        Replace bank account
                                      </button>
                                      <div className="px-3 py-2 text-[11px] text-[#5C564E] opacity-70 cursor-not-allowed">
                                        Remove disabled until another account is made Primary
                                      </div>
                                    </>
                                  ) : (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => openBankStepUpModal('primary', b)}
                                        className="w-full px-3 py-2 rounded-xl text-left text-xs font-semibold text-[#1A1816] hover:bg-[#FAF9F6] cursor-pointer"
                                      >
                                        Set as Primary
                                      </button>
                                      <div className="my-1 border-t border-[#EFECE6]" />
                                      <button
                                        type="button"
                                        disabled={isProcessing}
                                        onClick={() => openBankStepUpModal('remove', b)}
                                        className="w-full px-3 py-2 rounded-xl text-left text-xs font-semibold text-[#C53030] hover:bg-[#FFF5F5] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                                      >
                                        Remove bank account
                                      </button>
                                    </>
                                  )}
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-[#5C564E]">
                  No payout bank account added yet. Click <strong>+ Add Bank</strong> to receive cohort payouts.
                </p>
              )}
            </div>

            {/* KYC Verification Documents (zero UUID/path leaks) */}
            <div className="bg-white border border-[#1A1816]/8 rounded-[28px] p-6 sm:p-7 space-y-4">
              <div className="flex items-center gap-2 text-base font-extrabold text-[#1A1816]">
                <FileCheck2 className="w-4 h-4 text-[#00A8C6]" />
                <span>KYC Verification Documents</span>
              </div>

              <div className="space-y-3">
                {REQUIRED_DOC_TYPES.map((reqDoc) => {
                  const existing = documents.find((d) => d.documentType === reqDoc.type);
                  const isEditingThis =
                    activeDocUpload &&
                    ((existing && activeDocUpload.documentId === existing.documentId) ||
                      (!existing && activeDocUpload.docType === reqDoc.type));

                  return (
                    <div
                      key={reqDoc.type}
                      className="bg-[#FAF9F6] border border-[#1A1816]/8 rounded-2xl p-4 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="space-y-0.5">
                          <span className="text-xs sm:text-sm font-extrabold text-[#1A1816]">
                            {reqDoc.label}
                          </span>
                          {reqDoc.optionalForSolo && !existing && (
                            <span className="ml-2 text-[11px] font-medium text-[#5C564E]">
                              (Optional for solo hosts)
                            </span>
                          )}
                        </div>

                        {existing ? (
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${existing.verificationStatus === 'VERIFIED'
                              ? 'bg-emerald-50 text-emerald-700'
                              : existing.verificationStatus === 'REJECTED'
                                ? 'bg-[#C53030] text-white'
                                : 'bg-[#F7E7C8] text-[#1A1816]'
                              }`}
                          >
                            {formatDocStatus(existing.verificationStatus)}
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full bg-white border border-[#1A1816]/10 text-[11px] font-bold text-[#5C564E]">
                            Not uploaded
                          </span>
                        )}
                      </div>

                      {existing && (
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <p className="text-xs text-[#5C564E]">
                            {existing.verificationStatus === 'VERIFIED'
                              ? 'Verified and cleared for payouts.'
                              : existing.verificationStatus === 'REJECTED'
                                ? 'Please upload a clearer replacement file.'
                                : 'Submitted · Under review (24–48 hrs)'}
                          </p>
                          <div className="flex items-center gap-3 text-xs font-bold">
                            <button
                              type="button"
                              onClick={() => setPreviewDoc({ ...existing, label: reqDoc.label })}
                              className="inline-flex items-center gap-1 text-[#1A1816] hover:text-[#00A8C6] cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>View</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDocMockChecked(false);
                                setDocStorageKey('');
                                setActiveDocUpload({
                                  mode: 'reupload',
                                  documentId: existing.documentId,
                                  docType: reqDoc.type
                                });
                              }}
                              className="inline-flex items-center gap-1 text-[#00A8C6] hover:underline cursor-pointer"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              <span>Replace</span>
                            </button>
                          </div>
                        </div>
                      )}

                      {existing?.rejectionReason && (
                        <p className="text-xs font-semibold text-[#C53030] flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{existing.rejectionReason}</span>
                        </p>
                      )}

                      {isEditingThis ? (
                        <div className="space-y-2 pt-1 border-t border-[#EFECE6]">
                          <label className="flex items-center gap-2 text-xs font-bold text-[#1A1816] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={docMockChecked}
                              onChange={(e) => {
                                setDocMockChecked(e.target.checked);
                                setDocStorageKey(
                                  e.target.checked
                                    ? `kyc/${user?.id || 'host'}-${reqDoc.type.toLowerCase()}-${Date.now()}.pdf`
                                    : ''
                                );
                              }}
                              className="w-4 h-4 accent-[#00A8C6]"
                            />
                            <Upload className="w-3.5 h-3.5 text-[#00A8C6]" />
                            <span>Mark replacement as uploaded (temporary test)</span>
                          </label>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={savingDoc}
                              onClick={handleSubmitDocument}
                              className="px-4 py-1.5 rounded-full bg-[#00A8C6] text-white text-xs font-bold disabled:opacity-60 cursor-pointer"
                            >
                              {savingDoc ? 'Submitting...' : 'Submit'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveDocUpload(null);
                                setDocMockChecked(false);
                                setDocStorageKey('');
                              }}
                              className="px-3 py-1.5 rounded-full border border-[#1A1816]/15 text-xs font-bold text-[#5C564E] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        !existing && (
                          <button
                            type="button"
                            onClick={() => {
                              setDocMockChecked(false);
                              setDocStorageKey('');
                              setActiveDocUpload({ mode: 'new', docType: reqDoc.type });
                            }}
                            className="text-xs font-bold text-[#00A8C6] hover:underline cursor-pointer"
                          >
                            Upload document →
                          </button>
                        )
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </main>

          {/* Right (4 cols): Payout Terms Card (Stripe Express style) */}
          <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
            <div className="bg-white border border-[#1A1816]/8 rounded-[28px] p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-base font-extrabold text-[#1A1816]">
                  Payout Terms
                </h3>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${host.verificationStatus === 'VERIFIED'
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-[#F7E7C8] text-[#1A1816]'
                    }`}
                >
                  {host.verificationStatus === 'VERIFIED' ? 'Payouts Active' : 'Paused until KYC clears'}
                </span>
              </div>

              <div className="space-y-3 text-xs">
                <div className="bg-[#FAF9F6] rounded-2xl p-4 space-y-1">
                  <span className="font-extrabold text-[#1A1816] block">
                    Platform fee: 5% per booked seat
                  </span>
                  <span className="text-[#5C564E]">
                    Free to publish and run waitlists. Weekend deducts 5% only on confirmed paid tickets.
                  </span>
                </div>

                <div className="bg-[#FAF9F6] rounded-2xl p-4 space-y-1">
                  <span className="font-extrabold text-[#1A1816] block">
                    48-hour post-cohort settlement
                  </span>
                  <span className="text-[#5C564E]">
                    Funds are settled automatically to your Primary bank account 48 hours after your cohort ends.
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-[#EFECE6] flex items-center gap-2 text-[11px] text-[#5C564E]">
                <Lock className="w-3.5 h-3.5 text-[#00A8C6] shrink-0" />
                <span>Primary bank edits require OTP verification for payout security.</span>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* TAB 3: LOGIN & SECURITY (8/4 split) */}
      {activeTab === 'security' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:items-start">
          <div className="lg:col-span-8 space-y-6">
            <div className="bg-white border border-[#1A1816]/8 rounded-[28px] p-6 sm:p-8 space-y-6">
              <div>
                <h2 className="font-display text-lg font-extrabold text-[#1A1816]">
                  Contact &amp; Verification
                </h2>
                <p className="text-xs text-[#5C564E]">
                  Personal owner details used for OTP sign-in and payout security alerts.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-[#EFECE6]/60 rounded-2xl p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C564E] flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-[#00A8C6]" /> Email Address
                    </span>
                    <div className="flex items-center gap-2">
                      {user?.email && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                          ✓ Verified
                        </span>
                      )}
                      {verifyingField !== 'email' && (
                        <button
                          type="button"
                          onClick={() => openContactVerification('email')}
                          className="text-[11px] font-bold text-[#00A8C6] hover:underline cursor-pointer"
                        >
                          {user?.email ? 'Change' : 'Add & Verify'}
                        </button>
                      )}
                    </div>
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
                    <div className="flex items-center gap-2">
                      {formattedPhone && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                          ✓ Verified
                        </span>
                      )}
                      {verifyingField !== 'phone' && (
                        <button
                          type="button"
                          onClick={() => openContactVerification('phone')}
                          className="text-[11px] font-bold text-[#00A8C6] hover:underline cursor-pointer"
                        >
                          {formattedPhone ? 'Change' : 'Add & Verify'}
                        </button>
                      )}
                    </div>
                  </div>
                  <span className="text-sm font-bold text-[#1A1816] block">
                    {formattedPhone || <span className="text-[#5C564E] font-medium">Not added yet</span>}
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
                        ? user?.email
                          ? 'Update Email Address'
                          : 'Add & Verify Email Address'
                        : formattedPhone
                          ? 'Update Mobile Number'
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

            {/* Host Safeguard in Danger Zone */}
            <div className="bg-[#FFFFFF]/70 border border-[#C53030]/20 rounded-[28px] p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#C53030]">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>KEEP OUT</span>
                </div>
                <p className="text-xs text-[#5C564E] leading-relaxed">
                  Hosts with active paid cohorts must complete or cancel upcoming bookings and settle pending payouts before deactivation is completed.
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

          <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
            <div className="bg-white border border-[#1A1816]/8 rounded-[28px] p-6 space-y-3">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#1A1816]">
                <ShieldCheck className="w-4 h-4 text-[#00A8C6]" />
                <span>Trust &amp; Privacy</span>
              </div>
              <p className="text-xs text-[#5C564E] leading-relaxed">
                Your personal mobile number and email are kept private and are never displayed on public Host listings.
              </p>
            </div>

            <div className="bg-white border border-[#1A1816]/8 rounded-[28px] p-6 space-y-4">
              <h3 className="text-sm font-extrabold text-[#1A1816]">Session</h3>
              <button
                type="button"
                onClick={onLogout}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#EFECE6] hover:bg-[#E4DFD6] text-xs font-bold text-[#1A1816] transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Bank Action Confirmation + OTP Step-Up Modal */}
      {bankActionModal && (
        <div className="fixed inset-0 z-50 bg-[#1A1816]/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FAF9F6] border border-[#1A1816]/12 rounded-[28px] max-w-md w-full p-6 sm:p-7 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-hero-display text-xl font-extrabold text-[#1A1816]">
                  {bankActionModal.mode === 'remove'
                    ? 'Remove payout bank account?'
                    : bankActionModal.mode === 'replace'
                      ? 'Replace payout bank account'
                      : 'Set as primary payout account?'}
                </h3>
                <p className="text-xs text-[#5C564E] mt-1">
                  {getFallbackBankName(bankActionModal.bank.ifsc)}{' '}
                  {maskAccountNumber(bankActionModal.bank.accountNumber)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBankActionModal(null)}
                className="p-1.5 rounded-full hover:bg-[#EFECE6] text-[#5C564E] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {stepUpStep === 'confirm' ? (
              <div className="space-y-4">
                {bankActionModal.mode === 'replace' && (
                  <div className="space-y-3">
                    <div>
                      <input
                        type="text"
                        placeholder="New account holder name"
                        value={replaceForm.accountHolderName}
                        onChange={(e) =>
                          setReplaceForm((p) => ({ ...p, accountHolderName: e.target.value }))
                        }
                        className={inputClass}
                      />
                      {replaceErrors.accountHolderName && (
                        <p className="mt-1 text-[11px] font-semibold text-[#C53030]">
                          {replaceErrors.accountHolderName}
                        </p>
                      )}
                    </div>
                    <div>
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder="New account number"
                        value={replaceForm.accountNumber}
                        onChange={(e) =>
                          setReplaceForm((p) => ({
                            ...p,
                            accountNumber: e.target.value.replace(/\D/g, '')
                          }))
                        }
                        className={inputClass}
                      />
                      {replaceErrors.accountNumber && (
                        <p className="mt-1 text-[11px] font-semibold text-[#C53030]">
                          {replaceErrors.accountNumber}
                        </p>
                      )}
                    </div>
                    <div>
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder="Re-enter new account number"
                        value={replaceForm.confirmAccountNumber}
                        onPaste={(e) => e.preventDefault()}
                        onChange={(e) =>
                          setReplaceForm((p) => ({
                            ...p,
                            confirmAccountNumber: e.target.value.replace(/\D/g, '')
                          }))
                        }
                        className={inputClass}
                      />
                      {replaceErrors.confirmAccountNumber && (
                        <p className="mt-1 text-[11px] font-semibold text-[#C53030]">
                          {replaceErrors.confirmAccountNumber}
                        </p>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <input
                          type="text"
                          maxLength={11}
                          placeholder="IFSC code"
                          value={replaceForm.ifsc}
                          onChange={(e) =>
                            setReplaceForm((p) => ({ ...p, ifsc: e.target.value.toUpperCase() }))
                          }
                          className={inputClass}
                        />
                        {replaceErrors.ifsc && (
                          <p className="mt-1 text-[11px] font-semibold text-[#C53030]">
                            {replaceErrors.ifsc}
                          </p>
                        )}
                      </div>
                      <div>
                        <input
                          type="text"
                          placeholder="UPI ID (optional)"
                          value={replaceForm.upiId}
                          onChange={(e) =>
                            setReplaceForm((p) => ({ ...p, upiId: e.target.value }))
                          }
                          className={inputClass}
                        />
                        {replaceErrors.upiId && (
                          <p className="mt-1 text-[11px] font-semibold text-[#C53030]">
                            {replaceErrors.upiId}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                <p className="text-xs text-[#5C564E] leading-relaxed">
                  Past payout records won&apos;t be affected. For your security, we&apos;ll send a quick 6-digit OTP to{' '}
                  <strong className="text-[#1A1816]">
                    {getOtpChannelAndTarget()?.display || 'your verified contact'}
                  </strong>{' '}
                  before updating payout settings.
                </p>

                {stepUpError && (
                  <p className="text-xs font-semibold text-[#C53030]">{stepUpError}</p>
                )}

                <div className="flex items-center justify-end gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setBankActionModal(null)}
                    className="px-4 py-2 rounded-full border border-[#1A1816]/15 text-xs font-bold text-[#5C564E] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={stepUpBusy}
                    onClick={handleRequestBankStepUpOtp}
                    className={`px-5 py-2 rounded-full text-white text-xs font-bold disabled:opacity-60 cursor-pointer ${bankActionModal.mode === 'remove'
                      ? 'bg-[#C53030] hover:bg-[#9B2C2C]'
                      : 'bg-[#1A1816] hover:bg-[#00A8C6]'
                      }`}
                  >
                    {stepUpBusy ? 'Sending OTP...' : 'Continue with OTP'}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleConfirmBankStepUp} className="space-y-4">
                <p className="text-xs text-[#5C564E]">
                  Enter the 6-digit OTP sent to{' '}
                  <strong className="text-[#1A1816]">{getOtpChannelAndTarget()?.display}</strong>
                </p>
                <InputOTP
                  length={6}
                  value={stepUpOtp}
                  autoFocus
                  disabled={stepUpBusy}
                  hasError={Boolean(stepUpError)}
                  onChange={(val) => {
                    setStepUpOtp(val);
                    if (stepUpError) setStepUpError('');
                  }}
                />
                {stepUpError && (
                  <p className="text-xs font-semibold text-[#C53030]">{stepUpError}</p>
                )}
                <div className="flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setStepUpStep('confirm')}
                    className="px-4 py-2 rounded-full border border-[#1A1816]/15 text-xs font-bold text-[#5C564E] cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={stepUpBusy}
                    className={`px-5 py-2 rounded-full text-white text-xs font-bold disabled:opacity-60 cursor-pointer ${bankActionModal.mode === 'remove'
                      ? 'bg-[#C53030] hover:bg-[#9B2C2C]'
                      : 'bg-[#00A8C6] hover:bg-[#0092AD]'
                      }`}
                  >
                    {stepUpBusy
                      ? 'Applying...'
                      : bankActionModal.mode === 'remove'
                        ? 'Remove Account'
                        : bankActionModal.mode === 'replace'
                          ? 'Confirm Replace'
                          : 'Confirm Primary'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Safe Document View Modal (zero storageKey/UUID exposure) */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 bg-[#1A1816]/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FAF9F6] border border-[#1A1816]/12 rounded-[28px] max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-hero-display text-lg font-extrabold text-[#1A1816]">
                  {previewDoc.label}
                </h3>
                <p className="text-xs text-[#5C564E] mt-0.5">
                  Status: <strong className="text-[#1A1816]">{formatDocStatus(previewDoc.verificationStatus)}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="p-1.5 rounded-full hover:bg-[#EFECE6] text-[#5C564E] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-white border border-[#1A1816]/10 rounded-2xl p-6 text-center space-y-2">
              <FileCheck2 className="w-8 h-8 text-[#00A8C6] mx-auto" />
              <p className="text-xs font-bold text-[#1A1816]">Document securely on file</p>
              <p className="text-[11px] text-[#5C564E]">
                Uploaded on {formatMemberSince(previewDoc.uploadedAt)}. Only Weekend compliance reviewers can decrypt this file.
              </p>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="px-5 py-2 rounded-full bg-[#1A1816] text-white text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Deactivate Account Modal with Host Safeguard */}
      {showDeactivateModal && (
        <div className="fixed inset-0 z-50 bg-[#1A1816]/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FAF9F6] border border-[#1A1816]/12 rounded-[28px] max-w-md w-full p-6 sm:p-7 space-y-4 shadow-2xl">
            <h3 className="font-hero-display text-xl font-extrabold text-[#1A1816]">
              Deactivate your Host account?
            </h3>
            <p className="text-xs text-[#5C564E] leading-relaxed">
              Deactivating disables your Weekend Host &amp; Guest profile and signs you out immediately.
            </p>
            {hasUpcomingCohorts && (
              <div className="bg-[#F7E7C8]/75 border border-[#1A1816]/10 rounded-2xl p-3.5 text-xs font-semibold text-[#1A1816]">
                Note: You have active upcoming cohorts. Please complete or cancel upcoming paid bookings in Host Studio so guest payouts settle cleanly.
              </div>
            )}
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
      {/* Add / Edit Venue Modal (Unified Venue + Amenities + Photos) */}
      {showVenueModal && (
        <div className="fixed inset-0 z-50 bg-[#1A1816]/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FAF9F6] border border-[#1A1816]/12 rounded-[28px] max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-7 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-hero-display text-xl font-extrabold text-[#1A1816]">
                  {editingVenue ? 'Edit Venue' : 'Add a New Venue'}
                </h3>
                <p className="text-xs text-[#5C564E] mt-0.5">
                  Location details, capacity, amenities, and photos in one place.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowVenueModal(false)}
                className="p-1.5 rounded-full hover:bg-[#EFECE6] text-[#5C564E] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveVenue} className="space-y-5">
              {/* Section 1: Location & Capacity */}
              <div className="bg-white border border-[#1A1816]/8 rounded-2xl p-4 sm:p-5 space-y-3.5">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#5C564E]">
                  1. Location &amp; Capacity
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E] mb-1">
                      Venue Name *
                    </label>
                    <input
                      type="text"
                      value={venueForm.venueName}
                      onChange={(e) => updateVenueField('venueName', e.target.value)}
                      onBlur={(e) => blurVenueField('venueName', e.target.value)}
                      className={inputClass}
                    />
                    {venueErrors.venueName && (
                      <p className="mt-1 text-[11px] font-semibold text-[#C53030]">
                        {venueErrors.venueName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E] mb-1">
                      Venue Type *
                    </label>
                    <select
                      value={venueForm.venueType}
                      onChange={(e) => setVenueForm((p) => ({ ...p, venueType: e.target.value }))}
                      className={inputClass}
                    >
                      {VENUE_TYPE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="bg-[#F7E7C8]/55 border border-[#1A1816]/10 rounded-xl px-3.5 py-2.5 text-xs text-[#1A1816] flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#00A8C6] shrink-0 mt-0.5" />
                  <span>
                    Your verified mobile ({formattedPhone || 'account phone'}) and email ({user?.email || 'account email'}) are already available to booked guests. Add a secondary contact below only if this venue has a separate front desk.
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E] mb-1">
                      Total Capacity *
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={venueForm.totalCapacity}
                      onChange={(e) => updateVenueField('totalCapacity', e.target.value, true)}
                      onBlur={(e) => blurVenueField('totalCapacity', e.target.value)}
                      className={inputClass}
                    />
                    {venueErrors.totalCapacity && (
                      <p className="mt-1 text-[11px] font-semibold text-[#C53030]">
                        {venueErrors.totalCapacity}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E] mb-1">
                      Secondary Contact Number (optional)
                    </label>
                    <input
                      type="tel"
                      maxLength={10}
                      value={venueForm.contactNumber}
                      onChange={(e) => updateVenueField('contactNumber', e.target.value, true)}
                      onBlur={(e) => blurVenueField('contactNumber', e.target.value)}
                      className={inputClass}
                    />
                    {venueErrors.contactNumber && (
                      <p className="mt-1 text-[11px] font-semibold text-[#C53030]">
                        {venueErrors.contactNumber}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
                  <div className="sm:col-span-8">
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E] mb-1">
                      Full Address / Meeting Point *
                    </label>
                    <input
                      type="text"
                      value={venueForm.address}
                      onChange={(e) => updateVenueField('address', e.target.value)}
                      onBlur={(e) => blurVenueField('address', e.target.value)}
                      className={inputClass}
                    />
                    {venueErrors.address && (
                      <p className="mt-1 text-[11px] font-semibold text-[#C53030]">
                        {venueErrors.address}
                      </p>
                    )}
                  </div>

                  <div className="sm:col-span-4">
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E] mb-1">
                      City *
                    </label>
                    <div className="flex gap-2">
                      {CITIES.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setVenueForm((p) => ({ ...p, city: c }))}
                          className={`flex-1 py-2.5 rounded-xl text-xs font-bold border cursor-pointer ${
                            venueForm.city === c
                              ? 'bg-[#1A1816] text-white border-[#1A1816]'
                              : 'bg-[#FAF9F6] text-[#5C564E] border-[#1A1816]/15'
                          }`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => setShowVenueMapPicker(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#1A1816]/15 hover:border-[#1A1816] bg-[#FAF9F6] text-xs font-bold text-[#1A1816] transition-colors cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5 text-[#00A8C6]" />
                    <span>
                      {venueForm.latitude && venueForm.longitude
                        ? 'Update pinned location (optional)'
                        : 'Pin location on map (optional)'}
                    </span>
                  </button>
                  {venueForm.latitude && venueForm.longitude && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">
                      <Check className="w-3 h-3" />
                      <span>Location pinned</span>
                    </span>
                  )}
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5C564E] mb-1">
                    Description / Arrival Notes
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Parking instructions, landmark, or floor details..."
                    value={venueForm.description}
                    onChange={(e) => setVenueForm((p) => ({ ...p, description: e.target.value }))}
                    className={inputClass}
                  />
                  <p className="mt-1 text-[11px] font-medium text-[#5C564E] text-right">
                    {countWords(venueForm.description)} {countWords(venueForm.description) === 1 ? 'word' : 'words'}
                  </p>
                </div>
              </div>

              {/* Section 2: Amenities (Merged on Venue) */}
              <div className="bg-white border border-[#1A1816]/8 rounded-2xl p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#5C564E]">
                    2. Amenities
                  </h4>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {VENUE_AMENITY_PRESETS.map((item) => {
                    const active = venueForm.amenities.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() =>
                          setVenueForm((p) => ({
                            ...p,
                            amenities: active
                              ? p.amenities.filter((a) => a !== item)
                              : [...p.amenities, item]
                          }))
                        }
                        className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-colors cursor-pointer ${active
                          ? 'bg-[#1A1816] text-white border-[#1A1816]'
                          : 'bg-[#FAF9F6] text-[#5C564E] border-[#1A1816]/12 hover:border-[#1A1816]/30'
                          }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                  {venueForm.amenities
                    .filter((a) => !VENUE_AMENITY_PRESETS.includes(a))
                    .map((custom) => (
                      <button
                        key={custom}
                        type="button"
                        onClick={() =>
                          setVenueForm((p) => ({
                            ...p,
                            amenities: p.amenities.filter((a) => a !== custom)
                          }))
                        }
                        className="px-3 py-1 rounded-full text-[11px] font-bold bg-[#00A8C6] text-white cursor-pointer"
                      >
                        {custom} ×
                      </button>
                    ))}
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="+ Add custom amenity"
                    value={customAmenityInput}
                    onChange={(e) => setCustomAmenityInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        const clean = customAmenityInput.trim();
                        if (!clean) return;
                        if (!venueForm.amenities.some((a) => a.toLowerCase() === clean.toLowerCase())) {
                          setVenueForm((p) => ({ ...p, amenities: [...p.amenities, clean] }));
                        }
                        setCustomAmenityInput('');
                      }
                    }}
                    className="flex-1 bg-[#FAF9F6] border border-[#1A1816]/15 rounded-xl px-3 py-1.5 text-xs text-[#1A1816] font-medium focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={!customAmenityInput.trim()}
                    onClick={() => {
                      const clean = customAmenityInput.trim();
                      if (!clean) return;
                      if (!venueForm.amenities.some((a) => a.toLowerCase() === clean.toLowerCase())) {
                        setVenueForm((p) => ({ ...p, amenities: [...p.amenities, clean] }));
                      }
                      setCustomAmenityInput('');
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-[#EFECE6] hover:bg-[#E4DFD6] text-xs font-bold text-[#1A1816] disabled:opacity-40 cursor-pointer"
                  >
                    Add
                  </button>
                </div>
              </div>

              {/* Section 3: Venue Photos * (VenueImage) */}
              <div className="bg-white border border-[#1A1816]/8 rounded-2xl p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#5C564E]">
                    3. Venue Photos *
                  </h4>
                  <button
                    type="button"
                    onClick={() => {
                      setVenueForm((p) => ({
                        ...p,
                        images: [
                          ...p.images,
                          {
                            storageKey: `venues/${host.organizerId}-photo-${Date.now()}-${p.images.length + 1}.jpg`,
                            primary: p.images.length === 0
                          }
                        ]
                      }));
                      setVenueErrors((prev) => {
                        const next = { ...prev };
                        delete next.images;
                        return next;
                      });
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#EFECE6] hover:bg-[#F7E7C8] text-[11px] font-bold text-[#1A1816] transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#00A8C6]" />
                    <span>Add Photo (Test Upload)</span>
                  </button>
                </div>

                {venueForm.images.length > 0 ? (
                  <div className="space-y-2">
                    {venueForm.images.map((img, idx) => (
                      <div
                        key={img.imageId || img.storageKey}
                        className="bg-[#FAF9F6] border border-[#1A1816]/10 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <ImageIcon className="w-4 h-4 text-[#00A8C6] shrink-0" />
                          <span className="text-xs font-bold text-[#1A1816] truncate">
                            Photo {idx + 1}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {img.primary ? (
                            <span className="px-2.5 py-1 rounded-full bg-[#00A8C6]/15 text-[#007B91] text-[10px] font-bold shrink-0">
                              Primary Cover
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setVenueForm((p) => ({
                                  ...p,
                                  images: p.images.map((item, i) => ({
                                    ...item,
                                    primary: i === idx
                                  }))
                                }))
                              }
                              className="px-2.5 py-1 rounded-full border border-[#1A1816]/15 hover:border-[#1A1816] text-[11px] font-bold text-[#1A1816] cursor-pointer"
                            >
                              Set as cover image
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setVenueForm((p) => {
                                const remaining = p.images.filter((_, i) => i !== idx);
                                if (remaining.length > 0 && !remaining.some((r) => r.primary)) {
                                  remaining[0] = { ...remaining[0], primary: true };
                                }
                                return { ...p, images: remaining };
                              })
                            }
                            aria-label={`Remove Photo ${idx + 1}`}
                            className="p-1 rounded-full text-[#5C564E] hover:text-[#C53030] hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#5C564E]">
                    At least one venue photo is required. Click &ldquo;Add Photo (Test Upload)&rdquo; to attach a placeholder cover photo.
                  </p>
                )}

                {venueErrors.images && (
                  <p className="text-[11px] font-semibold text-[#C53030]">
                    {venueErrors.images}
                  </p>
                )}
              </div>

              {venueErrors.form && (
                <p className="text-xs font-semibold text-[#C53030] flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{venueErrors.form}</span>
                </p>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setShowVenueModal(false)}
                  className="px-4 py-2 rounded-full border border-[#1A1816]/15 text-xs font-bold text-[#5C564E] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingVenue}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-xs font-bold disabled:opacity-60 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5 text-[#00A8C6]" />
                  <span>{savingVenue ? 'Saving...' : editingVenue ? 'Save Changes' : 'Save Venue'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Venue Confirmation Modal */}
      {venueDeleteTarget && (
        <div className="fixed inset-0 z-50 bg-[#1A1816]/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FAF9F6] border border-[#1A1816]/12 rounded-[28px] max-w-md w-full p-6 sm:p-7 space-y-4 shadow-2xl">
            <h3 className="font-hero-display text-xl font-extrabold text-[#1A1816]">
              Delete {venueDeleteTarget.venueName}?
            </h3>
            <p className="text-xs sm:text-sm text-[#5C564E] leading-relaxed">
              This will remove the venue from your Host Profile. Existing experiences linked to this venue should be updated with another location.
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setVenueDeleteTarget(null)}
                className="px-4 py-2 rounded-full border border-[#1A1816]/15 text-xs font-bold text-[#5C564E] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingVenue}
                onClick={handleConfirmDeleteVenue}
                className="px-5 py-2 rounded-full bg-[#C53030] hover:bg-[#9B2C2C] text-white text-xs font-bold disabled:opacity-60 cursor-pointer"
              >
                {deletingVenue ? 'Deleting...' : 'Delete Venue'}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Map Pin Picker Modal */}
      <MapPinPickerModal
        open={showVenueMapPicker}
        city={venueForm.city}
        initialLatitude={venueForm.latitude}
        initialLongitude={venueForm.longitude}
        onClose={() => setShowVenueMapPicker(false)}
        onConfirm={({ latitude, longitude }) =>
          setVenueForm((p) => ({
            ...p,
            latitude,
            longitude
          }))
        }
      />
    </div>
  );
};
