import React from 'react';
import { CheckCircle2, Circle } from 'lucide-react';

export function StatCard({ icon: Icon, label, value, hint }) {
  return (
    <div className="card">
      <div className="flex items-center gap-2 text-red-700">
        {Icon ? <Icon size={16} /> : null}
        <span className="text-xs font-semibold uppercase tracking-wide">{label}</span>
      </div>
      <div className="mt-2 text-2xl font-bold text-neutral-900">{value}</div>
      {hint ? <div className="mt-1 text-xs text-neutral-500">{hint}</div> : null}
    </div>
  );
}

const STATUS_STYLES = {
  PLACED: 'border-sky-300 bg-sky-50 text-sky-800',
  ACCEPTED: 'border-red-300 bg-red-50 text-red-700',
  PREPARING: 'border-amber-300 bg-amber-50 text-amber-800',
  READY: 'border-violet-300 bg-violet-50 text-violet-800',
  READY_FOR_PICKUP: 'border-violet-300 bg-violet-50 text-violet-800',
  PICKED_UP: 'border-fuchsia-300 bg-fuchsia-50 text-fuchsia-800',
  ON_THE_WAY: 'border-orange-300 bg-orange-50 text-orange-800',
  DELIVERED: 'border-emerald-300 bg-emerald-50 text-emerald-800',
  CANCELLED: 'border-rose-300 bg-rose-50 text-rose-700',
  REJECTED: 'border-rose-300 bg-rose-50 text-rose-700',
};

export function normalizeStatus(status) {
  return String(status || '').trim().toUpperCase().replace(/[\s-]+/g, '_');
}

export function StatusBadge({ status }) {
  const key = normalizeStatus(status);
  const style = STATUS_STYLES[key] || 'border-neutral-300 bg-neutral-100 text-neutral-700';
  return (
    <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${style}`}>
      {String(status || '').replace(/_/g, ' ')}
    </span>
  );
}

export const ORDER_JOURNEY = [
  'PLACED',
  'ACCEPTED',
  'PREPARING',
  'READY_FOR_PICKUP',
  'PICKED_UP',
  'ON_THE_WAY',
  'DELIVERED',
];

const JOURNEY_ALIASES = { READY: 'READY_FOR_PICKUP' };

export function OrderTimeline({ status, tracking }) {
  const current = JOURNEY_ALIASES[normalizeStatus(status)] || normalizeStatus(status);
  const currentIndex = ORDER_JOURNEY.indexOf(current);
  const done = new Set(
    (tracking || []).map((s) => JOURNEY_ALIASES[normalizeStatus(s)] || normalizeStatus(s)),
  );

  if (current === 'CANCELLED' || current === 'REJECTED') {
    return <p className="text-sm font-medium text-rose-700">Order {current.toLowerCase()} ho gaya hai.</p>;
  }

  return (
    <ol className="flex flex-wrap items-center gap-x-1 gap-y-2">
      {ORDER_JOURNEY.map((step, index) => {
        const isDone = done.has(step) || index <= currentIndex;
        return (
          <li key={step} className="flex items-center gap-1">
            <span
              className={`flex items-center gap-1 text-[11px] font-medium ${
                isDone ? 'text-red-700' : 'text-slate-500'
              }`}
            >
              {isDone ? <CheckCircle2 size={14} /> : <Circle size={14} />}
              {step.replace(/_/g, ' ')}
            </span>
            {index < ORDER_JOURNEY.length - 1 ? (
              <span className={`mx-1 h-px w-4 ${isDone ? 'bg-brand' : 'bg-neutral-300'}`} />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

export function EmptyState({ title, hint }) {
  return (
    <div className="card text-center">
      <p className="font-semibold text-neutral-700">{title}</p>
      {hint ? <p className="mt-1 text-sm text-neutral-500">{hint}</p> : null}
    </div>
  );
}

export function ErrorBanner({ message }) {
  if (!message) return null;
  return (
    <div className="rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800">
      {message}
    </div>
  );
}

export function OrderCard({ order, actions }) {
  return (
    <div className="card space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-bold text-neutral-900">
            {order.order_id}
            {order.is_vip ? <span className="chip ml-2">VIP</span> : null}
            {order.is_urgent ? <span className="chip ml-2">Urgent</span> : null}
          </p>
          <p className="text-sm text-neutral-500">
            {order.restaurant} · Customer: {order.customer}
            {order.rider ? ` · Rider: ${order.rider}` : ''}
          </p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <ul className="space-y-1 text-sm text-neutral-600">
        {(order.items || []).map((item, index) => (
          <li key={index} className="flex justify-between">
            <span>
              {item.name} x{item.quantity}
            </span>
            <span>Rs. {item.subtotal}</span>
          </li>
        ))}
      </ul>
      <div className="flex justify-between border-t border-neutral-200 pt-2 text-sm font-semibold">
        <span>Total (Cash on Delivery)</span>
        <span className="text-red-700">Rs. {order.total}</span>
      </div>

      <OrderTimeline status={order.status} tracking={order.tracking} />

      {order.assignment_explanation ? (
        <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-900">
          Rider selection: {order.assignment_explanation}
        </p>
      ) : null}

      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

// ---- Shared page helpers (sidebar upgrade) ----

export function formatRs(value) {
  const number = Number(value || 0);
  return `Rs. ${number.toLocaleString('en-PK')}`;
}

export function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return `${formatDate(value)} · ${date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
}

export function initialsOf(name) {
  const parts = String(name || 'U').trim().split(/\s+/).filter(Boolean);
  return parts.slice(0, 2).map((part) => part[0].toUpperCase()).join('') || 'U';
}

export function PageHeader({ eyebrow, title, subtitle, actions }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow ? (
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-brand">{eyebrow}</p>
        ) : null}
        <h2 className="section-title mt-1">{title}</h2>
        {subtitle ? <p className="mt-1 text-sm text-neutral-500">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export function NoticeBanner({ message }) {
  if (!message) return null;
  return (
    <div className="rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
      {message}
    </div>
  );
}

export function LoadingState({ label = 'Load ho raha hai...' }) {
  return (
    <div className="card flex items-center justify-center gap-3 py-10 text-sm text-neutral-500">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-neutral-300 border-t-brand" />
      {label}
    </div>
  );
}
