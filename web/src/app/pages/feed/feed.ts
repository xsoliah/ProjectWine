import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { errorMessage } from '../../core/errors';
import { AuthImage } from '../../core/images';
import {
  FEED_KIND_TEXT,
  FeedCursor,
  FeedItem,
  appendPage,
  feedWineTitle,
  relativeTime,
  showsLabel,
  showsQuantity,
} from '../../core/social';
import { eventImagePath } from '../../shared/read-only';
import { FEED_SWITCH, SectionSwitch } from '../../shared/section-switch';
import { StarRating } from '../../shared/star-rating';
import { TypeBadge } from '../../shared/type-badge';

/** What the friends do with their wine, newest first, loaded page by page. */
@Component({
  selector: 'app-feed',
  imports: [RouterLink, AuthImage, SectionSwitch, StarRating, TypeBadge],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .feed {
      display: grid;
      gap: var(--space-3);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .entry {
      display: grid;
      grid-template-columns: auto 1fr;
      gap: var(--space-3);
      align-items: start;
    }
    .thumb {
      width: 3.5rem;
      height: 4.75rem;
      object-fit: cover;
      border-radius: var(--radius-s);
      background: var(--surface-2);
    }
    .entry.no-label {
      grid-template-columns: 1fr;
    }
    .who {
      font-weight: 600;
    }
    .wine {
      font-family: var(--font-display);
      font-size: 1.125rem;
      overflow-wrap: anywhere;
    }
    .meta {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--space-2) var(--space-3);
      color: var(--ink-soft);
      font-size: 0.875rem;
    }
    .more {
      display: flex;
      justify-content: center;
      gap: var(--space-3);
    }
  `,
  template: `
    <div class="page stack">
      <app-section-switch label="Feed" [items]="sectionSwitch" current="/feed" />
      <div class="page-head">
        <h1>Feed</h1>
      </div>

      @if (error(); as text) {
        <div class="banner error" role="alert">
          {{ text }} <button type="button" class="btn-link" (click)="refresh()">Erneut laden</button>
        </div>
      }

      @if (loading()) {
        <p class="muted" role="status">Feed wird geladen …</p>
      } @else if (items().length === 0 && !error()) {
        <div class="empty">
          <h2>Noch keine Aktivitäten</h2>
          <p>Hier erscheint, was deine Freunde einlagern, trinken, verschenken, verkaufen und verkosten.</p>
          <a class="btn btn-primary" routerLink="/friends">Freunde suchen</a>
        </div>
      } @else {
        <ul class="feed" aria-live="polite">
          @for (item of items(); track item.id) {
            <li class="panel entry" [class.no-label]="!hasLabel(item)">
              @if (hasLabel(item)) {
                <img class="thumb" [appAuthImage]="labelPath(item)" [alt]="'Etikett von ' + item.wineName" />
              }
              <div class="stack" style="gap: var(--space-1)">
                <div>
                  <a class="who" [routerLink]="['/users', item.userId]">{{ item.displayName }}</a>
                  {{ kindText(item) }}@if (hasQuantity(item)) { <span>: {{ quantityText(item) }}</span> }
                </div>
                <div class="wine">{{ title(item) }}</div>
                <div class="meta">
                  @if (item.wineType) { <app-type-badge [type]="item.wineType" /> }
                  @if (item.producer) { <span>{{ item.producer }}</span> }
                  @if (item.origin) { <span>{{ item.origin }}</span> }
                </div>
                <div class="meta">
                  @if (item.rating !== null) { <app-star-rating [value]="item.rating" [readonly]="true" /> }
                  <time [attr.datetime]="item.createdAt" [title]="absolute(item)">{{ relative(item) }}</time>
                </div>
              </div>
            </li>
          }
        </ul>
        <div class="more">
          @if (cursor()) {
            <button type="button" class="btn" [disabled]="loadingMore()" (click)="more()">Mehr laden</button>
          }
          <button type="button" class="btn" [disabled]="loadingMore()" (click)="refresh()">Aktualisieren</button>
        </div>
      }
    </div>
  `,
})
export class Feed {
  protected readonly sectionSwitch = FEED_SWITCH;
  private readonly api = inject(ApiService);

  protected readonly items = signal<FeedItem[]>([]);
  protected readonly cursor = signal<FeedCursor | null>(null);
  protected readonly loading = signal(true);
  protected readonly loadingMore = signal(false);
  protected readonly error = signal<string | null>(null);
  private readonly now = signal(new Date());

  constructor() {
    void this.refresh();
    // Keeps the relative times ("vor 2 Stunden") fresh while the page stays open.
    const timer = setInterval(() => this.now.set(new Date()), 60_000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  protected kindText(item: FeedItem): string {
    return FEED_KIND_TEXT[item.kind];
  }

  protected hasQuantity(item: FeedItem): boolean {
    return showsQuantity(item.kind);
  }

  protected quantityText(item: FeedItem): string {
    return `${item.quantity} ${item.quantity === 1 ? 'Flasche' : 'Flaschen'}`;
  }

  protected hasLabel(item: FeedItem): boolean {
    return showsLabel(item);
  }

  protected labelPath(item: FeedItem): string {
    return eventImagePath(item.userId, item.id);
  }

  protected title(item: FeedItem): string {
    return feedWineTitle(item);
  }

  protected relative(item: FeedItem): string {
    return relativeTime(item.createdAt, this.now());
  }

  protected absolute(item: FeedItem): string {
    return new Date(item.createdAt).toLocaleString('de-DE');
  }

  /** Loads the first page again (also shows activities that arrived in the meantime). */
  protected async refresh(): Promise<void> {
    try {
      const page = await this.api.getFeed(null);
      this.items.set(page.items);
      this.cursor.set(page.nextCursor);
      this.error.set(null);
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.loading.set(false);
    }
  }

  protected async more(): Promise<void> {
    const cursor = this.cursor();
    if (!cursor || this.loadingMore()) return;
    this.loadingMore.set(true);
    try {
      const page = await this.api.getFeed(cursor);
      this.items.update((current) => appendPage(current, page));
      this.cursor.set(page.nextCursor);
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.loadingMore.set(false);
    }
  }
}
