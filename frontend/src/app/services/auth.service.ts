import { Injectable } from '@angular/core';
import { Router } from '@angular/router';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  constructor(
    private router: Router
  ){}

  // Funcion para asignar el localStorage
  loginLS(token: string) {
    const key = token;
    localStorage.setItem('authToken', key);
    this.router.navigate(["/home"]);
  }

  // Funcion para destruir el localStorage
  logout() {
    localStorage.removeItem('authToken');
    this.router.navigate(['']);
  }

  // Funcion para verificar si esta autenticado
  isAuthenticated(): boolean {
    return !!localStorage.getItem('authToken');
  }
}
