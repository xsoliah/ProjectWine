import { ChangeDetectionStrategy, Component, ElementRef, input, output, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { wineTitle } from '../core/format';
import { RackSlot, Wine } from '../core/models';
import { FriendWine } from '../core/social';
import { Icon } from './icon';
import { TypeBadge } from './type-badge';

/** The longer details of the sheet (origin, grapes, drinking window, note), for own and for friends' wines. */
export interface SheetDetails {
  wineId: string;
  origin: string | null;
  grapes: { id: string; name: string; percent: number | null }[];
  drinkFrom: number | null;
  drinkUntil: number | null;
  notes: string | null;
}

export function wineDetails(wine: Wine): SheetDetails {
  const origin = [wine.country?.name, wine.region?.name].filter(Boolean).join(' / ');
  return { wineId: wine.id, origin: origin || null, grapes: wine.grapes, drinkFrom: wine.drinkFrom, drinkUntil: wine.drinkUntil, notes: wine.notes };
}

export function friendWineDetails(wine: FriendWine): SheetDetails {
  const origin = [wine.country, wine.region].filter(Boolean).join(' / ');
  return { wineId: wine.id, origin: origin || null, grapes: wine.grapes, drinkFrom: wine.drinkFrom, drinkUntil: wine.drinkUntil, notes: null };
}

/**
 * Description of the bottle a 3D view is zoomed onto: a low sheet at the bottom of the 3D area with the wine, its
 * position in the row and the actions, plus "previous/next bottle" buttons at the sides. The host is laid out by
 * the parent's 3D area (`position: relative`); the sheet and buttons are positioned inside it.
 */
@Component({
  selector: 'app-bottle-sheet',
  imports: [RouterLink, Icon, TypeBadge],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let f = slot();
    <button type="button" class="nav-btn prev" aria-label="Vorherige Flasche" [disabled]="!hasPrev()"
      (click)="step.emit('prev')"><app-icon name="back" /></button>
    <button type="button" class="nav-btn next" aria-label="Nächste Flasche" [disabled]="!hasNext()"
      (click)="step.emit('next')"><app-icon name="back" /></button>

    <section class="sheet" role="region" [attr.aria-label]="'Weinbeschreibung ' + label()">
      <div class="sheet-body" aria-live="polite">
        <h2 #title tabindex="-1">{{ f.wine.name }}</h2>
        <p class="sheet-meta">
          @if (f.wine.vintage !== null) { <strong>{{ f.wine.vintage }}</strong> }
          @if (f.wine.producer) { <span>{{ f.wine.producer }}</span> }
          <app-type-badge [type]="f.wine.type" />
        </p>
        @if (position(); as pos) {
          <p class="muted small">
            @if (rackName()) { {{ rackName() }} · }{{ columnWord() }} {{ f.column }} von {{ rackWidth() }} · Flasche {{ pos.rank }} von {{ pos.count }}
          </p>
        }
        @if (wine(); as w) {
          <dl class="sheet-facts">
            @if (w.origin) {
              <dt>Herkunft</dt>
              <dd>{{ w.origin }}</dd>
            }
            @if (w.grapes.length) {
              <dt>Rebsorten</dt>
              <dd>
                @for (g of w.grapes; track g.id; let last = $last) {
                  {{ g.name }}@if (g.percent !== null) { ({{ g.percent }} %) }@if (!last) { , }
                }
              </dd>
            }
            @if (w.drinkFrom !== null || w.drinkUntil !== null) {
              <dt>Trinkfenster</dt>
              <dd>
                @if (w.drinkFrom !== null) { ab {{ w.drinkFrom }} }
                @if (w.drinkUntil !== null) { bis {{ w.drinkUntil }} }
              </dd>
            }
            @if (w.notes) { <dt>Notiz</dt><dd>{{ w.notes }}</dd> }
          </dl>
        }
      </div>
      <div class="sheet-actions">
        @if (!readonly()) {
          <button type="button" class="btn btn-small" (click)="slotActions.emit(f)">Fach-Aktionen</button>
        }
        @if (wineLink(); as link) {
          <a class="btn btn-small" [routerLink]="link">Zum Wein</a>
        } @else {
          <button type="button" class="btn btn-small" (click)="wineRequested.emit(f.wine.id)">Zum Wein</button>
        }
        <button type="button" class="btn btn-small" (click)="closed.emit()">Zurück zur Reihe</button>
      </div>
    </section>
  `,
  styles: `
    :host {
      display: contents;
    }
    .sheet {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      z-index: 2;
      display: grid;
      grid-template-rows: minmax(0, 1fr) auto;
      /* Keep in step with FOCUS_INSET in rack-3d-look.ts: the camera frames the bottle above this height. */
      height: 28%;
      border-top: 1px solid var(--line);
      background: var(--surface);
      box-shadow: var(--shadow-lifted);
    }
    .sheet-body {
      overflow-y: auto;
      padding: var(--space-2) var(--space-3);
    }
    .sheet-body h2 {
      margin: 0;
      font-size: 1.05rem;
    }
    .sheet-body h2:focus {
      outline: none;
    }
    .sheet-meta {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--space-1) var(--space-2);
      margin: 0;
    }
    .sheet-facts {
      display: grid;
      grid-template-columns: auto 1fr;
      gap: 0 var(--space-3);
      margin: var(--space-1) 0 0;
      font-size: 0.875rem;
    }
    .sheet-facts dt {
      color: var(--ink-soft);
    }
    .sheet-facts dd {
      margin: 0;
    }
    .sheet-actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
      padding: var(--space-2) var(--space-3);
      border-top: 1px solid var(--line);
    }
    .nav-btn {
      position: absolute;
      /* Centre of the free area above the sheet. */
      top: 36%;
      z-index: 2;
      display: grid;
      place-items: center;
      width: 2.75rem;
      height: 2.75rem;
      padding: 0;
      transform: translateY(-50%);
      border: 1px solid var(--line);
      border-radius: 50%;
      background: color-mix(in srgb, var(--surface) 80%, transparent);
      color: var(--ink);
      cursor: pointer;
    }
    .nav-btn:disabled {
      opacity: 0.35;
      cursor: default;
    }
    .nav-btn.prev {
      left: var(--space-2);
    }
    .nav-btn.next {
      right: var(--space-2);
    }
    .nav-btn.next app-icon {
      display: inline-flex;
      transform: scaleX(-1);
    }
  `,
})
export class BottleSheet {
  readonly slot = input.required<RackSlot>();
  /** Longer details (origin, grapes, drinking window, note); null while loading or when it failed. */
  readonly wine = input<SheetDetails | null>(null);
  /** Number of places in the bottle's row (barrel layers differ). */
  readonly rackWidth = input.required<number>();
  /** "Spalte" in a rack, "Position" in a barrel layer. */
  readonly columnWord = input('Spalte');
  /** Shown before the position when the rack is not obvious from the page (cellar room). */
  readonly rackName = input<string | null>(null);
  /** Rank of the bottle among the occupied slots of its row. */
  readonly position = input<{ rank: number; count: number } | null>(null);
  readonly hasPrev = input(false);
  readonly hasNext = input(false);
  /** Somebody else's cellar: no slot actions. */
  readonly readonly = input(false);
  /** Router link of "Zum Wein"; without one the button asks the parent (`wineRequested`). */
  readonly wineLink = input<unknown[] | string | null>(null);

  readonly step = output<'prev' | 'next'>();
  readonly slotActions = output<RackSlot>();
  readonly closed = output<void>();
  readonly wineRequested = output<string>();

  private readonly title = viewChild.required<ElementRef<HTMLElement>>('title');

  protected label(): string {
    return wineTitle(this.slot().wine);
  }

  /** Moves the keyboard focus to the heading (when the sheet opens). */
  focusTitle(): void {
    this.title().nativeElement.focus();
  }
}
