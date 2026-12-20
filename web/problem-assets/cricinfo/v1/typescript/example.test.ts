import assert from "node:assert/strict";
import { Cricinfo } from "./cricinfo/Cricinfo.ts";

const app = new Cricinfo();
assert.equal(app.status(), "READY");
console.log("Cricinfo sample checks passed.");
