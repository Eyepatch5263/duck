import assert from "node:assert/strict";
import { PubSubSystem } from "./pubsubsystem/PubSubSystem.ts";

const app = new PubSubSystem();
assert.equal(app.status(), "READY");
console.log("PubSubSystem sample checks passed.");
