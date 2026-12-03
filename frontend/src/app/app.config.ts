import { registerLocaleData } from '@angular/common';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import localeEs from '@angular/common/locales/es';
import {
  ApplicationConfig,
  LOCALE_ID,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { catchError, firstValueFrom, of } from 'rxjs';
import { routes } from './app.routes';
import { csrfInterceptor } from './core/csrf/csrf.interceptor';
import { erroresInterceptor } from './core/errores/errores.interceptor';
import { SesionService } from './core/sesion/sesion.service';

registerLocaleData(localeEs);

export const appConfig: ApplicationConfig = {
  providers: [
    { provide: LOCALE_ID, useValue: 'es' },
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(withInterceptors([csrfInterceptor, erroresInterceptor])),
    provideAppInitializer(() =>
      firstValueFrom(
        inject(SesionService)
          .restaurar()
          .pipe(
            catchError((error) => {
              console.error('No se pudo restaurar la sesión', error.status);
              return of(undefined);
            }),
          ),
      ),
    ),
  ],
};
