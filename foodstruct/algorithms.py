"""
FoodStruct Phase 3 - Sorting, Searching, BST aur AVL Tree.

Sorting algorithms restaurants ko rating se aur menu ko price se
sort karne ke kaam aate hain. Har algorithm sorted list ke saath
comparisons aur swaps ki tadaad bhi deta hai, taake DSA Mode mein
dikha saken ke konsa algorithm kitna kaam karta hai.
"""

from dataclasses import dataclass


@dataclass
class SortResult:
    items: list
    comparisons: int = 0
    swaps: int = 0


def _prepare(items, key):
    data = list(items)
    keys = [key(item) for item in data]
    return data, keys


def _finish(data, keys, reverse, comparisons, swaps):
    if reverse:
        data = data[::-1]
    return SortResult(data, comparisons, swaps)


def bubble_sort(items, key=lambda x: x, reverse=False):
    """Bubble Sort: barabar wale do items compare karke swap. Chhoti list ke liye."""
    data, keys = _prepare(items, key)
    comparisons = swaps = 0
    n = len(data)
    for i in range(n):
        swapped = False
        for j in range(n - 1 - i):
            comparisons += 1
            if keys[j] > keys[j + 1]:
                data[j], data[j + 1] = data[j + 1], data[j]
                keys[j], keys[j + 1] = keys[j + 1], keys[j]
                swaps += 1
                swapped = True
        if not swapped:
            break
    return _finish(data, keys, reverse, comparisons, swaps)


def selection_sort(items, key=lambda x: x, reverse=False):
    """Selection Sort: har dafa sab se chhota item chun kar aage rakho. Top items ke liye acha."""
    data, keys = _prepare(items, key)
    comparisons = swaps = 0
    n = len(data)
    for i in range(n):
        smallest = i
        for j in range(i + 1, n):
            comparisons += 1
            if keys[j] < keys[smallest]:
                smallest = j
        if smallest != i:
            data[i], data[smallest] = data[smallest], data[i]
            keys[i], keys[smallest] = keys[smallest], keys[i]
            swaps += 1
    return _finish(data, keys, reverse, comparisons, swaps)


def insertion_sort(items, key=lambda x: x, reverse=False):
    """Insertion Sort: naya item sorted hisse mein sahi jagah ghusao. Taqreeban sorted list ke liye tez."""
    data, keys = _prepare(items, key)
    comparisons = swaps = 0
    for i in range(1, len(data)):
        current_item, current_key = data[i], keys[i]
        j = i - 1
        while j >= 0:
            comparisons += 1
            if keys[j] <= current_key:
                break
            data[j + 1], keys[j + 1] = data[j], keys[j]
            swaps += 1
            j -= 1
        data[j + 1], keys[j + 1] = current_item, current_key
    return _finish(data, keys, reverse, comparisons, swaps)


def merge_sort(items, key=lambda x: x, reverse=False):
    """Merge Sort: list ko aadha aadha todo, sort karo, phir joro. Bari list, stable sort."""
    data, keys = _prepare(items, key)
    stats = {"comparisons": 0, "swaps": 0}

    def merge(left_data, left_keys, right_data, right_keys):
        merged_data, merged_keys = [], []
        i = j = 0
        while i < len(left_data) and j < len(right_data):
            stats["comparisons"] += 1
            if left_keys[i] <= right_keys[j]:
                merged_data.append(left_data[i])
                merged_keys.append(left_keys[i])
                i += 1
            else:
                merged_data.append(right_data[j])
                merged_keys.append(right_keys[j])
                j += 1
            stats["swaps"] += 1
        merged_data += left_data[i:] + right_data[j:]
        merged_keys += left_keys[i:] + right_keys[j:]
        return merged_data, merged_keys

    def sort(part_data, part_keys):
        if len(part_data) <= 1:
            return part_data, part_keys
        middle = len(part_data) // 2
        left = sort(part_data[:middle], part_keys[:middle])
        right = sort(part_data[middle:], part_keys[middle:])
        return merge(left[0], left[1], right[0], right[1])

    sorted_data, sorted_keys = sort(data, keys)
    return _finish(sorted_data, sorted_keys, reverse,
                   stats["comparisons"], stats["swaps"])


def quick_sort(items, key=lambda x: x, reverse=False):
    """Quick Sort: ek pivot chuno, chhote left, bare right. Average mein sab se tez."""
    data, keys = _prepare(items, key)
    stats = {"comparisons": 0, "swaps": 0}

    def partition(low, high):
        pivot = keys[high]
        i = low - 1
        for j in range(low, high):
            stats["comparisons"] += 1
            if keys[j] <= pivot:
                i += 1
                data[i], data[j] = data[j], data[i]
                keys[i], keys[j] = keys[j], keys[i]
                stats["swaps"] += 1
        data[i + 1], data[high] = data[high], data[i + 1]
        keys[i + 1], keys[high] = keys[high], keys[i + 1]
        stats["swaps"] += 1
        return i + 1

    def sort(low, high):
        if low < high:
            pivot_index = partition(low, high)
            sort(low, pivot_index - 1)
            sort(pivot_index + 1, high)

    sort(0, len(data) - 1)
    return _finish(data, keys, reverse, stats["comparisons"], stats["swaps"])


def heap_sort(items, key=lambda x: x, reverse=False):
    """Heap Sort: max-heap bana kar sab se bara item baar baar nikalo. Top-rated ke liye."""
    data, keys = _prepare(items, key)
    stats = {"comparisons": 0, "swaps": 0}
    n = len(data)

    def heapify(size, root):
        largest = root
        left, right = root * 2 + 1, root * 2 + 2
        if left < size:
            stats["comparisons"] += 1
            if keys[left] > keys[largest]:
                largest = left
        if right < size:
            stats["comparisons"] += 1
            if keys[right] > keys[largest]:
                largest = right
        if largest != root:
            data[root], data[largest] = data[largest], data[root]
            keys[root], keys[largest] = keys[largest], keys[root]
            stats["swaps"] += 1
            heapify(size, largest)

    for i in range(n // 2 - 1, -1, -1):
        heapify(n, i)
    for i in range(n - 1, 0, -1):
        data[0], data[i] = data[i], data[0]
        keys[0], keys[i] = keys[i], keys[0]
        stats["swaps"] += 1
        heapify(i, 0)
    return _finish(data, keys, reverse, stats["comparisons"], stats["swaps"])


def shell_sort(items, key=lambda x: x, reverse=False):
    """Shell Sort: door door ke items pehle compare karo, gap kam karte jao. Medium list ke liye."""
    data, keys = _prepare(items, key)
    comparisons = swaps = 0
    gap = len(data) // 2
    while gap > 0:
        for i in range(gap, len(data)):
            current_item, current_key = data[i], keys[i]
            j = i
            while j >= gap:
                comparisons += 1
                if keys[j - gap] <= current_key:
                    break
                data[j], keys[j] = data[j - gap], keys[j - gap]
                swaps += 1
                j -= gap
            data[j], keys[j] = current_item, current_key
        gap //= 2
    return _finish(data, keys, reverse, comparisons, swaps)


def counting_sort(items, key=lambda x: x, reverse=False):
    """Counting Sort: har value kitni dafa aayi, gin kar sort karo. Chhoti range (rating 1-5) ke liye."""
    data, keys = _prepare(items, key)
    if not data:
        return SortResult([], 0, 0)
    int_keys = [int(k) for k in keys]
    minimum, maximum = min(int_keys), max(int_keys)
    counts = [0] * (maximum - minimum + 1)
    for k in int_keys:
        counts[k - minimum] += 1
    for i in range(1, len(counts)):
        counts[i] += counts[i - 1]
    output = [None] * len(data)
    for item, k in zip(reversed(data), reversed(int_keys)):
        counts[k - minimum] -= 1
        output[counts[k - minimum]] = item
    return _finish(output, int_keys, reverse, 0, len(data))


def radix_sort(items, key=lambda x: x, reverse=False):
    """Radix Sort: number ko digit by digit sort karo. Bare Order IDs / prices ke liye."""
    data, keys = _prepare(items, key)
    if not data:
        return SortResult([], 0, 0)
    int_keys = [int(k) for k in keys]
    pairs = list(zip(int_keys, data))
    maximum = max(int_keys)
    place = 1
    swaps = 0
    while maximum // place > 0:
        buckets = [[] for _ in range(10)]
        for k, item in pairs:
            buckets[(k // place) % 10].append((k, item))
            swaps += 1
        pairs = [pair for bucket in buckets for pair in bucket]
        place *= 10
    sorted_data = [item for _, item in pairs]
    return _finish(sorted_data, int_keys, reverse, 0, swaps)


SORTING_ALGORITHMS = {
    "bubble": bubble_sort,
    "selection": selection_sort,
    "insertion": insertion_sort,
    "merge": merge_sort,
    "quick": quick_sort,
    "heap": heap_sort,
    "shell": shell_sort,
    "counting": counting_sort,
    "radix": radix_sort,
}


def sort_items(items, algorithm="quick", key=lambda x: x, reverse=False):
    """Naam se sorting algorithm chalao. Maslan algorithm='merge'."""
    if algorithm not in SORTING_ALGORITHMS:
        raise ValueError(f"Ye algorithm nahi hai: {algorithm}")
    return SORTING_ALGORITHMS[algorithm](items, key=key, reverse=reverse)


# ============================================================
# Searching
# ============================================================


@dataclass
class SearchResult:
    item: object = None
    index: int = -1
    steps: int = 0

    @property
    def found(self):
        return self.item is not None


def linear_search(items, target, key=lambda x: x):
    """Linear Search: ek ek karke dekho. Unsorted / chhoti list ke liye."""
    steps = 0
    for index, item in enumerate(items):
        steps += 1
        if key(item) == target:
            return SearchResult(item, index, steps)
    return SearchResult(None, -1, steps)


def binary_search(sorted_items, target, key=lambda x: x):
    """Binary Search: sorted list ko aadha aadha kaato. O(log n) steps."""
    low, high = 0, len(sorted_items) - 1
    steps = 0
    while low <= high:
        steps += 1
        middle = (low + high) // 2
        middle_key = key(sorted_items[middle])
        if middle_key == target:
            return SearchResult(sorted_items[middle], middle, steps)
        if middle_key < target:
            low = middle + 1
        else:
            high = middle - 1
    return SearchResult(None, -1, steps)


# ============================================================
# BST aur AVL Tree (menu price index)
# ============================================================


class _TreeNode:
    __slots__ = ("key", "values", "left", "right", "height")

    def __init__(self, key, value):
        self.key = key
        self.values = [value]
        self.left = None
        self.right = None
        self.height = 1


class BinarySearchTree:
    """BST: price se menu items ka index.

    Chhoti price left, bari price right. Inorder traversal se
    prices hamesha sorted milti hain.
    """

    def __init__(self):
        self.root = None
        self._size = 0

    def insert(self, key, value):
        self.root = self._insert(self.root, key, value)
        self._size += 1

    def _insert(self, node, key, value):
        if node is None:
            return _TreeNode(key, value)
        if key == node.key:
            node.values.append(value)
        elif key < node.key:
            node.left = self._insert(node.left, key, value)
        else:
            node.right = self._insert(node.right, key, value)
        return node

    def search(self, key):
        node = self.root
        steps = 0
        while node is not None:
            steps += 1
            if key == node.key:
                return node.values, steps
            node = node.left if key < node.key else node.right
        return [], steps

    def inorder(self):
        result = []

        def walk(node):
            if node is None:
                return
            walk(node.left)
            result.append((node.key, list(node.values)))
            walk(node.right)

        walk(self.root)
        return result

    def range_search(self, low, high):
        """low se high price ke darmiyan tamam items."""
        result = []

        def walk(node):
            if node is None:
                return
            if node.key > low:
                walk(node.left)
            if low <= node.key <= high:
                result.extend(node.values)
            if node.key < high:
                walk(node.right)

        walk(self.root)
        return result

    def height(self):
        def measure(node):
            if node is None:
                return 0
            return 1 + max(measure(node.left), measure(node.right))

        return measure(self.root)

    def __len__(self):
        return self._size


class AVLTree(BinarySearchTree):
    """AVL Tree: BST jo khud ko balanced rakhta hai.

    Agar ek side zyada lambi ho jaye to rotation se tree seedha
    kar diya jata hai, is liye searching hamesha O(log n) rehti hai,
    chahe prices sorted order mein hi kyun na add hon.
    """

    def insert(self, key, value):
        self.root = self._insert_avl(self.root, key, value)
        self._size += 1

    def _height(self, node):
        return node.height if node is not None else 0

    def _balance(self, node):
        if node is None:
            return 0
        return self._height(node.left) - self._height(node.right)

    def _update_height(self, node):
        node.height = 1 + max(self._height(node.left), self._height(node.right))

    def _rotate_right(self, y):
        x = y.left
        middle = x.right
        x.right = y
        y.left = middle
        self._update_height(y)
        self._update_height(x)
        return x

    def _rotate_left(self, x):
        y = x.right
        middle = y.left
        y.left = x
        x.right = middle
        self._update_height(x)
        self._update_height(y)
        return y

    def _insert_avl(self, node, key, value):
        if node is None:
            return _TreeNode(key, value)
        if key == node.key:
            node.values.append(value)
            return node
        if key < node.key:
            node.left = self._insert_avl(node.left, key, value)
        else:
            node.right = self._insert_avl(node.right, key, value)

        self._update_height(node)
        balance = self._balance(node)

        # Left Left case
        if balance > 1 and key < node.left.key:
            return self._rotate_right(node)
        # Right Right case
        if balance < -1 and key > node.right.key:
            return self._rotate_left(node)
        # Left Right case
        if balance > 1 and key > node.left.key:
            node.left = self._rotate_left(node.left)
            return self._rotate_right(node)
        # Right Left case
        if balance < -1 and key < node.right.key:
            node.right = self._rotate_right(node.right)
            return self._rotate_left(node)
        return node

    def height(self):
        return self._height(self.root)
