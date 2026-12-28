import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, Trash2 } from 'lucide-react';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import MapView from '../components/MapView.jsx';
import { useMapState } from '../components/storefront.jsx';
import { EmptyState, ErrorBanner, NoticeBanner, OrderCard, PageHeader, normalizeStatus } from '../components/ui.jsx';

// Live tracking: role ke hisaab se orders aate hain — customer ke apne,
// rider ki deliveries, owner ke restaurant orders, admin ke saare orders.
export default function TrackOrder() {
  const { role } = useAuth();
  const { mapState, reload: reloadMap } = useMapState(10000);
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadOrders = useCallback(async () => {
    let data;
    if (role === 'rider') data = await api.riderDeliveries();
    else if (role === 'restaurant') data = await api.restaurantOrders();
    else if (role === 'admin') data = await api.adminOrders();
    else data = await api.myOrders();
    setOrders(data.orders || data.deliveries || []);
  }, [role]);

  useEffect(() => {
    loadOrders().catch((err) => setError(err.message));
    const timer = setInterval(() => loadOrders().catch(() => {}), 10000);
    return () => clearInterval(timer);
  }, [loadOrders]);

  async function cancelOrder(orderId) {
    setError('');
    try {
      await api.cancelOrder(orderId);
      setNotice(`Order ${orderId} cancel ho gaya.`);
      await loadOrders();
    } catch (err) {
      setError(err.message);
    }
  }

  const active = orders.filter(
    (order) => !['DELIVERED', 'CANCELLED', 'REJECTED'].includes(normalizeStatus(order.status)),
  );
  const shown = active.length ? active : orders;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Live tracking"
        title="Track Order"
        subtitle="Order status aur rider ki location har 10 second mein refresh hoti hai."
        actions={
          <>
            {role === 'customer' ? (
              <Link to="/customer/orders" className="btn-ghost">Order History</Link>
            ) : null}
            <button
              type="button"
              className="btn-ghost"
              onClick={() => Promise.all([loadOrders(), reloadMap()]).catch((err) => setError(err.message))}
            >
              <RefreshCw size={15} /> Refresh
            </button>
          </>
        }
      />

      <ErrorBanner message={error} />
      <NoticeBanner message={notice} />

      {shown.length ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {shown.map((order) => {
            const status = normalizeStatus(order.status);
            const cancellable = role === 'customer' && ['PLACED', 'ACCEPTED'].includes(status);
            return (
              <OrderCard
                key={order.order_id}
                order={order}
                actions={
                  cancellable ? (
                    <button type="button" className="btn-danger" onClick={() => cancelOrder(order.order_id)}>
                      <Trash2 size={15} /> Order cancel karo
                    </button>
                  ) : null
                }
              />
            );
          })}
        </div>
      ) : (
        <EmptyState
          title="Abhi koi active order nahi"
          hint={role === 'customer' ? 'Restaurants se khana cart mein daal kar pehla order karo.' : 'Naya order aate hi yahan dikhega.'}
        />
      )}

      <section className="space-y-3">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-brand">Locations</p>
          <h3 className="section-title mt-1">Riders near you</h3>
          <p className="mt-2 text-sm text-neutral-500">
            Main Bazaar, College Road, University Road, Bus Stand aur Hostel Block A
            mein delivery available hai. Demo mein rider location simulated GPS hai.
          </p>
        </div>
        <MapView
          title="Rider Live Map"
          restaurants={mapState.restaurants}
          riders={mapState.riders}
          deliveries={mapState.deliveries}
        />
      </section>
    </div>
  );
}
