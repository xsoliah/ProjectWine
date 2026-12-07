import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { FilterExpr } from '../../core/filter-expr';
import { Tasting } from '../../core/models';
import { StatList, StatTiles } from '../../shared/stat-blocks';
import { tastingStats } from './tastings.stats';

/** Statistik des Verkostungsbuchs: Kennzahlen und Aufteilungen der (gefilterten) Einträge. */
@Component({
  selector: 'app-tastings-stats',
  imports: [StatTiles, StatList],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .stats {
      display: grid;
      gap: var(--space-5);
    }
    .lists {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr));
      align-items: start;
      gap: var(--space-5);
    }
  `,
  template: `
    <div class="stats">
      <app-stat-tiles [tiles]="stats().tiles" />
      <div class="lists">
        <app-stat-list title="Nach Jahr" unit="Verkostungen" [rows]="stats().byYear" (open)="drill.emit($event)" />
        <app-stat-list title="Nach Herkunft" unit="Verkostungen" [rows]="stats().bySource" (open)="drill.emit($event)" />
        <app-stat-list title="Nach Weinart" unit="Verkostungen" [rows]="stats().byType" (open)="drill.emit($event)" />
        <app-stat-list title="Nach Rebsorte" unit="Verkostungen" [rows]="stats().byGrape" (open)="drill.emit($event)" />
        <app-stat-list title="Nach Bewertung" unit="Verkostungen" [rows]="stats().byRating" (open)="drill.emit($event)" />
      </div>
    </div>
  `,
})
export class TastingsStats {
  readonly tastings = input.required<readonly Tasting[]>();
  readonly drill = output<FilterExpr | null>();

  protected readonly stats = computed(() => tastingStats(this.tastings()));
}
