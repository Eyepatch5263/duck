from stackoverflow.stack_overflow import StackOverflow


def test_sample_status() -> None:
    app = StackOverflow()
    assert app.status() == "READY"
