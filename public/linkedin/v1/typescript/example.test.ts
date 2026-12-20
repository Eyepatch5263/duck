import assert from "node:assert/strict";
import { Linkedin } from "./linkedin/Linkedin.ts";

const app = new Linkedin();
assert.equal(app.status(), "READY");
console.log("Linkedin sample checks passed.");
