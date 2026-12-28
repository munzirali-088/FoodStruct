import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, MapPin, Pencil, Plus, Save, Trash2, Wallet, X } from 'lucide-react';
import { api } from '../api.js';
import { roleLabel, useAuth } from '../context/AuthContext.jsx';
import {
  EmptyState,
  ErrorBanner,
  LoadingState,
  NoticeBanner,
  PageHeader,
  StatCard,
  formatDate,
  formatRs,
  initialsOf,
} from '../components/ui.jsx';

// Profile page: customer / owner / rider / admin sab ke liye ek hi component
// (admin route par title "Admin Profile" ho jata hai).
export default function Profile({ title = 'My Profile' }) {
  const { user, role, setUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({ name: '', phone: '', address: '' });
  const [addresses, setAddresses] = useState([]);
  const [addressForm, setAddressForm] = useState({ label: '', address: '' });
  const [editingAddressId, setEditingAddressId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadAddresses = useCallback(async () => {
    try {
      const data = await api.addresses();
      setAddresses(data.addresses || []);
    } catch {
      setAddresses([]);
    }
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const data = await api.profile();
        setProfile(data);
        setForm({ name: data.name || '', phone: data.phone || '', address: data.address || '' });
      } catch (err) {
        // /profile na mile to session user se kaam chalao, error dikhao.
        setError(err.message);
        if (user) {
          setProfile(user);
          setForm({ name: user.name || '', phone: user.phone || '', address: user.address || '' });
        }
      } finally {
        setLoading(false);
      }
      loadAddresses();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function saveProfile(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const data = await api.updateProfile(form);
      const next = data?.profile || data || { ...profile, ...form };
      setProfile((current) => ({ ...current, ...next, ...form }));
      setUser({ ...user, name: form.name, phone: form.phone, address: form.address });
      setNotice('Profile save ho gaya.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function saveAddress(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (editingAddressId) await api.updateAddress(editingAddressId, addressForm);
      else await api.addAddress(addressForm);
      setAddressForm({ label: '', address: '' });
      setEditingAddressId(null);
      setNotice(editingAddressId ? 'Address update ho gaya.' : 'Address save ho gaya.');
      await loadAddresses();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function removeAddress(id) {
    setError('');
    try {
      await api.deleteAddress(id);
      setNotice('Address delete ho gaya.');
      await loadAddresses();
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) return <LoadingState label="Profile load ho raha hai..." />;

  const shown = profile || user || {};

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Account" title={title} subtitle="Apni maloomat aur saved addresses yahan manage karo." />
      <ErrorBanner message={error} />
      <NoticeBanner message={notice} />

      <section className="card flex flex-wrap items-center gap-5">
        <span className="flex h-20 w-20 items-center justify-center rounded-full bg-brand font-display text-3xl font-bold text-white">
          {initialsOf(shown.name)}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-3xl font-bold uppercase text-neutral-900">{shown.name || 'User'}</h3>
          <p className="text-sm text-neutral-500">{shown.email}</p>
          <p className="mt-1 flex flex-wrap gap-2">
            <span className="chip">{roleLabel(shown.role || role)}</span>
            {shown.created_at ? <span className="chip">Member since {formatDate(shown.created_at)}</span> : null}
            {shown.linked_id ? <span className="chip">Linked ID: {shown.linked_id}</span> : null}
          </p>
        </div>
        {role === 'customer' ? (
          <Link to="/customer/orders" className="btn-primary">
            <ClipboardList size={15} /> My Orders
          </Link>
        ) : null}
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={ClipboardList} label="Total Orders" value={shown.order_count ?? '—'} />
        <StatCard icon={Wallet} label="Total Spent" value={shown.total_spent != null ? formatRs(shown.total_spent) : '—'} />
        <StatCard icon={MapPin} label="Saved Addresses" value={addresses.length} />
        <StatCard label="Phone" value={shown.phone || '—'} hint={shown.address || 'Address set nahi hai'} />
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={saveProfile} className="card space-y-4">
          <h3 className="font-display text-xl font-bold uppercase text-neutral-900">Edit Profile</h3>
          <div>
            <label className="label" htmlFor="profile-name">Naam</label>
            <input id="profile-name" className="input" value={form.name} required
              onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="profile-email">Email (change nahi hota)</label>
            <input id="profile-email" className="input bg-neutral-100" value={shown.email || ''} disabled />
          </div>
          <div>
            <label className="label" htmlFor="profile-phone">Phone</label>
            <input id="profile-phone" className="input" value={form.phone} placeholder="03xx-xxxxxxx"
              onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="profile-address">Default Address</label>
            <input id="profile-address" className="input" value={form.address} placeholder="Hostel Block A"
              onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </div>
          <button type="submit" className="btn-primary" disabled={busy}>
            <Save size={15} /> {busy ? 'Save ho raha hai...' : 'Profile Save Karo'}
          </button>
        </form>

        <section className="card space-y-4">
          <h3 className="font-display text-xl font-bold uppercase text-neutral-900">Saved Addresses</h3>
          {addresses.length ? (
            <ul className="divide-y divide-neutral-100">
              {addresses.map((entry) => (
                <li key={entry.id} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1 font-semibold text-neutral-900">
                      <MapPin size={14} className="shrink-0 text-brand" /> {entry.label}
                    </p>
                    <p className="text-sm text-neutral-500">{entry.address}</p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      className="btn-ghost px-2.5 py-1.5"
                      onClick={() => {
                        setEditingAddressId(entry.id);
                        setAddressForm({ label: entry.label || '', address: entry.address || '' });
                      }}
                    >
                      <Pencil size={14} /> Edit
                    </button>
                    <button type="button" className="btn-danger px-2.5 py-1.5" onClick={() => removeAddress(entry.id)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="Koi saved address nahi" hint="Ghar, hostel ya office ka address save karo, checkout par ek click mein select ho jayega." />
          )}

          <form onSubmit={saveAddress} className="space-y-3 border-t border-neutral-100 pt-4">
            <p className="text-sm font-bold text-neutral-900">
              {editingAddressId ? 'Address edit karo' : 'Naya address add karo'}
            </p>
            <input
              className="input"
              placeholder="Label — maslan Ghar / Hostel / Office"
              required
              value={addressForm.label}
              onChange={(e) => setAddressForm({ ...addressForm, label: e.target.value })}
            />
            <input
              className="input"
              placeholder="Poora address"
              required
              value={addressForm.address}
              onChange={(e) => setAddressForm({ ...addressForm, address: e.target.value })}
            />
            <div className="flex gap-2">
              <button type="submit" className="btn-primary" disabled={busy}>
                {editingAddressId ? <Save size={15} /> : <Plus size={15} />}
                {editingAddressId ? 'Update Karo' : 'Address Add Karo'}
              </button>
              {editingAddressId ? (
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => {
                    setEditingAddressId(null);
                    setAddressForm({ label: '', address: '' });
                  }}
                >
                  <X size={15} /> Cancel
                </button>
              ) : null}
            </div>
          </form>
        </section>
      </section>
    </div>
  );
}
