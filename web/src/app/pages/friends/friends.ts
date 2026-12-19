import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { ConfirmService } from '../../core/confirm.service';
import { errorMessage } from '../../core/errors';
import { Friend, FriendRequests, UserSearchResult, relationText } from '../../core/social';
import { ToastService } from '../../core/toast.service';
import { FEED_SWITCH, SectionSwitch } from '../../shared/section-switch';

const DEBOUNCE_MS = 300;
const MIN_QUERY = 2;

/** Search for users, answer friend requests and manage the friend list. */
@Component({
  selector: 'app-friends',
  imports: [RouterLink, SectionSwitch],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .list {
      display: grid;
      gap: var(--space-2);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .item {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-3);
      padding: var(--space-3) var(--space-4);
    }
    .name {
      font-weight: 600;
      overflow-wrap: anywhere;
    }
    .state {
      color: var(--ink-soft);
      font-size: 0.875rem;
    }
    .tools {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
    }
    input[type='search'] {
      width: 100%;
    }
  `,
  template: `
    <div class="page stack">
      <app-section-switch label="Feed" [items]="sectionSwitch" current="/friends" />
      <div class="page-head">
        <h1>Freunde</h1>
      </div>

      @if (error(); as text) {
        <div class="banner error" role="alert">{{ text }}</div>
      }

      <section class="panel stack" aria-labelledby="search-h">
        <h2 id="search-h">Freunde finden</h2>
        <div class="field">
          <label for="q">Anzeigename</label>
          <input id="q" type="search" autocomplete="off" autocapitalize="off" placeholder="Name oder Teil des Namens"
            [value]="query()" (input)="onQuery($any($event.target).value)" aria-describedby="q-hint" />
          <span id="q-hint" class="hint muted">Gesucht wird nach dem Anzeigennamen, mindestens 2 Zeichen.</span>
        </div>

        @if (tooShort()) {
          <p class="muted" role="status">Bitte mindestens {{ min }} Zeichen eingeben.</p>
        } @else if (searched() && results().length === 0) {
          <p class="muted" role="status">Niemand gefunden.</p>
        }
        @if (results().length > 0) {
          <ul class="list" aria-label="Suchergebnisse">
            @for (r of results(); track r.userId) {
              <li class="panel item">
                <div>
                  <a class="name" [routerLink]="['/users', r.userId]">{{ r.displayName }}</a>
                  <div class="state">{{ relation(r) }}</div>
                </div>
                <div class="tools">
                  @switch (r.status) {
                    @case ('None') {
                      <button type="button" class="btn btn-small btn-primary" [disabled]="busy()" (click)="send(r)">Anfrage senden</button>
                    }
                    @case ('RequestSent') {
                      <button type="button" class="btn btn-small" [disabled]="busy()" (click)="withdraw(r.friendshipId!)">Zurückziehen</button>
                    }
                    @case ('RequestReceived') {
                      <button type="button" class="btn btn-small btn-primary" [disabled]="busy()" (click)="accept(r.friendshipId!)">Annehmen</button>
                      <button type="button" class="btn btn-small" [disabled]="busy()" (click)="decline(r.friendshipId!)">Ablehnen</button>
                    }
                    @default {
                      <a class="btn btn-small" [routerLink]="['/users', r.userId]">Profil</a>
                    }
                  }
                </div>
              </li>
            }
          </ul>
        }
      </section>

      @if (requests().received.length > 0 || requests().sent.length > 0) {
        <section class="panel stack" aria-labelledby="req-h">
          <h2 id="req-h">Anfragen</h2>
          @if (requests().received.length > 0) {
            <h3>Erhaltene Anfragen</h3>
            <ul class="list">
              @for (r of requests().received; track r.id) {
                <li class="panel item">
                  <a class="name" [routerLink]="['/users', r.userId]">{{ r.displayName }}</a>
                  <div class="tools">
                    <button type="button" class="btn btn-small btn-primary" [disabled]="busy()" (click)="accept(r.id)">Annehmen</button>
                    <button type="button" class="btn btn-small" [disabled]="busy()" (click)="decline(r.id)">Ablehnen</button>
                  </div>
                </li>
              }
            </ul>
          }
          @if (requests().sent.length > 0) {
            <h3>Gesendete Anfragen</h3>
            <ul class="list">
              @for (r of requests().sent; track r.id) {
                <li class="panel item">
                  <a class="name" [routerLink]="['/users', r.userId]">{{ r.displayName }}</a>
                  <div class="tools">
                    <button type="button" class="btn btn-small" [disabled]="busy()" (click)="withdraw(r.id)">Zurückziehen</button>
                  </div>
                </li>
              }
            </ul>
          }
        </section>
      }

      <section class="stack" aria-labelledby="friends-h">
        <h2 id="friends-h">Deine Freunde</h2>
        @if (loading()) {
          <p class="muted" role="status">Freunde werden geladen …</p>
        } @else if (friends().length === 0) {
          <div class="empty">
            <h2>Noch keine Freunde</h2>
            <p>Suche oben nach dem Anzeigennamen eines Bekannten und sende eine Anfrage.</p>
          </div>
        } @else {
          <ul class="list">
            @for (f of friends(); track f.userId) {
              <li class="panel item">
                <a class="name" [routerLink]="['/users', f.userId]">{{ f.displayName }}</a>
                <div class="tools">
                  <a class="btn btn-small" [routerLink]="['/users', f.userId]">Keller ansehen</a>
                  <button type="button" class="btn btn-small btn-danger" [disabled]="busy()" (click)="remove(f)">Entfernen</button>
                </div>
              </li>
            }
          </ul>
        }
      </section>
    </div>
  `,
})
export class Friends {
  protected readonly sectionSwitch = FEED_SWITCH;
  private readonly api = inject(ApiService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);

  protected readonly min = MIN_QUERY;
  protected readonly query = signal('');
  protected readonly results = signal<UserSearchResult[]>([]);
  protected readonly searched = signal(false);
  protected readonly tooShort = signal(false);
  protected readonly friends = signal<Friend[]>([]);
  protected readonly requests = signal<FriendRequests>({ received: [], sent: [] });
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    void this.reload();
    inject(DestroyRef).onDestroy(() => this.stopTimer());
  }

  protected relation(r: UserSearchResult): string {
    return relationText(r.status);
  }

  /** Searches shortly after the last keystroke, and only from two characters on. */
  protected onQuery(value: string): void {
    this.query.set(value);
    this.stopTimer();
    const term = value.trim();
    this.tooShort.set(term.length > 0 && term.length < MIN_QUERY);
    if (term.length < MIN_QUERY) {
      this.results.set([]);
      this.searched.set(false);
      return;
    }
    this.timer = setTimeout(() => void this.search(), DEBOUNCE_MS);
  }

  private async search(): Promise<void> {
    const term = this.query().trim();
    if (term.length < MIN_QUERY) return;
    try {
      const found = await this.api.searchUsers(term);
      if (term === this.query().trim()) {
        this.results.set(found);
        this.searched.set(true);
      }
    } catch (e) {
      this.error.set(errorMessage(e));
    }
  }

  private async reload(): Promise<void> {
    try {
      const [friends, requests] = await Promise.all([this.api.listFriends(), this.api.listFriendRequests()]);
      this.friends.set(friends);
      this.requests.set(requests);
      this.error.set(null);
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.loading.set(false);
    }
  }

  private async run(action: () => Promise<unknown>, done?: string): Promise<void> {
    this.busy.set(true);
    try {
      await action();
      if (done) this.toast.info(done);
      await this.reload();
      await this.search();
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }

  protected send(r: UserSearchResult): Promise<void> {
    return this.run(() => this.api.sendFriendRequest(r.userId), 'Anfrage gesendet.');
  }

  protected accept(id: string): Promise<void> {
    return this.run(() => this.api.acceptFriendRequest(id), 'Ihr seid jetzt befreundet.');
  }

  protected decline(id: string): Promise<void> {
    return this.run(() => this.api.declineFriendRequest(id));
  }

  protected withdraw(id: string): Promise<void> {
    return this.run(() => this.api.withdrawFriendRequest(id), 'Anfrage zurückgezogen.');
  }

  protected async remove(friend: Friend): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'Freundschaft beenden?',
      message: `Du und ${friend.displayName} seht einander danach nicht mehr in Feed und Keller.`,
      confirmLabel: 'Beenden',
      danger: true,
    });
    if (ok) await this.run(() => this.api.removeFriend(friend.userId), 'Freundschaft beendet.');
  }

  private stopTimer(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }
}
