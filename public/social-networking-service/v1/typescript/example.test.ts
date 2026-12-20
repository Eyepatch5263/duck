import assert from "node:assert/strict";
import { SocialNetworkingService } from "./socialnetworkingservice/SocialNetworkingService.ts";

const app = new SocialNetworkingService();
assert.equal(app.status(), "READY");
console.log("SocialNetworkingService sample checks passed.");
