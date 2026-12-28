# FoodStruct — Presentation aur Viva Guide

**Smart Food Ordering. Intelligent Delivery. Real-Time Control.**

## 30-second introduction

FoodStruct ek food delivery platform hai jismein chaar roles hain:
Customer, Restaurant Owner, Delivery Rider aur Super Admin. Is ki
khaas baat ye hai ke har feature ke peeche ek asal data structure
chalti hai jo Python mein khud implement ki gayi hai. Orders Queue
aur Priority Queue se process hote hain, Order ID Hash Table se
milti hai, menu BST/AVL se search hota hai, restaurants sorting
algorithms se arrange hote hain, aur rider ka route Graph par
Dijkstra se nikalta hai. DSA Engine Room mein har structure ko
live chala kar bhi dikhaya ja sakta hai.

## Demo flow (presentation mein ye tartib rakho)

1. Customer login karke restaurant choose karo, cart banao, VIP order place karo.
2. Restaurant owner login karke order Accept, Preparing, Ready karo.
   Ready par Smart Assignment Engine rider chunta hai aur wajah likh kar deta hai.
3. Rider login karke Picked Up, On the Way, Delivered karo. Earnings barhengi.
4. Admin login karke overview, revenue chart, activity log aur live map dikhao.
5. DSA Engine Room mein ek sorting, ek Hash Table aur Dijkstra chala kar dikhao.

Demo accounts:
- customer@foodstruct.pk / customer123
- owner@foodstruct.pk / owner123
- rider@foodstruct.pk / rider123
- admin@foodstruct.pk / admin123

## Data structure kahan use hoti hai

| Structure | Kaam | Complexity |
|---|---|---|
| Dynamic Array | Restaurants aur menu list | Access O(1) |
| Linked List | Cart items, order history | Insert O(1), Search O(n) |
| Doubly Linked List | Order tracking aage/peeche | Traversal O(n) |
| Circular Linked List | Rider round-robin bari | Next O(1) |
| Stack | Cart Undo, admin action history | Push/Pop O(1) |
| Queue | Kitchen FIFO orders | Enqueue/Dequeue O(1) |
| Deque | Urgent order front, normal back | Dono ends O(1) |
| Priority Queue (Heap) | VIP orders, smart rider assignment | Push/Pop O(log n) |
| Hash Table | Order/Customer/Rider lookup | Average O(1) |
| BST | Menu price index | Average O(log n) |
| AVL Tree | Balanced price index | Hamesha O(log n) |
| Graph + BFS/DFS | Delivery zone, tamam routes | O(V + E) |
| Dijkstra | Sab se kam distance wala route | O((V+E) log V) |
| 9 Sorting | Rating/price sort, comparisons gin kar | O(n^2) se O(n log n) |
| Linear/Binary Search | Naam/price search, steps gin kar | O(n) / O(log n) |

## Aam viva sawal

**Queue aur Priority Queue mein farq?**
Queue FIFO hai, jo pehle aaya wo pehle. Priority Queue mein
priority decide karti hai, VIP order baad mein aakar bhi pehle
process hota hai. Andar binary heap hai.

**Hash Table collision kaise handle hoti hai?**
Chaining se. Har bucket ek chhoti list hai, ek hi bucket mein
aanay wali keys usi list mein rehti hain.

**BST aur AVL mein farq?**
BST sorted data par ek lambi line ban sakta hai, searching O(n)
ho jati hai. AVL rotations se khud ko balanced rakhta hai,
searching hamesha O(log n) rehti hai.

**BFS aur Dijkstra mein farq?**
BFS sab se kam stops wala rasta deta hai, har road barabar samajh
kar. Dijkstra asal distance (km) gin kar sab se kam distance wala
rasta deta hai, is liye rider ke liye wahi sahi hai.

**Smart rider assignment kaise hota hai?**
Har online rider ka score banta hai: restaurant tak distance
(Dijkstra) + workload ka bojh - VIP/urgent faida. Priority Queue
sab se kam score wala rider chunti hai, aur wajah screen par
likhi aati hai.

**Data kahan save hota hai?**
SQLite database mein, SQLAlchemy ke zariye. Server band karke
dobara chalao to orders, users aur history waisay hi milte hain.

**Password kaise secure hai?**
Plain text kabhi save nahi hota. PBKDF2 hash salt ke saath save
hota hai, aur har role ki permission backend par check hoti hai.
Customer admin wala endpoint call kare to 403 milta hai.

**Map par GPS asal hai?**
Demo mein simulated GPS hai, areas ke coordinates pehle se diye
gaye hain. Asal deployment mein rider ke phone se live location
aayegi, baaki system waisa hi chalega.
