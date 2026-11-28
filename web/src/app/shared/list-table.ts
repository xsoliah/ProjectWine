import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { downloadText } from '../core/download';
import { FilterExpr, filterRecords } from '../core/filter-expr';
import { ListField, cellText, isMulti, toCsv, toRecords } from '../core/list-model';
import { StorageService } from '../core/storage.service';
import {
  SortState,
  TableState,
  columnFilterValues,
  defaultTableState,
  parseTableState,
  containsValue,
  replaceColumnFilter,
  sortRecords,
  valuesCondition,
  visibleColumns,
} from '../core/table-logic';

const MIN_WIDTH = 60;
const MAX_WIDTH = 800;

/**
 * Eigene Tabelle der Listen (ersetzt das DevExtreme-DataGrid): Sortierung per Spaltenkopf, Spalten ein- und
 * ausblenden, Spaltenbreite per Ziehen, fixierte Namensspalte, Filterzeile und Werteliste je Spaltenkopf,
 * CSV-Export. Filter wirkt auf den Filterausdruck der Liste; Zustand wird je Liste gemerkt.
 */
@Component({
  selector: 'app-list-table',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="table-tools">
      <button type="button" class="btn btn-small" [attr.aria-pressed]="filterRow()" (click)="filterRow.set(!filterRow())">
        Filterzeile
      </button>
      <button type="button" class="btn btn-small" [attr.aria-expanded]="chooser()" (click)="chooser.set(!chooser())">
        Spalten wählen
      </button>
      <button type="button" class="btn btn-small" (click)="reset()">Spalten zurücksetzen</button>
      <button type="button" class="btn btn-small" [disabled]="displayed().length === 0" (click)="exportCsv()">
        Als CSV exportieren
      </button>
    </div>

    @if (chooser()) {
      <fieldset class="chooser">
        <legend>Spalten wählen</legend>
        @for (f of optionalFields(); track f.key) {
          <label><input type="checkbox" [checked]="isVisible(f.key)" (change)="toggleColumn(f.key)" /> {{ f.title }}</label>
        }
      </fieldset>
    }

    <div class="scroll">
      <table class="list-table" [attr.aria-label]="label()" [attr.aria-rowcount]="displayed().length + 1">
        <colgroup>
          @for (f of columns(); track f.key) {
            <col [style.width.px]="state().widths[f.key] ?? null" />
          }
        </colgroup>
        <thead>
          <tr>
            @for (f of columns(); track f.key; let first = $first) {
              <th scope="col" [class.sticky]="first" [attr.aria-sort]="ariaSort(f.key)">
                <div class="head">
                  <button type="button" class="sort" (click)="sortBy(f.key)">
                    {{ f.title }}<span aria-hidden="true">{{ sortMark(f.key) }}</span>
                  </button>
                  @if (hasValueFilter(f)) {
                    <button type="button" class="btn btn-small filter-btn" [attr.aria-expanded]="openFilter() === f.key"
                      [attr.aria-label]="'Filter ' + f.title" (click)="toggleFilter(f.key)">
                      @if (valuesOf(f.key)) { ● } @else { ▾ }
                    </button>
                  }
                </div>
                <span class="resize" role="separator" aria-orientation="vertical" tabindex="-1" (pointerdown)="startResize($event, f.key)"></span>

                @if (openFilter() === f.key) {
                  <div class="popover" role="dialog" [attr.aria-label]="'Filter ' + f.title">
                    <input type="search" class="search" placeholder="Suchen" [value]="valueSearch()" (input)="valueSearch.set(inputValue($event))" aria-label="Werte suchen" />
                    <ul class="values">
                      @for (v of filteredValues(); track v.key) {
                        <li>
                          <label>
                            <input type="checkbox" [checked]="draft().has(v.key)" (change)="toggleDraft(v.key)" />
                            {{ v.text }}
                          </label>
                        </li>
                      } @empty {
                        <li class="muted">Keine Werte</li>
                      }
                    </ul>
                    <div class="actions">
                      <button type="button" class="btn btn-small" (click)="clearFilter(f.key)">Zurücksetzen</button>
                      <button type="button" class="btn btn-small btn-primary" (click)="applyFilter(f.key)">Übernehmen</button>
                    </div>
                  </div>
                }
              </th>
            }
          </tr>
          @if (filterRow()) {
            <tr class="filter-row">
              @for (f of columns(); track f.key; let first = $first) {
                <th scope="col" [class.sticky]="first">
                  @if (isMulti(f)) {
                    <input type="search" class="filter-input" [attr.aria-label]="'Enthält in ' + f.title"
                      [value]="textFilter(f.key)" (input)="setTextFilter(f.key, inputValue($event))" />
                  }
                </th>
              }
            </tr>
          }
        </thead>
        <tbody>
          @for (rec of displayed(); track $index) {
            <tr (click)="rowClick($event, rec.__row)">
              @for (f of columns(); track f.key; let first = $first) {
                <td [class.sticky]="first">
                  @if (first) {
                    <a [routerLink]="link()(rec.__row)">{{ cell(f, rec.__row) }}</a>
                  } @else {
                    {{ cell(f, rec.__row) }}
                  }
                </td>
              }
            </tr>
          } @empty {
            <tr><td [attr.colspan]="columns().length" class="muted">Keine Einträge</td></tr>
          }
        </tbody>
      </table>
    </div>
  `,
  styles: `
    :host { display: block; min-width: 0; }
    .table-tools { display: flex; flex-wrap: wrap; gap: var(--space-2); margin-bottom: var(--space-2); }
    .chooser { display: flex; flex-wrap: wrap; gap: var(--space-2) var(--space-3); margin-bottom: var(--space-2); }
    .scroll { overflow-x: auto; max-width: 100%; }
    .list-table { border-collapse: separate; border-spacing: 0; width: 100%; font-size: 0.95rem; }
    .list-table th, .list-table td {
      border-bottom: 1px solid var(--line);
      padding: var(--space-1) var(--space-2);
      text-align: left;
      vertical-align: top;
      background: var(--surface);
      position: relative;
    }
    .list-table thead th { position: sticky; top: 0; z-index: 1; }
    .list-table .sticky { position: sticky; left: 0; z-index: 2; }
    .list-table thead th.sticky { z-index: 3; }
    .list-table tbody tr:hover td { background: var(--surface-hover, var(--surface)); }
    .list-table tbody tr { cursor: pointer; }
    .head { display: flex; align-items: center; gap: var(--space-1); }
    .sort { background: none; border: 0; padding: 0; font: inherit; color: inherit; font-weight: 600; cursor: pointer; }
    .filter-btn { min-width: 2rem; }
    .resize {
      position: absolute; top: 0; right: 0; width: 6px; height: 100%; cursor: col-resize; touch-action: none;
    }
    .popover {
      position: absolute; top: 100%; left: 0; z-index: 5; min-width: 14rem; max-height: 18rem; overflow: auto;
      background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); padding: var(--space-2);
      box-shadow: 0 6px 18px rgb(0 0 0 / 0.2); display: grid; gap: var(--space-2);
    }
    .values { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.25rem; }
    .values label { display: flex; gap: 0.4rem; align-items: center; }
    .actions { display: flex; gap: var(--space-2); justify-content: flex-end; }
    .filter-input { width: 100%; min-width: 0; }
  `,
})
export class ListTable<T> {
  readonly rows = input.required<readonly T[]>();
  readonly fields = input.required<readonly ListField<T>[]>();
  /** Wirkender Filterausdruck (Spaltenfilter der Tabelle sind Teil davon). */
  readonly filter = input<FilterExpr | null>(null);
  readonly link = input.required<(row: T) => unknown[]>();
  /** Kennung der Liste für den gemerkten Zustand. */
  readonly storageId = input.required<string>();
  readonly label = input('Tabelle');
  readonly fileName = input('liste.csv');
  readonly filterChange = output<FilterExpr | null>();

  private readonly router = inject(Router);
  private readonly storage = inject(StorageService);

  protected readonly state = signal<TableState>(defaultTableState([]));
  protected readonly filterRow = signal(typeof window === 'undefined' || window.innerWidth >= 600);
  protected readonly chooser = signal(false);
  protected readonly openFilter = signal<string | null>(null);
  protected readonly valueSearch = signal('');
  protected readonly draft = signal<Set<string>>(new Set());

  private readonly records = computed(() => toRecords(this.rows(), this.fields()));
  protected readonly columns = computed(() => visibleColumns(this.fields(), this.state()));
  protected readonly optionalFields = computed(() => this.fields().filter((f) => f.column === 'optional'));
  protected readonly displayed = computed(() => {
    const filtered = filterRecords(this.records(), this.filter());
    return sortRecords(filtered, this.fields(), this.state().sort);
  });

  /** Werte je Spalte aus allen Zeilen (unabhängig vom Filter), für den Spaltenfilter. */
  private readonly valueLists = computed(() => {
    const out = new Map<string, { key: string | number | null; text: string }[]>();
    for (const f of this.fields()) {
      if (!f.column || isMulti(f) || f.type === 'date') continue;
      const counts = new Map<string, { value: string | number | null; count: number }>();
      for (const r of this.records()) {
        const v = (r[f.key] ?? null) as string | number | null;
        const id = v === null ? '\u0000' : `${typeof v}:${v}`;
        const hit = counts.get(id) ?? { value: v, count: 0 };
        hit.count += 1;
        counts.set(id, hit);
      }
      const list = [...counts.values()]
        .map(({ value, count }) => ({ key: value, text: value === null ? `(Leer) (${count})` : `${value} (${count})` }))
        .sort((a, b) => {
          if (a.key === null) return 1;
          if (b.key === null) return -1;
          if (f.order) return f.order.indexOf(String(a.key)) - f.order.indexOf(String(b.key));
          return f.type === 'number' ? Number(a.key) - Number(b.key) : String(a.key).localeCompare(String(b.key), 'de');
        });
      out.set(f.key, list);
    }
    return out;
  });

  protected readonly filteredValues = computed(() => {
    const key = this.openFilter();
    if (!key) return [];
    const term = this.valueSearch().toLocaleLowerCase('de');
    return (this.valueLists().get(key) ?? [])
      .filter((v) => term === '' || v.text.toLocaleLowerCase('de').includes(term))
      .map((v) => ({ ...v, key: v.key === null ? '\u0000' : `${typeof v.key}:${v.key}` }));
  });

  constructor() {
    effect(() => {
      const key = `table:${this.storageId()}`;
      const fields = this.fields();
      void this.storage.get(key).then((raw) => this.state.set(parseTableState(raw, fields)));
    });
  }

  protected isMulti(f: ListField<T>): boolean {
    return isMulti(f);
  }

  protected hasValueFilter(f: ListField<T>): boolean {
    return !!f.column && !isMulti(f) && f.type !== 'date';
  }

  protected valuesOf(key: string): boolean {
    return columnFilterValues(this.filter(), key) !== null;
  }

  protected isVisible(key: string): boolean {
    return this.columns().some((f) => f.key === key);
  }

  protected cell(f: ListField<T>, row: T): string {
    return cellText(f, row);
  }

  protected inputValue(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  protected ariaSort(key: string): 'ascending' | 'descending' | 'none' {
    const s = this.state().sort;
    if (!s || s.key !== key) return 'none';
    return s.dir === 'asc' ? 'ascending' : 'descending';
  }

  protected sortMark(key: string): string {
    const s = this.state().sort;
    if (!s || s.key !== key) return '';
    return s.dir === 'asc' ? ' ▲' : ' ▼';
  }

  protected sortBy(key: string): void {
    const current = this.state().sort;
    const sort: SortState = current?.key === key ? { key, dir: current.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' };
    this.update({ ...this.state(), sort });
  }

  protected toggleColumn(key: string): void {
    const s = this.state();
    const hidden = this.isVisible(key) ? [...s.hidden, key] : s.hidden.filter((k) => k !== key);
    this.update({ ...s, hidden });
  }

  protected toggleFilter(key: string): void {
    if (this.openFilter() === key) {
      this.openFilter.set(null);
      return;
    }
    const current = columnFilterValues(this.filter(), key) ?? [];
    this.draft.set(new Set(current.map((v) => (v === null ? '\u0000' : `${typeof v}:${v}`))));
    this.valueSearch.set('');
    this.openFilter.set(key);
  }

  protected toggleDraft(id: string): void {
    const next = new Set(this.draft());
    if (next.has(id)) next.delete(id);
    else next.add(id);
    this.draft.set(next);
  }

  protected applyFilter(key: string): void {
    const values = (this.valueLists().get(key) ?? [])
      .filter((v) => this.draft().has(v.key === null ? '\u0000' : `${typeof v.key}:${v.key}`))
      .map((v) => v.key);
    this.filterChange.emit(replaceColumnFilter(this.filter(), key, valuesCondition(key, values)));
    this.openFilter.set(null);
  }

  protected clearFilter(key: string): void {
    this.filterChange.emit(replaceColumnFilter(this.filter(), key, null));
    this.openFilter.set(null);
  }

  /** Text der Filterzeile (Enthält-Filter) je Mehrwertfeld. */
  protected textFilter(key: string): string {
    return containsValue(this.filter(), key) ?? '';
  }

  protected setTextFilter(key: string, text: string): void {
    const condition: FilterExpr | null = text.trim() === '' ? null : [key, 'contains', text.trim()];
    this.filterChange.emit(replaceColumnFilter(this.filter(), key, condition));
  }

  protected startResize(event: PointerEvent, key: string): void {
    event.preventDefault();
    event.stopPropagation();
    const th = (event.target as HTMLElement).closest('th');
    if (!th) return;
    const startX = event.clientX;
    const startWidth = th.getBoundingClientRect().width;
    const move = (e: PointerEvent) => {
      const width = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, Math.round(startWidth + e.clientX - startX)));
      this.state.set({ ...this.state(), widths: { ...this.state().widths, [key]: width } });
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      this.persist();
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  }

  protected rowClick(event: Event, row: T): void {
    if ((event.target as HTMLElement | null)?.closest('a')) return;
    void this.router.navigate(this.link()(row));
  }

  protected reset(): void {
    this.update(defaultTableState(this.fields()));
    void this.storage.remove(`table:${this.storageId()}`);
  }

  /** CSV der sichtbaren Zeilen und Spalten in angezeigter Reihenfolge. */
  protected exportCsv(): void {
    const shown = this.columns();
    const rows = this.displayed().map((r) => r.__row as T);
    downloadText(
      this.fileName(),
      toCsv(
        shown.map((f) => f.title),
        rows.map((row) => shown.map((f) => cellText(f, row))),
      ),
    );
  }

  private update(next: TableState): void {
    this.state.set(next);
    this.persist();
  }

  private persist(): void {
    void this.storage.set(`table:${this.storageId()}`, JSON.stringify(this.state()));
  }
}
