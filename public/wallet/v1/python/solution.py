from wallet import Wallet


class Solution(Wallet):
    def create(self, user: str) -> None:
        raise NotImplementedError


    def deposit(self, user: str, amount: int) -> None:
        raise NotImplementedError


    def withdraw(self, user: str, amount: int) -> None:
        raise NotImplementedError


    def transfer(self, source: str, target: str, amount: int) -> None:
        raise NotImplementedError


    def balance(self, user: str) -> int:
        raise NotImplementedError


    def history(self, user: str) -> list[int]:
        raise NotImplementedError

