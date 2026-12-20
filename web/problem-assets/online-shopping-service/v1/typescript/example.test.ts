import assert from "node:assert/strict";
import { OnlineShoppingService } from "./onlineshoppingservice/OnlineShoppingService.ts";

const app = new OnlineShoppingService();
assert.equal(app.status(), "READY");
console.log("OnlineShoppingService sample checks passed.");
