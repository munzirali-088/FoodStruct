"""FoodStruct - Poora system jo data structures ko jorta hai.

Phase 1:
- DynamicArray : restaurants ki list
- LinkedList   : cart ke items
- Stack        : cart ka Undo
- Queue        : kitchen ke orders (FIFO)
- HashTable    : Order ID se order dhoondhna

Phase 2:
- DoublyLinkedList   : order tracking history (aage/peeche)
- CircularLinkedList : riders ki round-robin bari
- Deque              : urgent order front, normal order back
- PriorityQueue      : VIP orders sab se pehle
"""

from .data_structures import (
    CircularLinkedList,
    Deque,
    DynamicArray,
    HashTable,
    LinkedList,
    PriorityQueue,
    Queue,
    Stack,
)
from .algorithms import (
    AVLTree,
    BinarySearchTree,
    binary_search,
    linear_search,
    sort_items,
)
from .graph import CityGraph
from .models import Order, OrderItem, OrderStatus


class FoodStructSystem:
    def __init__(self):
        self.restaurants = DynamicArray()
        self.customers = HashTable()
        self.riders = DynamicArray()
        self.orders_by_id = HashTable()
        self.kitchen_queue = Queue()  # Phase 1 wali simple line
        # Phase 2 kitchen lanes:
        # VIP order PriorityQueue mein, urgent/normal Deque mein.
        self.vip_lane = PriorityQueue()
        self.kitchen_deque = Deque()
        self.rider_rotation = CircularLinkedList()
        self.city = CityGraph()  # Phase 4: shehar ka map
        self._next_order_number = 1001

    # ----- Setup -----
    def add_restaurant(self, restaurant):
        self.restaurants.append(restaurant)

    def add_customer(self, customer):
        self.customers.put(customer.customer_id, customer)

    def add_rider(self, rider):
        self.riders.append(rider)
        self.rider_rotation.append(rider)  # Circular Linked List

    def find_restaurant(self, restaurant_id):
        for restaurant in self.restaurants:
            if restaurant.restaurant_id == restaurant_id:
                return restaurant
        return None

    # ----- Order flow -----
    def place_order(self, customer_id, restaurant_id, cart, urgent=False, vip=False,
                    delivery_address="", payment_method="Cash on Delivery"):
        """Cart se order banao, HashTable mein rakho, sahi kitchen lane mein lagao.

        VIP order PriorityQueue mein jata hai (sab se pehle),
        urgent order Deque ke front par, normal order Deque ke back par.
        """
        customer = self.customers.get(customer_id)
        if customer is None:
            raise ValueError(f"Customer nahi mila: {customer_id}")

        restaurant = self.find_restaurant(restaurant_id)
        if restaurant is None:
            raise ValueError(f"Restaurant nahi mila: {restaurant_id}")

        if len(cart) == 0:
            raise ValueError("Cart khaali hai, pehle item add karo")

        order = Order(
            order_id=f"FS-{self._next_order_number}",
            customer=customer,
            restaurant=restaurant,
            items=cart.to_list(),
            is_vip=vip,
            is_urgent=urgent,
            delivery_address=delivery_address,
            payment_method=payment_method,
        )
        self._next_order_number += 1

        self.orders_by_id.put(order.order_id, order)  # Hash Table
        if vip:
            self.vip_lane.push(order, priority=0)  # Priority Queue
        elif urgent:
            self.kitchen_deque.add_front(order)  # Deque front
        else:
            self.kitchen_deque.add_back(order)  # Deque back (normal line)
        cart.clear()
        return order

    def kitchen_size(self):
        """Kitchen mein kul kitne orders line mein hain."""
        return len(self.vip_lane) + len(self.kitchen_deque)

    def get_order(self, order_id):
        """Order ID se order foran nikalo (Hash Table, average O(1))."""
        return self.orders_by_id.get(order_id)

    def process_next_order(self):
        """Kitchen ka agla order nikalo aur Preparing mark karo.

        Pehle VIP lane (Priority Queue), phir Deque ka front
        (urgent pehle, phir normal FIFO).
        """
        if not self.vip_lane.is_empty():
            order = self.vip_lane.pop()
        else:
            order = self.kitchen_deque.remove_front()
        if order is None:
            return None
        order.set_status(OrderStatus.PREPARING)
        return order

    def all_orders(self):
        orders = []
        for bucket in self.orders_by_id._buckets:
            for _, order in bucket:
                orders.append(order)
        return sorted(orders, key=lambda o: o.order_id)

    def rider_workload(self, rider):
        return sum(
            1 for order in self.all_orders()
            if order.rider is rider
            and order.status not in (
                OrderStatus.DELIVERED, OrderStatus.CANCELLED,
                OrderStatus.REJECTED,
            )
        )

    def assign_next_rider(self, order):
        """Circular Linked List se agli bari wala available rider do."""
        for _ in range(len(self.rider_rotation)):
            rider = self.rider_rotation.next_item()
            if rider is not None and rider.is_available and rider.online:
                rider.is_available = False
                order.rider = rider
                return rider
        return None

    def smart_assign_rider(self, order):
        """Smart Rider Assignment Engine.

        Har online/available rider ka score banta hai:
        restaurant tak distance (Graph/Dijkstra) + workload ka bojh
        - VIP/urgent priority ka faida. Priority Queue sab se kam
        score wala rider chunti hai, aur wajah explanation mein
        likhi jati hai taake admin/customer ko samajh aaye.
        """
        candidates = PriorityQueue()
        explanations = []
        for rider in self.riders:
            if not rider.online or not rider.is_available or not rider.approved:
                continue
            _, distance = self.city.dijkstra(rider.area, order.restaurant.area)
            if distance is None:
                continue
            workload = self.rider_workload(rider)
            priority_bonus = 1.0 if order.is_vip else (0.5 if order.is_urgent else 0)
            score = distance + workload * 1.5 - priority_bonus
            candidates.push(rider, priority=score)
            explanations.append(
                f"{rider.name}: restaurant se {distance} km, "
                f"workload {workload}, score {score:.1f}"
            )
        rider = candidates.pop()
        if rider is None:
            order.assignment_explanation = "Koi rider online/available nahi tha."
            return None
        rider.is_available = False
        order.rider = rider
        order.assignment_explanation = (
            f"{rider.name} chuna gaya kyun ke us ka score sab se kam tha. "
            + " | ".join(explanations)
        )
        return rider

    def _transition(self, order_id, status):
        order = self.get_order(order_id)
        if order is None:
            return None
        order.set_status(status)
        return order

    def accept_order(self, order_id):
        return self._transition(order_id, OrderStatus.ACCEPTED)

    def reject_order(self, order_id):
        return self._transition(order_id, OrderStatus.REJECTED)

    def cancel_order(self, order_id):
        order = self._transition(order_id, OrderStatus.CANCELLED)
        if order is not None and order.rider is not None:
            order.rider.is_available = True
        return order

    def mark_preparing(self, order_id):
        return self._transition(order_id, OrderStatus.PREPARING)

    def mark_ready(self, order_id):
        order = self.get_order(order_id)
        if order is not None:
            order.set_status(OrderStatus.READY)
            if order.rider is None:
                self.smart_assign_rider(order)
        return order

    def mark_picked_up(self, order_id):
        return self._transition(order_id, OrderStatus.PICKED_UP)

    def mark_on_the_way(self, order_id):
        return self._transition(order_id, OrderStatus.ON_THE_WAY)

    def mark_delivered(self, order_id):
        order = self.get_order(order_id)
        if order is not None:
            order.set_status(OrderStatus.DELIVERED)
            if order.rider is not None:
                _, distance = self.city.dijkstra(
                    order.restaurant.area, order.customer.address
                )
                order.rider.earnings += 150 + int((distance or 0) * 20)
                order.rider.deliveries_completed += 1
                order.rider.is_available = True
                order.rider.area = order.customer.address
        return order

    # ----- Phase 3: Sorting, Searching, BST/AVL -----
    def sort_restaurants(self, by="rating", algorithm="quick", reverse=True):
        """Restaurants ko rating ya naam se sort karo (9 algorithms mein se koi bhi)."""
        key = (lambda r: r.rating) if by == "rating" else (lambda r: r.name)
        return sort_items(
            self.restaurants.to_list(), algorithm=algorithm, key=key, reverse=reverse
        )

    def sort_menu(self, restaurant_id, algorithm="merge", reverse=False):
        """Ek restaurant ke menu ko price se sort karo."""
        restaurant = self.find_restaurant(restaurant_id)
        if restaurant is None:
            raise ValueError(f"Restaurant nahi mila: {restaurant_id}")
        return sort_items(
            restaurant.menu.to_list(),
            algorithm=algorithm,
            key=lambda item: item.price,
            reverse=reverse,
        )

    def search_menu_item_linear(self, keyword):
        """Naam se item dhoondho, tamam restaurants mein ek ek karke (Linear Search)."""
        keyword = keyword.lower()
        steps = 0
        for restaurant in self.restaurants:
            for item in restaurant.menu:
                steps += 1
                if keyword in item.name.lower():
                    return restaurant, item, steps
        return None, None, steps

    def search_menu_price_binary(self, restaurant_id, price):
        """Sorted menu mein price Binary Search se dhoondho."""
        sorted_menu = self.sort_menu(restaurant_id, algorithm="quick").items
        return binary_search(sorted_menu, price, key=lambda item: item.price)

    def build_price_tree(self, tree_type="avl"):
        """Tamam restaurants ke menu items ka price index banao (BST ya AVL)."""
        tree = AVLTree() if tree_type == "avl" else BinarySearchTree()
        for restaurant in self.restaurants:
            for item in restaurant.menu:
                tree.insert(item.price, (restaurant.name, item))
        return tree

    def items_under_price(self, max_price, tree_type="avl"):
        """AVL/BST se max_price tak ke tamam items (price range search)."""
        tree = self.build_price_tree(tree_type)
        return tree.range_search(0, max_price)

    # ----- Phase 4: Graph, BFS, DFS, Dijkstra -----
    def add_road(self, from_location, to_location, distance_km):
        self.city.add_road(from_location, to_location, distance_km)

    def rider_route(self, from_location, to_location):
        """Rider ka sab se kam distance wala route (Dijkstra)."""
        return self.city.dijkstra(from_location, to_location)

    def route_fewest_stops(self, from_location, to_location):
        """Sab se kam stops wala route (BFS)."""
        return self.city.bfs_shortest_path(from_location, to_location)

    def delivery_zone(self, start, max_stops):
        """BFS se wo areas jahan max_stops ke andar delivery ho sakti hai."""
        _, levels = self.city.bfs(start)
        return [area for area, stops in levels.items() if stops <= max_stops]

    def nearest_restaurant(self, customer_area):
        """Customer ke sab se qareeb restaurant (Dijkstra distances se)."""
        distances = self.city.distances_from(customer_area)
        best_restaurant, best_distance = None, None
        for restaurant in self.restaurants:
            distance = distances.get(restaurant.area)
            if distance is not None and (
                best_distance is None or distance < best_distance
            ):
                best_restaurant, best_distance = restaurant, distance
        return best_restaurant, best_distance


class Cart:
    """Customer ka cart.

    Items LinkedList mein hain, aur har action Stack par save hota hai
    taake Undo se last action wapas ho sake.
    """

    def __init__(self):
        self.items = LinkedList()
        self._undo_stack = Stack()

    def add(self, menu_item, quantity=1):
        order_item = OrderItem(menu_item=menu_item, quantity=quantity)
        self.items.append(order_item)
        self._undo_stack.push(("add", order_item))
        return order_item

    def remove(self, item_id):
        removed = self.items.remove_first_matching(
            lambda order_item: order_item.menu_item.item_id == item_id
        )
        if removed is not None:
            self._undo_stack.push(("remove", removed))
        return removed

    def undo(self):
        """Last action wapas karo. Stack LIFO hai, is liye last wala pehle."""
        action = self._undo_stack.pop()
        if action is None:
            return None
        kind, order_item = action
        if kind == "add":
            self.items.remove_first_matching(lambda item: item is order_item)
        elif kind == "remove":
            self.items.append(order_item)
        return action

    def total(self):
        return sum(item.subtotal for item in self.items)

    def to_list(self):
        return self.items.to_list()

    def clear(self):
        self.items.clear()
        self._undo_stack = Stack()

    def __len__(self):
        return len(self.items)
