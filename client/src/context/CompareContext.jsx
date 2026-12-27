import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const CompareContext = createContext();
const STORAGE_KEY = 'rentogo_compare_list';
const MAX_COMPARE = 3;

const sanitizeForCompare = (property) => {
  if (!property || !property._id) return null;
  return {
    _id: property._id,
    title: property.title || 'Rental Listing',
    rent: Number(property.rent) || 0,
    city: property.city || '',
    locality: property.locality || '',
    propertyType: property.propertyType || '',
    furnishing: property.furnishing || '',
    bedrooms: property.bedrooms ?? null,
    bathrooms: property.bathrooms ?? null,
    area: property.area ?? null,
    areaUnit: property.areaUnit || 'sqft',
    verification: property.verification || 'unverified',
    status: property.status || 'approved',
    source: property.source || 'owner_submitted',
    images: Array.isArray(property.images) && property.images.length > 0 ? [property.images[0]] : []
  };
};

export const CompareProvider = ({ children }) => {
  const [compareItems, setCompareItems] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      return Array.isArray(saved) ? saved.slice(0, MAX_COMPARE).filter((p) => p && p._id) : [];
    } catch {
      return [];
    }
  });
  const [limitNotice, setLimitNotice] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(compareItems));
    } catch {
      // Ignore storage quota errors
    }
  }, [compareItems]);

  const showLimitNotice = useCallback((msg) => {
    setLimitNotice(msg);
    setTimeout(() => setLimitNotice(''), 2600);
  }, []);

  const isInCompare = useCallback(
    (propertyId) => compareItems.some((item) => item._id === propertyId),
    [compareItems]
  );

  const toggleCompare = useCallback(
    (property) => {
      if (!property || !property._id) return { ok: false };
      let result = { ok: true, action: 'added' };

      setCompareItems((prev) => {
        if (prev.some((item) => item._id === property._id)) {
          result = { ok: true, action: 'removed' };
          return prev.filter((item) => item._id !== property._id);
        }
        if (prev.length >= MAX_COMPARE) {
          result = { ok: false, reason: 'limit' };
          showLimitNotice(`You can compare up to ${MAX_COMPARE} properties at a time.`);
          return prev;
        }
        const safe = sanitizeForCompare(property);
        return safe ? [...prev, safe] : prev;
      });

      return result;
    },
    [showLimitNotice]
  );

  const removeFromCompare = useCallback((propertyId) => {
    setCompareItems((prev) => prev.filter((item) => item._id !== propertyId));
  }, []);

  const clearCompare = useCallback(() => {
    setCompareItems([]);
  }, []);

  return (
    <CompareContext.Provider
      value={{
        compareItems,
        compareCount: compareItems.length,
        maxCompare: MAX_COMPARE,
        limitNotice,
        isInCompare,
        toggleCompare,
        removeFromCompare,
        clearCompare
      }}
    >
      {children}
    </CompareContext.Provider>
  );
};

export const useCompare = () => {
  const ctx = useContext(CompareContext);
  if (!ctx) throw new Error('useCompare must be used within a CompareProvider');
  return ctx;
};
