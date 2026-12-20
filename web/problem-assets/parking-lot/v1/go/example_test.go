package parkinglot_test

import (
	"testing"

	"duck/parkinglot/parkinglot"
)

func TestParkingLotSample(t *testing.T) {
	lot := parkinglot.NewParkingLot()
	if err := lot.AddFloor(1, 2, 3, 1); err != nil {
		t.Fatalf("AddFloor failed: %v", err)
	}
	avail, err := lot.Available(parkinglot.Car)
	if err != nil || avail != 3 {
		t.Fatalf("expected 3 available CAR spots, got %d (err=%v)", avail, err)
	}
	ticket, err := lot.Park("KA-01-HH-1234", parkinglot.Car)
	if err != nil || ticket == "" {
		t.Fatalf("Park failed: %v", err)
	}
	avail, _ = lot.Available(parkinglot.Car)
	if avail != 2 {
		t.Fatalf("expected 2 available CAR spots, got %d", avail)
	}
	ok, err := lot.Unpark(ticket)
	if err != nil || !ok {
		t.Fatalf("Unpark failed: ok=%v err=%v", ok, err)
	}
	avail, _ = lot.Available(parkinglot.Car)
	if avail != 3 {
		t.Fatalf("expected 3 available CAR spots after unpark, got %d", avail)
	}
}
