import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { ListViewState } from './list-view-state';
import { StorageService } from './storage.service';

function create(query: Record<string, string>, stored: string | null): ListViewState<unknown> {
  TestBed.configureTestingModule({
    providers: [
      { provide: ActivatedRoute, useValue: { snapshot: { queryParams: query } } },
      { provide: Router, useValue: { navigate: () => Promise.resolve(true) } },
      { provide: StorageService, useValue: { get: () => Promise.resolve(stored), set: () => Promise.resolve() } },
    ],
  });
  return TestBed.runInInjectionContext(() => new ListViewState({ id: 'cellar', views: ['tiles', 'table'], fields: [] }));
}

describe('ListViewState mit zwei Ansichten (Keller)', () => {
  it('öffnet „view=stats“ aus der Adresse als Kacheln', () => {
    expect(create({ view: 'stats' }, null).view()).toBe('tiles');
  });

  it('öffnet „view=stats“ aus der Adresse als Kacheln, auch wenn die Tabelle gemerkt ist', async () => {
    const state = create({ view: 'stats' }, 'table');
    await Promise.resolve();
    await Promise.resolve();
    expect(state.view()).toBe('tiles');
  });

  it('öffnet eine gemerkte Statistik als Kacheln', async () => {
    const state = create({}, 'stats');
    await Promise.resolve();
    await Promise.resolve();
    expect(state.view()).toBe('tiles');
  });

  it('übernimmt eine gemerkte Tabelle', async () => {
    const state = create({}, 'table');
    await Promise.resolve();
    await Promise.resolve();
    expect(state.view()).toBe('table');
  });
});
