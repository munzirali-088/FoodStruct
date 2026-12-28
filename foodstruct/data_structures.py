"""
FoodStruct Phase 1 - Data structures implemented from scratch.

Har class ke saath likha hai ke FoodStruct mein wo kahan use hoti hai.
Yehi viva mein samjhane wali baat hai.
"""


class DynamicArray:
    """Array: restaurants aur menu items ki list.

    Andar fixed-size jagah hoti hai. Jagah khatam ho to size double
    karke purana data nayi jagah par copy kar diya jata hai.
    Index se item lena O(1) hai.
    """

    def __init__(self, capacity=4):
        self._capacity = capacity
        self._data = [None] * capacity
        self._size = 0

    def append(self, item):
        if self._size == self._capacity:
            self._resize(self._capacity * 2)
        self._data[self._size] = item
        self._size += 1

    def _resize(self, new_capacity):
        new_data = [None] * new_capacity
        for i in range(self._size):
            new_data[i] = self._data[i]
        self._data = new_data
        self._capacity = new_capacity

    def get(self, index):
        if index < 0 or index >= self._size:
            raise IndexError("Array index out of range")
        return self._data[index]

    def __len__(self):
        return self._size

    def __iter__(self):
        for i in range(self._size):
            yield self._data[i]

    def to_list(self):
        return [self._data[i] for i in range(self._size)]


class _Node:
    """Linked list ka ek node: data + agle node ka address."""

    __slots__ = ("data", "next")

    def __init__(self, data):
        self.data = data
        self.next = None


class LinkedList:
    """Linked List: cart ke items ki chain.

    Item add/remove karne par baaki items ko shift nahi karna parta.
    """

    def __init__(self):
        self.head = None
        self._size = 0

    def append(self, data):
        node = _Node(data)
        if self.head is None:
            self.head = node
        else:
            current = self.head
            while current.next is not None:
                current = current.next
            current.next = node
        self._size += 1

    def remove_first_matching(self, predicate):
        """Pehla item jo predicate se match kare, use hata do.

        Hata hua item wapas milta hai, na mile to None.
        """
        previous = None
        current = self.head
        while current is not None:
            if predicate(current.data):
                if previous is None:
                    self.head = current.next
                else:
                    previous.next = current.next
                self._size -= 1
                return current.data
            previous = current
            current = current.next
        return None

    def clear(self):
        self.head = None
        self._size = 0

    def __len__(self):
        return self._size

    def __iter__(self):
        current = self.head
        while current is not None:
            yield current.data
            current = current.next

    def to_list(self):
        return list(self)


class Stack:
    """Stack: cart ka Undo. Last action sab se pehle wapas hota hai (LIFO)."""

    def __init__(self):
        self._top = None
        self._size = 0

    def push(self, data):
        node = _Node(data)
        node.next = self._top
        self._top = node
        self._size += 1

    def pop(self):
        if self._top is None:
            return None
        data = self._top.data
        self._top = self._top.next
        self._size -= 1
        return data

    def peek(self):
        return self._top.data if self._top is not None else None

    def is_empty(self):
        return self._top is None

    def __len__(self):
        return self._size


class Queue:
    """Queue: restaurant kitchen ke orders. Pehle aaya order pehle banta hai (FIFO)."""

    def __init__(self):
        self._front = None
        self._rear = None
        self._size = 0

    def enqueue(self, data):
        node = _Node(data)
        if self._rear is None:
            self._front = self._rear = node
        else:
            self._rear.next = node
            self._rear = node
        self._size += 1

    def dequeue(self):
        if self._front is None:
            return None
        data = self._front.data
        self._front = self._front.next
        if self._front is None:
            self._rear = None
        self._size -= 1
        return data

    def peek(self):
        return self._front.data if self._front is not None else None

    def is_empty(self):
        return self._front is None

    def __len__(self):
        return self._size

    def to_list(self):
        result = []
        current = self._front
        while current is not None:
            result.append(current.data)
            current = current.next
        return result


class HashTable:
    """Hash Table: Order ID se order foran dhoondhna. Average time O(1).

    Key (Order ID) ko hash function se bucket number mein badla jata hai.
    Agar do keys ek hi bucket mein aa jayen (collision), to us bucket
    ke andar chhoti si list (chaining) mein dono rakh liye jate hain.
    """

    def __init__(self, bucket_count=16):
        self._buckets = [[] for _ in range(bucket_count)]
        self._size = 0

    def _hash(self, key):
        total = 0
        for char in str(key):
            total = (total * 31 + ord(char)) % len(self._buckets)
        return total

    def put(self, key, value):
        bucket = self._buckets[self._hash(key)]
        for index, (existing_key, _) in enumerate(bucket):
            if existing_key == key:
                bucket[index] = (key, value)
                return
        bucket.append((key, value))
        self._size += 1

    def get(self, key, default=None):
        bucket = self._buckets[self._hash(key)]
        for existing_key, value in bucket:
            if existing_key == key:
                return value
        return default

    def contains(self, key):
        return self.get(key) is not None

    def __len__(self):
        return self._size



# ============================================================
# Phase 2 - Doubly, Circular, Deque, Priority Queue
# ============================================================


class _DoublyNode:
    """Doubly node: data + agla node + pichla node."""

    __slots__ = ("data", "next", "prev")

    def __init__(self, data):
        self.data = data
        self.next = None
        self.prev = None


class DoublyLinkedList:
    """Doubly Linked List: order tracking ki history.

    Har node ko agla aur pichla dono yaad hain, is liye status
    aage (Placed -> Delivered) aur peeche (Delivered -> Placed)
    dono taraf parha ja sakta hai.
    """

    def __init__(self):
        self.head = None
        self.tail = None
        self._size = 0

    def append(self, data):
        node = _DoublyNode(data)
        if self.tail is None:
            self.head = self.tail = node
        else:
            node.prev = self.tail
            self.tail.next = node
            self.tail = node
        self._size += 1

    def forward(self):
        result = []
        current = self.head
        while current is not None:
            result.append(current.data)
            current = current.next
        return result

    def backward(self):
        result = []
        current = self.tail
        while current is not None:
            result.append(current.data)
            current = current.prev
        return result

    def __len__(self):
        return self._size


class CircularLinkedList:
    """Circular Linked List: riders ko bari bari (round-robin) order dena.

    Aakhri node wapas pehle node ki taraf ishara karta hai, is liye
    bari khatam honay par dobara pehle rider se shuru ho jati hai.
    """

    def __init__(self):
        self.head = None
        self.tail = None
        self.current = None
        self._size = 0

    def append(self, data):
        node = _Node(data)
        if self.head is None:
            self.head = self.tail = node
            node.next = node
            self.current = node
        else:
            node.next = self.head
            self.tail.next = node
            self.tail = node
        self._size += 1

    def next_item(self):
        """Agli bari wala item do aur bari aage barha do."""
        if self.current is None:
            return None
        data = self.current.data
        self.current = self.current.next
        return data

    def to_list(self):
        result = []
        if self.head is None:
            return result
        current = self.head
        for _ in range(self._size):
            result.append(current.data)
            current = current.next
        return result

    def __len__(self):
        return self._size


class Deque:
    """Deque (Double-Ended Queue): kitchen ki line.

    Urgent order front par lagta hai, normal order back par.
    Kitchen hamesha front se order uthata hai.
    """

    def __init__(self):
        self._front = None
        self._back = None
        self._size = 0

    def add_front(self, data):
        node = _DoublyNode(data)
        if self._front is None:
            self._front = self._back = node
        else:
            node.next = self._front
            self._front.prev = node
            self._front = node
        self._size += 1

    def add_back(self, data):
        node = _DoublyNode(data)
        if self._back is None:
            self._front = self._back = node
        else:
            node.prev = self._back
            self._back.next = node
            self._back = node
        self._size += 1

    def remove_front(self):
        if self._front is None:
            return None
        data = self._front.data
        self._front = self._front.next
        if self._front is None:
            self._back = None
        else:
            self._front.prev = None
        self._size -= 1
        return data

    def remove_back(self):
        if self._back is None:
            return None
        data = self._back.data
        self._back = self._back.prev
        if self._back is None:
            self._front = None
        else:
            self._back.next = None
        self._size -= 1
        return data

    def peek_front(self):
        return self._front.data if self._front is not None else None

    def is_empty(self):
        return self._front is None

    def __len__(self):
        return self._size

    def to_list(self):
        result = []
        current = self._front
        while current is not None:
            result.append(current.data)
            current = current.next
        return result


class PriorityQueue:
    """Priority Queue: VIP orders sab se pehle.

    Andar binary heap hai. Chhota priority number = pehle process.
    Agar priority barabar ho to jo pehle aaya, wo pehle (sequence number).
    """

    def __init__(self):
        self._heap = []  # (priority, sequence, data)
        self._sequence = 0

    def push(self, data, priority):
        self._heap.append((priority, self._sequence, data))
        self._sequence += 1
        self._bubble_up(len(self._heap) - 1)

    def pop(self):
        if not self._heap:
            return None
        top = self._heap[0][2]
        last = self._heap.pop()
        if self._heap:
            self._heap[0] = last
            self._bubble_down(0)
        return top

    def peek(self):
        return self._heap[0][2] if self._heap else None

    def is_empty(self):
        return len(self._heap) == 0

    def __len__(self):
        return len(self._heap)

    def _comes_first(self, index_a, index_b):
        priority_a, sequence_a, _ = self._heap[index_a]
        priority_b, sequence_b, _ = self._heap[index_b]
        if priority_a != priority_b:
            return priority_a < priority_b
        return sequence_a < sequence_b

    def _bubble_up(self, index):
        while index > 0:
            parent = (index - 1) // 2
            if self._comes_first(index, parent):
                self._heap[index], self._heap[parent] = (
                    self._heap[parent],
                    self._heap[index],
                )
                index = parent
            else:
                break

    def _bubble_down(self, index):
        size = len(self._heap)
        while True:
            smallest = index
            left = index * 2 + 1
            right = index * 2 + 2
            if left < size and self._comes_first(left, smallest):
                smallest = left
            if right < size and self._comes_first(right, smallest):
                smallest = right
            if smallest == index:
                break
            self._heap[index], self._heap[smallest] = (
                self._heap[smallest],
                self._heap[index],
            )
            index = smallest
