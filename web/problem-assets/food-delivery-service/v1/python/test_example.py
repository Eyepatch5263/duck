from fooddeliveryservice.food_delivery_service import FoodDeliveryService


def test_sample_status() -> None:
    app = FoodDeliveryService()
    assert app.status() == "READY"
