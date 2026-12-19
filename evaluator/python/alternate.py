"""Separate account objects with running totals and preflight checks."""
from dataclasses import dataclass, field
from wallet import Wallet, Rejected


@dataclass
class Account:
    value: int = 0
    log: list = field(default_factory=list)

    def apply(self, delta):
        self.value += delta
        self.log.append(delta)


class Solution(Wallet):
    def __init__(self):
        self.accounts = {}

    def create(self, key):
        if key in self.accounts:
            raise Rejected("DUPLICATE")
        self.accounts[key] = Account()

    def account(self, key, amount=1):
        if amount < 1:
            raise Rejected("INVALID_AMOUNT")
        if key not in self.accounts:
            raise Rejected("UNKNOWN")
        return self.accounts[key]

    def balance(self, key):
        return self.account(key).value

    def history(self, key):
        return self.account(key).log[:]

    def deposit(self, key, amount):
        receiver = self.account(key, amount)
        if receiver.value > 9223372036854775807 - amount:
            raise Rejected("OVERFLOW")
        receiver.apply(amount)

    def withdraw(self, key, amount):
        sender = self.account(key, amount)
        if sender.value < amount:
            raise Rejected("OVERDRAFT")
        sender.apply(-amount)

    def transfer(self, source, target, amount):
        sender = self.account(source, amount)
        receiver = self.account(target)
        if sender is receiver:
            raise Rejected("SAME_ACCOUNT")
        if sender.value < amount:
            raise Rejected("OVERDRAFT")
        self.deposit(target, amount)
        sender.apply(-amount)
