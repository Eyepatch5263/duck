from lrucache.lru_cache import LRUCache


def test_sample_status() -> None:
    app = LRUCache()
    assert app.status() == "READY"
