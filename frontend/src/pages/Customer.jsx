// Customer storefront ab alag alag routes par hai:
//   /home            -> pages/Home.jsx
//   /restaurants     -> pages/Restaurants.jsx
//   /offers          -> pages/Offers.jsx
//   /track-order     -> pages/TrackOrder.jsx
//   /customer/orders -> pages/MyOrders.jsx
//   /recommendations -> pages/Recommendations.jsx
// Shared sections (hero cards, restaurant card/modal, offers, FAQ) aur hooks
// components/storefront.jsx mein hain, cart context/CartContext.jsx mein.
// Ye file purani import compatibility ke liye Home page re-export karti hai.
export { default } from './Home.jsx';
