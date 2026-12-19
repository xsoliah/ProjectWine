import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { CATALOG_SEARCH_DELAY, catalogActionLabel, catalogSubtitle, shouldSearchCatalog } from '../core/catalog';
import { errorMessage } from '../core/errors';
import { AuthImage } from '../core/images';
import { CatalogWine, Wine } from '../core/models';
import { ToastService } from '../core/toast.service';
import { LatestRequest } from './latest-request';
import { Stepper } from './stepper';
import { TypeBadge } from './type-badge';

/**
 * Searches the shared wine catalog (all users' wines) before anything new is captured. A hit is taken into the own
 * cellar without a photo: the master data and the label of the catalog wine apply.
 */
@Component({
  selector: 'app-catalog-search',
  imports: [FormsModule, AuthImage, Stepper, TypeBadge],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="panel stack" aria-label="Im Weinkatalog suchen">
      <div class="field">
        <label for="catalog-q">Im Weinkatalog suchen</label>
        <input id="catalog-q" name="catalog-q" type="search" autocomplete="off"
          placeholder="Weingut, Wein oder Jahrgang" [ngModel]="text()" (ngModelChange)="type($event)" />
        <p class="muted hint">{{ mode() === 'pick' ? 'Alle Weine, die schon jemand erfasst hat.' : 'Alle Weine, die schon jemand erfasst hat – ohne Foto übernehmen.' }}</p>
      </div>
      @if (searched() && hits().length === 0) {
        <p class="muted" role="status">Kein Wein im Katalog gefunden.</p>
        @if (mode() === 'pick') {
          <button type="button" class="btn" (click)="notFound.emit(text().trim())">Trotzdem weiter mit „{{ text().trim() }}“</button>
        }
      }
      @if (hits().length > 0) {
        <ul class="hits" aria-label="Katalogtreffer">
          @for (hit of hits(); track hit.id) {
            <li [attr.data-type]="hit.type" [class.open]="chosen()?.id === hit.id">
              <button type="button" class="hit" (click)="choose(hit)" [attr.aria-expanded]="chosen()?.id === hit.id">
                @if (hit.labelImageId) {
                  <img class="thumb" [appAuthImage]="hit.labelImageId" [alt]="'Etikett von ' + hit.name" loading="lazy" />
                } @else {
                  <span class="thumb empty" aria-hidden="true"></span>
                }
                <span class="text">
                  <strong>{{ hit.name }}</strong>
                  <span class="muted">{{ subtitle(hit) }}</span>
                  @if (hit.ownWineId) { <span class="own">In deinem Keller: {{ hit.ownQuantity }}</span> }
                </span>
                <app-type-badge [type]="hit.type" />
              </button>
              @if (mode() === 'take' && chosen()?.id === hit.id) {
                <div class="row take">
                  <app-stepper [(value)]="bottles" label="Anzahl Flaschen" />
                  <button type="button" class="btn btn-primary" [disabled]="busy()" (click)="take(hit)">{{ action(hit) }}</button>
                </div>
              }
            </li>
          }
        </ul>
      }
    </section>
  `,
  styles: `
    .hint { margin: var(--space-1) 0 0; font-size: 0.875rem; }
    .hits { list-style: none; margin: 0; padding: 0; display: grid; gap: var(--space-2); }
    .hits li { border-left: 6px solid var(--type-color); border-radius: var(--radius-s); background: var(--surface-2); }
    .hit { display: flex; align-items: center; gap: var(--space-3); width: 100%; padding: var(--space-2); background: none;
      border: 0; text-align: left; color: inherit; font: inherit; cursor: pointer; }
    .text { display: grid; flex: 1; min-width: 0; }
    .own { font-size: 0.875rem; color: var(--accent); }
    .thumb { width: 2.5rem; height: 3.33rem; object-fit: cover; border-radius: 3px; flex: none; }
    .thumb.empty { background: var(--line); opacity: 0.4; }
    .take { padding: 0 var(--space-2) var(--space-2); }
  `,
})
export class CatalogSearch {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly latest = new LatestRequest();
  private timer: ReturnType<typeof setTimeout> | undefined;

  /** The cellar entry after taking a catalog wine (or adding bottles to the own entry). */
  readonly taken = output<{ wine: Wine; added: number }>();
  /** 'take' adds a hit to the cellar right here; 'pick' only reports the chosen catalog wine. */
  readonly mode = input<'take' | 'pick'>('take');
  /** Pick mode: the chosen catalog wine. */
  readonly picked = output<CatalogWine>();
  /** Pick mode: nothing found, the user continues with the typed text. */
  readonly notFound = output<string>();

  protected readonly text = signal('');
  protected readonly hits = signal<CatalogWine[]>([]);
  protected readonly searched = signal(false);
  protected readonly chosen = signal<CatalogWine | null>(null);
  protected readonly bottles = signal(1);
  protected readonly busy = signal(false);

  protected readonly subtitle = catalogSubtitle;
  protected readonly action = catalogActionLabel;

  protected type(value: string): void {
    this.text.set(value);
    clearTimeout(this.timer);
    if (!shouldSearchCatalog(value)) {
      this.latest.cancel();
      this.hits.set([]);
      this.searched.set(false);
      return;
    }
    this.timer = setTimeout(() => {
      void this.latest.run(() => this.api.searchCatalog({ text: value.trim() }), (hits) => {
        this.hits.set(hits);
        this.searched.set(true);
        this.chosen.set(null);
      });
    }, CATALOG_SEARCH_DELAY);
  }

  protected choose(hit: CatalogWine): void {
    if (this.mode() === 'pick') {
      this.picked.emit(hit);
      return;
    }
    this.chosen.set(this.chosen()?.id === hit.id ? null : hit);
    this.bottles.set(1);
  }

  protected async take(hit: CatalogWine): Promise<void> {
    this.busy.set(true);
    try {
      const added = this.bottles();
      const wine = await this.api.addCatalogWineToCellar(hit.id, { quantity: added, purchasePrice: null, notes: null });
      this.toast.info(hit.ownWineId ? 'Flaschen hinzugefügt.' : 'Wein aus dem Katalog übernommen.');
      this.taken.emit({ wine, added });
    } catch (error) {
      this.toast.error(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }
}
