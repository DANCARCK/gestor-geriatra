import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from 'src/app/services/auth.service';

@Component({
  selector: 'app-lawton-screen',
  templateUrl: './lawton-screen.component.html',
  styleUrls: ['./lawton-screen.component.css']
})
export class LawtonScreenComponent implements OnInit{
  constructor(
    private router: Router,
    private authService: AuthService,
  ){}

  ngOnInit(): void {
    if (!this.authService.isAuthenticated()) {
      console.log("Usuario NO Autenticado")
      this.router.navigate(["login"])
    }
  }
}
