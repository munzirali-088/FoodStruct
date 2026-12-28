import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';

// Shared cart: Restaurants, Home, Offers aur Recommendations sab ek hi cart
// use karte hain. Ek waqt mein ek hi restaurant (pehle wala rule barkarar).

const CartContext = createContext(null);

export function restaurantIdOf(restaurant) {
  return restaurant?.restaurant_id ?? restaurant?.id ?? restaurant?.restaurantId ?? null;
}

export function itemIdOf(item) {
  return item?.item_id ?? item?.id ?? null;
}

export function CartProvider({ children }) {
  const [cart, setCart] = useState({ restaurantId: null, restaurantName: '', items: {} });
  const [cartOpen, setCartOpen] = useState(false);
  const [urgent, setUrgent] = useState(false);
  const [vip, setVip] = useState(false);
  const [toast, setToast] = useState('');
  const toastTimer = useRef(null);

  const showToast = useCallback((message) => {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 3500);
  }, []);

  const addToCart = useCallback(
    (restaurant, item, quantity = 1) => {
      const restaurantId = restaurantIdOf(restaurant);
      const itemId = itemIdOf(item);
      if (restaurantId == null || itemId == null) {
        showToast('Ye item abhi cart mein nahi dal sakta.');
        return;
      }
      const normalizedItem = { ...item, item_id: itemId };
      setCart((current) => {
        if (current.restaurantId && String(current.restaurantId) !== String(restaurantId)) {
          showToast(`Cart ${restaurant.name || 'naye restaurant'} ke liye reset ho gaya, ek waqt mein ek hi restaurant.`);
          return {
            restaurantId,
            restaurantName: restaurant.name || '',
            items: { [itemId]: { item: normalizedItem, quantity } },
          };
        }
        const existing = current.items[itemId];
        showToast(`${item.name} cart mein add ho gaya.`);
        return {
          restaurantId,
          restaurantName: restaurant.name || current.restaurantName,
          items: {
            ...current.items,
            [itemId]: { item: normalizedItem, quantity: (existing?.quantity || 0) + quantity },
          },
        };
      });
    },
    [showToast],
  );

  const changeQuantity = useCallback((itemId, delta) => {
    setCart((current) => {
      const entry = current.items[itemId];
      if (!entry) return current;
      const quantity = entry.quantity + delta;
      const items = { ...current.items };
      if (quantity <= 0) delete items[itemId];
      else items[itemId] = { ...entry, quantity };
      return { ...current, items };
    });
  }, []);

  const clearCart = useCallback(() => {
    setCart({ restaurantId: null, restaurantName: '', items: {} });
    setUrgent(false);
    setVip(false);
  }, []);

  const cartItems = useMemo(() => Object.values(cart.items), [cart.items]);
  const cartTotal = cartItems.reduce((sum, entry) => sum + entry.item.price * entry.quantity, 0);
  const cartCount = cartItems.reduce((sum, entry) => sum + entry.quantity, 0);

  const value = {
    cart,
    cartItems,
    cartTotal,
    cartCount,
    cartOpen,
    setCartOpen,
    urgent,
    setUrgent,
    vip,
    setVip,
    toast,
    showToast,
    addToCart,
    changeQuantity,
    clearCart,
  };
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart CartProvider ke andar hi chalega');
  return context;
}
