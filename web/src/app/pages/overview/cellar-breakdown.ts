import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { FilterExpr, serializeFilter } from '../../core/filter-expr';
import { formatNumber } from '../../core/list-model';
import { Wine } from '../../core/models';
import { StatList } from '../../shared/stat-blocks';
import { RackCard, cellarStats } from '../cellar/cellar.stats';
import { cellarFields } from '../cellar/cellar.views';

/** Inhalt der Regale und Verteilung nach Trinkfenster; ein Tipp öffnet die gefilterte Keller-Tabelle. */
@Component({
  selector: 'app-cellar-breakdown',
  imports: [StatList],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './cellar-breakdown.css',
  template: `
    <div class="breakdown">
      @if (stats().racks.length > 0) {
        <section aria-labelledby="stat-racks">
          <h2 id="stat-racks">Regale</h2>
          <ul class="racks">
            @for (card of stats().racks; track card.key) {
              <li>
                <button type="button" class="rack" [attr.aria-label]="cardLabel(card)" (click)="open(card.filter)">
                  <span class="rack-head">
                    <span class="rack-name">{{ card.name }}</span>
                    <span class="rack-bottles">{{ bottles(card.bottles) }} Fl.</span>
                  </span>
                  <span class="rack-value">{{ money(card) }}</span>
                  <span class="rack-line">
                    @for (t of card.types; track t.label) {
                      <span class="pill">{{ t.label }} {{ t.bottles }}</span>
                    }
                  </span>
                  <span class="rack-line soft">
                    @for (r of card.regions; track r.label) {
                      <span>{{ r.label }} {{ r.bottles }}</span>
                    }
                    @if (card.regionsMore > 0) {
                      <span>+ {{ card.regionsMore }} weitere</span>
                    }
                  </span>
                </button>
              </li>
            }
          </ul>
        </section>
      }

      <app-stat-list title="Trinkfenster" [rows]="stats().byWindow" [showValue]="true" (open)="open($event)" />
    </div>
  `,
})
export class CellarBreakdown {
  private readonly router = inject(Router);

  readonly wines = input.required<readonly Wine[]>();
  readonly year = input.required<number>();

  protected readonly stats = computed(() => cellarStats(this.wines(), this.year()));
  private readonly fields = computed(() => cellarFields(this.year()));

  /** Keller-Tabelle mit der Bedingung der angetippten Karte oder Zeile. */
  protected open(filter: FilterExpr | null): void {
    void this.router.navigate(['/cellar'], {
      queryParams: { view: 'table', f: serializeFilter(filter, this.fields()) },
    });
  }

  protected bottles(n: number): string {
    return formatNumber('integer', n);
  }

  protected money(card: RackCard): string {
    return card.value === null ? 'Wert unbekannt' : formatNumber('currency', card.value);
  }

  protected cardLabel(card: RackCard): string {
    return `${card.name}: ${card.bottles} Flaschen, ${this.money(card)}. In der Tabelle anzeigen`;
  }
}
