"""Admin stats aur reports ki aggregation (asal orders se, koi fake data nahi).

Revenue ki definition: sirf Delivered orders ke totals ka sum.
Pending ki definition: Placed/Accepted/Preparing/Ready for Pickup/
Picked Up/On the Way. Cancelled aur Rejected alag ginay jate hain.
"""

from collections import Counter, defaultdict
from datetime import date, datetime, timedelta

from .models import OrderStatus

PENDING_STATUSES = {
    OrderStatus.PLACED, OrderStatus.ACCEPTED, OrderStatus.PREPARING,
    OrderStatus.READY, OrderStatus.PICKED_UP, OrderStatus.ON_THE_WAY,
}

REVENUE_NOTE = "Revenue = Delivered orders ke totals ka sum (Rs.)"


def parse_date(value):
    """'YYYY-MM-DD' ko date banao; khaali/ghalat ho to None."""
    if not value:
        return None
    try:
        return datetime.strptime(str(value)[:10], "%Y-%m-%d").date()
    except ValueError:
        return None


def order_date(order):
    """Order ki created_at se date nikalo (purane orders par aaj)."""
    created = getattr(order, "created_at", "") or ""
    parsed = parse_date(created)
    return parsed or date.today()


def order_datetime(order):
    created = getattr(order, "created_at", "") or ""
    try:
        return datetime.fromisoformat(created)
    except ValueError:
        return datetime.combine(order_date(order), datetime.min.time())


def filter_orders(orders, date_from=None, date_to=None):
    """Date range (dono ends inclusive) ke orders do."""
    start, end = parse_date(date_from), parse_date(date_to)
    result = []
    for order in orders:
        day = order_date(order)
        if start and day < start:
            continue
        if end and day > end:
            continue
        result.append(order)
    return result


def revenue_of(orders):
    return sum(o.total for o in orders if o.status == OrderStatus.DELIVERED)


def _bucket_series(orders, start, end, bucket):
    """Daily/weekly/monthly buckets zero-fill ke saath.

    bucket: 'day' | 'week' | 'month'. Har row mein label, orders,
    revenue (Delivered), completed, pending, cancelled.
    """
    grouped = defaultdict(list)
    for order in orders:
        grouped[_bucket_key(order_date(order), bucket)].append(order)

    rows = []
    cursor = _bucket_start(start, bucket)
    last = _bucket_start(end, bucket)
    guard = 0
    while cursor <= last and guard < 400:
        guard += 1
        key = _bucket_key(cursor, bucket)
        bucket_orders = grouped.get(key, [])
        row = {
            "orders": len(bucket_orders),
            "revenue": revenue_of(bucket_orders),
            "completed": sum(
                1 for o in bucket_orders if o.status == OrderStatus.DELIVERED
            ),
            "pending": sum(
                1 for o in bucket_orders if o.status in PENDING_STATUSES
            ),
            "cancelled": sum(
                1 for o in bucket_orders if o.status == OrderStatus.CANCELLED
            ),
        }
        if bucket == "day":
            row = {"date": cursor.isoformat(), **row}
        elif bucket == "week":
            iso = cursor.isocalendar()
            row = {"week": f"{iso[0]}-W{iso[1]:02d}",
                   "week_start": cursor.isoformat(), **row}
        else:
            row = {"month": cursor.strftime("%Y-%m"), **row}
        rows.append(row)
        cursor = _next_bucket(cursor, bucket)
    return rows


def _bucket_start(day, bucket):
    if bucket == "week":
        return day - timedelta(days=day.weekday())  # Monday
    if bucket == "month":
        return day.replace(day=1)
    return day


def _bucket_key(day, bucket):
    return _bucket_start(day, bucket).isoformat()


def _next_bucket(day, bucket):
    if bucket == "week":
        return day + timedelta(days=7)
    if bucket == "month":
        if day.month == 12:
            return day.replace(year=day.year + 1, month=1)
        return day.replace(month=day.month + 1)
    return day + timedelta(days=1)


def build_admin_stats(system, platform, date_from=None, date_to=None,
                      order_to_dict=None):
    """GET /admin/stats ka data. Date range diya jaye to order metrics
    usi range ke hote hain; customers/restaurants totals hamesha kul."""
    all_orders = system.all_orders()
    orders = filter_orders(all_orders, date_from, date_to)
    today = date.today()
    start = parse_date(date_from)
    end = parse_date(date_to) or today

    status_counts = Counter(o.status.value for o in orders)
    customers = [u for u in platform["users"].values()
                 if u["role"] == "customer"]

    daily_start = start or (end - timedelta(days=13))  # last 14 din
    weekly_start = start or (end - timedelta(days=55))  # last 8 haftay
    monthly_start = start or _bucket_start(end, "month") - timedelta(days=150)

    recent_orders = sorted(
        all_orders, key=lambda o: (order_datetime(o), o.order_id), reverse=True
    )[:10]
    recent_customers = sorted(
        customers, key=lambda u: u.get("created_at", ""), reverse=True
    )[:10]

    return {
        "total_customers": len(customers),
        "total_restaurants": len(system.restaurants),
        "total_orders": len(orders),
        "todays_orders": sum(
            1 for o in all_orders if order_date(o) == today
        ),
        "completed_orders": status_counts.get("Delivered", 0),
        "pending_orders": sum(
            1 for o in orders if o.status in PENDING_STATUSES
        ),
        "cancelled_orders": status_counts.get("Cancelled", 0),
        "total_revenue": revenue_of(orders),
        "revenue_note": REVENUE_NOTE,
        "date_from": start.isoformat() if start else None,
        "date_to": end.isoformat(),
        "daily_orders": _bucket_series(orders, daily_start, end, "day"),
        "weekly_orders": _bucket_series(orders, weekly_start, end, "week"),
        "monthly_revenue": _bucket_series(
            orders, monthly_start, end, "month"
        ),
        "status_distribution": [
            {"status": status, "count": count}
            for status, count in sorted(status_counts.items())
        ],
        "recent_orders": [
            order_to_dict(o) if order_to_dict else {"order_id": o.order_id}
            for o in recent_orders
        ],
        "recent_customers": [
            {"name": u["name"], "email": u["email"],
             "created_at": u.get("created_at", "")}
            for u in recent_customers
        ],
    }


# Report period ke default ranges (jab date na di jaye).
PERIOD_DEFAULT_DAYS = {"daily": 13, "weekly": 55, "monthly": 179}
PERIOD_BUCKETS = {"daily": "day", "weekly": "week", "monthly": "month"}


def build_report(system, platform, period="daily", date_from=None,
                 date_to=None, search=""):
    """GET /admin/reports ka structured report (asal records se).

    search sirf restaurant_performance aur popular_items rows ko
    filter karta hai; summary/rows hamesha poori range ke hote hain.
    """
    if period not in PERIOD_BUCKETS:
        period = "daily"
    today = date.today()
    end = parse_date(date_to) or today
    start = parse_date(date_from) or (
        end - timedelta(days=PERIOD_DEFAULT_DAYS[period])
    )
    if start > end:
        start, end = end, start

    orders = filter_orders(
        system.all_orders(), start.isoformat(), end.isoformat()
    )

    new_customers = sum(
        1 for u in platform["users"].values()
        if u["role"] == "customer"
        and start <= (parse_date(u.get("created_at")) or today) <= end
    )
    summary = {
        "orders": len(orders),
        "revenue": revenue_of(orders),
        "completed": sum(
            1 for o in orders if o.status == OrderStatus.DELIVERED
        ),
        "pending": sum(1 for o in orders if o.status in PENDING_STATUSES),
        "cancelled": sum(
            1 for o in orders if o.status == OrderStatus.CANCELLED
        ),
        "customers_active": len({o.customer.customer_id for o in orders}),
        "new_customers": new_customers,
    }

    # Restaurant performance: orders + Delivered revenue.
    per_restaurant = {}
    for order in orders:
        entry = per_restaurant.setdefault(order.restaurant.restaurant_id, {
            "restaurant_id": order.restaurant.restaurant_id,
            "restaurant": order.restaurant.name,
            "orders": 0, "revenue": 0, "completed": 0,
        })
        entry["orders"] += 1
        if order.status == OrderStatus.DELIVERED:
            entry["revenue"] += order.total
            entry["completed"] += 1
    restaurant_performance = sorted(
        per_restaurant.values(),
        key=lambda e: (e["revenue"], e["orders"]), reverse=True,
    )

    # Popular items: quantity aur revenue (Delivered orders se revenue,
    # quantity tamam non-cancelled orders se).
    per_item = {}
    for order in orders:
        if order.status == OrderStatus.CANCELLED:
            continue
        for order_item in order.items:
            entry = per_item.setdefault(order_item.menu_item.item_id, {
                "item_id": order_item.menu_item.item_id,
                "item": order_item.menu_item.name,
                "restaurant": order.restaurant.name,
                "quantity": 0, "revenue": 0,
            })
            entry["quantity"] += order_item.quantity
            if order.status == OrderStatus.DELIVERED:
                entry["revenue"] += order_item.subtotal
    popular_items = sorted(
        per_item.values(),
        key=lambda e: (e["quantity"], e["revenue"]), reverse=True,
    )[:20]

    if search:
        needle = search.strip().lower()
        restaurant_performance = [
            e for e in restaurant_performance
            if needle in e["restaurant"].lower()
        ]
        popular_items = [
            e for e in popular_items if needle in e["item"].lower()
        ]

    status_counts = Counter(o.status.value for o in orders)
    return {
        "period": period,
        "from": start.isoformat(),
        "to": end.isoformat(),
        "revenue_note": REVENUE_NOTE,
        "summary": summary,
        "rows": _bucket_series(orders, start, end, PERIOD_BUCKETS[period]),
        "restaurant_performance": restaurant_performance,
        "popular_items": popular_items,
        "status_summary": [
            {"status": status, "count": count}
            for status, count in sorted(status_counts.items())
        ],
    }
