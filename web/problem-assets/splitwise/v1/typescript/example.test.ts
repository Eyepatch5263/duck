import assert from "node:assert/strict";
import { Splitwise } from "./splitwise/Splitwise.ts";

const app = new Splitwise();
assert.equal(app.status(), "READY");
console.log("Splitwise sample checks passed.");
