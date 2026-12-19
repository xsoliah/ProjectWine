import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { errorMessage } from '../../core/errors';
import { TASTINGS_SWITCH, SectionSwitch } from '../../shared/section-switch';
import {
  MAX_MEAL_LENGTH,
  PairingService,
  WineSuggestionView,
  normalizeMeal,
  toSuggestionView,
} from '../../core/pairing';

/** "Wein zum Essen": the user types a meal and gets up to three wines from their own cellar. Nothing is stored. */
@Component({
  selector: 'app-food-search',
  imports: [SectionSwitch, FormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './food-search.css',
  template: `
    <div class="page stack">
      <app-section-switch label="Proben" [items]="sectionSwitch" current="/food" />
      <div class="page-head">
        <h1>Wein zum Essen</h1>
      </div>

      <p class="muted">
        Sag, was auf den Tisch kommt – du bekommst bis zu drei passende Weine aus deinem Keller vorgeschlagen.
      </p>

      @if (available() === false) {
        <div class="banner" role="status">
          Diese Funktion ist nicht eingerichtet: Auf dem Server ist kein Anthropic-API-Schlüssel hinterlegt.
        </div>
      }

      <form class="panel stack" (ngSubmit)="search()">
        <div class="field">
          <label for="meal">Essen</label>
          <input id="meal" name="meal" autocomplete="off" [maxlength]="maxLength"
            placeholder="z. B. Rinderbraten mit Rotwein-Jus"
            [disabled]="busy() || available() === false"
            [ngModel]="meal()" (ngModelChange)="onMealChange($event)" />
        </div>
        @if (hint(); as text) {
          <p class="field-error" role="alert">{{ text }}</p>
        }
        <div class="row">
          <button type="submit" class="btn btn-primary" [disabled]="busy() || available() !== true">
            {{ busy() ? 'Wird gesucht …' : 'Wein vorschlagen' }}
          </button>
          @if (busy()) {
            <span class="muted" role="status">Der Sommelier überlegt …</span>
          }
        </div>
      </form>

      @if (error(); as text) {
        <div class="banner error" role="alert">
          {{ text }}
          <button type="button" class="btn btn-small" [disabled]="busy()" (click)="search()">Erneut versuchen</button>
        </div>
      }

      @if (result(); as view) {
        @if (view.rows.length > 0) {
          <ul class="results" aria-label="Vorgeschlagene Weine">
            @for (row of view.rows; track row.id) {
              <li class="panel">
                <h2><a [routerLink]="row.link">{{ row.title }}</a></h2>
                @if (row.producer) {
                  <p class="muted producer">{{ row.producer }}</p>
                }
                <p>{{ row.reason }}</p>
              </li>
            }
          </ul>
        } @else {
          <div class="empty" role="status">
            <p>{{ view.emptyNote }}</p>
          </div>
        }
      }
    </div>
  `,
})
export class FoodSearch {
  protected readonly sectionSwitch = TASTINGS_SWITCH;
  private readonly pairing = inject(PairingService);

  protected readonly maxLength = MAX_MEAL_LENGTH;
  protected readonly meal = signal('');
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly hint = signal<string | null>(null);
  protected readonly result = signal<WineSuggestionView | null>(null);
  /** null until the status is known; false shows the "not set up" notice and disables the form. */
  protected readonly available = signal<boolean | null>(null);
  protected readonly canSearch = computed(() => this.available() === true && !this.busy());

  constructor() {
    this.pairing.available().then(
      (available) => this.available.set(available),
      (error: unknown) => {
        this.available.set(true); // unknown: let the user try; a real failure shows up on the request
        this.error.set(errorMessage(error));
      },
    );
  }

  protected onMealChange(value: string): void {
    this.meal.set(value);
    if (this.hint()) this.hint.set(null);
  }

  protected async search(): Promise<void> {
    if (!this.canSearch()) return;
    const meal = normalizeMeal(this.meal());
    if (meal === '') {
      this.hint.set('Bitte gib ein Essen ein.');
      return;
    }

    this.hint.set(null);
    this.error.set(null);
    this.result.set(null); // an earlier result does not belong to this request
    this.busy.set(true);
    try {
      this.result.set(toSuggestionView(await this.pairing.wineForMeal(meal)));
    } catch (error) {
      // The input stays as typed so the same request can be sent again.
      this.error.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }
}
