"""
FoodStruct Phase 1 - Demo + chhota sa menu.

Chalana:
    python main.py          demo ke baad menu khulega
    python main.py --demo   sirf demo chalega
"""

import sys

from foodstruct import Cart
from foodstruct.seed import build_demo_system


def run_demo(system):
    print("=" * 55)
    print("FoodStruct - Smart Food Delivery System")
    print("Powered by Data Structures (Phase 1 Demo)")
    print("=" * 55)

    print("\n[Array] Restaurants ki list:")
    for restaurant in system.restaurants:
        print(f"  {restaurant.restaurant_id}: {restaurant.name} "
              f"({restaurant.area}) - rating {restaurant.rating}")

    restaurant = system.find_restaurant("R1")
    print(f"\n[Array] {restaurant.name} ka menu:")
    for item in restaurant.menu:
        print(f"  {item.item_id}: {item.name} - Rs. {item.price}")

    cart = Cart()
    cart.add(restaurant.find_menu_item("M1"), quantity=2)
    cart.add(restaurant.find_menu_item("M3"), quantity=2)
    cart.add(restaurant.find_menu_item("M2"))
    print(f"\n[Linked List] Cart mein {len(cart)} items, total Rs. {cart.total()}")

    cart.undo()
    print(f"[Stack] Undo ke baad cart mein {len(cart)} items, "
          f"total Rs. {cart.total()} (Loaded Fries wapas chala gaya)")

    order = system.place_order("C1", "R1", cart)
    print("\n[Hash Table + Queue] Order place ho gaya:")
    print(order.summary())

    second_cart = Cart()
    desi = system.find_restaurant("R2")
    second_cart.add(desi.find_menu_item("M4"))
    second_order = system.place_order("C1", "R2", second_cart)
    print(f"\n[Deque] Doosra order bhi line mein lag gaya: {second_order.order_id}")
    print(f"[Deque] Kitchen line mein ab {system.kitchen_size()} orders hain")

    processing = system.process_next_order()
    print(f"\n[Deque] Kitchen ne pehla order uthaya: {processing.order_id} "
          f"-> {processing.status.value} (FIFO: jo pehle aaya, wo pehle)")

    found = system.get_order(order.order_id)
    print(f"[Hash Table] Order ID {order.order_id} se order mila: "
          f"{found.restaurant.name}, Rs. {found.total}, {found.status.value}")

    system.mark_ready(order.order_id)
    print(f"[Circular Linked List] {order.order_id} ko rider mila: "
          f"{order.rider.name} (pehli bari)")
    system.mark_delivered(order.order_id)
    print(f"[Status] {order.order_id} ab: {order.status.value}")
    print(f"[Doubly Linked List] Tracking aage: {' -> '.join(order.history_forward())}")
    print(f"[Doubly Linked List] Tracking peeche: {' -> '.join(order.history_backward())}")

    print("\n--- Phase 2: VIP, Urgent aur Normal orders ---")
    normal_cart = Cart()
    normal_cart.add(restaurant.find_menu_item("M1"))
    normal_order = system.place_order("C1", "R1", normal_cart)
    urgent_cart = Cart()
    urgent_cart.add(restaurant.find_menu_item("M2"))
    urgent_order = system.place_order("C1", "R1", urgent_cart, urgent=True)
    vip_cart = Cart()
    vip_cart.add(desi.find_menu_item("M5"))
    vip_order = system.place_order("C1", "R2", vip_cart, vip=True)
    print(f"[Deque] Normal {normal_order.order_id} back par, "
          f"Urgent {urgent_order.order_id} front par lag gaya")
    print(f"[Priority Queue] VIP {vip_order.order_id} sab se pehle process hoga")

    while system.kitchen_size() > 0:
        next_order = system.process_next_order()
        system.mark_ready(next_order.order_id)
        rider_name = next_order.rider.name if next_order.rider else "koi rider free nahi"
        print(f"  Process: {next_order.order_id} -> {next_order.status.value}, "
              f"rider: {rider_name} [Circular]")
        system.mark_delivered(next_order.order_id)

    print("\nPhase 2 demo complete.")

    print("\n--- Phase 3: Sorting, Searching, BST, AVL ---")
    for algorithm in ("bubble", "merge", "quick", "heap"):
        result = system.sort_restaurants(by="rating", algorithm=algorithm)
        names = ", ".join(f"{r.name} ({r.rating})" for r in result.items)
        print(f"[{algorithm.title()} Sort] Rating se: {names} "
              f"| comparisons {result.comparisons}, swaps {result.swaps}")

    menu_result = system.sort_menu("R1", algorithm="radix")
    print("[Radix Sort] Burger House menu price se: "
          + ", ".join(f"{item.name} Rs.{item.price}" for item in menu_result.items))

    restaurant_found, item_found, steps = system.search_menu_item_linear("biryani")
    print(f"[Linear Search] 'biryani' mila: {item_found.name} "
          f"({restaurant_found.name}) {steps} steps mein")

    binary_result = system.search_menu_price_binary("R1", 450)
    print(f"[Binary Search] Rs. 450 wala item: {binary_result.item.name} "
          f"sirf {binary_result.steps} steps mein")

    bst = system.build_price_tree("bst")
    avl = system.build_price_tree("avl")
    print(f"[BST] Price index ki height: {bst.height()}, "
          f"inorder prices: {[price for price, _ in bst.inorder()]}")
    print(f"[AVL] Balanced price index ki height: {avl.height()} "
          f"(BST se chhoti ya barabar, searching tez)")

    cheap_items = system.items_under_price(300)
    print("[AVL Range Search] Rs. 300 tak ke items: "
          + ", ".join(f"{item.name} Rs.{item.price}" for _, item in cheap_items))

    print("\nPhase 3 demo complete.")

    print("\n--- Phase 4: Graph, BFS, DFS, Dijkstra ---")
    bfs_order, levels = system.city.bfs("Main Bazaar")
    print(f"[BFS] Main Bazaar se areas qareeb se door: {', '.join(bfs_order)}")
    print(f"[DFS] Main Bazaar se gehra explore: "
          f"{', '.join(system.city.dfs('Main Bazaar'))}")

    bfs_path = system.route_fewest_stops("Main Bazaar", "Hostel Block A")
    print(f"[BFS] Sab se kam stops wala rasta: {' -> '.join(bfs_path)}")

    route, total_km = system.rider_route("Main Bazaar", "Hostel Block A")
    print(f"[Dijkstra] Rider ka sab se kam distance wala rasta: "
          f"{' -> '.join(route)} = {total_km} km")

    all_routes = system.city.all_routes("Main Bazaar", "Hostel Block A")
    print(f"[DFS] Main Bazaar se Hostel tak kul {len(all_routes)} possible routes hain")

    zone = system.delivery_zone("Main Bazaar", max_stops=1)
    print(f"[BFS] Main Bazaar se 1 stop ke andar delivery zone: {', '.join(zone)}")

    nearest, distance = system.nearest_restaurant("Hostel Block A")
    print(f"[Dijkstra] Hostel ke sab se qareeb restaurant: "
          f"{nearest.name} ({nearest.area}), {distance} km")

    print("\nPhase 4 demo complete. Ab FoodStruct ki saari 12 data structures chal rahi hain.")

    print("\n--- Phase 5: SQLite Database ---")
    from foodstruct.database import FoodStructDatabase

    database = FoodStructDatabase("data/foodstruct.db")
    database.save_system(system)
    print(f"[SQLite] Data save ho gaya: {database.counts()}")
    loaded = database.load_system()
    loaded_order = loaded.get_order("FS-1001")
    print(f"[SQLite] Database se wapas load karke order mila: "
          f"{loaded_order.order_id}, Rs. {loaded_order.total}, "
          f"{loaded_order.status.value}, tracking: "
          f"{' -> '.join(loaded_order.history_forward())}")
    print("[FastAPI] Backend chalane ke liye: uvicorn api:app --reload")
    print("[FastAPI] Phir browser mein kholo: http://127.0.0.1:8000/docs")
    database.close()
    print("\nPhase 5 demo complete.")


def run_menu(system):
    cart = Cart()
    current_restaurant = system.find_restaurant("R1")

    while True:
        print("\n--- FoodStruct Menu ---")
        print("1. Restaurants dekho")
        print("2. Menu dekho")
        print("3. Cart mein item add karo")
        print("4. Cart dekho")
        print("5. Undo (last action wapas)")
        print("6. Order place karo")
        print("7. Order ID se order dhoondho")
        print("8. Kitchen ka agla order process karo")
        print("9. Urgent order place karo (Deque front)")
        print("10. VIP order place karo (Priority Queue)")
        print("11. Restaurants rating se sort karo")
        print("12. Item naam se dhoondho (Linear Search)")
        print("13. Price tak ke items dekho (AVL Tree)")
        print("14. Rider ka route dekho (Dijkstra)")
        print("15. Sab se qareeb restaurant (Graph)")
        print("0. Band karo")
        try:
            choice = input("Apna number likho: ").strip()
        except EOFError:
            print("\nAllah Hafiz!")
            return

        if choice == "0":
            print("Allah Hafiz!")
            return
        elif choice == "1":
            for restaurant in system.restaurants:
                print(f"{restaurant.restaurant_id}: {restaurant.name} "
                      f"({restaurant.area}) rating {restaurant.rating}")
            restaurant_id = input("Restaurant ID likho (R1/R2): ").strip().upper()
            found = system.find_restaurant(restaurant_id)
            if found is not None:
                current_restaurant = found
                cart.clear()
                print(f"Ab tum {found.name} se order kar rahe ho.")
            else:
                print("Ye restaurant nahi mila.")
        elif choice == "2":
            print(f"{current_restaurant.name} ka menu:")
            for item in current_restaurant.menu:
                print(f"  {item.item_id}: {item.name} - Rs. {item.price}")
        elif choice == "3":
            item_id = input("Item ID likho: ").strip().upper()
            item = current_restaurant.find_menu_item(item_id)
            if item is None:
                print("Ye item menu mein nahi hai.")
            else:
                quantity = input("Kitne? (1): ").strip()
                cart.add(item, int(quantity) if quantity.isdigit() else 1)
                print(f"{item.name} cart mein add ho gaya.")
        elif choice == "4":
            if len(cart) == 0:
                print("Cart khaali hai.")
            else:
                for order_item in cart.to_list():
                    print(f"  {order_item.menu_item.name} x{order_item.quantity} "
                          f"= Rs. {order_item.subtotal}")
                print(f"Total: Rs. {cart.total()}")
        elif choice == "5":
            action = cart.undo()
            print("Undo ho gaya." if action else "Undo karne ko kuch nahi hai.")
        elif choice == "6":
            try:
                order = system.place_order("C1", current_restaurant.restaurant_id, cart)
                print(order.summary())
            except ValueError as error:
                print(error)
        elif choice == "7":
            order_id = input("Order ID likho (maslan FS-1001): ").strip().upper()
            order = system.get_order(order_id)
            print(order.summary() if order else "Ye order nahi mila.")
        elif choice == "8":
            order = system.process_next_order()
            if order is None:
                print("Kitchen line khaali hai.")
            else:
                system.mark_ready(order.order_id)
                rider_name = order.rider.name if order.rider else "koi rider free nahi"
                print(f"{order.order_id} ab {order.status.value} hai, rider: {rider_name}")
                print(f"Tracking: {' -> '.join(order.history_forward())}")
        elif choice in ("9", "10"):
            try:
                order = system.place_order(
                    "C1",
                    current_restaurant.restaurant_id,
                    cart,
                    urgent=(choice == "9"),
                    vip=(choice == "10"),
                )
                print(order.summary())
            except ValueError as error:
                print(error)
        elif choice == "11":
            algorithm = input(
                "Algorithm likho (bubble/selection/insertion/merge/quick/heap/shell): "
            ).strip().lower() or "quick"
            try:
                result = system.sort_restaurants(by="rating", algorithm=algorithm)
                for restaurant in result.items:
                    print(f"  {restaurant.name} - rating {restaurant.rating}")
                print(f"Comparisons: {result.comparisons}, Swaps: {result.swaps}")
            except ValueError as error:
                print(error)
        elif choice == "12":
            keyword = input("Item ka naam likho: ").strip()
            restaurant_found, item_found, steps = system.search_menu_item_linear(keyword)
            if item_found is None:
                print(f"'{keyword}' nahi mila ({steps} steps).")
            else:
                print(f"Mila: {item_found.name} Rs.{item_found.price} "
                      f"({restaurant_found.name}) {steps} steps mein")
        elif choice == "13":
            price_text = input("Max price likho (maslan 300): ").strip()
            max_price = int(price_text) if price_text.isdigit() else 300
            for restaurant_name, item in system.items_under_price(max_price):
                print(f"  {item.name} Rs.{item.price} ({restaurant_name})")
        elif choice == "14":
            print("Areas:", ", ".join(system.city.locations()))
            start = input("Kahan se? ").strip()
            goal = input("Kahan tak? ").strip()
            route, total_km = system.rider_route(start, goal)
            if route:
                print(f"Route: {' -> '.join(route)} = {total_km} km")
            else:
                print("Ye rasta nahi mila. Area ka naam sahi likho.")
        elif choice == "15":
            area = input("Apna area likho (maslan Hostel Block A): ").strip()
            nearest, distance = system.nearest_restaurant(area)
            if nearest is None:
                print("Ye area map mein nahi hai.")
            else:
                print(f"Sab se qareeb: {nearest.name} ({nearest.area}), {distance} km")
        else:
            print("Sahi number likho.")


if __name__ == "__main__":
    demo_system = build_demo_system()
    run_demo(demo_system)
    if "--demo" not in sys.argv:
        run_menu(demo_system)
