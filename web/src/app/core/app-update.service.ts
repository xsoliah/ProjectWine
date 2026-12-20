import { Injectable, inject } from '@angular/core';
import { SwUpdate } from '@angular/service-worker';
import { filter } from 'rxjs';

/**
 * Brings a new deployment onto the device. Without this, the service worker keeps serving the old app until every
 * tab of it was closed – on an iPhone that can take days, so fixes never arrive.
 * Reloading is safe: unsent captures live in IndexedDB. Only during a quick capture it waits, so a photo just taken
 * and not saved yet is not lost; the reload then happens the next time the app comes to the foreground.
 */
@Injectable({ providedIn: 'root' })
export class AppUpdateService {
  private readonly updates = inject(SwUpdate);
  private ready = false;
  private started = false;

  start(): void {
    if (this.started || !this.updates.isEnabled) return;
    this.started = true;
    this.updates.versionUpdates.pipe(filter((e) => e.type === 'VERSION_READY')).subscribe(() => {
      this.ready = true;
      if (!location.pathname.includes('shelf-capture')) this.reload();
    });
    this.updates.unrecoverable.subscribe(() => this.reload());
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return;
      if (this.ready) this.reload();
      else void this.updates.checkForUpdate().catch(() => false);
    });
    void this.updates.checkForUpdate().catch(() => false);
  }

  private reload(): void {
    void this.updates
      .activateUpdate()
      .catch(() => false)
      .finally(() => location.reload());
  }
}
