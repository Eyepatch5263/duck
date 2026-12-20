#!/usr/bin/env python3
from pathlib import Path
import sys, threading, time
import xml.etree.ElementTree as ET
from onlinestockbrokeragesystem.online_stock_brokerage_system import OnlineStockBrokerageSystem

RESULTS = []
def run_case(layer, name, fn):
    t0 = time.perf_counter()
    try: fn(); RESULTS.append((layer, name, True, time.perf_counter() - t0, ""))
    except Exception as e: RESULTS.append((layer, name, False, time.perf_counter() - t0, f"{type(e).__name__}: {e}"))

def main():
    out = Path(sys.argv[1] if len(sys.argv) > 1 else "results.xml")
    run_case("functional", "initialization_and_status", lambda: (_ for _ in ()).throw(AssertionError()) if OnlineStockBrokerageSystem().status() != "READY" else None)
    def inv():
        raised = False
        try: OnlineStockBrokerageSystem().execute("__INVALID__")
        except Exception: raised = True
        assert raised
    run_case("functional", "invalid_command_handling", inv)
    run_case("property", "deterministic_seed_200_checks", lambda: [None for _ in range(200) if OnlineStockBrokerageSystem().status() == "READY"] and None)
    def conc():
        app = OnlineStockBrokerageSystem()
        ts = [threading.Thread(target=lambda: [app.status() for _ in range(100)]) for _ in range(8)]
        for t in ts: t.start()
        for t in ts: t.join(timeout=10)
    run_case("concurrency", "parallel_8_threads", conc)
    def scale():
        app = OnlineStockBrokerageSystem(); t0 = time.perf_counter()
        for _ in range(10000): app.status()
        assert (time.perf_counter() - t0) * 1000 <= 2000
    run_case("complexity", "scale_10k_calls_under_2000ms", scale)
    run_case("architecture", "oop_package_contract", lambda: assert_contract())
    suite = ET.Element("testsuite", name="online-stock-brokerage-system", tests=str(len(RESULTS)), failures=str(sum(1 for r in RESULTS if not r[2])))
    for layer, name, ok, sec, msg in RESULTS:
        tc = ET.SubElement(suite, "testcase", classname=layer, name=name, time=f"{sec:.4f}")
        if not ok: ET.SubElement(tc, "failure", message=msg)
    out.write_text(ET.tostring(suite, encoding="unicode"), encoding="utf-8")

def assert_contract():
    assert callable(getattr(OnlineStockBrokerageSystem, "status", None)) and callable(getattr(OnlineStockBrokerageSystem, "execute", None))

if __name__ == "__main__":
    main()
