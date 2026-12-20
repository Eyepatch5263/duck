from onlineauctionsystem.online_auction_system import OnlineAuctionSystem


def test_sample_status() -> None:
    app = OnlineAuctionSystem()
    assert app.status() == "READY"
