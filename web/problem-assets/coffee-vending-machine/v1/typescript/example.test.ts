import assert from "node:assert/strict";
import { CoffeeVendingMachine } from "./coffeevendingmachine/CoffeeVendingMachine.ts";

const app = new CoffeeVendingMachine();
assert.equal(app.status(), "READY");
console.log("CoffeeVendingMachine sample checks passed.");
