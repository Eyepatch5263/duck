import assert from "node:assert/strict";
import { ParkingLot, VehicleType } from "./parkinglot/ParkingLot.ts";

const lot = new ParkingLot();
lot.addFloor(1, 2, 3, 1);
assert.equal(lot.available(VehicleType.CAR), 3);
const ticket = lot.park("KA-01-HH-1234", VehicleType.CAR);
assert.ok(ticket.length > 0);
assert.equal(lot.available(VehicleType.CAR), 2);
assert.equal(lot.unpark(ticket), true);
assert.equal(lot.available(VehicleType.CAR), 3);
console.log("Parking Lot sample checks passed.");
