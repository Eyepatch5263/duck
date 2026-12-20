from musicstreamingservice.music_streaming_service import MusicStreamingService


def test_sample_status() -> None:
    app = MusicStreamingService()
    assert app.status() == "READY"
