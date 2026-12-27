import React, { useState, useEffect, useRef } from 'react';
import { Search, SlidersHorizontal, X, Map, List, Bookmark, BookmarkPlus, Trash2 } from 'lucide-react';
import api from '../services/api.js';
import useDebounce from '../hooks/useDebounce.js';
import { getSavedSearches, saveSearchPreset, deleteSavedSearch } from '../utils/localLists.js';

export const FilterBar = ({ filters, onChange, onClearAll, totalCount, onToggleMap, mapVisible }) => {
  const [searchInput, setSearchInput] = useState(filters.q || filters.city || '');
  const debouncedSearch = useDebounce(searchInput, 450);
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [savedOpen, setSavedOpen] = useState(false);
  const [savedSearches, setSavedSearches] = useState(() => getSavedSearches());
  const [savedFeedback, setSavedFeedback] = useState('');
  const hasTypedRef = useRef(false);
  const searchColRef = useRef(null);
  const savedMenuRef = useRef(null);

  const hasActiveFilters = Boolean(
    filters.q ||
      filters.city ||
      filters.type ||
      filters.minRent ||
      filters.maxRent ||
      filters.bedrooms ||
      filters.furnishing ||
      filters.amenities ||
      filters.bbox
  );

  const handleSaveSearch = () => {
    const next = saveSearchPreset(filters);
    setSavedSearches(next);
    setSavedFeedback('Saved!');
    setTimeout(() => setSavedFeedback(''), 1800);
  };

  const handleApplySaved = (queryString) => {
    const parsed = new URLSearchParams(queryString);
    const nextFilters = {
      q: '',
      city: '',
      type: '',
      minRent: '',
      maxRent: '',
      bedrooms: '',
      furnishing: '',
      amenities: '',
      bbox: '',
      sort: 'newest',
      page: 1
    };
    parsed.forEach((val, key) => {
      nextFilters[key] = val;
    });
    hasTypedRef.current = false;
    setSearchInput(nextFilters.q || nextFilters.city || '');
    setSavedOpen(false);
    onChange(nextFilters);
  };

  const handleDeleteSaved = (e, id) => {
    e.stopPropagation();
    setSavedSearches(deleteSavedSearch(id));
  };

  useEffect(() => {
    if (!hasTypedRef.current) {
      setSearchInput(filters.q || filters.city || '');
    }
  }, [filters.q, filters.city]);

  useEffect(() => {
    if (hasTypedRef.current && debouncedSearch !== (filters.q || '')) {
      hasTypedRef.current = false;
      onChange({ q: debouncedSearch, city: '', page: 1 });
    }
  }, [debouncedSearch]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchColRef.current && !searchColRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
      if (savedMenuRef.current && !savedMenuRef.current.contains(e.target)) {
        setSavedOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (searchInput.trim().length >= 2) {
      api
        .get(`/geocode?q=${encodeURIComponent(searchInput.trim())}`)
        .then((res) => {
          if (res.data?.success) {
            setSuggestions(res.data.data);
          }
        })
        .catch(() => setSuggestions([]));
    } else {
      setSuggestions([]);
    }
  }, [searchInput]);

  const selectSuggestion = (sug) => {
    hasTypedRef.current = false;
    setSearchInput(sug.city || sug.displayName);
    setShowSuggestions(false);
    onChange({ city: sug.city, q: '', bbox: '', page: 1 });
  };

  const propertyTypes = [
    { value: '', label: 'Type: Any' },
    { value: 'apartment', label: 'Apartment' },
    { value: 'house', label: 'House' },
    { value: 'studio', label: 'Studio' },
    { value: 'room', label: 'Room' },
    { value: 'flat', label: 'Flat' }
  ];

  const priceRangeOptions = [
    { value: '', label: 'Budget: Any' },
    { value: '0-15000', label: 'Under ₹15k' },
    { value: '15000-30000', label: '₹15k – ₹30k' },
    { value: '30000-50000', label: '₹30k – ₹50k' },
    { value: '50000-999999', label: '₹50k+' }
  ];

  const bedroomOptions = [
    { value: '', label: 'Beds: Any' },
    { value: '1', label: '1 BHK' },
    { value: '2', label: '2 BHK' },
    { value: '3', label: '3 BHK' },
    { value: '4', label: '4+ BHK' }
  ];

  const sortOptions = [
    { value: 'newest', label: 'Newest' },
    { value: 'rent_asc', label: 'Rent: Low–High' },
    { value: 'rent_desc', label: 'Rent: High–Low' }
  ];

  const quickFilterPills = [
    { id: 'furnished', label: 'Furnished', key: 'furnishing', value: 'furnished' },
    { id: 'parking', label: 'Parking', key: 'amenity', value: 'parking' },
    { id: 'pet_friendly', label: 'Pet Friendly', key: 'amenity', value: 'pet friendly' },
    { id: 'gym', label: 'Gym', key: 'amenity', value: 'gym' },
    { id: 'ac', label: 'AC', key: 'amenity', value: 'air conditioning' }
  ];

  const handlePriceSelect = (val) => {
    if (!val) {
      onChange({ minRent: '', maxRent: '', page: 1 });
    } else {
      const [min, max] = val.split('-');
      onChange({ minRent: min, maxRent: max, page: 1 });
    }
  };

  const currentPriceRangeValue = () => {
    if (!filters.minRent && !filters.maxRent) return '';
    if (filters.maxRent === '15000') return '0-15000';
    if (filters.minRent === '15000' && filters.maxRent === '30000') return '15000-30000';
    if (filters.minRent === '30000' && filters.maxRent === '50000') return '30000-50000';
    if (filters.minRent === '50000') return '50000-999999';
    return '';
  };

  return (
    <div className="filter-bar-liquid glass">
      {/* Row 1: Search chip + Primary filter chips + Map toggle */}
      <div className="filter-chips-row">
        <div className="filter-chip-search" ref={searchColRef}>
          <Search size={15} className="filter-search-icon" aria-hidden="true" />
          <input
            type="text"
            placeholder="Search city or locality..."
            value={searchInput}
            onChange={(e) => {
              hasTypedRef.current = true;
              setSearchInput(e.target.value);
              setShowSuggestions(true);
            }}
            onFocus={() => setShowSuggestions(true)}
            className="filter-search-input"
            id="property-search-input"
          />
          {searchInput && (
            <button
              type="button"
              className="clear-search-btn"
              onClick={() => {
                hasTypedRef.current = false;
                setSearchInput('');
                onChange({ q: '', city: '', page: 1 });
              }}
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}

          {showSuggestions && suggestions.length > 0 && (
            <div className="suggestions-dropdown glass-strong">
              {suggestions.map((sug, idx) => (
                <button
                  key={idx}
                  type="button"
                  className="suggestion-item"
                  onClick={() => selectSuggestion(sug)}
                >
                  <span className="suggestion-name">{sug.displayName}</span>
                  <span className="suggestion-city">{sug.city}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <select
          id="filter-property-type"
          name="propertyType"
          value={filters.type || ''}
          onChange={(e) => onChange({ type: e.target.value, page: 1 })}
          className={`filter-chip-select ${filters.type ? 'active' : ''}`}
          aria-label="Property Type"
        >
          {propertyTypes.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <select
          id="filter-price-range"
          name="priceRange"
          value={currentPriceRangeValue()}
          onChange={(e) => handlePriceSelect(e.target.value)}
          className={`filter-chip-select ${currentPriceRangeValue() ? 'active' : ''}`}
          aria-label="Price Range"
        >
          {priceRangeOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <select
          id="filter-bedrooms"
          name="bedrooms"
          value={filters.bedrooms || ''}
          onChange={(e) => onChange({ bedrooms: e.target.value, page: 1 })}
          className={`filter-chip-select ${filters.bedrooms ? 'active' : ''}`}
          aria-label="Bedrooms"
        >
          {bedroomOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <select
          id="filter-sort"
          name="sort"
          value={filters.sort || 'newest'}
          onChange={(e) => onChange({ sort: e.target.value, page: 1 })}
          className="filter-chip-select"
          aria-label="Sort by"
        >
          {sortOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <button
          type="button"
          className={`filter-chip-btn ${filtersOpen ? 'active' : ''}`}
          onClick={() => setFiltersOpen((prev) => !prev)}
          aria-expanded={filtersOpen}
        >
          <SlidersHorizontal size={14} />
          <span>Amenities</span>
        </button>

        <div className="saved-search-menu-wrap" ref={savedMenuRef}>
          <button
            type="button"
            className={`filter-chip-btn ${savedOpen ? 'active' : ''}`}
            onClick={() => setSavedOpen((prev) => !prev)}
            aria-expanded={savedOpen}
            aria-label="Saved searches"
          >
            <Bookmark size={14} />
            <span>Saved{savedSearches.length > 0 ? ` (${savedSearches.length})` : ''}</span>
          </button>

          {savedOpen && (
            <div className="saved-search-popover glass-strong" role="region" aria-label="Saved searches list">
              <div className="saved-popover-header">
                <span className="saved-popover-title">Saved Searches</span>
                <button
                  type="button"
                  className="saved-save-btn"
                  onClick={handleSaveSearch}
                  disabled={!hasActiveFilters}
                  title={hasActiveFilters ? 'Save current filters' : 'Apply a filter first'}
                >
                  <BookmarkPlus size={13} />
                  <span>{savedFeedback || 'Save current'}</span>
                </button>
              </div>

              {savedSearches.length === 0 ? (
                <p className="saved-empty-text">
                  Apply filters and click "Save current" to reopen your favorite searches in one click.
                </p>
              ) : (
                <div className="saved-search-list">
                  {savedSearches.map((item) => (
                    <div key={item.id} className="saved-search-row">
                      <button
                        type="button"
                        className="saved-search-apply"
                        onClick={() => handleApplySaved(item.queryString)}
                      >
                        {item.label}
                      </button>
                      <button
                        type="button"
                        className="saved-search-delete"
                        onClick={(e) => handleDeleteSaved(e, item.id)}
                        aria-label={`Delete saved search ${item.label}`}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {onToggleMap && (
          <div className="map-list-toggle-pill desktop-map-toggle">
            <button
              type="button"
              className={`view-toggle-item ${mapVisible ? 'active' : ''}`}
              onClick={() => onToggleMap(true)}
              aria-label="Show Map"
            >
              <Map size={14} /> Map
            </button>
            <button
              type="button"
              className={`view-toggle-item ${!mapVisible ? 'active' : ''}`}
              onClick={() => onToggleMap(false)}
              aria-label="Show List Only"
            >
              <List size={14} /> List
            </button>
          </div>
        )}
      </div>

      {/* Row 2: Quick Amenity Chips + Count + Clear all */}
      {filtersOpen && (
        <div className="filter-pills-row">
          <div className="filter-pills-list">
            {quickFilterPills.map((pill) => {
              const activeAmenities = (filters.amenities || '')
                .split(',')
                .map((a) => a.trim())
                .filter(Boolean);

              const isActive =
                pill.key === 'furnishing'
                  ? filters.furnishing === pill.value
                  : activeAmenities.includes(pill.value);

              return (
                <button
                  key={pill.id}
                  type="button"
                  className={`quick-pill-btn ${isActive ? 'active' : ''}`}
                  onClick={() => {
                    if (pill.key === 'furnishing') {
                      onChange({ furnishing: isActive ? '' : pill.value, page: 1 });
                    } else if (pill.key === 'amenity') {
                      const nextAmenities = isActive
                        ? activeAmenities.filter((a) => a !== pill.value)
                        : [...activeAmenities, pill.value];
                      onChange({ amenities: nextAmenities.join(','), page: 1 });
                    }
                  }}
                >
                  {pill.label}
                </button>
              );
            })}

            <button
              type="button"
              className="quick-pill-btn clear-all-pill"
              onClick={() => {
                hasTypedRef.current = false;
                setSearchInput('');
                onClearAll();
              }}
            >
              Clear all
            </button>
          </div>

          <span className="filter-count-chip tabular">
            <strong>{totalCount ?? 0}</strong> found
          </span>
        </div>
      )}
    </div>
  );
};

export default FilterBar;
