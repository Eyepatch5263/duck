package pubsubsystem;

/**
 * PubSubSystem — main entry point.
 * Implement your multi-package OOP solution in `pubsubsystem/`.
 */
public class PubSubService {
  public PubSubService() {}

  public String status() {
    return "READY";
  }

  public String execute(String command, String... args) {
    throw new UnsupportedOperationException("Implement execute() for PubSubSystem");
  }
}
