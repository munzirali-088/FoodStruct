"""
FoodStruct - FastAPI backend (Master Prompt version).

Chalana:
    pip install -r requirements.txt
    uvicorn api:app --reload

Browser mein http://127.0.0.1:8000/docs kholo. Frontend alag se
frontend/ folder mein hai (npm run dev), wo /api proxy se yahan
connect hota hai.

Demo accounts:
    customer@foodstruct.pk / customer123
    owner@foodstruct.pk    / owner123     (Burger House)
    rider@foodstruct.pk    / rider123     (Ahmed Rider)
    admin@foodstruct.pk    / admin123
    fatima@foodstruct.pk   / fatima123    (extra demo customer)
    hassan@foodstruct.pk   / hassan123    (extra demo customer)
    ayesha@foodstruct.pk   / ayesha123    (extra demo customer)

Fresh database par pichle ~60 din ke clearly-demo historical orders
seed hotay hain taake admin dashboard/reports/recommendations asal
DB rows se chalen. Purani database par kuch inject nahi hota.
"""

import hashlib
import os
import secrets
from collections import Counter, defaultdict
from datetime import date, datetime, timedelta
from pathlib import Path

from fastapi import Depends, FastAPI, Header, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel

from foodstruct.analytics import (
    PENDING_STATUSES, build_admin_stats, build_report, order_date,
    revenue_of,
)
from foodstruct.database import FoodStructDatabase
from foodstruct.dsa_engine import run_dsa_operation
from foodstruct.graph import AREA_COORDINATES
from foodstruct.models import (
    Customer, MenuItem, OrderStatus, Restaurant, Rider, now_iso,
)
from foodstruct.report_files import MEDIA_TYPES, RENDERERS
from foodstruct.seed import build_demo_system
from foodstruct.system import Cart

DATA_STRUCTURES = [
    "Dynamic Array", "Linked List", "Doubly Linked List",
    "Circular Linked List", "Stack", "Queue", "Deque",
    "Priority Queue", "Hash Table", "BST", "AVL Tree", "Graph",
]

# (name, email, password, role, linked_id, kitne din pehle "register" hua)
# created_at backdated hai taake recent-customers/report demo asal lage.
DEMO_USERS = [
    ("Ali Customer", "customer@foodstruct.pk", "customer123", "customer", "C1", 58),
    ("Burger House Owner", "owner@foodstruct.pk", "owner123", "restaurant", "R1", 60),
    ("Ahmed Rider", "rider@foodstruct.pk", "rider123", "rider", "D1", 59),
    ("Super Admin", "admin@foodstruct.pk", "admin123", "admin", "", 60),
    ("Fatima Noor", "fatima@foodstruct.pk", "fatima123", "customer", "C2", 52),
    ("Hassan Raza", "hassan@foodstruct.pk", "hassan123", "customer", "C3", 38),
    ("Ayesha Khan", "ayesha@foodstruct.pk", "ayesha123", "customer", "C4", 21),
]

# Extra demo customers ke phone/address (seed.py ke C2/C3/C4 se match).
DEMO_CUSTOMER_DETAILS = {
    "C2": ("0301-1111111", "Model Town"),
    "C3": ("0302-2222222", "Hospital Chowk"),
    "C4": ("0303-3333333", "College Road"),
}


def hash_password(password):
    salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256", password.encode(), salt.encode(), 100_000
    ).hex()
    return f"{salt}${digest}"


def check_password(password, stored):
    try:
        salt, digest = stored.split("$", 1)
    except ValueError:
        return False
    candidate = hashlib.pbkdf2_hmac(
        "sha256", password.encode(), salt.encode(), 100_000
    ).hex()
    return secrets.compare_digest(candidate, digest)


class RegisterRequest(BaseModel):
    name: str
    email: str
    password: str
    role: str = "customer"
    phone: str = ""
    address: str = "Hostel Block A"
    restaurant_name: str = ""
    area: str = "Main Bazaar"


class LoginRequest(BaseModel):
    email: str
    password: str


class OrderItemRequest(BaseModel):
    item_id: str
    quantity: int = 1


class OrderRequest(BaseModel):
    restaurant_id: str
    items: list[OrderItemRequest]
    urgent: bool = False
    vip: bool = False
    address: str = ""
    payment_method: str = "Cash on Delivery"


class MenuItemRequest(BaseModel):
    name: str
    price: int
    category: str = "General"
    description: str = ""


class MenuUpdateRequest(BaseModel):
    price: int | None = None
    available: bool | None = None


class AvailabilityRequest(BaseModel):
    online: bool


class ReviewRequest(BaseModel):
    rating: int
    comment: str = ""


class AssignRiderRequest(BaseModel):
    # rider_id khaali ho to Smart Assignment khud best rider chunti hai
    rider_id: str = ""


class DsaRunRequest(BaseModel):
    structure: str
    operation: str = "insert"
    values: list = []
    target: object = None


class ProfileUpdateRequest(BaseModel):
    name: str | None = None
    phone: str | None = None
    address: str | None = None


class AddressRequest(BaseModel):
    label: str = "Home"
    address: str


class AddressUpdateRequest(BaseModel):
    label: str | None = None
    address: str | None = None


class ReportGenerateRequest(BaseModel):
    period: str = "daily"
    date_from: str | None = None
    date_to: str | None = None
    format: str = "pdf"


class FeatureRequest(BaseModel):
    type: str  # "restaurant" ya "item"
    id: str
    featured: bool = True


def restaurant_to_dict(restaurant, reviews=None):
    own_reviews = [
        review for review in (reviews or [])
        if review["restaurant_id"] == restaurant.restaurant_id
    ]
    lat, lng = AREA_COORDINATES.get(restaurant.area, (30.9693, 70.9428))
    return {
        "restaurant_id": restaurant.restaurant_id,
        "name": restaurant.name,
        "area": restaurant.area,
        "rating": restaurant.rating,
        "category": restaurant.category,
        "delivery_minutes": restaurant.delivery_minutes,
        "lat": lat,
        "lng": lng,
        "featured": bool(getattr(restaurant, "featured", False)),
        "approved": bool(restaurant.approved),
        "owner_id": restaurant.owner_id,
        "reviews": own_reviews,
        "menu": [
            {"item_id": item.item_id, "name": item.name, "price": item.price,
             "category": item.category, "description": item.description,
             "available": item.available,
             "featured": bool(getattr(item, "featured", False))}
            for item in restaurant.menu
        ],
    }


def order_to_dict(order):
    return {
        "order_id": order.order_id,
        "customer": order.customer.name,
        "customer_id": order.customer.customer_id,
        "restaurant": order.restaurant.name,
        "restaurant_id": order.restaurant.restaurant_id,
        "restaurant_area": order.restaurant.area,
        "delivery_address": order.delivery_address,
        "items": [
            {"item_id": item.menu_item.item_id, "name": item.menu_item.name,
             "category": item.menu_item.category,
             "price": item.menu_item.price, "quantity": item.quantity,
             "subtotal": item.subtotal}
            for item in order.items
        ],
        "total": order.total,
        "status": order.status.value,
        "created_at": getattr(order, "created_at", "") or "",
        "is_vip": order.is_vip,
        "is_urgent": order.is_urgent,
        "rider": order.rider.name if order.rider else None,
        "rider_id": order.rider.rider_id if order.rider else None,
        "payment_method": order.payment_method,
        "assignment_explanation": order.assignment_explanation,
        "tracking": order.history_forward(),
    }


class DeployServingMiddleware:
    """Ek hi server se website + API (deploy ke liye).

    - Frontend hamesha /api/... call karta hai (local mein Vite proxy
      /api strip kar deta hai). Deploy par ye middleware wahi kaam
      karta hai, API ke asal paths bilkul nahi badaltay.
    - Jab frontend/dist maujood ho (production build), browser ki
      navigation (Accept: text/html) par index.html milta hai, taake
      /admin/reports jaisay react-router routes refresh par bhi chalen
      (SPA fallback). Ye routes API mein bhi hain, is liye Accept
      header se farq kiya jata hai: API clients ko JSON hi milta hai.
    - dist ke static assets (JS/CSS/images) seedha serve hotay hain.
    - dist na ho to sirf /api strip hota hai, baqi purana behavior.
    """

    # Ye paths browser mein bhi apna asal jawab dein (SPA nahi).
    SPA_EXCLUDED = ("/docs", "/redoc", "/openapi.json", "/health")

    def __init__(self, app, dist_dir):
        self.app = app
        self.dist_dir = Path(dist_dir) if dist_dir else None
        self.index_file = (
            self.dist_dir / "index.html" if self.dist_dir else None
        )

    def _has_frontend(self):
        return bool(self.index_file and self.index_file.is_file())

    def _static_file(self, path):
        # Path traversal rokna: file dist ke andar hi honi chahiye.
        candidate = (self.dist_dir / path.lstrip("/")).resolve()
        if candidate.is_file() and candidate.is_relative_to(
            self.dist_dir.resolve()
        ):
            return candidate
        return None

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return
        path = scope.get("path", "/")
        method = scope.get("method", "GET")

        # Frontend ki /api/... calls -> asal API paths.
        if path == "/api" or path.startswith("/api/"):
            scope = dict(scope)
            scope["path"] = path[4:] or "/"
            scope["raw_path"] = scope["path"].encode()
            await self.app(scope, receive, send)
            return

        if self._has_frontend() and method in ("GET", "HEAD"):
            # Static assets pehle (maslan /assets/index-abc.js).
            if path != "/":
                static = self._static_file(path)
                if static is not None:
                    await FileResponse(static)(scope, receive, send)
                    return
            # Browser navigation -> SPA ka index.html (refresh-safe).
            accept = dict(scope.get("headers") or []).get(
                b"accept", b""
            ).decode("latin-1")
            if "text/html" in accept and not path.startswith(
                self.SPA_EXCLUDED
            ):
                await FileResponse(self.index_file)(scope, receive, send)
                return

        await self.app(scope, receive, send)


def create_app(db_path=None):
    db_path = db_path or os.environ.get("FOODSTRUCT_DB", "data/foodstruct.db")
    database = FoodStructDatabase(db_path)
    if database.is_empty():
        # Fresh demo DB: historical orders ke saath seed karo taake
        # dashboard/reports/recommendations mein asal data ho.
        system = build_demo_system(include_history=True)
        database.save_system(system)
    else:
        system = database.load_system()
    platform = database.load_platform()
    if not platform["users"]:
        for name, email, password, role, linked_id, days_ago in DEMO_USERS:
            phone, address = DEMO_CUSTOMER_DETAILS.get(
                linked_id, ("", "Hostel Block A")
            )
            platform["users"][email] = {
                "email": email, "name": name,
                "password_hash": hash_password(password), "role": role,
                "phone": phone, "address": address,
                "linked_id": linked_id, "approved": True,
                "created_at": (
                    datetime.now() - timedelta(days=days_ago)
                ).isoformat(timespec="seconds"),
            }
        # Historical orders ki payments aur kuch demo reviews bhi
        # platform mein daal do (sirf fresh seed par).
        if not platform["payments"]:
            for order in system.all_orders():
                platform["payments"].append({
                    "order_id": order.order_id,
                    "method": order.payment_method,
                    "amount": order.total,
                    "status": (
                        "Paid" if order.status == OrderStatus.DELIVERED
                        else "Cancelled"
                        if order.status == OrderStatus.CANCELLED
                        else "Pending (COD)"
                    ),
                })
        if not platform["reviews"]:
            platform["reviews"] = [
                {"restaurant_id": "R2", "customer_name": "Fatima Noor",
                 "rating": 5, "comment": "Biryani bohat mazay ki thi!"},
                {"restaurant_id": "R4", "customer_name": "Hassan Raza",
                 "rating": 5, "comment": "Chai karrak, paratha fresh."},
                {"restaurant_id": "R1", "customer_name": "Ayesha Khan",
                 "rating": 4, "comment": "Zinger crispy tha, fries ache."},
                {"restaurant_id": "R3", "customer_name": "Ali Customer",
                 "rating": 4, "comment": "Pizza garam pohncha, taste acha."},
            ]
        database.save_platform(platform)

    tokens = {}

    app = FastAPI(
        title="FoodStruct API",
        description="Smart Food Ordering. Intelligent Delivery. Real-Time Control.",
    )
    app.add_middleware(
        CORSMiddleware, allow_origins=["*"], allow_methods=["*"],
        allow_headers=["*"],
    )
    # Deploy serving: /api strip + (dist ho to) website/SPA fallback.
    # FOODSTRUCT_FRONTEND_DIST se jagah badli ja sakti hai.
    frontend_dist = os.environ.get(
        "FOODSTRUCT_FRONTEND_DIST",
        str(Path(__file__).resolve().parent / "frontend" / "dist"),
    )
    app.add_middleware(DeployServingMiddleware, dist_dir=frontend_dist)
    app.state.system = system
    app.state.database = database
    app.state.platform = platform

    def save():
        database.save_system(system)
        database.save_platform(platform)

    def log(actor, action):
        platform["activity_logs"].append({
            "time": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "actor": actor, "action": action,
        })

    def notify(email, message):
        if email:
            platform["notifications"].setdefault(email, []).append({
                "message": message,
                "time": datetime.now().strftime("%H:%M"),
            })

    def current_user(authorization: str = Header(default="")):
        token = authorization.replace("Bearer ", "").strip()
        email = tokens.get(token)
        if not email or email not in platform["users"]:
            raise HTTPException(status_code=401, detail="Pehle login karo")
        return platform["users"][email]

    def require_role(user, *roles):
        if user["role"] not in roles:
            raise HTTPException(
                status_code=403,
                detail=f"Ye kaam sirf {', '.join(roles)} kar sakta hai",
            )

    def public_user(user):
        return {"name": user["name"], "email": user["email"],
                "role": user["role"], "linked_id": user.get("linked_id", ""),
                "address": user.get("address", ""),
                "phone": user.get("phone", ""),
                "created_at": user.get("created_at", "")}

    def issue_token(user):
        token = secrets.token_hex(24)
        tokens[token] = user["email"]
        return {"token": token, "user": public_user(user)}

    def get_order_or_404(order_id):
        order = system.get_order(order_id.upper())
        if order is None:
            raise HTTPException(status_code=404, detail="Order nahi mila")
        return order

    def transition(order_id, action, user):
        order = get_order_or_404(order_id)
        actions = {
            "accept": system.accept_order,
            "reject": system.reject_order,
            "cancel": system.cancel_order,
            "preparing": system.mark_preparing,
            "ready": system.mark_ready,
            "picked-up": system.mark_picked_up,
            "on-the-way": system.mark_on_the_way,
            "delivered": system.mark_delivered,
        }
        try:
            actions[action](order.order_id)
        except ValueError as error:
            raise HTTPException(status_code=400, detail=str(error))
        log(user["email"], f"Order {order.order_id} -> {order.status.value}")
        notify("customer@foodstruct.pk",
               f"Order {order.order_id} ab {order.status.value} hai")
        save()
        return {"dsa_used": "Doubly Linked List (tracking) + Hash Table",
                "order": order_to_dict(order)}

    # ----- Auth -----
    @app.post("/auth/register")
    def register(request: RegisterRequest):
        email = request.email.lower()
        if email in platform["users"]:
            raise HTTPException(status_code=400, detail="Ye email pehle se hai")
        if request.role not in ("customer", "restaurant", "rider"):
            raise HTTPException(status_code=400, detail="Role ghalat hai")
        # Naya ID maujooda sab se bare number se aage rakho taake
        # demo customers (C2-C4) se takrao na ho.
        def next_id(prefix, existing_ids):
            numbers = []
            for existing in existing_ids:
                suffix = str(existing)[len(prefix):]
                if suffix.isdigit():
                    numbers.append(int(suffix))
            return f"{prefix}{max(numbers, default=0) + 1}"

        linked_id = ""
        if request.role == "customer":
            linked_id = next_id("C", [
                customer_id
                for bucket in system.customers._buckets
                for customer_id, _ in bucket
            ])
            system.add_customer(Customer(
                linked_id, request.name, request.phone, request.address
            ))
        elif request.role == "restaurant":
            linked_id = next_id(
                "R", [r.restaurant_id for r in system.restaurants]
            )
            restaurant = Restaurant(
                linked_id, request.restaurant_name or request.name,
                request.area, 4.0, owner_id=email, approved=False,
            )
            system.add_restaurant(restaurant)
        elif request.role == "rider":
            linked_id = next_id("D", [r.rider_id for r in system.riders])
            system.add_rider(Rider(
                linked_id, request.name, request.phone,
                area=request.area, approved=False,
            ))
        user = {
            "email": email, "name": request.name,
            "password_hash": hash_password(request.password),
            "role": request.role, "phone": request.phone,
            "address": request.address, "linked_id": linked_id,
            "approved": request.role == "customer",
            "created_at": now_iso(),
        }
        platform["users"][email] = user
        log(email, f"Naya {request.role} register hua")
        save()
        return issue_token(user)

    @app.post("/auth/login")
    def login(request: LoginRequest):
        user = platform["users"].get(request.email.lower())
        if user is None or not check_password(
            request.password, user["password_hash"]
        ):
            raise HTTPException(status_code=401, detail="Email ya password ghalat hai")
        return issue_token(user)

    @app.get("/me")
    def me(user=Depends(current_user)):
        return public_user(user)

    @app.get("/notifications")
    def notifications(user=Depends(current_user)):
        return {"notifications": platform["notifications"].get(user["email"], [])}

    @app.get("/health")
    def health():
        # Deploy platform (Railway waghera) ka health check.
        return {"status": "ok", "service": "FoodStruct"}

    # ----- Customer -----
    @app.get("/")
    def home():
        return {
            "name": "FoodStruct",
            "tagline": "Smart Food Ordering. Intelligent Delivery. Real-Time Control.",
            "data_structures": DATA_STRUCTURES,
            "database_counts": database.counts(),
            "docs": "/docs",
        }

    @app.get("/restaurants")
    def list_restaurants(sort_by: str = "rating", algorithm: str = "quick"):
        try:
            result = system.sort_restaurants(by=sort_by, algorithm=algorithm)
        except ValueError as error:
            raise HTTPException(status_code=400, detail=str(error))
        return {
            "dsa_used": f"{algorithm.title()} Sort",
            "comparisons": result.comparisons,
            "swaps": result.swaps,
            "restaurants": [
                restaurant_to_dict(r, platform["reviews"])
                for r in result.items if r.approved
            ],
        }

    @app.get("/restaurants/{restaurant_id}/menu")
    def restaurant_menu(restaurant_id: str, algorithm: str = "merge"):
        try:
            result = system.sort_menu(restaurant_id, algorithm=algorithm)
        except ValueError as error:
            raise HTTPException(status_code=404, detail=str(error))
        return {
            "dsa_used": f"{algorithm.title()} Sort",
            "comparisons": result.comparisons,
            "swaps": result.swaps,
            "menu": [
                {"item_id": item.item_id, "name": item.name,
                 "price": item.price, "category": item.category,
                 "description": item.description, "available": item.available,
                 "featured": bool(getattr(item, "featured", False))}
                for item in result.items
            ],
        }

    @app.get("/search/item")
    def search_item(keyword: str):
        restaurant, item, steps = system.search_menu_item_linear(keyword)
        if item is None:
            raise HTTPException(status_code=404, detail="Item nahi mila")
        return {
            "dsa_used": "Linear Search", "steps": steps,
            "restaurant": restaurant.name,
            "item": {"item_id": item.item_id, "name": item.name,
                     "price": item.price},
        }

    @app.get("/items/under-price")
    def items_under_price(max_price: int = 300):
        items = system.items_under_price(max_price)
        return {
            "dsa_used": "AVL Tree range search", "max_price": max_price,
            "items": [
                {"restaurant": name, "name": item.name, "price": item.price}
                for name, item in items
            ],
        }

    @app.post("/orders")
    def place_order(request: OrderRequest, user=Depends(current_user)):
        require_role(user, "customer")
        restaurant = system.find_restaurant(request.restaurant_id)
        if restaurant is None:
            raise HTTPException(status_code=404, detail="Restaurant nahi mila")
        cart = Cart()
        for requested in request.items:
            item = restaurant.find_menu_item(requested.item_id)
            if item is None or not item.available:
                raise HTTPException(
                    status_code=404,
                    detail=f"Item available nahi: {requested.item_id}",
                )
            cart.add(item, quantity=requested.quantity)
        try:
            order = system.place_order(
                user["linked_id"] or "C1", request.restaurant_id, cart,
                urgent=request.urgent, vip=request.vip,
                delivery_address=request.address or user.get("address", ""),
                payment_method=request.payment_method,
            )
        except ValueError as error:
            raise HTTPException(status_code=400, detail=str(error))
        platform["payments"].append({
            "order_id": order.order_id, "method": order.payment_method,
            "amount": order.total, "status": "Pending (COD)",
        })
        log(user["email"], f"Order {order.order_id} place kiya Rs.{order.total}")
        notify(restaurant.owner_id, f"Naya order {order.order_id} aaya hai")
        save()
        lane = "Priority Queue (VIP)" if request.vip else (
            "Deque front (Urgent)" if request.urgent else "Deque back (Normal)"
        )
        return {"dsa_used": f"Hash Table + {lane}", "order": order_to_dict(order)}

    @app.get("/orders/my")
    def my_orders(user=Depends(current_user)):
        require_role(user, "customer")
        return {"orders": [
            order_to_dict(order) for order in system.all_orders()
            if order.customer.customer_id == user["linked_id"]
        ]}

    @app.get("/orders/{order_id}")
    def get_order(order_id: str, user=Depends(current_user)):
        order = get_order_or_404(order_id)
        return {"dsa_used": "Hash Table", "order": order_to_dict(order)}

    @app.post("/orders/{order_id}/cancel")
    def cancel_order(order_id: str, user=Depends(current_user)):
        require_role(user, "customer", "admin")
        return transition(order_id, "cancel", user)

    @app.post("/restaurants/{restaurant_id}/reviews")
    def add_review(restaurant_id: str, request: ReviewRequest,
                   user=Depends(current_user)):
        require_role(user, "customer")
        if system.find_restaurant(restaurant_id) is None:
            raise HTTPException(status_code=404, detail="Restaurant nahi mila")
        review = {"restaurant_id": restaurant_id,
                  "customer_name": user["name"],
                  "rating": max(1, min(5, request.rating)),
                  "comment": request.comment}
        platform["reviews"].append(review)
        save()
        return {"review": review}

    # ----- Restaurant owner -----
    def owner_restaurant(user):
        restaurant = system.find_restaurant(user["linked_id"])
        if restaurant is None:
            raise HTTPException(status_code=404, detail="Restaurant nahi mila")
        return restaurant

    @app.get("/restaurant/orders")
    def restaurant_orders(user=Depends(current_user)):
        require_role(user, "restaurant")
        restaurant = owner_restaurant(user)
        orders = [order_to_dict(order) for order in system.all_orders()
                  if order.restaurant.restaurant_id == restaurant.restaurant_id]
        revenue = sum(
            order.total for order in system.all_orders()
            if order.restaurant.restaurant_id == restaurant.restaurant_id
            and order.status == OrderStatus.DELIVERED
        )
        return {"restaurant": restaurant_to_dict(restaurant, platform["reviews"]),
                "orders": orders, "delivered_revenue": revenue}

    @app.post("/restaurant/menu")
    def add_menu_item(request: MenuItemRequest, user=Depends(current_user)):
        require_role(user, "restaurant")
        restaurant = owner_restaurant(user)
        item_id = f"M{sum(len(r.menu) for r in system.restaurants) + 1}"
        item = MenuItem(item_id, request.name, request.price,
                        request.category, request.description)
        restaurant.add_menu_item(item)
        log(user["email"], f"Menu item {item.name} add kiya")
        save()
        return {"item_id": item_id, "name": item.name, "price": item.price}

    @app.put("/restaurant/menu/{item_id}")
    def update_menu_item(item_id: str, request: MenuUpdateRequest,
                         user=Depends(current_user)):
        require_role(user, "restaurant")
        item = owner_restaurant(user).find_menu_item(item_id)
        if item is None:
            raise HTTPException(status_code=404, detail="Item nahi mila")
        if request.price is not None:
            item.price = request.price
        if request.available is not None:
            item.available = request.available
        save()
        return {"item_id": item.item_id, "price": item.price,
                "available": item.available}

    @app.delete("/restaurant/menu/{item_id}")
    def delete_menu_item(item_id: str, user=Depends(current_user)):
        require_role(user, "restaurant")
        if not owner_restaurant(user).remove_menu_item(item_id):
            raise HTTPException(status_code=404, detail="Item nahi mila")
        save()
        return {"deleted": item_id}

    for action in ("accept", "reject", "preparing", "ready"):
        def make_restaurant_action(action_name):
            def handler(order_id: str, user=Depends(current_user)):
                require_role(user, "restaurant", "admin")
                return transition(order_id, action_name, user)
            return handler
        app.post(f"/orders/{{order_id}}/{action}")(
            make_restaurant_action(action)
        )

    @app.post("/kitchen/process-next")
    def process_next(user=Depends(current_user)):
        require_role(user, "restaurant", "admin")
        order = system.process_next_order()
        if order is None:
            return {"message": "Kitchen line khaali hai"}
        system.mark_ready(order.order_id)
        save()
        return {
            "dsa_used": "Priority Queue / Deque + Smart Assignment",
            "order": order_to_dict(order),
        }

    # ----- Rider -----
    def current_rider(user):
        for rider in system.riders:
            if rider.rider_id == user["linked_id"]:
                return rider
        raise HTTPException(status_code=404, detail="Rider nahi mila")

    @app.get("/rider/deliveries")
    def rider_deliveries(user=Depends(current_user)):
        require_role(user, "rider")
        rider = current_rider(user)
        deliveries = [order_to_dict(order) for order in system.all_orders()
                      if order.rider is rider]
        return {"rider": {"name": rider.name, "area": rider.area,
                          "online": rider.online,
                          "available": rider.is_available},
                "deliveries": deliveries,
                "earnings": rider.earnings,
                "completed": rider.deliveries_completed}

    @app.post("/rider/availability")
    def rider_availability(request: AvailabilityRequest,
                           user=Depends(current_user)):
        require_role(user, "rider")
        rider = current_rider(user)
        rider.online = request.online
        save()
        return {"online": rider.online}

    for action in ("picked-up", "on-the-way", "delivered"):
        def make_rider_action(action_name):
            def handler(order_id: str, user=Depends(current_user)):
                require_role(user, "rider", "admin")
                return transition(order_id, action_name, user)
            return handler
        app.post(f"/orders/{{order_id}}/{action}")(make_rider_action(action))

    # ----- Admin -----
    @app.get("/admin/overview")
    def admin_overview(user=Depends(current_user)):
        require_role(user, "admin")
        orders = system.all_orders()
        status_counts = Counter(order.status.value for order in orders)
        delivered = [o for o in orders if o.status == OrderStatus.DELIVERED]
        return {
            "total_customers": sum(
                1 for u in platform["users"].values() if u["role"] == "customer"
            ),
            "total_restaurants": len(system.restaurants),
            "total_riders": len(system.riders),
            "online_riders": sum(1 for r in system.riders if r.online),
            "available_riders": sum(
                1 for r in system.riders if r.online and r.is_available
            ),
            "total_orders": len(orders),
            "pending_orders": status_counts.get("Placed", 0),
            "active_deliveries": sum(
                status_counts.get(status, 0)
                for status in ("Ready for Pickup", "Picked Up", "On the Way")
            ),
            "completed_deliveries": len(delivered),
            "cancelled_orders": status_counts.get("Cancelled", 0),
            "total_revenue": sum(order.total for order in delivered),
            "revenue_by_day": [
                {"day": "Today", "revenue": sum(o.total for o in delivered)}
            ],
            "orders_by_status": [
                {"status": status, "count": count}
                for status, count in status_counts.items()
            ],
            "pending_approvals": [
                public_user(u) for u in platform["users"].values()
                if not u.get("approved", True)
            ],
        }

    @app.get("/admin/orders")
    def admin_orders(user=Depends(current_user)):
        require_role(user, "admin")
        return {"orders": [order_to_dict(o) for o in system.all_orders()]}

    @app.get("/admin/activity")
    def admin_activity(user=Depends(current_user)):
        require_role(user, "admin")
        return {"logs": list(reversed(platform["activity_logs"][-50:]))}

    @app.post("/admin/orders/{order_id}/assign-rider")
    def admin_assign_rider(order_id: str, request: AssignRiderRequest,
                           user=Depends(current_user)):
        require_role(user, "admin")
        order = get_order_or_404(order_id)
        if not request.rider_id:
            # Auto: Smart Rider Assignment (Graph + Priority Queue)
            if order.rider is not None:
                order.rider.is_available = True
                order.rider = None
            rider = system.smart_assign_rider(order)
            if rider is None:
                raise HTTPException(
                    status_code=400,
                    detail="Koi rider online/available nahi hai",
                )
            log(user["email"],
                f"Order {order.order_id} smart-assign -> {rider.name}")
            save()
            return {"order": order_to_dict(order)}
        rider = next(
            (r for r in system.riders if r.rider_id == request.rider_id), None
        )
        if rider is None:
            raise HTTPException(status_code=404, detail="Rider nahi mila")
        if order.rider is not None:
            order.rider.is_available = True
        order.rider = rider
        rider.is_available = False
        order.assignment_explanation = f"Admin ne {rider.name} assign kiya."
        log(user["email"], f"Order {order.order_id} rider {rider.name} ko diya")
        save()
        return {"order": order_to_dict(order)}

    @app.post("/admin/approve/{email}")
    def admin_approve(email: str, user=Depends(current_user)):
        require_role(user, "admin")
        target = platform["users"].get(email.lower())
        if target is None:
            raise HTTPException(status_code=404, detail="User nahi mila")
        target["approved"] = True
        restaurant = system.find_restaurant(target["linked_id"])
        if restaurant is not None:
            restaurant.approved = True
        for rider in system.riders:
            if rider.rider_id == target["linked_id"]:
                rider.approved = True
        log(user["email"], f"{email} approve kiya")
        save()
        return {"approved": email}

    # ----- Map aur routes -----
    @app.get("/map/state")
    def map_state(user=Depends(current_user)):
        deliveries = []
        for order in system.all_orders():
            if order.status in (
                OrderStatus.READY, OrderStatus.PICKED_UP, OrderStatus.ON_THE_WAY
            ):
                route, total_km = system.rider_route(
                    order.restaurant.area, order.customer.address
                )
                deliveries.append({
                    "order_id": order.order_id,
                    "status": order.status.value,
                    "rider": order.rider.name if order.rider else None,
                    "route": [
                        list(AREA_COORDINATES[area])
                        for area in route if area in AREA_COORDINATES
                    ],
                    "total_km": total_km,
                })
        return {
            "note": "Demo mein rider location simulated GPS hai",
            "restaurants": [
                {"name": r.name, "area": r.area,
                 "lat": AREA_COORDINATES.get(r.area, (30.9693, 70.9428))[0],
                 "lng": AREA_COORDINATES.get(r.area, (30.9693, 70.9428))[1]}
                for r in system.restaurants
            ],
            "riders": [
                {"name": rider.name, "rider_id": rider.rider_id,
                 "lat": AREA_COORDINATES.get(rider.area, (30.9693, 70.9428))[0],
                 "lng": AREA_COORDINATES.get(rider.area, (30.9693, 70.9428))[1],
                 "status": "Available" if rider.is_available else "Busy",
                 "online": rider.online,
                 "order_id": next(
                     (o.order_id for o in system.all_orders()
                      if o.rider is rider
                      and o.status != OrderStatus.DELIVERED), None
                 )}
                for rider in system.riders
            ],
            "deliveries": deliveries,
        }

    @app.get("/route")
    def route(start: str, goal: str):
        dijkstra_route, total_km = system.rider_route(start, goal)
        if not dijkstra_route:
            raise HTTPException(status_code=404, detail="Rasta nahi mila")
        return {
            "dsa_used": "Graph + Dijkstra + BFS",
            "dijkstra_route": dijkstra_route,
            "total_km": total_km,
            "bfs_fewest_stops_route": system.route_fewest_stops(start, goal),
            "all_routes_count": len(system.city.all_routes(start, goal)),
        }

    @app.get("/nearest-restaurant")
    def nearest_restaurant(area: str):
        restaurant, distance = system.nearest_restaurant(area)
        if restaurant is None:
            raise HTTPException(status_code=404, detail="Area map mein nahi hai")
        return {
            "dsa_used": "Graph + Dijkstra",
            "restaurant": restaurant_to_dict(restaurant, platform["reviews"]),
            "distance_km": distance,
        }

    # ----- Profile aur saved addresses -----
    def customer_orders(user):
        if user["role"] != "customer" or not user.get("linked_id"):
            return []
        return [o for o in system.all_orders()
                if o.customer.customer_id == user["linked_id"]]

    def profile_dict(user):
        orders = customer_orders(user)
        return {
            "name": user["name"], "email": user["email"],
            "phone": user.get("phone", ""),
            "address": user.get("address", ""),
            "role": user["role"],
            "linked_id": user.get("linked_id", ""),
            "created_at": user.get("created_at", ""),
            "order_count": len(orders),
            # total_spent = Delivered orders ka sum (revenue wali definition)
            "total_spent": revenue_of(orders),
        }

    @app.get("/profile")
    def get_profile(user=Depends(current_user)):
        return profile_dict(user)

    @app.put("/profile")
    def update_profile(request: ProfileUpdateRequest,
                       user=Depends(current_user)):
        # Sirf apna profile: user hamesha token se aata hai, email
        # parameter kabhi accept nahi hota.
        if request.name is not None and request.name.strip():
            user["name"] = request.name.strip()
        if request.phone is not None:
            user["phone"] = request.phone
        if request.address is not None:
            user["address"] = request.address
        # Linked Customer record bhi sync karo (orders usi se judte hain).
        if user["role"] == "customer" and user.get("linked_id"):
            customer = system.customers.get(user["linked_id"])
            if customer is not None:
                customer.name = user["name"]
                customer.phone = user.get("phone", "")
                customer.address = user.get("address", customer.address)
        log(user["email"], "Profile update kiya")
        save()
        return profile_dict(user)

    def own_addresses(user):
        return [entry for entry in platform.get("saved_addresses", [])
                if entry.get("user_email") == user["email"]]

    def address_dict(entry):
        return {"id": entry["id"], "label": entry.get("label", "Home"),
                "address": entry["address"]}

    @app.get("/profile/addresses")
    def list_addresses(user=Depends(current_user)):
        return {"addresses": [address_dict(e) for e in own_addresses(user)]}

    @app.post("/profile/addresses")
    def add_address(request: AddressRequest, user=Depends(current_user)):
        if not request.address.strip():
            raise HTTPException(status_code=400, detail="Address khaali hai")
        entries = platform.setdefault("saved_addresses", [])
        new_id = max([e["id"] or 0 for e in entries], default=0) + 1
        entry = {
            "id": new_id, "customer_id": user.get("linked_id", ""),
            "address": request.address.strip(),
            "label": (request.label or "Home").strip() or "Home",
            "user_email": user["email"],
        }
        entries.append(entry)
        save()
        return {"address": address_dict(entry),
                "addresses": [address_dict(e) for e in own_addresses(user)]}

    def find_own_address(user, address_id):
        for entry in own_addresses(user):
            if entry["id"] == address_id:
                return entry
        # Doosre customer ka address ho ya ho hi na, jawab 404 hai
        # taake kisi aur ka data leak na ho.
        raise HTTPException(status_code=404, detail="Address nahi mila")

    @app.put("/profile/addresses/{address_id}")
    def update_address(address_id: int, request: AddressUpdateRequest,
                       user=Depends(current_user)):
        entry = find_own_address(user, address_id)
        if request.label is not None and request.label.strip():
            entry["label"] = request.label.strip()
        if request.address is not None and request.address.strip():
            entry["address"] = request.address.strip()
        save()
        return {"address": address_dict(entry),
                "addresses": [address_dict(e) for e in own_addresses(user)]}

    @app.delete("/profile/addresses/{address_id}")
    def delete_address(address_id: int, user=Depends(current_user)):
        entry = find_own_address(user, address_id)
        platform["saved_addresses"].remove(entry)
        save()
        return {"deleted": address_id,
                "addresses": [address_dict(e) for e in own_addresses(user)]}

    # ----- Restaurant views (recommendations ke liye) -----
    @app.post("/restaurants/{restaurant_id}/view")
    def record_restaurant_view(restaurant_id: str,
                               user=Depends(current_user)):
        restaurant = system.find_restaurant(restaurant_id)
        if restaurant is None:
            raise HTTPException(status_code=404, detail="Restaurant nahi mila")
        viewed_at = database.add_restaurant_view(
            user["email"], restaurant.restaurant_id
        )
        return {"recorded": True,
                "restaurant_id": restaurant.restaurant_id,
                "viewed_at": viewed_at}

    # ----- Recommendations engine (asal DB data se) -----
    # Category naam jo frontend bhejta hai -> menu/restaurant categories.
    CATEGORY_MAP = {
        "fast food": {"Fast Food", "Burgers", "Sides"},
        "pizza": {"Pizza"},
        "burgers": {"Burgers"},
        "traditional": {"Desi", "Rice", "Traditional", "Breakfast"},
        "desi": {"Desi", "Rice", "Traditional"},
        "chinese": {"Chinese"},
        "desserts": {"Desserts"},
        "drinks": {"Drinks"},
        "healthy": {"Healthy"},
        "cafe": {"Cafe", "Drinks", "Breakfast"},
    }

    def recommendation_data(user):
        """Orders/views/reviews se signals nikalo. Koi fake data nahi:
        jo order/view asal mein hua, wahi ginna jata hai."""
        orders = system.all_orders()
        item_lookup = {}  # item_id -> (restaurant, item)
        for restaurant in system.restaurants:
            for item in restaurant.menu:
                item_lookup[item.item_id] = (restaurant, item)

        restaurant_orders = Counter()
        restaurant_recent = Counter()  # pichle 14 din (trending)
        item_quantity = Counter()
        item_recent = Counter()
        cutoff = date.today() - timedelta(days=14)
        for order in orders:
            if order.status == OrderStatus.CANCELLED:
                continue
            restaurant_orders[order.restaurant.restaurant_id] += 1
            recent = order_date(order) >= cutoff
            if recent:
                restaurant_recent[order.restaurant.restaurant_id] += 1
            for order_item in order.items:
                item_quantity[order_item.menu_item.item_id] += order_item.quantity
                if recent:
                    item_recent[order_item.menu_item.item_id] += order_item.quantity

        # User ki apni pasand: kin restaurants/categories se order kiya.
        my_orders = customer_orders(user)
        my_restaurants = Counter()
        my_categories = Counter()
        for order in my_orders:
            if order.status == OrderStatus.CANCELLED:
                continue
            my_restaurants[order.restaurant.restaurant_id] += 1
            for order_item in order.items:
                found = item_lookup.get(order_item.menu_item.item_id)
                category = (found[1].category if found
                            else order_item.menu_item.category)
                my_categories[category] += order_item.quantity

        views = database.list_restaurant_views(user["email"])
        viewed_ids = []
        for view in views:
            if view["restaurant_id"] not in viewed_ids:
                viewed_ids.append(view["restaurant_id"])

        review_counts = Counter(
            review["restaurant_id"] for review in platform["reviews"]
        )
        return {
            "item_lookup": item_lookup,
            "restaurant_orders": restaurant_orders,
            "restaurant_recent": restaurant_recent,
            "item_quantity": item_quantity,
            "item_recent": item_recent,
            "my_orders": my_orders,
            "my_restaurants": my_restaurants,
            "my_categories": my_categories,
            "views": views,
            "viewed_ids": viewed_ids,
            "review_counts": review_counts,
        }

    def restaurant_entry(restaurant, reason, data, extra=None):
        entry = restaurant_to_dict(restaurant, platform["reviews"])
        entry["reason"] = reason
        entry["order_count"] = data["restaurant_orders"].get(
            restaurant.restaurant_id, 0
        )
        entry["recent_orders"] = data["restaurant_recent"].get(
            restaurant.restaurant_id, 0
        )
        if extra:
            entry.update(extra)
        return entry

    def item_entry(restaurant, item, reason, data):
        return {
            "item_id": item.item_id, "name": item.name,
            "price": item.price, "category": item.category,
            "description": item.description,
            "restaurant_id": restaurant.restaurant_id,
            "restaurant_name": restaurant.name,
            "rating": restaurant.rating,
            "delivery_minutes": restaurant.delivery_minutes,
            "featured": bool(getattr(item, "featured", False)),
            "order_count": data["item_quantity"].get(item.item_id, 0),
            "reason": reason,
        }

    @app.get("/recommendations")
    def recommendations(category: str = "", sort: str = "",
                        user=Depends(current_user)):
        data = recommendation_data(user)
        approved = [r for r in system.restaurants if r.approved]
        personalized = bool(data["my_restaurants"] or data["viewed_ids"])
        if data["my_restaurants"]:
            basis = ("Tumhare pichle orders ki pasand "
                     "(restaurants/categories) + popularity + rating")
        elif data["viewed_ids"]:
            basis = "Tumhare recently dekhe hue restaurants + popularity"
        else:
            basis = ("Naya customer: popular aur highly-rated restaurants "
                     "(abhi personal history nahi hai)")

        wanted = CATEGORY_MAP.get(category.strip().lower()) if category else None

        def restaurant_matches(restaurant):
            if not wanted:
                return True
            if restaurant.category in wanted:
                return True
            return any(item.category in wanted for item in restaurant.menu)

        def item_matches(item):
            return not wanted or item.category in wanted

        # --- Restaurant scoring: featured sab se pehle, phir apni
        # pasand, phir rating/popularity/trending.
        def restaurant_score(restaurant):
            score = restaurant.rating * 2
            score += min(data["restaurant_orders"].get(
                restaurant.restaurant_id, 0), 40) * 0.15
            score += data["restaurant_recent"].get(
                restaurant.restaurant_id, 0) * 0.4
            score += data["my_restaurants"].get(
                restaurant.restaurant_id, 0) * 6
            menu_categories = {item.category for item in restaurant.menu}
            score += sum(
                count for cat, count in data["my_categories"].items()
                if cat in menu_categories or cat == restaurant.category
            ) * 1.5
            if restaurant.restaurant_id in data["viewed_ids"]:
                score += 3
            if getattr(restaurant, "featured", False):
                score += 100  # admin featured hamesha aage
            return score

        def restaurant_reason(restaurant):
            if getattr(restaurant, "featured", False):
                return "Featured restaurant — admin ki pasand"
            if data["my_restaurants"].get(restaurant.restaurant_id):
                return "Tum yahan se pehle order kar chuke ho"
            favourite = [
                cat for cat, _ in data["my_categories"].most_common(3)
                if cat == restaurant.category
                or any(i.category == cat for i in restaurant.menu)
            ]
            if favourite:
                return f"Tumhari pasand: {favourite[0]} yahan milta hai"
            if restaurant.restaurant_id in data["viewed_ids"]:
                return "Tum ne ye restaurant recently dekha tha"
            if data["restaurant_recent"].get(restaurant.restaurant_id, 0) >= 3:
                return "Trending hai — pichle 14 din mein bohat orders"
            return f"Rating {restaurant.rating} — customers ki pasand"

        def sort_restaurants(restaurants):
            if sort == "highest_rated":
                return sorted(restaurants,
                              key=lambda r: r.rating, reverse=True)
            if sort == "lowest_price":
                return sorted(restaurants, key=lambda r: min(
                    [i.price for i in r.menu], default=10 ** 9))
            if sort == "most_popular":
                return sorted(restaurants, key=lambda r: data[
                    "restaurant_orders"].get(r.restaurant_id, 0),
                    reverse=True)
            if sort == "fastest_delivery":
                return sorted(restaurants,
                              key=lambda r: r.delivery_minutes)
            return sorted(restaurants, key=restaurant_score, reverse=True)

        recommended_restaurants = [
            restaurant_entry(r, restaurant_reason(r), data)
            for r in sort_restaurants(
                [r for r in approved if restaurant_matches(r)]
            )[:8]
        ]

        # --- Item scoring: featured > apni category pasand > popularity.
        all_items = [
            (restaurant, item)
            for restaurant in approved
            for item in restaurant.menu
            if item.available
        ]

        def item_score(pair):
            restaurant, item = pair
            score = restaurant.rating
            score += min(data["item_quantity"].get(item.item_id, 0), 40) * 0.3
            score += data["my_categories"].get(item.category, 0) * 4
            score += data["my_restaurants"].get(
                restaurant.restaurant_id, 0) * 2
            if getattr(item, "featured", False):
                score += 100
            if getattr(restaurant, "featured", False):
                score += 5
            return score

        def item_reason(pair):
            restaurant, item = pair
            if getattr(item, "featured", False):
                return "Featured item — admin ki pasand"
            if data["my_categories"].get(item.category):
                return f"Tum {item.category} aksar order karte ho"
            if data["item_quantity"].get(item.item_id, 0) >= 5:
                return (f"Most ordered — "
                        f"{data['item_quantity'][item.item_id]} dafa order hua")
            if item.price <= 300:
                return "Budget friendly — Rs.300 ya kam"
            return f"{restaurant.name} ka popular item"

        def sort_items(pairs):
            if sort == "highest_rated":
                return sorted(pairs, key=lambda p: p[0].rating, reverse=True)
            if sort == "lowest_price":
                return sorted(pairs, key=lambda p: p[1].price)
            if sort == "most_popular":
                return sorted(pairs, key=lambda p: data[
                    "item_quantity"].get(p[1].item_id, 0), reverse=True)
            if sort == "fastest_delivery":
                return sorted(pairs, key=lambda p: p[0].delivery_minutes)
            return sorted(pairs, key=item_score, reverse=True)

        recommended_items = [
            item_entry(r, i, item_reason((r, i)), data)
            for r, i in sort_items(
                [pair for pair in all_items if item_matches(pair[1])]
            )[:12]
        ]

        # --- Baaki sections (category/sort sirf recommended par lagta hai)
        def distance_to(restaurant):
            # Customer ke address (area) se graph distance, agar map mein ho.
            _, km = system.city.dijkstra(
                user.get("address", ""), restaurant.area
            )
            return km if km is not None else 99.0

        popular_near_you = [
            restaurant_entry(
                r,
                f"{data['restaurant_orders'].get(r.restaurant_id, 0)} orders"
                f" • {r.delivery_minutes} min delivery",
                data,
            )
            for r in sorted(
                approved,
                key=lambda r: (
                    distance_to(r),
                    -data["restaurant_orders"].get(r.restaurant_id, 0),
                ),
            )[:8]
        ]
        trending_restaurants = [
            restaurant_entry(
                r,
                f"Pichle 14 din mein "
                f"{data['restaurant_recent'].get(r.restaurant_id, 0)} orders",
                data,
            )
            for r in sorted(
                approved,
                key=lambda r: data["restaurant_recent"].get(
                    r.restaurant_id, 0),
                reverse=True,
            )[:8]
        ]
        most_ordered_food = [
            item_entry(r, i, item_reason((r, i)), data)
            for r, i in sorted(
                all_items,
                key=lambda p: data["item_quantity"].get(p[1].item_id, 0),
                reverse=True,
            )[:10]
        ]
        best_rated = [
            restaurant_entry(
                r,
                f"Rating {r.rating} • "
                f"{data['review_counts'].get(r.restaurant_id, 0)} reviews",
                data,
            )
            for r in sorted(
                approved,
                key=lambda r: (
                    r.rating,
                    data["review_counts"].get(r.restaurant_id, 0),
                ),
                reverse=True,
            )[:8]
        ]
        budget_friendly = [
            item_entry(r, i, "Budget friendly — Rs.300 ya kam", data)
            for r, i in sorted(
                [pair for pair in all_items if pair[1].price <= 300],
                key=lambda p: (
                    -data["item_quantity"].get(p[1].item_id, 0),
                    p[1].price,
                ),
            )[:12]
        ]
        # Special offers: koi fake discount nahi. Offer ka matlab hai
        # featured ya top-rated + fast delivery restaurant.
        special_offers = []
        for restaurant in approved:
            if getattr(restaurant, "featured", False):
                offer = "Featured — top rated near you"
            elif (restaurant.rating >= 4.5
                  and restaurant.delivery_minutes <= 30):
                offer = "Top rated near you • fast delivery"
            else:
                continue
            special_offers.append(restaurant_entry(
                restaurant, offer, data, extra={"offer": offer}
            ))
        special_offers.sort(key=lambda e: e["rating"], reverse=True)

        recently_viewed = []
        for restaurant_id in data["viewed_ids"][:8]:
            restaurant = system.find_restaurant(restaurant_id)
            if restaurant is None or not restaurant.approved:
                continue
            viewed_at = next(
                (v["viewed_at"] for v in data["views"]
                 if v["restaurant_id"] == restaurant_id), ""
            )
            recently_viewed.append(restaurant_entry(
                restaurant, "Tum ne ye recently dekha tha", data,
                extra={"viewed_at": viewed_at},
            ))

        featured_restaurants = [
            restaurant_entry(r, "Featured restaurant — admin ki pasand", data)
            for r in approved if getattr(r, "featured", False)
        ]
        featured_items = [
            item_entry(r, i, "Featured item — admin ki pasand", data)
            for r, i in all_items if getattr(i, "featured", False)
        ]

        return {
            "recommended_restaurants": recommended_restaurants,
            "recommended_items": recommended_items,
            "popular_near_you": popular_near_you,
            "trending_restaurants": trending_restaurants,
            "most_ordered_food": most_ordered_food,
            "best_rated": best_rated,
            "budget_friendly": budget_friendly,
            "special_offers": special_offers[:8],
            "recently_viewed": recently_viewed,
            "featured_restaurants": featured_restaurants,
            "featured_items": featured_items,
            "personalized": personalized,
            "basis": basis,
        }

    # ----- Admin dashboard: stats, customers, restaurants -----
    @app.get("/admin/stats")
    def admin_stats(date_from: str = "", date_to: str = "",
                    user=Depends(current_user)):
        require_role(user, "admin")
        return build_admin_stats(
            system, platform,
            date_from=date_from or None, date_to=date_to or None,
            order_to_dict=order_to_dict,
        )

    @app.get("/admin/customers")
    def admin_customers(user=Depends(current_user)):
        require_role(user, "admin")
        orders_by_customer = defaultdict(list)
        for order in system.all_orders():
            orders_by_customer[order.customer.customer_id].append(order)
        customers = []
        for account in platform["users"].values():
            if account["role"] != "customer":
                continue
            orders = orders_by_customer.get(account.get("linked_id", ""), [])
            customers.append({
                "name": account["name"], "email": account["email"],
                "phone": account.get("phone", ""),
                "address": account.get("address", ""),
                "linked_id": account.get("linked_id", ""),
                "created_at": account.get("created_at", ""),
                "approved": bool(account.get("approved", True)),
                "order_count": len(orders),
                # total_spent = Delivered orders ka sum
                "total_spent": revenue_of(orders),
                "last_order_at": max(
                    [o.created_at for o in orders], default=""
                ),
            })
        customers.sort(key=lambda c: c["created_at"], reverse=True)
        return {"customers": customers}

    @app.get("/admin/restaurants")
    def admin_restaurants(user=Depends(current_user)):
        require_role(user, "admin")
        orders_by_restaurant = defaultdict(list)
        for order in system.all_orders():
            orders_by_restaurant[order.restaurant.restaurant_id].append(order)
        restaurants = []
        for restaurant in system.restaurants:
            entry = restaurant_to_dict(restaurant, platform["reviews"])
            orders = orders_by_restaurant.get(restaurant.restaurant_id, [])
            entry["order_count"] = len(orders)
            # revenue = Delivered orders ka sum
            entry["revenue"] = revenue_of(orders)
            entry["menu_count"] = len(restaurant.menu)
            restaurants.append(entry)
        return {"restaurants": restaurants}

    # ----- Admin reports (JSON + PDF/DOCX/CSV download + history) -----
    @app.get("/admin/reports")
    def admin_report(period: str = "daily", date_from: str = "",
                     date_to: str = "", search: str = "",
                     user=Depends(current_user)):
        require_role(user, "admin")
        if period not in ("daily", "weekly", "monthly"):
            raise HTTPException(status_code=400, detail="Period ghalat hai")
        return build_report(
            system, platform, period=period,
            date_from=date_from or None, date_to=date_to or None,
            search=search,
        )

    def report_file_response(report, report_format, filename, report_id=None):
        try:
            content = RENDERERS[report_format](report)
        except ImportError:
            raise HTTPException(
                status_code=500,
                detail="Report library install nahi hai, "
                       "pip install -r requirements.txt chalao",
            )
        headers = {
            "Content-Disposition": f'attachment; filename="{filename}"'
        }
        if report_id is not None:
            headers["X-Report-Id"] = str(report_id)
        return Response(
            content=content, media_type=MEDIA_TYPES[report_format],
            headers=headers,
        )

    @app.post("/admin/reports/generate")
    def admin_report_generate(request: ReportGenerateRequest,
                              user=Depends(current_user)):
        require_role(user, "admin")
        report_format = request.format.lower().strip()
        if report_format not in RENDERERS:
            raise HTTPException(
                status_code=400, detail="Format pdf/docx/csv mein se ho"
            )
        if request.period not in ("daily", "weekly", "monthly"):
            raise HTTPException(status_code=400, detail="Period ghalat hai")
        report = build_report(
            system, platform, period=request.period,
            date_from=request.date_from, date_to=request.date_to,
        )
        filename = (
            f"foodstruct-report-{report['period']}-"
            f"{report['from']}-to-{report['to']}.{report_format}"
        )
        # Metadata history mein save karo taake baad mein dobara
        # download ho sake.
        saved = database.add_report(
            period=report["period"], date_from=report["from"],
            date_to=report["to"], report_format=report_format,
            created_by=user["email"], filename=filename,
            summary=report["summary"],
        )
        log(user["email"], f"Report generate ki ({filename})")
        return report_file_response(
            report, report_format, filename, report_id=saved["id"]
        )

    @app.get("/admin/reports/history")
    def admin_report_history(user=Depends(current_user)):
        require_role(user, "admin")
        return {"reports": database.list_reports()}

    @app.get("/admin/reports/history/{report_id}/download")
    def admin_report_download(report_id: int, user=Depends(current_user)):
        require_role(user, "admin")
        saved = database.get_report(report_id)
        if saved is None:
            raise HTTPException(status_code=404, detail="Report nahi mili")
        # Usi period/range/format se file dobara generate karo.
        report = build_report(
            system, platform, period=saved["period"],
            date_from=saved["date_from"], date_to=saved["date_to"],
        )
        return report_file_response(
            report, saved["format"],
            saved["filename"] or f"foodstruct-report.{saved['format']}",
            report_id=saved["id"],
        )

    # ----- Admin recommendations / featured -----
    @app.get("/admin/recommendations")
    def admin_recommendations(user=Depends(current_user)):
        require_role(user, "admin")
        data = recommendation_data(user)
        approved = [r for r in system.restaurants if r.approved]
        all_items = [
            (restaurant, item)
            for restaurant in approved
            for item in restaurant.menu
            if item.available
        ]

        popular_restaurants = [
            restaurant_entry(
                r,
                f"{data['restaurant_orders'].get(r.restaurant_id, 0)} orders"
                f" • rating {r.rating}",
                data,
            )
            for r in sorted(
                approved,
                key=lambda r: (
                    data["restaurant_orders"].get(r.restaurant_id, 0),
                    r.rating,
                ),
                reverse=True,
            )[:8]
        ]
        trending_items = [
            item_entry(
                r, i,
                f"Pichle 14 din mein "
                f"{data['item_recent'].get(i.item_id, 0)} dafa order hua",
                data,
            )
            for r, i in sorted(
                all_items,
                key=lambda p: data["item_recent"].get(p[1].item_id, 0),
                reverse=True,
            )[:10]
        ]

        # Sab se zyada recommend/order honay wali categories.
        category_counts = Counter()
        for order in system.all_orders():
            if order.status == OrderStatus.CANCELLED:
                continue
            for order_item in order.items:
                found = data["item_lookup"].get(order_item.menu_item.item_id)
                category = (found[1].category if found
                            else order_item.menu_item.category)
                category_counts[category] += order_item.quantity
        most_recommended_categories = [
            {"category": category, "orders": count}
            for category, count in category_counts.most_common(8)
        ]

        featured_restaurants = [
            r for r in system.restaurants if getattr(r, "featured", False)
        ]
        featured_items = [
            (r, i) for r in system.restaurants for i in r.menu
            if getattr(i, "featured", False)
        ]
        featured_restaurant_ids = {
            r.restaurant_id for r in featured_restaurants
        }
        featured_item_ids = {i.item_id for _, i in featured_items}
        # Honest approx: featured restaurant se ya featured item wala
        # order ginna jata hai. Ye exact attribution nahi hai kyun ke
        # ye track nahi hota ke order recommendation click se aaya.
        orders_from_featured = sum(
            1 for order in system.all_orders()
            if order.status != OrderStatus.CANCELLED
            and (
                order.restaurant.restaurant_id in featured_restaurant_ids
                or any(
                    oi.menu_item.item_id in featured_item_ids
                    for oi in order.items
                )
            )
        )
        performance = {
            "total_views": len(database.list_restaurant_views()),
            "featured_restaurants_count": len(featured_restaurants),
            "featured_items_count": len(featured_items),
            "orders_from_featured": orders_from_featured,
            "note": ("orders_from_featured approx hai: featured "
                     "restaurant/item walay orders ginay gaye hain, "
                     "click-level attribution track nahi hoti"),
        }
        return {
            "popular_recommended_restaurants": popular_restaurants,
            "trending_items": trending_items,
            "most_recommended_categories": most_recommended_categories,
            "performance": performance,
            "featured_restaurants": [
                restaurant_entry(r, "Featured restaurant", data)
                for r in featured_restaurants
            ],
            "featured_items": [
                item_entry(r, i, "Featured item", data)
                for r, i in featured_items
            ],
        }

    @app.post("/admin/recommendations/feature")
    def admin_feature(request: FeatureRequest, user=Depends(current_user)):
        require_role(user, "admin")
        if request.type == "restaurant":
            restaurant = system.find_restaurant(request.id)
            if restaurant is None:
                raise HTTPException(
                    status_code=404, detail="Restaurant nahi mila"
                )
            restaurant.featured = bool(request.featured)
            log(user["email"],
                f"Restaurant {restaurant.name} featured="
                f"{restaurant.featured}")
            save()
            return {"type": "restaurant", "id": restaurant.restaurant_id,
                    "featured": restaurant.featured,
                    "restaurant": restaurant_to_dict(
                        restaurant, platform["reviews"]
                    )}
        if request.type == "item":
            for restaurant in system.restaurants:
                item = restaurant.find_menu_item(request.id)
                if item is not None:
                    item.featured = bool(request.featured)
                    log(user["email"],
                        f"Item {item.name} featured={item.featured}")
                    save()
                    return {"type": "item", "id": item.item_id,
                            "featured": item.featured,
                            "item": {
                                "item_id": item.item_id, "name": item.name,
                                "price": item.price,
                                "category": item.category,
                                "restaurant_id": restaurant.restaurant_id,
                                "restaurant_name": restaurant.name,
                                "featured": item.featured,
                            }}
            raise HTTPException(status_code=404, detail="Item nahi mila")
        raise HTTPException(
            status_code=400, detail="Type restaurant ya item ho"
        )

    # ----- DSA Engine Room -----
    @app.post("/dsa/run")
    def dsa_run(request: DsaRunRequest):
        try:
            return run_dsa_operation(
                request.structure, request.operation,
                request.values, request.target,
            )
        except ValueError as error:
            raise HTTPException(status_code=400, detail=str(error))

    return app


app = create_app()
