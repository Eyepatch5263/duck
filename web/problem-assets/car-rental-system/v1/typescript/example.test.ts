import assert from "node:assert/strict";
import { CarRentalSystem } from "./carrentalsystem/CarRentalSystem.ts";

const app = new CarRentalSystem();
assert.equal(app.status(), "READY");
console.log("CarRentalSystem sample checks passed.");
