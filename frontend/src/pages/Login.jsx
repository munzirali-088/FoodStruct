import React, { useState } from 'react';
import { Bike, ChefHat, ShieldCheck, ShoppingBag, UtensilsCrossed, Wrench } from 'lucide-react';
import { api, BackendDownError, setSession } from '../api.js';
import { ErrorBanner } from '../components/ui.jsx';
import { HERO_IMAGE } from '../images.js';
import { toggleDsaMode, useDsaMode } from '../settings.js';

const DEMO_ACCOUNTS = [
  { role: 'Customer', email: 'customer@foodstruct.pk', password: 'customer123', icon: ShoppingBag },
  { role: 'Restaurant Owner', email: 'owner@foodstruct.pk', password: 'owner123', icon: ChefHat },
  { role: 'Delivery Rider', email: 'rider@foodstruct.pk', password: 'rider123', icon: Bike },
  { role: 'Super Admin', email: 'admin@foodstruct.pk', password: 'admin123', icon: ShieldCheck },
];

export default function Login({ onLogin, onOpenEngineRoom }) {
  const dsaMode = useDsaMode();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'customer',
    phone: '',
    address: '',
  });
  const [error, setError] = useState('');
  const [backendDown, setBackendDown] = useState(false);
  const [busy, setBusy] = useState(false);

  const update = (field) => (event) =>
    setForm((current) => ({ ...current, [field]: event.target.value }));

  async function handleAuth(action) {
    setBusy(true);
    setError('');
    setBackendDown(false);
    try {
      const data = await action();
      setSession(data.token, data.user);
      onLogin(data.user);
    } catch (err) {
      if (err instanceof BackendDownError) setBackendDown(true);
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const submit = (event) => {
    event.preventDefault();
    if (mode === 'login') {
      handleAuth(() => api.login({ email: form.email, password: form.password }));
    } else {
      handleAuth(() => api.register(form));
    }
  };

  const demoLogin = (account) => {
    setForm((current) => ({ ...current, email: account.email, password: account.password }));
    handleAuth(() => api.login({ email: account.email, password: account.password }));
  };

  return (
    <div className="min-h-screen bg-cream">
      <div className="bg-brand py-1.5 text-center text-xs font-bold uppercase tracking-widest text-white">
        Free delivery on your first FoodStruct order
      </div>
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <span className="flex items-center gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand text-white">
              <UtensilsCrossed size={20} />
            </span>
            <span className="font-display text-2xl font-bold uppercase tracking-tight text-neutral-900">
              Food<span className="text-brand">Struct</span>
            </span>
          </span>
          <nav className="hidden gap-6 md:flex">
            <span className="nav-link">Menu</span>
            <span className="nav-link">Offers</span>
            <span className="nav-link">Locations</span>
            <span className="nav-link">Catering</span>
            {dsaMode ? (
              <button type="button" className="nav-link" onClick={onOpenEngineRoom}>
                DSA Engine Room
              </button>
            ) : null}
            <button
              type="button"
              aria-pressed={dsaMode}
              className={`rounded-full px-3 py-1.5 text-xs font-bold uppercase tracking-wide transition ${dsaMode ? 'bg-brand text-white' : 'bg-neutral-200 text-neutral-600'}`}
              onClick={toggleDsaMode}
            >
              DSA {dsaMode ? 'ON' : 'OFF'}
            </button>
          </nav>
        </div>
      </header>
      <div className="mx-auto grid w-full max-w-7xl items-center gap-10 px-4 py-10 lg:grid-cols-2">
      <section className="space-y-5">
        <div className="relative overflow-hidden rounded-3xl shadow-lg">
          <img src={HERO_IMAGE} alt="FoodStruct fresh food" className="h-72 w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
          <div className="absolute bottom-0 p-6 text-white">
            <h2 className="font-display text-4xl font-bold uppercase leading-none">
              Hungry? We deliver near you.
            </h2>
            <p className="mt-2 text-sm text-neutral-200">
              Garam khana, tez rider, live tracking — login karke order shuru karo.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand text-white">
            <UtensilsCrossed size={26} />
          </div>
          <div>
            <h1 className="font-display text-3xl font-bold uppercase tracking-tight text-neutral-900">Food<span className="text-brand">Struct</span></h1>
            <p className="text-sm text-red-700">
              Smart Food Ordering. Intelligent Delivery. Real-Time Control.
            </p>
          </div>
        </div>
        <p className="max-w-xl text-neutral-600">
          Food delivery platform jahan har order ke peeche asal Data Structures chalti hain:
          Queue, Priority Queue, Hash Table, Graph, Dijkstra aur baaki sab. Customer, restaurant,
          rider aur admin, chaaron ke apne dashboards hain.
        </p>

        <div className="card space-y-3">
          <h2 className="font-bold text-neutral-900">Demo accounts — ek click mein login</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {DEMO_ACCOUNTS.map((account) => {
              const Icon = account.icon;
              return (
                <button
                  key={account.email}
                  type="button"
                  disabled={busy}
                  onClick={() => demoLogin(account)}
                  className="btn-ghost justify-start"
                >
                  <Icon size={17} />
                  <span className="text-left">
                    <span className="block font-semibold">{account.role}</span>
                    <span className="block text-xs text-neutral-500">{account.email}</span>
                  </span>
                </button>
              );
            })}
          </div>
          {dsaMode ? (
            <>
              <button type="button" onClick={onOpenEngineRoom} className="btn-primary w-full">
                <Wrench size={17} /> DSA Engine Room kholo
              </button>
              <p className="text-xs text-neutral-500">
                Engine Room backend ke baghair bhi chalta hai, local fallback ke saath.
              </p>
            </>
          ) : null}
        </div>
      </section>

      <section className="card space-y-4">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={mode === 'login' ? 'btn-primary flex-1' : 'btn-ghost flex-1'}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={mode === 'register' ? 'btn-primary flex-1' : 'btn-ghost flex-1'}
          >
            Register
          </button>
        </div>

        {backendDown ? (
          <div className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            <p className="font-semibold">Backend band hai.</p>
            <p className="mt-1">
              Pehle backend chalao: <code className="rounded bg-neutral-900 px-1.5 py-0.5">uvicorn api:app --reload</code>
            </p>
{dsaMode ? (
              <p className="mt-1 text-xs">
                Tab tak DSA Engine Room phir bhi chalega, left side wala button dabao.
              </p>
            ) : null}
          </div>
        ) : (
          <ErrorBanner message={error} />
        )}

        <form onSubmit={submit} className="space-y-3">
          {mode === 'register' ? (
            <>
              <div>
                <label className="label" htmlFor="name">Naam</label>
                <input id="name" className="input" value={form.name} onChange={update('name')} required />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="role">Role</label>
                  <select id="role" className="input" value={form.role} onChange={update('role')}>
                    <option value="customer">Customer</option>
                    <option value="restaurant">Restaurant Owner</option>
                    <option value="rider">Delivery Rider</option>
                    <option value="admin">Super Admin</option>
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="phone">Phone</label>
                  <input id="phone" className="input" value={form.phone} onChange={update('phone')} />
                </div>
              </div>
              <div>
                <label className="label" htmlFor="address">Address</label>
                <input id="address" className="input" value={form.address} onChange={update('address')} />
              </div>
            </>
          ) : null}

          <div>
            <label className="label" htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              className="input"
              value={form.email}
              onChange={update('email')}
              required
            />
          </div>
          <div>
            <label className="label" htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              className="input"
              value={form.password}
              onChange={update('password')}
              required
            />
          </div>
          <button type="submit" disabled={busy} className="btn-primary w-full">
            {busy ? 'Ruko, ho raha hai...' : mode === 'login' ? 'Login karo' : 'Account banao'}
          </button>
        </form>
      </section>
      </div>
      <footer className="bg-charcoal py-6 text-center text-xs text-neutral-400">
        FoodStruct — Smart Food Ordering. Intelligent Delivery. Real-Time Control.
      </footer>
    </div>
  );
}
