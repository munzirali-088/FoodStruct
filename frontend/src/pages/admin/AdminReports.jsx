import React, { useCallback, useEffect, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Download,
  FileDown,
  History,
  Printer,
  RefreshCw,
  Search,
  Users,
  Wallet,
  XCircle,
} from 'lucide-react';
import { api } from '../../api.js';
import {
  EmptyState,
  ErrorBanner,
  LoadingState,
  NoticeBanner,
  PageHeader,
  StatCard,
  StatusBadge,
  formatDate,
  formatDateTime,
  formatRs,
} from '../../components/ui.jsx';

const PERIODS = [
  ['daily', 'Daily'],
  ['weekly', 'Weekly'],
  ['monthly', 'Monthly'],
];

const FORMATS = [
  ['pdf', 'PDF'],
  ['docx', 'DOCX'],
  ['csv', 'CSV'],
];

export default function AdminReports() {
  const [period, setPeriod] = useState('daily');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [search, setSearch] = useState('');
  const [report, setReport] = useState(null);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState('');

  const loadReport = useCallback(
    async (overrides = {}) => {
      const params = {
        period: overrides.period ?? period,
        date_from: (overrides.dateFrom ?? dateFrom) || undefined,
        date_to: (overrides.dateTo ?? dateTo) || undefined,
        search: (overrides.search ?? search) || undefined,
      };
      const data = await api.adminReports(params);
      setReport(data);
      return data;
    },
    [period, dateFrom, dateTo, search],
  );

  const loadHistory = useCallback(async () => {
    try {
      const data = await api.adminReportHistory();
      setHistory(data.reports || []);
    } catch {
      setHistory([]);
    }
  }, []);

  useEffect(() => {
    Promise.allSettled([loadReport({ period: 'daily', dateFrom: '', dateTo: '', search: '' }), loadHistory()])
      .then(([reportResult]) => {
        if (reportResult.status === 'rejected') setError(reportResult.reason?.message || 'Report load nahi hua.');
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function applyFilters(event) {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      await loadReport();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function changePeriod(nextPeriod) {
    setPeriod(nextPeriod);
    setLoading(true);
    setError('');
    try {
      await loadReport({ period: nextPeriod });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function download(format) {
    setDownloading(format);
    setError('');
    setNotice('');
    try {
      const filename = await api.generateReport({
        period,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
        format,
      });
      setNotice(`Report download ho gaya: ${filename}`);
      await loadHistory();
    } catch (err) {
      setError(err.message);
    } finally {
      setDownloading('');
    }
  }

  async function redownload(entry) {
    setDownloading(`history-${entry.id}`);
    setError('');
    try {
      const filename = await api.downloadReportFromHistory(entry.id, entry.filename);
      setNotice(`Report dobara download ho gaya: ${filename}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setDownloading('');
    }
  }

  const summary = report?.summary || {};
  const summaryCards = [
    { icon: ClipboardList, label: 'Orders', value: summary.orders ?? '—' },
    { icon: Wallet, label: 'Revenue', value: summary.revenue != null ? formatRs(summary.revenue) : '—' },
    { icon: CheckCircle2, label: 'Completed', value: summary.completed ?? '—' },
    { icon: ClipboardList, label: 'Pending', value: summary.pending ?? '—' },
    { icon: XCircle, label: 'Cancelled', value: summary.cancelled ?? '—' },
    { icon: Users, label: 'Active Customers', value: summary.customers_active ?? '—' },
    { icon: Users, label: 'New Customers', value: summary.new_customers ?? '—' },
  ];

  return (
    <div className="space-y-6">
      <div className="no-print">
        <PageHeader
          eyebrow="Admin"
          title="Reports"
          subtitle="Daily, weekly aur monthly reports — print karo ya PDF / DOCX / CSV download karo."
          actions={
            <>
              <button type="button" className="btn-ghost" onClick={() => window.print()}>
                <Printer size={15} /> Print
              </button>
              {FORMATS.map(([format, label]) => (
                <button
                  key={format}
                  type="button"
                  className="btn-primary"
                  disabled={Boolean(downloading)}
                  onClick={() => download(format)}
                >
                  <FileDown size={15} />
                  {downloading === format ? 'Ban raha hai...' : label}
                </button>
              ))}
            </>
          }
        />
      </div>

      <div className="no-print card space-y-4">
        <div className="flex flex-wrap gap-2">
          {PERIODS.map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => changePeriod(value)}
              className={period === value ? 'btn-primary px-4 py-2' : 'btn-ghost px-4 py-2'}
            >
              <CalendarDays size={15} /> {label}
            </button>
          ))}
        </div>
        <form onSubmit={applyFilters} className="flex flex-wrap items-end gap-3">
          <div>
            <label className="label" htmlFor="report-from">Date From</label>
            <input id="report-from" type="date" className="input w-auto" value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="report-to">Date To</label>
            <input id="report-to" type="date" className="input w-auto" value={dateTo}
              onChange={(e) => setDateTo(e.target.value)} />
          </div>
          <div className="min-w-56 flex-1">
            <label className="label" htmlFor="report-search">Search</label>
            <div className="flex items-center gap-2">
              <Search size={15} className="shrink-0 text-brand" />
              <input
                id="report-search"
                className="input"
                placeholder="Restaurant, item ya customer dhoondho..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          <button type="submit" className="btn-primary">Report Banao</button>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => {
              setDateFrom('');
              setDateTo('');
              setSearch('');
              loadReport({ dateFrom: '', dateTo: '', search: '' }).catch((err) => setError(err.message));
            }}
          >
            <RefreshCw size={15} /> Reset
          </button>
        </form>
      </div>

      <div className="no-print space-y-3">
        <ErrorBanner message={error} />
        <NoticeBanner message={notice} />
      </div>

      {loading ? (
        <LoadingState label="Report load ho raha hai..." />
      ) : report ? (
        <div className="print-area space-y-6">
          <div className="hidden print:block">
            <h1 className="font-display text-3xl font-bold uppercase">
              Food<span className="text-brand">Struct</span> — {period} Report
            </h1>
            <p className="text-sm text-neutral-500">
              {report.from ? formatDate(report.from) : ''} — {report.to ? formatDate(report.to) : ''}
              {' · '}Generated {formatDateTime(new Date().toISOString())}
            </p>
          </div>

          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {summaryCards.map((card) => (
              <StatCard key={card.label} {...card} />
            ))}
          </section>

          <section className="card overflow-x-auto">
            <h3 className="mb-3 font-bold capitalize text-neutral-900">{period} Breakdown</h3>
            {report.rows?.length ? (
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead>
                  <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-red-700">
                    <th className="py-2 pr-3">Period</th>
                    <th className="py-2 pr-3">Orders</th>
                    <th className="py-2 pr-3">Revenue</th>
                    <th className="py-2 pr-3">Completed</th>
                    <th className="py-2 pr-3">Pending</th>
                    <th className="py-2">Cancelled</th>
                  </tr>
                </thead>
                <tbody>
                  {report.rows.map((row, index) => (
                    <tr key={`${row.label}-${index}`} className="border-b border-neutral-100">
                      <td className="py-2.5 pr-3 font-semibold text-neutral-900">{row.label}</td>
                      <td className="py-2.5 pr-3">{row.orders}</td>
                      <td className="py-2.5 pr-3 text-red-700">{formatRs(row.revenue)}</td>
                      <td className="py-2.5 pr-3">{row.completed}</td>
                      <td className="py-2.5 pr-3">{row.pending}</td>
                      <td className="py-2.5">{row.cancelled}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="text-sm text-neutral-500">Is period mein data nahi hai.</p>
            )}
          </section>

          <section className="grid gap-4 lg:grid-cols-2">
            <div className="card overflow-x-auto">
              <h3 className="mb-3 font-bold text-neutral-900">Restaurant Performance</h3>
              {report.restaurant_performance?.length ? (
                <table className="w-full min-w-[360px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-red-700">
                      <th className="py-2 pr-3">Restaurant</th>
                      <th className="py-2 pr-3">Orders</th>
                      <th className="py-2">Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.restaurant_performance.map((row, index) => (
                      <tr key={`${row.restaurant}-${index}`} className="border-b border-neutral-100">
                        <td className="py-2.5 pr-3 font-semibold text-neutral-900">{row.restaurant}</td>
                        <td className="py-2.5 pr-3">{row.orders}</td>
                        <td className="py-2.5 text-red-700">{formatRs(row.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="text-sm text-neutral-500">Restaurant data nahi hai.</p>
              )}
            </div>

            <div className="card overflow-x-auto">
              <h3 className="mb-3 font-bold text-neutral-900">Popular Items</h3>
              {report.popular_items?.length ? (
                <table className="w-full min-w-[360px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-red-700">
                      <th className="py-2 pr-3">Item</th>
                      <th className="py-2 pr-3">Quantity</th>
                      <th className="py-2">Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.popular_items.map((row, index) => (
                      <tr key={`${row.item}-${index}`} className="border-b border-neutral-100">
                        <td className="py-2.5 pr-3 font-semibold text-neutral-900">{row.item}</td>
                        <td className="py-2.5 pr-3">{row.quantity}</td>
                        <td className="py-2.5 text-red-700">{formatRs(row.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="text-sm text-neutral-500">Item data nahi hai.</p>
              )}
            </div>
          </section>

          {report.status_summary?.length ? (
            <section className="card">
              <h3 className="mb-3 font-bold text-neutral-900">Order Status Summary</h3>
              <div className="flex flex-wrap gap-3">
                {report.status_summary.map((entry) => (
                  <span key={entry.status} className="flex items-center gap-2">
                    <StatusBadge status={entry.status} />
                    <strong className="text-neutral-900">{entry.count}</strong>
                  </span>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      ) : (
        <EmptyState title="Report nahi mila" hint="Backend chal raha hai? Filters badal kar dobara try karo." />
      )}

      <section className="no-print card space-y-3 overflow-x-auto">
        <h3 className="flex items-center gap-2 font-bold text-neutral-900">
          <History size={17} className="text-brand" /> Report History
        </h3>
        {history.length ? (
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-red-700">
                <th className="py-2 pr-3">File</th>
                <th className="py-2 pr-3">Period</th>
                <th className="py-2 pr-3">Range</th>
                <th className="py-2 pr-3">Format</th>
                <th className="py-2 pr-3">Created</th>
                <th className="py-2 pr-3">By</th>
                <th className="py-2">Download</th>
              </tr>
            </thead>
            <tbody>
              {history.map((entry) => (
                <tr key={entry.id} className="border-b border-neutral-100">
                  <td className="py-2.5 pr-3 font-semibold text-neutral-900">{entry.filename || `Report #${entry.id}`}</td>
                  <td className="py-2.5 pr-3 capitalize">{entry.period}</td>
                  <td className="py-2.5 pr-3">
                    {entry.date_from ? formatDate(entry.date_from) : '—'} — {entry.date_to ? formatDate(entry.date_to) : '—'}
                  </td>
                  <td className="py-2.5 pr-3 uppercase">{entry.format}</td>
                  <td className="py-2.5 pr-3">{formatDateTime(entry.created_at)}</td>
                  <td className="py-2.5 pr-3">{entry.created_by || '—'}</td>
                  <td className="py-2.5">
                    <button
                      type="button"
                      className="btn-ghost px-3 py-1.5"
                      disabled={downloading === `history-${entry.id}`}
                      onClick={() => redownload(entry)}
                    >
                      <Download size={14} />
                      {downloading === `history-${entry.id}` ? 'Aa raha hai...' : 'Download'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="text-sm text-neutral-500">
            Abhi koi report generate nahi hua. Upar PDF / DOCX / CSV dabao, history yahan banti jayegi.
          </p>
        )}
      </section>
    </div>
  );
}
