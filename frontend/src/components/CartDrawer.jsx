import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Minus, Plus, ShoppingCart, X } from 'lucide-react';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { isDsaModeOn, useDsaMode } from '../settings.js';
import { EmptyState, ErrorBanner, formatRs } from './ui.jsx';

// Shared cart drawer: har page se khulta hai (topbar cart button / toast).
// Checkout flow pehle jaisa hi hai — Cash on Delivery, urgent/VIP flags,
// DSA ON ho to order notice mein DSA detail bhi aati hai.
export default function CartDrawer() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const dsaMode = useDsaMode();
  const {
    cart,
    cartItems,
    cartTotal,
    cartOpen,
    setCartOpen,
    changeQuantity,
    clearCart,
    urgent,
    setUrgent,
    vip,
    setVip,
    showToast,
  } = useCart();
  const [address, setAddress] = useState(user?.address || '');
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user?.address && !address) setAddress(user.address);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.address]);

  useEffect(() => {
    if (!cartOpen) return;
    api
      .addresses()
      .then((data) => setSavedAddresses(data.addresses || []))
      .catch(() => setSavedAddresses([]));
  }, [cartOpen]);

  if (!cartOpen) return null;

  async function checkout() {
    if (!cart.restaurantId || !cartItems.length) return;
    setBusy(true);
    setError('');
    try {
      const data = await api.placeOrder({
        restaurant_id: cart.restaurantId,
        items: cartItems.map((entry) => ({
          item_id: entry.item.item_id,
          quantity: entry.quantity,
        })),
        urgent,
        vip,
        address,
        payment_method: 'Cash on Delivery',
      });
      showToast(
        isDsaModeOn() && data.dsa_used
          ? `Order ${data.order.order_id} place ho gaya. DSA: ${data.dsa_used}`
          : `Order ${data.order.order_id} place ho gaya.`,
      );
      clearCart();
      setCartOpen(false);
      navigate('/track-order');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50" role="dialog" aria-modal="true">
      <div className="fs-slide-in flex h-full w-full max-w-md flex-col gap-4 overflow-y-auto bg-white p-5 shadow-2xl">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-lg font-bold text-neutral-900">
            <ShoppingCart size={19} className="text-brand" />
            Cart {cart.restaurantName ? `· ${cart.restaurantName}` : ''}
          </h3>
          <button type="button" className="btn-ghost px-2" onClick={() => setCartOpen(false)} aria-label="Cart band karo">
            <X size={17} />
          </button>
        </div>

        <ErrorBanner message={error} />

        {cartItems.length ? (
          <>
            <ul className="space-y-3">
              {cartItems.map((entry) => (
                <li key={entry.item.item_id} className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-medium">{entry.item.name}</p>
                    <p className="text-xs text-neutral-500">{formatRs(entry.item.price)} each</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button type="button" className="btn-ghost px-2 py-1" onClick={() => changeQuantity(entry.item.item_id, -1)} aria-label="Quantity kam karo">
                      <Minus size={14} />
                    </button>
                    <span className="w-6 text-center font-semibold">{entry.quantity}</span>
                    <button type="button" className="btn-ghost px-2 py-1" onClick={() => changeQuantity(entry.item.item_id, 1)} aria-label="Quantity barhao">
                      <Plus size={14} />
                    </button>
                    <span className="w-20 text-right font-semibold text-red-700">
                      {formatRs(entry.item.price * entry.quantity)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>

            <div>
              <label className="label" htmlFor="delivery-address">Delivery address</label>
              {savedAddresses.length ? (
                <select
                  className="input mb-2"
                  defaultValue=""
                  onChange={(event) => {
                    if (event.target.value) setAddress(event.target.value);
                  }}
                  aria-label="Saved address choose karo"
                >
                  <option value="">Saved address choose karo...</option>
                  {savedAddresses.map((entry) => (
                    <option key={entry.id} value={entry.address}>
                      {entry.label}: {entry.address}
                    </option>
                  ))}
                </select>
              ) : null}
              <input
                id="delivery-address"
                className="input"
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                placeholder="Hostel Block A"
              />
            </div>
            <div className="flex flex-wrap gap-4 text-sm">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={urgent} onChange={(e) => setUrgent(e.target.checked)} />
                Urgent{dsaMode ? ' (Deque front)' : ' delivery'}
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={vip} onChange={(e) => setVip(e.target.checked)} />
                VIP{dsaMode ? ' (Priority Queue)' : ' priority'}
              </label>
            </div>
            <div className="rounded-xl bg-red-50 px-3 py-2 text-sm">
              Payment: <strong>Cash on Delivery</strong>
            </div>
            <div className="flex justify-between text-lg font-bold">
              <span>Total</span>
              <span className="text-red-700">{formatRs(cartTotal)}</span>
            </div>
            <button type="button" className="btn-primary w-full" disabled={busy} onClick={checkout}>
              {busy ? 'Order ho raha hai...' : 'Checkout — Order place karo'}
            </button>
          </>
        ) : (
          <EmptyState title="Cart khaali hai" hint="Menu se Add dabao, item yahan aa jayega." />
        )}
      </div>
    </div>
  );
}
