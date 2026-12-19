from abc import ABC, abstractmethod


class Rejected(Exception):
    """The first argument is the v1 error code."""


class Wallet(ABC):
    @abstractmethod
    def create(self, user: str) -> None: ...

    @abstractmethod
    def deposit(self, user: str, amount: int) -> None: ...

    @abstractmethod
    def withdraw(self, user: str, amount: int) -> None: ...

    @abstractmethod
    def transfer(self, source: str, target: str, amount: int) -> None: ...

    @abstractmethod
    def balance(self, user: str) -> int: ...

    @abstractmethod
    def history(self, user: str) -> list[int]: ...
