import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { api } from '../api.js';
import { useDsaMode } from '../settings.js';
import { RestaurantCard, RestaurantModal, useRestaurants } from '../components/storefront.jsx';
import { EmptyState, ErrorBanner, LoadingState, PageHeader, formatRs } from '../components/ui.jsx';

const SORT_ALGORITHMS = ['quick', 'merge', 'heap', 'bubble', 'selection', 'insertion', 'shell', 'counting', 'radix'];

const SORT_OPTIONS = [
  ['rating', 'Highest Rated'],
  ['delivery', 'Fastest Delivery'],
  ['name', 'Name A–Z'],
  ['featured', 'Featured First'],
];

export default function Restaurants() {
  const dsaMode = useDsaMode();
  const [searchParams] = useSearchParams();
  const [algorithm, setAlgorithm] = useState('quick');
  const { restaurants, sortInfo, error, setError, loading, reload } = useRestaurants(algorithm);
  const [category, setCategory] = useState(searchParams.get('category') || 'All');
  const [keyword, setKeyword] = useState(searchParams.get('keyword') || '');
  const [sortBy, setSortBy] = useState('rating');
  const [searchResult, setSearchResult] = useState(null);
  const [openRestaurant, setOpenRestaurant] = useState(null);

  useEffect(() => {
    const paramCategory = searchParams.get('category');
    const paramKeyword = searchParams.get('keyword');
    if (paramCategory) setCategory(paramCategory);
    if (paramKeyword) {
      setKeyword(paramKeyword);
      api.searchItem(paramKeyword).then(setSearchResult).catch(() => setSearchResult(null));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const categories = useMemo(() => {
    const set = new Set(['All']);
    restaurants.forEach((restaurant) => {
      if (restaurant.category) set.add(restaurant.category);
      (restaurant.menu || []).forEach((item) => {
        if (item.category) set.add(item.category);
      });
    });
    return [...set];
  }, [restaurants]);

  const visibleRestaurants = useMemo(() => {
    let list = restaurants;
    if (category !== 'All') {
      list = list.filter(
        (restaurant) =>
          restaurant.category === category ||
          (restaurant.menu || []).some((item) => item.category === category),
      );
    }
    const needle = keyword.trim().toLowerCase();
    if (needle) {
      list = list.filter(
        (restaurant) =>
          restaurant.name?.toLowerCase().includes(needle) ||
          restaurant.category?.toLowerCase().includes(needle) ||
          (restaurant.menu || []).some((item) => item.name?.toLowerCase().includes(needle)),
      );
    }
    const sorted = [...list];
    if (sortBy === 'rating') sorted.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    else if (sortBy === 'delivery') sorted.sort((a, b) => (a.delivery_minutes || 999) - (b.delivery_minutes || 999));
    else if (sortBy === 'name') sorted.sort((a, b) => String(a.name).localeCompare(String(b.name)));
    else if (sortBy === 'featured') sorted.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
    return sorted;
  }, [restaurants, category, keyword, sortBy]);

  async function runSearch(event) {
    event.preventDefault();
    setError('');
    setSearchResult(null);
    if (!keyword.trim()) return;
    try {
      setSearchResult(await api.searchItem(keyword.trim()));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Our restaurants"
        title="Restaurants"
        subtitle="Restaurant choose karo, Menu Dekho dabao — khana cart mein daal kar checkout karo."
      />

      <ErrorBanner message={error} />

      <div className="card space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <form onSubmit={runSearch} className="flex min-w-64 flex-1 gap-2">
            <input
              className="input"
              placeholder="Food item ya restaurant dhoondho, maslan biryani"
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
            />
            <button type="submit" className="btn-ghost">
              <Search size={16} /> Search
            </button>
          </form>
          <label className="flex items-center gap-2 text-sm text-neutral-600">
            Sort
            <select className="input w-auto" value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
              {SORT_OPTIONS.map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>
          {dsaMode ? (
            <label className="flex items-center gap-2 text-sm text-neutral-600">
              Rating sort (DSA)
              <select
                className="input w-auto"
                value={algorithm}
                onChange={async (event) => {
                  setAlgorithm(event.target.value);
                  try {
                    await reload(event.target.value);
                  } catch (err) {
                    setError(err.message);
                  }
                }}
              >
                {SORT_ALGORITHMS.map((algo) => (
                  <option key={algo} value={algo}>{algo}</option>
                ))}
              </select>
            </label>
          ) : null}
        </div>

        {dsaMode && sortInfo?.dsa_used ? (
          <p className="text-xs text-red-700">
            {sortInfo.dsa_used} · Comparisons {sortInfo.comparisons} · Swaps {sortInfo.swaps}
          </p>
        ) : null}

        {searchResult?.item ? (
          <div className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-900">
            {dsaMode && searchResult.dsa_used ? `${searchResult.dsa_used} (${searchResult.steps} steps): ` : 'Mil gaya: '}
            <strong>{searchResult.item.name}</strong> {formatRs(searchResult.item.price)} — {searchResult.restaurant}
          </div>
        ) : null}

        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={category === cat ? 'btn-primary px-3 py-1.5' : 'btn-ghost px-3 py-1.5'}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingState label="Restaurants load ho rahe hain..." />
      ) : visibleRestaurants.length ? (
        <section className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {visibleRestaurants.map((restaurant) => (
            <RestaurantCard
              key={restaurant.restaurant_id ?? restaurant.id ?? restaurant.name}
              restaurant={restaurant}
              onOpen={setOpenRestaurant}
            />
          ))}
        </section>
      ) : (
        <EmptyState title="Restaurants nahi mile" hint="Backend chal raha hai? Category ya search badal kar dekho." />
      )}

      <RestaurantModal restaurant={openRestaurant} onClose={() => setOpenRestaurant(null)} />
    </div>
  );
}
