import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Landmark,
  FileCheck2,
  CheckCircle2,
  AlertCircle,
  Upload,
  Sparkles,
  Lock,
  MapPin,
  Instagram,
  Globe,
  Users,
  Calendar,
  QrCode,
  Plus,
  X
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';

const ORGANIZER_NAME_REGEX = /^[A-Za-z0-9][A-Za-z0-9\s&'.,-]{1,119}$/;
const HOLDER_NAME_REGEX = /^[A-Za-z][A-Za-z\s.'-]{1,99}$/;
const ACCOUNT_NUM_REGEX = /^(?!(\d)\1+$)\d{9,18}$/;
const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const UPI_REGEX = /^[A-Za-z0-9._-]{2,}@[A-Za-z]{2,}$/;
const IG_REGEX = /^@?[A-Za-z0-9._]{1,30}$/;
const URL_REGEX = /^https?:\/\/.+\..+/i;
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

const REQUIRED_DOCUMENTS = [
  {
    type: 'IDENTITY_PROOF',
    title: 'Identity Proof',
    subtitle: 'PAN card, Aadhaar, or Passport of the primary host'
  },
  {
    type: 'ADDRESS_PROOF',
    title: 'Address Proof',
    subtitle: 'Utility bill, rent agreement, or studio address proof'
  },
  {
    type: 'BUSINESS_REGISTRATION',
    title: 'Business Registration',
    subtitle: 'GST certificate, Shop Act license, or sole-proprietor proof'
  }
];

const buildInitials = (name = '') => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'HS';
  return parts.map((p) => p[0]).join('').slice(0, 2).toUpperCase();
};

export const HostSignupPage = ({ onBack, onComplete, showToast }) => {
  const { user, submitOrganizerOnboarding, fetchHostProfile } = useAuth();
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    let active = true;
    fetchHostProfile?.()
      .then((existing) => {
        if (active && existing?.organizerId) {
          onComplete?.();
        }
      })
      .catch(() => {
        // Not onboarded yet or service offline
      });
    return () => {
      active = false;
    };
  }, [user?.id]);

  // Step 1: Host Profile
  const [organizerName, setOrganizerName] = useState('');
  const [city, setCity] = useState(user?.homeHub || 'Pune');
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [customTagInput, setCustomTagInput] = useState('');
  const [description, setDescription] = useState('');
  const [instagramHandle, setInstagramHandle] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [logoUploadedMock, setLogoUploadedMock] = useState(false);
  const [logoUrl, setLogoUrl] = useState('');

  // Step 2: Payout Bank Account
  const [bankSkipped, setBankSkipped] = useState(false);
  const [accountHolderName, setAccountHolderName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [confirmAccountNumber, setConfirmAccountNumber] = useState('');
  const [ifsc, setIfsc] = useState('');
  const [ifscLookup, setIfscLookup] = useState({ status: 'idle', label: '' }); // idle | loading | valid | invalid
  const [upiId, setUpiId] = useState('');

  // Step 3: All Required KYC Documents
  const [docsState, setDocsState] = useState({
    IDENTITY_PROOF: { checked: false, storageKey: '' },
    ADDRESS_PROOF: { checked: false, storageKey: '' },
    BUSINESS_REGISTRATION: { checked: false, storageKey: '' }
  });

  // Auto-verify IFSC via public Razorpay IFSC API
  useEffect(() => {
    const cleanIfsc = ifsc.trim().toUpperCase();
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
          setFieldErrors((prev) => ({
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
        const summary = [data.BANK, data.BRANCH, data.CITY].filter(Boolean).join(', ');
        setIfscLookup({ status: 'valid', label: summary });
        clearFieldError('ifsc');
      })
      .catch(() => {
        if (!cancelled) setIfscLookup({ status: 'idle', label: '' });
      });

    return () => {
      cancelled = true;
    };
  }, [ifsc]);

  const clearFieldError = (key) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const toggleCategory = (cat) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((item) => item !== cat) : prev.length < 3 ? [...prev, cat] : prev
    );
  };

  const handleAddCustomTag = () => {
    const clean = customTagInput.trim();
    if (!clean) return;
    if (selectedCategories.length >= 3) {
      showToast?.('You can pick up to 3 tags.');
      return;
    }
    if (!selectedCategories.some((t) => t.toLowerCase() === clean.toLowerCase())) {
      setSelectedCategories((prev) => [...prev, clean]);
    }
    setCustomTagInput('');
  };

  const handleToggleLogoMock = (checked) => {
    setLogoUploadedMock(checked);
    if (checked) {
      setLogoUrl(`https://cdn.weekend.local/hosts/${user?.id || 'host'}-logo-${Date.now()}.png`);
    } else {
      setLogoUrl('');
    }
  };

  const handleToggleDocMock = (docType, checked) => {
    clearFieldError(`doc_${docType}`);
    setDocsState((prev) => ({
      ...prev,
      [docType]: {
        checked,
        storageKey: checked
          ? `kyc/${user?.id || 'host'}-${docType.toLowerCase()}-${Date.now()}.pdf`
          : ''
      }
    }));
  };

  const handleDocKeyChange = (docType, value) => {
    clearFieldError(`doc_${docType}`);
    setDocsState((prev) => ({
      ...prev,
      [docType]: {
        ...prev[docType],
        storageKey: value
      }
    }));
  };

  const validateStep1 = () => {
    const next = {};
    const cleanName = organizerName.trim();
    if (!cleanName) {
      next.organizerName = 'Host or studio name is required.';
    } else if (!ORGANIZER_NAME_REGEX.test(cleanName)) {
      next.organizerName = 'Enter a valid host or studio name (2–120 characters, no invalid symbols).';
    }

    if (!description.trim()) {
      next.description = 'Tell guests what you plan to host.';
    } else if (description.trim().length < 10) {
      next.description = 'Description must be at least 10 characters.';
    }

    if (instagramHandle.trim() && !IG_REGEX.test(instagramHandle.trim())) {
      next.instagramHandle = 'Enter a valid Instagram handle (letters, numbers, dots, or underscores).';
    }

    if (websiteUrl.trim() && !URL_REGEX.test(websiteUrl.trim())) {
      next.websiteUrl = 'Enter a valid URL starting with https:// or http://.';
    }

    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };

  const validateStep2 = () => {
    const next = {};
    const cleanHolder = accountHolderName.trim();
    if (!cleanHolder) {
      next.accountHolderName = 'Account holder name is required.';
    } else if (!HOLDER_NAME_REGEX.test(cleanHolder)) {
      next.accountHolderName = 'Account holder name must contain letters only (no numbers or symbols).';
    }

    const cleanAcc = accountNumber.trim();
    if (!cleanAcc) {
      next.accountNumber = 'Bank account number is required.';
    } else if (!ACCOUNT_NUM_REGEX.test(cleanAcc)) {
      next.accountNumber = 'Enter a valid 9 to 18 digit account number.';
    }

    if (!confirmAccountNumber.trim()) {
      next.confirmAccountNumber = 'Please re-enter your account number.';
    } else if (confirmAccountNumber.trim() !== cleanAcc) {
      next.confirmAccountNumber = 'Account numbers do not match.';
    }

    const cleanIfsc = ifsc.trim().toUpperCase();
    if (!cleanIfsc) {
      next.ifsc = 'IFSC code is required.';
    } else if (!IFSC_REGEX.test(cleanIfsc)) {
      next.ifsc = 'Enter a valid 11-character IFSC (e.g. 4 letters, 0, 6 characters).';
    } else if (ifscLookup.status === 'invalid') {
      next.ifsc = 'IFSC code not found. Double-check the 11-character code.';
    }

    if (upiId.trim() && !UPI_REGEX.test(upiId.trim())) {
      next.upiId = 'Enter a valid UPI ID (e.g. handle@bank).';
    }

    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };

  const validateStep3 = () => {
    const next = {};
    REQUIRED_DOCUMENTS.forEach((doc) => {
      if (!docsState[doc.type]?.storageKey?.trim()) {
        next[`doc_${doc.type}`] = `Please upload ${doc.title} to complete verification.`;
      }
    });
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleNextStep = () => {
    setSubmitError('');
    if (step === 1 && validateStep1()) {
      setStep(2);
      return;
    }
    if (step === 2 && validateStep2()) {
      setBankSkipped(false);
      setStep(3);
    }
  };

  const handleSkipStep2 = () => {
    setFieldErrors({});
    setSubmitError('');
    setBankSkipped(true);
    setStep(3);
  };

  const submitOnboarding = async ({ skipKyc = false } = {}) => {
    setSubmitError('');
    if (!skipKyc && !validateStep3()) return;

    const categoryPrefix =
      selectedCategories.length > 0 ? `[${selectedCategories.join(' • ')}] ` : '';
    const fullDescription = `${categoryPrefix}${description.trim()}`;

    const hasValidBank =
      !bankSkipped &&
      HOLDER_NAME_REGEX.test(accountHolderName.trim()) &&
      ACCOUNT_NUM_REGEX.test(accountNumber.trim()) &&
      confirmAccountNumber.trim() === accountNumber.trim() &&
      IFSC_REGEX.test(ifsc.trim().toUpperCase());

    const uploadedDocs = skipKyc
      ? []
      : REQUIRED_DOCUMENTS.map((doc) => ({
          documentType: doc.type,
          storageKey: docsState[doc.type]?.storageKey?.trim()
        })).filter((d) => d.storageKey);

    setSubmitting(true);
    try {
      await submitOrganizerOnboarding({
        organizerName,
        description: fullDescription,
        city,
        logoUrl,
        instagramHandle,
        websiteUrl,
        bankAccount: hasValidBank
          ? { accountHolderName, accountNumber, ifsc, upiId }
          : null,
        documents: uploadedDocs
      });
      showToast?.(
        skipKyc
          ? 'Host Studio created! Complete Bank & KYC before publishing.'
          : 'Host application submitted! Welcome to Weekend Hosting.'
      );
      onComplete?.();
    } catch (err) {
      setSubmitError(err?.message || 'Could not submit your host application.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = (hasErr) =>
    `w-full bg-white border rounded-xl px-4 py-3 text-sm text-[#1A1816] font-medium focus:outline-none transition-colors ${
      hasErr
        ? 'border-[#C53030] bg-[#FFF5F5]'
        : 'border-[#1A1816]/15 focus:border-[#1A1816]'
    }`;
  const labelClass = 'block text-[11px] font-bold uppercase tracking-wider text-[#5C564E] mb-1.5';

  const steps = [
    { num: 1, label: 'Host Profile', icon: Building2 },
    { num: 2, label: 'Payout Bank', icon: Landmark },
    { num: 3, label: 'KYC Verification', icon: FileCheck2 }
  ];

  const renderFieldError = (key) =>
    fieldErrors[key] ? (
      <p className="mt-1.5 text-[11px] font-semibold text-[#C53030] flex items-center gap-1">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
        <span>{fieldErrors[key]}</span>
      </p>
    ) : null;

  const customTagsOnly = selectedCategories.filter((t) => !STARTER_CATEGORIES.includes(t));

  return (
    <div className="min-h-screen w-full bg-[#FAF9F6]">
      <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-0 lg:items-start">
        {/* Left Column (7 cols ~60%): Minimal Focus Header + Stepper + Form */}
        <div className="lg:col-span-7 px-5 sm:px-8 lg:px-10 py-6 space-y-6 pb-10">
          <div className="flex items-center justify-between gap-4 pb-3 border-b border-[#1A1816]/8">
            <BrandLogo onClick={onBack} />
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5C564E] hover:text-[#1A1816] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Profile</span>
            </button>
          </div>

          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F7E7C8] text-[11px] font-bold uppercase tracking-wider text-[#1A1816]">
              <Sparkles className="w-3.5 h-3.5 text-[#00A8C6]" />
              Host Signup
            </span>
            <h1 className="font-hero-display text-2xl sm:text-3xl font-extrabold text-[#1A1816]">
              Launch your Weekend Host Studio.
            </h1>
            <p className="text-xs sm:text-sm text-[#5C564E]">
              Set up your public host card now — you can add payout &amp; KYC details now or right before publishing your first experience.
            </p>
          </div>
            {/* 3-Step Roadmap */}
            <div className="grid grid-cols-3 gap-3">
              {steps.map((s) => {
                const Icon = s.icon;
                const active = step === s.num;
                const done = step > s.num;
                return (
                  <button
                    key={s.num}
                    type="button"
                    onClick={() => s.num < step && setStep(s.num)}
                    className={`rounded-2xl p-3.5 border text-left transition-colors ${
                      active
                        ? 'bg-[#1A1816] text-white border-[#1A1816]'
                        : done
                          ? 'bg-white text-[#1A1816] border-[#00A8C6]/40 cursor-pointer'
                          : 'bg-white/60 text-[#5C564E] border-[#1A1816]/10'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <Icon className={`w-4 h-4 ${active ? 'text-[#F7E7C8]' : 'text-[#00A8C6]'}`} />
                      {done && <CheckCircle2 className="w-4 h-4 text-[#00A8C6]" />}
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider opacity-75 block">
                      Step {s.num}
                    </span>
                    <span className="text-xs font-extrabold block truncate">{s.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Form Card */}
            <form
              onSubmit={(e) => e.preventDefault()}
              noValidate
              className="bg-white border border-[#1A1816]/8 rounded-[28px] p-6 sm:p-8 space-y-5"
            >
              {step === 1 && (
                <div className="space-y-5">
                  <div>
                    <label className={labelClass}>Host / Studio Name *</label>
                    <input
                      type="text"
                      placeholder="Host or studio name"
                      value={organizerName}
                      onChange={(e) => {
                        setOrganizerName(e.target.value);
                        clearFieldError('organizerName');
                      }}
                      className={inputClass(Boolean(fieldErrors.organizerName))}
                    />
                    {renderFieldError('organizerName')}
                  </div>

                  <div>
                    <label className={labelClass}>Primary City *</label>
                    <div className="flex gap-2">
                      {CITIES.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setCity(c)}
                          className={`px-4 py-2 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                            city === c
                              ? 'bg-[#1A1816] text-white border-[#1A1816]'
                              : 'bg-[#FAF9F6] text-[#5C564E] border-[#1A1816]/15 hover:text-[#1A1816]'
                          }`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Hybrid Category Tags (Starter Chips + Custom Tag Input) */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-[#5C564E]">
                        What You Host (pick or type up to 3 tags)
                      </label>
                      <span className="text-[11px] font-semibold text-[#5C564E]">
                        {selectedCategories.length}/3
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {STARTER_CATEGORIES.map((cat) => {
                        const active = selectedCategories.includes(cat);
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => toggleCategory(cat)}
                            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#00A8C6] text-white border-[#00A8C6]'
                                : 'bg-[#FAF9F6] text-[#5C564E] border-[#1A1816]/15 hover:text-[#1A1816]'
                            }`}
                          >
                            {cat}
                          </button>
                        );
                      })}
                      {customTagsOnly.map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => toggleCategory(tag)}
                          className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#00A8C6] text-white border border-[#00A8C6] cursor-pointer"
                        >
                          <span>{tag}</span>
                          <X className="w-3 h-3" />
                        </button>
                      ))}
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        maxLength={30}
                        placeholder="+ Add your own tag"
                        value={customTagInput}
                        onChange={(e) => setCustomTagInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddCustomTag();
                          }
                        }}
                        className={inputClass(false)}
                      />
                      <button
                        type="button"
                        onClick={handleAddCustomTag}
                        disabled={!customTagInput.trim() || selectedCategories.length >= 3}
                        className="inline-flex items-center gap-1 px-4 py-2.5 rounded-xl bg-[#EFECE6] hover:bg-[#E4DFD6] text-xs font-bold text-[#1A1816] disabled:opacity-50 cursor-pointer shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-[#5C564E]">
                        About What You Host *
                      </label>
                      <span className="text-[11px] font-semibold text-[#5C564E]">
                        {description.length}/500
                      </span>
                    </div>
                    <textarea
                      rows={3}
                      maxLength={500}
                      placeholder="Describe the weekend circles or workshops you want to run..."
                      value={description}
                      onChange={(e) => {
                        setDescription(e.target.value);
                        clearFieldError('description');
                      }}
                      className={inputClass(Boolean(fieldErrors.description))}
                    />
                    {renderFieldError('description')}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelClass}>Instagram Handle (optional)</label>
                      <input
                        type="text"
                        placeholder="@handle"
                        value={instagramHandle}
                        onChange={(e) => {
                          setInstagramHandle(e.target.value);
                          clearFieldError('instagramHandle');
                        }}
                        className={inputClass(Boolean(fieldErrors.instagramHandle))}
                      />
                      {renderFieldError('instagramHandle')}
                    </div>
                    <div>
                      <label className={labelClass}>Website (optional)</label>
                      <input
                        type="url"
                        placeholder="https://..."
                        value={websiteUrl}
                        onChange={(e) => {
                          setWebsiteUrl(e.target.value);
                          clearFieldError('websiteUrl');
                        }}
                        className={inputClass(Boolean(fieldErrors.websiteUrl))}
                      />
                      {renderFieldError('websiteUrl')}
                    </div>
                  </div>

                  {/* Temporary Logo Upload Checkbox */}
                  <div className="bg-[#FAF9F6] border border-[#1A1816]/10 rounded-2xl p-4 space-y-2.5">
                    <label className="flex items-center gap-2.5 text-xs font-bold text-[#1A1816] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={logoUploadedMock}
                        onChange={(e) => handleToggleLogoMock(e.target.checked)}
                        className="w-4 h-4 accent-[#00A8C6] rounded"
                      />
                      <Upload className="w-3.5 h-3.5 text-[#00A8C6]" />
                      <span>Mark Host Logo as uploaded (temporary dev test)</span>
                    </label>
                    {logoUrl && (
                      <input
                        type="text"
                        value={logoUrl}
                        onChange={(e) => setLogoUrl(e.target.value)}
                        className={inputClass(false)}
                        placeholder="Logo URL"
                      />
                    )}
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-4">
                  {/* Left Security Banner (strictly security — timeline lives on the right) */}
                  <div className="bg-[#F7E7C8]/55 border border-[#1A1816]/8 rounded-2xl px-4 py-3 flex items-center gap-2 text-xs font-bold text-[#1A1816]">
                    <Lock className="w-3.5 h-3.5 text-[#00A8C6] shrink-0" />
                    <span>Bank &amp; KYC details are encrypted and used only for payouts.</span>
                  </div>

                  <div>
                    <label className={labelClass}>Account Holder Name *</label>
                    <input
                      type="text"
                      placeholder="Account holder name"
                      value={accountHolderName}
                      onChange={(e) => {
                        setAccountHolderName(e.target.value);
                        clearFieldError('accountHolderName');
                      }}
                      className={inputClass(Boolean(fieldErrors.accountHolderName))}
                    />
                    {renderFieldError('accountHolderName')}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelClass}>Account Number *</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder="9–18 digit account number"
                        value={accountNumber}
                        onChange={(e) => {
                          setAccountNumber(e.target.value.replace(/\D/g, ''));
                          clearFieldError('accountNumber');
                        }}
                        className={inputClass(Boolean(fieldErrors.accountNumber))}
                      />
                      {renderFieldError('accountNumber')}
                    </div>

                    <div>
                      <label className={labelClass}>Re-enter Account Number *</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder="Confirm account number"
                        value={confirmAccountNumber}
                        onPaste={(e) => e.preventDefault()}
                        onChange={(e) => {
                          setConfirmAccountNumber(e.target.value.replace(/\D/g, ''));
                          clearFieldError('confirmAccountNumber');
                        }}
                        className={inputClass(Boolean(fieldErrors.confirmAccountNumber))}
                      />
                      {renderFieldError('confirmAccountNumber')}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelClass}>IFSC Code *</label>
                      <input
                        type="text"
                        maxLength={11}
                        placeholder="IFSC code"
                        value={ifsc}
                        onChange={(e) => {
                          setIfsc(e.target.value.toUpperCase());
                          clearFieldError('ifsc');
                        }}
                        className={inputClass(Boolean(fieldErrors.ifsc))}
                      />
                      {ifscLookup.status === 'loading' && (
                        <p className="mt-1.5 text-[11px] font-semibold text-[#5C564E]">
                          {ifscLookup.label}
                        </p>
                      )}
                      {ifscLookup.status === 'valid' && (
                        <p className="mt-1.5 text-[11px] font-semibold text-emerald-700 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>{ifscLookup.label}</span>
                        </p>
                      )}
                      {renderFieldError('ifsc')}
                    </div>

                    <div>
                      <label className={labelClass}>UPI ID (optional)</label>
                      <input
                        type="text"
                        placeholder="UPI ID (optional)"
                        value={upiId}
                        onChange={(e) => {
                          setUpiId(e.target.value);
                          clearFieldError('upiId');
                        }}
                        className={inputClass(Boolean(fieldErrors.upiId))}
                      />
                      {renderFieldError('upiId')}
                    </div>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-4">
                  <div className="bg-[#F7E7C8]/55 border border-[#1A1816]/8 rounded-2xl px-4 py-3 flex items-center gap-2 text-xs font-bold text-[#1A1816]">
                    <Lock className="w-3.5 h-3.5 text-[#00A8C6] shrink-0" />
                    <span>Bank &amp; KYC details are encrypted and used only for payouts.</span>
                  </div>

                  <p className="text-xs text-[#5C564E]">
                    To verify your Host business for payouts, upload all 3 documents below (or skip for now and finish inside Host Studio before publishing).
                  </p>

                  <div className="space-y-3">
                    {REQUIRED_DOCUMENTS.map((doc) => {
                      const state = docsState[doc.type];
                      const errKey = `doc_${doc.type}`;
                      return (
                        <div
                          key={doc.type}
                          className={`rounded-2xl p-4 border space-y-2.5 ${
                            fieldErrors[errKey]
                              ? 'bg-[#FFF5F5] border-[#C53030]/60'
                              : 'bg-[#FAF9F6] border-[#1A1816]/10'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <h3 className="text-xs font-extrabold text-[#1A1816]">
                                {doc.title} *
                              </h3>
                              <p className="text-[11px] text-[#5C564E]">{doc.subtitle}</p>
                            </div>
                            {state?.storageKey && (
                              <span className="px-2.5 py-0.5 rounded-full bg-[#00A8C6]/15 text-[#007B91] text-[10px] font-bold shrink-0">
                                Uploaded
                              </span>
                            )}
                          </div>

                          <label className="flex items-center gap-2.5 text-xs font-bold text-[#1A1816] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(state?.checked)}
                              onChange={(e) => handleToggleDocMock(doc.type, e.target.checked)}
                              className="w-4 h-4 accent-[#00A8C6] rounded"
                            />
                            <Upload className="w-3.5 h-3.5 text-[#00A8C6]" />
                            <span>Mark {doc.title} as uploaded (fills storageKey)</span>
                          </label>

                          {state?.storageKey && (
                            <input
                              type="text"
                              value={state.storageKey}
                              onChange={(e) => handleDocKeyChange(doc.type, e.target.value)}
                              className={inputClass(false)}
                              placeholder="Storage key"
                            />
                          )}

                          {renderFieldError(errKey)}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {submitError && (
                <p className="text-xs font-semibold text-[#C53030] flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{submitError}</span>
                </p>
              )}

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                {step > 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setFieldErrors({});
                      setSubmitError('');
                      setStep((s) => s - 1);
                    }}
                    className="px-5 py-2.5 rounded-full border border-[#1A1816]/15 text-xs font-bold text-[#5C564E] hover:text-[#1A1816] cursor-pointer"
                  >
                    Previous
                  </button>
                ) : (
                  <span />
                )}

                <div className="flex flex-wrap items-center gap-2.5">
                  {step === 2 && (
                    <button
                      type="button"
                      onClick={handleSkipStep2}
                      className="px-4 py-2.5 rounded-full text-xs font-bold text-[#5C564E] hover:text-[#1A1816] underline underline-offset-4 cursor-pointer"
                    >
                      Skip for now
                    </button>
                  )}

                  {step === 3 && (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => submitOnboarding({ skipKyc: true })}
                      className="px-4 py-2.5 rounded-full text-xs font-bold text-[#5C564E] hover:text-[#1A1816] underline underline-offset-4 disabled:opacity-60 cursor-pointer"
                    >
                      Skip for now &amp; open Studio
                    </button>
                  )}

                  {step < 3 ? (
                    <button
                      type="button"
                      onClick={handleNextStep}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#1A1816] hover:bg-[#00A8C6] text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      <span>Continue</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => submitOnboarding({ skipKyc: false })}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#00A8C6] hover:bg-[#0092AD] text-white text-xs font-bold disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      <span>{submitting ? 'Submitting Application...' : 'Submit Host Application'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </form>
          </div>

          {/* Right Column (5 cols ~40%): Full-Bleed Sticky Background Panel with Floating Cards */}
          <aside className="lg:col-span-5 lg:sticky lg:top-0 lg:h-screen">
            <div className="relative h-full min-h-[540px] overflow-hidden flex flex-col justify-between p-6 sm:p-8 lg:p-10">
              <img
                src="/media/exp-pottery.jpg"
                alt="Weekend cohort workshop"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1A1816]/88 via-[#1A1816]/60 to-[#1A1816]/45" />

              <div className="relative z-10 flex items-center justify-between gap-2">
                <span className="px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-[11px] font-bold uppercase tracking-wider text-[#F7E7C8]">
                  {step === 1
                    ? 'Live Host Card Preview'
                    : step === 2
                      ? 'Payouts & Settlement'
                      : 'Trust & Verification'}
                </span>
                <span className="text-[11px] font-semibold text-white/80">
                  Pune &amp; Mumbai
                </span>
              </div>

              <div className="relative z-10 space-y-4 my-auto py-4">
                {step === 1 && (
                  <>
                    <div className="bg-white/95 backdrop-blur-md border border-white/40 rounded-[24px] overflow-hidden shadow-xl">
                      <div className="bg-[#F7E7C8] p-5 flex items-center gap-4">
                        <div className="w-14 h-14 rounded-2xl bg-[#1A1816] text-white flex items-center justify-center font-hero-display text-lg font-extrabold shrink-0 overflow-hidden">
                          {logoUrl && !logoUrl.includes('cdn.weekend.local') ? (
                            <img src={logoUrl} alt="Host logo" className="w-full h-full object-cover" />
                          ) : (
                            <span>{buildInitials(organizerName || user?.name || 'HS')}</span>
                          )}
                        </div>
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="px-2.5 py-0.5 rounded-full bg-white text-[#1A1816] text-[10px] font-extrabold uppercase tracking-wider">
                              HOST STUDIO
                            </span>
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/80 text-[#1A1816] text-[10px] font-bold">
                              <MapPin className="w-3 h-3 text-[#00A8C6]" />
                              {city}
                            </span>
                          </div>
                          <h2 className="font-hero-display text-lg font-extrabold text-[#1A1816] truncate">
                            {organizerName.trim() || 'Your Studio Name'}
                          </h2>
                        </div>
                      </div>

                      <div className="p-5 space-y-3">
                        {selectedCategories.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {selectedCategories.map((cat) => (
                              <span
                                key={cat}
                                className="px-2.5 py-1 rounded-full bg-[#FAF9F6] border border-[#1A1816]/10 text-[11px] font-bold text-[#1A1816]"
                              >
                                {cat}
                              </span>
                            ))}
                          </div>
                        )}

                        <p className="text-xs sm:text-sm text-[#5C564E] leading-relaxed">
                          {description.trim() ||
                            'Your host bio will appear here so guests know what kind of small-group experiences you run.'}
                        </p>

                        {(instagramHandle.trim() || websiteUrl.trim()) && (
                          <div className="pt-2.5 border-t border-[#EFECE6] flex flex-wrap items-center gap-3 text-xs font-semibold text-[#1A1816]">
                            {instagramHandle.trim() && (
                              <span className="inline-flex items-center gap-1.5">
                                <Instagram className="w-3.5 h-3.5 text-[#00A8C6]" />
                                <span>{instagramHandle.trim()}</span>
                              </span>
                            )}
                            {websiteUrl.trim() && (
                              <span className="inline-flex items-center gap-1.5 truncate">
                                <Globe className="w-3.5 h-3.5 text-[#00A8C6]" />
                                <span className="truncate">{websiteUrl.trim()}</span>
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="bg-white/95 backdrop-blur-md border border-white/40 rounded-[24px] p-5 space-y-3 shadow-xl">
                      <h3 className="text-sm font-extrabold text-[#1A1816]">
                        What you can do as a Weekend Host
                      </h3>
                      <div className="space-y-2 text-xs text-[#5C564E]">
                        <div className="flex items-start gap-2.5">
                          <Users className="w-4 h-4 text-[#00A8C6] shrink-0 mt-0.5" />
                          <span><strong className="text-[#1A1816]">Curated cohorts:</strong> Cap tables at 8–16 guests and set your own price.</span>
                        </div>
                        <div className="flex items-start gap-2.5">
                          <Calendar className="w-4 h-4 text-[#00A8C6] shrink-0 mt-0.5" />
                          <span><strong className="text-[#1A1816]">Flexible slots:</strong> Run Saturday mornings, Sunday socials, or workshops.</span>
                        </div>
                        <div className="flex items-start gap-2.5">
                          <QrCode className="w-4 h-4 text-[#00A8C6] shrink-0 mt-0.5" />
                          <span><strong className="text-[#1A1816]">Zero admin hassle:</strong> Automated QR passes, waitlists, and payouts.</span>
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {step === 2 && (
                  <div className="bg-white/95 backdrop-blur-md border border-white/40 rounded-[24px] p-6 space-y-4 shadow-xl">
                    <h3 className="font-display text-base font-extrabold text-[#1A1816]">
                      How Payouts Work
                    </h3>

                    <div className="space-y-3 text-xs">
                      <div className="bg-[#FAF9F6] rounded-2xl p-4 space-y-1">
                        <span className="font-extrabold text-[#1A1816] block">
                          Free to list — pay only when you earn
                        </span>
                        <span className="text-[#5C564E]">
                          Zero upfront or monthly fees. Weekend deducts a small platform fee only on confirmed paid seats.
                        </span>
                      </div>

                      <div className="bg-[#FAF9F6] rounded-2xl p-4 space-y-1">
                        <span className="font-extrabold text-[#1A1816] block">
                          48-hour settlement timeline
                        </span>
                        <span className="text-[#5C564E]">
                          Your earnings are transferred directly to your primary bank account 48 hours after your cohort wraps.
                        </span>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#EFECE6] space-y-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C564E] block">
                        What&apos;s needed next (Step 3)
                      </span>
                      <p className="text-xs text-[#5C564E] leading-relaxed">
                        To unlock payouts, we&apos;ll ask for 3 quick documents: <strong className="text-[#1A1816]">Identity Proof</strong> (PAN/Aadhaar), <strong className="text-[#1A1816]">Address Proof</strong>, and <strong className="text-[#1A1816]">Business Registration</strong>.
                      </p>
                    </div>
                  </div>
                )}

                {step === 3 && (
                  <div className="bg-white/95 backdrop-blur-md border border-white/40 rounded-[24px] p-6 space-y-4 shadow-xl">
                    <h3 className="font-display text-base font-extrabold text-[#1A1816]">
                      Why Verification Matters
                    </h3>
                    <p className="text-xs text-[#5C564E] leading-relaxed">
                      70% of Weekend guests join solo. Verifying every Host Studio keeps cohorts safe, builds instant trust, and unlocks automated payouts.
                    </p>

                    <div className="bg-[#FAF9F6] rounded-2xl p-4 space-y-1 text-xs">
                      <span className="font-extrabold text-[#1A1816] block">
                        Fast 24–48 hour review
                      </span>
                      <span className="text-[#5C564E]">
                        Once submitted, our team reviews your documents within 1–2 days. Meanwhile, you can draft sessions right away in Host Studio.
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="relative z-10 text-xs text-white/80 font-medium">
                Small circles (8–16) · Solo-friendly · Verified Hosts
              </div>
            </div>
          </aside>
        </div>
    </div>
  );
};
