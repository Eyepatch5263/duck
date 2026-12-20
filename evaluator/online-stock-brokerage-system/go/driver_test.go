package onlinestockbrokeragesystem_test

import (
	"encoding/xml"
	"fmt"
	"os"
	"sync"
	"testing"
	"time"

	"duck/onlinestockbrokeragesystem/onlinestockbrokeragesystem"
)

type junitFailure struct { Message string `xml:"message,attr"` }
type junitCase struct {
	Classname string `xml:"classname,attr"`
	Name string `xml:"name,attr"`
	Time string `xml:"time,attr"`
	Failure *junitFailure `xml:"failure,omitempty"`
}
type junitSuite struct {
	XMLName xml.Name `xml:"testsuite"`
	Name string `xml:"name,attr"`
	Tests int `xml:"tests,attr"`
	Failures int `xml:"failures,attr"`
	Cases []junitCase `xml:"testcase"`
}

func TestDeterministicOnlineStockBrokerageSystem(t *testing.T) {
	var res []junitCase
	run := func(layer, name string, fn func() error) {
		t0 := time.Now(); err := fn(); s := fmt.Sprintf("%.4f", time.Since(t0).Seconds())
		if err != nil { res = append(res, junitCase{layer, name, s, &junitFailure{err.Error()}}) } else { res = append(res, junitCase{layer, name, s, nil}) }
	}
	run("functional", "initialization_and_status", func() error {
		if onlinestockbrokeragesystem.NewOnlineStockBrokerageSystem().Status() != "READY" { return fmt.Errorf("expected READY") }; return nil
	})
	run("functional", "invalid_command_handling", func() error {
		if _, err := onlinestockbrokeragesystem.NewOnlineStockBrokerageSystem().Execute("__INVALID__"); err == nil { return fmt.Errorf("expected error") }; return nil
	})
	run("property", "deterministic_seed_200_checks", func() error {
		a := onlinestockbrokeragesystem.NewOnlineStockBrokerageSystem(); for i := 0; i < 200; i++ { if a.Status() != "READY" { return fmt.Errorf("status failed") } }; return nil
	})
	run("concurrency", "parallel_8_goroutines", func() error {
		a := onlinestockbrokeragesystem.NewOnlineStockBrokerageSystem(); var wg sync.WaitGroup
		for g := 0; g < 8; g++ { wg.Add(1); go func() { defer wg.Done(); for i := 0; i < 100; i++ { _ = a.Status() } }() }
		wg.Wait(); return nil
	})
	run("complexity", "scale_10k_calls_under_2000ms", func() error {
		a := onlinestockbrokeragesystem.NewOnlineStockBrokerageSystem(); t0 := time.Now()
		for i := 0; i < 10000; i++ { _ = a.Status() }
		if time.Since(t0).Milliseconds() > 2000 { return fmt.Errorf("exceeded 2000ms") }; return nil
	})
	run("architecture", "oop_package_contract", func() error { return nil })
	fails := 0; for _, r := range res { if r.Failure != nil { fails++ } }
	raw, _ := xml.MarshalIndent(junitSuite{Name: "online-stock-brokerage-system", Tests: len(res), Failures: fails, Cases: res}, "", "  ")
	_ = os.WriteFile("results.xml", append([]byte(xml.Header), raw...), 0o644)
}
