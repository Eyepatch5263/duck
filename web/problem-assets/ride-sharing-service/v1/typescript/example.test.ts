import assert from "node:assert/strict";
import { RideSharingService } from "./ridesharingservice/RideSharingService.ts";

const app = new RideSharingService();
assert.equal(app.status(), "READY");
console.log("RideSharingService sample checks passed.");
