import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, ChefHat, Plus, RefreshCw, Trash2, X } from 'lucide-react';
import { api } from '../api.js';
import { EmptyState, ErrorBanner, OrderCard, StatCard, normalizeStatus } from '../components/ui.jsx';

export default function Owner({ user }) {
  const [orders, setOrders] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [selectedRestaurant, setSelectedRestaurant] = useState('');
  const [form, setForm] = useState({ name: '', price: '', category: '', description: '' });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [ordersData, restaurantsData] = await Promise.all([
      api.restaurantOrders(),
      api.restaurants('quick'),
    ]);
    setOrders(ordersData.orders || []);
    const list = restaurantsData.restaurants || [];
    setRestaurants(list);
    setSelectedRestaurant((current) => current || list[0]?.restaurant_id || '');
  }, []);

  useEffect(() => {
    load().catch((err) => setError(err.message));
    const timer = setInterval(() => load().catch(() => {}), 10000);
    return () => clearInterval(timer);
  }, [load]);

  const menu = useMemo(() => {
    const restaurant = restaurants.find((r) => r.restaurant_id === selectedRestaurant);
    return restaurant?.menu || [];
  }, [restaurants, selectedRestaurant]);

  const sales = useMemo(() => {
    const completed = orders.filter((order) => normalizeStatus(order.status) === 'DELIVERED');
    const active = orders.filter((order) =>
      ['PLACED', 'ACCEPTED', 'PREPARING', 'READY', 'READY_FOR_PICKUP'].includes(
        normalizeStatus(order.status),
      ),
    );
    return {
      revenue: completed.reduce((sum, order) => sum + (order.total || 0), 0),
      completed: completed.length,
      active: active.length,
      total: orders.length,
    };
  }, [orders]);

  async function act(action, successMessage) {
    setBusy(true);
    setError('');
    try {
      const data = await action();
      const explanation = data?.order?.assignment_explanation || data?.assignment_explanation;
      setNotice(explanation ? `${successMessage} ${explanation}` : successMessage);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const orderActions = (order) => {
    const status = normalizeStatus(order.status);
    const buttons = [];
    if (status === 'PLACED') {
      buttons.push(
        <button key="accept" type="button" className="btn-primary" disabled={busy}
          onClick={() => act(() => api.orderAction(order.order_id, 'accept'), `Order ${order.order_id} accept ho gaya.`)}>
          <Check size={15} /> Accept
        </button>,
        <button key="reject" type="button" className="btn-danger" disabled={busy}
          onClick={() => act(() => api.orderAction(order.order_id, 'reject'), `Order ${order.order_id} reject ho gaya.`)}>
          <X size={15} /> Reject
        </button>,
      );
    }
    if (status === 'ACCEPTED') {
      buttons.push(
        <button key="preparing" type="button" className="btn-primary" disabled={busy}
          onClick={() => act(() => api.orderAction(order.order_id, 'preparing'), `Order ${order.order_id} preparing hai.`)}>
          <ChefHat size={15} /> Preparing shuru karo
        </button>,
      );
    }
    if (status === 'PREPARING') {
      buttons.push(
        <button key="ready" type="button" className="btn-primary" disabled={busy}
          onClick={() => act(() => api.orderAction(order.order_id, 'ready'), `Order ${order.order_id} ready hai, smart rider assignment chal gaya.`)}>
          <Check size={15} /> Ready for Pickup
        </button>,
      );
    }
    return buttons.length ? buttons : null;
  };

  async function addMenuItem(event) {
    event.preventDefault();
    await act(
      () => api.addMenuItem({ ...form, price: Number(form.price) }),
      `${form.name} menu mein add ho gaya.`,
    );
    setForm({ name: '', price: '', category: '', description: '' });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl font-bold uppercase text-neutral-900">Restaurant Dashboard</h2>
          <p className="text-sm text-neutral-500">
            {user?.name || 'Owner'} — incoming orders Queue se aate hain, VIP Priority Queue se pehle.
          </p>
        </div>
        <button type="button" className="btn-ghost" onClick={() => load().catch((err) => setError(err.message))}>
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      <ErrorBanner message={error} />
      {notice ? (
        <div className="rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {notice}
        </div>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Orders" value={sales.total} />
        <StatCard label="Active Orders" value={sales.active} hint="Kitchen mein chal rahe hain" />
        <StatCard label="Completed" value={sales.completed} />
        <StatCard label="Sales Revenue" value={`Rs. ${sales.revenue}`} hint="Delivered orders se" />
      </section>

      <section className="space-y-4">
        <h3 className="font-display text-2xl font-bold uppercase text-neutral-900">Incoming Orders</h3>
        {orders.length ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {orders.map((order) => (
              <OrderCard key={order.order_id} order={order} actions={orderActions(order)} />
            ))}
          </div>
        ) : (
          <EmptyState title="Abhi koi order nahi" hint="Customer order karega to yahan foran dikhega." />
        )}
      </section>

      <section className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-bold text-neutral-900">Menu Management</h3>
          <select
            className="input w-auto"
            value={selectedRestaurant}
            onChange={(event) => setSelectedRestaurant(event.target.value)}
            aria-label="Restaurant choose karo"
          >
            {restaurants.map((restaurant) => (
              <option key={restaurant.restaurant_id} value={restaurant.restaurant_id}>
                {restaurant.name}
              </option>
            ))}
          </select>
        </div>

        <form onSubmit={addMenuItem} className="grid gap-3 md:grid-cols-5">
          <input className="input" placeholder="Item naam" required value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input className="input" placeholder="Price (Rs.)" type="number" min="1" required value={form.price}
            onChange={(e) => setForm({ ...form, price: e.target.value })} />
          <input className="input" placeholder="Category" value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })} />
          <input className="input" placeholder="Description" value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <button type="submit" className="btn-primary" disabled={busy}>
            <Plus size={16} /> Item add karo
          </button>
        </form>

        <ul className="divide-y divide-neutral-100">
          {menu.map((item) => (
            <MenuRow
              key={item.item_id}
              item={item}
              busy={busy}
              onSave={(price, available) =>
                act(
                  () => api.updateMenuItem(item.item_id, { price, available }),
                  `${item.name} update ho gaya.`,
                )
              }
              onDelete={() =>
                act(() => api.deleteMenuItem(item.item_id), `${item.name} menu se delete ho gaya.`)
              }
            />
          ))}
        </ul>
        {!menu.length ? <p className="text-sm text-neutral-500">Is restaurant ka menu khaali hai.</p> : null}
      </section>
    </div>
  );
}

function MenuRow({ item, busy, onSave, onDelete }) {
  const [price, setPrice] = useState(item.price);
  const [available, setAvailable] = useState(item.available !== false);

  useEffect(() => {
    setPrice(item.price);
    setAvailable(item.available !== false);
  }, [item]);

  return (
    <li className="flex flex-wrap items-center gap-3 py-3">
      <div className="min-w-44 flex-1">
        <p className="font-medium text-neutral-800">{item.name}</p>
        <p className="text-xs text-neutral-500">
          {item.category || 'General'}{item.description ? ` · ${item.description}` : ''}
        </p>
      </div>
      <label className="flex items-center gap-2 text-sm">
        Rs.
        <input
          type="number"
          min="1"
          className="input w-24"
          value={price}
          onChange={(event) => setPrice(event.target.value)}
          aria-label={`${item.name} price`}
        />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={available}
          onChange={(event) => setAvailable(event.target.checked)}
        />
        Available
      </label>
      <button type="button" className="btn-ghost" disabled={busy}
        onClick={() => onSave(Number(price), available)}>
        Save
      </button>
      <button type="button" className="btn-danger" disabled={busy} onClick={onDelete}>
        <Trash2 size={15} /> Delete
      </button>
    </li>
  );
}
