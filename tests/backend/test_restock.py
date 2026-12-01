"""
Tests for restocking API endpoints (recommendations and restock orders).
"""
import pytest

import main


TREND_RANK = {"increasing": 0, "stable": 1, "decreasing": 2}


@pytest.fixture(autouse=True)
def clear_restock_orders():
    """Restock orders are held in memory; reset them so each test starts clean."""
    main.restock_orders.clear()
    yield
    main.restock_orders.clear()


def get_forecasts(client):
    return {f["item_sku"]: f for f in client.get("/api/demand").json()}


class TestDemandForecastRestockFields:
    """The forecast data carries the pricing and lead-time info restocking relies on."""

    def test_forecasts_have_restock_fields(self, client):
        """Test every forecast has a positive unit cost, lead time, and supplier."""
        data = client.get("/api/demand").json()
        assert len(data) > 0
        for forecast in data:
            assert isinstance(forecast["unit_cost"], (int, float))
            assert forecast["unit_cost"] > 0
            assert isinstance(forecast["lead_time_days"], int)
            assert forecast["lead_time_days"] > 0
            assert forecast["supplier"]


class TestRestockRecommendations:
    """Test suite for GET /api/restock/recommendations."""

    def test_recommendations_structure(self, client):
        """Test the response shape and line fields."""
        response = client.get("/api/restock/recommendations?budget=5000")
        assert response.status_code == 200

        data = response.json()
        for key in ["budget", "lines", "total_cost", "remaining_budget", "max_useful_budget"]:
            assert key in data
        assert len(data["lines"]) > 0
        for line in data["lines"]:
            for key in ["sku", "name", "trend", "supplier", "quantity", "unit_cost", "line_total", "lead_time_days"]:
                assert key in line
            assert line["quantity"] > 0
            assert abs(line["line_total"] - line["quantity"] * line["unit_cost"]) < 0.01

    def test_zero_budget_recommends_nothing(self, client):
        """Test a zero budget yields no lines."""
        data = client.get("/api/restock/recommendations?budget=0").json()
        assert data["lines"] == []
        assert data["total_cost"] == 0
        assert data["remaining_budget"] == 0

    def test_negative_budget_rejected(self, client):
        """Test a negative budget is a validation error."""
        response = client.get("/api/restock/recommendations?budget=-10")
        assert response.status_code == 422

    @pytest.mark.parametrize("budget", [50, 500, 1234.56, 5000, 8000])
    def test_total_never_exceeds_budget(self, client, budget):
        """Test recommendations always stay within budget."""
        data = client.get(f"/api/restock/recommendations?budget={budget}").json()
        assert data["total_cost"] <= budget + 0.01
        assert abs(data["remaining_budget"] - (budget - data["total_cost"])) < 0.01

    def test_quantity_never_exceeds_need(self, client):
        """Test no line orders more than the forecast demand gap."""
        forecasts = get_forecasts(client)
        data = client.get("/api/restock/recommendations?budget=1000000").json()
        for line in data["lines"]:
            f = forecasts[line["sku"]]
            assert line["quantity"] <= f["forecasted_demand"] - f["current_demand"]

    def test_max_budget_covers_all_needs(self, client):
        """Test the max useful budget fills every positive demand gap exactly."""
        forecasts = get_forecasts(client)
        needs = {
            sku: f["forecasted_demand"] - f["current_demand"]
            for sku, f in forecasts.items()
            if f["forecasted_demand"] > f["current_demand"]
        }
        max_budget = client.get("/api/restock/recommendations?budget=0").json()["max_useful_budget"]
        expected = sum(qty * forecasts[sku]["unit_cost"] for sku, qty in needs.items())
        assert abs(max_budget - expected) < 0.01

        data = client.get(f"/api/restock/recommendations?budget={max_budget}").json()
        assert {line["sku"]: line["quantity"] for line in data["lines"]} == needs
        assert abs(data["total_cost"] - max_budget) < 0.01

    def test_items_without_need_excluded(self, client):
        """Test items whose demand is flat or falling are never recommended."""
        forecasts = get_forecasts(client)
        data = client.get("/api/restock/recommendations?budget=1000000").json()
        for line in data["lines"]:
            f = forecasts[line["sku"]]
            assert f["forecasted_demand"] > f["current_demand"]

    def test_lines_ordered_by_trend_then_need(self, client):
        """Test full-budget lines are ranked by trend, then by demand gap descending."""
        forecasts = get_forecasts(client)
        data = client.get("/api/restock/recommendations?budget=1000000").json()
        keys = [
            (TREND_RANK[line["trend"].lower()],
             -(forecasts[line["sku"]]["forecasted_demand"] - forecasts[line["sku"]]["current_demand"]))
            for line in data["lines"]
        ]
        assert keys == sorted(keys)

    def test_small_budget_partially_fills_top_item(self, client):
        """Test a budget too small for the top item buys as many units as it can."""
        full = client.get("/api/restock/recommendations?budget=1000000").json()
        top = full["lines"][0]
        budget = top["unit_cost"] * 3 + 0.5  # room for 3 units, not 4
        data = client.get(f"/api/restock/recommendations?budget={budget}").json()
        assert data["lines"][0]["sku"] == top["sku"]
        assert data["lines"][0]["quantity"] == 3


class TestRestockOrders:
    """Test suite for /api/restock-orders."""

    def test_no_orders_initially(self, client):
        """Test the order list starts empty."""
        response = client.get("/api/restock-orders")
        assert response.status_code == 200
        assert response.json() == []

    def test_create_order_from_recommendation(self, client):
        """Test placing an order with the recommended lines."""
        rec = client.get("/api/restock/recommendations?budget=3000").json()
        payload = {
            "budget": 3000,
            "items": [{"sku": line["sku"], "quantity": line["quantity"]} for line in rec["lines"]],
        }
        response = client.post("/api/restock-orders", json=payload)
        assert response.status_code == 201

        order = response.json()
        assert order["order_number"] == "RST-0001"
        assert order["status"] == "Submitted"
        assert abs(order["total_value"] - rec["total_cost"]) < 0.01
        assert len(order["items"]) == len(rec["lines"])
        assert "T" in order["submitted_date"]
        assert "T" in order["expected_delivery"]

    def test_lead_time_is_longest_line(self, client):
        """Test the order lead time is the slowest item's lead time."""
        forecasts = get_forecasts(client)
        skus = ["FLT-405", "CTL-330"]
        payload = {"budget": 100000, "items": [{"sku": s, "quantity": 1} for s in skus]}
        order = client.post("/api/restock-orders", json=payload).json()
        assert order["lead_time_days"] == max(forecasts[s]["lead_time_days"] for s in skus)

    def test_expected_delivery_matches_lead_time(self, client):
        """Test expected delivery = submitted date + lead time days."""
        from datetime import datetime

        payload = {"budget": 1000, "items": [{"sku": "GSK-203", "quantity": 10}]}
        order = client.post("/api/restock-orders", json=payload).json()
        submitted = datetime.fromisoformat(order["submitted_date"])
        expected = datetime.fromisoformat(order["expected_delivery"])
        assert (expected - submitted).days == order["lead_time_days"]

    def test_server_prices_order(self, client):
        """Test the server computes prices from forecast data, ignoring client values."""
        forecasts = get_forecasts(client)
        payload = {
            "budget": 10000,
            "items": [{"sku": "WDG-001", "quantity": 10, "unit_cost": 0.01}],
        }
        order = client.post("/api/restock-orders", json=payload).json()
        assert order["items"][0]["unit_cost"] == forecasts["WDG-001"]["unit_cost"]
        assert abs(order["total_value"] - 10 * forecasts["WDG-001"]["unit_cost"]) < 0.01

    def test_over_budget_rejected(self, client):
        """Test an order costing more than the budget is rejected."""
        payload = {"budget": 10, "items": [{"sku": "WDG-001", "quantity": 100}]}
        response = client.post("/api/restock-orders", json=payload)
        assert response.status_code == 400
        assert "exceeds budget" in response.json()["detail"]
        assert client.get("/api/restock-orders").json() == []

    def test_empty_order_rejected(self, client):
        """Test an order with no items is rejected."""
        response = client.post("/api/restock-orders", json={"budget": 100, "items": []})
        assert response.status_code == 400

    def test_unknown_sku_rejected(self, client):
        """Test an order with an unknown SKU is rejected."""
        payload = {"budget": 1000, "items": [{"sku": "NOPE-999", "quantity": 1}]}
        response = client.post("/api/restock-orders", json=payload)
        assert response.status_code == 400
        assert "Unknown SKU" in response.json()["detail"]

    @pytest.mark.parametrize("quantity", [0, -5])
    def test_non_positive_quantity_rejected(self, client, quantity):
        """Test zero or negative quantities are rejected."""
        payload = {"budget": 1000, "items": [{"sku": "GSK-203", "quantity": quantity}]}
        response = client.post("/api/restock-orders", json=payload)
        assert response.status_code == 400

    def test_orders_listed_newest_first(self, client):
        """Test submitted orders come back newest first with sequential numbers."""
        for sku in ["GSK-203", "FLT-405"]:
            client.post("/api/restock-orders", json={"budget": 1000, "items": [{"sku": sku, "quantity": 1}]})
        data = client.get("/api/restock-orders").json()
        assert [o["order_number"] for o in data] == ["RST-0002", "RST-0001"]
        assert data[0]["items"][0]["sku"] == "FLT-405"
