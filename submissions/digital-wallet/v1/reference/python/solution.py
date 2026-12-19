from wallet import Wallet, Rejected


class Solution(Wallet):
    def __init__(self):
        self.entries = {}

    def create(self, user):
        if user in self.entries:
            raise Rejected("DUPLICATE")
        self.entries[user] = []

    def history(self, user):
        if user not in self.entries:
            raise Rejected("UNKNOWN")
        return self.entries[user].copy()

    def balance(self, user):
        return sum(self.history(user))

    def deposit(self, user, amount):
        self._move(None, user, amount)

    def withdraw(self, user, amount):
        self._move(user, None, amount)

    def transfer(self, source, target, amount):
        self._move(source, target, amount)

    def _move(self, source, target, amount):
        if amount <= 0:
            raise Rejected("INVALID_AMOUNT")
        debit = self.balance(source) if source else 0
        credit = self.balance(target) if target else 0
        if source == target:
            raise Rejected("SAME_ACCOUNT")
        if source and debit < amount:
            raise Rejected("OVERDRAFT")
        if credit + amount > 2**63 - 1:
            raise Rejected("OVERFLOW")
        if source:
            self.entries[source].append(-amount)
        if target:
            self.entries[target].append(amount)
