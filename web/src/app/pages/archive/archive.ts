import { ChangeDetectionStrategy, Component, computed, inject, resource } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { errorMessage } from '../../core/errors';
import { distinctOptions } from '../../core/list-options';
import { ListViewState } from '../../core/list-view-state';
import { ArchiveEntry } from '../../core/models';
import { ArchiveEntryItem } from '../../shared/archive-entry-item';
import { ListTable } from '../../shared/list-table';
import { ArchiveStats } from './archive-stats';
import { ListFilter } from '../../shared/list-filter';
import { ViewSwitch } from '../../shared/view-switch';
import { ARCHIVE_LEGACY, archiveFields } from './archive.views';

@Component({
  selector: 'app-archive',
  imports: [ArchiveEntryItem, ViewSwitch, ListFilter, ListTable, ArchiveStats, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page page-wide stack">
      <div class="page-head"><h1>Archiv</h1></div>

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

      @if (focusId()) {
        <div class="banner" role="status">
          Eintrag aus dem Verkostungsbuch
          <a class="btn-link" routerLink="/tastings">Zurück zu den Verkostungen</a>
          <button type="button" class="btn-link" (click)="showAll()">Alle Einträge zeigen</button>
        </div>
      }

      @if (loading()) {
        <p class="muted" role="status">Archiv wird geladen …</p>
      } @else if (focusId()) {
        <div class="stack">
          @for (entry of focused(); track entry.id) {
            <app-archive-entry-item [entry]="entry" (changed)="list.reload()" />
          } @empty {
            <div class="empty"><h2>Eintrag nicht mehr vorhanden</h2></div>
          }
        </div>
      } @else if (view.view() === 'stats') {
        @if (entries().length === 0 && view.filtered()) {
          <div class="empty">
            <h2>Keine passenden Einträge</h2>
            <p>Ändere die Filter.</p>
            <button type="button" class="btn" (click)="view.reset()">Filter zurücksetzen</button>
          </div>
        } @else {
          <app-archive-stats [entries]="entries()" (drill)="view.drill($event)" />
        }
      } @else if (entries().length === 0 && !error() && view.view() === 'tiles') {
        @if (view.filtered()) {
          <div class="empty">
            <h2>Keine passenden Einträge</h2>
            <p>Ändere die Filter.</p>
            <button type="button" class="btn" (click)="view.reset()">Filter zurücksetzen</button>
          </div>
        } @else {
          <div class="empty">
            <h2>Noch nichts im Archiv</h2>
            <p>Getrunkene, verkaufte und verschenkte Weine erscheinen hier.</p>
          </div>
        }
      } @else if (view.view() === 'table') {
        @defer {
          <app-list-table [rows]="allEntries()" [fields]="fields" [filter]="view.activeFilter()" [link]="link"
            storageId="archive" label="Archiv" fileName="archiv.csv" (filterChange)="view.setFilter($event)" />
        } @placeholder {
          <p class="muted" role="status">Tabelle wird geladen …</p>
        }
      } @else {
        <div class="stack">
          @for (entry of entries(); track entry.id) {
            <app-archive-entry-item [entry]="entry" (changed)="list.reload()" />
          }
        </div>
      }
    </div>
  `,
})
export class Archive {
  private readonly api = inject(ApiService);

  protected readonly fields = archiveFields();

  protected readonly view = new ListViewState<ArchiveEntry>({
    id: 'archive',
    fields: this.fields,
    legacy: ARCHIVE_LEGACY,
  });

  protected readonly list = resource({ loader: () => this.api.listArchive(null) });

  protected readonly allEntries = computed(() => (this.list.hasValue() ? this.list.value() : []));
  protected readonly entries = computed(() => this.view.apply(this.allEntries()));
  protected readonly options = computed(() => distinctOptions(this.fields, this.allEntries()));
  protected readonly loading = computed(() => this.list.isLoading() && !this.list.hasValue());
  protected readonly error = computed(() => {
    const error = this.list.error();
    return error ? errorMessage(error) : null;
  });

  protected link = (entry: ArchiveEntry): unknown[] => ['/wines', entry.wineId];

  private readonly router = inject(Router);

  /** `?entry=<id>`: nur dieser Eintrag (Sprung aus dem Verkostungsbuch zum Bearbeiten einer Kellerflasche). */
  protected readonly focusId = toSignal(inject(ActivatedRoute).queryParamMap.pipe(map((p) => p.get('entry'))), {
    initialValue: null,
  });
  protected readonly focused = computed(() => this.allEntries().filter((e) => e.id === this.focusId()));

  protected showAll(): void {
    this.router.navigate([], { queryParams: { entry: null }, queryParamsHandling: 'merge' });
  }
}
