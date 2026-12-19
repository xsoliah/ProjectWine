import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

export interface SectionSwitchItem {
  label: string;
  route: string;
}

/** Phones only: switches between the pages that share one tab of the navigation. Hidden from 960 px. */
@Component({
  selector: 'app-section-switch',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav class="segmented" [attr.aria-label]="label()">
      @for (item of items(); track item.route) {
        <a class="segment" [routerLink]="item.route" [attr.aria-current]="item.route === current() ? 'page' : null">{{ item.label }}</a>
      }
    </nav>
  `,
  styles: `
    :host {
      display: block;
    }
    .segmented {
      display: grid;
      grid-auto-columns: minmax(0, 1fr);
      grid-auto-flow: column;
      padding: 3px;
      border: 1px solid var(--line);
      border-radius: var(--radius-m);
      background: var(--surface-2);
    }
    .segment {
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 2.75rem;
      border-radius: calc(var(--radius-m) - 3px);
      color: var(--ink-soft);
      font-weight: 600;
      text-decoration: none;
      transition: background-color 0.15s, color 0.15s;
    }
    .segment[aria-current='page'] {
      background: var(--burgundy);
      color: var(--on-burgundy);
      box-shadow: 0 1px 3px rgb(0 0 0 / 0.25);
    }
    @media (min-width: 960px) {
      :host {
        display: none;
      }
    }
  `,
})
export class SectionSwitch {
  readonly items = input.required<readonly SectionSwitchItem[]>();
  /** Route of the page that is open. */
  readonly current = input.required<string>();
  readonly label = input('Bereich');
}

export const CELLAR_SWITCH = [
  { label: 'Übersicht', route: '/' },
  { label: 'Weine', route: '/cellar' },
  { label: 'Regale', route: '/racks' },
  { label: 'Raum', route: '/cellar-room' },
] as const satisfies readonly SectionSwitchItem[];

export const TASTINGS_SWITCH = [
  { label: 'Verkostungen', route: '/tastings' },
  { label: 'Essen', route: '/food' },
] as const satisfies readonly SectionSwitchItem[];

export const FEED_SWITCH = [
  { label: 'Feed', route: '/feed' },
  { label: 'Freunde', route: '/friends' },
] as const satisfies readonly SectionSwitchItem[];
