import assert from "node:assert/strict";
import { RestaurantManagementSystem } from "./restaurantmanagementsystem/RestaurantManagementSystem.ts";

const app = new RestaurantManagementSystem();
assert.equal(app.status(), "READY");
console.log("RestaurantManagementSystem sample checks passed.");
