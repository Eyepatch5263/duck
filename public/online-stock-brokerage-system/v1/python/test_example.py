from onlinestockbrokeragesystem.online_stock_brokerage_system import OnlineStockBrokerageSystem


def test_sample_status() -> None:
    app = OnlineStockBrokerageSystem()
    assert app.status() == "READY"
