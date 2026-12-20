import assert from "node:assert/strict";
import { OnlineAuctionSystem } from "./onlineauctionsystem/OnlineAuctionSystem.ts";

const app = new OnlineAuctionSystem();
assert.equal(app.status(), "READY");
console.log("OnlineAuctionSystem sample checks passed.");
