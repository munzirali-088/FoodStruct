"""Upgrade backend ke tests: profile/addresses, admin stats/reports,
recommendations, featured, views aur purani DB migration.

Chalana: python -m unittest discover -s tests
"""

import os
import sqlite3
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

try:
    from fastapi.testclient import TestClient
    from api import create_app
except ImportError:  # FastAPI na ho to ye tests skip ho jayen
    TestClient = None


@unittest.skipIf(TestClient is None, "FastAPI install nahi hai")
class UpgradeTestCase(unittest.TestCase):
    def setUp(self):
        self.folder = tempfile.TemporaryDirectory()
        self.db_path = os.path.join(self.folder.name, "upgrade.db")
        self.client = TestClient(create_app(self.db_path))
        self.admin = self.login("admin@foodstruct.pk", "admin123")
        self.customer = self.login("customer@foodstruct.pk", "customer123")

    def tearDown(self):
        self.folder.cleanup()

    def login(self, email, password, client=None):
        response = (client or self.client).post(
            "/auth/login", json={"email": email, "password": password}
        )
        self.assertEqual(response.status_code, 200, response.text)
        return {"Authorization": f"Bearer {response.json()['token']}"}

    def register(self, email, name="Test User"):
        response = self.client.post("/auth/register", json={
            "name": name, "email": email, "password": "secret123",
            "role": "customer", "phone": "0300-9999999",
            "address": "Hostel Block A",
        })
        self.assertEqual(response.status_code, 200, response.text)
        return {"Authorization": f"Bearer {response.json()['token']}"}


class TestRoleEnforcement(UpgradeTestCase):
    def test_customer_blocked_from_admin_endpoints(self):
        for path in ("/admin/stats", "/admin/reports", "/admin/customers",
                     "/admin/restaurants", "/admin/recommendations",
                     "/admin/reports/history"):
            response = self.client.get(path, headers=self.customer)
            self.assertEqual(response.status_code, 403, path)
        response = self.client.post(
            "/admin/reports/generate", headers=self.customer,
            json={"period": "daily", "format": "pdf"},
        )
        self.assertEqual(response.status_code, 403)
        response = self.client.post(
            "/admin/recommendations/feature", headers=self.customer,
            json={"type": "item", "id": "M1", "featured": True},
        )
        self.assertEqual(response.status_code, 403)

    def test_unauthenticated_blocked(self):
        self.assertEqual(self.client.get("/profile").status_code, 401)
        self.assertEqual(self.client.get("/recommendations").status_code, 401)
        self.assertEqual(self.client.get("/admin/stats").status_code, 401)


class TestAdminStats(UpgradeTestCase):
    def test_stats_shape_and_revenue_math(self):
        stats = self.client.get("/admin/stats", headers=self.admin).json()
        for key in ("total_customers", "total_restaurants", "total_orders",
                    "todays_orders", "completed_orders", "pending_orders",
                    "cancelled_orders", "total_revenue", "daily_orders",
                    "weekly_orders", "monthly_revenue",
                    "status_distribution", "recent_orders",
                    "recent_customers", "revenue_note"):
            self.assertIn(key, stats)
        # Historical seed ki wajah se data asal mein maujood hai.
        self.assertGreater(stats["total_orders"], 50)
        self.assertEqual(len(stats["daily_orders"]), 14)
        self.assertLessEqual(len(stats["recent_orders"]), 10)
        self.assertLessEqual(len(stats["recent_customers"]), 10)
        self.assertIn("created_at", stats["recent_orders"][0])

        # Revenue math /admin/orders se cross-check karo.
        orders = self.client.get(
            "/admin/orders", headers=self.admin
        ).json()["orders"]
        delivered = [o for o in orders if o["status"] == "Delivered"]
        pending_statuses = {"Placed", "Accepted", "Preparing",
                            "Ready for Pickup", "Picked Up", "On the Way"}
        self.assertEqual(
            stats["total_revenue"], sum(o["total"] for o in delivered)
        )
        self.assertEqual(stats["completed_orders"], len(delivered))
        self.assertEqual(
            stats["pending_orders"],
            sum(1 for o in orders if o["status"] in pending_statuses),
        )
        self.assertEqual(
            sum(d["count"] for d in stats["status_distribution"]),
            stats["total_orders"],
        )
        # Daily series ke aakhri din = aaj ke orders.
        self.assertEqual(
            stats["daily_orders"][-1]["orders"], stats["todays_orders"]
        )

    def test_stats_date_range_filter(self):
        stats = self.client.get(
            "/admin/stats", headers=self.admin,
            params={"date_from": "2999-01-01", "date_to": "2999-01-31"},
        ).json()
        self.assertEqual(stats["total_orders"], 0)
        self.assertEqual(stats["total_revenue"], 0)
        self.assertGreater(stats["total_customers"], 0)  # totals kul rehte hain

    def test_admin_customers_and_restaurants(self):
        customers = self.client.get(
            "/admin/customers", headers=self.admin
        ).json()["customers"]
        emails = {c["email"] for c in customers}
        self.assertIn("customer@foodstruct.pk", emails)
        self.assertIn("fatima@foodstruct.pk", emails)
        demo = next(c for c in customers
                    if c["email"] == "customer@foodstruct.pk")
        self.assertGreater(demo["order_count"], 0)
        self.assertGreater(demo["total_spent"], 0)
        self.assertTrue(demo["created_at"])

        restaurants = self.client.get(
            "/admin/restaurants", headers=self.admin
        ).json()["restaurants"]
        self.assertEqual(len(restaurants), 4)
        for restaurant in restaurants:
            self.assertIn("featured", restaurant)
            self.assertIn("approved", restaurant)
            self.assertIn("order_count", restaurant)
            self.assertIn("revenue", restaurant)


class TestProfileAndAddresses(UpgradeTestCase):
    def test_profile_shape_and_update_persists_across_reload(self):
        profile = self.client.get("/profile", headers=self.customer).json()
        for key in ("name", "email", "phone", "address", "role",
                    "linked_id", "created_at", "order_count", "total_spent"):
            self.assertIn(key, profile)
        self.assertGreater(profile["order_count"], 0)

        updated = self.client.put("/profile", headers=self.customer, json={
            "name": "Ali Updated", "phone": "0311-1234567",
            "address": "Model Town",
        })
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.json()["name"], "Ali Updated")

        # App dobara banao (usi DB file se): tabdeeli rehni chahiye.
        reloaded = TestClient(create_app(self.db_path))
        headers = self.login(
            "customer@foodstruct.pk", "customer123", client=reloaded
        )
        profile = reloaded.get("/profile", headers=headers).json()
        self.assertEqual(profile["name"], "Ali Updated")
        self.assertEqual(profile["phone"], "0311-1234567")
        self.assertEqual(profile["address"], "Model Town")

    def test_addresses_crud_and_isolation(self):
        alice = self.register("alice@test.pk", "Alice")
        bob = self.register("bob@test.pk", "Bob")

        created = self.client.post(
            "/profile/addresses", headers=alice,
            json={"label": "Home", "address": "Model Town, Street 1"},
        )
        self.assertEqual(created.status_code, 200)
        address_id = created.json()["address"]["id"]

        # Bob ko Alice ka address nazar nahi aata, badal bhi nahi sakta.
        self.assertEqual(
            self.client.get("/profile/addresses", headers=bob)
            .json()["addresses"], []
        )
        self.assertEqual(
            self.client.put(
                f"/profile/addresses/{address_id}", headers=bob,
                json={"address": "Hack Street"},
            ).status_code, 404,
        )
        self.assertEqual(
            self.client.delete(
                f"/profile/addresses/{address_id}", headers=bob
            ).status_code, 404,
        )

        updated = self.client.put(
            f"/profile/addresses/{address_id}", headers=alice,
            json={"label": "Office", "address": "College Road 5"},
        )
        self.assertEqual(updated.json()["address"]["label"], "Office")
        self.assertEqual(
            updated.json()["address"]["address"], "College Road 5"
        )

        deleted = self.client.delete(
            f"/profile/addresses/{address_id}", headers=alice
        )
        self.assertEqual(deleted.status_code, 200)
        self.assertEqual(
            self.client.get("/profile/addresses", headers=alice)
            .json()["addresses"], []
        )


class TestReports(UpgradeTestCase):
    def test_report_json_aggregates(self):
        report = self.client.get(
            "/admin/reports", headers=self.admin,
            params={"period": "daily"},
        ).json()
        for key in ("period", "from", "to", "summary", "rows",
                    "restaurant_performance", "popular_items",
                    "status_summary"):
            self.assertIn(key, report)
        summary = report["summary"]
        for key in ("orders", "revenue", "completed", "pending",
                    "cancelled", "customers_active", "new_customers"):
            self.assertIn(key, summary)
        # Rows ka sum summary se milna chahiye.
        self.assertEqual(
            sum(row["orders"] for row in report["rows"]), summary["orders"]
        )
        self.assertEqual(
            sum(row["revenue"] for row in report["rows"]), summary["revenue"]
        )
        self.assertEqual(
            sum(s["count"] for s in report["status_summary"]),
            summary["orders"],
        )
        self.assertTrue(report["restaurant_performance"])
        self.assertTrue(report["popular_items"])

        # Search sirf restaurant/item rows filter karta hai.
        searched = self.client.get(
            "/admin/reports", headers=self.admin,
            params={"period": "monthly", "search": "biryani"},
        ).json()
        self.assertTrue(all(
            "biryani" in item["item"].lower()
            for item in searched["popular_items"]
        ))
        self.assertEqual(
            searched["summary"]["orders"],
            self.client.get(
                "/admin/reports", headers=self.admin,
                params={"period": "monthly"},
            ).json()["summary"]["orders"],
        )

    def test_report_files_history_and_redownload(self):
        expectations = {
            "pdf": b"%PDF",
            "docx": b"PK",  # DOCX ek zip hota hai
            "csv": b"FoodStruct Report",
        }
        report_ids = {}
        for report_format, magic in expectations.items():
            response = self.client.post(
                "/admin/reports/generate", headers=self.admin,
                json={"period": "weekly", "format": report_format},
            )
            self.assertEqual(response.status_code, 200, report_format)
            self.assertGreater(len(response.content), 200)
            self.assertTrue(response.content.startswith(magic), report_format)
            self.assertIn(
                "attachment",
                response.headers.get("content-disposition", ""),
            )
            self.assertIn(
                f".{report_format}",
                response.headers.get("content-disposition", ""),
            )
            report_ids[report_format] = response.headers["x-report-id"]

        history = self.client.get(
            "/admin/reports/history", headers=self.admin
        ).json()["reports"]
        self.assertEqual(len(history), 3)
        for entry in history:
            for key in ("id", "period", "date_from", "date_to", "format",
                        "created_at", "created_by", "filename", "summary"):
                self.assertIn(key, entry)
            self.assertEqual(entry["created_by"], "admin@foodstruct.pk")

        # History se dobara download: wahi format, wahi magic.
        for report_format, magic in expectations.items():
            response = self.client.get(
                f"/admin/reports/history/{report_ids[report_format]}"
                "/download",
                headers=self.admin,
            )
            self.assertEqual(response.status_code, 200)
            self.assertTrue(response.content.startswith(magic))

        self.assertEqual(
            self.client.get(
                "/admin/reports/history/9999/download", headers=self.admin
            ).status_code, 404,
        )


class TestRecommendations(UpgradeTestCase):
    SECTIONS = (
        "recommended_restaurants", "recommended_items", "popular_near_you",
        "trending_restaurants", "most_ordered_food", "best_rated",
        "budget_friendly", "special_offers", "recently_viewed",
        "featured_restaurants", "featured_items", "personalized", "basis",
    )

    def test_new_customer_fallback(self):
        new_customer = self.register("newbie@test.pk", "Newbie")
        data = self.client.get(
            "/recommendations", headers=new_customer
        ).json()
        for section in self.SECTIONS:
            self.assertIn(section, data)
        self.assertFalse(data["personalized"])
        self.assertTrue(data["recommended_restaurants"])
        self.assertTrue(data["recommended_items"])
        self.assertEqual(data["recently_viewed"], [])
        # Budget section mein Rs.300 se mehnga kuch nahi.
        self.assertTrue(all(
            item["price"] <= 300 for item in data["budget_friendly"]
        ))
        # Har entry ke saath wajah (reason) hai.
        self.assertTrue(all(
            entry["reason"] for entry in data["recommended_restaurants"]
        ))
        self.assertTrue(all(
            entry["reason"] for entry in data["recommended_items"]
        ))
        # Featured seed data surface hota hai.
        self.assertTrue(data["featured_restaurants"])
        self.assertTrue(data["featured_items"])

    def test_personalized_after_orders_and_category_sort(self):
        user = self.register("foodie@test.pk", "Foodie")
        for _ in range(2):
            response = self.client.post("/orders", headers=user, json={
                "restaurant_id": "R2",
                "items": [{"item_id": "M4", "quantity": 1}],
            })
            self.assertEqual(response.status_code, 200, response.text)
            self.assertTrue(response.json()["order"]["created_at"])

        data = self.client.get("/recommendations", headers=user).json()
        self.assertTrue(data["personalized"])

        chinese = self.client.get(
            "/recommendations", headers=user,
            params={"category": "Chinese"},
        ).json()
        self.assertTrue(chinese["recommended_items"])
        self.assertTrue(all(
            item["category"] == "Chinese"
            for item in chinese["recommended_items"]
        ))

        cheapest = self.client.get(
            "/recommendations", headers=user,
            params={"sort": "lowest_price"},
        ).json()["recommended_items"]
        prices = [item["price"] for item in cheapest]
        self.assertEqual(prices, sorted(prices))

    def test_seed_menu_categories_present(self):
        restaurants = self.client.get("/restaurants").json()["restaurants"]
        categories = {
            item["category"]
            for restaurant in restaurants for item in restaurant["menu"]
        }
        for expected in ("Chinese", "Healthy", "Burgers", "Pizza",
                         "Desserts", "Drinks", "Desi", "Fast Food"):
            self.assertIn(expected, categories)
        for restaurant in restaurants:
            self.assertIn("featured", restaurant)

    def test_view_tracking_recently_viewed(self):
        user = self.register("viewer@test.pk", "Viewer")
        response = self.client.post(
            "/restaurants/R3/view", headers=user
        )
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.json()["recorded"])
        self.assertEqual(
            self.client.post("/restaurants/R99/view", headers=user)
            .status_code, 404,
        )
        data = self.client.get("/recommendations", headers=user).json()
        self.assertTrue(data["recently_viewed"])
        self.assertEqual(
            data["recently_viewed"][0]["restaurant_id"], "R3"
        )
        self.assertIn("viewed_at", data["recently_viewed"][0])

    def test_featured_toggle_affects_recommendations(self):
        # Pizza (M6) pehle featured nahi hai.
        before = self.client.get(
            "/recommendations", headers=self.customer
        ).json()
        self.assertNotIn(
            "M6", [i["item_id"] for i in before["featured_items"]]
        )

        response = self.client.post(
            "/admin/recommendations/feature", headers=self.admin,
            json={"type": "item", "id": "M6", "featured": True},
        )
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.json()["featured"])

        response = self.client.post(
            "/admin/recommendations/feature", headers=self.admin,
            json={"type": "restaurant", "id": "R3", "featured": True},
        )
        self.assertEqual(response.status_code, 200)

        after = self.client.get(
            "/recommendations", headers=self.customer
        ).json()
        self.assertIn(
            "M6", [i["item_id"] for i in after["featured_items"]]
        )
        self.assertIn(
            "R3",
            [r["restaurant_id"] for r in after["featured_restaurants"]],
        )
        # Featured item recommended list mein sab se aage walon mein hai.
        recommended_ids = [
            i["item_id"] for i in after["recommended_items"]
        ]
        self.assertIn("M6", recommended_ids[:3])

        admin_data = self.client.get(
            "/admin/recommendations", headers=self.admin
        ).json()
        for key in ("popular_recommended_restaurants", "trending_items",
                    "most_recommended_categories", "performance",
                    "featured_restaurants", "featured_items"):
            self.assertIn(key, admin_data)
        self.assertIn("orders_from_featured", admin_data["performance"])
        self.assertIn("total_views", admin_data["performance"])
        self.assertTrue(admin_data["most_recommended_categories"])

        # Un-feature bhi kaam karta hai aur persist hota hai.
        self.client.post(
            "/admin/recommendations/feature", headers=self.admin,
            json={"type": "item", "id": "M6", "featured": False},
        )
        reloaded = TestClient(create_app(self.db_path))
        headers = self.login(
            "customer@foodstruct.pk", "customer123", client=reloaded
        )
        data = reloaded.get("/recommendations", headers=headers).json()
        self.assertNotIn(
            "M6", [i["item_id"] for i in data["featured_items"]]
        )
        # Restaurant featured reload ke baad bhi rehta hai.
        self.assertIn(
            "R3",
            [r["restaurant_id"] for r in data["featured_restaurants"]],
        )


class TestMigration(unittest.TestCase):
    def test_old_database_gets_new_columns(self):
        """Purani schema wali DB khulay to columns add + backfill ho,
        purana data delete na ho."""
        from foodstruct.database import FoodStructDatabase

        with tempfile.TemporaryDirectory() as folder:
            path = os.path.join(folder, "old.db")
            connection = sqlite3.connect(path)
            connection.executescript("""
                CREATE TABLE restaurants (
                    restaurant_id TEXT PRIMARY KEY, name TEXT NOT NULL,
                    area TEXT NOT NULL, rating REAL NOT NULL, category TEXT,
                    delivery_minutes INTEGER, owner_id TEXT, approved INTEGER
                );
                CREATE TABLE menu_items (
                    item_id TEXT PRIMARY KEY, restaurant_id TEXT NOT NULL,
                    name TEXT NOT NULL, price INTEGER NOT NULL, category TEXT,
                    description TEXT, available INTEGER
                );
                CREATE TABLE orders (
                    order_id TEXT PRIMARY KEY, customer_id TEXT NOT NULL,
                    restaurant_id TEXT NOT NULL, rider_id TEXT,
                    status TEXT NOT NULL, is_vip INTEGER NOT NULL,
                    is_urgent INTEGER NOT NULL, total INTEGER NOT NULL,
                    delivery_address TEXT, payment_method TEXT,
                    assignment_explanation TEXT
                );
                CREATE TABLE order_items (
                    order_id TEXT NOT NULL, item_id TEXT NOT NULL,
                    name TEXT NOT NULL, price INTEGER NOT NULL,
                    quantity INTEGER NOT NULL
                );
                CREATE TABLE users (
                    email TEXT PRIMARY KEY, name TEXT NOT NULL,
                    password_hash TEXT NOT NULL, role TEXT NOT NULL,
                    phone TEXT, address TEXT, linked_id TEXT, approved INTEGER
                );
                CREATE TABLE addresses (
                    customer_id TEXT NOT NULL, address TEXT NOT NULL
                );
                INSERT INTO restaurants VALUES
                    ('R1','Burger House','Main Bazaar',4.5,'Fast Food',25,'',1);
                INSERT INTO orders VALUES
                    ('FS-1001','C1','R1',NULL,'Delivered',0,0,450,
                     'Hostel','Cash on Delivery','');
                INSERT INTO users VALUES
                    ('a@test.pk','A','x$y','customer','','Hostel','C1',1);
                INSERT INTO addresses VALUES ('C1','Purana Address');
            """)
            connection.commit()
            connection.close()

            database = FoodStructDatabase(path)
            with database.engine.connect() as conn:
                from sqlalchemy import text
                order_created = conn.execute(text(
                    "SELECT created_at FROM orders WHERE order_id='FS-1001'"
                )).scalar()
                user_created = conn.execute(text(
                    "SELECT created_at FROM users WHERE email='a@test.pk'"
                )).scalar()
                featured = conn.execute(text(
                    "SELECT featured FROM restaurants WHERE restaurant_id='R1'"
                )).scalar()
                address = conn.execute(text(
                    "SELECT id, label, address FROM addresses"
                )).first()
            self.assertTrue(order_created)   # backfill ho gaya
            self.assertTrue(user_created)
            self.assertEqual(featured, 0)
            self.assertIsNotNone(address[0])
            self.assertEqual(address[2], "Purana Address")  # data salamat
            database.close()


if __name__ == "__main__":
    unittest.main()
