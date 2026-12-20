import java.io.IOException;
import java.lang.reflect.Method;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;
import parkinglot.ParkingLot;
import parkinglot.entities.ParkingFloor;
import parkinglot.entities.ParkingSpot;
import parkinglot.entities.ParkingTicket;
import parkinglot.strategy.fee.FlatRateFeeStrategy;
import parkinglot.strategy.fee.VehicleBasedFeeStrategy;
import parkinglot.strategy.parking.BestFitStrategy;
import parkinglot.strategy.parking.NearestFirstStrategy;
import parkinglot.vehicle.*;

/**
 * Multi-layer deterministic evaluator for Parking Lot (Java) matching solutions/java/src/parkinglot.
 * Emits standard JUnit XML to results.xml across 5 layers:
 *   functional, property, concurrency, complexity, architecture.
 */
public class ParkingLotDriver {
  @FunctionalInterface
  interface ThrowingRunnable {
    void run() throws Exception;
  }

  record CaseResult(String layer, String name, boolean passed, double seconds, String message) {}

  private static final List<CaseResult> RESULTS = new ArrayList<>();

  private static void runCase(String layer, String name, ThrowingRunnable body) {
    long t0 = System.nanoTime();
    try {
      body.run();
      RESULTS.add(new CaseResult(layer, name, true, (System.nanoTime() - t0) / 1e9, ""));
    } catch (Throwable t) {
      String msg = t.getClass().getSimpleName() + (t.getMessage() != null ? ": " + t.getMessage() : "");
      RESULTS.add(new CaseResult(layer, name, false, (System.nanoTime() - t0) / 1e9, msg));
    }
  }

  private static void assertTrue(boolean cond, String msg) {
    if (!cond) throw new AssertionError(msg);
  }

  private static int floorSeq = 100;

  private static ParkingFloor makeFloor(int small, int medium, int large) {
    int fnum = floorSeq++;
    ParkingFloor f = new ParkingFloor(fnum);
    for (int i = 1; i <= small; i++) f.addSpot(new ParkingSpot("F" + fnum + "-S" + i, VehicleSize.SMALL));
    for (int i = 1; i <= medium; i++) f.addSpot(new ParkingSpot("F" + fnum + "-M" + i, VehicleSize.MEDIUM));
    for (int i = 1; i <= large; i++) f.addSpot(new ParkingSpot("F" + fnum + "-L" + i, VehicleSize.LARGE));
    return f;
  }

  private static void testSetupAndParking() {
    ParkingLot lot = ParkingLot.getInstance();
    lot.setFeeStrategy(new VehicleBasedFeeStrategy());
    lot.setParkingStrategy(new BestFitStrategy());
    lot.addFloor(makeFloor(1, 2, 1));

    Optional<ParkingTicket> bikeT = lot.parkVehicle(new Bike("PL-B1"));
    Optional<ParkingTicket> carT = lot.parkVehicle(new Car("PL-C1"));
    Optional<ParkingTicket> truckT = lot.parkVehicle(new Truck("PL-T1"));

    assertTrue(bikeT.isPresent(), "Bike should park");
    assertTrue(carT.isPresent(), "Car should park");
    assertTrue(truckT.isPresent(), "Truck should park");

    assertTrue(lot.unparkVehicle("PL-B1").isPresent(), "Bike should unpark");
    assertTrue(lot.unparkVehicle("PL-C1").isPresent(), "Car should unpark");
    assertTrue(lot.unparkVehicle("PL-T1").isPresent(), "Truck should unpark");
  }

  private static void testUnknownUnparkAndFeeStrategies() {
    ParkingLot lot = ParkingLot.getInstance();
    lot.setFeeStrategy(new FlatRateFeeStrategy());
    lot.setParkingStrategy(new NearestFirstStrategy());

    assertTrue(lot.unparkVehicle("NON-EXISTENT-999").isEmpty(), "Unknown license should return Optional.empty()");
  }

  private static void testPropertyInvariants() {
    Random rng = new Random(42L);
    ParkingLot lot = ParkingLot.getInstance();
    lot.addFloor(makeFloor(5, 8, 3));

    List<String> parkedPlates = new ArrayList<>();
    for (int step = 0; step < 200; step++) {
      boolean doPark = parkedPlates.isEmpty() || rng.nextInt(10) < 6;
      if (doPark) {
        String plate = "PROP-" + step + "-" + rng.nextInt(1000);
        int kind = rng.nextInt(3);
        Vehicle v = kind == 0 ? new Bike(plate) : (kind == 1 ? new Car(plate) : new Truck(plate));
        Optional<ParkingTicket> tk = lot.parkVehicle(v);
        if (tk.isPresent()) {
          parkedPlates.add(plate);
        }
      } else {
        String plate = parkedPlates.remove(rng.nextInt(parkedPlates.size()));
        Optional<Double> fee = lot.unparkVehicle(plate);
        assertTrue(fee.isPresent() && fee.get() >= 0.0, "Unparked active plate must return non-negative fee");
      }
    }
    for (String rem : parkedPlates) {
      assertTrue(lot.unparkVehicle(rem).isPresent(), "Cleanup unpark must succeed");
    }
  }

  private static void testConcurrency() throws InterruptedException {
    ParkingLot lot = ParkingLot.getInstance();
    lot.addFloor(makeFloor(10, 40, 10));

    int threads = 8;
    ExecutorService pool = Executors.newFixedThreadPool(threads);
    CountDownLatch start = new CountDownLatch(1);
    CountDownLatch done = new CountDownLatch(threads);
    List<Throwable> errors = Collections.synchronizedList(new ArrayList<>());
    AtomicInteger seq = new AtomicInteger(0);

    for (int t = 0; t < threads; t++) {
      final int tid = t;
      pool.submit(() -> {
        try {
          start.await();
          List<String> local = new ArrayList<>();
          for (int i = 0; i < 100; i++) {
            String plate = "CONC-" + tid + "-" + seq.incrementAndGet();
            Optional<ParkingTicket> tk = lot.parkVehicle(new Car(plate));
            if (tk.isPresent()) local.add(plate);
            if (!local.isEmpty() && i % 2 == 0) {
              lot.unparkVehicle(local.remove(local.size() - 1));
            }
          }
          for (String rem : local) {
            lot.unparkVehicle(rem);
          }
        } catch (Throwable ex) {
          errors.add(ex);
        } finally {
          done.countDown();
        }
      });
    }

    start.countDown();
    assertTrue(done.await(15, TimeUnit.SECONDS), "Concurrency test timed out");
    pool.shutdownNow();
    assertTrue(errors.isEmpty(), "Concurrency errors: " + (errors.isEmpty() ? "" : errors.get(0).toString()));
  }

  private static void testComplexityScale() {
    ParkingLot lot = ParkingLot.getInstance();
    lot.addFloor(makeFloor(0, 500, 0));
    List<String> plates = new ArrayList<>(500);
    long t0 = System.nanoTime();
    for (int i = 0; i < 500; i++) {
      String p = "SCALE-" + i;
      if (lot.parkVehicle(new Car(p)).isPresent()) plates.add(p);
    }
    for (String p : plates) {
      lot.unparkVehicle(p);
    }
    long ms = (System.nanoTime() - t0) / 1_000_000;
    assertTrue(ms <= 2500, "Scale test took " + ms + "ms (budget: 2500ms)");
  }

  private static void testArchitectureContract() throws ClassNotFoundException {
    Set<String> methods = new HashSet<>();
    for (Method m : ParkingLot.class.getDeclaredMethods()) {
      methods.add(m.getName());
    }
    for (String req : List.of("getInstance", "addFloor", "parkVehicle", "unparkVehicle")) {
      assertTrue(methods.contains(req), "ParkingLot missing required method: " + req);
    }
    for (String cls : List.of(
        "parkinglot.ParkingLot",
        "parkinglot.entities.ParkingFloor",
        "parkinglot.entities.ParkingSpot",
        "parkinglot.entities.ParkingTicket",
        "parkinglot.vehicle.Vehicle",
        "parkinglot.vehicle.VehicleSize",
        "parkinglot.strategy.parking.ParkingStrategy",
        "parkinglot.strategy.fee.FeeStrategy"
    )) {
      Class.forName(cls);
    }
  }

  private static String esc(String s) {
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;");
  }

  public static void main(String[] args) throws IOException {
    Path out = args.length > 0 ? Path.of(args[0]) : Path.of("results.xml");
    runCase("functional", "setup_and_parking_all_vehicles", ParkingLotDriver::testSetupAndParking);
    runCase("functional", "unknown_unpark_and_strategies", ParkingLotDriver::testUnknownUnparkAndFeeStrategies);
    runCase("property", "invariant_replay_200_steps", ParkingLotDriver::testPropertyInvariants);
    runCase("concurrency", "parallel_8_threads_800_ops", ParkingLotDriver::testConcurrency);
    runCase("complexity", "scale_1000_ops_under_2500ms", ParkingLotDriver::testComplexityScale);
    runCase("architecture", "oop_package_and_singleton_contract", ParkingLotDriver::testArchitectureContract);

    int fails = (int) RESULTS.stream().filter(r -> !r.passed()).count();
    StringBuilder sb = new StringBuilder("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n");
    sb.append("<testsuite name=\"parking-lot\" tests=\"").append(RESULTS.size()).append("\" failures=\"").append(fails).append("\">\n");
    for (CaseResult r : RESULTS) {
      sb.append("  <testcase classname=\"").append(esc(r.layer())).append("\" name=\"").append(esc(r.name()))
          .append("\" time=\"").append(String.format(Locale.US, "%.4f", r.seconds())).append("\"");
      if (r.passed()) sb.append("/>\n");
      else sb.append(">\n    <failure message=\"").append(esc(r.message())).append("\"/>\n  </testcase>\n");
    }
    sb.append("</testsuite>\n");
    Files.writeString(out, sb.toString(), StandardCharsets.UTF_8);
  }
}
