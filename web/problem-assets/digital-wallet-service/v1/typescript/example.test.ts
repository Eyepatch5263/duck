import assert from "node:assert/strict";
import { DigitalWalletService } from "./digitalwalletservice/DigitalWalletService.ts";

const app = new DigitalWalletService();
assert.equal(app.status(), "READY");
console.log("DigitalWalletService sample checks passed.");
