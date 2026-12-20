import assert from "node:assert/strict";
import { MovieTicketBookingSystem } from "./movieticketbookingsystem/MovieTicketBookingSystem.ts";

const app = new MovieTicketBookingSystem();
assert.equal(app.status(), "READY");
console.log("MovieTicketBookingSystem sample checks passed.");
