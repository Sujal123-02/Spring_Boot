import React, { createContext, useContext, useState, useEffect } from 'react';

const WISHLIST_STORAGE_KEY = 'weekend_wishlist';

const WishlistContext = createContext(null);

export const WishlistProvider = ({ children }) => {
  const [wishlistIds, setWishlistIds] = useState(() => {
    if (typeof window === 'undefined') return ['exp-1', 'exp-bg'];
    try {
      const saved = window.localStorage.getItem(WISHLIST_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore storage errors
    }
    return ['exp-1', 'exp-bg'];
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // ignore storage errors
    }
  }, [wishlistIds]);

  const isWishlisted = (expId) => Boolean(expId && wishlistIds.includes(expId));

  const toggleWishlist = (expId) => {
    if (!expId) return false;
    const currentlySaved = wishlistIds.includes(expId);
    const nextSaved = !currentlySaved;
    setWishlistIds((prev) =>
      currentlySaved ? prev.filter((id) => id !== expId) : [expId, ...prev]
    );
    return nextSaved;
  };

  return (
    <WishlistContext.Provider
      value={{
        wishlistIds,
        isWishlisted,
        toggleWishlist
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => {
  const ctx = useContext(WishlistContext);
  if (!ctx) {
    throw new Error('useWishlist must be used inside a WishlistProvider');
  }
  return ctx;
};
