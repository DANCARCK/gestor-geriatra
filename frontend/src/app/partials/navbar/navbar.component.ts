import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from 'src/app/services/auth.service';

declare var $:any;

@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.css']
})
export class NavbarComponent implements OnInit {
  constructor(
    private router: Router,
    private authService: AuthService
  ){}

  ngOnInit(): void {

  }
  public clickNavLink(link: string) {
    this.router.navigate([link]);
    setTimeout(() => {
      this.activarLink(link);
    }, 100);
  }

  public activarLink(link: string){
    if(link == "home"){
      $("#indice-Lawton").removeClass("active");
      $("#graficas").removeClass("active");
      $("#home").addClass("active");
    }else if(link == "indice-Lawton"){
      $("#home").removeClass("active");
      $("#graficas").removeClass("active");
      $("#indice-Lawton").addClass("active");
    }else if(link == "graficas"){
      $("#home").removeClass("active");
      $("#indice-Lawton").removeClass("active");
      $("#graficas").addClass("active");
    }
  }

  public logout(){
    this.authService.logout()
  }

}
