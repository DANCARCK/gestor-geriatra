import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { Observable, finalize } from 'rxjs';
import { mensajeDeError } from '../../core/errores/mensaje-error';
import { Encabezado } from '../../shared/encabezado';
import { Icono } from '../../shared/icono';
import { iniciales } from '../../shared/iniciales';
import { EstadoSolicitud, Solicitud, SolicitudesService } from './solicitudes.service';

const PESTANAS: { estado: EstadoSolicitud; titulo: string }[] = [
  { estado: 'pendiente', titulo: 'Pendientes' },
  { estado: 'aprobada', titulo: 'Aprobadas' },
  { estado: 'rechazada', titulo: 'Rechazadas' },
];

const VACIOS: Record<EstadoSolicitud, { titulo: string; texto: string }> = {
  pendiente: { titulo: 'No hay solicitudes pendientes', texto: 'Cuando un geriatra pida acceso, su solicitud aparecerá aquí.' },
  aprobada: { titulo: 'Aún no hay solicitudes aprobadas', texto: 'Las cuentas que apruebes aparecerán aquí.' },
  rechazada: { titulo: 'No hay solicitudes rechazadas', texto: 'Las solicitudes que rechaces aparecerán aquí, con su motivo.' },
};

@Component({
  selector: 'app-solicitudes',
  imports: [DatePipe, Encabezado, Icono],
  styles: `
    .acciones {
      display: flex;
      flex: none;
      gap: 0.5rem;
    }

    .acciones-formulario {
      display: flex;
      gap: 0.75rem;
    }

    @media (max-width: 40rem) {
      .fila-solicitud {
        flex-wrap: wrap;
      }

      .acciones {
        width: 100%;
      }

      .acciones .boton {
        flex: 1;
      }
    }
  `,
  template: `
    <app-encabezado titulo="Solicitudes de registro" subtitulo="Revisa las cuentas de geriatras que esperan aprobación." />
    <section class="pagina">
      <div class="segmentado" role="group" aria-label="Estado de la solicitud">
        @for (pestana of pestanas; track pestana.estado) {
          <button
            type="button"
            [class.activo]="estado() === pestana.estado"
            [attr.aria-pressed]="estado() === pestana.estado"
            (click)="cambiarEstado(pestana.estado)"
          >
            {{ pestana.titulo }}
          </button>
        }
      </div>

      @if (error(); as mensaje) {
        <p role="alert" class="alerta alerta-error"><app-icono nombre="alerta" />{{ mensaje }}</p>
      }

      @if (rechazando(); as folio) {
        <form class="tarjeta tarjeta-formulario formulario" (submit)="$event.preventDefault()">
          <h2>Rechazar solicitud</h2>
          <label class="campo">
            Motivo del rechazo
            <input name="motivo" maxlength="500" [value]="motivo()" (input)="escribirMotivo($event)" />
            <span class="ayuda">El motivo queda registrado en la solicitud.</span>
          </label>
          <div class="acciones-formulario">
            <button type="button" class="boton boton-peligro" [disabled]="ocupado()" (click)="confirmarRechazo(folio)">
              Confirmar rechazo
            </button>
            <button type="button" class="boton boton-secundario" (click)="rechazando.set(null)">Cancelar</button>
          </div>
        </form>
      }

      @if (solicitudes().length === 0) {
        <div class="vacio">
          <span class="vacio-icono"><app-icono nombre="solicitudes" [tamano]="26" /></span>
          <h2>{{ vacio().titulo }}</h2>
          <p>{{ vacio().texto }}</p>
        </div>
      } @else {
        <ul class="grupo">
          @for (solicitud of solicitudes(); track solicitud.folioGeriatra) {
            <li class="fila fila-solicitud">
              <span class="avatar">{{ siglas(solicitud) }}</span>
              <div class="fila-texto">
                <strong>{{ solicitud.nombre }} {{ solicitud.apellidos }}</strong>
                <span class="meta">{{ solicitud.email }}</span>
                <span class="meta">Cédula {{ solicitud.cedulaProfesional }}</span>
                <span class="meta">Solicitada el {{ solicitud.fechaSolicitud | date: 'd MMM y' }}</span>
                @if (solicitud.estado === 'rechazada' && solicitud.motivoRechazo) {
                  <span class="meta">Motivo: {{ solicitud.motivoRechazo }}</span>
                }
              </div>
              @if (estado() === 'pendiente') {
                <div class="acciones">
                  <button type="button" class="boton boton-primario boton-chico" [disabled]="ocupado()" (click)="aprobar(solicitud.folioGeriatra)">
                    Aprobar
                  </button>
                  <button
                    type="button"
                    class="boton boton-secundario boton-chico"
                    [disabled]="ocupado()"
                    (click)="iniciarRechazo(solicitud.folioGeriatra)"
                  >
                    Rechazar
                  </button>
                </div>
              }
            </li>
          }
        </ul>
      }
    </section>
  `,
})
export class Solicitudes implements OnInit {
  private readonly servicio = inject(SolicitudesService);

  protected readonly pestanas = PESTANAS;
  protected readonly estado = signal<EstadoSolicitud>('pendiente');
  protected readonly solicitudes = signal<Solicitud[]>([]);
  protected readonly error = signal<string | null>(null);
  protected readonly ocupado = signal(false);
  protected readonly rechazando = signal<string | null>(null);
  protected readonly motivo = signal('');

  ngOnInit(): void {
    this.cargar();
  }

  protected vacio(): { titulo: string; texto: string } {
    return VACIOS[this.estado()];
  }

  protected siglas(solicitud: Solicitud): string {
    return iniciales(solicitud.nombre, solicitud.apellidos);
  }

  protected cambiarEstado(estado: EstadoSolicitud): void {
    this.estado.set(estado);
    this.rechazando.set(null);
    this.error.set(null);
    this.cargar();
  }

  protected aprobar(folioGeriatra: string): void {
    this.ejecutar(() => this.servicio.aprobar(folioGeriatra));
  }

  protected iniciarRechazo(folioGeriatra: string): void {
    this.error.set(null);
    this.motivo.set('');
    this.rechazando.set(folioGeriatra);
  }

  protected escribirMotivo(evento: Event): void {
    this.motivo.set((evento.target as HTMLInputElement).value);
  }

  protected confirmarRechazo(folioGeriatra: string): void {
    const motivo = this.motivo().trim();
    if (motivo === '') {
      this.error.set('Indica el motivo del rechazo');
      return;
    }
    this.ejecutar(() => this.servicio.rechazar(folioGeriatra, motivo));
  }

  private ejecutar(operacion: () => Observable<void>): void {
    if (this.ocupado()) {
      return;
    }
    this.ocupado.set(true);
    this.error.set(null);
    operacion().pipe(finalize(() => this.ocupado.set(false))).subscribe({
      next: () => {
        this.rechazando.set(null);
        this.cargar();
      },
      error: (error: unknown) => {
        this.error.set(mensajeDeError(error));
        if (error instanceof HttpErrorResponse && error.status === 409) {
          this.rechazando.set(null);
          this.cargar();
        }
      },
    });
  }

  private cargar(): void {
    this.servicio.listar(this.estado()).subscribe({
      next: (solicitudes) => this.solicitudes.set(solicitudes),
      error: (error: unknown) => this.error.set(mensajeDeError(error)),
    });
  }
}
