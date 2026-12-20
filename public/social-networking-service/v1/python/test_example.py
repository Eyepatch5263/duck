from socialnetworkingservice.social_networking_service import SocialNetworkingService


def test_sample_status() -> None:
    app = SocialNetworkingService()
    assert app.status() == "READY"
