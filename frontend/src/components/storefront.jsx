import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BadgePercent,
  Bike,
  ChevronDown,
  Clock,
  MapPin,
  Plus,
  ShoppingBag,
  Star,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { api } from '../api.js';
import { CATEGORY_CARDS, CATERING_IMAGE, CLUB_IMAGE, categoryImage } from '../images.js';
import { restaurantIdOf, useCart } from '../context/CartContext.jsx';
import { EmptyState, formatRs } from './ui.jsx';

// Storefront ke shared tukde: pehle ye sab Customer.jsx ke ek bare page mein
// tha, ab Home / Restaurants / Offers / Recommendations pages inhein compose
// karte hain. Cart shared hai (CartContext), is liye har jagah se Add chalega.

export function useRestaurants(algorithm = 'quick') {
  const [restaurants, setRestaurants] = useState([]);
  const [sortInfo, setSortInfo] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async (algo = algorithm) => {
    const data = await api.restaurants(algo);
    setRestaurants(data.restaurants || []);
    setSortInfo(data);
    return data;
  }, [algorithm]);

  useEffect(() => {
    setLoading(true);
    reload()
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { restaurants, sortInfo, error, setError, loading, reload };
}

export function useMyOrders(pollMs = 10000) {
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    const data = await api.myOrders();
    setOrders(data.orders || []);
    return data;
  }, []);

  useEffect(() => {
    reload()
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
    if (!pollMs) return undefined;
    const timer = setInterval(() => reload().catch(() => {}), pollMs);
    return () => clearInterval(timer);
  }, [reload, pollMs]);

  return { orders, error, setError, loading, reload };
}

export function useMapState(pollMs = 10000) {
  const [mapState, setMapState] = useState({ restaurants: [], riders: [], deliveries: [] });
  const reload = useCallback(async () => {
    try {
      setMapState(await api.mapState());
    } catch {
      // Map na mile to baaki page chalta rahe.
    }
  }, []);
  useEffect(() => {
    reload();
    if (!pollMs) return undefined;
    const timer = setInterval(reload, pollMs);
    return () => clearInterval(timer);
  }, [reload, pollMs]);
  return { mapState, reload };
}

export function MenuItemRow({ restaurant, item }) {
  const { addToCart } = useCart();
  return (
    <li className="flex items-center justify-between gap-3 py-2.5">
      <img
        src={categoryImage(item.category, 200)}
        alt={item.name}
        className="h-14 w-14 shrink-0 rounded-xl object-cover"
        loading="lazy"
      />
      <div className="min-w-0 flex-1">
        <p className="font-medium text-neutral-800">{item.name}</p>
        <p className="text-xs text-neutral-500">
          {item.category ? `${item.category} · ` : ''}
          {item.description || ''}
          {item.available === false ? ' · Abhi available nahi' : ''}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <span className="font-semibold text-red-700">{formatRs(item.price)}</span>
        <button
          type="button"
          className="btn-ghost px-2.5 py-1.5"
          disabled={item.available === false}
          onClick={() => addToCart(restaurant, item)}
        >
          <Plus size={15} /> Add
        </button>
      </div>
    </li>
  );
}

export function RestaurantCard({ restaurant, onOpen }) {
  return (
    <article className="group overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-neutral-200 transition hover:-translate-y-1 hover:shadow-lg">
      <div className="relative">
        <img
          src={categoryImage(restaurant.category, 1000)}
          alt={restaurant.name}
          className="h-44 w-full object-cover transition duration-300 group-hover:scale-105"
          loading="lazy"
        />
        <span className="chip absolute right-4 top-4 bg-white">
          <Star size={13} /> {restaurant.rating ?? '—'}
        </span>
        {restaurant.featured ? (
          <span className="absolute left-4 top-4 rounded-full bg-brand px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-white">
            Featured
          </span>
        ) : null}
        {restaurant.reason ? (
          <span className="absolute bottom-3 left-4 max-w-[85%] truncate rounded-full bg-black/65 px-2.5 py-1 text-xs font-semibold text-white">
            {restaurant.reason}
          </span>
        ) : null}
      </div>
      <div className="space-y-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate text-lg font-bold text-neutral-900">{restaurant.name}</h3>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-neutral-500">
              {restaurant.area ? (
                <span className="inline-flex items-center gap-1">
                  <MapPin size={14} className="text-brand" />
                  {restaurant.area}
                </span>
              ) : null}
              {restaurant.delivery_minutes ? (
                <span className="inline-flex items-center gap-1">
                  <Clock size={14} className="text-brand" />
                  {restaurant.delivery_minutes} min
                </span>
              ) : null}
            </p>
          </div>
          <span className="chip shrink-0">{restaurant.category || 'Food'}</span>
        </div>
        <button type="button" className="btn-primary w-full" onClick={() => onOpen(restaurant)}>
          <UtensilsCrossed size={15} /> Menu Dekho
        </button>
      </div>
    </article>
  );
}

// Restaurant khulne par: view tracking POST + menu (dict mein ho to wahi,
// warna GET /restaurants/{id}/menu). Add to Cart shared cart mein jata hai.
export function RestaurantModal({ restaurant, onClose }) {
  const [menu, setMenu] = useState(restaurant?.menu || null);
  const [error, setError] = useState('');
  const viewedRef = useRef(null);

  useEffect(() => {
    if (!restaurant) return;
    setMenu(restaurant.menu || null);
    setError('');
    const id = restaurantIdOf(restaurant);
    if (id == null) return;
    if (viewedRef.current !== id) {
      viewedRef.current = id;
      api.viewRestaurant(id).catch(() => {});
    }
    if (!restaurant.menu?.length) {
      api
        .restaurantMenu(id)
        .then((data) => {
          const items =
            data?.menu || data?.items || data?.restaurant?.menu || (Array.isArray(data) ? data : []);
          setMenu(items);
        })
        .catch((err) => setError(err.message));
    }
  }, [restaurant]);

  if (!restaurant) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true">
      <div className="fs-fade-up flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        <div className="relative shrink-0">
          <img
            src={categoryImage(restaurant.category, 1200)}
            alt={restaurant.name}
            className="h-44 w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
          <button
            type="button"
            className="btn-ghost absolute right-4 top-4 px-2"
            onClick={onClose}
            aria-label="Band karo"
          >
            <X size={17} />
          </button>
          <div className="absolute bottom-0 p-5 text-white">
            <h3 className="font-display text-3xl font-bold uppercase leading-none">{restaurant.name}</h3>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 text-sm text-neutral-200">
              {restaurant.category ? <span>{restaurant.category}</span> : null}
              {restaurant.area ? (
                <span className="inline-flex items-center gap-1">
                  <MapPin size={13} /> {restaurant.area}
                </span>
              ) : null}
              {restaurant.rating ? (
                <span className="inline-flex items-center gap-1">
                  <Star size={13} /> {restaurant.rating}
                </span>
              ) : null}
              {restaurant.delivery_minutes ? (
                <span className="inline-flex items-center gap-1">
                  <Clock size={13} /> {restaurant.delivery_minutes} min
                </span>
              ) : null}
            </p>
          </div>
        </div>
        <div className="overflow-y-auto p-5">
          {error ? <p className="text-sm text-rose-700">{error}</p> : null}
          {menu === null ? (
            <p className="py-6 text-center text-sm text-neutral-500">Menu load ho raha hai...</p>
          ) : menu.length ? (
            <ul className="divide-y divide-neutral-100">
              {menu.map((item) => (
                <MenuItemRow key={item.item_id ?? item.id ?? item.name} restaurant={restaurant} item={item} />
              ))}
            </ul>
          ) : (
            <EmptyState title="Menu khaali hai" hint="Is restaurant ne abhi items nahi dalay." />
          )}
        </div>
      </div>
    </div>
  );
}

// Recommendations wala food card: image, price, rating, delivery time,
// reason/offer badge, View Details + Add to Cart.
export function FoodItemCard({ item, onViewRestaurant }) {
  const { addToCart } = useCart();
  const restaurant = {
    restaurant_id: item.restaurant_id,
    name: item.restaurant_name || 'Restaurant',
  };
  return (
    <article className="group overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-neutral-200 transition hover:-translate-y-1 hover:shadow-lg">
      <div className="relative">
        <img
          src={categoryImage(item.category, 800)}
          alt={item.name}
          className="h-40 w-full object-cover transition duration-300 group-hover:scale-105"
          loading="lazy"
        />
        {item.rating ? (
          <span className="chip absolute right-3 top-3 bg-white">
            <Star size={13} /> {item.rating}
          </span>
        ) : null}
        {item.reason ? (
          <span className="absolute bottom-3 left-3 max-w-[85%] truncate rounded-full bg-brand px-2.5 py-1 text-xs font-bold text-white">
            {item.reason}
          </span>
        ) : null}
      </div>
      <div className="space-y-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-bold leading-snug text-neutral-900">{item.name}</h3>
          <span className="shrink-0 font-bold text-red-700">{formatRs(item.price)}</span>
        </div>
        {item.description ? (
          <p className="line-clamp-2 text-sm text-neutral-500">{item.description}</p>
        ) : null}
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-500">
          {item.restaurant_name ? <span className="font-semibold text-neutral-700">{item.restaurant_name}</span> : null}
          {item.category ? <span>{item.category}</span> : null}
          {item.delivery_minutes ? (
            <span className="inline-flex items-center gap-1">
              <Clock size={12} className="text-brand" /> {item.delivery_minutes} min
            </span>
          ) : null}
          {item.order_count ? <span>{item.order_count} orders</span> : null}
        </p>
        <div className="flex gap-2 pt-1">
          <button
            type="button"
            className="btn-ghost flex-1 px-3 py-2"
            onClick={() => onViewRestaurant?.(restaurant)}
          >
            View Details
          </button>
          <button type="button" className="btn-primary flex-1 px-3 py-2" onClick={() => addToCart(restaurant, item)}>
            <Plus size={15} /> Add to Cart
          </button>
        </div>
      </div>
    </article>
  );
}

export function CategoryGrid({ active, onPick }) {
  return (
    <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
      {CATEGORY_CARDS.map((card) => (
        <button
          key={card.name}
          type="button"
          onClick={() => onPick(card.name)}
          className={`group overflow-hidden rounded-2xl bg-white text-left shadow-sm ring-1 transition hover:-translate-y-1 hover:shadow-lg ${active === card.name ? 'ring-2 ring-brand' : 'ring-neutral-200'}`}
        >
          <img src={card.image} alt={card.name} className="h-28 w-full object-cover transition duration-300 group-hover:scale-105" loading="lazy" />
          <span className="block px-4 py-3 font-display text-lg font-bold uppercase text-neutral-900">
            {card.name}
          </span>
        </button>
      ))}
    </div>
  );
}

export function HowItWorks() {
  return (
    <section className="rounded-3xl bg-white px-6 py-10 shadow-sm ring-1 ring-neutral-200 sm:px-10">
      <p className="text-center text-sm font-bold uppercase tracking-[0.2em] text-brand">Tired of going out?</p>
      <h3 className="section-title mt-1 text-center">Dinner is 3 steps away</h3>
      <div className="mt-8 grid gap-8 md:grid-cols-3">
        {[
          { icon: UtensilsCrossed, title: '1. Choose your food', text: 'Apne qareebi restaurant se menu choose karo aur cart mein daalo.' },
          { icon: ShoppingBag, title: '2. Place your order', text: 'Cash on Delivery par checkout karo, kitchen foran order accept karega.' },
          { icon: Bike, title: '3. Track your rider', text: 'Rider ka route aur order status live map par dekho, darwaze tak.' },
        ].map((step) => (
          <div key={step.title} className="text-center">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-brand">
              <step.icon size={30} />
            </span>
            <h4 className="mt-4 font-display text-2xl font-bold uppercase text-neutral-900">{step.title}</h4>
            <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-neutral-500">{step.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function OffersCards({ onVip, onUrgent, onBudget }) {
  const offers = [
    { title: 'VIP Priority Lane', text: 'VIP order sab se pehle kitchen mein jata hai, line skip karke.', action: onVip, cta: 'VIP Order Karo' },
    { title: 'Urgent Delivery', text: 'Bhook zyada hai? Urgent order kitchen line ke sab se aagay lag jata hai.', action: onUrgent, cta: 'Urgent Order Karo' },
    { title: 'Rs. 300 Ke Andar', text: 'Chai, paratha, fries aur drinks — budget friendly menu har roz.', action: onBudget, cta: 'Budget Menu Dekho' },
  ];
  return (
    <div className="mt-6 grid gap-4 md:grid-cols-3">
      {offers.map((offer) => (
        <article key={offer.title} className="rounded-2xl bg-charcoal p-6 text-white shadow-sm">
          <BadgePercent className="text-red-400" size={30} />
          <h4 className="mt-4 font-display text-2xl font-bold uppercase">{offer.title}</h4>
          <p className="mt-2 text-sm leading-relaxed text-neutral-300">{offer.text}</p>
          <button type="button" className="btn-primary mt-5" onClick={offer.action}>{offer.cta}</button>
        </article>
      ))}
    </div>
  );
}

export function CateringClub({ onOrder, onVip }) {
  return (
    <section className="grid gap-6 lg:grid-cols-2">
      <article className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-neutral-200">
        <img src={CATERING_IMAGE} alt="FoodStruct catering" className="h-52 w-full object-cover" loading="lazy" />
        <div className="p-6">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-brand">Catering</p>
          <h3 className="section-title mt-1">Feed the whole crew</h3>
          <p className="mt-3 text-sm leading-relaxed text-neutral-500">
            Office lunch, university event ya family dawat — bare orders ke liye
            restaurant se pehle coordinate karke waqt par delivery arrange hoti hai.
          </p>
          <button type="button" className="btn-primary mt-5" onClick={onOrder}>Catering Order Shuru Karo</button>
        </div>
      </article>
      <article className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-neutral-200">
        <img src={CLUB_IMAGE} alt="Club FoodStruct" className="h-52 w-full object-cover" loading="lazy" />
        <div className="p-6">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-brand">Club FoodStruct</p>
          <h3 className="section-title mt-1">Members eat first</h3>
          <p className="mt-3 text-sm leading-relaxed text-neutral-500">
            VIP members ke orders sab se pehle process hotay hain.
            Checkout par VIP tick karo aur line skip karo.
          </p>
          <button type="button" className="btn-primary mt-5" onClick={onVip}>VIP Ban Kar Order Karo</button>
        </div>
      </article>
    </section>
  );
}

export function FaqSection() {
  const [openFaq, setOpenFaq] = useState(0);
  const faqs = [
    ['Payment kaise hogi?', 'Cash on Delivery. Khana milne par rider ko cash do, koi card ya advance payment nahi.'],
    ['Order kitni dair mein aayega?', 'Har restaurant card par estimated delivery time likha hai, aam tor par 15 se 40 minute.'],
    ['Order cancel kar sakta hoon?', 'Placed ya Accepted status par cancel ho sakta hai. Preparing shuru honay ke baad nahi.'],
    ['Rider kahan hai, kaise pata chalega?', 'Track Order page par live status timeline aur map par rider ka route dikhta hai.'],
    ['VIP aur Urgent mein kya farq hai?', 'VIP order sab se pehle process hota hai, Urgent order kitchen line ke front par lagta hai.'],
  ];
  return (
    <section>
      <p className="text-sm font-bold uppercase tracking-[0.2em] text-brand">Questions?</p>
      <h3 className="section-title mt-1">Frequently asked questions</h3>
      <div className="mt-6 divide-y divide-neutral-200 rounded-3xl bg-white px-6 shadow-sm ring-1 ring-neutral-200">
        {faqs.map(([question, answer], index) => (
          <div key={question}>
            <button
              type="button"
              className="flex w-full items-center justify-between gap-4 py-5 text-left font-semibold text-neutral-900"
              onClick={() => setOpenFaq(openFaq === index ? -1 : index)}
            >
              {question}
              <ChevronDown size={19} className={`shrink-0 text-brand transition ${openFaq === index ? 'rotate-180' : ''}`} />
            </button>
            {openFaq === index ? (
              <p className="pb-5 text-sm leading-relaxed text-neutral-500">{answer}</p>
            ) : null}
          </div>
        ))}
      </div>
    </section>
  );
}
