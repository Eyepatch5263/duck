import assert from "node:assert/strict";
import { ElevatorSystem } from "./elevatorsystem/ElevatorSystem.ts";

const app = new ElevatorSystem();
assert.equal(app.status(), "READY");
console.log("ElevatorSystem sample checks passed.");
