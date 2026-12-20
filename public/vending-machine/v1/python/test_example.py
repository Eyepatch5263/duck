from vendingmachine.vending_machine import VendingMachine


def test_sample_status() -> None:
    app = VendingMachine()
    assert app.status() == "READY"
