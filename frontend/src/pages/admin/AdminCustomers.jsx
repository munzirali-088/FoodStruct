import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw, Search, Users, Wallet } from 'lucide-react';
import { api } from '../../api.js';
import {
  EmptyState,
  ErrorBanner,
  LoadingState,
  PageHeader,
  StatCard,
  formatDate,
  formatRs,
  initialsOf,
} from '../../components/ui.jsx';

export default function AdminCustomers() {
  const [customers, setCustomers] = useState([]);
  const [keyword, setKeyword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const data = await api.adminCustomers();
    setCustomers(data.customers || []);
  }, []);

  useEffect(() => {
    load()
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [load]);

  const visible = useMemo(() => {
    const needle = keyword.trim().toLowerCase();
    if (!needle) return customers;
    return customers.filter((customer) =>
      [customer.name, customer.email, customer.phone]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(needle)),
    );
  }, [customers, keyword]);

  const totalSpent = customers.reduce((sum, customer) => sum + (customer.total_spent || 0), 0);
  const totalOrders = customers.reduce((sum, customer) => sum + (customer.order_count || 0), 0);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin"
        title="Customer Management"
        subtitle="Registered customers, unke orders aur total spending."
        actions={
          <button type="button" className="btn-ghost" onClick={() => load().catch((err) => setError(err.message))}>
            <RefreshCw size={15} /> Refresh
          </button>
        }
      />

      <section className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={Users} label="Total Customers" value={customers.length} />
        <StatCard label="Total Orders (customers)" value={totalOrders} />
        <StatCard icon={Wallet} label="Total Spent" value={formatRs(totalSpent)} />
      </section>

      <div className="card flex items-center gap-2">
        <Search size={16} className="shrink-0 text-brand" />
        <input
          className="input border-0 focus:ring-0"
          placeholder="Naam, email ya phone dhoondho..."
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
        />
      </div>

      <ErrorBanner message={error} />

      {loading ? (
        <LoadingState label="Customers load ho rahe hain..." />
      ) : visible.length ? (
        <section className="card overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-red-700">
                <th className="py-2 pr-3">Customer</th>
                <th className="py-2 pr-3">Phone</th>
                <th className="py-2 pr-3">Joined</th>
                <th className="py-2 pr-3">Orders</th>
                <th className="py-2">Total Spent</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((customer, index) => (
                <tr key={customer.email || index} className="border-b border-neutral-100">
                  <td className="py-3 pr-3">
                    <span className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-50 text-xs font-bold text-brand">
                        {initialsOf(customer.name)}
                      </span>
                      <span>
                        <span className="block font-semibold text-neutral-900">{customer.name}</span>
                        <span className="block text-xs text-neutral-500">{customer.email}</span>
                      </span>
                    </span>
                  </td>
                  <td className="py-3 pr-3">{customer.phone || '—'}</td>
                  <td className="py-3 pr-3">{formatDate(customer.created_at)}</td>
                  <td className="py-3 pr-3">{customer.order_count ?? '—'}</td>
                  <td className="py-3 font-semibold text-red-700">
                    {customer.total_spent != null ? formatRs(customer.total_spent) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : (
        <EmptyState title="Customers nahi mile" hint="Search badal kar dekho, ya backend check karo." />
      )}
    </div>
  );
}
