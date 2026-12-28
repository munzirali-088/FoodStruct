"""
FoodStruct Phase 4 - Graph, BFS, DFS aur Dijkstra.

Shehar ke areas Graph ke nodes hain aur roads edges, har road ke
saath distance (km) hai. Rider ka route isi graph se nikalta hai:

- BFS      : qareeb tareen areas pehle, sab se kam stops wala rasta
- DFS      : ek rasta gehra explore karo, tamam possible routes
- Dijkstra : sab se kam distance (km) wala rasta, real maps jaisa
"""

from .data_structures import PriorityQueue, Queue, Stack

# Demo shehar ke areas ke coordinates (Layyah ke aas paas).
# Map par markers aur simulated GPS inhi se banta hai.
AREA_COORDINATES = {
    "Main Bazaar": (30.9693, 70.9428),
    "College Road": (30.9750, 70.9500),
    "University Road": (30.9620, 70.9550),
    "Bus Stand": (30.9650, 70.9350),
    "Hospital Chowk": (30.9720, 70.9400),
    "Hostel Block A": (30.9800, 70.9580),
    "Model Town": (30.9550, 70.9650),
    "Railway Station": (30.9580, 70.9300),
}


class CityGraph:
    """Shehar ka map: locations (nodes) aur roads (edges, distance ke saath)."""

    def __init__(self):
        self._roads = {}  # location -> [(neighbour, distance_km), ...]

    def add_location(self, name):
        if name not in self._roads:
            self._roads[name] = []

    def add_road(self, from_location, to_location, distance_km):
        """Road dono taraf chalti hai, is liye dono locations mein add hoti hai."""
        self.add_location(from_location)
        self.add_location(to_location)
        self._roads[from_location].append((to_location, distance_km))
        self._roads[to_location].append((from_location, distance_km))

    def locations(self):
        return list(self._roads.keys())

    def neighbours(self, location):
        return list(self._roads.get(location, []))

    def __len__(self):
        return len(self._roads)

    # ----- BFS -----
    def bfs(self, start):
        """Breadth First Search: pehle qareeb wale areas, phir door wale.

        Queue use hoti hai. Wapas milta hai visit order aur har
        location tak kitne stops lage (level).
        """
        visited = {start}
        order = []
        levels = {start: 0}
        queue = Queue()
        queue.enqueue(start)
        while not queue.is_empty():
            current = queue.dequeue()
            order.append(current)
            for neighbour, _ in self.neighbours(current):
                if neighbour not in visited:
                    visited.add(neighbour)
                    levels[neighbour] = levels[current] + 1
                    queue.enqueue(neighbour)
        return order, levels

    def bfs_shortest_path(self, start, goal):
        """BFS se sab se kam stops wala rasta."""
        if start == goal:
            return [start]
        visited = {start}
        parent = {}
        queue = Queue()
        queue.enqueue(start)
        while not queue.is_empty():
            current = queue.dequeue()
            for neighbour, _ in self.neighbours(current):
                if neighbour not in visited:
                    visited.add(neighbour)
                    parent[neighbour] = current
                    if neighbour == goal:
                        return self._build_path(parent, start, goal)
                    queue.enqueue(neighbour)
        return []

    # ----- DFS -----
    def dfs(self, start):
        """Depth First Search: ek rasta gehra explore karo, phir wapas aao.

        Stack use hota hai.
        """
        visited = set()
        order = []
        stack = Stack()
        stack.push(start)
        while not stack.is_empty():
            current = stack.pop()
            if current in visited:
                continue
            visited.add(current)
            order.append(current)
            for neighbour, _ in reversed(self.neighbours(current)):
                if neighbour not in visited:
                    stack.push(neighbour)
        return order

    def all_routes(self, start, goal):
        """DFS se start se goal tak tamam possible routes."""
        routes = []

        def explore(current, path, visited):
            if current == goal:
                routes.append(list(path))
                return
            for neighbour, _ in self.neighbours(current):
                if neighbour not in visited:
                    visited.add(neighbour)
                    path.append(neighbour)
                    explore(neighbour, path, visited)
                    path.pop()
                    visited.remove(neighbour)

        explore(start, [start], {start})
        return routes

    # ----- Dijkstra -----
    def dijkstra(self, start, goal):
        """Sab se kam distance (km) wala rasta.

        Priority Queue se hamesha wo location pehle nikalti hai
        jahan tak distance sab se kam hai. Wapas milta hai
        (route, total_km).
        """
        distances = {start: 0}
        parent = {}
        visited = set()
        priority_queue = PriorityQueue()
        priority_queue.push(start, priority=0)

        while not priority_queue.is_empty():
            current = priority_queue.pop()
            if current in visited:
                continue
            visited.add(current)
            if current == goal:
                break
            for neighbour, road_km in self.neighbours(current):
                new_distance = distances[current] + road_km
                if neighbour not in distances or new_distance < distances[neighbour]:
                    distances[neighbour] = new_distance
                    parent[neighbour] = current
                    priority_queue.push(neighbour, priority=new_distance)

        if goal not in distances:
            return [], None
        return self._build_path(parent, start, goal), distances[goal]

    def distances_from(self, start):
        """Start se tamam locations tak ka sab se kam distance."""
        distances = {start: 0}
        visited = set()
        priority_queue = PriorityQueue()
        priority_queue.push(start, priority=0)
        while not priority_queue.is_empty():
            current = priority_queue.pop()
            if current in visited:
                continue
            visited.add(current)
            for neighbour, road_km in self.neighbours(current):
                new_distance = distances[current] + road_km
                if neighbour not in distances or new_distance < distances[neighbour]:
                    distances[neighbour] = new_distance
                    priority_queue.push(neighbour, priority=new_distance)
        return distances

    def _build_path(self, parent, start, goal):
        path = [goal]
        while path[-1] != start:
            path.append(parent[path[-1]])
        path.reverse()
        return path
