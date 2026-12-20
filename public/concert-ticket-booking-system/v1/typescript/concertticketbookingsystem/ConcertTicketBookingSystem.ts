export class ConcertTicketBookingSystem {
  status(): string {
    return "READY";
  }

  execute(_command: string, ..._args: string[]): string {
    throw new Error("Implement execute()");
  }
}
