"""FoodStruct demo data: 4 restaurants, customers, riders, shehar ka map.

Upgrade: menu mein Chinese/Healthy/Fast Food waghera categories add
hui hain taake recommendations ki har category mein kuch ho, aur
include_history=True par pichle ~60 din ke clearly-demo backdated
orders bhi bante hain taake admin charts/reports asal DB rows se
aggregate hon. Historical orders zyada tar Delivered/Cancelled
(terminal) hain, is liye kitchen lanes mein kabhi nahi aate.
"""

import random
from datetime import datetime, timedelta

from .models import Customer, MenuItem, Order, OrderItem, OrderStatus, Restaurant, Rider
from .system import FoodStructSystem

# Extra demo customers (sirf history ke saath). In ke platform accounts
# api.py DEMO_CUSTOMERS mein hain, linked_id yahi C2/C3/C4 hai.
EXTRA_DEMO_CUSTOMERS = [
    Customer("C2", "Fatima Noor", "0301-1111111", "Model Town"),
    Customer("C3", "Hassan Raza", "0302-2222222", "Hospital Chowk"),
    Customer("C4", "Ayesha Khan", "0303-3333333", "College Road"),
]


def build_demo_system(include_history=False):
    system = FoodStructSystem()

    burger_house = Restaurant("R1", "Burger House", "Main Bazaar", 4.5, category="Fast Food", delivery_minutes=25, owner_id="owner@foodstruct.pk")
    burger_house.add_menu_item(MenuItem("M1", "Zinger Burger", 450, "Burgers", "Crispy chicken fillet, cheese aur special sauce", featured=True))
    burger_house.add_menu_item(MenuItem("M2", "Loaded Fries", 300, "Sides", "Cheese sauce aur jalapenos ke saath"))
    burger_house.add_menu_item(MenuItem("M3", "Cold Drink", 120, "Drinks", "Thandi soft drink 345ml"))
    burger_house.add_menu_item(MenuItem("M11", "Chicken Nuggets (6 pcs)", 280, "Fast Food", "Golden crispy nuggets dip ke saath"))
    burger_house.add_menu_item(MenuItem("M12", "Chicken Shawarma", 250, "Fast Food", "Garlic sauce wala chicken shawarma wrap"))

    desi_kitchen = Restaurant("R2", "Desi Kitchen", "College Road", 4.8, category="Desi", delivery_minutes=35, featured=True)
    desi_kitchen.add_menu_item(MenuItem("M4", "Chicken Biryani", 350, "Rice", "Masaledar chicken biryani raita ke saath", featured=True))
    desi_kitchen.add_menu_item(MenuItem("M5", "Chicken Karahi (Half)", 900, "Desi", "Desi ghee karahi, adrak aur hari mirch"))
    desi_kitchen.add_menu_item(MenuItem("M13", "Chicken Chow Mein", 380, "Chinese", "Wok tossed noodles, chicken aur sabziyan"))
    desi_kitchen.add_menu_item(MenuItem("M14", "Egg Fried Rice", 320, "Chinese", "Smoky egg fried rice spring onions ke saath"))

    pizza_point = Restaurant("R3", "Pizza Point", "University Road", 4.2, category="Pizza", delivery_minutes=40)
    pizza_point.add_menu_item(MenuItem("M6", "Chicken Tikka Pizza", 850, "Pizza", "Chicken tikka chunks aur mozzarella"))
    pizza_point.add_menu_item(MenuItem("M7", "Garlic Bread", 250, "Sides", "Garlic butter bread sticks"))
    pizza_point.add_menu_item(MenuItem("M15", "Pepperoni Pizza", 1100, "Pizza", "Pepperoni slices aur extra mozzarella"))
    pizza_point.add_menu_item(MenuItem("M16", "Chocolate Lava Cake", 300, "Desserts", "Garam lava cake, andar molten chocolate"))

    chai_dhaba = Restaurant("R4", "Chai Dhaba", "Bus Stand", 4.9, category="Cafe", delivery_minutes=15, featured=True)
    chai_dhaba.add_menu_item(MenuItem("M8", "Doodh Patti Chai", 100, "Drinks", "Karrak doodh patti chai"))
    chai_dhaba.add_menu_item(MenuItem("M9", "Aloo Paratha", 180, "Breakfast", "Desi ghee aloo paratha dahi ke saath"))
    chai_dhaba.add_menu_item(MenuItem("M10", "Gulab Jamun (4 pcs)", 220, "Desserts", "Garam gulab jamun khoya ke saath"))
    chai_dhaba.add_menu_item(MenuItem("M17", "Grilled Chicken Salad", 320, "Healthy", "Grilled chicken, fresh sabziyan, lemon dressing"))
    chai_dhaba.add_menu_item(MenuItem("M18", "Mint Margarita", 150, "Drinks", "Thanda mint aur lemon soda"))

    system.add_restaurant(burger_house)
    system.add_restaurant(desi_kitchen)
    system.add_restaurant(pizza_point)
    system.add_restaurant(chai_dhaba)

    # Phase 4: shehar ka map (areas = nodes, roads = edges, distance km mein)
    system.add_road("Main Bazaar", "College Road", 2.0)
    system.add_road("College Road", "Hostel Block A", 1.5)
    system.add_road("Main Bazaar", "University Road", 3.0)
    system.add_road("University Road", "Hostel Block A", 1.0)
    system.add_road("Main Bazaar", "Bus Stand", 1.0)
    system.add_road("Bus Stand", "Hospital Chowk", 2.0)
    system.add_road("Hospital Chowk", "Hostel Block A", 2.5)
    system.add_road("College Road", "Hospital Chowk", 1.2)
    system.add_road("University Road", "Model Town", 2.0)
    system.add_road("Model Town", "Hostel Block A", 3.0)
    system.add_road("Bus Stand", "Railway Station", 1.5)
    system.add_road("Railway Station", "Model Town", 2.5)

    system.add_customer(Customer("C1", "Ali", "0300-0000000", "Hostel Block A"))
    system.add_rider(Rider("D1", "Ahmed Rider", "0321-0000000", area="Main Bazaar"))
    system.add_rider(Rider("D2", "Bilal Rider", "0333-0000000", area="College Road"))
    system.add_rider(Rider("D3", "Usman Rider", "0345-0000000", area="Bus Stand"))

    if include_history:
        for customer in EXTRA_DEMO_CUSTOMERS:
            # Copy add karo taake module-level objects mutate na hon.
            system.add_customer(Customer(
                customer.customer_id, customer.name,
                customer.phone, customer.address,
            ))
        _seed_historical_orders(system)
    return system


# Status tak pohnchne ki plausible history (tracking timeline ke liye).
_STATUS_PATHS = {
    OrderStatus.DELIVERED: [
        OrderStatus.PLACED, OrderStatus.ACCEPTED, OrderStatus.PREPARING,
        OrderStatus.READY, OrderStatus.PICKED_UP, OrderStatus.ON_THE_WAY,
        OrderStatus.DELIVERED,
    ],
    OrderStatus.CANCELLED: [OrderStatus.PLACED, OrderStatus.CANCELLED],
    OrderStatus.ACCEPTED: [OrderStatus.PLACED, OrderStatus.ACCEPTED],
    OrderStatus.PREPARING: [
        OrderStatus.PLACED, OrderStatus.ACCEPTED, OrderStatus.PREPARING,
    ],
    OrderStatus.READY: [
        OrderStatus.PLACED, OrderStatus.ACCEPTED, OrderStatus.PREPARING,
        OrderStatus.READY,
    ],
}


def _seed_historical_orders(system):
    """Pichle ~60 din ke demo orders (deterministic, seed=42).

    Ye sirf fresh demo database mein bante hain taake admin dashboard
    ke charts/reports khaali na hon. Zyada tar Delivered, kuch
    Cancelled, aur aakhri 2 din mein kuch Accepted/Preparing/Ready
    (pending) — Placed ek bhi nahi, taake kitchen line saaf rahe.
    """
    rng = random.Random(42)
    customers = [system.customers.get(cid) for cid in ("C1", "C2", "C3", "C4")]
    restaurants = system.restaurants.to_list()
    riders = system.riders.to_list()
    now = datetime.now()

    total_orders = 96
    for index in range(total_orders):
        # Pehle kuch orders aaj/kal ke pakke, baaki 60 din mein phailay hue.
        if index < 3:
            days_ago = 0
        elif index < 6:
            days_ago = 1
        elif index < 9:
            days_ago = 2
        else:
            days_ago = rng.randint(3, 60)
        created = now - timedelta(
            days=days_ago,
            hours=rng.randint(0, 10),
            minutes=rng.randint(0, 59),
        )
        if created > now:  # aaj ka order future mein na jaye
            created = now - timedelta(minutes=rng.randint(15, 300))

        customer = rng.choice(customers)
        restaurant = rng.choice(restaurants)
        menu = restaurant.menu.to_list()
        chosen = rng.sample(menu, k=min(len(menu), rng.choice([1, 1, 2, 2, 3])))
        items = [
            OrderItem(item, quantity=rng.choice([1, 1, 1, 2]))
            for item in chosen
        ]

        if days_ago <= 2 and index % 3 == 2:
            status = rng.choice([
                OrderStatus.ACCEPTED, OrderStatus.PREPARING,
                OrderStatus.READY,
            ])
        elif rng.random() < 0.12:
            status = OrderStatus.CANCELLED
        else:
            status = OrderStatus.DELIVERED

        rider = None
        if status in (OrderStatus.DELIVERED, OrderStatus.READY):
            rider = riders[index % len(riders)]

        order = Order(
            order_id=f"FS-{system._next_order_number}",
            customer=customer,
            restaurant=restaurant,
            items=items,
            status=status,
            rider=rider,
            is_vip=rng.random() < 0.08,
            is_urgent=rng.random() < 0.12,
            delivery_address=customer.address,
            payment_method=rng.choice(
                ["Cash on Delivery", "Cash on Delivery", "Card"]
            ),
            assignment_explanation=(
                f"{rider.name} chuna gaya kyun ke us ka score sab se kam tha."
                if rider else ""
            ),
            created_at=created.isoformat(timespec="seconds"),
        )
        system._next_order_number += 1

        # Tracking history status ke mutabiq bhar do.
        order.status_history.head = None
        order.status_history.tail = None
        order.status_history._size = 0
        for step in _STATUS_PATHS[status]:
            order.status_history.append(step)

        # Seedha HashTable mein: kitchen lanes mein nahi jata.
        system.orders_by_id.put(order.order_id, order)

        if status == OrderStatus.DELIVERED and rider is not None:
            rider.deliveries_completed += 1
            rider.earnings += 150
