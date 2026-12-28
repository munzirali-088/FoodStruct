import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Bike,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  RefreshCw,
  ShieldCheck,
  Store,
  Users,
  Wallet,
  XCircle,
} from 'lucide-react';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import MapView from '../components/MapView.jsx';
import {
  EmptyState,
  ErrorBanner,
  LoadingState,
  StatCard,
  StatusBadge,
  formatDate,
  formatRs,
} from '../components/ui.jsx';

const PIE_COLORS = ['#C8102E', '#34d399', '#f59e0b', '#a78bfa', '#fb7185', '#38bdf8', '#facc15', '#94a3b8'];

const CHART_TOOLTIP = {
  contentStyle: { background: '#ffffff', border: '1px solid #e5e5e5', color: '#262626', borderRadius: 12 },
};

// Admin Dashboard: /admin/stats se stat cards + charts, date-range filter ke
// saath. Purani overview wali cheezein (riders, live map, activity logs)
// bhi yahin barkarar hain.
export default function AdminDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [overview, setOverview] = useState(null);
  const [logs, setLogs] = useState([]);
  const [mapState, setMapState] = useState({ restaurants: [], riders: [], deliveries: [] });
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadStats = useCallback(async (from = dateFrom, to = dateTo) => {
    const data = await api.adminStats({ date_from: from || undefined, date_to: to || undefined });
    setStats(data);
    return data;
  }, [dateFrom, dateTo]);

  const load = useCallback(async () => {
    setError('');
    const results = await Promise.allSettled([
      loadStats(),
      api.adminOverview(),
      api.adminActivity(),
      api.mapState(),
    ]);
    const [statsResult, overviewResult, activityResult, mapResult] = results;
    if (overviewResult.status === 'fulfilled') setOverview(overviewResult.value);
    if (activityResult.status === 'fulfilled') setLogs(activityResult.value.logs || []);
    if (mapResult.status === 'fulfilled') setMapState(mapResult.value);
    if (statsResult.status === 'rejected' && overviewResult.status === 'rejected') {
      setError(statsResult.reason?.message || 'Dashboard data load nahi hua.');
    } else if (statsResult.status === 'rejected') {
      setError(`Stats load nahi hue: ${statsResult.reason?.message || ''}`);
    }
  }, [loadStats]);

  useEffect(() => {
    load().finally(() => setLoading(false));
    const timer = setInterval(() => load().catch(() => {}), 30000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function applyDateFilter(event) {
    event.preventDefault();
    setLoading(true);
    try {
      await loadStats(dateFrom, dateTo);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function clearDateFilter() {
    setDateFrom('');
    setDateTo('');
    setLoading(true);
    try {
      await loadStats('', '');
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const statCards = stats
    ? [
        { icon: Users, label: 'Total Customers', value: stats.total_customers ?? '—' },
        { icon: Store, label: 'Total Restaurants', value: stats.total_restaurants ?? '—' },
        { icon: ClipboardList, label: 'Total Orders', value: stats.total_orders ?? '—' },
        { icon: CalendarDays, label: "Today's Orders", value: stats.todays_orders ?? '—' },
        { icon: CheckCircle2, label: 'Completed Orders', value: stats.completed_orders ?? '—' },
        { icon: ClipboardList, label: 'Pending Orders', value: stats.pending_orders ?? '—' },
        { icon: XCircle, label: 'Cancelled Orders', value: stats.cancelled_orders ?? '—' },
        {
          icon: Wallet,
          label: 'Total Revenue',
          value: formatRs(stats.total_revenue),
          hint: stats.revenue_note || undefined,
        },
      ]
    : overview
      ? [
          { icon: Users, label: 'Total Customers', value: overview.total_customers },
          { icon: Store, label: 'Total Restaurants', value: overview.total_restaurants },
          { icon: ClipboardList, label: 'Total Orders', value: overview.total_orders },
          { icon: ClipboardList, label: 'Pending Orders', value: overview.pending_orders },
          { icon: CheckCircle2, label: 'Completed', value: overview.completed_deliveries },
          { icon: XCircle, label: 'Cancelled', value: overview.cancelled_orders },
          { icon: Wallet, label: 'Total Revenue', value: formatRs(overview.total_revenue) },
        ]
      : [];

  const riderCards = overview
    ? [
        { icon: Bike, label: 'Total Riders', value: overview.total_riders },
        { icon: Bike, label: 'Online Riders', value: overview.online_riders },
        { icon: Bike, label: 'Available Riders', value: overview.available_riders },
        { icon: Bike, label: 'Active Deliveries', value: overview.active_deliveries },
      ]
    : [];

  const dailyOrders = stats?.daily_orders || [];
  const weeklyOrders = stats?.weekly_orders || [];
  const monthlyRevenue = stats?.monthly_revenue || [];
  const statusDistribution = stats?.status_distribution || overview?.orders_by_status || [];
  const recentOrders = stats?.recent_orders || [];
  const recentCustomers = stats?.recent_customers || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-display text-3xl font-bold uppercase text-neutral-900">
            <ShieldCheck className="text-brand" /> Admin Dashboard
          </h2>
          <p className="text-sm text-neutral-500">
            {user?.name || 'Admin'} — poori platform ki live tasveer ek jagah.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/admin/reports" className="btn-ghost">Reports</Link>
          <button type="button" className="btn-ghost" onClick={() => load().catch((err) => setError(err.message))}>
            <RefreshCw size={15} /> Refresh
          </button>
        </div>
      </div>

      <form onSubmit={applyDateFilter} className="card flex flex-wrap items-end gap-3">
        <div>
          <label className="label" htmlFor="stats-from">Date From</label>
          <input id="stats-from" type="date" className="input w-auto" value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="stats-to">Date To</label>
          <input id="stats-to" type="date" className="input w-auto" value={dateTo}
            onChange={(e) => setDateTo(e.target.value)} />
        </div>
        <button type="submit" className="btn-primary">Filter Lagao</button>
        {(dateFrom || dateTo) ? (
          <button type="button" className="btn-ghost" onClick={clearDateFilter}>Clear</button>
        ) : null}
        <p className="text-xs text-neutral-400">Date range stats aur charts par apply hota hai.</p>
      </form>

      <ErrorBanner message={error} />

      {loading && !stats && !overview ? (
        <LoadingState label="Dashboard load ho raha hai..." />
      ) : statCards.length ? (
        <>
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {statCards.map((stat) => (
              <StatCard key={stat.label} {...stat} />
            ))}
            {riderCards.map((stat) => (
              <StatCard key={stat.label} {...stat} />
            ))}
          </section>

          <section className="grid gap-4 lg:grid-cols-2">
            <div className="card">
              <h3 className="mb-3 font-bold text-neutral-900">Daily Orders &amp; Revenue</h3>
              {dailyOrders.length ? (
                <ResponsiveContainer width="100%" height={280}>
                  <ComposedChart data={dailyOrders}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
                    <XAxis dataKey="date" stroke="#737373" fontSize={12} />
                    <YAxis yAxisId="left" stroke="#737373" fontSize={12} />
                    <YAxis yAxisId="right" orientation="right" stroke="#737373" fontSize={12} />
                    <Tooltip {...CHART_TOOLTIP} />
                    <Legend />
                    <Bar yAxisId="left" dataKey="orders" name="Orders" fill="#C8102E" radius={[6, 6, 0, 0]} />
                    <Line yAxisId="right" type="monotone" dataKey="revenue" name="Revenue (Rs.)" stroke="#1F1F1F" strokeWidth={2} />
                  </ComposedChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-sm text-neutral-500">Is range mein daily data nahi hai.</p>
              )}
            </div>

            <div className="card">
              <h3 className="mb-3 font-bold text-neutral-900">Orders by Status</h3>
              {statusDistribution.length ? (
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie data={statusDistribution} dataKey="count" nameKey="status"
                      innerRadius={55} outerRadius={95} paddingAngle={2}>
                      {statusDistribution.map((entry, index) => (
                        <Cell key={entry.status} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip {...CHART_TOOLTIP} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-sm text-neutral-500">Abhi orders nahi hain.</p>
              )}
            </div>

            <div className="card">
              <h3 className="mb-3 font-bold text-neutral-900">Weekly Orders</h3>
              {weeklyOrders.length ? (
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={weeklyOrders}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
                    <XAxis dataKey="week" stroke="#737373" fontSize={12} />
                    <YAxis stroke="#737373" fontSize={12} />
                    <Tooltip {...CHART_TOOLTIP} />
                    <Legend />
                    <Bar dataKey="orders" name="Orders" fill="#C8102E" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="revenue" name="Revenue (Rs.)" fill="#1F1F1F" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-sm text-neutral-500">Weekly data abhi nahi hai.</p>
              )}
            </div>

            <div className="card">
              <h3 className="mb-3 font-bold text-neutral-900">Monthly Revenue</h3>
              {monthlyRevenue.length ? (
                <ResponsiveContainer width="100%" height={260}>
                  <ComposedChart data={monthlyRevenue}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
                    <XAxis dataKey="month" stroke="#737373" fontSize={12} />
                    <YAxis stroke="#737373" fontSize={12} />
                    <Tooltip {...CHART_TOOLTIP} />
                    <Legend />
                    <Bar dataKey="revenue" name="Revenue (Rs.)" fill="#C8102E" radius={[6, 6, 0, 0]} />
                    <Line type="monotone" dataKey="orders" name="Orders" stroke="#1F1F1F" strokeWidth={2} />
                  </ComposedChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-sm text-neutral-500">Monthly revenue data abhi nahi hai.</p>
              )}
            </div>
          </section>
        </>
      ) : (
        <EmptyState title="Dashboard data nahi mila" hint="Backend chal raha hai to stats yahan aa jayenge." />
      )}

      <section className="grid gap-4 lg:grid-cols-3">
        <div className="card space-y-3 overflow-x-auto lg:col-span-2">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-neutral-900">Recent Orders</h3>
            <Link to="/admin/orders" className="text-sm font-semibold text-brand hover:underline">Saare Orders</Link>
          </div>
          {recentOrders.length ? (
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead>
                <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-red-700">
                  <th className="py-2 pr-3">Order</th>
                  <th className="py-2 pr-3">Customer</th>
                  <th className="py-2 pr-3">Restaurant</th>
                  <th className="py-2 pr-3">Total</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((order) => (
                  <tr key={order.order_id} className="border-b border-neutral-100">
                    <td className="py-2.5 pr-3 font-semibold text-neutral-900">
                      {order.order_id}
                      {order.created_at ? (
                        <span className="block text-xs font-normal text-neutral-400">{formatDate(order.created_at)}</span>
                      ) : null}
                    </td>
                    <td className="py-2.5 pr-3">{order.customer}</td>
                    <td className="py-2.5 pr-3">{order.restaurant}</td>
                    <td className="py-2.5 pr-3 text-red-700">{formatRs(order.total)}</td>
                    <td className="py-2.5"><StatusBadge status={order.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-sm text-neutral-500">Abhi koi recent order nahi hai.</p>
          )}
        </div>

        <div className="card space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-neutral-900">Recent Registrations</h3>
            <Link to="/admin/customers" className="text-sm font-semibold text-brand hover:underline">Customers</Link>
          </div>
          {recentCustomers.length ? (
            <ul className="space-y-2 text-sm">
              {recentCustomers.map((customer, index) => (
                <li key={customer.email || index} className="border-b border-neutral-100 pb-2">
                  <p className="font-semibold text-neutral-900">{customer.name}</p>
                  <p className="text-xs text-neutral-500">
                    {customer.email}
                    {customer.created_at ? ` · ${formatDate(customer.created_at)}` : ''}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-neutral-500">Abhi nayi registrations nahi hain.</p>
          )}
        </div>
      </section>

      <MapView
        title="Live Operations Map — Tamam Riders"
        restaurants={mapState.restaurants}
        riders={mapState.riders}
        deliveries={mapState.deliveries}
        height={420}
      />

      <section className="card space-y-3">
        <h3 className="font-bold text-neutral-900">Platform Activity Logs</h3>
        {logs.length ? (
          <ul className="space-y-2 text-sm">
            {logs.map((log, index) => (
              <li key={index} className="flex flex-wrap gap-x-3 gap-y-1 border-b border-neutral-100 pb-2">
                <span className="text-slate-500">{log.time}</span>
                <span className="font-semibold text-red-700">{log.actor}</span>
                <span className="text-neutral-600">{log.action}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-neutral-500">Abhi activity logs nahi hain.</p>
        )}
      </section>
    </div>
  );
}
