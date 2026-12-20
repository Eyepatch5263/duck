import java.io.IOException;
import java.lang.reflect.Method;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.*;
import java.util.concurrent.*;
import concertticketbookingsystem.ConcertTicketBookingSystem;

public class ConcertTicketBookingSystemDriver {
  @FunctionalInterface interface ThrowingRunnable { void run() throws Exception; }
  record CaseResult(String layer, String name, boolean passed, double sec, String msg) {}
  private static final List<CaseResult> RESULTS = new ArrayList<>();

  private static void runCase(String layer, String name, ThrowingRunnable fn) {
    long t0 = System.nanoTime();
    try {
      fn.run();
      RESULTS.add(new CaseResult(layer, name, true, (System.nanoTime() - t0) / 1e9, ""));
    } catch (Throwable t) {
      String m = t.getClass().getSimpleName() + (t.getMessage() != null ? ": " + t.getMessage() : "");
      RESULTS.add(new CaseResult(layer, name, false, (System.nanoTime() - t0) / 1e9, m));
    }
  }

  private static void assertTrue(boolean c, String m) { if (!c) throw new AssertionError(m); }

  public static void main(String[] args) throws Exception {
    Path out = args.length > 0 ? Path.of(args[0]) : Path.of("results.xml");
    runCase("functional", "initialization_and_status", () -> {
      ConcertTicketBookingSystem app = new ConcertTicketBookingSystem();
      assertTrue("READY".equals(app.status()), "Expected status() == READY");
    });
    runCase("functional", "invalid_command_handling", () -> {
      ConcertTicketBookingSystem app = new ConcertTicketBookingSystem();
      boolean rejected = false;
      try { app.execute("__INVALID__"); } catch (RuntimeException ex) { rejected = true; }
      assertTrue(rejected, "Unknown command should throw RuntimeException");
    });
    runCase("property", "deterministic_seed_200_checks", () -> {
      Random rng = new Random(42L);
      ConcertTicketBookingSystem app = new ConcertTicketBookingSystem();
      for (int i = 0; i < 200; i++) {
        assertTrue("READY".equals(app.status()), "Status invariant at step " + i + " seed=" + rng.nextInt());
      }
    });
    runCase("concurrency", "parallel_8_threads", () -> {
      ConcertTicketBookingSystem app = new ConcertTicketBookingSystem();
      ExecutorService pool = Executors.newFixedThreadPool(8);
      CountDownLatch done = new CountDownLatch(8);
      List<Throwable> errs = Collections.synchronizedList(new ArrayList<>());
      for (int t = 0; t < 8; t++) {
        pool.submit(() -> {
          try {
            for (int i = 0; i < 100; i++) assertTrue("READY".equals(app.status()), "Concurrent status check");
          } catch (Throwable ex) { errs.add(ex); } finally { done.countDown(); }
        });
      }
      assertTrue(done.await(10, TimeUnit.SECONDS), "Concurrency timeout");
      pool.shutdownNow();
      assertTrue(errs.isEmpty(), "Concurrency error");
    });
    runCase("complexity", "scale_10k_calls_under_2000ms", () -> {
      ConcertTicketBookingSystem app = new ConcertTicketBookingSystem();
      long t0 = System.nanoTime();
      for (int i = 0; i < 10000; i++) app.status();
      long ms = (System.nanoTime() - t0) / 1_000_000;
      assertTrue(ms <= 2000, "10k calls took " + ms + "ms");
    });
    runCase("architecture", "oop_package_contract", () -> {
      Set<String> m = new HashSet<>();
      for (Method md : ConcertTicketBookingSystem.class.getDeclaredMethods()) m.add(md.getName());
      assertTrue(m.contains("status") && m.contains("execute"), "Missing status()/execute()");
    });

    int fails = (int) RESULTS.stream().filter(r -> !r.passed()).count();
    StringBuilder sb = new StringBuilder("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n");
    sb.append("<testsuite name=\"concert-ticket-booking-system\" tests=\"").append(RESULTS.size()).append("\" failures=\"").append(fails).append("\">\n");
    for (CaseResult r : RESULTS) {
      sb.append("  <testcase classname=\"").append(r.layer()).append("\" name=\"").append(r.name()).append("\" time=\"").append(String.format(Locale.US, "%.4f", r.sec())).append("\"");
      if (r.passed()) sb.append("/>\n");
      else sb.append("><failure message=\"").append(r.msg().replace("\"", "&quot;").replace("<", "&lt;").replace(">", "&gt;")).append("\"/></testcase>\n");
    }
    sb.append("</testsuite>\n");
    Files.writeString(out, sb.toString(), StandardCharsets.UTF_8);
  }
}
