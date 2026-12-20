import { MAX_BALANCE, Rejected, Wallet } from "./wallet.mjs";

export class Solution extends Wallet {
  #accounts = new Map();

  #require(id) {
    const account = this.#accounts.get(id);
    if (!account) throw new Rejected("UNKNOWN");
    return account;
  }

  #move(from, to, rawAmount) {
    const amount = BigInt(rawAmount);
    if (amount <= 0n) throw new Rejected("INVALID_AMOUNT");
    const a = from === null || from === "" ? null : this.#require(from);
    const b = to === null || to === "" ? null : this.#require(to);
    if (a === b) throw new Rejected("SAME_ACCOUNT");
    if (a && a.balance < amount) throw new Rejected("OVERDRAFT");
    if (b && b.balance > MAX_BALANCE - amount) throw new Rejected("OVERFLOW");
    if (a) {
      a.balance -= amount;
      a.changes.push(-amount);
    }
    if (b) {
      b.balance += amount;
      b.changes.push(amount);
    }
  }

  create(id) {
    if (this.#accounts.has(id)) throw new Rejected("DUPLICATE");
    this.#accounts.set(id, { balance: 0n, changes: [] });
  }

  deposit(id, amount) {
    this.#move(null, id, amount);
  }

  withdraw(id, amount) {
    this.#move(id, null, amount);
  }

  transfer(from, to, amount) {
    this.#move(from, to, amount);
  }

  balance(id) {
    return this.#require(id).balance;
  }

  history(id) {
    return [...this.#require(id).changes];
  }
}
