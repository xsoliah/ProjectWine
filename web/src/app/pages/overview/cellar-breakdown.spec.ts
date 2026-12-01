import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { Wine } from '../../core/models';
import { CellarBreakdown } from './cellar-breakdown';

const wine = (o: Partial<Wine> & { name: string; quantity: number }): Wine =>
  ({
    id: o.name,
    type: 'Red',
    country: null,
    region: null,
    grapes: [],
    slots: [],
    unplacedCount: o.quantity,
    purchasePrice: null,
    drinkFrom: null,
    drinkUntil: null,
    ...o,
  }) as unknown as Wine;

const rackSlot = { slotId: 's', rackId: 'r1', rackName: 'Keller links', row: 1, column: 1 };

let calls: { commands: unknown[]; extras: { queryParams: Record<string, unknown> } }[];

beforeEach(() => {
  calls = [];
  TestBed.configureTestingModule({
    providers: [
      {
        provide: Router,
        useValue: { navigate: (commands: unknown[], extras: never) => (calls.push({ commands, extras }), Promise.resolve(true)) },
      },
    ],
  });
});

function render(wines: Wine[]): HTMLElement {
  const fixture = TestBed.createComponent(CellarBreakdown);
  fixture.componentRef.setInput('wines', wines);
  fixture.componentRef.setInput('year', 2026);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('CellarBreakdown', () => {
  it('zeigt Regalkarte mit Wert und die Liste „Trinkfenster“', () => {
    const el = render([wine({ name: 'a', quantity: 2, purchasePrice: 10, slots: [rackSlot, { ...rackSlot, slotId: 's2' }], unplacedCount: 0 })]);
    expect(el.querySelector('button.rack')?.textContent).toContain('Keller links');
    expect(el.textContent).toContain('20,00');
    expect(el.textContent).toContain('Trinkfenster');
  });

  it('öffnet beim Antippen der Regalkarte die Keller-Tabelle mit Regalfilter', () => {
    const el = render([wine({ name: 'a', quantity: 1, slots: [rackSlot], unplacedCount: 0 })]);
    (el.querySelector('button.rack') as HTMLButtonElement).click();
    expect(calls).toEqual([
      { commands: ['/cellar'], extras: { queryParams: { view: 'table', f: JSON.stringify([['rack', 'contains', 'Keller links']]) } } },
    ]);
  });

  it('öffnet beim Antippen einer Trinkfenster-Zeile die Tabelle mit Trinkfenster-Filter', () => {
    const el = render([wine({ name: 'a', quantity: 3, drinkFrom: 2020, drinkUntil: 2030 })]);
    const row = [...el.querySelectorAll('button')].find((b) => b.getAttribute('aria-label')?.startsWith('Trinkreif'));
    row?.click();
    expect(calls[0].extras.queryParams).toEqual({ view: 'table', f: JSON.stringify([['window', '=', 'Trinkreif']]) });
  });
});
