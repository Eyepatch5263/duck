import assert from "node:assert/strict";
import { ATM } from "./atm/ATM.ts";

const app = new ATM();
assert.equal(app.status(), "READY");
console.log("ATM sample checks passed.");
