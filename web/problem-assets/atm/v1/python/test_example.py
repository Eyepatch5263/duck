from atm.atm import ATM


def test_sample_status() -> None:
    app = ATM()
    assert app.status() == "READY"
