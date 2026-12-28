import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, UserRound } from 'lucide-react';
import { roleLabel, useAuth } from '../context/AuthContext.jsx';
import { getSettings, setSetting, useDsaMode } from '../settings.js';
import { PageHeader, initialsOf } from '../components/ui.jsx';

// Settings page: pehle wala content (profile summary + preferences toggles
// incl. DSA Mode) ab apne route par hai. DSA toggle settings.js se synced hai,
// topbar wala button aur ye switch hamesha ek hi state dikhate hain.
export default function Settings() {
  const { user, role, notifications, logout } = useAuth();
  const navigate = useNavigate();
  const dsaMode = useDsaMode();
  const [prefs, setPrefs] = useState(getSettings);

  function toggle(key) {
    const current = key === 'dsaMode' ? dsaMode : Boolean(prefs[key]);
    setPrefs(setSetting(key, !current));
  }

  const rows = [
    ['notifications', 'Order notifications', 'Order status badalne par notification dikhao'],
    ['offers', 'Offers alerts', 'Naye offers aur deals ki khabar do'],
    ['dsaMode', 'DSA Mode', 'ON: DSA Engine Room aur algorithm badges dikhenge. OFF: deploy/public website par sab DSA cheezein hide ho jayengi'],
  ];

  const profilePath = role === 'admin' ? '/admin/profile' : '/profile';

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader eyebrow="Preferences" title="Settings" subtitle="Apni pasand yahan set karo, browser mein save ho jati hai." />

      <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-neutral-200">
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand font-display text-xl font-bold text-white">
            {initialsOf(user?.name)}
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-xl font-bold uppercase text-neutral-900">{user?.name}</h3>
            <p className="text-sm text-neutral-500">{user?.email}</p>
          </div>
          <Link to={profilePath} className="btn-ghost">
            <UserRound size={15} /> Profile Dekho
          </Link>
        </div>
        <dl className="mt-5 space-y-2 border-t border-neutral-100 pt-4 text-sm">
          <div className="flex justify-between"><dt className="text-neutral-500">Role</dt><dd className="font-semibold text-brand">{roleLabel(user?.role)}</dd></div>
          <div className="flex justify-between"><dt className="text-neutral-500">Notifications</dt><dd className="font-semibold text-neutral-900">{notifications.length}</dd></div>
          <div className="flex justify-between"><dt className="text-neutral-500">DSA Mode</dt><dd className="font-semibold text-neutral-900">{dsaMode ? 'ON' : 'OFF'}</dd></div>
        </dl>
      </div>

      <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-neutral-200">
        <h3 className="font-display text-xl font-bold uppercase text-neutral-900">Preferences</h3>
        <div className="mt-4 divide-y divide-neutral-100">
          {rows.map(([key, label, hint]) => {
            const on = key === 'dsaMode' ? dsaMode : Boolean(prefs[key]);
            return (
              <div key={key} className="flex items-center justify-between gap-4 py-4">
                <div>
                  <p className="font-semibold text-neutral-900">{label}</p>
                  <p className="text-sm text-neutral-500">{hint}</p>
                </div>
                <button
                  type="button"
                  aria-pressed={on}
                  aria-label={label}
                  onClick={() => toggle(key)}
                  className={`h-7 w-12 shrink-0 rounded-full p-1 transition ${on ? 'bg-brand' : 'bg-neutral-300'}`}
                >
                  <span className={`block h-5 w-5 rounded-full bg-white transition ${on ? 'translate-x-5' : ''}`} />
                </button>
              </div>
            );
          })}
        </div>
        <p className="text-xs text-neutral-400">Preferences is browser mein save hoti hain.</p>
      </div>

      <button
        type="button"
        className="btn-primary"
        onClick={() => {
          logout();
          navigate('/login');
        }}
      >
        <LogOut size={15} /> Logout
      </button>
    </div>
  );
}
