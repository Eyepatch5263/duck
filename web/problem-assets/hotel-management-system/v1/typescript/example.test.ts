import assert from "node:assert/strict";
import { HotelManagementSystem } from "./hotelmanagementsystem/HotelManagementSystem.ts";

const app = new HotelManagementSystem();
assert.equal(app.status(), "READY");
console.log("HotelManagementSystem sample checks passed.");
