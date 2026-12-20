from coffeevendingmachine.coffee_vending_machine import CoffeeVendingMachine


def test_sample_status() -> None:
    app = CoffeeVendingMachine()
    assert app.status() == "READY"
