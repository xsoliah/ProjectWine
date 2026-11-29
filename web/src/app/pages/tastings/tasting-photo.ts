import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { CAPTURE_CONSENT_KEY } from '../../core/capture';
import { ConfirmService } from '../../core/confirm.service';
import { errorMessage } from '../../core/errors';
import { CaptureQuota } from '../../core/models';
import { preparePhoto } from '../../core/photo';
import { StorageService } from '../../core/storage.service';
import { ToastService } from '../../core/toast.service';
import { Icon } from '../../shared/icon';

const POLL_MS = 2000;
/** After this long the user is sent to the draft list instead of waiting (the research continues on the server). */
const MAX_WAIT_MS = 3 * 60_000;

/**
 * Tasting by photo: one photo of the label, then the draft is researched in the background. This page waits for the
 * result and opens the prefilled tasting form; the user can also leave and find the draft under "Entwürfe".
 */
@Component({
  selector: 'app-tasting-photo',
  imports: [Icon, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .photo { display: grid; justify-items: start; gap: var(--space-2); }
    .photo img { width: 100%; max-width: 20rem; max-height: 22rem; object-fit: contain; border-radius: var(--radius-s); background: var(--surface-2); }
    .take { min-height: 4rem; font-size: 1.125rem; }
    .waiting { display: flex; align-items: center; gap: var(--space-3); }
    .actions { display: flex; flex-wrap: wrap; gap: var(--space-2); }
  `,
  template: `
    <div class="page stack">
      <div class="page-head"><h1>Verkostung per Foto</h1></div>

      @if (quota() && !quota()!.enabled) {
        <div class="banner" role="status">
          Die Foto-Erfassung ist auf diesem Server nicht eingerichtet.
          <a class="btn-link" routerLink="/tastings/new">Von Hand erfassen</a>
        </div>
      } @else if (waiting()) {
        <section class="panel stack" aria-live="polite">
          <div class="waiting"><span class="spinner" aria-hidden="true"></span> <span role="status">Das Etikett wird gelesen …</span></div>
          <p class="muted">Das dauert meist einige Sekunden. Du kannst auch weiterarbeiten – der Entwurf erscheint unter „Entwürfe“.</p>
          <div class="actions"><a class="btn" routerLink="/drafts">Im Hintergrund fortfahren</a></div>
        </section>
      } @else {
        <section class="panel stack" aria-labelledby="tp-title">
          <h2 id="tp-title">Etikett fotografieren</h2>
          <p class="muted">
            Fotografiere das Etikett möglichst gerade von vorne. Die App liest Weingut, Bezeichnung, Jahrgang, Rebsorten und
            Alkoholgehalt; danach ergänzt du die Bewertung.
          </p>

          <div class="photo">
            @if (photo(); as p) {
              <img [src]="p.url" alt="Foto des Etiketts" />
              <button type="button" class="btn btn-small" (click)="fileInput.click()">Neu aufnehmen</button>
            } @else {
              <button type="button" class="btn btn-primary take" [disabled]="preparing()" (click)="fileInput.click()">
                <app-icon name="camera" /> Foto aufnehmen
              </button>
            }
            <input #fileInput type="file" accept="image/*" capture="environment" hidden (change)="pick($event)" />
          </div>

          @if (quota(); as q) {
            <p class="muted" role="status">Heute noch {{ q.remaining }} {{ q.remaining === 1 ? 'Recherche' : 'Recherchen' }}.</p>
          }
          @if (failure(); as text) { <div class="banner error" role="alert">{{ text }}</div> }

          <div class="actions">
            <a class="btn" routerLink="/tastings">Abbrechen</a>
            <button type="button" class="btn btn-primary"
              [disabled]="!photo() || busy() || preparing() || quota()?.remaining === 0" (click)="start()">
              Etikett lesen
            </button>
            <a class="btn-link" routerLink="/tastings/new">Lieber von Hand erfassen</a>
          </div>
        </section>
      }
    </div>
  `,
})
export class TastingPhoto {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly storage = inject(StorageService);

  protected readonly quota = signal<CaptureQuota | null>(null);
  protected readonly photo = signal<{ blob: Blob; url: string } | null>(null);
  protected readonly preparing = signal(false);
  protected readonly busy = signal(false);
  protected readonly waiting = signal(false);
  protected readonly failure = signal<string | null>(null);

  private timer: ReturnType<typeof setTimeout> | null = null;
  private destroyed = false;

  constructor() {
    this.api.getCaptureQuota().then((q) => this.quota.set(q)).catch(() => this.quota.set(null));
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      if (this.timer) clearTimeout(this.timer);
      this.release();
    });
  }

  protected async pick(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.preparing.set(true);
    try {
      const blob = await preparePhoto(file);
      this.release();
      this.photo.set({ blob, url: URL.createObjectURL(blob) });
    } catch {
      this.toast.error('Das Foto konnte nicht gelesen werden. Bitte ein anderes Foto wählen.');
    } finally {
      this.preparing.set(false);
    }
  }

  protected async start(): Promise<void> {
    const photo = this.photo();
    if (!photo) return;
    if (!(await this.ensureConsent())) return;
    this.failure.set(null);
    this.busy.set(true);
    try {
      const draft = await this.api.createCapture(photo.blob, null, 1, null, null, 'Tasting');
      this.waiting.set(true);
      this.poll(draft.id, Date.now());
    } catch (error) {
      this.failure.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }

  private poll(id: string, started: number): void {
    this.timer = setTimeout(async () => {
      if (this.destroyed) return;
      try {
        const detail = await this.api.getCapture(id);
        const status = detail.summary.status;
        if (status === 'Ready') {
          await this.router.navigate(['/tastings/new'], { queryParams: { draft: id } });
          return;
        }
        if (status === 'Failed') {
          this.waiting.set(false);
          this.failure.set(detail.summary.error ?? 'Das Etikett konnte nicht gelesen werden.');
          return;
        }
      } catch {
        // Ein einzelner Fehler beim Abfragen ist kein Abbruch; es wird weiter versucht.
      }
      if (Date.now() - started > MAX_WAIT_MS) {
        this.toast.info('Die Recherche dauert länger – du findest den Entwurf unter „Entwürfe“.');
        await this.router.navigateByUrl('/drafts');
        return;
      }
      this.poll(id, started);
    }, POLL_MS);
  }

  /** First use: the photo goes to an external AI service; the confirmation is remembered on this device. */
  private async ensureConsent(): Promise<boolean> {
    if ((await this.storage.get(CAPTURE_CONSENT_KEY)) === 'yes') return true;
    const ok = await this.confirm.ask({
      title: 'Foto wird übertragen',
      message:
        'Für die Foto-Erfassung wird dein Etikettenfoto zur Auswertung an einen externen KI-Dienst (Anthropic) übertragen. ' +
        'Bitte fotografiere nur das Etikett, keine Personen oder andere private Dinge.',
      confirmLabel: 'Verstanden, weiter',
    });
    if (ok) await this.storage.set(CAPTURE_CONSENT_KEY, 'yes');
    return ok;
  }

  private release(): void {
    const p = this.photo();
    if (p) URL.revokeObjectURL(p.url);
  }
}
