import assert from "node:assert/strict";
import { FoodDeliveryService } from "./fooddeliveryservice/FoodDeliveryService.ts";

const app = new FoodDeliveryService();
assert.equal(app.status(), "READY");
console.log("FoodDeliveryService sample checks passed.");
