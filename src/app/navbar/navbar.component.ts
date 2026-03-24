import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { User, UserService } from '../services/user.service';
import { Subscription } from 'rxjs';
import { UserContextService } from '../services/user-context.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.css'
})
export class NavbarComponent {
   appName = 'Sistema MRO';

    // Datos del usuario
  usuario: User | null = null;
  nombreCompleto: string = '';
  dni: string = '';
  rol: string = '';
  iniciales: string = '';

  // Estado del menú (para responsive)
  menuAbierto: boolean = false;

   // Suscripción para cambios del usuario
  private userSubscription: Subscription | undefined;
  
  // Para menú activo
  isActive(route: string): boolean {
    return window.location.pathname === route;
  }


   constructor(
    private userService: UserService,
    private userContextService: UserContextService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // Suscribirse a cambios del usuario
    this.userSubscription = this.userService.currentUser$.subscribe(user => {
      this.usuario = user;
      if (user) {
        this.nombreCompleto = this.userService.getFullName();
        this.dni = user.dni || '';
        this.rol = user.rol || '';
        //this.iniciales = this.getIniciales(user.nombre, user.apellido);
      } else {
        this.nombreCompleto = '';
        this.dni = '';
        this.rol = '';
        this.iniciales = '';
      }
    });
  }


   ngOnDestroy(): void {
    // Desuscribirse para evitar memory leaks
    if (this.userSubscription) {
      this.userSubscription.unsubscribe();
    }
  }

    // Cerrar sesión
  logout(): void {
    this.userService.clearCurrentUser();
    this.userContextService.clearCache();
    
    // Limpiar datos específicos del usuario en localStorage
    ['user_dni', 'user_id', 'user_nombre', 'user_apellido'].forEach(key => {
      localStorage.removeItem(key);
    });
    
    // Redirigir al login
    this.router.navigate(['/login']);
    this.menuAbierto = false;
  }

   // Navegar a perfil
  irAPerfil(): void {
    this.router.navigate(['/perfil']);
    this.menuAbierto = false;
  }

  // Verificar si el usuario tiene un rol específico (para mostrar elementos condicionales)
  tieneRol(rolesPermitidos: string[]): boolean {
    if (!this.rol) return false;
    return rolesPermitidos.includes(this.rol);
  }
}
