import assert from "node:assert/strict";
import { TaskManagementSystem } from "./taskmanagementsystem/TaskManagementSystem.ts";

const app = new TaskManagementSystem();
assert.equal(app.status(), "READY");
console.log("TaskManagementSystem sample checks passed.");
