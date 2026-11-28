import { TestBed } from '@angular/core/testing';
import { GLASS_TINT_STORAGE_KEY, parseGlassTint } from './glass-tint';
import { GlassTintService } from './glass-tint.service';

describe('parseGlassTint', () => {
  it('knows both tints and falls back to green for anything else', () => {
    expect(parseGlassTint('green')).toBe('green');
    expect(parseGlassTint('dark')).toBe('dark');
    expect(parseGlassTint(null)).toBe('green');
    expect(parseGlassTint(undefined)).toBe('green');
    expect(parseGlassTint('{kaputt')).toBe('green');
  });
});

describe('GlassTintService', () => {
  beforeEach(() => localStorage.removeItem(GLASS_TINT_STORAGE_KEY));

  it('is green when nothing is stored', async () => {
    const service = TestBed.inject(GlassTintService);
    await service.init();
    expect(service.tint()).toBe('green');
  });

  it('ignores a corrupt stored value', async () => {
    localStorage.setItem(GLASS_TINT_STORAGE_KEY, 'gibtsnicht');
    const service = TestBed.inject(GlassTintService);
    await service.init();
    expect(service.tint()).toBe('green');
  });

  it('remembers a chosen tint and restores it on init', async () => {
    const service = TestBed.inject(GlassTintService);
    await service.set('dark');
    expect(service.tint()).toBe('dark');
    expect(localStorage.getItem(GLASS_TINT_STORAGE_KEY)).toBe('dark');
    service.tint.set('green');
    await service.init();
    expect(service.tint()).toBe('dark');
  });
});
