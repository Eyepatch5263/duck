import assert from "node:assert/strict";
import { StackOverflow } from "./stackoverflow/StackOverflow.ts";

const app = new StackOverflow();
assert.equal(app.status(), "READY");
console.log("StackOverflow sample checks passed.");
