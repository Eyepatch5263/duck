from loggingframework.logging_framework import LoggingFramework


def test_sample_status() -> None:
    app = LoggingFramework()
    assert app.status() == "READY"
