import React, { useCallback, useEffect, useState } from 'react';
import { Bike, CheckCircle2, MapPin, PackageCheck, RefreshCw, Wallet } from 'lucide-react';
import { api } from '../api.js';
import MapView from '../components/MapView.jsx';
import { EmptyState, ErrorBanner, OrderCard, StatCard, normalizeStatus } from '../components/ui.jsx';

export default function Rider({ user }) {
  const [deliveries, setDeliveries] = useState([]);
  const [earnings, setEarnings] = useState(0);
  const [completed, setCompleted] = useState(0);
  const [online, setOnline] = useState(true);
  const [mapState, setMapState] = useState({ restaurants: [], riders: [], deliveries: [] });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const data = await api.riderDeliveries();
    setDeliveries(data.deliveries || []);
    setEarnings(data.earnings || 0);
    setCompleted(data.completed || 0);
    try {
      setMapState(await api.mapState());
    } catch {
      // Map na mile to deliveries phir bhi dikhen.
    }
  }, []);

  useEffect(() => {
    load().catch((err) => setError(err.message));
    const timer = setInterval(() => load().catch(() => {}), 10000);
    return () => clearInterval(timer);
  }, [load]);

  async function act(action, successMessage) {
    setBusy(true);
    setError('');
    try {
      await action();
      setNotice(successMessage);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function toggleOnline() {
    const next = !online;
    setOnline(next);
    await act(
      () => api.riderAvailability(next),
      next ? 'Tum online ho, nayi deliveries mil sakti hain.' : 'Tum offline ho gaye.',
    );
  }

  const deliveryActions = (order) => {
    const status = normalizeStatus(order.status);
    if (status === 'READY' || status === 'READY_FOR_PICKUP') {
      return (
        <button type="button" className="btn-primary" disabled={busy}
          onClick={() => act(() => api.orderAction(order.order_id, 'picked-up'), `Order ${order.order_id} pickup ho gaya.`)}>
          <PackageCheck size={16} /> Pickup confirm karo
        </button>
      );
    }
    if (status === 'PICKED_UP') {
      return (
        <button type="button" className="btn-primary" disabled={busy}
          onClick={() => act(() => api.orderAction(order.order_id, 'on-the-way'), `Order ${order.order_id} on the way hai.`)}>
          <Bike size={16} /> On the Way
        </button>
      );
    }
    if (status === 'ON_THE_WAY') {
      return (
        <button type="button" className="btn-primary" disabled={busy}
          onClick={() => act(() => api.orderAction(order.order_id, 'delivered'), `Order ${order.order_id} delivered. Shabash!`)}>
          <CheckCircle2 size={16} /> Delivered confirm karo
        </button>
      );
    }
    return null;
  };

  const active = deliveries.filter((order) => normalizeStatus(order.status) !== 'DELIVERED');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl font-bold uppercase text-neutral-900">Rider Dashboard</h2>
          <p className="text-sm text-neutral-500">
            {user?.name || 'Rider'} — pickup, route aur delivery, sab yahan se.
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" className="btn-ghost" onClick={() => load().catch((err) => setError(err.message))}>
            <RefreshCw size={15} /> Refresh
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={toggleOnline}
            className={online ? 'btn-primary' : 'btn-ghost'}
            aria-pressed={online}
          >
            <span className={`h-2.5 w-2.5 rounded-full ${online ? 'bg-emerald-600' : 'bg-slate-500'}`} />
            {online ? 'Online' : 'Offline'}
          </button>
        </div>
      </div>

      <ErrorBanner message={error} />
      {notice ? (
        <div className="rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {notice}
        </div>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={Wallet} label="Earnings" value={`Rs. ${earnings}`} />
        <StatCard icon={CheckCircle2} label="Completed Deliveries" value={completed} />
        <StatCard icon={Bike} label="Active Deliveries" value={active.length} hint={online ? 'Online ho' : 'Offline ho'} />
      </section>

      <section className="space-y-4">
        <h3 className="flex items-center gap-2 font-display text-2xl font-bold uppercase text-neutral-900">
          <MapPin size={19} className="text-brand" /> Assigned Deliveries
        </h3>
        {deliveries.length ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {deliveries.map((order) => (
              <OrderCard key={order.order_id} order={order} actions={deliveryActions(order)} />
            ))}
          </div>
        ) : (
          <EmptyState
            title="Abhi koi delivery assign nahi hui"
            hint="Online raho. Smart assignment engine qareeb tareen available rider ko order deta hai."
          />
        )}
      </section>

      <MapView
        title="Delivery Route Map"
        restaurants={mapState.restaurants}
        riders={mapState.riders}
        deliveries={mapState.deliveries}
      />
    </div>
  );
}
