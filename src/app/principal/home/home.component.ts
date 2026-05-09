import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';

import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';

import { User, UserService } from '../../services/user.service';
import { UserContextService } from '../../services/user-context.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
  ],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})
export class HomeComponent implements OnInit, OnDestroy {
  usuario: User | null = null;
  nombreCompleto = '';
  dni = '';
  rol = '';

  private userSub: Subscription | undefined;

  constructor(
    private userService: UserService,
    private userContextService: UserContextService
  ) {}

  ngOnInit(): void {
    this.userSub = this.userService.currentUser$.subscribe(user => {
      this.usuario = user;
      if (user) {
        this.nombreCompleto = this.userService.getFullName();
        this.dni = user.dni || '';
        this.rol = user.rol || '';
        this.userContextService.refreshCache();
        this.persistUserLocals(user);
      }
    });
  }

  ngOnDestroy(): void {
    this.userSub?.unsubscribe();
  }

  private persistUserLocals(user: User): void {
    localStorage.setItem('user_dni', user.dni || '');
    localStorage.setItem('user_id', user.id.toString());
    localStorage.setItem('user_nombre', user.nombre);
    localStorage.setItem('user_apellido', user.apellido);
    this.userService.saveUserData('fullInfo', {
      dni: user.dni, nombre: user.nombre,
      apellido: user.apellido, rol: user.rol
    });
  }
}
