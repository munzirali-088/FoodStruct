# FoodStruct Frontend

React + Vite + Tailwind CSS + Leaflet (OpenStreetMap) + Recharts + Lucide icons.
Dark cyan theme, chaar role dashboards (Customer, Restaurant Owner, Delivery
Rider, Super Admin) aur DSA Engine Room.

## Chalana

Pehle backend (project root se):

```
uvicorn api:app --reload
```

Phir frontend:

```
cd frontend
npm install
npm run dev
```

Browser mein `http://127.0.0.1:5173` kholo. Frontend `/api` se baat karta
hai, Vite proxy usay `http://127.0.0.1:8000` par bhej deta hai.

Build check:

```
npm run build
```

## Demo accounts

- Customer: customer@foodstruct.pk / customer123
- Restaurant Owner: owner@foodstruct.pk / owner123
- Delivery Rider: rider@foodstruct.pk / rider123
- Super Admin: admin@foodstruct.pk / admin123

Login screen par demo buttons se ek click mein login ho jata hai.
Backend band ho to login screen saaf message degi, lekin DSA Engine Room
local JS fallback se phir bhi chalega.

Note: rider locations demo mein simulated GPS hain, asal GPS nahi.
