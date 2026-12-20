import assert from "node:assert/strict";
import { LoggingFramework } from "./loggingframework/LoggingFramework.ts";

const app = new LoggingFramework();
assert.equal(app.status(), "READY");
console.log("LoggingFramework sample checks passed.");
