from pubsubsystem.pub_sub_system import PubSubSystem


def test_sample_status() -> None:
    app = PubSubSystem()
    assert app.status() == "READY"
