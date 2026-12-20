from splitwise.splitwise import Splitwise


def test_sample_status() -> None:
    app = Splitwise()
    assert app.status() == "READY"
