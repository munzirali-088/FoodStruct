import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useCart } from '../context/CartContext.jsx';
import { FoodItemCard, OffersCards, RestaurantModal } from '../components/storefront.jsx';
import { PageHeader } from '../components/ui.jsx';

export default function Offers() {
  const navigate = useNavigate();
  const { setVip, setUrgent } = useCart();
  const [specialOffers, setSpecialOffers] = useState([]);
  const [budgetItems, setBudgetItems] = useState([]);
  const [openRestaurant, setOpenRestaurant] = useState(null);

  useEffect(() => {
    api
      .recommendations()
      .then((data) => {
        setSpecialOffers(data.special_offers || []);
        setBudgetItems(data.budget_friendly || []);
      })
      .catch(() => {
        setSpecialOffers([]);
        setBudgetItems([]);
      });
  }, []);

  const goRestaurants = (params = {}) => {
    const search = new URLSearchParams(params).toString();
    navigate(`/restaurants${search ? `?${search}` : ''}`);
  };

  return (
    <div className="space-y-10">
      <div>
        <PageHeader
          eyebrow="Limited time"
          title="Offers & Deals"
          subtitle="VIP priority, urgent delivery aur budget menu — jo chahiye choose karo."
        />
        <OffersCards
          onVip={() => { setVip(true); goRestaurants(); }}
          onUrgent={() => { setUrgent(true); goRestaurants(); }}
          onBudget={() => goRestaurants({ category: 'Sides' })}
        />
      </div>

      {specialOffers.length ? (
        <section>
          <h3 className="section-title">Special Offers</h3>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
            {specialOffers.map((item) => (
              <FoodItemCard
                key={`${item.restaurant_id}-${item.item_id ?? item.id ?? item.name}`}
                item={item}
                onViewRestaurant={setOpenRestaurant}
              />
            ))}
          </div>
        </section>
      ) : null}

      {budgetItems.length ? (
        <section>
          <h3 className="section-title">Budget Friendly</h3>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
            {budgetItems.map((item) => (
              <FoodItemCard
                key={`${item.restaurant_id}-${item.item_id ?? item.id ?? item.name}`}
                item={item}
                onViewRestaurant={setOpenRestaurant}
              />
            ))}
          </div>
        </section>
      ) : null}

      <RestaurantModal restaurant={openRestaurant} onClose={() => setOpenRestaurant(null)} />
    </div>
  );
}
