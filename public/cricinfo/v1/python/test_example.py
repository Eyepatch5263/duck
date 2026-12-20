from cricinfo.cricinfo import Cricinfo


def test_sample_status() -> None:
    app = Cricinfo()
    assert app.status() == "READY"
