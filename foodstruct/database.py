"""
FoodStruct Phase 5+ - SQLite database SQLAlchemy ke zariye.

Restaurants, menu, customers, riders, orders, status history,
shehar ki roads, users (auth), reviews, notifications, activity
logs, addresses aur payments save hotay hain. Program band karke
dobara kholo to sab waisa hi milega. Data structures waisi hi
chalti hain, database un ke peeche permanent storage hai.

Upgrade (admin dashboard + recommendations):
- orders.created_at aur users.created_at (charts/reports ke liye)
- restaurants.featured aur menu_items.featured (admin promote kar sakta hai)
- addresses mein id/label/user_email (saved addresses CRUD)
- nayi tables: restaurant_views (recommendations), reports (report history)
Purani database file khulay to _migrate() naye columns ALTER TABLE se
add kar deta hai aur purani rows ko backfill kar deta hai, data delete
nahi hota.
"""

import json
import os
from datetime import datetime

from sqlalchemy import create_engine, text

from .models import (
    Customer, MenuItem, Order, OrderItem, OrderStatus, Restaurant, Rider,
    now_iso,
)
from .system import FoodStructSystem

SCHEMA = [
    """CREATE TABLE IF NOT EXISTS restaurants (
        restaurant_id TEXT PRIMARY KEY, name TEXT NOT NULL, area TEXT NOT NULL,
        rating REAL NOT NULL, category TEXT, delivery_minutes INTEGER,
        owner_id TEXT, approved INTEGER, featured INTEGER DEFAULT 0
    )""",
    """CREATE TABLE IF NOT EXISTS menu_items (
        item_id TEXT PRIMARY KEY, restaurant_id TEXT NOT NULL, name TEXT NOT NULL,
        price INTEGER NOT NULL, category TEXT, description TEXT,
        available INTEGER, featured INTEGER DEFAULT 0
    )""",
    """CREATE TABLE IF NOT EXISTS customers (
        customer_id TEXT PRIMARY KEY, name TEXT NOT NULL, phone TEXT NOT NULL,
        address TEXT NOT NULL
    )""",
    """CREATE TABLE IF NOT EXISTS riders (
        rider_id TEXT PRIMARY KEY, name TEXT NOT NULL, phone TEXT NOT NULL,
        is_available INTEGER NOT NULL, area TEXT, online INTEGER,
        approved INTEGER, earnings INTEGER, deliveries_completed INTEGER
    )""",
    """CREATE TABLE IF NOT EXISTS orders (
        order_id TEXT PRIMARY KEY, customer_id TEXT NOT NULL,
        restaurant_id TEXT NOT NULL, rider_id TEXT, status TEXT NOT NULL,
        is_vip INTEGER NOT NULL, is_urgent INTEGER NOT NULL,
        total INTEGER NOT NULL, delivery_address TEXT, payment_method TEXT,
        assignment_explanation TEXT, created_at TEXT
    )""",
    """CREATE TABLE IF NOT EXISTS order_items (
        order_id TEXT NOT NULL, item_id TEXT NOT NULL, name TEXT NOT NULL,
        price INTEGER NOT NULL, quantity INTEGER NOT NULL, category TEXT
    )""",
    """CREATE TABLE IF NOT EXISTS status_history (
        order_id TEXT NOT NULL, position INTEGER NOT NULL, status TEXT NOT NULL
    )""",
    """CREATE TABLE IF NOT EXISTS roads (
        from_location TEXT NOT NULL, to_location TEXT NOT NULL,
        distance_km REAL NOT NULL
    )""",
    """CREATE TABLE IF NOT EXISTS users (
        email TEXT PRIMARY KEY, name TEXT NOT NULL, password_hash TEXT NOT NULL,
        role TEXT NOT NULL, phone TEXT, address TEXT, linked_id TEXT,
        approved INTEGER, created_at TEXT
    )""",
    """CREATE TABLE IF NOT EXISTS reviews (
        restaurant_id TEXT NOT NULL, customer_name TEXT NOT NULL,
        rating INTEGER NOT NULL, comment TEXT
    )""",
    """CREATE TABLE IF NOT EXISTS notifications (
        user_email TEXT NOT NULL, message TEXT NOT NULL, time TEXT NOT NULL
    )""",
    """CREATE TABLE IF NOT EXISTS activity_logs (
        time TEXT NOT NULL, actor TEXT NOT NULL, action TEXT NOT NULL
    )""",
    # Saved addresses: id/label/user_email ke saath taake har customer
    # sirf apne addresses dekh/badle sake. customer_id purani compat ke liye.
    """CREATE TABLE IF NOT EXISTS addresses (
        id INTEGER PRIMARY KEY, customer_id TEXT, address TEXT NOT NULL,
        label TEXT, user_email TEXT
    )""",
    """CREATE TABLE IF NOT EXISTS payments (
        order_id TEXT NOT NULL, method TEXT NOT NULL,
        amount INTEGER NOT NULL, status TEXT NOT NULL
    )""",
    # Recommendation engine: kis user ne konsa restaurant kab dekha.
    """CREATE TABLE IF NOT EXISTS restaurant_views (
        id INTEGER PRIMARY KEY AUTOINCREMENT, user_email TEXT NOT NULL,
        restaurant_id TEXT NOT NULL, viewed_at TEXT NOT NULL
    )""",
    # Admin reports ki history: file dobara generate karne ke liye metadata.
    """CREATE TABLE IF NOT EXISTS reports (
        id INTEGER PRIMARY KEY AUTOINCREMENT, period TEXT NOT NULL,
        date_from TEXT, date_to TEXT, format TEXT NOT NULL,
        created_at TEXT NOT NULL, created_by TEXT, filename TEXT,
        summary_json TEXT
    )""",
]

TABLES = [
    "restaurants", "menu_items", "customers", "riders", "orders",
    "order_items", "status_history", "roads", "users", "reviews",
    "notifications", "activity_logs", "addresses", "payments",
    "restaurant_views", "reports",
]

SYSTEM_TABLES = TABLES[:8]

# Purani DB mein jo columns nahi thay, wo yahan se add hotay hain.
# (table, column, SQL type/default)
MIGRATIONS = [
    ("restaurants", "featured", "INTEGER DEFAULT 0"),
    ("menu_items", "featured", "INTEGER DEFAULT 0"),
    ("orders", "created_at", "TEXT"),
    ("order_items", "category", "TEXT"),
    ("users", "created_at", "TEXT"),
    ("addresses", "id", "INTEGER"),
    ("addresses", "label", "TEXT"),
    ("addresses", "user_email", "TEXT"),
]


class FoodStructDatabase:
    def __init__(self, path="data/foodstruct.db"):
        self.path = path
        if path != ":memory:":
            directory = os.path.dirname(path)
            if directory:
                os.makedirs(directory, exist_ok=True)
            url = f"sqlite:///{path}"
        else:
            url = "sqlite://"
        self.engine = create_engine(url)
        with self.engine.begin() as connection:
            for statement in SCHEMA:
                connection.execute(text(statement))
            self._migrate(connection)

    def _migrate(self, connection):
        """Purani database file ko naye columns do, data chhue baghair.

        PRAGMA table_info se check karo ke column hai ya nahi; na ho
        to ALTER TABLE ADD COLUMN. Phir khaali created_at rows ko
        abhi ke waqt se backfill karo taake charts mein aa saken.
        """
        for table, column, definition in MIGRATIONS:
            existing = {
                row[1] for row in connection.execute(
                    text(f"PRAGMA table_info({table})")
                )
            }
            if column not in existing:
                connection.execute(
                    text(f"ALTER TABLE {table} ADD COLUMN {column} {definition}")
                )
        now = now_iso()
        connection.execute(
            text("UPDATE orders SET created_at = :now "
                 "WHERE created_at IS NULL OR created_at = ''"),
            {"now": now},
        )
        connection.execute(
            text("UPDATE users SET created_at = :now "
                 "WHERE created_at IS NULL OR created_at = ''"),
            {"now": now},
        )
        # Purane addresses ko id (rowid) aur label de do.
        connection.execute(
            text("UPDATE addresses SET id = rowid WHERE id IS NULL")
        )
        connection.execute(
            text("UPDATE addresses SET label = 'Home' "
                 "WHERE label IS NULL OR label = ''")
        )

    def close(self):
        self.engine.dispose()

    def is_empty(self):
        with self.engine.connect() as connection:
            total = connection.execute(
                text("SELECT COUNT(*) FROM restaurants")
            ).scalar()
        return total == 0

    def counts(self):
        with self.engine.connect() as connection:
            return {
                table: connection.execute(
                    text(f"SELECT COUNT(*) FROM {table}")
                ).scalar()
                for table in TABLES
            }

    # ----- System save/load -----
    def save_system(self, system):
        with self.engine.begin() as connection:
            for table in SYSTEM_TABLES:
                connection.execute(text(f"DELETE FROM {table}"))

            for restaurant in system.restaurants:
                connection.execute(
                    text("INSERT INTO restaurants (restaurant_id, name, area, "
                         "rating, category, delivery_minutes, owner_id, "
                         "approved, featured) VALUES "
                         "(:id,:name,:area,:rating,:category,:minutes,:owner,"
                         ":approved,:featured)"),
                    {"id": restaurant.restaurant_id, "name": restaurant.name,
                     "area": restaurant.area, "rating": restaurant.rating,
                     "category": restaurant.category,
                     "minutes": restaurant.delivery_minutes,
                     "owner": restaurant.owner_id,
                     "approved": int(restaurant.approved),
                     "featured": int(getattr(restaurant, "featured", False))},
                )
                for item in restaurant.menu:
                    connection.execute(
                        text("INSERT INTO menu_items (item_id, restaurant_id, "
                             "name, price, category, description, available, "
                             "featured) VALUES "
                             "(:id,:rid,:name,:price,:category,:description,"
                             ":available,:featured)"),
                        {"id": item.item_id, "rid": restaurant.restaurant_id,
                         "name": item.name, "price": item.price,
                         "category": item.category,
                         "description": item.description,
                         "available": int(item.available),
                         "featured": int(getattr(item, "featured", False))},
                    )

            for bucket in system.customers._buckets:
                for _, customer in bucket:
                    connection.execute(
                        text("INSERT INTO customers VALUES (:id,:name,:phone,:address)"),
                        {"id": customer.customer_id, "name": customer.name,
                         "phone": customer.phone, "address": customer.address},
                    )

            for rider in system.riders:
                connection.execute(
                    text("INSERT INTO riders VALUES "
                         "(:id,:name,:phone,:available,:area,:online,:approved,:earnings,:completed)"),
                    {"id": rider.rider_id, "name": rider.name,
                     "phone": rider.phone, "available": int(rider.is_available),
                     "area": rider.area, "online": int(rider.online),
                     "approved": int(rider.approved), "earnings": rider.earnings,
                     "completed": rider.deliveries_completed},
                )

            for order in system.all_orders():
                connection.execute(
                    text("INSERT INTO orders (order_id, customer_id, "
                         "restaurant_id, rider_id, status, is_vip, is_urgent, "
                         "total, delivery_address, payment_method, "
                         "assignment_explanation, created_at) VALUES "
                         "(:id,:cid,:rid,:rider,:status,:vip,:urgent,:total,"
                         ":address,:payment,:explanation,:created_at)"),
                    {"id": order.order_id, "cid": order.customer.customer_id,
                     "rid": order.restaurant.restaurant_id,
                     "rider": order.rider.rider_id if order.rider else None,
                     "status": order.status.value, "vip": int(order.is_vip),
                     "urgent": int(order.is_urgent), "total": order.total,
                     "address": order.delivery_address,
                     "payment": order.payment_method,
                     "explanation": order.assignment_explanation,
                     "created_at": getattr(order, "created_at", "") or now_iso()},
                )
                for order_item in order.items:
                    connection.execute(
                        text("INSERT INTO order_items (order_id, item_id, name, "
                             "price, quantity, category) VALUES "
                             "(:oid,:iid,:name,:price,:quantity,:category)"),
                        {"oid": order.order_id,
                         "iid": order_item.menu_item.item_id,
                         "name": order_item.menu_item.name,
                         "price": order_item.menu_item.price,
                         "quantity": order_item.quantity,
                         "category": order_item.menu_item.category},
                    )
                for position, status in enumerate(order.history_forward()):
                    connection.execute(
                        text("INSERT INTO status_history VALUES (:oid,:pos,:status)"),
                        {"oid": order.order_id, "pos": position, "status": status},
                    )

            saved_roads = set()
            for location in system.city.locations():
                for neighbour, distance in system.city.neighbours(location):
                    key = tuple(sorted([location, neighbour]))
                    if key not in saved_roads:
                        saved_roads.add(key)
                        connection.execute(
                            text("INSERT INTO roads VALUES (:from_loc,:to_loc,:km)"),
                            {"from_loc": location, "to_loc": neighbour,
                             "km": distance},
                        )

    def load_system(self):
        system = FoodStructSystem()
        with self.engine.connect() as connection:
            restaurants = {}
            for row in connection.execute(text("SELECT * FROM restaurants")).mappings():
                restaurant = Restaurant(
                    row["restaurant_id"], row["name"], row["area"], row["rating"],
                    category=row["category"] or "General",
                    delivery_minutes=row["delivery_minutes"] or 30,
                    owner_id=row["owner_id"] or "",
                    approved=bool(row["approved"]) if row["approved"] is not None else True,
                    featured=bool(row["featured"]) if row["featured"] is not None else False,
                )
                restaurants[restaurant.restaurant_id] = restaurant
                system.add_restaurant(restaurant)

            for row in connection.execute(text("SELECT * FROM menu_items")).mappings():
                restaurant = restaurants.get(row["restaurant_id"])
                if restaurant is not None:
                    restaurant.add_menu_item(MenuItem(
                        row["item_id"], row["name"], row["price"],
                        category=row["category"] or "General",
                        description=row["description"] or "",
                        available=bool(row["available"])
                        if row["available"] is not None else True,
                        featured=bool(row["featured"])
                        if row["featured"] is not None else False,
                    ))

            customers = {}
            for row in connection.execute(text("SELECT * FROM customers")).mappings():
                customer = Customer(row["customer_id"], row["name"],
                                    row["phone"], row["address"])
                customers[customer.customer_id] = customer
                system.add_customer(customer)

            riders = {}
            for row in connection.execute(text("SELECT * FROM riders")).mappings():
                rider = Rider(
                    row["rider_id"], row["name"], row["phone"],
                    bool(row["is_available"]),
                    area=row["area"] or "Main Bazaar",
                    online=bool(row["online"]) if row["online"] is not None else True,
                    approved=bool(row["approved"])
                    if row["approved"] is not None else True,
                    earnings=row["earnings"] or 0,
                    deliveries_completed=row["deliveries_completed"] or 0,
                )
                riders[rider.rider_id] = rider
                system.add_rider(rider)

            for row in connection.execute(text("SELECT * FROM roads")).mappings():
                system.add_road(row["from_location"], row["to_location"],
                                row["distance_km"])

            highest_order_number = 1000
            order_rows = list(connection.execute(
                text("SELECT * FROM orders ORDER BY order_id")
            ).mappings())
            for row in order_rows:
                items = [
                    OrderItem(
                        MenuItem(item_row["item_id"], item_row["name"],
                                 item_row["price"],
                                 category=item_row["category"] or "General"),
                        item_row["quantity"],
                    )
                    for item_row in connection.execute(
                        text("SELECT * FROM order_items WHERE order_id = :oid"),
                        {"oid": row["order_id"]},
                    ).mappings()
                ]
                # Purani DB mein "Ready" likha ho to naya naam samjho.
                status_value = row["status"]
                if status_value == "Ready":
                    status_value = "Ready for Pickup"
                order = Order(
                    order_id=row["order_id"],
                    customer=customers[row["customer_id"]],
                    restaurant=restaurants[row["restaurant_id"]],
                    items=items,
                    status=OrderStatus(status_value),
                    rider=riders.get(row["rider_id"]),
                    is_vip=bool(row["is_vip"]),
                    is_urgent=bool(row["is_urgent"]),
                    delivery_address=row["delivery_address"] or "",
                    payment_method=row["payment_method"] or "Cash on Delivery",
                    assignment_explanation=row["assignment_explanation"] or "",
                    created_at=row["created_at"] or now_iso(),
                )
                history = [
                    ("Ready for Pickup" if h["status"] == "Ready" else h["status"])
                    for h in connection.execute(
                        text("SELECT status FROM status_history "
                             "WHERE order_id = :oid ORDER BY position"),
                        {"oid": row["order_id"]},
                    ).mappings()
                ]
                if history:
                    order.status_history.head = None
                    order.status_history.tail = None
                    order.status_history._size = 0
                    for status in history:
                        order.status_history.append(OrderStatus(status))

                system.orders_by_id.put(order.order_id, order)
                # Sirf Placed orders kitchen lanes mein wapas jate hain.
                # Historical Delivered/Cancelled orders line mein nahi aate.
                if order.status == OrderStatus.PLACED:
                    if order.is_vip:
                        system.vip_lane.push(order, priority=0)
                    elif order.is_urgent:
                        system.kitchen_deque.add_front(order)
                    else:
                        system.kitchen_deque.add_back(order)

                try:
                    number = int(order.order_id.split("-")[1])
                    highest_order_number = max(highest_order_number, number)
                except (IndexError, ValueError):
                    pass

        system._next_order_number = highest_order_number + 1
        return system

    # ----- Platform data (users, reviews, notifications, logs) -----
    def save_platform(self, platform):
        with self.engine.begin() as connection:
            for table in ("users", "reviews", "notifications",
                          "activity_logs", "addresses", "payments"):
                connection.execute(text(f"DELETE FROM {table}"))
            for user in platform.get("users", {}).values():
                connection.execute(
                    text("INSERT INTO users (email, name, password_hash, role, "
                         "phone, address, linked_id, approved, created_at) "
                         "VALUES (:email,:name,:hash,:role,:phone,:address,"
                         ":linked,:approved,:created_at)"),
                    {"email": user["email"], "name": user["name"],
                     "hash": user["password_hash"], "role": user["role"],
                     "phone": user.get("phone", ""),
                     "address": user.get("address", ""),
                     "linked": user.get("linked_id", ""),
                     "approved": int(user.get("approved", True)),
                     "created_at": user.get("created_at") or now_iso()},
                )
            for review in platform.get("reviews", []):
                connection.execute(
                    text("INSERT INTO reviews VALUES (:rid,:name,:rating,:comment)"),
                    {"rid": review["restaurant_id"],
                     "name": review["customer_name"],
                     "rating": review["rating"],
                     "comment": review.get("comment", "")},
                )
            for email, notes in platform.get("notifications", {}).items():
                for note in notes:
                    connection.execute(
                        text("INSERT INTO notifications VALUES (:email,:message,:time)"),
                        {"email": email, "message": note["message"],
                         "time": note["time"]},
                    )
            for log in platform.get("activity_logs", []):
                connection.execute(
                    text("INSERT INTO activity_logs VALUES (:time,:actor,:action)"),
                    log,
                )
            # Saved addresses (nayi shape). Agar sirf purani shape
            # {customer_id: [address]} ho to usay bhi save kar do.
            saved = platform.get("saved_addresses")
            if saved is None:
                saved = [
                    {"id": None, "customer_id": customer_id, "address": address,
                     "label": "Home", "user_email": ""}
                    for customer_id, addresses
                    in platform.get("addresses", {}).items()
                    for address in addresses
                ]
            for entry in saved:
                connection.execute(
                    text("INSERT INTO addresses (id, customer_id, address, "
                         "label, user_email) VALUES "
                         "(:id,:cid,:address,:label,:email)"),
                    {"id": entry.get("id"),
                     "cid": entry.get("customer_id", ""),
                     "address": entry["address"],
                     "label": entry.get("label", "Home"),
                     "email": entry.get("user_email", "")},
                )
            for payment in platform.get("payments", []):
                connection.execute(
                    text("INSERT INTO payments VALUES (:oid,:method,:amount,:status)"),
                    {"oid": payment["order_id"], "method": payment["method"],
                     "amount": payment["amount"], "status": payment["status"]},
                )

    def load_platform(self):
        platform = {"users": {}, "reviews": [], "notifications": {},
                    "activity_logs": [], "addresses": {}, "payments": [],
                    "saved_addresses": []}
        with self.engine.connect() as connection:
            for row in connection.execute(text("SELECT * FROM users")).mappings():
                platform["users"][row["email"]] = {
                    "email": row["email"], "name": row["name"],
                    "password_hash": row["password_hash"], "role": row["role"],
                    "phone": row["phone"] or "", "address": row["address"] or "",
                    "linked_id": row["linked_id"] or "",
                    "approved": bool(row["approved"])
                    if row["approved"] is not None else True,
                    "created_at": row["created_at"] or now_iso(),
                }
            platform["reviews"] = [
                dict(row) for row in connection.execute(
                    text("SELECT * FROM reviews")
                ).mappings()
            ]
            for row in connection.execute(
                text("SELECT * FROM notifications")
            ).mappings():
                platform["notifications"].setdefault(row["user_email"], []).append(
                    {"message": row["message"], "time": row["time"]}
                )
            platform["activity_logs"] = [
                dict(row) for row in connection.execute(
                    text("SELECT * FROM activity_logs")
                ).mappings()
            ]
            for row in connection.execute(
                text("SELECT * FROM addresses ORDER BY id")
            ).mappings():
                entry = {
                    "id": row["id"],
                    "customer_id": row["customer_id"] or "",
                    "address": row["address"],
                    "label": row["label"] or "Home",
                    "user_email": row["user_email"] or "",
                }
                platform["saved_addresses"].append(entry)
                # Purani shape bhi bana do (backward compat).
                if entry["customer_id"]:
                    platform["addresses"].setdefault(
                        entry["customer_id"], []
                    ).append(entry["address"])
            platform["payments"] = [
                dict(row) for row in connection.execute(
                    text("SELECT * FROM payments")
                ).mappings()
            ]
        return platform

    # ----- Restaurant views (recommendations) -----
    def add_restaurant_view(self, user_email, restaurant_id, viewed_at=None):
        viewed_at = viewed_at or now_iso()
        with self.engine.begin() as connection:
            connection.execute(
                text("INSERT INTO restaurant_views "
                     "(user_email, restaurant_id, viewed_at) "
                     "VALUES (:email,:rid,:at)"),
                {"email": user_email, "rid": restaurant_id, "at": viewed_at},
            )
        return viewed_at

    def list_restaurant_views(self, user_email=None):
        query = "SELECT * FROM restaurant_views"
        params = {}
        if user_email:
            query += " WHERE user_email = :email"
            params["email"] = user_email
        query += " ORDER BY viewed_at DESC, id DESC"
        with self.engine.connect() as connection:
            return [dict(row) for row in
                    connection.execute(text(query), params).mappings()]

    # ----- Reports history -----
    def add_report(self, period, date_from, date_to, report_format,
                   created_by, filename, summary):
        created_at = now_iso()
        with self.engine.begin() as connection:
            result = connection.execute(
                text("INSERT INTO reports (period, date_from, date_to, "
                     "format, created_at, created_by, filename, summary_json) "
                     "VALUES (:period,:from,:to,:format,:created,:by,"
                     ":filename,:summary)"),
                {"period": period, "from": date_from, "to": date_to,
                 "format": report_format, "created": created_at,
                 "by": created_by, "filename": filename,
                 "summary": json.dumps(summary)},
            )
            report_id = result.lastrowid
        return self.get_report(report_id)

    def list_reports(self):
        with self.engine.connect() as connection:
            rows = [dict(row) for row in connection.execute(
                text("SELECT * FROM reports ORDER BY id DESC")
            ).mappings()]
        for row in rows:
            row["summary"] = _parse_summary(row.pop("summary_json", None))
        return rows

    def get_report(self, report_id):
        with self.engine.connect() as connection:
            row = connection.execute(
                text("SELECT * FROM reports WHERE id = :id"),
                {"id": report_id},
            ).mappings().first()
        if row is None:
            return None
        report = dict(row)
        report["summary"] = _parse_summary(report.pop("summary_json", None))
        return report


def _parse_summary(summary_json):
    try:
        return json.loads(summary_json) if summary_json else {}
    except (TypeError, ValueError):
        return {}
