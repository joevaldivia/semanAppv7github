import { Injectable } from '@angular/core';
import { UserService } from './user.service';

@Injectable({
  providedIn: 'root'
})
export class UserContextService {
  
  // Cache de datos del usuario para evitar llamadas repetidas
  private userCache: any = null;

  constructor(private userService: UserService) {
    // Inicializar cache
    this.loadUserCache();
  }

  // Cargar datos del usuario en cache
  private loadUserCache(): void {
    const user = this.userService.getCurrentUser();
    if (user) {
      this.userCache = {
        id: user.id,
        dni: user.dni,
        nombre: user.nombre,
        apellido: user.apellido,
        nombreCompleto: `${user.nombre} ${user.apellido}`,
        username: user.username,
        email: user.email,
        rol: user.rol,
        activo: user.activo
      };
    }
  }

  // ===== MÉTODOS PARA OBTENER DATOS DEL USUARIO =====

  // Obtener DNI para consultas
  getDniForQuery(): string {
    return this.userCache?.dni || '';
  }

  getUserCache(): any {
  return this.userCache;
}
  // Obtener ID para consultas
  getIdForQuery(): number | null {
    return this.userCache?.id || null;
  }

  // Obtener nombre completo para mostrar
  getDisplayName(): string {
    return this.userCache?.nombreCompleto || 'Usuario';
  }

  // Obtener información completa para formularios
  getUserInfoForForms(): any {
    return {
      dni: this.userCache?.dni || '',
      nombre: this.userCache?.nombre || '',
      apellido: this.userCache?.apellido || '',
      email: this.userCache?.email || '',
      telefono: '', // Puedes agregar más campos según necesites
      direccion: ''
    };
  }

  // Obtener datos para encabezados de reportes
  getUserHeaderInfo(): any {
    return {
      usuario: this.userCache?.nombreCompleto || '',
      dni: this.userCache?.dni || '',
      rol: this.userCache?.rol || '',
      fecha: new Date().toLocaleDateString('es-ES')
    };
  }

  // Verificar si el usuario tiene permisos para una acción
  hasPermission(action: string): boolean {
    const rol = this.userCache?.rol;
    
    switch (action) {
      case 'crear':
        return rol === 'admin' || rol === 'supervisor';
      case 'editar':
        return rol === 'admin' || rol === 'supervisor' || rol === 'usuario';
      case 'eliminar':
        return rol === 'admin';
      case 'ver_reportes':
        return rol === 'admin' || rol === 'supervisor';
      default:
        return true;
    }
  }

  // Actualizar cache cuando el usuario cambie
  refreshCache(): void {
    this.loadUserCache();
  }

  // Limpiar cache al cerrar sesión
  clearCache(): void {
    this.userCache = null;
  }
}
