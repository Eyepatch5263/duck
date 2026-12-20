package parkinglot_test

import (
	"encoding/xml"
	"fmt"
	"math/rand"
	"os"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"duck/parkinglot/parkinglot"
)

type junitFailure struct {
	Message string `xml:"message,attr"`
}
type junitCase struct {
	Classname string        `xml:"classname,attr"`
	Name      string        `xml:"name,attr"`
	Time      string        `xml:"time,attr"`
	Failure   *junitFailure `xml:"failure,omitempty"`
}
type junitSuite struct {
	XMLName  xml.Name    `xml:"testsuite"`
	Name     string      `xml:"name,attr"`
	Tests    int         `xml:"tests,attr"`
	Failures int         `xml:"failures,attr"`
	Cases    []junitCase `xml:"testcase"`
}

func runCase(results *[]junitCase, layer, name string, fn func() error) {
	t0 := time.Now()
	err := fn()
	sec := fmt.Sprintf("%.4f", time.Since(t0).Seconds())
	if err != nil {
		*results = append(*results, junitCase{Classname: layer, Name: name, Time: sec, Failure: &junitFailure{Message: err.Error()}})
	} else {
		*results = append(*results, junitCase{Classname: layer, Name: name, Time: sec})
	}
}

func TestDeterministicParkingLot(t *testing.T) {
	var results []junitCase

	runCase(&results, "functional", "setup_and_availability", func() error {
		lot := parkinglot.NewParkingLot()
		if err := lot.AddFloor(1, 5, 10, 2); err != nil { return err }
		if err := lot.AddFloor(2, 3, 5, 1); err != nil { return err }
		if a, _ := lot.Available(parkinglot.Motorcycle); a != 8 { return fmt.Errorf("expected 8 motorcycles, got %d", a) }
		if a, _ := lot.Available(parkinglot.Car); a != 15 { return fmt.Errorf("expected 15 cars, got %d", a) }
		if a, _ := lot.Available(parkinglot.Truck); a != 3 { return fmt.Errorf("expected 3 trucks, got %d", a) }
		return nil
	})

	runCase(&results, "functional", "multi_floor_allocation_and_release", func() error {
		lot := parkinglot.NewParkingLot()
		_ = lot.AddFloor(1, 1, 2, 1)
		_ = lot.AddFloor(2, 1, 1, 0)
		t1, e1 := lot.Park("CAR-1", parkinglot.Car)
		t2, e2 := lot.Park("CAR-2", parkinglot.Car)
		t3, e3 := lot.Park("CAR-3", parkinglot.Car)
		if e1 != nil || e2 != nil || e3 != nil || t1 == "" || t1 == t2 || t2 == t3 {
			return fmt.Errorf("expected 3 unique tickets")
		}
		if a, _ := lot.Available(parkinglot.Car); a != 0 { return fmt.Errorf("expected 0 cars, got %d", a) }
		if ok, err := lot.Unpark(t2); err != nil || !ok { return fmt.Errorf("unpark failed") }
		if a, _ := lot.Available(parkinglot.Car); a != 1 { return fmt.Errorf("expected 1 car, got %d", a) }
		return nil
	})

	runCase(&results, "functional", "duplicate_and_invalid_inputs", func() error {
		lot := parkinglot.NewParkingLot()
		_ = lot.AddFloor(1, 2, 2, 2)
		if _, err := lot.Park("DUP-100", parkinglot.Car); err != nil { return err }
		if _, err := lot.Park("DUP-100", parkinglot.Car); err == nil { return fmt.Errorf("duplicate plate should fail") }
		if _, err := lot.Park("", parkinglot.Car); err == nil { return fmt.Errorf("empty plate should fail") }
		if ok, err := lot.Unpark("UNKNOWN-999"); err == nil && ok { return fmt.Errorf("unknown ticket should fail") }
		return nil
	})

	runCase(&results, "functional", "full_capacity_and_repark", func() error {
		lot := parkinglot.NewParkingLot()
		_ = lot.AddFloor(1, 0, 0, 1)
		t1, err := lot.Park("TRK-1", parkinglot.Truck)
		if err != nil { return err }
		if _, err := lot.Park("TRK-2", parkinglot.Truck); err == nil { return fmt.Errorf("overflow should fail") }
		if ok, err := lot.Unpark(t1); err != nil || !ok { return fmt.Errorf("unpark failed") }
		if _, err := lot.Park("TRK-1", parkinglot.Truck); err != nil { return err }
		return nil
	})

	runCase(&results, "property", "invariant_replay_500_steps", func() error {
		rng := rand.New(rand.NewSource(42))
		lot := parkinglot.NewParkingLot()
		_ = lot.AddFloor(1, 6, 9, 3)
		_ = lot.AddFloor(2, 6, 9, 3)
		capMap := map[parkinglot.VehicleType]int{parkinglot.Motorcycle: 12, parkinglot.Car: 18, parkinglot.Truck: 6}
		occ := map[parkinglot.VehicleType]int{}
		active := map[string]parkinglot.VehicleType{}
		plates := map[string]string{}
		types := []parkinglot.VehicleType{parkinglot.Motorcycle, parkinglot.Car, parkinglot.Truck}

		for step := 0; step < 500; step++ {
			if len(active) == 0 || rng.Intn(10) < 6 {
				vt := types[rng.Intn(3)]
				plate := fmt.Sprintf("P-%d", rng.Intn(45))
				_, used := plates[plate]
				shouldFail := used || occ[vt] >= capMap[vt]
				tk, err := lot.Park(plate, vt)
				if shouldFail {
					if err == nil { return fmt.Errorf("step %d: expected park to fail", step) }
				} else {
					if err != nil || tk == "" { return fmt.Errorf("step %d: park failed: %v", step, err) }
					active[tk] = vt
					plates[plate] = tk
					occ[vt]++
				}
			} else {
				keys := make([]string, 0, len(active))
				for k := range active { keys = append(keys, k) }
				tk := keys[rng.Intn(len(keys))]
				vt := active[tk]
				delete(active, tk)
				for p, t := range plates { if t == tk { delete(plates, p) } }
				if ok, err := lot.Unpark(tk); err != nil || !ok { return fmt.Errorf("step %d: unpark failed", step) }
				occ[vt]--
			}
			for _, vt := range types {
				a, err := lot.Available(vt)
				if err != nil || a != capMap[vt]-occ[vt] { return fmt.Errorf("invariant failed for %s", vt) }
			}
		}
		return nil
	})

	runCase(&results, "concurrency", "parallel_8_goroutines_1600_ops", func() error {
		lot := parkinglot.NewParkingLot()
		_ = lot.AddFloor(1, 20, 50, 10)
		_ = lot.AddFloor(2, 20, 50, 10)
		var wg sync.WaitGroup
		var mu sync.Mutex
		issued := map[string]bool{}
		var seq atomic.Int64
		var errMsg string

		for g := 0; g < 8; g++ {
			wg.Add(1)
			go func(gid int) {
				defer wg.Done()
				var local []string
				for i := 0; i < 200; i++ {
					plate := fmt.Sprintf("T%d-%d", gid, seq.Add(1))
					if tk, err := lot.Park(plate, parkinglot.Car); err == nil {
						mu.Lock()
						if issued[tk] { errMsg = "duplicate ticket: " + tk }
						issued[tk] = true
						mu.Unlock()
						local = append(local, tk)
					}
					if len(local) > 0 && i%2 == 0 {
						tk := local[len(local)-1]
						local = local[:len(local)-1]
						_, _ = lot.Unpark(tk)
						mu.Lock()
						delete(issued, tk)
						mu.Unlock()
					}
				}
				for _, tk := range local {
					_, _ = lot.Unpark(tk)
				}
			}(g)
		}
		wg.Wait()
		if errMsg != "" { return fmt.Errorf(errMsg) }
		if a, _ := lot.Available(parkinglot.Car); a != 100 { return fmt.Errorf("expected 100 cars, got %d", a) }
		return nil
	})

	runCase(&results, "complexity", "scale_15k_ops_under_2500ms", func() error {
		lot := parkinglot.NewParkingLot()
		for f := 1; f <= 10; f++ { _ = lot.AddFloor(f, 500, 500, 500) }
		tickets := make([]string, 0, 5000)
		t0 := time.Now()
		for i := 0; i < 5000; i++ {
			tk, err := lot.Park(fmt.Sprintf("SCALE-%d", i), parkinglot.Car)
			if err != nil { return err }
			tickets = append(tickets, tk)
		}
		for _, tk := range tickets { _, _ = lot.Unpark(tk) }
		for i := 0; i < 5000; i++ { _, _ = lot.Available(parkinglot.Car) }
		if ms := time.Since(t0).Milliseconds(); ms > 2500 { return fmt.Errorf("15k ops took %dms", ms) }
		return nil
	})

	runCase(&results, "architecture", "oop_contract_and_types", func() error {
		if parkinglot.Motorcycle == "" || parkinglot.Car == "" || parkinglot.Truck == "" {
			return fmt.Errorf("missing VehicleType constants")
		}
		return nil
	})

	fails := 0
	for _, r := range results { if r.Failure != nil { fails++ } }
	suite := junitSuite{Name: "parking-lot", Tests: len(results), Failures: fails, Cases: results}
	raw, _ := xml.MarshalIndent(suite, "", "  ")
	_ = os.WriteFile("results.xml", append([]byte(xml.Header), raw...), 0o644)
}
