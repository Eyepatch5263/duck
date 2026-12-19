from alternate import Solution as Base
from wallet import Rejected


class Solution(Base):
    def transfer(self, source, target, amount):
        if source == target:
            raise Rejected("SAME_ACCOUNT")
        super().transfer(source, target, amount)
