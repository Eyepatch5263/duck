import assert from "node:assert/strict";
import { LRUCache } from "./lrucache/LRUCache.ts";

const app = new LRUCache();
assert.equal(app.status(), "READY");
console.log("LRUCache sample checks passed.");
