export class Rejected extends Error {
  constructor(code) {
    super(code);
    this.name = "Rejected";
    this.code = code;
  }
}

export const MAX_BALANCE = 9223372036854775807n;

export class Wallet {
  create(_id) {
    throw new Error("Not implemented");
  }
  deposit(_id, _amount) {
    throw new Error("Not implemented");
  }
  withdraw(_id, _amount) {
    throw new Error("Not implemented");
  }
  transfer(_from, _to, _amount) {
    throw new Error("Not implemented");
  }
  balance(_id) {
    throw new Error("Not implemented");
  }
  history(_id) {
    throw new Error("Not implemented");
  }
}
