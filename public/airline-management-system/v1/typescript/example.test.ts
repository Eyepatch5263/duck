import assert from "node:assert/strict";
import { AirlineManagementSystem } from "./airlinemanagementsystem/AirlineManagementSystem.ts";

const app = new AirlineManagementSystem();
assert.equal(app.status(), "READY");
console.log("AirlineManagementSystem sample checks passed.");
