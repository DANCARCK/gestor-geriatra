import { DatePipe } from '@angular/common';
import { Component, computed, input, output } from '@angular/core';
import { Avatar } from '../../../shared/avatar/avatar';
import { iniciales } from '../../../shared/utilidades/iniciales';
import { Solicitud } from '../solicitudes.service';

@Component({
  selector: 'app-solicitud-fila',
  imports: [DatePipe, Avatar],
  host: { style: 'display: block' },
  templateUrl: './solicitud-fila.html',
  styleUrl: './solicitud-fila.css',
})
export class SolicitudFila {
  readonly solicitud = input.required<Solicitud>();
  readonly ocupado = input(false);
  readonly aprobar = output<void>();
  readonly rechazar = output<void>();

  protected readonly siglas = computed(() => iniciales(this.solicitud().nombre, this.solicitud().apellidos));
  protected readonly pendiente = computed(() => this.solicitud().estado === 'pendiente');
}
