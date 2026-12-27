const SAVED_SEARCHES_KEY = 'rentogo_saved_searches';
const RECENTLY_VIEWED_KEY = 'rentogo_recently_viewed';
const MAX_SAVED_SEARCHES = 8;
const MAX_RECENTLY_VIEWED = 8;

const readJson = (key, fallback = []) => {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
};

const writeJson = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
};

// ---------------- SAVED SEARCHES ----------------
export const getSavedSearches = () => {
  return readJson(SAVED_SEARCHES_KEY, []).filter((item) => item && item.id && item.queryString);
};

export const buildSearchLabel = (filters = {}) => {
  const parts = [];
  if (filters.city) parts.push(filters.city);
  else if (filters.q) parts.push(`"${filters.q}"`);
  if (filters.bedrooms) parts.push(`${filters.bedrooms} BHK`);
  if (filters.type) parts.push(filters.type.charAt(0).toUpperCase() + filters.type.slice(1));
  if (filters.minRent && filters.maxRent) {
    parts.push(`₹${Math.round(filters.minRent / 1000)}k–₹${Math.round(filters.maxRent / 1000)}k`);
  } else if (filters.maxRent) {
    parts.push(`Under ₹${Math.round(filters.maxRent / 1000)}k`);
  } else if (filters.minRent) {
    parts.push(`₹${Math.round(filters.minRent / 1000)}k+`);
  }
  if (filters.furnishing) parts.push(filters.furnishing);
  if (filters.amenities) {
    const count = filters.amenities.split(',').filter(Boolean).length;
    if (count > 0) parts.push(`${count} amenit${count === 1 ? 'y' : 'ies'}`);
  }
  return parts.length > 0 ? parts.join(' · ') : 'All Maharashtra Rentals';
};

export const saveSearchPreset = (filters = {}) => {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([k, v]) => {
    if (k !== 'page' && v !== undefined && v !== null && v !== '') {
      params.set(k, String(v));
    }
  });
  const queryString = params.toString();
  if (!queryString) return getSavedSearches();

  const existing = getSavedSearches();
  const deduped = existing.filter((s) => s.queryString !== queryString);
  const newItem = {
    id: `ss_${Date.now()}`,
    label: buildSearchLabel(filters),
    queryString,
    createdAt: new Date().toISOString()
  };
  const next = [newItem, ...deduped].slice(0, MAX_SAVED_SEARCHES);
  writeJson(SAVED_SEARCHES_KEY, next);
  return next;
};

export const deleteSavedSearch = (id) => {
  const next = getSavedSearches().filter((s) => s.id !== id);
  writeJson(SAVED_SEARCHES_KEY, next);
  return next;
};

// ---------------- RECENTLY VIEWED ----------------
export const getRecentlyViewed = (excludeId = null) => {
  return readJson(RECENTLY_VIEWED_KEY, []).filter(
    (item) => item && item._id && (!excludeId || item._id !== excludeId)
  );
};

export const addRecentlyViewed = (property) => {
  if (!property || !property._id || String(property._id).startsWith('ref-')) return;
  const safe = {
    _id: property._id,
    title: property.title,
    rent: property.rent,
    city: property.city,
    locality: property.locality,
    bedrooms: property.bedrooms,
    bathrooms: property.bathrooms,
    area: property.area,
    areaUnit: property.areaUnit || 'sqft',
    propertyType: property.propertyType,
    furnishing: property.furnishing,
    verification: property.verification,
    status: property.status,
    images: Array.isArray(property.images) && property.images.length > 0 ? [property.images[0]] : [],
    viewedAt: new Date().toISOString()
  };

  const deduped = readJson(RECENTLY_VIEWED_KEY, []).filter((p) => p && p._id !== property._id);
  const next = [safe, ...deduped].slice(0, MAX_RECENTLY_VIEWED);
  writeJson(RECENTLY_VIEWED_KEY, next);
};
