import assert from "node:assert/strict";
import { OnlineStockBrokerageSystem } from "./onlinestockbrokeragesystem/OnlineStockBrokerageSystem.ts";

const app = new OnlineStockBrokerageSystem();
assert.equal(app.status(), "READY");
console.log("OnlineStockBrokerageSystem sample checks passed.");
