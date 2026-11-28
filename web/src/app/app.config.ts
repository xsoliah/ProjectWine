import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { routes } from './app.routes';
import { ApiConfigService } from './core/api-config.service';
import { apiInterceptor } from './core/api.interceptor';
import { AuthService } from './core/auth.service';
import { GlassTintService } from './core/glass-tint.service';
import { ThemeService } from './core/theme.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(withInterceptors([apiInterceptor])),
    provideAppInitializer(() =>
      Promise.all([inject(ApiConfigService).init(), inject(AuthService).init(), inject(ThemeService).init(), inject(GlassTintService).init()]),
    ),
  ],
};
