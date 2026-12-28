import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, RefreshCw, Search, Star } from 'lucide-react';
import { api } from '../../api.js';
import {
  EmptyState,
  ErrorBanner,
  LoadingState,
  NoticeBanner,
  PageHeader,
  formatRs,
} from '../../components/ui.jsx';

export default function AdminRestaurants() {
  const [restaurants, setRestaurants] = useState([]);
  const [keyword, setKeyword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    const data = await api.adminRestaurants();
    setRestaurants(data.restaurants || []);
  }, []);

  useEffect(() => {
    load()
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [load]);

  const visible = useMemo(() => {
    const needle = keyword.trim().toLowerCase();
    if (!needle) return restaurants;
    return restaurants.filter((restaurant) =>
      [restaurant.name, restaurant.category, restaurant.area, restaurant.email, restaurant.owner_email, restaurant.owner_id]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(needle)),
    );
  }, [restaurants, keyword]);

  async function approve(restaurant) {
    const email = restaurant.owner_email || restaurant.email || restaurant.owner_id;
    if (!email) {
      setError(`${restaurant.name} ka owner email nahi mila, approve nahi ho sakta.`);
      return;
    }
    setBusyId(restaurant.restaurant_id ?? restaurant.id);
    setError('');
    try {
      await api.adminApprove(email);
      setNotice(`${restaurant.name} approve ho gaya.`);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function toggleFeatured(restaurant) {
    const id = restaurant.restaurant_id ?? restaurant.id;
    setBusyId(id);
    setError('');
    try {
      await api.adminFeature({ type: 'restaurant', id, featured: !restaurant.featured });
      setNotice(
        restaurant.featured
          ? `${restaurant.name} featured se hat gaya.`
          : `${restaurant.name} featured ho gaya.`,
      );
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin"
        title="Restaurant Management"
        subtitle="Restaurants approve karo aur featured set karo."
        actions={
          <button type="button" className="btn-ghost" onClick={() => load().catch((err) => setError(err.message))}>
            <RefreshCw size={15} /> Refresh
          </button>
        }
      />

      <div className="card flex items-center gap-2">
        <Search size={16} className="shrink-0 text-brand" />
        <input
          className="input border-0 focus:ring-0"
          placeholder="Restaurant, category, area ya owner email dhoondho..."
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
        />
      </div>

      <ErrorBanner message={error} />
      <NoticeBanner message={notice} />

      {loading ? (
        <LoadingState label="Restaurants load ho rahe hain..." />
      ) : visible.length ? (
        <section className="card overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-red-700">
                <th className="py-2 pr-3">Restaurant</th>
                <th className="py-2 pr-3">Category</th>
                <th className="py-2 pr-3">Rating</th>
                <th className="py-2 pr-3">Orders</th>
                <th className="py-2 pr-3">Revenue</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((restaurant) => {
                const id = restaurant.restaurant_id ?? restaurant.id;
                const approved = restaurant.approved !== false;
                return (
                  <tr key={id ?? restaurant.name} className="border-b border-neutral-100">
                    <td className="py-3 pr-3">
                      <p className="font-semibold text-neutral-900">
                        {restaurant.name}
                        {restaurant.featured ? <span className="chip ml-2">Featured</span> : null}
                      </p>
                      <p className="text-xs text-neutral-500">
                        {restaurant.area || ''}
                        {restaurant.owner_email || restaurant.email || restaurant.owner_id
                          ? ` · ${restaurant.owner_email || restaurant.email || restaurant.owner_id}`
                          : ''}
                      </p>
                    </td>
                    <td className="py-3 pr-3">{restaurant.category || '—'}</td>
                    <td className="py-3 pr-3">
                      <span className="inline-flex items-center gap-1">
                        <Star size={13} className="text-brand" /> {restaurant.rating ?? '—'}
                      </span>
                    </td>
                    <td className="py-3 pr-3">{restaurant.orders ?? '—'}</td>
                    <td className="py-3 pr-3 text-red-700">
                      {restaurant.revenue != null ? formatRs(restaurant.revenue) : '—'}
                    </td>
                    <td className="py-3 pr-3">
                      <span className={approved ? 'chip border-emerald-200 bg-emerald-50 text-emerald-800' : 'chip border-amber-200 bg-amber-50 text-amber-800'}>
                        {approved ? 'Approved' : 'Pending'}
                      </span>
                    </td>
                    <td className="py-3">
                      <div className="flex flex-wrap gap-2">
                        {!approved ? (
                          <button type="button" className="btn-primary px-3 py-1.5" disabled={busyId === id}
                            onClick={() => approve(restaurant)}>
                            <CheckCircle2 size={14} /> Approve
                          </button>
                        ) : null}
                        <button
                          type="button"
                          className={restaurant.featured ? 'btn-primary px-3 py-1.5' : 'btn-ghost px-3 py-1.5'}
                          disabled={busyId === id}
                          onClick={() => toggleFeatured(restaurant)}
                        >
                          <Star size={14} /> {restaurant.featured ? 'Featured Hai' : 'Feature Karo'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      ) : (
        <EmptyState title="Restaurants nahi mile" hint="Search badal kar dekho, ya backend check karo." />
      )}
    </div>
  );
}
