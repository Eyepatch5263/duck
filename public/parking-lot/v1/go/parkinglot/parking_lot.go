package parkinglot

import "errors"

type VehicleType string

const (
	Motorcycle VehicleType = "MOTORCYCLE"
	Car        VehicleType = "CAR"
	Truck      VehicleType = "TRUCK"
)

type ParkingLot struct{}

func NewParkingLot() *ParkingLot {
	return &ParkingLot{}
}

func (p *ParkingLot) AddFloor(floorNumber, motorcycleSpots, carSpots, truckSpots int) error {
	return errors.New("implement AddFloor")
}

func (p *ParkingLot) Park(licensePlate string, vehicleType VehicleType) (string, error) {
	return "", errors.New("implement Park")
}

func (p *ParkingLot) Unpark(ticketID string) (bool, error) {
	return false, errors.New("implement Unpark")
}

func (p *ParkingLot) Available(vehicleType VehicleType) (int, error) {
	return 0, errors.New("implement Available")
}
