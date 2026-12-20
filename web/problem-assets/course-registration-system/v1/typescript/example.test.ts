import assert from "node:assert/strict";
import { CourseRegistrationSystem } from "./courseregistrationsystem/CourseRegistrationSystem.ts";

const app = new CourseRegistrationSystem();
assert.equal(app.status(), "READY");
console.log("CourseRegistrationSystem sample checks passed.");
