from digitalwalletservice.digital_wallet_service import DigitalWalletService


def test_sample_status() -> None:
    app = DigitalWalletService()
    assert app.status() == "READY"
