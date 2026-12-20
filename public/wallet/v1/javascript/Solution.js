import { MAX_BALANCE, Rejected, Wallet } from "./wallet.mjs";

export class Solution extends Wallet {
  create(id) {
    throw new Error("Not implemented");
  }

  deposit(id, amount) {
    throw new Error("Not implemented");
  }

  withdraw(id, amount) {
    throw new Error("Not implemented");
  }

  transfer(from, to, amount) {
    throw new Error("Not implemented");
  }

  balance(id) {
    throw new Error("Not implemented");
  }

  history(id) {
    throw new Error("Not implemented");
  }
}
