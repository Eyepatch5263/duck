import assert from "node:assert/strict";
import { MusicStreamingService } from "./musicstreamingservice/MusicStreamingService.ts";

const app = new MusicStreamingService();
assert.equal(app.status(), "READY");
console.log("MusicStreamingService sample checks passed.");
