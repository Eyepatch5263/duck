from linkedin.linkedin import Linkedin


def test_sample_status() -> None:
    app = Linkedin()
    assert app.status() == "READY"
