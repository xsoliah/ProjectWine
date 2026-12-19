import { ChangeDetectionStrategy, Component, DestroyRef, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { cleanBarcode } from '../../core/barcode-flow';
import { readBarcodeFromImage } from '../../core/barcode-image-reader';
import { BarcodeScannerService, ScannerUnavailableError } from '../../core/barcode-scanner.service';
import { CAPTURE_CONSENT_KEY } from '../../core/capture';
import { catalogSubtitle } from '../../core/catalog';
import { ConfirmService } from '../../core/confirm.service';
import { errorMessage } from '../../core/errors';
import { AuthImage } from '../../core/images';
import { WINE_TYPES } from '../../core/labels';
import { CaptureQuota, CatalogWine, WineType } from '../../core/models';
import { preparePhoto } from '../../core/photo';
import { NO_RACK_HINT, PlacingRequest, decidePlacement } from '../../core/placement-flow';
import { StorageService } from '../../core/storage.service';
import { ToastService } from '../../core/toast.service';
import { CatalogSearch } from '../../shared/catalog-search';
import { Icon } from '../../shared/icon';
import { PlacementStep } from '../../shared/placement-step';
import { Stepper } from '../../shared/stepper';
import { TypeBadge } from '../../shared/type-badge';
import { PURPOSES, Purpose, captureTargetFor, nameFromText, parsePurpose, watchlistWine } from './add-wine.logic';

/** What the search found: a catalog wine, or only what the user gave (text, barcode or photo). */
type Found =
  | { kind: 'catalog'; wine: CatalogWine }
  | { kind: 'none'; text: string | null; barcode: string | null; photo: { blob: Blob; url: string } | null };

/**
 * The add flow behind the "Hinzufügen" tab: first find the wine (catalog search, barcode or label photo), then say why:
 * store it in the cellar, taste it or remember it on the watchlist.
 */
@Component({
  selector: 'app-add-wine',
  imports: [FormsModule, RouterLink, AuthImage, CatalogSearch, Icon, PlacementStep, Stepper, TypeBadge],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './add-wine.css',
  template: `
    <div class="page stack">
      <div class="page-head"><h1>Hinzufügen</h1></div>

      @if (found(); as f) {
        <section class="panel stack found" aria-label="Gefundener Wein">
          @if (f.kind === 'catalog') {
            <div class="wine" [attr.data-type]="f.wine.type">
              @if (f.wine.labelImageId) {
                <img class="label" [appAuthImage]="f.wine.labelImageId" [alt]="'Etikett von ' + f.wine.name" />
              } @else {
                <span class="label empty" aria-hidden="true"><app-icon name="bottle" /></span>
              }
              <div class="text">
                <h2>{{ f.wine.name }}</h2>
                <p class="muted">{{ subtitle(f.wine) }}</p>
                <app-type-badge [type]="f.wine.type" />
                @if (f.wine.ownWineId) { <p class="own">In deinem Keller: {{ f.wine.ownQuantity }}</p> }
              </div>
            </div>
          } @else {
            <div class="wine unknown">
              @if (f.photo) {
                <img class="label" [src]="f.photo.url" alt="Dein Etikettfoto" />
              } @else {
                <span class="label empty" aria-hidden="true"><app-icon name="bottle" /></span>
              }
              <div class="text">
                <h2>{{ f.text || (f.barcode ? 'Barcode ' + f.barcode : 'Neues Etikett') }}</h2>
                <p class="muted">Nicht im Weinkatalog. {{ f.photo ? 'Das Foto wird nach deiner Wahl recherchiert.' : 'Du erfasst ihn neu.' }}</p>
              </div>
            </div>
          }

          @if (purpose() === null) {
            <p class="question">Was möchtest du mit dem Wein machen?</p>
            <div class="purposes">
              @for (p of purposes; track p.value) {
                <button type="button" class="purpose" [class.primary]="p.value === 'store'" [disabled]="busy()" (click)="choose(p.value)">
                  <app-icon [name]="p.value === 'store' ? 'rack' : p.value === 'taste' ? 'glass' : 'list'" />
                  <strong>{{ p.label }}</strong>
                  <span class="muted">{{ p.hint }}</span>
                </button>
              }
            </div>
          } @else if (purpose() === 'store') {
            <div class="row">
              <app-stepper [(value)]="bottles" label="Anzahl Flaschen" />
              <button type="button" class="btn btn-primary" [disabled]="busy()" (click)="store()">
                {{ f.kind === 'catalog' && f.wine.ownWineId ? 'Flaschen hinzufügen' : 'Einlagern' }}
              </button>
            </div>
          } @else if (purpose() === 'watch' && f.kind === 'none' && !f.photo) {
            <form class="stack" (ngSubmit)="watchNew()">
              <div class="field">
                <label for="w-name">Wein</label>
                <input id="w-name" name="name" required [(ngModel)]="newName" />
              </div>
              <div class="field">
                <label for="w-producer">Weingut</label>
                <input id="w-producer" name="producer" [(ngModel)]="newProducer" />
              </div>
              <div class="row">
                <div class="field">
                  <label for="w-vintage">Jahrgang</label>
                  <input id="w-vintage" name="vintage" type="number" inputmode="numeric" min="1800" [(ngModel)]="newVintage" />
                </div>
                <div class="field">
                  <label for="w-type">Typ</label>
                  <select id="w-type" name="type" [(ngModel)]="newType">
                    @for (t of types; track t.value) { <option [value]="t.value">{{ t.label }}</option> }
                  </select>
                </div>
              </div>
              <button type="submit" class="btn btn-primary" [disabled]="busy() || newName().trim() === ''">Merken</button>
            </form>
          }

          <div class="row">
            @if (purpose() !== null) {
              <button type="button" class="btn-link" (click)="purpose.set(null)">Anderer Zweck</button>
            }
            <button type="button" class="btn-link" (click)="restart()">Anderer Wein</button>
          </div>
        </section>
      } @else {
        <a class="panel shelf-entry" routerLink="/shelf-capture">
          <app-icon name="rack" />
          <span><strong>Regal fotografieren</strong><br />
            <span class="muted small">Im Keller ohne Netz: nur Etiketten je Fach fotografieren, später in Ruhe erfassen.</span></span>
        </a>

        <app-catalog-search mode="pick" (picked)="pickCatalog($event)" (notFound)="notFoundText($event)" />

        <section class="panel stack" aria-label="Barcode oder Etikett">
          <div class="row tools">
            <button type="button" class="btn btn-primary" [disabled]="busy()" (click)="scan()">
              <app-icon name="scan" /> Barcode scannen
            </button>
            @if (quota()?.enabled) {
              <button type="button" class="btn" [disabled]="busy()" (click)="photoInput.click()">
                <app-icon name="camera" /> Etikett fotografieren
              </button>
              <input #photoInput type="file" accept="image/*" capture="environment" hidden (change)="pickPhoto($event)" />
            }
          </div>
          <form class="manual" (ngSubmit)="lookupManual()">
            <div class="field">
              <label for="add-barcode">Barcode von Hand eingeben</label>
              <div class="row">
                <input id="add-barcode" name="barcode" inputmode="numeric" autocomplete="off" placeholder="z. B. 4001234567890"
                  [(ngModel)]="manualBarcode" />
                <button type="submit" class="btn" [disabled]="busy() || manualBarcode().trim() === ''">Suchen</button>
              </div>
            </div>
          </form>
          @if (busy()) { <p class="muted" role="status">Suche läuft …</p> }
        </section>

        <p class="muted small">Du möchtest direkt einlagern? <a routerLink="/wines/new">Wein hinzufügen</a></p>
      }

      @if (placing(); as p) {
        <app-placement-step [wineId]="p.wineId" [wineName]="p.wineName" [count]="p.count"
          (placed)="placingDone()" (later)="placingDone()" (manual)="placingManual($event)" />
      }
    </div>
  `,
})
export class AddWine {
  /** Query parameters from links, e.g. the watchlist: `?catalogWine=…&purpose=store`. */
  readonly catalogWine = input<string>();
  readonly purposeParam = input<string>(undefined, { alias: 'purpose' });

  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly scanner = inject(BarcodeScannerService);
  private readonly confirm = inject(ConfirmService);
  private readonly storage = inject(StorageService);

  protected readonly purposes = PURPOSES;
  protected readonly types = WINE_TYPES;
  protected readonly subtitle = catalogSubtitle;

  protected readonly quota = signal<CaptureQuota | null>(null);
  protected readonly found = signal<Found | null>(null);
  protected readonly purpose = signal<Purpose | null>(null);
  protected readonly busy = signal(false);
  protected readonly bottles = signal(1);
  protected readonly manualBarcode = signal('');
  protected readonly placing = signal<PlacingRequest | null>(null);

  protected readonly newName = signal('');
  protected readonly newProducer = signal('');
  protected readonly newVintage = signal<number | null>(null);
  protected readonly newType = signal<WineType>('Red');

  constructor() {
    this.api.getCaptureQuota().then((q) => this.quota.set(q)).catch(() => this.quota.set(null));
    inject(DestroyRef).onDestroy(() => this.releasePhoto());
    effect(() => {
      const id = this.catalogWine();
      const purpose = parsePurpose(this.purposeParam());
      if (id) untracked(() => void this.preselect(id, purpose));
    });
  }

  protected pickCatalog(wine: CatalogWine): void {
    this.found.set({ kind: 'catalog', wine });
  }

  protected notFoundText(text: string): void {
    this.newName.set(nameFromText(text));
    this.found.set({ kind: 'none', text: nameFromText(text), barcode: null, photo: null });
  }

  protected async scan(): Promise<void> {
    try {
      const code = await this.scanner.scan();
      if (code) await this.lookupBarcode(code, null);
    } catch (error) {
      this.toast.error(error instanceof ScannerUnavailableError ? error.message : errorMessage(error));
    }
  }

  protected async lookupManual(): Promise<void> {
    const code = cleanBarcode(this.manualBarcode());
    if (code) await this.lookupBarcode(code, null);
  }

  /** A barcode on the photo finds the catalog wine without any research; otherwise the photo waits for the purpose. */
  protected async pickPhoto(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.busy.set(true);
    try {
      const [code, blob] = await Promise.all([readBarcodeFromImage(file).catch(() => null), preparePhoto(file)]);
      const photo = { blob, url: URL.createObjectURL(blob) };
      await this.lookupBarcode(code, photo);
    } catch {
      this.toast.error('Das Foto konnte nicht gelesen werden. Bitte ein anderes Foto wählen.');
    } finally {
      this.busy.set(false);
    }
  }

  protected restart(): void {
    this.releasePhoto();
    this.found.set(null);
    this.purpose.set(null);
    this.bottles.set(1);
    this.manualBarcode.set('');
  }

  protected async choose(purpose: Purpose): Promise<void> {
    const f = this.found();
    if (!f) return;
    if (purpose === 'store' && !(f.kind === 'none' && !f.photo)) {
      this.purpose.set('store');
      return;
    }
    if (f.kind === 'catalog') {
      if (purpose === 'taste') await this.router.navigate(['/tastings/new'], { queryParams: { catalogWine: f.wine.id } });
      else await this.watchCatalog(f.wine);
      return;
    }
    if (f.photo) {
      await this.startCapture(f.photo.blob, f.barcode, purpose);
      return;
    }
    if (purpose === 'store') await this.router.navigate(['/wines/new'], { queryParams: f.barcode ? { barcode: f.barcode } : {} });
    else if (purpose === 'taste') await this.router.navigate(['/tastings/new']);
    else this.purpose.set('watch');
  }

  /** Einlagern: a catalog wine goes straight into the cellar; a photo becomes a draft for the cellar. */
  protected async store(): Promise<void> {
    const f = this.found();
    if (!f) return;
    if (f.kind === 'none') {
      if (f.photo) await this.startCapture(f.photo.blob, f.barcode, 'store');
      return;
    }
    this.busy.set(true);
    try {
      const added = this.bottles();
      const wine = await this.api.addCatalogWineToCellar(f.wine.id, { quantity: added, purchasePrice: null, notes: null });
      this.toast.info(f.wine.ownWineId ? 'Flaschen hinzugefügt.' : 'Wein in den Keller übernommen.');
      const decision = await decidePlacement(() => this.api.listRacks(), wine, added);
      if (decision.request) {
        this.placing.set(decision.request);
        return;
      }
      if (decision.offer === 'no-rack') this.toast.info(NO_RACK_HINT);
      await this.router.navigate(['/wines', wine.id]);
    } catch (error) {
      this.toast.error(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected async watchNew(): Promise<void> {
    const name = this.newName().trim();
    if (!name) return;
    this.busy.set(true);
    try {
      await this.api.addToWatchlist({
        wine: watchlistWine({
          barcode: (this.found() as { barcode?: string | null } | null)?.barcode ?? null,
          name,
          producer: this.newProducer(),
          vintage: this.newVintage(),
          type: this.newType(),
        }),
      });
      this.toast.info('Auf die Merkliste gesetzt.');
      await this.router.navigateByUrl('/watchlist');
    } catch (error) {
      this.toast.error(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected async placingDone(): Promise<void> {
    const request = this.placing();
    this.placing.set(null);
    if (request) await this.router.navigate(['/wines', request.wineId]);
  }

  protected async placingManual(rackId: string | null): Promise<void> {
    const request = this.placing();
    this.placing.set(null);
    if (!request) return;
    if (rackId) await this.router.navigate(['/racks', rackId], { queryParams: { place: request.wineId } });
    else await this.router.navigate(['/wines', request.wineId]);
  }

  private async watchCatalog(wine: CatalogWine): Promise<void> {
    this.busy.set(true);
    try {
      await this.api.addToWatchlist({ catalogWineId: wine.id });
      this.toast.info('Auf die Merkliste gesetzt.');
      await this.router.navigateByUrl('/watchlist');
    } catch (error) {
      this.toast.error(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }

  private async lookupBarcode(code: string | null, photo: { blob: Blob; url: string } | null): Promise<void> {
    this.busy.set(true);
    try {
      const hits = code ? await this.api.searchCatalog({ barcode: code }) : [];
      this.purpose.set(null);
      if (hits.length > 0) {
        if (photo) URL.revokeObjectURL(photo.url);
        this.found.set({ kind: 'catalog', wine: hits[0] });
      } else {
        this.newName.set('');
        this.found.set({ kind: 'none', text: null, barcode: code, photo });
      }
    } catch (error) {
      this.toast.error(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }

  private async preselect(id: string, purpose: Purpose | null): Promise<void> {
    try {
      const wine = await this.api.getCatalogWine(id);
      this.found.set({ kind: 'catalog', wine });
      if (purpose) await this.choose(purpose);
    } catch (error) {
      this.toast.error(errorMessage(error));
    }
  }

  /** The research starts only now, with the target of the chosen purpose. */
  private async startCapture(photo: Blob, barcode: string | null, purpose: Purpose): Promise<void> {
    if (!(await this.ensureConsent())) return;
    this.busy.set(true);
    try {
      await this.api.createCapture(photo, null, purpose === 'store' ? this.bottles() : 1, null, barcode, captureTargetFor(purpose));
      this.toast.info('Recherche gestartet – du findest den Entwurf im Keller unter „Entwürfe“.');
      await this.router.navigateByUrl('/drafts');
    } catch (error) {
      this.toast.error(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }

  private async ensureConsent(): Promise<boolean> {
    if ((await this.storage.get(CAPTURE_CONSENT_KEY)) === 'yes') return true;
    const ok = await this.confirm.ask({
      title: 'Fotos werden übertragen',
      message:
        'Für die Foto-Erfassung werden deine Etikettenfotos zur Auswertung an einen externen KI-Dienst (Anthropic) übertragen. ' +
        'Bitte fotografiere nur das Etikett, keine Personen oder andere private Dinge.',
      confirmLabel: 'Verstanden, weiter',
    });
    if (ok) await this.storage.set(CAPTURE_CONSENT_KEY, 'yes');
    return ok;
  }

  private releasePhoto(): void {
    const f = this.found();
    if (f?.kind === 'none' && f.photo) URL.revokeObjectURL(f.photo.url);
  }
}
