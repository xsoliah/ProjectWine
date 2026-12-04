import { RackShape, isBarrel, sizeText } from '../../core/rack-types';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { drinkWindow } from '../../core/drink-window';
import { errorMessage } from '../../core/errors';
import { AuthImage } from '../../core/images';
import { Rack } from '../../core/models';
import {
  FriendCellar,
  FriendWine,
  UserView,
  backPath,
  labelPath,
  relationText,
  toRack,
} from '../../core/social';
import { ToastService } from '../../core/toast.service';
import { hasWebGl } from '../../core/webgl';
import { Bottle3d } from '../../shared/bottle-3d';
import { SheetDetails, friendWineDetails } from '../../shared/bottle-sheet';
import { CellarRoom3d } from '../../shared/cellar-room-3d';
import { Rack3d } from '../../shared/rack-3d';
import { TypeBadge } from '../../shared/type-badge';

/**
 * The profile of another user (or the own one as friends see it). Strangers see the name and the relation; friends
 * additionally get the shared cellar: the room in 3D, else the racks, else the wines. Everything is read-only.
 */
@Component({
  selector: 'app-user-profile',
  imports: [RouterLink, AuthImage, TypeBadge, CellarRoom3d, Rack3d, Bottle3d],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .facts {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2) var(--space-5);
      margin: 0;
      color: var(--ink-soft);
    }
    .facts dt {
      font-size: 0.8125rem;
    }
    .facts dd {
      margin: 0;
      color: var(--ink);
      font-weight: 600;
    }
    .stage {
      position: relative;
      min-width: 0;
    }
    .racks,
    .wines {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(14rem, 1fr));
      gap: var(--space-3);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .pick {
      width: 100%;
      text-align: left;
      display: grid;
      gap: var(--space-1);
      padding: var(--space-3);
      border: 1px solid var(--line);
      border-radius: var(--radius-m);
      background: var(--surface);
      color: var(--ink);
      font: inherit;
      cursor: pointer;
    }
    .pick[aria-pressed='true'] {
      border-color: var(--gold);
      background: var(--surface-2);
    }
    .small {
      color: var(--ink-soft);
      font-size: 0.875rem;
    }
    .detail {
      display: grid;
      gap: var(--space-4);
    }
    @media (min-width: 640px) {
      .detail {
        grid-template-columns: minmax(10rem, 16rem) 1fr;
      }
    }
    .detail .visual {
      position: relative;
      min-width: 0;
    }
    .detail img {
      width: 100%;
      max-height: 22rem;
      object-fit: contain;
    }
    .slots {
      display: grid;
      gap: var(--space-1);
      margin: 0;
      padding: 0;
      list-style: none;
    }
  `,
  template: `
    <div class="page page-wide stack">
      <div class="page-head">
        <h1>{{ view()?.displayName ?? 'Profil' }}</h1>
        <a class="btn" routerLink="/friends">Zu den Freunden</a>
      </div>

      @if (error(); as text) {
        <div class="banner error" role="alert">
          {{ text }} <button type="button" class="btn-link" (click)="load()">Erneut laden</button>
        </div>
      }

      @if (loading()) {
        <p class="muted" role="status">Profil wird geladen …</p>
      } @else if (view(); as v) {
        @if (v.isSelf) {
          <p class="banner" role="status">
            So sehen deine Freunde dein Profil. Was sie sehen, bestimmst du in den
            <a routerLink="/settings" fragment="profil">Einstellungen</a>.
          </p>
        }

        @if (!v.isSelf && v.status !== 'Friends') {
          <section class="panel stack" aria-label="Beziehung">
            <p>{{ relation(v) }}</p>
            <p class="muted">Keller und Weine sind erst nach einer bestätigten Freundschaft sichtbar.</p>
            <div class="row">
              @switch (v.status) {
                @case ('None') {
                  <button type="button" class="btn btn-primary" [disabled]="busy()" (click)="send(v)">Anfrage senden</button>
                }
                @case ('RequestSent') {
                  <button type="button" class="btn" [disabled]="busy()" (click)="act('withdraw', v)">Anfrage zurückziehen</button>
                }
                @case ('RequestReceived') {
                  <button type="button" class="btn btn-primary" [disabled]="busy()" (click)="act('accept', v)">Annehmen</button>
                  <button type="button" class="btn" [disabled]="busy()" (click)="act('decline', v)">Ablehnen</button>
                }
              }
            </div>
          </section>
        } @else {
          <section class="panel stack" aria-label="Über dieses Mitglied">
            <dl class="facts">
              <div><dt>Mitglied seit</dt><dd>{{ since(v) }}</dd></div>
              @if (v.cellarShared) {
                <div><dt>Flaschen</dt><dd>{{ v.bottleCount }}</dd></div>
                <div><dt>Weine</dt><dd>{{ v.wineCount }}</dd></div>
              }
            </dl>
          </section>

          @if (v.cellarShared === false) {
            <p class="banner" role="status">{{ v.displayName }} hat den Keller nicht für Freunde freigegeben.</p>
          } @else if (cellar(); as c) {
            @if (c.room && can3d()) {
              <section class="stack" aria-label="Kellerraum">
                <h2>Kellerraum</h2>
                <div class="stage">
                  @defer (on immediate) {
                    <app-cellar-room-3d [room]="c.room" [readonly]="true" [selectedId]="openRackId()"
                      [rackLoader]="loadFriendRack" [detailsLoader]="loadFriendDetails"
                      (rackTapped)="openRack($event)" (wineRequested)="showWine($event)" (contextLost)="can3d.set(false)" />
                  } @loading (minimum 200ms) {
                    <p class="muted" role="status">3D-Ansicht wird geladen …</p>
                  } @error {
                    <p class="banner error" role="alert">Die 3D-Ansicht konnte nicht geladen werden.</p>
                  }
                </div>
                <p class="muted small">Ein Regal antippen zeigt seine Fächer. Mit „Begehen“ kannst du durch den Keller gehen.</p>
              </section>
            }

            @if (c.racks.length > 0) {
              <section class="stack" aria-label="Regale">
                <h2>Regale</h2>
                <ul class="racks">
                  @for (r of c.racks; track r.id) {
                    <li>
                      <button type="button" class="pick" [attr.aria-pressed]="openRackId() === r.id" (click)="openRack(r.id)">
                        <strong>{{ r.name }}</strong>
                        <span class="small">{{ sizeText(r) }}, {{ r.occupied }} belegt</span>
                      </button>
                    </li>
                  }
                </ul>
                @if (openedRack(); as rack) {
                  <div class="panel stack">
                    <h3>{{ rack.name }}</h3>
                    @if (can3d()) {
                      <div class="stage">
                        @defer (on immediate) {
                          <app-rack-3d [rack]="rack" [readonly]="true" (bottleTapped)="showWine($event.wine.id)"
                            (contextLost)="can3d.set(false)" />
                        } @loading (minimum 200ms) {
                          <p class="muted" role="status">3D-Ansicht wird geladen …</p>
                        }
                      </div>
                    } @else {
                      <ul class="slots">
                        @for (s of rack.slots; track s.id) {
                          <li>Reihe {{ s.row }}, Spalte {{ s.column }}:
                            <button type="button" class="btn-link" (click)="showWine(s.wine.id)">{{ s.wine.name }}</button></li>
                        }
                      </ul>
                    }
                  </div>
                }
              </section>
            }

            @if (selectedWine(); as w) {
              <section class="panel stack" aria-label="Wein-Detail" id="wine-detail">
                <div class="row" style="justify-content: space-between">
                  <h2>{{ w.name }}@if (w.vintage !== null) { {{ ' ' + w.vintage }} }</h2>
                  <button type="button" class="btn btn-small" (click)="selectedWine.set(null)">Schließen</button>
                </div>
                <div class="detail">
                  <div class="visual">
                    @if (can3d()) {
                      <app-bottle-3d [shape]="w.bottleShape" [type]="w.type" [form]="w.bottleForm" [sizeMl]="w.bottleSizeMl"
                        [labelImageId]="label(w)" [backImageId]="back(w)" [name]="w.name" (unavailable)="can3d.set(false)" />
                    } @else if (label(w); as path) {
                      <img [appAuthImage]="path" [alt]="'Etikett von ' + w.name" />
                    }
                  </div>
                  <dl class="facts">
                    <div><dt>Typ</dt><dd><app-type-badge [type]="w.type" /></dd></div>
                    @if (w.producer) { <div><dt>Erzeuger</dt><dd>{{ w.producer }}</dd></div> }
                    @if (origin(w); as o) { <div><dt>Herkunft</dt><dd>{{ o }}</dd></div> }
                    @if (w.grapes.length > 0) { <div><dt>Rebsorten</dt><dd>{{ grapes(w) }}</dd></div> }
                    @if (window(w); as t) { <div><dt>Trinkfenster</dt><dd>{{ t }}</dd></div> }
                    <div><dt>Flaschen</dt><dd>{{ w.quantity }}</dd></div>
                  </dl>
                </div>
              </section>
            }

            <section class="stack" aria-label="Weine">
              <h2>Weine</h2>
              @if (wines().length === 0) {
                <p class="muted">Im Keller liegt gerade keine Flasche.</p>
              } @else {
                <ul class="wines">
                  @for (w of wines(); track w.id) {
                    <li>
                      <button type="button" class="pick" [attr.aria-pressed]="selectedWine()?.id === w.id" (click)="showWine(w.id)">
                        <strong>{{ w.name }}@if (w.vintage !== null) { {{ ' ' + w.vintage }} }</strong>
                        @if (w.producer) { <span class="small">{{ w.producer }}</span> }
                        <span class="small">{{ w.quantity }} {{ w.quantity === 1 ? 'Flasche' : 'Flaschen' }}</span>
                      </button>
                    </li>
                  }
                </ul>
              }
            </section>
          }
        }
      }
    </div>
  `,
})
export class UserProfile {
  protected readonly sizeText = (r: RackShape) => `${sizeText(r)}${isBarrel(r) ? "" : " Fächer"}`;
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);

  /** The user id from the route (/users/:id). */
  readonly id = input.required<string>();

  protected readonly view = signal<UserView | null>(null);
  protected readonly cellar = signal<FriendCellar | null>(null);
  protected readonly wines = signal<FriendWine[]>([]);
  protected readonly openedRack = signal<Rack | null>(null);
  protected readonly openRackId = signal<string | null>(null);
  protected readonly selectedWine = signal<FriendWine | null>(null);
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly can3d = signal(hasWebGl());
  protected readonly hasCellar = computed(() => this.view()?.cellarShared === true);
  protected readonly loadFriendRack = async (rackId: string): Promise<Rack> => toRack(this.id(), await this.api.getFriendRack(this.id(), rackId));
  protected readonly loadFriendDetails = async (wineId: string): Promise<SheetDetails> =>
    friendWineDetails(await this.api.getFriendWine(this.id(), wineId));

  constructor() {
    effect(() => {
      this.id();
      untracked(() => void this.load());
    });
  }

  protected relation(v: UserView): string {
    return relationText(v.status);
  }

  protected since(v: UserView): string {
    return v.memberSince ? new Date(v.memberSince).toLocaleDateString('de-DE') : '';
  }

  protected label(w: FriendWine): string | null {
    return labelPath(this.id(), w);
  }

  protected back(w: FriendWine): string | null {
    return backPath(this.id(), w);
  }

  protected origin(w: FriendWine): string {
    return [w.region, w.country].filter(Boolean).join(', ');
  }

  protected grapes(w: FriendWine): string {
    return w.grapes.map((g) => (g.percent === null ? g.name : `${g.name} ${g.percent} %`)).join(', ');
  }

  protected window(w: FriendWine): string | null {
    return drinkWindow(w, new Date().getFullYear())?.label ?? null;
  }

  protected async load(): Promise<void> {
    const userId = this.id();
    this.loading.set(true);
    this.cellar.set(null);
    this.wines.set([]);
    this.openedRack.set(null);
    this.openRackId.set(null);
    this.selectedWine.set(null);
    try {
      const view = await this.api.getUser(userId);
      this.view.set(view);
      if ((view.status === 'Friends' || view.isSelf) && view.cellarShared) {
        const [cellar, wines] = await Promise.all([this.api.getFriendCellar(userId), this.api.listFriendWines(userId)]);
        this.cellar.set(cellar);
        this.wines.set(wines);
        // Only racks, no room: open the first rack right away.
        if (!cellar.room && cellar.racks.length === 1) await this.openRack(cellar.racks[0].id);
      }
      this.error.set(null);
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.loading.set(false);
    }
  }

  protected async openRack(rackId: string | null): Promise<void> {
    if (!rackId) {
      this.openRackId.set(null);
      this.openedRack.set(null);
      return;
    }
    try {
      const rack = await this.api.getFriendRack(this.id(), rackId);
      this.openRackId.set(rackId);
      this.openedRack.set(toRack(this.id(), rack));
    } catch (e) {
      this.error.set(errorMessage(e));
    }
  }

  protected async showWine(wineId: string): Promise<void> {
    try {
      this.selectedWine.set(await this.api.getFriendWine(this.id(), wineId));
      document.getElementById('wine-detail')?.scrollIntoView?.({ block: 'nearest' });
    } catch (e) {
      this.error.set(errorMessage(e));
    }
  }

  protected async send(view: UserView): Promise<void> {
    await this.run(() => this.api.sendFriendRequest(view.userId), 'Anfrage gesendet.');
  }

  protected async act(action: 'accept' | 'decline' | 'withdraw', view: UserView): Promise<void> {
    const id = view.friendshipId;
    if (!id) return;
    const call = {
      accept: () => this.api.acceptFriendRequest(id),
      decline: () => this.api.declineFriendRequest(id),
      withdraw: () => this.api.withdrawFriendRequest(id),
    }[action];
    await this.run(call, action === 'accept' ? 'Ihr seid jetzt befreundet.' : undefined);
  }

  private async run(action: () => Promise<unknown>, done?: string): Promise<void> {
    this.busy.set(true);
    try {
      await action();
      if (done) this.toast.info(done);
      await this.load();
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }
}
