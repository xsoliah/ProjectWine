import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CaptureCountsService } from '../../core/capture-counts.service';
import { Icon, IconName } from '../../shared/icon';

interface MoreEntry {
  label: string;
  hint: string;
  route: string;
  icon: IconName;
}

interface MoreGroup {
  title: string;
  entries: readonly MoreEntry[];
}

/** Phones: the "Mehr" tab lists the areas that have no tab of their own, in groups. */
@Component({
  selector: 'app-more',
  imports: [RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .group { display: grid; gap: var(--space-2); }
    .group h2 {
      margin: 0;
      padding-left: var(--space-2);
      color: var(--ink-soft);
      font-family: inherit;
      font-size: 0.75rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }
    .list {
      margin: 0;
      padding: 0;
      overflow: hidden;
      border: 1px solid var(--line);
      border-radius: var(--radius-m);
      background: var(--surface);
      list-style: none;
    }
    .list li + li { border-top: 1px solid var(--line); }
    .list a {
      display: grid;
      grid-template-columns: 2.25rem minmax(0, 1fr) auto auto;
      align-items: center;
      gap: var(--space-3);
      min-height: 3.5rem;
      padding: var(--space-2) var(--space-4);
      color: inherit;
      text-decoration: none;
    }
    .list a:active { background: var(--surface-2); }
    .icon {
      display: grid;
      place-items: center;
      width: 2.25rem;
      height: 2.25rem;
      border-radius: var(--radius-s);
      background: color-mix(in srgb, var(--burgundy) 22%, transparent);
      color: var(--gold);
    }
    .text { display: grid; gap: 2px; min-width: 0; }
    .label { font-weight: 600; }
    .hint { color: var(--ink-soft); font-size: 0.8125rem; }
    .count {
      min-width: 1.5rem;
      padding: 0 var(--space-2);
      border-radius: 999px;
      background: var(--gold);
      color: var(--burgundy-deep);
      font-size: 0.8125rem;
      font-weight: 700;
      line-height: 1.5rem;
      text-align: center;
    }
    .chevron { color: var(--ink-soft); font-size: 1.25rem; line-height: 1; }
  `,
  template: `
    <div class="page stack">
      <div class="page-head">
        <h1>Mehr</h1>
      </div>
      @for (group of groups; track group.title) {
        <section class="group" [attr.aria-labelledby]="'more-' + $index">
          <h2 [id]="'more-' + $index">{{ group.title }}</h2>
          <ul class="list">
            @for (entry of group.entries; track entry.route) {
              <li>
                <a [routerLink]="entry.route">
                  <span class="icon"><app-icon [name]="entry.icon" /></span>
                  <span class="text">
                    <span class="label">{{ entry.label }}</span>
                    <span class="hint">{{ entry.hint }}</span>
                  </span>
                  @if (entry.route === '/drafts' && counts.counts().ready > 0) {
                    <span class="count" [attr.aria-label]="counts.counts().ready + ' fertig'">{{ counts.counts().ready }}</span>
                  } @else {
                    <span></span>
                  }
                  <span class="chevron" aria-hidden="true">›</span>
                </a>
              </li>
            }
          </ul>
        </section>
      }
    </div>
  `,
})
export class More {
  protected readonly counts = inject(CaptureCountsService);
  protected readonly groups: readonly MoreGroup[] = [
    {
      title: 'Gemeinsam',
      entries: [
        { label: 'Feed', hint: 'Was deine Freunde trinken', route: '/feed', icon: 'people' },
        { label: 'Freunde', hint: 'Freunde finden und verwalten', route: '/friends', icon: 'friends' },
      ],
    },
    {
      title: 'Keller',
      entries: [
        { label: 'Entwürfe', hint: 'Erfasste Flaschen prüfen und einlagern', route: '/drafts', icon: 'inbox' },
        { label: 'Archiv', hint: 'Getrunkene und entfernte Flaschen', route: '/archive', icon: 'archive' },
      ],
    },
    {
      title: 'App',
      entries: [{ label: 'Einstellungen', hint: 'Profil, Darstellung, Länder und Rebsorten', route: '/settings', icon: 'gear' }],
    },
  ];
}
