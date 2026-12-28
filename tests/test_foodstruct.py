"""FoodStruct Phase 1 ke tests. Chalana: python -m unittest discover -s tests"""

import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from foodstruct import (
    Cart,
    CircularLinkedList,
    Customer,
    Deque,
    DoublyLinkedList,
    DynamicArray,
    FoodStructSystem,
    HashTable,
    LinkedList,
    MenuItem,
    OrderStatus,
    PriorityQueue,
    Queue,
    Restaurant,
    Rider,
    Stack,
)


class TestDataStructures(unittest.TestCase):
    def test_dynamic_array_grows(self):
        array = DynamicArray(capacity=2)
        for value in [10, 20, 30, 40, 50]:
            array.append(value)
        self.assertEqual(len(array), 5)
        self.assertEqual(array.get(0), 10)
        self.assertEqual(array.get(4), 50)
        self.assertEqual(array.to_list(), [10, 20, 30, 40, 50])

    def test_linked_list_add_and_remove(self):
        linked = LinkedList()
        linked.append("burger")
        linked.append("fries")
        linked.append("drink")
        removed = linked.remove_first_matching(lambda item: item == "fries")
        self.assertEqual(removed, "fries")
        self.assertEqual(linked.to_list(), ["burger", "drink"])

    def test_stack_is_lifo(self):
        stack = Stack()
        stack.push("pehla")
        stack.push("doosra")
        self.assertEqual(stack.pop(), "doosra")
        self.assertEqual(stack.pop(), "pehla")
        self.assertIsNone(stack.pop())

    def test_queue_is_fifo(self):
        queue = Queue()
        queue.enqueue("order-1")
        queue.enqueue("order-2")
        self.assertEqual(queue.dequeue(), "order-1")
        self.assertEqual(queue.dequeue(), "order-2")
        self.assertTrue(queue.is_empty())

    def test_hash_table_put_and_get(self):
        table = HashTable()
        table.put("FS-1001", "Ali ka order")
        table.put("FS-1002", "Ahmed ka order")
        self.assertEqual(table.get("FS-1001"), "Ali ka order")
        self.assertEqual(table.get("FS-1002"), "Ahmed ka order")
        self.assertIsNone(table.get("FS-9999"))


class TestFoodStructSystem(unittest.TestCase):
    def setUp(self):
        self.system = FoodStructSystem()
        restaurant = Restaurant("R1", "Burger House", "Main Bazaar", 4.5)
        restaurant.add_menu_item(MenuItem("M1", "Zinger Burger", 450))
        restaurant.add_menu_item(MenuItem("M2", "Loaded Fries", 300))
        self.system.add_restaurant(restaurant)
        self.system.add_customer(Customer("C1", "Ali", "0300", "Hostel"))
        self.restaurant = restaurant

    def test_cart_undo_removes_last_item(self):
        cart = Cart()
        cart.add(self.restaurant.find_menu_item("M1"))
        cart.add(self.restaurant.find_menu_item("M2"))
        cart.undo()
        self.assertEqual(len(cart), 1)
        self.assertEqual(cart.total(), 450)

    def test_place_order_and_find_by_id(self):
        cart = Cart()
        cart.add(self.restaurant.find_menu_item("M1"), quantity=2)
        order = self.system.place_order("C1", "R1", cart)
        self.assertEqual(order.order_id, "FS-1001")
        self.assertEqual(order.total, 900)
        self.assertEqual(len(cart), 0)
        found = self.system.get_order("FS-1001")
        self.assertIs(found, order)

    def test_kitchen_queue_processes_in_order(self):
        for _ in range(2):
            cart = Cart()
            cart.add(self.restaurant.find_menu_item("M1"))
            self.system.place_order("C1", "R1", cart)
        first = self.system.process_next_order()
        self.assertEqual(first.order_id, "FS-1001")
        self.assertEqual(first.status, OrderStatus.PREPARING)
        second = self.system.process_next_order()
        self.assertEqual(second.order_id, "FS-1002")

    def test_empty_cart_order_is_rejected(self):
        with self.assertRaises(ValueError):
            self.system.place_order("C1", "R1", Cart())


class TestPhase2DataStructures(unittest.TestCase):
    def test_doubly_linked_list_forward_and_backward(self):
        history = DoublyLinkedList()
        for status in ["Placed", "Preparing", "Ready for Pickup", "Delivered"]:
            history.append(status)
        self.assertEqual(
            history.forward(), ["Placed", "Preparing", "Ready for Pickup", "Delivered"]
        )
        self.assertEqual(
            history.backward(), ["Delivered", "Ready for Pickup", "Preparing", "Placed"]
        )

    def test_circular_linked_list_round_robin_wraps(self):
        rotation = CircularLinkedList()
        rotation.append("Ahmed")
        rotation.append("Bilal")
        self.assertEqual(
            [rotation.next_item() for _ in range(4)],
            ["Ahmed", "Bilal", "Ahmed", "Bilal"],
        )

    def test_deque_both_ends(self):
        deque = Deque()
        deque.add_back("normal-1")
        deque.add_back("normal-2")
        deque.add_front("urgent")
        self.assertEqual(deque.to_list(), ["urgent", "normal-1", "normal-2"])
        self.assertEqual(deque.remove_front(), "urgent")
        self.assertEqual(deque.remove_back(), "normal-2")
        self.assertEqual(deque.remove_front(), "normal-1")
        self.assertTrue(deque.is_empty())

    def test_priority_queue_smallest_priority_first(self):
        queue = PriorityQueue()
        queue.push("normal", priority=2)
        queue.push("vip", priority=0)
        queue.push("urgent", priority=1)
        queue.push("vip-2", priority=0)
        self.assertEqual(
            [queue.pop() for _ in range(4)],
            ["vip", "vip-2", "urgent", "normal"],
        )


class TestPhase2System(unittest.TestCase):
    def setUp(self):
        self.system = FoodStructSystem()
        restaurant = Restaurant("R1", "Burger House", "Main Bazaar", 4.5)
        restaurant.add_menu_item(MenuItem("M1", "Zinger Burger", 450))
        self.system.add_restaurant(restaurant)
        self.system.add_customer(Customer("C1", "Ali", "0300", "Hostel"))
        self.system.add_rider(Rider("D1", "Ahmed Rider", "0321"))
        self.system.add_rider(Rider("D2", "Bilal Rider", "0333"))
        self.restaurant = restaurant

    def _place(self, urgent=False, vip=False):
        cart = Cart()
        cart.add(self.restaurant.find_menu_item("M1"))
        return self.system.place_order("C1", "R1", cart, urgent=urgent, vip=vip)

    def test_vip_then_urgent_then_normal(self):
        normal = self._place()
        urgent = self._place(urgent=True)
        vip = self._place(vip=True)
        processed = [self.system.process_next_order().order_id for _ in range(3)]
        self.assertEqual(processed, [vip.order_id, urgent.order_id, normal.order_id])

    def test_rider_round_robin_and_status_history(self):
        first = self._place()
        second = self._place()
        for order in (first, second):
            self.system.process_next_order()
            self.system.mark_ready(order.order_id)
            self.system.mark_delivered(order.order_id)
        self.assertEqual(first.rider.name, "Ahmed Rider")
        self.assertEqual(second.rider.name, "Bilal Rider")  # smart assignment
        self.assertEqual(
            first.history_forward(),
            ["Placed", "Preparing", "Ready for Pickup", "Delivered"],
        )
        self.assertEqual(
            first.history_backward(),
            ["Delivered", "Ready for Pickup", "Preparing", "Placed"],
        )


class TestPhase3Algorithms(unittest.TestCase):
    def test_all_nine_sorting_algorithms(self):
        from foodstruct import SORTING_ALGORITHMS, sort_items

        prices = [450, 120, 900, 300, 850, 100, 350]
        self.assertEqual(len(SORTING_ALGORITHMS), 9)
        for algorithm in SORTING_ALGORITHMS:
            result = sort_items(prices, algorithm=algorithm)
            self.assertEqual(
                result.items, sorted(prices), f"{algorithm} sort ghalat hai"
            )

    def test_sort_reverse_by_rating(self):
        from foodstruct import sort_items

        ratings = [4.5, 4.8, 4.2, 4.9]
        result = sort_items(ratings, algorithm="quick", reverse=True)
        self.assertEqual(result.items, [4.9, 4.8, 4.5, 4.2])

    def test_linear_and_binary_search(self):
        from foodstruct import binary_search, linear_search

        menu_prices = [100, 180, 250, 300, 350, 450, 850, 900]
        linear = linear_search(menu_prices, 450)
        self.assertTrue(linear.found)
        self.assertEqual(linear.steps, 6)
        binary = binary_search(menu_prices, 450)
        self.assertTrue(binary.found)
        self.assertLess(binary.steps, linear.steps)
        self.assertFalse(binary_search(menu_prices, 999).found)

    def test_bst_inorder_and_range(self):
        from foodstruct import BinarySearchTree

        tree = BinarySearchTree()
        for price in [450, 120, 900, 300, 350]:
            tree.insert(price, f"item-{price}")
        self.assertEqual(
            [price for price, _ in tree.inorder()], [120, 300, 350, 450, 900]
        )
        self.assertEqual(tree.range_search(0, 350),
                         ["item-120", "item-300", "item-350"])
        values, _ = tree.search(450)
        self.assertEqual(values, ["item-450"])

    def test_avl_stays_balanced_on_sorted_insert(self):
        from foodstruct import AVLTree, BinarySearchTree

        bst, avl = BinarySearchTree(), AVLTree()
        for price in range(100, 1600, 100):  # sorted order, BST ka worst case
            bst.insert(price, price)
            avl.insert(price, price)
        self.assertEqual(bst.height(), 15)
        self.assertLessEqual(avl.height(), 4)
        self.assertEqual(
            [price for price, _ in avl.inorder()],
            list(range(100, 1600, 100)),
        )


class TestPhase3System(unittest.TestCase):
    def setUp(self):
        self.system = FoodStructSystem()
        burger = Restaurant("R1", "Burger House", "Main Bazaar", 4.5)
        burger.add_menu_item(MenuItem("M1", "Zinger Burger", 450))
        burger.add_menu_item(MenuItem("M2", "Loaded Fries", 300))
        desi = Restaurant("R2", "Desi Kitchen", "College Road", 4.8)
        desi.add_menu_item(MenuItem("M3", "Chicken Biryani", 350))
        self.system.add_restaurant(burger)
        self.system.add_restaurant(desi)

    def test_sort_restaurants_by_rating(self):
        result = self.system.sort_restaurants(by="rating", algorithm="merge")
        self.assertEqual([r.name for r in result.items],
                         ["Desi Kitchen", "Burger House"])

    def test_search_and_items_under_price(self):
        restaurant, item, _ = self.system.search_menu_item_linear("biryani")
        self.assertEqual(item.name, "Chicken Biryani")
        self.assertEqual(restaurant.name, "Desi Kitchen")
        binary = self.system.search_menu_price_binary("R1", 450)
        self.assertEqual(binary.item.name, "Zinger Burger")
        cheap = self.system.items_under_price(350)
        self.assertEqual(
            sorted(item.name for _, item in cheap),
            ["Chicken Biryani", "Loaded Fries"],
        )


class TestPhase4Graph(unittest.TestCase):
    def setUp(self):
        from foodstruct import CityGraph

        self.city = CityGraph()
        self.city.add_road("Main Bazaar", "College Road", 2.0)
        self.city.add_road("College Road", "Hostel Block A", 1.5)
        self.city.add_road("Main Bazaar", "University Road", 3.0)
        self.city.add_road("University Road", "Hostel Block A", 1.0)
        self.city.add_road("Main Bazaar", "Bus Stand", 1.0)
        self.city.add_road("Bus Stand", "Hospital Chowk", 2.0)
        self.city.add_road("Hospital Chowk", "Hostel Block A", 2.5)

    def test_bfs_visits_near_areas_first(self):
        order, levels = self.city.bfs("Main Bazaar")
        self.assertEqual(order[0], "Main Bazaar")
        self.assertEqual(levels["College Road"], 1)
        self.assertEqual(levels["Hostel Block A"], 2)
        self.assertEqual(len(order), 6)

    def test_dfs_visits_every_area(self):
        order = self.city.dfs("Main Bazaar")
        self.assertEqual(order[0], "Main Bazaar")
        self.assertEqual(len(order), 6)
        self.assertEqual(len(set(order)), 6)

    def test_bfs_fewest_stops_and_dijkstra_shortest_km(self):
        bfs_path = self.city.bfs_shortest_path("Main Bazaar", "Hostel Block A")
        self.assertEqual(len(bfs_path), 3)  # 2 stops
        route, total_km = self.city.dijkstra("Main Bazaar", "Hostel Block A")
        self.assertEqual(route, ["Main Bazaar", "College Road", "Hostel Block A"])
        self.assertEqual(total_km, 3.5)

    def test_all_routes_and_no_route(self):
        routes = self.city.all_routes("Main Bazaar", "Hostel Block A")
        self.assertGreaterEqual(len(routes), 3)
        self.assertTrue(all(route[0] == "Main Bazaar" for route in routes))
        self.assertTrue(all(route[-1] == "Hostel Block A" for route in routes))
        route, total_km = self.city.dijkstra("Main Bazaar", "Nowhere")
        self.assertEqual(route, [])
        self.assertIsNone(total_km)


class TestPhase4System(unittest.TestCase):
    def test_nearest_restaurant_and_delivery_zone(self):
        system = FoodStructSystem()
        burger = Restaurant("R1", "Burger House", "Main Bazaar", 4.5)
        pizza = Restaurant("R3", "Pizza Point", "University Road", 4.2)
        system.add_restaurant(burger)
        system.add_restaurant(pizza)
        system.add_road("Main Bazaar", "College Road", 2.0)
        system.add_road("College Road", "Hostel Block A", 1.5)
        system.add_road("Main Bazaar", "University Road", 3.0)
        system.add_road("University Road", "Hostel Block A", 1.0)
        nearest, distance = system.nearest_restaurant("Hostel Block A")
        self.assertEqual(nearest.name, "Pizza Point")
        self.assertEqual(distance, 1.0)
        zone = system.delivery_zone("Main Bazaar", max_stops=1)
        self.assertIn("College Road", zone)
        self.assertNotIn("Hostel Block A", zone)


class TestPhase5Database(unittest.TestCase):
    def test_save_and_load_roundtrip(self):
        import os
        import tempfile

        from foodstruct.database import FoodStructDatabase
        from foodstruct.seed import build_demo_system

        system = build_demo_system()
        restaurant = system.find_restaurant("R1")
        cart = Cart()
        cart.add(restaurant.find_menu_item("M1"), quantity=2)
        order = system.place_order("C1", "R1", cart, vip=True)
        system.process_next_order()
        system.mark_ready(order.order_id)

        with tempfile.TemporaryDirectory() as folder:
            database = FoodStructDatabase(os.path.join(folder, "test.db"))
            database.save_system(system)
            counts = database.counts()
            self.assertEqual(counts["restaurants"], 4)
            self.assertEqual(counts["orders"], 1)
            self.assertEqual(counts["roads"], 12)

            loaded = database.load_system()
            loaded_order = loaded.get_order(order.order_id)
            self.assertIsNotNone(loaded_order)
            self.assertEqual(loaded_order.total, 900)
            self.assertTrue(loaded_order.is_vip)
            self.assertEqual(loaded_order.rider.name, "Ahmed Rider")
            self.assertEqual(
                loaded_order.history_forward(),
                ["Placed", "Preparing", "Ready for Pickup"],
            )
            # Graph bhi wapas aaya hai.
            route, total_km = loaded.rider_route("Main Bazaar", "Hostel Block A")
            self.assertEqual(total_km, 3.5)
            database.close()

    def test_placed_order_returns_to_kitchen_line(self):
        from foodstruct.database import FoodStructDatabase
        from foodstruct.seed import build_demo_system

        system = build_demo_system()
        cart = Cart()
        cart.add(system.find_restaurant("R1").find_menu_item("M1"))
        system.place_order("C1", "R1", cart, urgent=True)

        database = FoodStructDatabase(":memory:")
        database.save_system(system)
        loaded = database.load_system()
        self.assertEqual(loaded.kitchen_size(), 1)
        processed = loaded.process_next_order()
        self.assertEqual(processed.order_id, "FS-1001")
        database.close()


class TestPhase5Api(unittest.TestCase):
    def test_api_order_flow(self):
        try:
            from fastapi.testclient import TestClient
        except ImportError:
            self.skipTest("FastAPI install nahi hai")

        import os
        import sys
        import tempfile

        sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
        from api import create_app

        with tempfile.TemporaryDirectory() as folder:
            client = TestClient(create_app(os.path.join(folder, "api.db")))

            home = client.get("/")
            self.assertEqual(home.status_code, 200)
            self.assertEqual(len(home.json()["data_structures"]), 12)

            restaurants = client.get("/restaurants?algorithm=quick")
            self.assertEqual(
                restaurants.json()["restaurants"][0]["name"], "Chai Dhaba"
            )

            def login(email, password):
                response = client.post(
                    "/auth/login", json={"email": email, "password": password}
                )
                self.assertEqual(response.status_code, 200)
                return {"Authorization": f"Bearer {response.json()['token']}"}

            customer = login("customer@foodstruct.pk", "customer123")
            owner = login("owner@foodstruct.pk", "owner123")
            rider = login("rider@foodstruct.pk", "rider123")
            admin = login("admin@foodstruct.pk", "admin123")

            # Customer admin wala kaam nahi kar sakta.
            self.assertEqual(
                client.get("/admin/overview", headers=customer).status_code, 403
            )

            created = client.post("/orders", headers=customer, json={
                "restaurant_id": "R1",
                "items": [{"item_id": "M1", "quantity": 2}],
                "vip": True,
            })
            self.assertEqual(created.status_code, 200)
            order = created.json()["order"]
            self.assertEqual(order["total"], 900)
            self.assertEqual(order["status"], "Placed")

            processed = client.post("/kitchen/process-next", headers=owner)
            self.assertEqual(processed.json()["order"]["status"], "Ready for Pickup")
            self.assertEqual(processed.json()["order"]["rider"], "Ahmed Rider")

            delivered = client.post(f"/orders/{order['order_id']}/delivered", headers=rider)
            self.assertEqual(delivered.json()["order"]["status"], "Delivered")
            self.assertEqual(
                delivered.json()["order"]["tracking"],
                ["Placed", "Preparing", "Ready for Pickup", "Delivered"],
            )

            overview = client.get("/admin/overview", headers=admin)
            self.assertEqual(overview.json()["total_restaurants"], 4)
            # Fresh demo DB mein historical Delivered orders seed hotay
            # hain, is liye completed is naye order se zyada hoga.
            self.assertGreaterEqual(
                overview.json()["completed_deliveries"], 2
            )

            dsa = client.post("/dsa/run", json={
                "structure": "sorting", "operation": "quick",
                "values": [450, 120, 900, 300],
            })
            self.assertEqual(dsa.json()["state"], [120, 300, 450, 900])

            route = client.get(
                "/route",
                params={"start": "Main Bazaar", "goal": "Hostel Block A"},
            )
            self.assertEqual(route.json()["total_km"], 3.5)


class TestMasterPromptPlatform(unittest.TestCase):
    def test_full_lifecycle_and_invalid_transition(self):
        from foodstruct.seed import build_demo_system

        system = build_demo_system()
        cart = Cart()
        cart.add(system.find_restaurant("R1").find_menu_item("M1"))
        order = system.place_order("C1", "R1", cart)
        system.accept_order(order.order_id)
        system.mark_preparing(order.order_id)
        system.mark_ready(order.order_id)
        self.assertIsNotNone(order.rider)
        self.assertIn("score", order.assignment_explanation)
        system.mark_picked_up(order.order_id)
        system.mark_on_the_way(order.order_id)
        system.mark_delivered(order.order_id)
        self.assertEqual(
            order.history_forward(),
            ["Placed", "Accepted", "Preparing", "Ready for Pickup",
             "Picked Up", "On the Way", "Delivered"],
        )
        self.assertGreater(order.rider.earnings, 0)
        with self.assertRaises(ValueError):
            system.mark_preparing(order.order_id)

    def test_smart_assignment_picks_nearest_rider(self):
        from foodstruct.seed import build_demo_system

        system = build_demo_system()
        cart = Cart()
        cart.add(system.find_restaurant("R3").find_menu_item("M6"))
        order = system.place_order("C1", "R3", cart)
        system.accept_order(order.order_id)
        system.mark_preparing(order.order_id)
        system.mark_ready(order.order_id)
        # Pizza Point University Road par hai, sab se qareeb rider wahi
        # hoga jis ka score sab se kam hai, aur wajah likhi hogi.
        self.assertIsNotNone(order.rider)
        self.assertIn(order.rider.name, order.assignment_explanation)


if __name__ == "__main__":
    unittest.main()
