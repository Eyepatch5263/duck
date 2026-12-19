from solution import Solution


def test_example():
    w = Solution()
    w.create("A")
    w.deposit("A", 10)
    w.withdraw("A", 3)
    assert w.balance("A") == 7
    assert w.history("A") == [10, -3]
