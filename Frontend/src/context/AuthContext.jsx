import React, { createContext, useContext, useState, useEffect } from 'react';
import { API_URLS, authApi, userApi, savedGuestApi, organizerApi } from '../server';

const AUTH_STORAGE_KEY = 'weekend_auth_user';
const PASSES_STORAGE_KEY = 'weekend_user_passes';
const SAVED_EXPS_STORAGE_KEY = 'weekend_saved_experiences';
const SAVED_GUESTS_STORAGE_KEY = 'weekend_saved_guests';

const buildInitials = (name = '') => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PD';
  return parts.map((p) => p[0]).join('').slice(0, 2).toUpperCase();
};

const normalizeUser = (rawUser) => {
  if (!rawUser || !rawUser.id) return null;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(rawUser.id).trim())) {
    return null;
  }
  const role = rawUser.role === 'HOST' || rawUser.role === 'ORGANIZER' ? 'HOST' : 'USER';
  const name = rawUser.name || 'Weekend Member';
  return {
    id: String(rawUser.id).trim(),
    name,
    email: rawUser.email ?? '',
    phone: rawUser.phone ?? '',
    role,
    organizerId: rawUser.organizerId || null,
    avatarUrl: rawUser.avatarUrl || '',
    bio: rawUser.bio || '',
    homeHub: rawUser.homeHub || '',
    age: rawUser.age !== null && rawUser.age !== undefined && rawUser.age !== '' ? Number(rawUser.age) : '',
    interests: Array.isArray(rawUser.interests) ? rawUser.interests : [],
    createdAt: rawUser.createdAt || null,
    isVerified: Boolean(rawUser.isVerified),
    verifiedSuffix: rawUser.verifiedSuffix || null,
    token: rawUser.token || null,
    avatarInitials: rawUser.avatarInitials || buildInitials(name)
  };
};

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    if (typeof window === 'undefined') return null;
    try {
      const saved = window.localStorage.getItem(AUTH_STORAGE_KEY);
      if (!saved || saved === 'null') return null;
      const parsed = normalizeUser(JSON.parse(saved));
      if (!parsed) {
        window.localStorage.removeItem(AUTH_STORAGE_KEY);
        return null;
      }
      return parsed;
    } catch {
      // ignore storage errors
    }
    return null;
  });

  const [passes, setPasses] = useState(() => {
    if (typeof window === 'undefined') return [];
    try {
      const saved = window.localStorage.getItem(PASSES_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore storage errors
    }
    return [];
  });

  const [savedExperienceIds, setSavedExperienceIds] = useState(() => {
    if (typeof window === 'undefined') return ['exp-1', 'exp-bg'];
    try {
      const saved = window.localStorage.getItem(SAVED_EXPS_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore storage errors
    }
    return ['exp-1', 'exp-bg'];
  });

  // Keep browser-only profiles separate from authenticated guest lists.
  const [localGuests, setLocalGuests] = useState(() => {
    if (typeof window === 'undefined') return [];
    try {
      const saved = window.localStorage.getItem(SAVED_GUESTS_STORAGE_KEY + '_local')
        ?? window.localStorage.getItem(SAVED_GUESTS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return Array.isArray(parsed) ? parsed.filter(g => String(g?.id).startsWith('guest-')) : [];
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  const [authNotice, setAuthNotice] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(AUTH_STORAGE_KEY, user ? JSON.stringify(user) : 'null');
    } catch {
      // ignore storage errors
    }
  }, [user]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(PASSES_STORAGE_KEY, JSON.stringify(passes));
    } catch {
      // ignore storage errors
    }
  }, [passes]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(SAVED_EXPS_STORAGE_KEY, JSON.stringify(savedExperienceIds));
    } catch {
      // ignore storage errors
    }
  }, [savedExperienceIds]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(SAVED_GUESTS_STORAGE_KEY + '_local', JSON.stringify(localGuests));
    } catch {
      // ignore storage errors
    }
  }, [localGuests]);

  const authenticateWithBackend = async ({ mode, name, email, password, role }) => {
    const endpoint = mode === 'signup' ? '/api/auth/register' : '/api/auth/login';
    const payload =
      mode === 'signup'
        ? { name: name?.trim(), email: email?.trim(), password, role }
        : { email: email?.trim(), password, role };

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 1800);
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      if (response.ok) {
        const data = await response.json();
        const resolvedUser = normalizeUser({
          id: data.user?.id || data.id,
          name: data.user?.name || data.name || name || email.split('@')[0],
          email: data.user?.email || data.email || email,
          phone: data.user?.phone || '+91 98221 44021',
          role: data.user?.role || data.role || role,
          token: data.token || data.accessToken || null
        });
        setUser(resolvedUser);
        setAuthNotice('');
        return resolvedUser;
      }
    } catch {
      // Backend auth endpoint unavailable locally — fall through cleanly to local session
    }

    const fallbackName =
      name?.trim() ||
      (email
        ? email
          .split('@')[0]
          .replace(/[._-]+/g, ' ')
          .replace(/\b\w/g, (c) => c.toUpperCase())
        : 'Parth Deshmukh');

    throw new Error('Authentication requires the live identity-service (port 9001).');
  };

  const identityApiBase = API_URLS.identity;
  const organizerApiBase = API_URLS.organizer;
  const isUuid = (val) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(val || ''));

  const sendOtp = async ({ channel, target, purpose }) => {
    if (identityApiBase) {
      return authApi.sendOtp({ channel, target, purpose });
    }

    return {
      message: 'Verification code ready (preview mode)',
      cooldownSeconds: 30
    };
  };

  const verifyOtp = async ({ mode, role, channel, target, otp, firstName, lastName }) => {
    if (identityApiBase) {
      const payload =
        mode === 'signup'
          ? { firstName: firstName?.trim(), lastName: lastName?.trim(), channel, target, otp }
          : { channel, target, otp };

      const data =
        mode === 'signup'
          ? await authApi.registerOtp(payload)
          : await authApi.loginOtp(payload);
      const backendUser = data.user || data;
      const fullName = [backendUser.firstName, backendUser.lastName].filter(Boolean).join(' ').trim();
      const resolvedUser = normalizeUser({
        id: backendUser.userId || backendUser.id,
        name: fullName || backendUser.name || 'Weekend Member',
        email: backendUser.email ?? '',
        phone: backendUser.mobileNumber || backendUser.phone || '',
        bio: backendUser.bio || '',
        homeHub: backendUser.homeHub || '',
        age: backendUser.age ?? '',
        avatarUrl: backendUser.avatarUrl || '',
        role: backendUser.role || role,
        createdAt: backendUser.createdAt || new Date().toISOString(),
        token: data.accessToken || data.token || null
      });
      setUser(resolvedUser);
      setAuthNotice('');
      return resolvedUser;
    }

    const fullName = [firstName, lastName].filter(Boolean).join(' ').trim();
    const fallbackName =
      fullName ||
      (channel === 'EMAIL' && target
        ? target
          .split('@')[0]
          .replace(/[._-]+/g, ' ')
          .replace(/\b\w/g, (c) => c.toUpperCase())
        : 'Weekend Member');

    throw new Error('OTP verification requires the live identity-service (port 9001).');
  };

  const authenticateWithGoogle = async () => {
    const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    if (!identityApiBase || !googleClientId) {
      throw new Error('Google OAuth is not configured yet.');
    }
    if (!window.google?.accounts?.oauth2?.initTokenClient) {
      throw new Error('Google Sign-In is still loading. Please try again in a second.');
    }

    return new Promise((resolve, reject) => {
      const client = window.google.accounts.oauth2.initTokenClient({
        client_id: googleClientId,
        scope: 'openid email profile',
        callback: async (tokenResponse) => {
          if (tokenResponse?.error || !tokenResponse?.access_token) {
            reject(new Error(tokenResponse?.error_description || 'Google sign-in was cancelled.'));
            return;
          }
          try {
            const data = await authApi.googleOAuth({
              accessToken: tokenResponse.access_token
            });
            const backendUser = data.user || data;
            const fullName = [backendUser.firstName, backendUser.lastName]
              .filter(Boolean)
              .join(' ')
              .trim();
            const resolvedUser = normalizeUser({
              id: backendUser.userId || backendUser.id,
              name: fullName || backendUser.name || 'Weekend Member',
              email: backendUser.email ?? '',
              phone: backendUser.mobileNumber || backendUser.phone || '',
              bio: backendUser.bio || '',
              homeHub: backendUser.homeHub || '',
              age: backendUser.age ?? '',
              avatarUrl: backendUser.avatarUrl || '',
              role: backendUser.role || 'USER',
              createdAt: backendUser.createdAt || new Date().toISOString(),
              token: data.accessToken || data.token || null
            });
            setUser(resolvedUser);
            setAuthNotice('');
            resolve(resolvedUser);
          } catch (err) {
            reject(err);
          }
        },
        error_callback: (err) => {
          const msg =
            err?.type === 'popup_closed'
              ? 'Google sign-in popup was closed.'
              : 'Could not open Google sign-in popup. Please allow popups and try again.';
          reject(new Error(msg));
        }
      });

      client.requestAccessToken({ prompt: 'select_account' });
    });
  };

  const loginAsDemo = () => {
    throw new Error('Demo preview login is disabled. Please sign in with your real email or phone OTP.');
  };

  const switchRole = (nextRole) => {
    const normalizedRole = nextRole === 'HOST' ? 'HOST' : 'USER';
    setUser((prev) =>
      prev
        ? normalizeUser({
          ...prev,
          role: normalizedRole
        })
        : null
    );
  };

  const verifyIdentity = ({ maskedLast4 }) => {
    const safeLast4 = String(maskedLast4 || '').replace(/\D/g, '').slice(-4) || '0000';
    const maskedToken = `XXXX XXXX ${safeLast4}`;
    setUser((prev) =>
      prev
        ? normalizeUser({
          ...prev,
          isVerified: true,
          verifiedSuffix: maskedToken
        })
        : normalizeUser({
          ...DEFAULT_USER,
          isVerified: true,
          verifiedSuffix: maskedToken
        })
    );
  };

  const logoutUser = () => {
    setUser(null);
    setAuthNotice('');
  };

  const updateProfile = async ({ firstName, lastName, email, mobileNumber, homeHub, age, avatarUrl }) => {
    if (!user) throw new Error('Please sign in first.');
    const trimmedFirst = String(firstName || '').trim();
    const trimmedLast = String(lastName || '').trim();
    const nextEmail = email !== undefined ? (email ? String(email).trim().toLowerCase() : null) : (user.email || null);
    const nextMobile = mobileNumber !== undefined ? (mobileNumber ? String(mobileNumber).trim() : null) : (user.phone || null);
    const nextHomeHub = homeHub !== undefined ? String(homeHub).trim() : user.homeHub;
    const parsedAge =
      age === undefined
        ? (user.age !== '' && user.age !== null && user.age !== undefined ? Number(user.age) : null)
        : age === '' || age === null
          ? null
          : Number(age);
    const nextAge = Number.isInteger(parsedAge) && parsedAge >= 1 && parsedAge <= 120 ? parsedAge : null;
    const nextAvatarUrl = avatarUrl !== undefined ? String(avatarUrl).trim() : user.avatarUrl;

    if (identityApiBase && user.token && isUuid(user.id)) {
      const payload = {
        firstName: trimmedFirst,
        lastName: trimmedLast,
        email: nextEmail,
        mobileNumber: nextMobile
      };
      if (nextHomeHub) payload.homeHub = nextHomeHub;
      if (nextAge !== null) payload.age = nextAge;
      if (nextAvatarUrl && !nextAvatarUrl.startsWith('data:')) payload.avatarUrl = nextAvatarUrl;

      const data = await userApi.update(user.id, payload, user.token);
      const fullName = [data?.firstName ?? trimmedFirst, data?.lastName ?? trimmedLast]
        .filter(Boolean)
        .join(' ')
        .trim();
      const updated = normalizeUser({
        ...user,
        name: fullName || user.name,
        email: data?.email ?? nextEmail ?? '',
        phone: data?.mobileNumber ?? nextMobile ?? '',
        homeHub: data?.homeHub ?? nextHomeHub ?? '',
        age: data?.age ?? nextAge ?? '',
        avatarUrl: data?.avatarUrl ?? nextAvatarUrl ?? ''
      });
      setUser(updated);
      return updated;
    }

    const fullName = [trimmedFirst, trimmedLast].filter(Boolean).join(' ').trim();
    const updated = normalizeUser({
      ...user,
      name: fullName || user.name,
      email: nextEmail ?? '',
      phone: nextMobile ?? '',
      homeHub: nextHomeHub ?? '',
      age: nextAge ?? '',
      avatarUrl: nextAvatarUrl ?? ''
    });
    setUser(updated);
    return updated;
  };

  const verifyAndAttachContact = async ({ channel, target, otp }) => {
    if (!user) throw new Error('Please sign in first.');

    if (identityApiBase && user.token && isUuid(user.id)) {
      const data = await authApi.verifyContact({ channel, target, otp }, user.token);
      const updated = normalizeUser({
        ...user,
        email: data?.email ?? user.email,
        phone: data?.mobileNumber ?? user.phone
      });
      setUser(updated);
      return updated;
    }

    const updated = normalizeUser({
      ...user,
      ...(channel === 'EMAIL'
        ? { email: target.trim().toLowerCase() }
        : { phone: `+91 ${target.replace(/\D/g, '')}` })
    });
    setUser(updated);
    return updated;
  };

  const updateSocialProfile = ({ avatarUrl, bio, homeHub, interests }) => {
    if (!user) return null;
    const updated = normalizeUser({
      ...user,
      avatarUrl: avatarUrl !== undefined ? avatarUrl : user.avatarUrl,
      bio: bio !== undefined ? String(bio).slice(0, 200) : user.bio,
      homeHub: homeHub !== undefined ? homeHub : user.homeHub,
      interests: Array.isArray(interests) ? interests : user.interests
    });
    setUser(updated);
    return updated;
  };

  const deactivateAccount = async () => {
    if (!user) throw new Error('Please sign in first.');
    if (identityApiBase && user.token && isUuid(user.id)) {
      await userApi.deactivate(user.id, user.token);
    }
    setUser(null);
    setAuthNotice('Your account has been deactivated.');
  };

  const submitOrganizerOnboarding = async ({
    organizerName,
    description,
    city,
    logoUrl,
    instagramHandle,
    websiteUrl,
    bankAccount,
    document,
    documents
  }) => {
    if (!user) throw new Error('Please sign in first.');

    if (organizerApiBase && isUuid(user.id)) {
      const organizer = await organizerApi.create(
        {
          userId: user.id,
          organizerName: organizerName.trim(),
          description: description.trim(),
          city: city?.trim() || null,
          logoUrl: logoUrl?.trim() || null,
          instagramHandle: instagramHandle?.trim() || null,
          websiteUrl: websiteUrl?.trim() || null
        },
        user.token
      );

      const organizerId = organizer?.organizerId || organizer?.id;
      if (!organizerId) {
        throw new Error('Organizer created, but no organizerId was returned.');
      }

      if (bankAccount?.accountNumber) {
        await organizerApi.addBankAccount(
          {
            organizerId,
            accountHolderName: bankAccount.accountHolderName.trim(),
            accountNumber: bankAccount.accountNumber.trim(),
            ifsc: bankAccount.ifsc.trim().toUpperCase(),
            upiId: bankAccount.upiId?.trim() || null,
            isPrimary: true
          },
          user.token
        );
      }

      const docList = Array.isArray(documents)
        ? documents.filter((d) => d?.storageKey)
        : document?.storageKey
          ? [document]
          : [];

      for (const doc of docList) {
        await organizerApi.addDocument(
          {
            organizerId,
            documentType: doc.documentType,
            storageKey: doc.storageKey.trim()
          },
          user.token
        );
      }

      const promoted = normalizeUser({
        ...user,
        role: 'HOST',
        organizerId
      });
      setUser(promoted);
      return { organizer, user: promoted };
    }

    const promoted = normalizeUser({
      ...user,
      role: 'HOST',
      organizerId: user.organizerId || 'org-demo-1'
    });
    setUser(promoted);
    return { organizer: { organizerId: promoted.organizerId, organizerName }, user: promoted };
  };

  const fetchHostProfile = async () => {
    if (!user || !organizerApiBase || !isUuid(user.id)) return null;
    try {
      const host = await organizerApi.getByUserId(user.id, user.token);
      if (host?.organizerId && host.organizerId !== user.organizerId) {
        setUser((prev) => (prev ? normalizeUser({ ...prev, organizerId: host.organizerId }) : prev));
      }
      return host;
    } catch (err) {
      if (err?.status === 404) return null;
      throw err;
    }
  };

  const addPass = (passItem) => {
    setPasses((prev) => {
      if (
        prev.some(
          (p) =>
            (passItem.bookingId && p.bookingId === passItem.bookingId) ||
            (passItem.code && p.code === passItem.code)
        )
      ) {
        return prev;
      }
      return [passItem, ...prev];
    });
  };

  const removePass = (idOrCode) => {
    if (!idOrCode) return;
    setPasses((prev) =>
      prev.filter((p) => p.bookingId !== idOrCode && p.code !== idOrCode)
    );
  };

  const cancelPass = (idOrCode, refunded = false) => {
    if (!idOrCode) return;
    setPasses((prev) =>
      prev.map((p) =>
        p.bookingId === idOrCode || p.code === idOrCode
          ? {
              ...p,
              bookingStatus: 'CANCELLED',
              refundStatus: refunded ? 'REFUNDED' : p.refundStatus,
              cancelAt: new Date().toISOString(),
              isPast: true
            }
          : p
      )
    );
  };

  const toggleSavedExperience = (expId) => {
    if (!expId) return false;
    let nowSaved = false;
    setSavedExperienceIds((prev) => {
      if (prev.includes(expId)) {
        nowSaved = false;
        return prev.filter((id) => id !== expId);
      }
      nowSaved = true;
      return [expId, ...prev];
    });
    return nowSaved;
  };

  const mapBackendGuest = (g) => {
    const rawRel = g?.relationshipType || g?.relationship || '';
    const relationship = rawRel
      ? rawRel.charAt(0).toUpperCase() + rawRel.slice(1).toLowerCase()
      : '';
    return {
      id: g.savedGuestId || g.id,
      fullName: g.fullName || '',
      mobileNumber: g.mobileNumber?.startsWith('+91') ? g.mobileNumber : g.mobileNumber ? `+91 ${g.mobileNumber}` : '',
      email: g.email || '',
      age: g.age ?? '',
      relationship
    };
  };

  const remoteCircle = Boolean(identityApiBase && user?.token && isUuid(user?.id));
  const [circle, setCircle] = useState(null);
  const currentCircle = circle?.owner === user?.id ? circle : null;
  const savedGuests = remoteCircle ? currentCircle?.guests || [] : localGuests;
  const circleStatus = remoteCircle ? currentCircle?.status || 'loading' : 'local';
  const setSavedGuests = (change) => {
    if (!remoteCircle) return setLocalGuests(change);
    setCircle(prev => prev?.owner === user.id ? { ...prev, guests: change(prev.guests) } : prev);
  };

  useEffect(() => {
    if (!remoteCircle) {
      setCircle(null);
      return;
    }
    let cancelled = false;
    savedGuestApi.listByUser(user.id, user.token)
      .then(list => {
        if (!Array.isArray(list)) throw new Error('Unexpected guest list');
        if (!cancelled) setCircle({ owner: user.id, status: 'ready', guests: list.map(mapBackendGuest) });
      })
      .catch(() => {
        if (!cancelled) setCircle({ owner: user.id, status: 'error', guests: [] });
      });
    return () => { cancelled = true; };
  }, [user?.id, user?.token, remoteCircle]);

  const saveCircleGuest = async (guestInput) => {
    const cleanName = String(guestInput.fullName || '').trim();
    const cleanMobile = String(guestInput.mobileNumber || '').trim();
    const cleanEmail = String(guestInput.email || '').trim().toLowerCase();
    const cleanAge =
      guestInput.age !== '' && guestInput.age !== null && guestInput.age !== undefined
        ? Number(guestInput.age)
        : null;
    const cleanRelationship = String(guestInput.relationship || '').trim();

    if (identityApiBase && user?.token && isUuid(user?.id)) {
      const payload = {
        fullName: cleanName,
        mobileNumber: cleanMobile,
        email: cleanEmail || null,
        age: Number.isInteger(cleanAge) && cleanAge >= 1 && cleanAge <= 120 ? cleanAge : null,
        relationshipType: cleanRelationship ? cleanRelationship.toUpperCase() : null
      };
      const isExisting = isUuid(guestInput.id);
      const data = isExisting
        ? await savedGuestApi.update(user.id, guestInput.id, payload, user.token)
        : await savedGuestApi.create(user.id, payload, user.token);
      const mapped = mapBackendGuest(data);
      setSavedGuests((prev) =>
        isExisting ? prev.map((g) => (g.id === mapped.id ? mapped : g)) : [mapped, ...prev]
      );
      return mapped;
    }

    const cleanGuest = {
      id: guestInput.id || `guest-${Date.now()}`,
      fullName: cleanName,
      mobileNumber: cleanMobile,
      email: cleanEmail,
      age: Number.isInteger(cleanAge) && cleanAge >= 1 && cleanAge <= 120 ? cleanAge : null,
      relationship: cleanRelationship
    };
    setSavedGuests((prev) => {
      const exists = prev.some((g) => g.id === cleanGuest.id);
      if (exists) {
        return prev.map((g) => (g.id === cleanGuest.id ? cleanGuest : g));
      }
      return [cleanGuest, ...prev];
    });
    return cleanGuest;
  };

  const removeCircleGuest = async (guestId) => {
    if (identityApiBase && user?.token && isUuid(user?.id) && isUuid(guestId)) {
      await savedGuestApi.remove(user.id, guestId, user.token);
    }
    setSavedGuests((prev) => prev.filter((g) => g.id !== guestId));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        passes,
        savedExperienceIds,
        savedGuests,
        circleStatus,
        authNotice,
        setAuthNotice,
        authenticateWithBackend,
        sendOtp,
        verifyOtp,
        authenticateWithGoogle,
        loginAsDemo,
        switchRole,
        verifyIdentity,
        logoutUser,
        updateProfile,
        verifyAndAttachContact,
        updateSocialProfile,
        deactivateAccount,
        submitOrganizerOnboarding,
        fetchHostProfile,
        addPass,
        removePass,
        cancelPass,
        toggleSavedExperience,
        saveCircleGuest,
        removeCircleGuest
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
};
