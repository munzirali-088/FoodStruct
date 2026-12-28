import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Sparkles, Star, TrendingUp } from 'lucide-react';
import { api } from '../../api.js';
import { categoryImage } from '../../images.js';
import {
  EmptyState,
  ErrorBanner,
  LoadingState,
  NoticeBanner,
  PageHeader,
  StatCard,
  formatRs,
} from '../../components/ui.jsx';

function FeatureButton({ featured, busy, onClick }) {
  return (
    <button
      type="button"
      className={featured ? 'btn-primary px-3 py-1.5' : 'btn-ghost px-3 py-1.5'}
      disabled={busy}
      onClick={onClick}
    >
      <Star size={14} /> {featured ? 'Featured Hai' : 'Feature Karo'}
    </button>
  );
}

export default function AdminRecommendations() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState('');

  const load = useCallback(async () => {
    const result = await api.adminRecommendations();
    setData(result);
  }, []);

  useEffect(() => {
    load()
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [load]);

  async function toggleFeature(type, entry) {
    const id = type === 'restaurant'
      ? entry.restaurant_id ?? entry.id
      : entry.item_id ?? entry.id;
    const key = `${type}-${id}`;
    setBusyKey(key);
    setError('');
    try {
      await api.adminFeature({ type, id, featured: !entry.featured });
      setNotice(
        entry.featured
          ? `${entry.name} featured se hat gaya.`
          : `${entry.name} featured ho gaya, customers ko pehle dikhega.`,
      );
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyKey('');
    }
  }

  const popularRestaurants = data?.popular_restaurants || [];
  const trendingItems = data?.trending_items || [];
  const topCategories = data?.top_categories || [];
  const featuredRestaurants = data?.featured_restaurants || [];
  const featuredItems = data?.featured_items || [];
  const performance = data?.performance || {};
  const performanceEntries = Object.entries(performance).filter(
    ([, value]) => value !== null && typeof value !== 'object',
  );

  const restaurantRow = (restaurant, keyPrefix) => {
    const id = restaurant.restaurant_id ?? restaurant.id;
    return (
      <li key={`${keyPrefix}-${id ?? restaurant.name}`} className="flex items-center justify-between gap-3 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <img src={categoryImage(restaurant.category, 200)} alt={restaurant.name}
            className="h-12 w-12 shrink-0 rounded-xl object-cover" loading="lazy" />
          <div className="min-w-0">
            <p className="truncate font-semibold text-neutral-900">
              {restaurant.name}
              {restaurant.featured ? <span className="chip ml-2">Featured</span> : null}
            </p>
            <p className="text-xs text-neutral-500">
              {restaurant.category || ''}
              {restaurant.rating ? ` · ★ ${restaurant.rating}` : ''}
              {restaurant.orders != null ? ` · ${restaurant.orders} orders` : ''}
              {restaurant.order_count != null ? ` · ${restaurant.order_count} orders` : ''}
              {restaurant.revenue != null ? ` · ${formatRs(restaurant.revenue)}` : ''}
            </p>
          </div>
        </div>
        <FeatureButton
          featured={Boolean(restaurant.featured)}
          busy={busyKey === `restaurant-${id}`}
          onClick={() => toggleFeature('restaurant', restaurant)}
        />
      </li>
    );
  };

  const itemRow = (item, keyPrefix) => {
    const id = item.item_id ?? item.id;
    return (
      <li key={`${keyPrefix}-${item.restaurant_id}-${id ?? item.name}`} className="flex items-center justify-between gap-3 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <img src={categoryImage(item.category, 200)} alt={item.name}
            className="h-12 w-12 shrink-0 rounded-xl object-cover" loading="lazy" />
          <div className="min-w-0">
            <p className="truncate font-semibold text-neutral-900">
              {item.name}
              {item.featured ? <span className="chip ml-2">Featured</span> : null}
            </p>
            <p className="text-xs text-neutral-500">
              {item.restaurant_name || ''}
              {item.price != null ? ` · ${formatRs(item.price)}` : ''}
              {item.order_count != null ? ` · ${item.order_count} orders` : ''}
              {item.rating ? ` · ★ ${item.rating}` : ''}
            </p>
          </div>
        </div>
        <FeatureButton
          featured={Boolean(item.featured)}
          busy={busyKey === `item-${id}`}
          onClick={() => toggleFeature('item', item)}
        />
      </li>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin"
        title="Recommendations Management"
        subtitle="Popular aur trending dekho, restaurants aur items ko featured karo."
        actions={
          <button type="button" className="btn-ghost" onClick={() => load().catch((err) => setError(err.message))}>
            <RefreshCw size={15} /> Refresh
          </button>
        }
      />

      <ErrorBanner message={error} />
      <NoticeBanner message={notice} />

      {loading ? (
        <LoadingState label="Recommendations data load ho raha hai..." />
      ) : data ? (
        <>
          {performanceEntries.length ? (
            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {performanceEntries.slice(0, 8).map(([key, value]) => (
                <StatCard
                  key={key}
                  icon={Sparkles}
                  label={key.replace(/_/g, ' ')}
                  value={typeof value === 'number' && key.includes('revenue') ? formatRs(value) : String(value)}
                />
              ))}
            </section>
          ) : null}

          {topCategories.length ? (
            <section className="card">
              <h3 className="mb-3 flex items-center gap-2 font-bold text-neutral-900">
                <TrendingUp size={17} className="text-brand" /> Top Categories
              </h3>
              <div className="flex flex-wrap gap-2">
                {topCategories.map((entry, index) => (
                  <span key={`${entry.category}-${index}`} className="chip px-3 py-1.5 text-sm">
                    {entry.category} · {entry.count}
                  </span>
                ))}
              </div>
            </section>
          ) : null}

          <section className="grid gap-6 lg:grid-cols-2">
            <div className="card">
              <h3 className="font-bold text-neutral-900">Popular Restaurants</h3>
              {popularRestaurants.length ? (
                <ul className="divide-y divide-neutral-100">
                  {popularRestaurants.map((restaurant) => restaurantRow(restaurant, 'popular'))}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-neutral-500">Abhi popular restaurants ka data nahi hai.</p>
              )}
            </div>

            <div className="card">
              <h3 className="font-bold text-neutral-900">Trending Items</h3>
              {trendingItems.length ? (
                <ul className="divide-y divide-neutral-100">
                  {trendingItems.map((item) => itemRow(item, 'trending'))}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-neutral-500">Abhi trending items ka data nahi hai.</p>
              )}
            </div>

            <div className="card">
              <h3 className="font-bold text-neutral-900">Featured Restaurants</h3>
              {featuredRestaurants.length ? (
                <ul className="divide-y divide-neutral-100">
                  {featuredRestaurants.map((restaurant) =>
                    restaurantRow({ ...restaurant, featured: true }, 'featured-r'),
                  )}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-neutral-500">
                  Koi restaurant featured nahi hai. Upar wali list se Feature Karo dabao.
                </p>
              )}
            </div>

            <div className="card">
              <h3 className="font-bold text-neutral-900">Featured Items</h3>
              {featuredItems.length ? (
                <ul className="divide-y divide-neutral-100">
                  {featuredItems.map((item) => itemRow({ ...item, featured: true }, 'featured-i'))}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-neutral-500">
                  Koi item featured nahi hai. Trending list se Feature Karo dabao.
                </p>
              )}
            </div>
          </section>
        </>
      ) : (
        <EmptyState title="Recommendations data nahi mila" hint="Backend chal raha hai to data yahan aa jayega." />
      )}
    </div>
  );
}
