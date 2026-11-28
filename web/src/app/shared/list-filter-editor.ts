import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FilterExpr } from '../core/filter-expr';
import { ListField, isMulti, parseIsoDate, toIsoDate } from '../core/list-model';
import { BLANK_OPS, GroupNode, Node, CondNode, fromExpr, newId, toExpr } from '../core/filter-tree';

/** Größte Verschachtelungstiefe der Gruppen (wie bisher im Editor). */
const MAX_LEVEL = 4;

const OP_LABEL: Record<string, string> = {
  '=': 'ist',
  '<>': 'ist nicht',
  '<': 'kleiner als',
  '>': 'größer als',
  '<=': 'höchstens',
  '>=': 'mindestens',
  between: 'zwischen',
  contains: 'enthält',
  notcontains: 'enthält nicht',
  startswith: 'beginnt mit',
  endswith: 'endet mit',
  isblank: 'ist leer',
  isnotblank: 'ist nicht leer',
  anyof: 'ist einer von',
  noneof: 'ist keiner von',
};

/** Filter-Editor: Bedingungen in verschachtelten „und“-/„oder“-Gruppen, je Gruppe oder Bedingung Negation. */
@Component({
  selector: 'app-list-filter-editor',
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-template #groupTpl let-group let-level="level">
      <div class="group" [class.negated]="group.negated" [attr.data-level]="level">
        <div class="group-head">
          <label class="negate"><input type="checkbox" [checked]="group.negated" (change)="toggleNegate(group)" /> nicht</label>
          @if (group.items.length > 1) {
            <label>Verknüpfung
              <select [value]="group.op" (change)="setGroupOp(group, $any($event.target).value)">
                <option value="and">und</option>
                <option value="or">oder</option>
              </select>
            </label>
          }
          <span class="spacer"></span>
          @if (level > 1) {
            <button type="button" class="btn btn-small" (click)="remove(group)">Gruppe entfernen</button>
          }
        </div>

        @for (item of group.items; track item.id; let i = $index) {
          @if (i > 0) { <div class="joiner" aria-hidden="true">{{ group.op === 'and' ? 'und' : 'oder' }}</div> }
          @if (item.kind === 'group') {
            <ng-container *ngTemplateOutlet="groupTpl; context: { $implicit: item, level: level + 1 }" />
          } @else {
            <div class="cond" [class.negated]="item.negated">
              <label class="negate"><input type="checkbox" [checked]="item.negated" (change)="toggleNegate(item)" /> nicht</label>
              <label>Feld
                <select [value]="item.field" (change)="setField(item, $any($event.target).value)">
                  @for (f of filterFields(); track f.key) {
                    <option [value]="f.key">{{ f.title }}</option>
                  }
                </select>
              </label>
              <label>Bedingung
                <select [value]="item.op" (change)="item.op = $any($event.target).value">
                  @for (op of opsFor(item.field); track op) {
                    <option [value]="op">{{ opLabel(op) }}</option>
                  }
                </select>
              </label>
              @if (!isBlank(item.op)) {
                @if (item.op === 'between') {
                  <span class="between">
                    <ng-container *ngTemplateOutlet="valueTpl; context: { $implicit: item, which: 'value' }" />
                    <span aria-hidden="true">bis</span>
                    <ng-container *ngTemplateOutlet="valueTpl; context: { $implicit: item, which: 'value2' }" />
                  </span>
                } @else {
                  <ng-container *ngTemplateOutlet="valueTpl; context: { $implicit: item, which: 'value' }" />
                }
              }
              <button type="button" class="btn btn-small" (click)="remove(item)">Entfernen</button>
            </div>
          }
        }

        <div class="group-actions">
          <button type="button" class="btn btn-small" (click)="addCondition(group)">Bedingung hinzufügen</button>
          @if (level < MAX_LEVEL) {
            <button type="button" class="btn btn-small" (click)="addGroup(group)">Gruppe hinzufügen</button>
          }
        </div>
      </div>
    </ng-template>

    <ng-template #valueTpl let-item let-which="which">
      @let f = field(item.field);
      @let current = item[which];
      @if (f?.levels && f?.valueText) {
        <select [attr.aria-label]="'Wert' + (which === 'value2' ? ' bis' : '')" [value]="current ?? ''" (change)="setValue(item, which, numberOrNull($any($event.target).value))">
          <option value="">–</option>
          @for (lvl of f!.levels!; track lvl) {
            <option [value]="lvl">{{ f!.valueText!(lvl) }}</option>
          }
        </select>
      } @else if (f?.type === 'date') {
        <input type="date" [attr.aria-label]="'Datum' + (which === 'value2' ? ' bis' : '')" [value]="dateText(current)"
          (change)="setValue(item, which, dateValue($any($event.target).value))" />
      } @else if (f?.type === 'number') {
        <input type="number" [attr.aria-label]="'Zahl' + (which === 'value2' ? ' bis' : '')" [value]="current ?? ''"
          (change)="setValue(item, which, numberOrNull($any($event.target).value))" />
      } @else if (lookupFor(item) && (item.op === '=' || item.op === '<>')) {
        <select [attr.aria-label]="'Wert'" [value]="current ?? ''" (change)="setValue(item, which, $any($event.target).value)">
          <option value="">–</option>
          @for (v of lookupFor(item) ?? []; track v) {
            <option [value]="v">{{ v }}</option>
          }
        </select>
      } @else {
        <input type="text" [attr.aria-label]="'Text' + (which === 'value2' ? ' bis' : '')" [value]="current ?? ''"
          (change)="setValue(item, which, $any($event.target).value)" />
      }
    </ng-template>

    <ng-container *ngTemplateOutlet="groupTpl; context: { $implicit: root(), level: 1 }" />

    <div class="actions">
      <button type="button" class="btn" (click)="cancel.emit()">Abbrechen</button>
      <button type="button" class="btn" (click)="apply.emit(null)">Filter löschen</button>
      <button type="button" class="btn btn-primary" (click)="apply.emit(clean())">Übernehmen</button>
    </div>
  `,
  styles: `
    .group { border: 1px solid var(--line); border-radius: var(--radius); padding: var(--space-2); display: grid; gap: var(--space-2); }
    .group.negated { border-style: dashed; }
    .group > .group { margin-left: var(--space-3); }
    .group-head, .group-actions, .actions, .between { display: flex; flex-wrap: wrap; gap: var(--space-2); align-items: center; }
    .group-head .spacer { flex: 1; }
    .cond { display: flex; flex-wrap: wrap; gap: var(--space-2); align-items: flex-end; }
    .cond.negated { text-decoration: none; }
    .negate { display: inline-flex; gap: 0.3rem; align-items: center; }
    .joiner { font-size: 0.85rem; color: var(--ink-soft); }
    .actions { justify-content: flex-end; margin-top: var(--space-3); }
  `,
  host: { style: 'display: block; min-width: 0' },
})
export class ListFilterEditor<T> {
  readonly fields = input.required<readonly ListField<T>[]>();
  readonly value = input<FilterExpr | null>(null);
  /** Wählbare Werte je Textfeld (aus den Daten), zusätzlich zur festen Reihenfolge des Feldes. */
  readonly options = input<Record<string, readonly string[]>>({});
  readonly apply = output<FilterExpr | null>();
  readonly cancel = output<void>();

  protected readonly MAX_LEVEL = MAX_LEVEL;

  /** Bearbeiteter Baum; wird beim Öffnen aus dem Ausdruck aufgebaut. */
  private readonly tree = signal<GroupNode>(this.buildTree(this.value()));
  protected readonly root = computed(() => this.tree());

  protected readonly filterFields = computed(() => this.fields().filter((f) => !f.noFilter));

  protected field(key: string): ListField<T> | undefined {
    return this.fields().find((f) => f.key === key);
  }

  protected opsFor(key: string): string[] {
    const f = this.field(key);
    if (!f) return [];
    if (f.type === 'number' || f.type === 'date') {
      if (f.levels && f.valueText) return ['=', '<>', '<', '>', '<=', '>=', ...BLANK_OPS];
      return ['=', '<>', '<', '>', '<=', '>=', 'between', ...BLANK_OPS];
    }
    if (isMulti(f)) return ['contains', 'notcontains', ...BLANK_OPS];
    return ['=', '<>', '<', '>', '<=', '>=', 'contains', 'notcontains', 'startswith', 'endswith', ...BLANK_OPS];
  }

  protected opLabel(op: string): string {
    return OP_LABEL[op] ?? op;
  }

  protected isBlank(op: string): boolean {
    return BLANK_OPS.includes(op);
  }

  protected lookupFor(item: CondNode): readonly string[] | null {
    const f = this.field(item.field);
    if (!f || f.type !== 'string' || isMulti(f)) return null;
    const values = f.order ?? this.options()[f.key];
    return values && values.length > 0 ? values : null;
  }

  protected dateText(v: unknown): string {
    return v instanceof Date ? toIsoDate(v) : '';
  }

  protected dateValue(text: string): Date | null {
    return parseIsoDate(text);
  }

  protected numberOrNull(text: string): number | null {
    if (text === '' || text === undefined || text === null) return null;
    const n = Number(text);
    return Number.isFinite(n) ? n : null;
  }

  protected setValue(item: CondNode, which: 'value' | 'value2', value: unknown): void {
    item[which] = value;
  }

  protected setField(item: CondNode, key: string): void {
    item.field = key;
    const ops = this.opsFor(key);
    if (!ops.includes(item.op)) item.op = ops[0] ?? '=';
    item.value = null;
    item.value2 = null;
  }

  protected toggleNegate(node: Node): void {
    node.negated = !node.negated;
  }

  protected setGroupOp(group: GroupNode, op: string): void {
    group.op = op === 'or' ? 'or' : 'and';
  }

  protected addCondition(group: GroupNode): void {
    const first = this.filterFields()[0];
    group.items.push({ kind: 'cond', id: newId(), field: first?.key ?? '', op: this.opsFor(first?.key ?? '')[0] ?? '=', value: null, value2: null, negated: false });
  }

  protected addGroup(group: GroupNode): void {
    const first = this.filterFields()[0];
    group.items.push({
      kind: 'group',
      id: newId(),
      op: 'and',
      negated: false,
      items: [{ kind: 'cond', id: newId(), field: first?.key ?? '', op: this.opsFor(first?.key ?? '')[0] ?? '=', value: null, value2: null, negated: false }],
    });
  }

  protected remove(node: Node): void {
    const parent = this.findParent(this.tree(), node.id);
    if (parent) parent.items = parent.items.filter((i) => i.id !== node.id);
    this.tree.set({ ...this.tree() });
  }

  protected clean(): FilterExpr | null {
    return toExpr(this.tree());
  }

  private findParent(group: GroupNode, id: number): GroupNode | null {
    for (const item of group.items) {
      if (item.id === id) return group;
      if (item.kind === 'group') {
        const found = this.findParent(item, id);
        if (found) return found;
      }
    }
    return null;
  }

  private buildTree(expr: FilterExpr | null): GroupNode {
    const root = fromExpr(expr, this.fields());
    if (root.kind === 'group' && !root.negated) return root;
    return { kind: 'group', id: newId(), op: 'and', items: [root], negated: false };
  }
}

