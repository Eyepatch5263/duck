import { MAX_BALANCE, Rejected, Wallet } from "./wallet.mjs";

export class Solution extends Wallet {
  #accounts = new Map();

  #require(id) {
    const account = this.#accounts.get(id);
    if (!account) throw new Rejected("UNKNOWN");
    return account;
  }

  create(id) {
    if (this.#accounts.has(id)) throw new Rejected("DUPLICATE");
    this.#accounts.set(id, { balance: 0n, changes: [] });
  }

  deposit(id, rawAmount) {
    const amount = BigInt(rawAmount);
    if (amount <= 0n) throw new Rejected("INVALID_AMOUNT");
    const a = this.#require(id);
    if (a.balance > MAX_BALANCE - amount) throw new Rejected("OVERFLOW");
    a.balance += amount;
    a.changes.push(amount);
  }

  withdraw(id, rawAmount) {
    const amount = BigInt(rawAmount);
    if (amount <= 0n) throw new Rejected("INVALID_AMOUNT");
    const a = this.#require(id);
    if (a.balance < amount) throw new Rejected("OVERDRAFT");
    a.balance -= amount;
    a.changes.push(-amount);
  }

  transfer(from, to, rawAmount) {
    const amount = BigInt(rawAmount);
    this.withdraw(from, amount);
    this.deposit(to, amount);
  }

  balance(id) {
    return this.#require(id).balance;
  }

  history(id) {
    return [...this.#require(id).changes];
  }
}
