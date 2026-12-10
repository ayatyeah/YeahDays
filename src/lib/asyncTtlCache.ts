/** Small process-local cache for shared aggregates, never credentials or user payloads. */
export class AsyncTtlCache<T> {
  private entries = new Map<string, { until: number; promise: Promise<T> }>();
  constructor(private readonly ttlMs: number, private readonly capacity = 128) {}
  get(key: string, load: () => Promise<T>): Promise<T> {
    const cached = this.entries.get(key);
    if (cached && cached.until > Date.now()) return cached.promise;
    this.entries.delete(key);
    if (this.entries.size >= this.capacity) this.entries.delete(this.entries.keys().next().value!);
    const promise = Promise.resolve().then(load).catch(error => {
      if (this.entries.get(key)?.promise === promise) this.entries.delete(key);
      throw error;
    });
    this.entries.set(key, { until: Date.now() + this.ttlMs, promise });
    return promise;
  }
  clear() { this.entries.clear(); }
}
