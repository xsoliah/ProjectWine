import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiConfigService, isValidServerUrl } from '../../core/api-config.service';
import { ApiService } from '../../core/api.service';
import { errorMessage } from '../../core/errors';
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

  private readonly api = inject(ApiService);

  protected readonly url = signal(this.config.baseUrl());
  protected readonly invalid = signal(false);

  protected readonly displayName = signal('');
  protected readonly shareActivity = signal(true);
  protected readonly shareCellar = signal(true);
  protected readonly profileLoaded = signal(false);
  protected readonly profileBusy = signal(false);
  protected readonly profileError = signal<string | null>(null);

  constructor() {
    if (this.auth.isAuthenticated()) void this.loadProfile();
  }

  private async loadProfile(): Promise<void> {
    try {
      const profile = await this.api.getProfile();
      this.displayName.set(profile.displayName);
      this.shareActivity.set(profile.shareActivity);
      this.shareCellar.set(profile.shareCellar);
      this.profileLoaded.set(true);
    } catch (e) {
      this.profileError.set(errorMessage(e));
    }
  }

  protected async saveProfile(): Promise<void> {
    this.profileBusy.set(true);
    this.profileError.set(null);
    try {
      const saved = await this.api.updateProfile({
        displayName: this.displayName(),
        shareActivity: this.shareActivity(),
        shareCellar: this.shareCellar(),
      });
      this.displayName.set(saved.displayName);
      this.toast.info('Profil gespeichert.');
    } catch (e) {
      // For example "Dieser Anzeigename ist bereits vergeben." - the old name stays.
      this.profileError.set(errorMessage(e));
    } finally {
      this.profileBusy.set(false);
    }
  }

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
