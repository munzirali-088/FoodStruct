import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Bike, RefreshCw, Search } from 'lucide-react';
import { api } from '../../api.js';
import {
  EmptyState,
  ErrorBanner,
  LoadingState,
  NoticeBanner,
  PageHeader,
  StatusBadge,
  formatDateTime,
  formatRs,
  normalizeStatus,
} from '../../components/ui.jsx';

const STATUS_FILTERS = ['ALL', 'PLACED', 'ACCEPTED', 'PREPARING', 'READY', 'PICKED_UP', 'ON_THE_WAY', 'DELIVERED', 'CANCELLED'];

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [riders, setRiders] = useState([]);
  const [selectedRider, setSelectedRider] = useState({});
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    const [ordersData, mapData] = await Promise.allSettled([api.adminOrders(), api.mapState()]);
    if (ordersData.status === 'fulfilled') setOrders(ordersData.value.orders || []);
    else throw ordersData.reason;
    if (mapData.status === 'fulfilled') setRiders(mapData.value.riders || []);
  }, []);

  useEffect(() => {
    load()
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
    const timer = setInterval(() => load().catch(() => {}), 15000);
    return () => clearInterval(timer);
  }, [load]);

  const visible = useMemo(() => {
    const needle = keyword.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== 'ALL' && normalizeStatus(order.status) !== statusFilter) return false;
      if (!needle) return true;
      return [order.order_id, order.customer, order.restaurant, order.rider]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(needle));
    });
  }, [orders, keyword, statusFilter]);

  async function assignRider(order) {
    const riderValue = selectedRider[order.order_id];
    setBusyId(order.order_id);
    setError('');
    try {
      // Rider select hua ho to uski id bhejo, warna khaali body = smart auto-assign.
      const body = riderValue ? { rider_id: riderValue } : {};
      const data = await api.adminAssignRider(order.order_id, body);
      const riderName = data?.order?.rider || data?.rider || riderValue || 'rider';
      setNotice(`Order ${order.order_id} ko ${riderName} assign ho gaya.`);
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
        title="Order Management"
        subtitle="Saare orders dekho, status filter karo aur rider assign karo."
        actions={
          <button type="button" className="btn-ghost" onClick={() => load().catch((err) => setError(err.message))}>
            <RefreshCw size={15} /> Refresh
          </button>
        }
      />

      <div className="card space-y-3">
        <div className="flex items-center gap-2">
          <Search size={16} className="shrink-0 text-brand" />
          <input
            className="input border-0 focus:ring-0"
            placeholder="Order id, customer, restaurant ya rider dhoondho..."
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={statusFilter === status ? 'btn-primary px-3 py-1.5' : 'btn-ghost px-3 py-1.5'}
            >
              {status.replace(/_/g, ' ')}
            </button>
          ))}
        </div>
      </div>

      <ErrorBanner message={error} />
      <NoticeBanner message={notice} />

      {loading ? (
        <LoadingState label="Orders load ho rahe hain..." />
      ) : visible.length ? (
        <section className="card overflow-x-auto">
          <table className="w-full min-w-[980px] text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-red-700">
                <th className="py-2 pr-3">Order</th>
                <th className="py-2 pr-3">Customer</th>
                <th className="py-2 pr-3">Restaurant</th>
                <th className="py-2 pr-3">Rider</th>
                <th className="py-2 pr-3">Total</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2">Assign Rider</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((order) => {
                const status = normalizeStatus(order.status);
                const assignable = !['DELIVERED', 'CANCELLED', 'REJECTED'].includes(status);
                return (
                  <tr key={order.order_id} className="border-b border-neutral-100 align-top">
                    <td className="py-3 pr-3">
                      <p className="font-semibold text-neutral-900">
                        {order.order_id}
                        {order.is_vip ? <span className="chip ml-2">VIP</span> : null}
                        {order.is_urgent ? <span className="chip ml-2">Urgent</span> : null}
                      </p>
                      {order.created_at ? (
                        <p className="text-xs text-neutral-400">{formatDateTime(order.created_at)}</p>
                      ) : null}
                      <p className="text-xs text-neutral-500">
                        {(order.items || []).map((item) => `${item.name} x${item.quantity}`).join(', ')}
                      </p>
                    </td>
                    <td className="py-3 pr-3">{order.customer}</td>
                    <td className="py-3 pr-3">{order.restaurant}</td>
                    <td className="py-3 pr-3">{order.rider || 'Assign nahi hua'}</td>
                    <td className="py-3 pr-3 font-semibold text-red-700">{formatRs(order.total)}</td>
                    <td className="py-3 pr-3"><StatusBadge status={order.status} /></td>
                    <td className="py-3">
                      {assignable ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            className="input w-auto py-1.5"
                            value={selectedRider[order.order_id] || ''}
                            onChange={(event) =>
                              setSelectedRider((current) => ({ ...current, [order.order_id]: event.target.value }))
                            }
                            aria-label={`Order ${order.order_id} ke liye rider choose karo`}
                          >
                            <option value="">Auto (smart assign)</option>
                            {riders.map((rider, index) => {
                              const value = rider.rider_id ?? rider.id ?? rider.name;
                              return (
                                <option key={value ?? index} value={value}>
                                  {rider.name}{rider.status ? ` (${rider.status})` : ''}
                                </option>
                              );
                            })}
                          </select>
                          <button
                            type="button"
                            className="btn-primary px-3 py-1.5"
                            disabled={busyId === order.order_id}
                            onClick={() => assignRider(order)}
                          >
                            <Bike size={14} /> Assign
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-neutral-400">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      ) : (
        <EmptyState title="Orders nahi mile" hint="Filter ya search badal kar dekho." />
      )}
    </div>
  );
}
