import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CaptureCountsService } from '../../core/capture-counts.service';
import { Icon, IconName } from '../../shared/icon';

interface MoreEntry {
  label: string;
  route: string;
  icon: IconName;
}

/** Phones: the "Mehr" tab lists the areas that have no tab of their own. */
@Component({
  selector: 'app-more',
  imports: [RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .more-list { display: grid; gap: var(--space-2); margin: 0; padding: 0; list-style: none; }
    .more-list a {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      min-height: 3rem;
      padding: var(--space-2) var(--space-4);
      color: inherit;
      text-decoration: none;
    }
    .more-list .label { flex: 1; }
    .count {
      min-width: 1.5rem;
      padding: 0 var(--space-2);
      border-radius: 999px;
      background: var(--gold);
      color: var(--burgundy-deep);
      font-weight: 700;
      text-align: center;
    }
  `,
  template: `
    <div class="page stack">
      <div class="page-head">
        <h1>Mehr</h1>
      </div>
      <ul class="more-list">
        @for (entry of entries; track entry.route) {
          <li>
            <a class="panel" [routerLink]="entry.route">
              <app-icon [name]="entry.icon" />
              <span class="label">{{ entry.label }}</span>
              @if (entry.route === '/drafts' && counts.counts().ready > 0) {
                <span class="count" [attr.aria-label]="counts.counts().ready + ' fertig'">{{ counts.counts().ready }}</span>
              }
            </a>
          </li>
        }
      </ul>
    </div>
  `,
})
export class More {
  protected readonly counts = inject(CaptureCountsService);
  protected readonly entries: readonly MoreEntry[] = [
    { label: 'Feed', route: '/feed', icon: 'people' },
    { label: 'Freunde', route: '/friends', icon: 'friends' },
    { label: 'Entwürfe', route: '/drafts', icon: 'inbox' },
    { label: 'Archiv', route: '/archive', icon: 'archive' },
    { label: 'Einstellungen', route: '/settings', icon: 'gear' },
  ];
}
