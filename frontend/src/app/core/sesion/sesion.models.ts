export type Rol = 'administrador' | 'geriatra';

export interface UsuarioSesion {
  email: string;
  rol: Rol;
  nombre?: string;
  apellidos?: string;
}

export interface Credenciales {
  email: string;
  contrasena: string;
}
