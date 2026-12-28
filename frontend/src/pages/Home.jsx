import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, ShoppingCart, Sparkles } from 'lucide-react';
import { api } from '../api.js';
import { HERO_IMAGE } from '../images.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import {
  CateringClub,
  CategoryGrid,
  FaqSection,
  HowItWorks,
  OffersCards,
  RestaurantCard,
  RestaurantModal,
  useRestaurants,
} from '../components/storefront.jsx';
import { ErrorBanner, formatRs } from '../components/ui.jsx';

export default function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { cartCount, cartTotal, setCartOpen, setVip, setUrgent } = useCart();
  const { restaurants, error } = useRestaurants();
  const [keyword, setKeyword] = useState('');
  const [featured, setFeatured] = useState([]);
  const [openRestaurant, setOpenRestaurant] = useState(null);

  // Featured/popular: recommendations se lo, na mile to top-rated restaurants.
  useEffect(() => {
    api
      .recommendations()
      .then((data) => {
        const picks =
          data.featured_restaurants?.length
            ? data.featured_restaurants
            : data.popular_near_you?.length
              ? data.popular_near_you
              : data.recommended_restaurants || [];
        setFeatured(picks.slice(0, 4));
      })
      .catch(() => setFeatured([]));
  }, []);

  const popular = featured.length
    ? featured
    : [...restaurants].sort((a, b) => (b.rating || 0) - (a.rating || 0)).slice(0, 4);

  const goRestaurants = (params = {}) => {
    const search = new URLSearchParams(params).toString();
    navigate(`/restaurants${search ? `?${search}` : ''}`);
  };

  return (
    <div className="space-y-14">
      <section className="relative overflow-hidden rounded-3xl shadow-sm">
        <img src={HERO_IMAGE} alt="FoodStruct fresh food" className="h-[480px] w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/45 to-transparent" />
        <div className="absolute inset-0 flex items-center">
          <div className="max-w-2xl px-6 text-white sm:px-10">
            <p className="text-sm font-bold uppercase tracking-[0.25em] text-red-300">
              Assalamualaikum {user?.name || 'Customer'}
            </p>
            <h2 className="mt-3 font-display text-5xl font-bold uppercase leading-[0.95] sm:text-6xl">
              Find a restaurant that delivers near you
            </h2>
            <p className="mt-4 max-w-lg text-base text-neutral-200">
              Burgers, biryani, pizza aur karrak chai — garam khana, tez delivery,
              aur rider ki live tracking, sab ek hi jagah.
            </p>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                goRestaurants(keyword.trim() ? { keyword: keyword.trim() } : {});
              }}
              className="mt-6 flex max-w-lg overflow-hidden rounded-full bg-white p-1.5 shadow-xl"
            >
              <input
                className="min-w-0 flex-1 px-4 text-sm text-neutral-900 outline-none"
                placeholder="Biryani, burger, pizza dhoondho..."
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
              />
              <button type="submit" className="btn-primary shrink-0">
                <Search size={16} /> Search
              </button>
            </form>
            <div className="mt-5 flex flex-wrap gap-3">
              <button type="button" className="btn-primary px-7 py-3 text-base" onClick={() => goRestaurants()}>
                Order Now
              </button>
              <button type="button" className="btn-ghost px-6 py-3" onClick={() => setCartOpen(true)}>
                <ShoppingCart size={17} /> Cart ({cartCount}) · {formatRs(cartTotal)}
              </button>
            </div>
          </div>
        </div>
      </section>

      <ErrorBanner message={error} />

      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-brand">Explore the menu</p>
            <h3 className="section-title mt-1">What are you craving?</h3>
          </div>
          <button type="button" className="btn-ghost" onClick={() => goRestaurants()}>
            Full Menu Dekho
          </button>
        </div>
        <CategoryGrid onPick={(name) => goRestaurants({ category: name })} />
      </section>

      {popular.length ? (
        <section>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="flex items-center gap-1 text-sm font-bold uppercase tracking-[0.2em] text-brand">
                <Sparkles size={15} /> {featured.length ? 'Featured & popular' : 'Top rated'}
              </p>
              <h3 className="section-title mt-1">Popular near you</h3>
            </div>
            <Link to="/recommendations" className="btn-ghost">Recommendations Dekho</Link>
          </div>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
            {popular.map((restaurant) => (
              <RestaurantCard
                key={restaurant.restaurant_id ?? restaurant.id ?? restaurant.name}
                restaurant={restaurant}
                onOpen={setOpenRestaurant}
              />
            ))}
          </div>
        </section>
      ) : null}

      <HowItWorks />

      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-brand">Limited time</p>
            <h3 className="section-title mt-1">Offers &amp; Deals</h3>
          </div>
          <Link to="/offers" className="btn-ghost">Saari Offers</Link>
        </div>
        <OffersCards
          onVip={() => { setVip(true); goRestaurants(); }}
          onUrgent={() => { setUrgent(true); goRestaurants(); }}
          onBudget={() => goRestaurants({ category: 'Sides' })}
        />
      </section>

      <CateringClub
        onOrder={() => goRestaurants()}
        onVip={() => { setVip(true); goRestaurants(); }}
      />

      <FaqSection />

      <RestaurantModal restaurant={openRestaurant} onClose={() => setOpenRestaurant(null)} />
    </div>
  );
}
