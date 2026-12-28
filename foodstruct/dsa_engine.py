"""
DSA Engine Room ka backend hissa.

Har operation asal implemented data structure par chalta hai aur
step-by-step explanation wapas deta hai, taake frontend visualization
asal algorithm logic dikhaye, bani banayi animation nahi.
"""

from .algorithms import SORTING_ALGORITHMS, BinarySearchTree, sort_items
from .data_structures import (
    DynamicArray,
    HashTable,
    LinkedList,
    PriorityQueue,
    Queue,
    Stack,
)
from .graph import CityGraph
from .seed import build_demo_system

COMPLEXITY = {
    "dynamic_array": {"time": "Access O(1), Insert amortized O(1), Search O(n)",
                      "space": "O(n)"},
    "linked_list": {"time": "Insert O(1) at head, Search/Delete O(n)",
                    "space": "O(n)"},
    "stack": {"time": "Push/Pop O(1)", "space": "O(n)"},
    "queue": {"time": "Enqueue/Dequeue O(1)", "space": "O(n)"},
    "priority_queue": {"time": "Push/Pop O(log n), Peek O(1)", "space": "O(n)"},
    "hash_table": {"time": "Insert/Search average O(1)", "space": "O(n)"},
    "bst": {"time": "Search/Insert average O(log n), worst O(n)", "space": "O(n)"},
    "graph": {"time": "BFS/DFS O(V + E)", "space": "O(V + E)"},
    "dijkstra": {"time": "O((V + E) log V)", "space": "O(V)"},
    "sorting": {"time": "Algorithm par munhasir: Bubble O(n^2), Merge/Quick O(n log n)",
                "space": "O(n)"},
}


def run_dsa_operation(structure, operation, values, target=None):
    values = list(values or [])
    steps = []
    state = None
    operations = 0

    if structure == "dynamic_array":
        array = DynamicArray()
        for value in values:
            array.append(value)
            operations += 1
            steps.append(f"append({value}) -> size {len(array)}")
        if operation == "search" and target is not None:
            for index, value in enumerate(array):
                operations += 1
                steps.append(f"index {index} par {value} check kiya")
                if value == target:
                    steps.append(f"{target} index {index} par mil gaya")
                    break
        state = array.to_list()

    elif structure == "linked_list":
        linked = LinkedList()
        for value in values:
            linked.append(value)
            operations += 1
            steps.append(f"node {value} chain ke aakhir mein jora")
        if operation == "delete" and target is not None:
            removed = linked.remove_first_matching(lambda item: item == target)
            operations += 1
            steps.append(f"{target} {'hata diya' if removed is not None else 'nahi mila'}")
        state = linked.to_list()
        steps.append("Chain: " + " -> ".join(str(v) for v in state) + " -> None")

    elif structure == "stack":
        stack = Stack()
        for value in values:
            stack.push(value)
            operations += 1
            steps.append(f"push({value}) top par")
        if operation == "pop":
            popped = stack.pop()
            operations += 1
            steps.append(f"pop() -> {popped} (LIFO: last gaya, pehle aaya)")
        state = {"top": stack.peek(), "size": len(stack)}

    elif structure == "queue":
        queue = Queue()
        for value in values:
            queue.enqueue(value)
            operations += 1
            steps.append(f"enqueue({value}) line ke peeche")
        if operation == "dequeue":
            removed = queue.dequeue()
            operations += 1
            steps.append(f"dequeue() -> {removed} (FIFO: pehle aaya, pehle gaya)")
        state = queue.to_list()

    elif structure == "priority_queue":
        priority_queue = PriorityQueue()
        for value in values:
            priority_queue.push(value, priority=value)
            operations += 1
            steps.append(f"push({value}, priority={value}) heap mein bubble up")
        popped = []
        while not priority_queue.is_empty():
            popped.append(priority_queue.pop())
            operations += 1
        steps.append(f"Pop order (chhoti priority pehle): {popped}")
        state = popped

    elif structure == "hash_table":
        table = HashTable()
        for value in values:
            table.put(str(value), value)
            operations += 1
            steps.append(f"put('{value}') bucket {table._hash(str(value))} mein")
        if target is not None:
            found = table.get(str(target))
            operations += 1
            steps.append(
                f"get('{target}') bucket {table._hash(str(target))} se "
                f"{'mil gaya' if found is not None else 'nahi mila'}"
            )
        state = {"size": len(table), "buckets": len(table._buckets)}

    elif structure == "bst":
        tree = BinarySearchTree()
        for value in values:
            tree.insert(value, value)
            operations += 1
            steps.append(f"insert({value}): chhota left, bara right")
        if target is not None:
            found, search_steps = tree.search(target)
            operations += search_steps
            steps.append(f"search({target}) {search_steps} steps mein "
                         f"{'mil gaya' if found else 'nahi mila'}")
        state = {
            "inorder": [key for key, _ in tree.inorder()],
            "height": tree.height(),
        }
        steps.append(f"Inorder traversal sorted hai: {state['inorder']}")

    elif structure in ("graph", "dijkstra"):
        system = build_demo_system()
        city = system.city
        start = values[0] if values else "Main Bazaar"
        goal = values[1] if len(values) > 1 else "Hostel Block A"
        if structure == "graph":
            order, levels = city.bfs(start)
            operations = len(order)
            steps.append(f"BFS {start} se: {', '.join(order)}")
            steps.append(f"DFS {start} se: {', '.join(city.dfs(start))}")
            state = {"bfs_order": order, "levels": levels}
        else:
            route, total_km = city.dijkstra(start, goal)
            operations = len(route)
            steps.append(f"Dijkstra {start} -> {goal}: {' -> '.join(route)}")
            steps.append(f"Total distance: {total_km} km")
            state = {"route": route, "total_km": total_km}

    elif structure == "sorting":
        algorithm = operation if operation in SORTING_ALGORITHMS else "quick"
        result = sort_items(values, algorithm=algorithm)
        operations = result.comparisons + result.swaps
        steps.append(f"{algorithm.title()} Sort chalaya {values} par")
        steps.append(f"Comparisons: {result.comparisons}, Swaps: {result.swaps}")
        steps.append(f"Sorted: {result.items}")
        state = result.items

    else:
        raise ValueError(f"Ye structure nahi hai: {structure}")

    return {
        "structure": structure,
        "operation": operation,
        "steps": steps,
        "state": state,
        "complexity": COMPLEXITY.get(structure, {}),
        "operations": operations,
    }
