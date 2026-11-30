import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Switch between the feed and the friends page (on phones both share one tab of the navigation). */
@Component({
  selector: 'app-social-tabs',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="segmented" role="group" aria-label="Freunde">
      <a class="chip" routerLink="/feed" [attr.aria-pressed]="current() === 'feed'">Feed</a>
      <a class="chip" routerLink="/friends" [attr.aria-pressed]="current() === 'friends'">Freunde</a>
    </div>
  `,
  styles: `
    .segmented {
      display: inline-flex;
      gap: var(--space-2);
    }
    .chip {
      text-decoration: none;
    }
  `,
})
export class SocialTabs {
  readonly current = input.required<'feed' | 'friends'>();
}
