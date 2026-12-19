import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  isDevMode,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideServiceWorker } from '@angular/service-worker';
import { Capacitor } from '@capacitor/core';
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
    // Keeps the app files in the browser so the quick capture opens without a connection (the native app ships them).
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode() && !Capacitor.isNativePlatform(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
    provideAppInitializer(() =>
      Promise.all([inject(ApiConfigService).init(), inject(AuthService).init(), inject(ThemeService).init(), inject(GlassTintService).init()]),
    ),
  ],
};
