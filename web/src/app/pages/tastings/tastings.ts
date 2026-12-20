import { ChangeDetectionStrategy, Component, computed, inject, resource, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { errorMessage } from '../../core/errors';
import { distinctOptions } from '../../core/list-options';
import { ListViewState } from '../../core/list-view-state';
import { Tasting } from '../../core/models';
import { SOURCE_CELLAR, alcoholText, formatTastedAt, grapeText, isFromCellar, tastingTitle } from '../../core/tasting';
import { AuthImage } from '../../core/images';
import { Icon } from '../../shared/icon';
import { ListFilter } from '../../shared/list-filter';
import { ListTable } from '../../shared/list-table';
import { StarRating } from '../../shared/star-rating';
import { ViewSwitch } from '../../shared/view-switch';
import { tastingFields } from './tastings.views';
import { TASTINGS_SWITCH, SectionSwitch } from '../../shared/section-switch';
import { TastingsStats } from './tastings-stats';

/** Das Verkostungsbuch: Liste (Kacheln oder Tabelle) und Statistik der verkosteten Weine. */
@Component({
  selector: 'app-tastings',
  imports: [SectionSwitch, RouterLink, Icon, ViewSwitch, ListFilter, ListTable, TastingsStats, StarRating, AuthImage],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .tastings { display: grid; gap: var(--space-3); margin: 0; padding: 0; list-style: none; }
    .tasting { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: var(--space-2) var(--space-4); align-items: start; }
    .tasting h2 { margin: 0; font-size: 1.125rem; }
    .meta { margin: 0; color: var(--ink-soft); font-size: 0.9375rem; }
    .when { color: var(--ink-soft); font-size: 0.8125rem; font-variant-numeric: tabular-nums; }
    .note { grid-column: 1 / -1; margin: 0; }
    .main { display: flex; gap: var(--space-3); align-items: start; min-width: 0; }
    .label { width: 3rem; height: 4rem; object-fit: cover; border-radius: var(--radius-s); flex: none; }
    .side { display: grid; justify-items: end; gap: var(--space-2); }
    .source { padding: 0 var(--space-2); border: 1px solid currentColor; border-radius: var(--radius-s); color: var(--ink-soft); font-size: 0.75rem; }
    .head-actions { display: flex; flex-wrap: wrap; gap: var(--space-2); }
    .tasting h2 { overflow-wrap: anywhere; }
    @media (max-width: 599px) {
      .stack { grid-template-columns: minmax(0, 1fr); }
      .page-head { flex-wrap: wrap; }
      .tasting { grid-template-columns: minmax(0, 1fr); }
      .label { width: 4rem; height: 5.25rem; }
      .side { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2) var(--space-3); }
      .side .when { margin-inline-start: auto; }
      .side .btn-small { flex: 1 0 100%; min-height: 2.75rem; justify-content: center; }
      .note { display: -webkit-box; -webkit-line-clamp: 3; line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
    }
  `,
  template: `
    <div class="page page-wide stack">
      <app-section-switch label="Proben" [items]="sectionSwitch" current="/tastings" />
      <div class="page-head">
        <h1>Verkostungen</h1>
        <div class="head-actions">
          @if (photoEnabled()) {
            <a class="btn" routerLink="/tastings/photo"><app-icon name="camera" /> Per Foto</a>
          }
          <a class="btn btn-primary" routerLink="/tastings/new"><app-icon name="plus" /> Verkostung erfassen</a>
        </div>
      </div>

      <div class="view-tools">
        <app-view-switch [view]="view.view()" (changed)="view.setView($event)" />
      </div>

      <app-list-filter [fields]="fields" [filter]="view.filter()" [on]="view.filterOn()" [options]="options()"
        (filterChange)="view.setFilter($event)" (toggle)="view.toggleFilter()" />

      @if (view.drilled() && view.view() !== 'stats') {
        <div class="banner" role="status">
          Aufgeschlüsselt: Einträge der angetippten Statistikzeile
          <button type="button" class="btn-link" (click)="view.endDrill()">Zurück zur Statistik</button>
        </div>
      }

      @if (error(); as text) {
        <div class="banner error" role="alert">
          {{ text }} <button type="button" class="btn-link" (click)="list.reload()">Erneut laden</button>
        </div>
      }

      @if (loading()) {
        <p class="muted" role="status">Verkostungsbuch wird geladen …</p>
      } @else if (allEntries().length === 0 && !error()) {
        <div class="empty">
          <app-icon name="glass" />
          <h2>Noch keine Verkostung</h2>
          <p>Halte hier die Weine fest, die du auf Verkostungen probierst – mit Bewertung und Zeitpunkt. Getrunkene Flaschen aus deinem Keller erscheinen hier automatisch.</p>
          <div class="head-actions">
            @if (photoEnabled()) {
              <a class="btn" routerLink="/tastings/photo"><app-icon name="camera" /> Per Foto</a>
            }
            <a class="btn btn-primary" routerLink="/tastings/new">Von Hand erfassen</a>
          </div>
        </div>
      } @else if (view.view() === 'stats') {
        @if (entries().length === 0 && view.filtered()) {
          <div class="empty">
            <h2>Keine passenden Einträge</h2>
            <p>Ändere die Filter.</p>
            <button type="button" class="btn" (click)="view.reset()">Filter zurücksetzen</button>
          </div>
        } @else {
          <app-tastings-stats [tastings]="entries()" (drill)="view.drill($event)" />
        }
      } @else if (view.view() === 'table') {
        @defer {
          <app-list-table [rows]="allEntries()" [fields]="fields" [filter]="view.activeFilter()" [link]="link"
            storageId="tastings" label="Verkostungen" fileName="verkostungen.csv" (filterChange)="view.setFilter($event)" />
        } @placeholder {
          <p class="muted" role="status">Tabelle wird geladen …</p>
        }
      } @else if (entries().length === 0) {
        <div class="empty">
          <h2>Keine passenden Einträge</h2>
          <p>Ändere die Filter.</p>
          <button type="button" class="btn" (click)="view.reset()">Filter zurücksetzen</button>
        </div>
      } @else {
        <ul class="tastings">
          @for (t of entries(); track t.id) {
            <li class="panel tasting">
              <div class="main">
                @if (t.labelImageId) {
                  <img class="label" [appAuthImage]="t.labelImageId" [alt]="'Etikett von ' + title(t)" loading="lazy" />
                }
                <div>
                <h2>{{ title(t) }}</h2>
                <p class="meta">{{ meta(t) }}</p>
                @if (t.grapes.length > 0) { <p class="meta">{{ grapeNames(t) }}</p> }
                </div>
              </div>
              <div class="side">
                <app-star-rating [value]="t.rating" [readonly]="true" />
                @if (fromCellar(t)) { <span class="source">{{ cellarLabel }}</span> }
                <span class="when">{{ when(t) }}</span>
                @if (fromCellar(t)) {
                  <a class="btn btn-small" routerLink="/archive" [queryParams]="{ entry: t.archiveEntryId ?? t.id }"
                    [attr.aria-label]="title(t) + ' im Archiv bearbeiten'">
                    <app-icon name="edit" /> Im Archiv bearbeiten
                  </a>
                } @else {
                  <a class="btn btn-small" [routerLink]="['/tastings', t.id, 'edit']" [attr.aria-label]="title(t) + ' bearbeiten'">
                    <app-icon name="edit" /> Bearbeiten
                  </a>
                }
              </div>
              @if (t.note) { <p class="note">{{ t.note }}</p> }
            </li>
          }
        </ul>
      }
    </div>
  `,
})
export class Tastings {
  protected readonly sectionSwitch = TASTINGS_SWITCH;
  private readonly api = inject(ApiService);

  protected readonly fields = tastingFields();

  protected readonly view = new ListViewState<Tasting>({
    id: 'tastings',
    fields: this.fields,
  });

  protected readonly list = resource({ loader: () => this.api.listTastings() });
  protected readonly photoEnabled = signal(false);

  protected readonly allEntries = computed(() => (this.list.hasValue() ? this.list.value() : []));
  protected readonly entries = computed(() => this.view.apply(this.allEntries()));
  protected readonly options = computed(() => distinctOptions(this.fields, this.allEntries()));
  protected readonly loading = computed(() => this.list.isLoading() && !this.list.hasValue());
  protected readonly error = computed(() => {
    const error = this.list.error();
    return error ? errorMessage(error) : null;
  });

  constructor() {
    this.api.getCaptureQuota().then((q) => this.photoEnabled.set(q.enabled)).catch(() => this.photoEnabled.set(false));
  }

  /** Tabelle: Kellerflaschen führen ins Archiv (dort bearbeiten), eigene Verkostungen ins Formular. */
  protected link = (t: Tasting): unknown[] => (isFromCellar(t) ? ['/archive'] : ['/tastings', t.id, 'edit']);
  protected readonly cellarLabel = SOURCE_CELLAR;

  protected fromCellar(t: Tasting): boolean {
    return isFromCellar(t);
  }

  protected title(t: Tasting): string {
    return tastingTitle(t);
  }

  /** „Tenuta San Guido · 2021 · 13,5 % vol.“ (Weingut nur, wenn es nicht schon der Titel ist). */
  protected meta(t: Tasting): string {
    return [t.name ? t.producer : null, t.vintage, t.alcoholPercent === null ? null : `${alcoholText(t.alcoholPercent)} % vol.`]
      .filter((p) => p !== null && p !== '')
      .join(' · ');
  }

  protected grapeNames(t: Tasting): string {
    return grapeText(t.grapes);
  }

  protected when(t: Tasting): string {
    return formatTastedAt(t.tastedAt, isFromCellar(t));
  }
}
