"""FoodStruct models: Customer, Restaurant, MenuItem, Rider, Order.

Master Prompt upgrade: poora order lifecycle, categories, rider
online/earnings, delivery address aur assignment explanation.
"""

from dataclasses import dataclass, field
from datetime import datetime
from enum import Enum


def now_iso():
    """Abhi ka waqt ISO string mein, maslan 2026-12-28T21:30:00.

    created_at har jagah isi format mein save hota hai taake
    database, API aur charts sab ek hi format samjhein.
    """
    return datetime.now().isoformat(timespec="seconds")

from .data_structures import DoublyLinkedList, DynamicArray


class OrderStatus(Enum):
    PLACED = "Placed"
    ACCEPTED = "Accepted"
    PREPARING = "Preparing"
    READY = "Ready for Pickup"
    PICKED_UP = "Picked Up"
    ON_THE_WAY = "On the Way"
    DELIVERED = "Delivered"
    REJECTED = "Rejected"
    CANCELLED = "Cancelled"


# Konsi status se konsi status par jana jaiz hai.
# Is se ghalat transition (maslan Delivered -> Preparing) ruk jata hai.
ALLOWED_TRANSITIONS = {
    OrderStatus.PLACED: {
        OrderStatus.ACCEPTED, OrderStatus.PREPARING,
        OrderStatus.REJECTED, OrderStatus.CANCELLED,
    },
    OrderStatus.ACCEPTED: {
        OrderStatus.PREPARING, OrderStatus.REJECTED, OrderStatus.CANCELLED,
    },
    OrderStatus.PREPARING: {OrderStatus.READY, OrderStatus.CANCELLED},
    OrderStatus.READY: {OrderStatus.PICKED_UP, OrderStatus.DELIVERED},
    OrderStatus.PICKED_UP: {OrderStatus.ON_THE_WAY, OrderStatus.DELIVERED},
    OrderStatus.ON_THE_WAY: {OrderStatus.DELIVERED},
    OrderStatus.DELIVERED: set(),
    OrderStatus.REJECTED: set(),
    OrderStatus.CANCELLED: set(),
}


@dataclass
class Customer:
    customer_id: str
    name: str
    phone: str
    address: str
    saved_addresses: list = field(default_factory=list)


@dataclass
class MenuItem:
    item_id: str
    name: str
    price: int  # rupees mein
    category: str = "General"
    description: str = ""
    available: bool = True
    # Admin is item ko recommendations mein sab se pehle dikha sakta hai.
    featured: bool = False


@dataclass
class Restaurant:
    restaurant_id: str
    name: str
    area: str
    rating: float
    category: str = "General"
    delivery_minutes: int = 30
    owner_id: str = ""
    approved: bool = True
    # Admin featured kare to ye restaurant recommendations mein aage aata hai.
    featured: bool = False
    # Menu ek DynamicArray hai: index se item foran milta hai.
    menu: DynamicArray = field(default_factory=DynamicArray)

    def add_menu_item(self, item):
        self.menu.append(item)

    def find_menu_item(self, item_id):
        for item in self.menu:
            if item.item_id == item_id:
                return item
        return None

    def remove_menu_item(self, item_id):
        """DynamicArray se item hatao, baaki items shift karke."""
        items = [item for item in self.menu if item.item_id != item_id]
        if len(items) == len(self.menu):
            return False
        self.menu = DynamicArray()
        for item in items:
            self.menu.append(item)
        return True


@dataclass
class Rider:
    rider_id: str
    name: str
    phone: str
    is_available: bool = True
    area: str = "Main Bazaar"
    online: bool = True
    approved: bool = True
    earnings: int = 0
    deliveries_completed: int = 0


@dataclass
class OrderItem:
    menu_item: MenuItem
    quantity: int = 1

    @property
    def subtotal(self):
        return self.menu_item.price * self.quantity


@dataclass
class Order:
    order_id: str
    customer: Customer
    restaurant: Restaurant
    items: list  # OrderItem ki list (cart se bani hui copy)
    status: OrderStatus = OrderStatus.PLACED
    rider: Rider = None
    is_vip: bool = False
    is_urgent: bool = False
    delivery_address: str = ""
    payment_method: str = "Cash on Delivery"
    assignment_explanation: str = ""
    # Order kab place hua (ISO string). Charts/reports isi se bante hain.
    # Purane orders ke liye database migration isay backfill kar deti hai.
    created_at: str = field(default_factory=now_iso)
    # Phase 2: tracking history Doubly Linked List mein hai,
    # taake status aage aur peeche dono taraf parha ja sake.
    status_history: DoublyLinkedList = field(default_factory=DoublyLinkedList)

    def __post_init__(self):
        if len(self.status_history) == 0:
            self.status_history.append(self.status)
        if not self.delivery_address:
            self.delivery_address = self.customer.address

    def set_status(self, new_status):
        if new_status not in ALLOWED_TRANSITIONS[self.status]:
            raise ValueError(
                f"Order {self.order_id} {self.status.value} se "
                f"{new_status.value} par nahi ja sakta"
            )
        self.status = new_status
        self.status_history.append(new_status)

    def history_forward(self):
        return [status.value for status in self.status_history.forward()]

    def history_backward(self):
        return [status.value for status in self.status_history.backward()]

    @property
    def total(self):
        return sum(item.subtotal for item in self.items)

    def summary(self):
        lines = [
            f"Order {self.order_id} | {self.restaurant.name} | "
            f"Customer: {self.customer.name} | Status: {self.status.value}"
        ]
        for item in self.items:
            lines.append(
                f"  - {item.menu_item.name} x{item.quantity} = Rs. {item.subtotal}"
            )
        lines.append(f"  Total: Rs. {self.total}")
        return "\n".join(lines)
