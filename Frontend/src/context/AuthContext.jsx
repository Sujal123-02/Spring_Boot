import React, { createContext, useContext, useState, useEffect } from 'react';

const AUTH_STORAGE_KEY = 'weekend_auth_user';
const PASSES_STORAGE_KEY = 'weekend_user_passes';
const SAVED_EXPS_STORAGE_KEY = 'weekend_saved_experiences';

const buildInitials = (name = '') => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PD';
  return parts.map((p) => p[0]).join('').slice(0, 2).toUpperCase();
};

const normalizeUser = (rawUser) => {
  if (!rawUser) return null;
  const role = rawUser.role === 'HOST' || rawUser.role === 'ORGANIZER' ? 'HOST' : 'USER';
  const name = rawUser.name || (role === 'HOST' ? 'Parth Deshmukh' : 'Parth Deshmukh');
  return {
    id: rawUser.id || (role === 'HOST' ? 'host-1' : 'user-101'),
    name,
    email: rawUser.email || 'deshmukhparth080@gmail.com',
    phone: rawUser.phone || '+91 98221 44021',
    role,
    isVerified: Boolean(rawUser.isVerified),
    verifiedSuffix: rawUser.verifiedSuffix || null,
    token: rawUser.token || null,
    avatarInitials: rawUser.avatarInitials || buildInitials(name)
  };
};

const DEFAULT_USER = normalizeUser({
  id: 'user-101',
  name: 'Parth Deshmukh',
  email: 'deshmukhparth080@gmail.com',
  phone: '+91 98221 44021',
  role: 'USER'
});

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    if (typeof window === 'undefined') return DEFAULT_USER;
    try {
      const saved = window.localStorage.getItem(AUTH_STORAGE_KEY);
      if (saved === 'null') return null;
      if (saved) return normalizeUser(JSON.parse(saved));
    } catch {
      // ignore storage errors
    }
    return DEFAULT_USER;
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

    const localUser = normalizeUser({
      id: role === 'HOST' ? 'host-1' : 'user-101',
      name: fallbackName,
      email: email?.trim() || 'deshmukhparth080@gmail.com',
      phone: '+91 98221 44021',
      role
    });
    setUser(localUser);
    setAuthNotice('');
    return localUser;
  };

  const loginAsDemo = (role) => {
    const normalizedRole = role === 'HOST' ? 'HOST' : 'USER';
    const demoUser = normalizeUser({
      id: normalizedRole === 'HOST' ? 'host-1' : 'user-101',
      name: 'Parth Deshmukh',
      email: normalizedRole === 'HOST' ? 'host@weekend.club' : 'deshmukhparth080@gmail.com',
      phone: '+91 98221 44021',
      role: normalizedRole
    });
    setUser(demoUser);
    setAuthNotice('');
    return demoUser;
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

  return (
    <AuthContext.Provider
      value={{
        user,
        passes,
        savedExperienceIds,
        authNotice,
        setAuthNotice,
        authenticateWithBackend,
        loginAsDemo,
        switchRole,
        verifyIdentity,
        logoutUser,
        addPass,
        removePass,
        toggleSavedExperience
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
