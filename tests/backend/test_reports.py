"""
Tests for reports API endpoints (/api/reports/quarterly, /api/reports/monthly-trends).
"""
import pytest

from main import quarter_of, quarter_sort_key


QUARTERLY = "/api/reports/quarterly"
MONTHLY = "/api/reports/monthly-trends"


def total_orders(client, url):
    return sum(q["total_orders"] for q in client.get(url).json())


def total_monthly_orders(client, url):
    return sum(m["order_count"] for m in client.get(url).json())


class TestQuarterlyReports:
    """Test suite for the quarterly report endpoint."""

    def test_get_quarterly_reports(self, client):
        """Unfiltered report covers every order, one row per quarter, in order."""
        response = client.get(QUARTERLY)
        assert response.status_code == 200

        data = response.json()
        assert [q["quarter"] for q in data] == ["Q1-2025", "Q2-2025", "Q3-2025", "Q4-2025"]
        assert sum(q["total_orders"] for q in data) == len(client.get("/api/orders").json())

        for q in data:
            for field in ("quarter", "total_orders", "total_revenue", "delivered_orders",
                          "avg_order_value", "fulfillment_rate"):
                assert field in q
            assert q["avg_order_value"] == pytest.approx(q["total_revenue"] / q["total_orders"], abs=0.01)
            assert q["fulfillment_rate"] == pytest.approx(
                q["delivered_orders"] / q["total_orders"] * 100, abs=0.05)
            # Revenue is rounded to cents (no float drift like 123.45000000001)
            assert round(q["total_revenue"], 2) == q["total_revenue"]

    @pytest.mark.parametrize("params", [
        "warehouse=Tokyo",
        "category=sensors",
        "status=Delivered",
        "month=2025-03",
        "month=Q2-2025",
        "warehouse=London&category=actuators&status=Shipped",
    ])
    def test_quarterly_matches_filtered_orders(self, client, params):
        """Each global filter narrows the report to exactly the orders /api/orders returns."""
        orders = client.get(f"/api/orders?{params}").json()
        assert total_orders(client, f"{QUARTERLY}?{params}") == len(orders)

        revenue = sum(q["total_revenue"] for q in client.get(f"{QUARTERLY}?{params}").json())
        assert revenue == pytest.approx(sum(o["total_value"] for o in orders), abs=0.05)

    def test_quarterly_single_month_yields_one_quarter(self, client):
        data = client.get(f"{QUARTERLY}?month=2025-08").json()
        assert [q["quarter"] for q in data] == ["Q3-2025"]

    def test_quarterly_status_filter_sets_fulfillment(self, client):
        """Filtering to Delivered means every order counted is delivered."""
        for q in client.get(f"{QUARTERLY}?status=Delivered").json():
            assert q["delivered_orders"] == q["total_orders"]
            assert q["fulfillment_rate"] == 100.0

    def test_quarterly_all_is_same_as_unfiltered(self, client):
        params = "warehouse=all&category=all&status=all&month=all"
        assert client.get(f"{QUARTERLY}?{params}").json() == client.get(QUARTERLY).json()

    def test_quarterly_no_matches_returns_empty_list(self, client):
        response = client.get(f"{QUARTERLY}?warehouse=Atlantis")
        assert response.status_code == 200
        assert response.json() == []


class TestMonthlyTrends:
    """Test suite for the monthly trends endpoint."""

    def test_get_monthly_trends(self, client):
        response = client.get(MONTHLY)
        assert response.status_code == 200

        data = response.json()
        assert len(data) == 12
        assert [m["month"] for m in data] == sorted(m["month"] for m in data)
        for m in data:
            for field in ("month", "order_count", "revenue", "delivered_count"):
                assert field in m
            assert round(m["revenue"], 2) == m["revenue"]

    @pytest.mark.parametrize("params", [
        "warehouse=San Francisco",
        "category=controllers",
        "status=Backordered",
        "month=Q4-2025",
    ])
    def test_monthly_matches_filtered_orders(self, client, params):
        orders = client.get(f"/api/orders?{params}").json()
        assert total_monthly_orders(client, f"{MONTHLY}?{params}") == len(orders)

    def test_monthly_single_month(self, client):
        data = client.get(f"{MONTHLY}?month=2025-05").json()
        assert [m["month"] for m in data] == ["2025-05"]

    def test_monthly_no_matches_returns_empty_list(self, client):
        response = client.get(f"{MONTHLY}?category=nonexistent")
        assert response.status_code == 200
        assert response.json() == []

    def test_quarterly_and_monthly_agree(self, client):
        """Both reports are built from the same filtered orders, so totals line up."""
        params = "warehouse=Tokyo&status=Shipped"
        q_rev = sum(q["total_revenue"] for q in client.get(f"{QUARTERLY}?{params}").json())
        m_rev = sum(m["revenue"] for m in client.get(f"{MONTHLY}?{params}").json())
        assert q_rev == pytest.approx(m_rev, abs=0.05)
        assert total_orders(client, f"{QUARTERLY}?{params}") == total_monthly_orders(client, f"{MONTHLY}?{params}")


class TestQuarterHelpers:
    """Unit tests for the quarter helpers used by the quarterly report."""

    @pytest.mark.parametrize("date, expected", [
        ("2025-01-08T10:19:00", "Q1-2025"),
        ("2025-03-31", "Q1-2025"),
        ("2025-04-01", "Q2-2025"),
        ("2025-12-31T23:59:59", "Q4-2025"),
        ("2026-07-15", "Q3-2026"),
        ("", None),
        ("not-a-date", None),
        ("2025-13-01", None),
    ])
    def test_quarter_of(self, date, expected):
        assert quarter_of(date) == expected

    def test_quarter_sort_key_orders_across_years(self):
        labels = ["Q1-2026", "Q4-2025", "Q2-2025"]
        assert sorted(labels, key=quarter_sort_key) == ["Q2-2025", "Q4-2025", "Q1-2026"]
