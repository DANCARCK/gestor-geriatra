import { DOCUMENT } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, of } from 'rxjs';

const NOMBRE_COOKIE = 'csrftoken';

@Injectable({ providedIn: 'root' })
export class CsrfService {
  private readonly http = inject(HttpClient);
  private readonly documento = inject(DOCUMENT);

  asegurar(): Observable<void> {
    return this.token() === null ? this.renovar() : of(undefined);
  }

  renovar(): Observable<void> {
    return this.http.get<void>('/api/cuentas/csrf').pipe(map(() => undefined));
  }

  token(): string | null {
    const cookie = this.documento.cookie.split('; ').find((c) => c.startsWith(`${NOMBRE_COOKIE}=`));
    return cookie === undefined ? null : decodeURIComponent(cookie.substring(NOMBRE_COOKIE.length + 1));
  }
}
