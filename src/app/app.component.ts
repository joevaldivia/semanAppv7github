import { Component, OnInit } from '@angular/core';
import { Router, RouterOutlet, RouterLink, RouterLinkActive, NavigationEnd } from '@angular/router';
import { CommonModule } from '@angular/common';
import { filter } from 'rxjs/operators';

import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatListModule } from '@angular/material/list';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';

import { UserService } from './services/user.service';
import { AuthService } from './services/auth.service';
import { UserContextService } from './services/user-context.service';
import { PersonalService } from './personal/personal.service';
import { catchError } from 'rxjs/operators';
import { of } from 'rxjs';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatSidenavModule,
    MatToolbarModule,
    MatIconModule,
    MatButtonModule,
    MatListModule,
    MatMenuModule,
    MatDividerModule,
    MatTooltipModule,
  ],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent implements OnInit {
  isLoginPage = true;
  nombreCompleto = '';
  rol = '';

  readonly navItems = [
    { label: 'Inicio',          icon: 'home',             route: '/home' },
    { label: 'Personal',        icon: 'people',            route: '/personal' },
    { label: 'Registrar Horas', icon: 'schedule',          route: '/horashombre' },
    { label: 'Banco de Tareas', icon: 'assignment',        route: '/bancotareas' },
    { label: 'Trabajos MRO',    icon: 'flight_takeoff',    route: '/trabajosmro' },
    { label: 'Resumen Horas',   icon: 'bar_chart',         route: '/resumenhorashombre' },
    { label: 'Usuarios',        icon: 'manage_accounts',   route: '/usuarios' },
    { label: 'Organización',    icon: 'account_tree',      route: '/organizacion' },
  ];

  constructor(
    private router: Router,
    private userService: UserService,
    private authService: AuthService,
    private userContextService: UserContextService,
    private personalService: PersonalService
  ) {}

  ngOnInit(): void {
    this.router.events
      .pipe(filter(e => e instanceof NavigationEnd))
      .subscribe((e: any) => {
        const url: string = e.urlAfterRedirects;
        this.isLoginPage = url === '/' || url.startsWith('/login');
      });

    this.userService.currentUser$.subscribe(user => {
      this.nombreCompleto = user ? `${user.nombre} ${user.apellido}` : '';
      this.rol = user?.rol ?? '';

      // Resolver la gerencia del gerente una sola vez al detectar el login
      if (user?.rol === 'gerente' && !this.authService.getGerenteGerencia()) {
        this.personalService.getPersonalList()
          .pipe(catchError(() => of([])))
          .subscribe((personal: any[]) => {
            const p = personal.find((x: any) => x.dni === user.dni);
            if (p?.gerencia) this.authService.setGerenteGerencia(p.gerencia);
          });
      }
    });
  }

  logout(): void {
    this.userService.clearCurrentUser();
    this.userContextService.clearCache();
    ['user_dni', 'user_id', 'user_nombre', 'user_apellido'].forEach(k =>
      localStorage.removeItem(k)
    );
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
