from ridesharingservice.ride_sharing_service import RideSharingService


def test_sample_status() -> None:
    app = RideSharingService()
    assert app.status() == "READY"
