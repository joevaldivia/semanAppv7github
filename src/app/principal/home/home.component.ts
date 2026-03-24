import { Component } from '@angular/core';
import { CommonModule } from '@angular/common'; // 
import { FormsModule } from '@angular/forms';
import { User, UserService } from '../../services/user.service';
import { Subscription } from 'rxjs';
import { Router } from '@angular/router';
import { UserContextService } from '../../services/user-context.service';
@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})
export class HomeComponent {

   // Datos del usuario
  usuario: User | null = null;
  nombreCompleto: string = '';
  dni: string = '';
  rol: string = '';
  
  // Para suscripciones
  private userSubscription: Subscription | undefined;
  
  // Información adicional del usuario (para demostración)
  userInfo: any = {
    ultimoAcceso: '',
    fechaRegistro: '',
    email: ''
  };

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
        // Cargar datos del usuario
        this.loadUserData(user);
        
        // Actualizar cache en el servicio de contexto
        this.userContextService.refreshCache();
        
        // Guardar datos en localStorage para otros componentes
        this.saveUserDataForOtherComponents();
      } else {
        // Si no hay usuario, redirigir al login
        this.router.navigate(['/login']);
      }
    });
  }

  ngOnDestroy(): void {
    // Desuscribirse para evitar memory leaks
    if (this.userSubscription) {
      this.userSubscription.unsubscribe();
    }
  }

  // Cargar datos del usuario
  private loadUserData(user: User): void {
    this.nombreCompleto = this.userService.getFullName();
    this.dni = user.dni || 'No registrado';
    this.rol = user.rol || 'usuario';
    
    this.userInfo = {
      ultimoAcceso: user.ultimo_acceso ? 
        new Date(user.ultimo_acceso).toLocaleString('es-ES') : 'Nunca',
      fechaRegistro: user.fecha_registro ? 
        new Date(user.fecha_registro).toLocaleDateString('es-ES') : 'No disponible',
      email: user.email
    };
  }

  // Guardar datos para otros componentes
  private saveUserDataForOtherComponents(): void {
    if (this.usuario) {
      // Guardar datos específicos para consultas
      localStorage.setItem('user_dni', this.usuario.dni || '');
      localStorage.setItem('user_id', this.usuario.id.toString());
      localStorage.setItem('user_nombre', this.usuario.nombre);
      localStorage.setItem('user_apellido', this.usuario.apellido);
      
      // Guardar en el servicio de contexto
      this.userService.saveUserData('fullInfo', {
        dni: this.usuario.dni,
        nombre: this.usuario.nombre,
        apellido: this.usuario.apellido,
        rol: this.usuario.rol
      });
    }
  }

  // Método para obtener datos del usuario (para usar en otros métodos)
  getUserDataForQuery(): any {
    return {
      dni: this.dni,
      nombre: this.usuario?.nombre || '',
      apellido: this.usuario?.apellido || '',
      id: this.usuario?.id || null
    };
  }

  // Ejemplo: Método que usa los datos del usuario en una consulta
  realizarConsultaConUsuario(): void {
    const userData = this.getUserDataForQuery();
    
    console.log('Realizando consulta para usuario:', {
      dni: userData.dni,
      nombreCompleto: `${userData.nombre} ${userData.apellido}`,
      timestamp: new Date().toISOString()
    });
    
    // Aquí iría tu lógica de consulta real
    // Ejemplo: this.someService.getDataByUser(userData.dni);
  }

  logout(): void {
    // Limpiar datos
    this.userService.clearCurrentUser();
    this.userContextService.clearCache();
    
    // Limpiar localStorage específico
    localStorage.removeItem('user_dni');
    localStorage.removeItem('user_id');
    localStorage.removeItem('user_nombre');
    localStorage.removeItem('user_apellido');
    
    // Redirigir al login
    this.router.navigate(['/login']);
  }

}
