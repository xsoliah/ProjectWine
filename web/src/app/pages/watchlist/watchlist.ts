import { ChangeDetectionStrategy, Component, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { CaptureCountsService } from '../../core/capture-counts.service';
import { catalogSubtitle } from '../../core/catalog';
import { ConfirmService } from '../../core/confirm.service';
import { errorMessage } from '../../core/errors';
import { AuthImage } from '../../core/images';
import { WINE_TYPES } from '../../core/labels';
import { CaptureDetail, WatchlistEntry, WineType } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { Icon } from '../../shared/icon';
import { TypeBadge } from '../../shared/type-badge';
import { watchlistWine } from '../add-wine/add-wine.logic';

/** The private watchlist ("Merkliste"): wines to remember, newest first; `?draft=` takes over a finished photo draft. */
@Component({
  selector: 'app-watchlist',
  imports: [FormsModule, RouterLink, AuthImage, Icon, TypeBadge],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './watchlist.css',
  template: `
    <div class="page stack">
      <div class="page-head">
        <h1>Merkliste</h1>
        <a class="btn btn-primary" routerLink="/add"><app-icon name="plus" /> Wein merken</a>
      </div>

      @if (draftDetail(); as d) {
        <form class="panel stack" aria-label="Entwurf übernehmen" (ngSubmit)="takeDraft(d)">
          <h2>Entwurf auf die Merkliste</h2>
          <div class="row">
            @if (d.summary.labelPreviewImageId ?? d.summary.frontImageId; as img) {
              <img class="label" [appAuthImage]="img" alt="Etikett des Entwurfs" />
            }
            <div class="stack grow">
              <div class="field">
                <label for="d-name">Wein</label>
                <input id="d-name" name="name" required [(ngModel)]="draftName" />
              </div>
              <div class="field">
                <label for="d-producer">Weingut</label>
                <input id="d-producer" name="producer" [(ngModel)]="draftProducer" />
              </div>
              <div class="row">
                <div class="field">
                  <label for="d-vintage">Jahrgang</label>
                  <input id="d-vintage" name="vintage" type="number" inputmode="numeric" [(ngModel)]="draftVintage" />
                </div>
                <div class="field">
                  <label for="d-type">Typ</label>
                  <select id="d-type" name="type" [(ngModel)]="draftType">
                    @for (t of types; track t.value) { <option [value]="t.value">{{ t.label }}</option> }
                  </select>
                </div>
              </div>
            </div>
          </div>
          <div class="row">
            <button type="submit" class="btn btn-primary" [disabled]="busy() || draftName().trim() === ''">Auf die Merkliste</button>
            <button type="button" class="btn-link" (click)="closeDraft()">Abbrechen</button>
          </div>
        </form>
      }

      @if (loading()) {
        <p class="muted" role="status">Lädt …</p>
      } @else if (entries().length === 0) {
        <section class="panel empty">
          <p><strong>Noch nichts gemerkt.</strong></p>
          <p class="muted">Über „Hinzufügen“ suchst oder scannst du einen Wein und wählst dann „Merken“.</p>
        </section>
      } @else {
        <ul class="entries" aria-label="Gemerkte Weine">
          @for (e of entries(); track e.id) {
            <li class="panel" [attr.data-type]="e.wine.type">
              <div class="head">
                @if (e.wine.labelImageId) {
                  <img class="label" [appAuthImage]="e.wine.labelImageId" [alt]="'Etikett von ' + e.wine.name" loading="lazy" />
                } @else {
                  <span class="label empty" aria-hidden="true"><app-icon name="bottle" /></span>
                }
                <div class="text">
                  <strong>{{ e.wine.name }}</strong>
                  <span class="muted">{{ subtitle(e.wine) }}</span>
                  <app-type-badge [type]="e.wine.type" />
                  @if (e.wine.ownWineId) { <span class="own">In deinem Keller: {{ e.wine.ownQuantity }}</span> }
                </div>
              </div>
              @if (editing() === e.id) {
                <form class="stack note-edit" (ngSubmit)="saveNote(e)">
                  <div class="field">
                    <label [for]="'note-' + e.id">Notiz</label>
                    <input [id]="'note-' + e.id" name="note" maxlength="500" autofocus [(ngModel)]="noteText" placeholder="z. B. beim Händler um die Ecke" />
                  </div>
                  <div class="row">
                    <button type="submit" class="btn btn-small btn-primary" [disabled]="busy()">Speichern</button>
                    <button type="button" class="btn-link" (click)="editing.set(null)">Abbrechen</button>
                  </div>
                </form>
              } @else if (e.note) {
                <p class="note">{{ e.note }}</p>
              }
              <div class="row tools">
                <a class="btn btn-small btn-primary" routerLink="/add" [queryParams]="{ catalogWine: e.wine.id, purpose: 'store' }">Einlagern</a>
                <a class="btn btn-small" routerLink="/tastings/new" [queryParams]="{ catalogWine: e.wine.id }">Verkosten</a>
                <button type="button" class="btn btn-small" (click)="editNote(e)">{{ e.note ? 'Notiz ändern' : 'Notiz' }}</button>
                <button type="button" class="btn btn-small" [disabled]="busy()" (click)="remove(e)">Entfernen</button>
              </div>
            </li>
          }
        </ul>
      }
    </div>
  `,
})
export class Watchlist {
  /** Query parameter `?draft=`: a finished photo draft with the target "Merkliste". */
  readonly draft = input<string>();

  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly counts = inject(CaptureCountsService);

  protected readonly types = WINE_TYPES;
  protected readonly subtitle = catalogSubtitle;
  protected readonly entries = signal<WatchlistEntry[]>([]);
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly editing = signal<string | null>(null);
  protected readonly noteText = signal('');

  protected readonly draftDetail = signal<CaptureDetail | null>(null);
  protected readonly draftName = signal('');
  protected readonly draftProducer = signal('');
  protected readonly draftVintage = signal<number | null>(null);
  protected readonly draftType = signal<WineType>('Red');

  constructor() {
    void this.load();
    effect(() => {
      const id = this.draft();
      untracked(() => void this.loadDraft(id));
    });
  }

  protected editNote(e: WatchlistEntry): void {
    this.noteText.set(e.note ?? '');
    this.editing.set(e.id);
  }

  protected async saveNote(e: WatchlistEntry): Promise<void> {
    await this.run(async () => {
      const updated = await this.api.updateWatchlistNote(e.id, this.noteText().trim() || null);
      this.entries.update((list) => list.map((x) => (x.id === e.id ? updated : x)));
      this.editing.set(null);
    });
  }

  protected async remove(e: WatchlistEntry): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'Von der Merkliste entfernen?',
      message: `„${e.wine.name}“ wird von deiner Merkliste entfernt.`,
      confirmLabel: 'Entfernen',
    });
    if (!ok) return;
    await this.run(async () => {
      await this.api.removeFromWatchlist(e.id);
      this.entries.update((list) => list.filter((x) => x.id !== e.id));
    });
  }

  protected async takeDraft(d: CaptureDetail): Promise<void> {
    await this.run(async () => {
      const entry = await this.api.addToWatchlist({
        wine: watchlistWine({
          name: this.draftName(),
          producer: this.draftProducer(),
          vintage: this.draftVintage(),
          type: this.draftType(),
          barcode: d.barcode?.value ?? null,
        }),
        fromCaptureId: d.summary.id,
      });
      this.entries.update((list) => [entry, ...list]);
      this.toast.info('Auf die Merkliste gesetzt.');
      void this.counts.refresh();
      this.closeDraft();
    });
  }

  protected closeDraft(): void {
    this.draftDetail.set(null);
    void this.router.navigate([], { queryParams: {} });
  }

  private async load(): Promise<void> {
    try {
      this.entries.set(await this.api.listWatchlist());
    } catch (error) {
      this.toast.error(errorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  private async loadDraft(id: string | undefined): Promise<void> {
    if (!id) {
      this.draftDetail.set(null);
      return;
    }
    try {
      const d = await this.api.getCapture(id);
      if (d.summary.status !== 'Ready') {
        this.toast.error('Dieser Entwurf ist noch nicht fertig recherchiert.');
        return;
      }
      this.draftName.set(d.name?.value ?? '');
      this.draftProducer.set(d.producer?.value ?? '');
      this.draftVintage.set(d.vintage?.value ?? null);
      this.draftType.set(d.type?.value ?? 'Red');
      this.draftDetail.set(d);
    } catch (error) {
      this.toast.error(errorMessage(error));
    }
  }

  private async run(action: () => Promise<void>): Promise<void> {
    this.busy.set(true);
    try {
      await action();
    } catch (error) {
      this.toast.error(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }
}
