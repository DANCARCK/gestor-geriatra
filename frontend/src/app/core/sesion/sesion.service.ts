import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, catchError, map, of, switchMap, tap, throwError } from 'rxjs';
import { CsrfService } from '../csrf/csrf.service';
import { Credenciales, UsuarioSesion } from './sesion.models';

const URL_SESION = '/api/cuentas/sesion';

@Injectable({ providedIn: 'root' })
export class SesionService {
  private readonly http = inject(HttpClient);
  private readonly csrf = inject(CsrfService);
  private readonly usuarioActual = signal<UsuarioSesion | null>(null);

  readonly usuario = this.usuarioActual.asReadonly();

  restaurar(): Observable<void> {
    return this.http.get<UsuarioSesion>(URL_SESION).pipe(
      tap((usuario) => this.usuarioActual.set(usuario)),
      map(() => undefined),
      catchError((error: HttpErrorResponse) => {
        if (error.status !== 401) {
          return throwError(() => error);
        }
        this.limpiar();
        return of(undefined);
      }),
    );
  }

  iniciar(credenciales: Credenciales): Observable<UsuarioSesion> {
    return this.http.post<UsuarioSesion>(URL_SESION, credenciales).pipe(
      switchMap((usuario) => this.csrf.renovar().pipe(map(() => usuario))),
      tap((usuario) => this.usuarioActual.set(usuario)),
    );
  }

  cerrar(): Observable<void> {
    return this.http.delete<void>(URL_SESION).pipe(
      tap(() => this.limpiar()),
      switchMap(() => this.csrf.renovar()),
    );
  }

  limpiar(): void {
    this.usuarioActual.set(null);
  }
}
