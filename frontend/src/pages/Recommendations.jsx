import React, { useCallback, useEffect, useState } from 'react';
import { Sparkles, TrendingUp } from 'lucide-react';
import { api } from '../api.js';
import { FoodItemCard, RestaurantCard, RestaurantModal } from '../components/storefront.jsx';
import { EmptyState, ErrorBanner, LoadingState, PageHeader } from '../components/ui.jsx';

const CATEGORIES = ['All', 'Fast Food', 'Pizza', 'Burgers', 'Traditional', 'Chinese', 'Desserts', 'Drinks', 'Healthy'];

const SORT_OPTIONS = [
  ['highest_rated', 'Highest Rated'],
  ['lowest_price', 'Lowest Price'],
  ['most_popular', 'Most Popular'],
  ['fastest_delivery', 'Fastest Delivery'],
];

// Backend sections: restaurant wale aur food-item wale alag alag render hote hain.
const SECTIONS = [
  ['recommended_restaurants', 'Recommended Restaurants', 'restaurant'],
  ['recommended_items', 'Recommended For You', 'item'],
  ['popular_near_you', 'Popular Near You', 'restaurant'],
  ['trending_restaurants', 'Trending Restaurants', 'restaurant'],
  ['most_ordered_food', 'Most Ordered Food', 'item'],
  ['best_rated', 'Best Rated', 'item'],
  ['budget_friendly', 'Budget Friendly', 'item'],
  ['special_offers', 'Special Offers', 'item'],
  ['recently_viewed', 'Recently Viewed', 'restaurant'],
  ['featured_restaurants', 'Featured Restaurants', 'restaurant'],
  ['featured_items', 'Featured Items', 'item'],
];

// Sort client par bhi apply hota hai taake dropdown hamesha asar kare,
// backend jo order bheje us ke upar.
function sortItems(items, sort) {
  const list = [...(items || [])];
  if (sort === 'highest_rated') list.sort((a, b) => (b.rating || 0) - (a.rating || 0));
  else if (sort === 'lowest_price') list.sort((a, b) => (a.price ?? 1e9) - (b.price ?? 1e9));
  else if (sort === 'most_popular') list.sort((a, b) => (b.order_count || 0) - (a.order_count || 0));
  else if (sort === 'fastest_delivery') list.sort((a, b) => (a.delivery_minutes || 999) - (b.delivery_minutes || 999));
  return list;
}

function sortRestaurants(restaurants, sort) {
  const list = [...(restaurants || [])];
  if (sort === 'highest_rated') list.sort((a, b) => (b.rating || 0) - (a.rating || 0));
  else if (sort === 'fastest_delivery') list.sort((a, b) => (a.delivery_minutes || 999) - (b.delivery_minutes || 999));
  else if (sort === 'most_popular') list.sort((a, b) => (b.order_count || b.orders || 0) - (a.order_count || a.orders || 0));
  return list;
}

export default function Recommendations() {
  const [category, setCategory] = useState('All');
  const [sort, setSort] = useState('highest_rated');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [openRestaurant, setOpenRestaurant] = useState(null);

  const load = useCallback(async (nextCategory, nextSort) => {
    setLoading(true);
    setError('');
    try {
      const result = await api.recommendations({
        category: nextCategory === 'All' ? undefined : nextCategory,
        sort: nextSort,
      });
      setData(result);
    } catch (err) {
      setError(err.message);
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(category, sort);
  }, [load, category, sort]);

  const hasAnySection = data && SECTIONS.some(([key]) => (data[key] || []).length);

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="For you"
        title="Recommendations"
        subtitle="Tumhare taste, orders aur qareebi popular khano ki bunyaad par picks."
      />

      {data ? (
        <div
          className={`flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm ${
            data.personalized
              ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
              : 'border-amber-300 bg-amber-50 text-amber-900'
          }`}
        >
          {data.personalized ? <Sparkles size={18} className="mt-0.5 shrink-0" /> : <TrendingUp size={18} className="mt-0.5 shrink-0" />}
          <div>
            <p className="font-bold">
              {data.personalized ? 'Ye picks tumhare liye personalized hain' : 'Abhi popular picks dikh rahe hain'}
            </p>
            <p className="mt-0.5">
              {typeof data.basis === 'string' && data.basis
                ? data.basis
                : data.personalized
                  ? 'Tumhare pichle orders aur dekhe gaye restaurants ki bunyaad par.'
                  : 'Pehla order karo, phir recommendations tumhare taste ke hisaab se banti jayengi.'}
            </p>
          </div>
        </div>
      ) : null}

      <div className="card flex flex-wrap items-center gap-3">
        <div className="flex flex-1 flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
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
        <label className="flex items-center gap-2 text-sm text-neutral-600">
          Sort
          <select className="input w-auto" value={sort} onChange={(event) => setSort(event.target.value)}>
            {SORT_OPTIONS.map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
      </div>

      <ErrorBanner message={error} />

      {loading ? (
        <LoadingState label="Recommendations load ho rahi hain..." />
      ) : hasAnySection ? (
        SECTIONS.map(([key, title, kind]) => {
          const entries = data[key] || [];
          if (!entries.length) return null;
          const sorted = kind === 'item' ? sortItems(entries, sort) : sortRestaurants(entries, sort);
          return (
            <section key={key}>
              <h3 className="section-title">{title}</h3>
              <div className="mt-5 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
                {sorted.map((entry) =>
                  kind === 'item' ? (
                    <FoodItemCard
                      key={`${key}-${entry.restaurant_id}-${entry.item_id ?? entry.id ?? entry.name}`}
                      item={entry}
                      onViewRestaurant={setOpenRestaurant}
                    />
                  ) : (
                    <RestaurantCard
                      key={`${key}-${entry.restaurant_id ?? entry.id ?? entry.name}`}
                      restaurant={entry}
                      onOpen={setOpenRestaurant}
                    />
                  ),
                )}
              </div>
            </section>
          );
        })
      ) : (
        <EmptyState
          title="Abhi recommendations nahi milein"
          hint="Backend chal raha hai? Category badal kar dekho, ya pehle ek order karo."
        />
      )}

      <RestaurantModal restaurant={openRestaurant} onClose={() => setOpenRestaurant(null)} />
    </div>
  );
}
