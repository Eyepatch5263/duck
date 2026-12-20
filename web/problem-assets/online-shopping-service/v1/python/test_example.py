from onlineshoppingservice.online_shopping_service import OnlineShoppingService


def test_sample_status() -> None:
    app = OnlineShoppingService()
    assert app.status() == "READY"
