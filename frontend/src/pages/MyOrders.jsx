import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, RotateCcw, Trash2 } from 'lucide-react';
import { api } from '../api.js';
import { useCart } from '../context/CartContext.jsx';
import { useMyOrders } from '../components/storefront.jsx';
import {
  EmptyState,
  ErrorBanner,
  LoadingState,
  NoticeBanner,
  OrderCard,
  PageHeader,
  formatDateTime,
  normalizeStatus,
} from '../components/ui.jsx';

const FILTERS = [
  ['all', 'Saare'],
  ['active', 'Active'],
  ['DELIVERED', 'Delivered'],
  ['CANCELLED', 'Cancelled'],
];

export default function MyOrders() {
  const { orders, error, setError, loading, reload } = useMyOrders(15000);
  const { addToCart, setCartOpen, showToast } = useCart();
  const [filter, setFilter] = useState('all');
  const [notice, setNotice] = useState('');

  const visible = useMemo(() => {
    const sorted = [...orders].sort(
      (a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0),
    );
    if (filter === 'all') return sorted;
    if (filter === 'active') {
      return sorted.filter(
        (order) => !['DELIVERED', 'CANCELLED', 'REJECTED'].includes(normalizeStatus(order.status)),
      );
    }
    return sorted.filter((order) => normalizeStatus(order.status) === filter);
  }, [orders, filter]);

  async function cancelOrder(orderId) {
    setError('');
    try {
      await api.cancelOrder(orderId);
      setNotice(`Order ${orderId} cancel ho gaya.`);
      await reload();
    } catch (err) {
      setError(err.message);
    }
  }

  function reorder(order) {
    const restaurantId = order.restaurant_id ?? order.restaurantId;
    const items = (order.items || []).filter((item) => item.item_id ?? item.id);
    if (!restaurantId || !items.length) {
      showToast('Is order ko dobara cart mein nahi dal sakte, restaurant se fresh order karo.');
      return;
    }
    items.forEach((item) =>
      addToCart(
        { restaurant_id: restaurantId, name: order.restaurant },
        { ...item, item_id: item.item_id ?? item.id, price: item.price ?? (item.subtotal || 0) / (item.quantity || 1) },
        item.quantity || 1,
      ),
    );
    setCartOpen(true);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Order history"
        title="My Orders"
        subtitle="Tumhare saare orders — active, delivered aur cancelled."
        actions={
          <>
            <Link to="/track-order" className="btn-ghost">Live Tracking</Link>
            <button type="button" className="btn-ghost" onClick={() => reload().catch((err) => setError(err.message))}>
              <RefreshCw size={15} /> Refresh
            </button>
          </>
        }
      />

      <div className="flex flex-wrap gap-2">
        {FILTERS.map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setFilter(value)}
            className={filter === value ? 'btn-primary px-3 py-1.5' : 'btn-ghost px-3 py-1.5'}
          >
            {label}
          </button>
        ))}
      </div>

      <ErrorBanner message={error} />
      <NoticeBanner message={notice} />

      {loading ? (
        <LoadingState label="Orders load ho rahe hain..." />
      ) : visible.length ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {visible.map((order) => {
            const status = normalizeStatus(order.status);
            const cancellable = ['PLACED', 'ACCEPTED'].includes(status);
            return (
              <div key={order.order_id} className="space-y-1">
                {order.created_at ? (
                  <p className="px-1 text-xs text-neutral-400">{formatDateTime(order.created_at)}</p>
                ) : null}
                <OrderCard
                  order={order}
                  actions={
                    <>
                      <button type="button" className="btn-ghost" onClick={() => reorder(order)}>
                        <RotateCcw size={15} /> Dobara Order
                      </button>
                      {cancellable ? (
                        <button type="button" className="btn-danger" onClick={() => cancelOrder(order.order_id)}>
                          <Trash2 size={15} /> Cancel
                        </button>
                      ) : null}
                    </>
                  }
                />
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState title="Is filter mein koi order nahi" hint="Restaurants se pehla order karo, history yahan banti jayegi." />
      )}
    </div>
  );
}
