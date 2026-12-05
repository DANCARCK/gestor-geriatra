import { Component, computed, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { UsuarioSesion } from '../../core/sesion/sesion.models';
import { Avatar } from '../../shared/avatar/avatar';
import { Icono } from '../../shared/icono/icono';
import { Marca } from '../../shared/marca/marca';
import { iniciales } from '../../shared/utilidades/iniciales';

@Component({
  selector: 'app-barra-lateral',
  imports: [RouterLink, RouterLinkActive, Avatar, Icono, Marca],
  templateUrl: './barra-lateral.html',
  styleUrl: './barra-lateral.css',
})
export class BarraLateral {
  readonly usuario = input.required<UsuarioSesion>();
  readonly colapsado = input(false);
  readonly alternar = output<void>();
  readonly cerrarSesion = output<void>();

  protected readonly nombre = computed(() => [this.usuario().nombre, this.usuario().apellidos].filter(Boolean).join(' '));
  protected readonly siglas = computed(() => {
    const actual = this.usuario();
    return iniciales(actual.nombre, actual.apellidos) || iniciales(actual.email);
  });
  protected readonly rol = computed(() => (this.usuario().rol === 'administrador' ? 'Administrador' : 'Geriatra'));
}
