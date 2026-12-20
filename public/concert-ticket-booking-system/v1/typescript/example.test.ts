import assert from "node:assert/strict";
import { ConcertTicketBookingSystem } from "./concertticketbookingsystem/ConcertTicketBookingSystem.ts";

const app = new ConcertTicketBookingSystem();
assert.equal(app.status(), "READY");
console.log("ConcertTicketBookingSystem sample checks passed.");
