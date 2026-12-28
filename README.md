# FoodStruct

**Smart Food Delivery System Powered by Data Structures**

Foodpanda jaisa food delivery system, lekin har kaam ke peeche ek data
structure hai, aur wo data structure khud implement ki gayi hai.

## Phase 1 (Python Core) - complete

| Data Structure | FoodStruct mein kaam |
|---|---|
| Dynamic Array | Restaurants aur menu items ki list |
| Linked List | Cart ke items ki chain |
| Stack | Cart ka Undo (last action wapas) |
| Queue | Kitchen ke orders, FIFO |
| Hash Table | Order ID se order foran dhoondhna |

Models: Customer, Restaurant, MenuItem, Rider, Order.

## Phase 2 - complete

| Data Structure | FoodStruct mein kaam |
|---|---|
| Doubly Linked List | Order tracking history, aage aur peeche |
| Circular Linked List | Riders ki round-robin bari |
| Deque | Urgent order front, normal order back |
| Priority Queue | VIP orders sab se pehle (binary heap) |

Kitchen ka order: pehle VIP, phir urgent, phir normal FIFO.

## Phase 3 - complete

- **9 Sorting algorithms:** Bubble, Selection, Insertion, Merge, Quick,
  Heap, Shell, Counting, Radix. Restaurants rating se, menu price se sort,
  har algorithm comparisons/swaps bhi gin kar deta hai.
- **Searching:** Linear Search (naam se item), Binary Search (sorted menu
  mein price), dono steps gin kar dete hain.
- **BST:** Menu prices ka index, inorder se sorted prices, range search.
- **AVL Tree:** Wahi index balanced, rotations ke saath. Sorted prices
  add honay par bhi height chhoti rehti hai, searching O(log n).

## Phase 4 - complete

- **Graph:** Shehar ke areas nodes hain, roads edges, har road ki
  distance km mein hai.
- **BFS:** Qareeb tareen areas pehle, sab se kam stops wala rasta,
  delivery zone (kitne stops ke andar delivery ho sakti hai).
- **DFS:** Ek rasta gehra explore karna, tamam possible routes.
- **Dijkstra:** Sab se kam distance (km) wala rider route, Priority
  Queue ke saath. Customer ke sab se qareeb restaurant bhi isi se.

Is ke saath FoodStruct ki saari 12 data structures chal rahi hain.

## Phase 5 - complete

- **SQLite database:** Restaurants, menu, customers, riders, orders,
  order items, status history aur roads `data/foodstruct.db` mein
  save hoti hain. Program band karke dobara kholo, data waisa hi milega.
  Jo order Placed tha, wo kitchen line mein wapas lag jata hai.
- **FastAPI backend:** `api.py` mein tamam endpoints hain. Har jawab
  mein `dsa_used` bhi aata hai ke peeche konsi data structure chali.

Backend chalana:

```
pip install -r requirements.txt
uvicorn api:app --reload
```

Phir browser mein `http://127.0.0.1:8000/docs` kholo, wahan se
har endpoint test kar sakte ho.

## Chalana

```
python main.py --demo
```

Demo ke baad khud order karne ke liye:

```
python main.py
```

Tests:

```
python -m unittest discover -s tests
```

## Files

- `foodstruct/data_structures.py` - Phase 1 + Phase 2 ki saari data structures
- `foodstruct/models.py` - Customer, Restaurant, MenuItem, Rider, Order
- `foodstruct/algorithms.py` - 9 Sorting, Linear/Binary Search, BST, AVL
- `foodstruct/graph.py` - City Graph, BFS, DFS, Dijkstra
- `foodstruct/system.py` - Cart (Undo ke saath) aur poora order flow
- `foodstruct/database.py` - SQLite save/load
- `foodstruct/seed.py` - Demo data (4 restaurants, map, riders)
- `api.py` - FastAPI backend endpoints
- `main.py` - Demo aur menu
- `tests/test_foodstruct.py` - Tests

## Aage ke phases

- Phase 6: React website + DSA Mode
- Phase 7: Final demo, deploy, viva tayyari

## Master Prompt version - complete platform

Ab FoodStruct sirf DSA demo nahi, poora food delivery platform hai:

- **4 roles:** Customer, Restaurant Owner, Delivery Rider, Super Admin,
  har ek ka apna dashboard, login/register, password hashing (PBKDF2),
  role-based permissions backend par check hoti hain.
- **Order lifecycle:** Placed -> Accepted -> Preparing -> Ready for
  Pickup -> Picked Up -> On the Way -> Delivered, saath Rejected aur
  Cancelled. Ghalat transition backend rok deta hai.
- **Smart Rider Assignment:** Distance (Dijkstra) + workload - priority
  score, Priority Queue se best rider, wajah likh kar milti hai.
- **Live map:** Leaflet + OpenStreetMap par restaurants, riders aur
  delivery routes. Demo mein simulated GPS hai.
- **DSA Engine Room:** Har structure ko input de kar chala sakte ho,
  steps, state aur complexity ke saath.
- **DSA Mode ON/OFF button:** Upar topbar mein `DSA ON/OFF` button hai
  (Settings mein bhi yahi toggle hai). OFF karne se DSA Engine Room,
  algorithm selector aur saare DSA badges hide ho jate hain, website
  aam food delivery site lagti hai. Local `npm run dev` mein default
  ON hai (viva/demo ke liye), deploy/production build mein default OFF
  hai taake public website par DSA cheezein show na hon. Deploy par ON
  chahiye to `frontend/.env` mein `VITE_DSA_MODE=true` set kar do.
- **Database:** SQLite + SQLAlchemy, 14 tables (users, orders, reviews,
  notifications, activity logs, payments waghera).

Demo accounts:
- customer@foodstruct.pk / customer123
- owner@foodstruct.pk / owner123
- rider@foodstruct.pk / rider123
- admin@foodstruct.pk / admin123

Poora system chalana:

```
pip install -r requirements.txt
uvicorn api:app --reload
```

Doosri terminal mein:

```
cd frontend
npm install
npm run dev
```

Phir browser mein http://127.0.0.1:5173 kholo.
Presentation aur viva ki tayyari PRESENTATION.md mein hai.

## Complete Application Upgrade - sidebar, reports, recommendations

- **Left sidebar navigation:** Top nav ki jagah fixed left sidebar hai
  (collapsible icon-only mode, mobile par slide-out drawer), har role ka
  apna menu, Lucide icons aur active page highlighting ke saath.
- **Real routes:** Har page ka apna URL hai (`/home`, `/restaurants`,
  `/offers`, `/track-order`, `/recommendations`, `/profile`,
  `/customer/orders`, `/admin/dashboard`, `/admin/reports`,
  `/dsa-engine-room`, `/settings` waghera). Customer `/admin/*` URL type
  karke bhi admin page nahi khol sakta, backend bhi har admin endpoint
  par 403 deta hai. Deploy par backend khud SPA fallback deta hai
  (har browser route -> `index.html`), refresh par 404 nahi aata.
- **Customer profile:** Avatar, naam/email/phone, Edit Profile (database
  mein save), Saved Addresses CRUD, My Orders / Order History, Track
  Order. Customer sirf apna data dekhta hai.
- **Admin Dashboard:** Saare numbers asal database se aate hain (total
  customers/restaurants/orders, aaj ke orders, completed/pending/
  cancelled, total revenue = Delivered orders ka sum), daily/weekly/
  monthly charts, order status pie, recent orders aur recent
  registrations, date-range filter ke saath. Restaurant, Customer aur
  Order Management pages bhi hain (approve, featured toggle, rider
  assign - manual ya Smart Assignment auto).
- **Reports (Admin):** Daily / Weekly / Monthly reports asal records se
  banti hain: orders, revenue, completed/pending/cancelled, restaurant
  performance, popular items, status summary. Date range + search,
  Print, aur **PDF / DOCX / CSV download** (reportlab + python-docx).
  Har generated report ka record database mein save hota hai, history
  se dobara download ho sakti hai.
- **Recommendations:** `/recommendations` page par Recommended
  Restaurants/Items, Popular Near You, Trending, Most Ordered, Best
  Rated, Budget-Friendly, Special Offers aur Recently Viewed. Engine
  database-driven hai: purane orders, pasandeeda categories, dekhe gaye
  restaurants (views database mein track hote hain), ratings aur
  popularity se personalization hoti hai; naya customer ho to popular/
  top-rated fallback milta hai. Category filters (Fast Food, Pizza,
  Burgers, Traditional, Chinese, Desserts, Drinks, Healthy) aur sorting
  (Highest Rated, Lowest Price, Most Popular, Fastest Delivery) bhi hai.
  Admin Recommendations Management se restaurants/items feature kiye ja
  sakte hain, jo customer page par sab se aage aate hain.
- **DSA Engine Room upgrade:** 12 interactive labs asal algorithm chala
  kar step-by-step dikhate hain: Dynamic Array (resizing), Linked List
  (singly/doubly/circular), Stack, Queue, Circular Queue, Priority
  Queue, Hash Table, BST, AVL (LL/RR/LR/RL rotations), Graph
  (BFS/DFS/Dijkstra), Sorting (Bubble/Selection/Insertion/Merge/Quick)
  aur Searching (Linear/Binary). Har lab mein input, execute,
  prev/next step, play/pause, reset, explanation aur best/average/
  worst/space complexity hai, saath FoodStruct mein us structure ka
  istemal bhi likha hai.
- **Demo data:** Fresh database par pichle ~60 din ke 96 demo orders
  (84 Delivered, 9 Cancelled, 3 pending) aur kuch extra demo customers
  seed hote hain taake charts/reports asal rows se banein. Extra demo
  customers: fatima@foodstruct.pk / fatima123,
  hassan@foodstruct.pk / hassan123, ayesha@foodstruct.pk / ayesha123.
- **Tests:** Backend 47 tests (32 purane + 15 naye upgrade tests),
  `python -m unittest discover -s tests`. Frontend `npm run build`.

## Deploy (online link)

FoodStruct ek hi server se deploy hota hai: `Dockerfile` pehle React
frontend ka production build banata hai, phir Python backend wahi
website aur API dono serve karta hai (`/api/...` calls backend par,
browser routes par SPA fallback, `/health` health check ke liye).

Railway par: is folder ko (ya is ka GitHub repo) Railway project se
connect karo, Railway `Dockerfile` khud pehchan lega aur apna `PORT`
dega. Deploy ke baad ek hi public link milega, wahi website hai.

- Production build mein **DSA Mode default OFF** hai, public website
  aam food delivery site lagti hai. Button se ON kar sakte ho, ya
  build par `VITE_DSA_MODE=true` set karke default ON kar sakte ho.
- Database SQLite file (`data/foodstruct.db`) hai jo pehli dafa
  demo data ke saath seed ho jati hai. **Redeploy ya restart par
  database reset ho sakta hai** (naya orders/users mit sakte hain),
  kyun ke container ki disk permanent nahi hoti. Demo/presentation
  ke liye ye theek hai; permanent data chahiye to Railway Volume ya
  hosted database lagana hoga.
