import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiConfigService, isValidServerUrl } from '../../core/api-config.service';
import { AuthService } from '../../core/auth.service';
import { GLASS_TINTS, GlassTint } from '../../core/glass-tint';
import { GlassTintService } from '../../core/glass-tint.service';
import { ThemeService } from '../../core/theme.service';
import { THEMES, ThemeId } from '../../core/themes';
import { ToastService } from '../../core/toast.service';

@Component({
  selector: 'app-settings',
  imports: [FormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './settings.html',
})
export class Settings {
  protected readonly config = inject(ApiConfigService);
  protected readonly auth = inject(AuthService);
  protected readonly themes = THEMES;
  protected readonly themeService = inject(ThemeService);
  protected readonly glassTints = GLASS_TINTS;
  protected readonly glassTint = inject(GlassTintService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  protected readonly url = signal(this.config.baseUrl());
  protected readonly invalid = signal(false);

  protected async save(): Promise<void> {
    if (!isValidServerUrl(this.url())) {
      this.invalid.set(true);
      return;
    }
    this.invalid.set(false);
    await this.config.setServerUrl(this.url());
    this.toast.info('Server-Adresse gespeichert.');
    await this.router.navigateByUrl('/');
  }

  protected schemeLabel(scheme: string): string {
    return scheme === 'auto' ? 'folgt dem Gerät' : scheme === 'dark' ? 'dunkel' : 'hell';
  }

  protected pick(id: ThemeId): void {
    void this.themeService.set(id);
  }

  protected pickGlass(tint: GlassTint): void {
    void this.glassTint.set(tint);
  }

  protected async logout(): Promise<void> {
    await this.auth.logout();
    await this.router.navigateByUrl('/login');
  }
}
