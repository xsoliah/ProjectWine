import { describe, expect, it } from 'vitest';
import { LatestRequest } from './latest-request';

function deferred<T>() {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => ((resolve = res), (reject = rej)));
  return { promise, resolve, reject };
}

describe('LatestRequest', () => {
  it('shows only the last answer when bottles are switched quickly', async () => {
    const latest = new LatestRequest();
    const shown: string[] = [];
    const first = deferred<string>();
    const second = deferred<string>();
    const a = latest.run(() => first.promise, (v) => shown.push(v));
    const b = latest.run(() => second.promise, (v) => shown.push(v));
    second.resolve('Zweigelt');
    first.resolve('Sassicaia');
    await Promise.all([a, b]);
    expect(shown).toEqual(['Zweigelt']);
  });

  it('keeps the short details when the load fails', async () => {
    const latest = new LatestRequest();
    const shown: string[] = ['Sassicaia 2021'];
    await latest.run(() => Promise.reject(new Error('offline')), (v: string) => (shown[0] = v));
    expect(shown).toEqual(['Sassicaia 2021']);
  });

  it('discards an answer arriving after cancel', async () => {
    const latest = new LatestRequest();
    const shown: string[] = [];
    const load = deferred<string>();
    const run = latest.run(() => load.promise, (v) => shown.push(v));
    latest.cancel();
    load.resolve('Sassicaia');
    await run;
    expect(shown).toEqual([]);
  });
});
