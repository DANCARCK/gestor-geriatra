import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { Observable, finalize } from 'rxjs';
import { mensajeDeError } from '../../../core/errores/mensaje-error';
import { Alerta } from '../../../shared/alerta/alerta';
import { ControlSegmentado, OpcionSegmentada } from '../../../shared/control-segmentado/control-segmentado';
import { Encabezado } from '../../../shared/encabezado/encabezado';
import { EstadoVacio } from '../../../shared/estado-vacio/estado-vacio';
import { FormularioRechazo } from '../formulario-rechazo/formulario-rechazo';
import { SolicitudFila } from '../solicitud-fila/solicitud-fila';
import { EstadoSolicitud, Solicitud, SolicitudesService } from '../solicitudes.service';

const PESTANAS: readonly OpcionSegmentada<EstadoSolicitud>[] = [
  { valor: 'pendiente', titulo: 'Pendientes' },
  { valor: 'aprobada', titulo: 'Aprobadas' },
  { valor: 'rechazada', titulo: 'Rechazadas' },
];

const VACIOS: Record<EstadoSolicitud, { titulo: string; texto: string }> = {
  pendiente: { titulo: 'No hay solicitudes pendientes', texto: 'Cuando un geriatra pida acceso, su solicitud aparecerá aquí.' },
  aprobada: { titulo: 'Aún no hay solicitudes aprobadas', texto: 'Las cuentas que apruebes aparecerán aquí.' },
  rechazada: { titulo: 'No hay solicitudes rechazadas', texto: 'Las solicitudes que rechaces aparecerán aquí, con su motivo.' },
};

@Component({
  selector: 'app-solicitudes',
  imports: [Alerta, ControlSegmentado, Encabezado, EstadoVacio, FormularioRechazo, SolicitudFila],
  templateUrl: './solicitudes.html',
})
export class Solicitudes implements OnInit {
  private readonly servicio = inject(SolicitudesService);

  protected readonly pestanas = PESTANAS;
  protected readonly estado = signal<EstadoSolicitud>('pendiente');
  protected readonly solicitudes = signal<Solicitud[]>([]);
  protected readonly error = signal<string | null>(null);
  protected readonly ocupado = signal(false);
  protected readonly rechazando = signal<string | null>(null);

  ngOnInit(): void {
    this.cargar();
  }

  protected vacio(): { titulo: string; texto: string } {
    return VACIOS[this.estado()];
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
    this.rechazando.set(folioGeriatra);
  }

  protected confirmarRechazo(folioGeriatra: string, motivo: string): void {
    const limpio = motivo.trim();
    if (limpio === '') {
      this.error.set('Indica el motivo del rechazo');
      return;
    }
    this.ejecutar(() => this.servicio.rechazar(folioGeriatra, limpio));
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
