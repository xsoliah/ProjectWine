import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ListField } from '../core/list-model';
import { StorageService } from '../core/storage.service';
import { ListTable } from './list-table';

interface Wine {
  id: number;
  name: string;
  vintage: number | null;
}

const fields: ListField<Wine>[] = [
  { key: 'name', title: 'Name', type: 'string', value: (w) => w.name, column: 'default' },
  { key: 'vintage', title: 'Jahrgang', type: 'number', value: (w) => w.vintage, column: 'default' },
  { key: 'id', title: 'Nummer', type: 'number', value: (w) => w.id },
];

const rows: Wine[] = [
  { id: 1, name: 'Barolo', vintage: 2016 },
  { id: 2, name: 'Chablis', vintage: null },
];

describe('ListTable', () => {
  it('rendert Kopf und Zeilen aus den Felddefinitionen', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: StorageService, useValue: { get: async () => null, set: async () => undefined, remove: async () => undefined } },
      ],
    });
    const fixture = TestBed.createComponent(ListTable<Wine>);
    fixture.componentRef.setInput('rows', rows);
    fixture.componentRef.setInput('fields', fields);
    fixture.componentRef.setInput('link', (w: Wine) => ['/wine', w.id]);
    fixture.componentRef.setInput('storageId', 'test');
    fixture.componentRef.setInput('label', 'Weine');
    await fixture.whenStable();
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    const heads = [...el.querySelectorAll('thead tr:first-child th')].map((th) => th.querySelector('.sort')?.textContent?.trim());
    expect(heads).toEqual(['Name', 'Jahrgang']);
    expect(el.querySelector('table')?.getAttribute('aria-label')).toBe('Weine');

    const body = [...el.querySelectorAll('tbody tr')].map((tr) => [...tr.querySelectorAll('td')].map((td) => td.textContent?.trim()));
    expect(body).toEqual([
      ['Barolo', '2016'],
      ['Chablis', ''],
    ]);
    expect(el.querySelector('tbody a')?.getAttribute('href')).toBe('/wine/1');
  });
});
