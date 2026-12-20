import assert from "node:assert/strict";
import { LibraryManagementSystem } from "./librarymanagementsystem/LibraryManagementSystem.ts";

const app = new LibraryManagementSystem();
assert.equal(app.status(), "READY");
console.log("LibraryManagementSystem sample checks passed.");
