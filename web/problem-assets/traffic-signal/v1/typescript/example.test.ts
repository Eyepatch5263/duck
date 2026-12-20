import assert from "node:assert/strict";
import { TrafficSignalSystem } from "./trafficsignalsystem/TrafficSignalSystem.ts";

const app = new TrafficSignalSystem();
assert.equal(app.status(), "READY");
console.log("TrafficSignalSystem sample checks passed.");
