from alternate import Solution as Base


class Solution(Base):
    def history(self, key):
        return super().history(key)[::-1]
