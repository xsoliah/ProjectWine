import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

export interface SectionSwitchItem {
  label: string;
  route: string;
}

/** Phones only: switches between two pages that share one tab of the navigation. Hidden from 960 px. */
@Component({
  selector: 'app-section-switch',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="segmented" role="group" [attr.aria-label]="label()">
      @for (item of items(); track item.route) {
        <a class="chip" [routerLink]="item.route" [attr.aria-current]="item.route === current() ? 'page' : null"
          [attr.aria-pressed]="item.route === current()">{{ item.label }}</a>
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
    }
    .segmented {
      display: inline-flex;
      gap: var(--space-2);
    }
    .chip {
      text-decoration: none;
    }
    @media (min-width: 960px) {
      :host {
        display: none;
      }
    }
  `,
})
export class SectionSwitch {
  readonly items = input.required<readonly [SectionSwitchItem, SectionSwitchItem]>();
  /** Route of the page that is open. */
  readonly current = input.required<string>();
  readonly label = input('Bereich');
}

export const RACKS_SWITCH = [
  { label: 'Regale', route: '/racks' },
  { label: 'Kellerraum', route: '/cellar-room' },
] as const satisfies readonly [SectionSwitchItem, SectionSwitchItem];

export const TASTINGS_SWITCH = [
  { label: 'Verkostungen', route: '/tastings' },
  { label: 'Essen', route: '/food' },
] as const satisfies readonly [SectionSwitchItem, SectionSwitchItem];
