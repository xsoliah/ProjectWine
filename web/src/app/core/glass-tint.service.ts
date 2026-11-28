import { Injectable, inject, signal } from '@angular/core';
import { GLASS_TINT_STORAGE_KEY, GlassTint, parseGlassTint } from './glass-tint';
import { StorageService } from './storage.service';

/** The glass tint of the 3D bottles ("Flaschenglas"), remembered on the device. */
@Injectable({ providedIn: 'root' })
export class GlassTintService {
  private readonly storage = inject(StorageService);

  readonly tint = signal<GlassTint>('green');

  async init(): Promise<void> {
    this.tint.set(parseGlassTint(await this.storage.get(GLASS_TINT_STORAGE_KEY)));
  }

  async set(tint: GlassTint): Promise<void> {
    this.tint.set(tint);
    await this.storage.set(GLASS_TINT_STORAGE_KEY, tint);
  }
}
