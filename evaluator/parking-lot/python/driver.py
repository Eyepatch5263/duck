#!/usr/bin/env python3
from __future__ import annotations

from pathlib import Path
import random
import sys
import threading
import time
import xml.etree.ElementTree as ET

from parkinglot.parking_lot import ParkingLot, VehicleType

RESULTS: list[tuple[str, str, bool, float, str]] = []


def run_case(layer: str, name: str, fn) -> None:
    t0 = time.perf_counter()
    try:
        fn()
        RESULTS.append((layer, name, True, time.perf_counter() - t0, ""))
    except Exception as exc:
        RESULTS.append((layer, name, False, time.perf_counter() - t0, f"{type(exc).__name__}: {exc}"))


def test_setup_and_availability() -> None:
    lot = ParkingLot()
    lot.add_floor(1, 5, 10, 2)
    lot.add_floor(2, 3, 5, 1)
    assert lot.available(VehicleType.MOTORCYCLE) == 8
    assert lot.available(VehicleType.CAR) == 15
    assert lot.available(VehicleType.TRUCK) == 3


def test_multi_floor_allocation_and_release() -> None:
    lot = ParkingLot()
    lot.add_floor(1, 1, 2, 1)
    lot.add_floor(2, 1, 1, 0)
    t1 = lot.park("CAR-1", VehicleType.CAR)
    t2 = lot.park("CAR-2", VehicleType.CAR)
    t3 = lot.park("CAR-3", VehicleType.CAR)
    assert t1 and len({t1, t2, t3}) == 3
    assert lot.available(VehicleType.CAR) == 0
    assert lot.unpark(t2) is True
    assert lot.available(VehicleType.CAR) == 1


def test_duplicate_and_invalid_inputs() -> None:
    lot = ParkingLot()
    lot.add_floor(1, 2, 2, 2)
    lot.park("DUP-100", VehicleType.CAR)
    for bad in [("DUP-100", VehicleType.CAR), ("  ", VehicleType.CAR)]:
        raised = False
        try:
            lot.park(*bad)
        except Exception:
            raised = True
        assert raised
    rejected = False
    try:
        if not lot.unpark("UNKNOWN-999"):
            rejected = True
    except Exception:
        rejected = True
    assert rejected


def test_full_capacity_and_repark() -> None:
    lot = ParkingLot()
    lot.add_floor(1, 0, 0, 1)
    t1 = lot.park("TRK-1", VehicleType.TRUCK)
    overflow = False
    try:
        lot.park("TRK-2", VehicleType.TRUCK)
    except Exception:
        overflow = True
    assert overflow
    assert lot.unpark(t1) is True
    assert lot.available(VehicleType.TRUCK) == 1
    assert lot.park("TRK-1", VehicleType.TRUCK)


def test_property_invariants() -> None:
    rng = random.Random(42)
    lot = ParkingLot()
    lot.add_floor(1, 6, 9, 3)
    lot.add_floor(2, 6, 9, 3)
    cap = {VehicleType.MOTORCYCLE: 12, VehicleType.CAR: 18, VehicleType.TRUCK: 6}
    occ = {vt: 0 for vt in VehicleType}
    active_tickets: dict[str, VehicleType] = {}
    plate_to_ticket: dict[str, str] = {}
    types = list(VehicleType)

    for _ in range(500):
        do_park = not active_tickets or rng.random() < 0.6
        if do_park:
            vt = rng.choice(types)
            plate = f"P-{rng.randrange(45)}"
            should_fail = plate in plate_to_ticket or occ[vt] >= cap[vt]
            if should_fail:
                failed = False
                try:
                    lot.park(plate, vt)
                except Exception:
                    failed = True
                assert failed
            else:
                tk = lot.park(plate, vt)
                assert tk and tk not in active_tickets
                active_tickets[tk] = vt
                plate_to_ticket[plate] = tk
                occ[vt] += 1
        else:
            tk = rng.choice(list(active_tickets.keys()))
            vt = active_tickets.pop(tk)
            for p, t in list(plate_to_ticket.items()):
                if t == tk:
                    del plate_to_ticket[p]
            assert lot.unpark(tk) is True
            occ[vt] -= 1
        for vt in types:
            assert lot.available(vt) == cap[vt] - occ[vt]


def test_concurrency() -> None:
    lot = ParkingLot()
    lot.add_floor(1, 20, 50, 10)
    lot.add_floor(2, 20, 50, 10)
    lock = threading.Lock()
    issued: set[str] = set()
    errors: list[str] = []
    seq = 0

    def worker(tid: int) -> None:
        nonlocal seq
        local: list[str] = []
        try:
            for i in range(200):
                with lock:
                    seq += 1
                    n = seq
                plate = f"T{tid}-{n}"
                try:
                    tk = lot.park(plate, VehicleType.CAR)
                    with lock:
                        if tk in issued:
                            errors.append(f"Duplicate ticket {tk}")
                        issued.add(tk)
                    local.append(tk)
                except Exception:
                    pass
                if local and i % 2 == 0:
                    tk = local.pop()
                    lot.unpark(tk)
                    with lock:
                        issued.discard(tk)
            for tk in local:
                lot.unpark(tk)
                with lock:
                    issued.discard(tk)
        except Exception as exc:
            errors.append(str(exc))

    threads = [threading.Thread(target=worker, args=(t,)) for t in range(8)]
    for th in threads:
        th.start()
    for th in threads:
        th.join(timeout=15)
    assert not errors, errors[0]
    assert lot.available(VehicleType.CAR) == 100


def test_complexity_scale() -> None:
    lot = ParkingLot()
    for f in range(1, 11):
        lot.add_floor(f, 500, 500, 500)
    t0 = time.perf_counter()
    tickets = [lot.park(f"SCALE-{i}", VehicleType.CAR) for i in range(5000)]
    for tk in tickets:
        lot.unpark(tk)
    for _ in range(5000):
        lot.available(VehicleType.CAR)
    ms = (time.perf_counter() - t0) * 1000
    assert ms <= 2500, f"15k ops took {ms:.1f}ms (budget 2500ms)"
    assert lot.available(VehicleType.CAR) == 5000


def test_architecture() -> None:
    for m in ("add_floor", "park", "unpark", "available"):
        assert callable(getattr(ParkingLot, m, None)), f"Missing method {m}"
    assert len(list(VehicleType)) >= 3


def main() -> None:
    out = Path(sys.argv[1] if len(sys.argv) > 1 else "results.xml")
    run_case("functional", "setup_and_availability", test_setup_and_availability)
    run_case("functional", "multi_floor_allocation_and_release", test_multi_floor_allocation_and_release)
    run_case("functional", "duplicate_and_invalid_inputs", test_duplicate_and_invalid_inputs)
    run_case("functional", "full_capacity_and_repark", test_full_capacity_and_repark)
    run_case("property", "invariant_replay_500_steps", test_property_invariants)
    run_case("concurrency", "parallel_8_threads_1600_ops", test_concurrency)
    run_case("complexity", "scale_15k_ops_under_2500ms", test_complexity_scale)
    run_case("architecture", "oop_contract_and_enum", test_architecture)

    suite = ET.Element("testsuite", name="parking-lot", tests=str(len(RESULTS)), failures=str(sum(1 for r in RESULTS if not r[2])))
    for layer, name, ok, sec, msg in RESULTS:
        tc = ET.SubElement(suite, "testcase", classname=layer, name=name, time=f"{sec:.4f}")
        if not ok:
            ET.SubElement(tc, "failure", message=msg)
    out.write_text(ET.tostring(suite, encoding="unicode"), encoding="utf-8")


if __name__ == "__main__":
    main()
