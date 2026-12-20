import assert from "node:assert/strict";
import { VendingMachine } from "./vendingmachine/VendingMachine.ts";

const app = new VendingMachine();
assert.equal(app.status(), "READY");
console.log("VendingMachine sample checks passed.");
