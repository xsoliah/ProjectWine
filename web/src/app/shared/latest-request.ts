/**
 * Runs async loads where only the answer to the most recent request counts:
 * an answer to an earlier (or cancelled) request is discarded, a failure is swallowed.
 */
export class LatestRequest {
  private current = 0;

  /** Starts a load; `apply` receives the value only if no newer request or cancel came in between. */
  async run<T>(load: () => Promise<T>, apply: (value: T) => void): Promise<void> {
    const request = ++this.current;
    try {
      const value = await load();
      if (request === this.current) apply(value);
    } catch {
      // Callers keep what they already show.
    }
  }

  /** Discards the answer of any running request. */
  cancel(): void {
    this.current++;
  }
}
