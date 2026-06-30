import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { environment } from '../environment';

export interface User {
  id: number;
  username: string;
  dni: string;
  email: string;
  nombre: string;
  apellido: string;
  rol: string;
  avatar?: string;
  fecha_registro: Date;
  ultimo_acceso: Date;
  activo: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private currentUserSubject: BehaviorSubject<User | null>;
  public currentUser$: Observable<User | null>;

  // Para usar el usuario en toda la aplicación
  private usuarioGlobal: User | null = null;

  private apiUrl = environment.apiUrl;
  private apiUrlCambio = environment.apiUrlChangePassword
  constructor(private http: HttpClient) {
    // Intentar cargar usuario desde localStorage
    const storedUser = localStorage.getItem('currentUser');

    this.currentUserSubject = new BehaviorSubject<User | null>(
      storedUser ? JSON.parse(storedUser) : null
    );
    this.currentUser$ = this.currentUserSubject.asObservable();

    const user = storedUser ? JSON.parse(storedUser) : null;
    // Guardar referencia global
    this.usuarioGlobal = user;
  }

  // ========== MÉTODOS DE AUTENTICACIÓN / USUARIO ACTUAL ==========
  getCurrentUser(): User | null {
    return this.currentUserSubject.value;
  }

  setCurrentUser(user: User): void {
    localStorage.setItem('currentUser', JSON.stringify(user));
    this.currentUserSubject.next(user);
  }

  clearCurrentUser(): void {
    localStorage.removeItem('currentUser');
    this.currentUserSubject.next(null);
  }

  getUserProfile(): Observable<User> {
    return this.http.get<User>(`${this.apiUrl}/user/profile`);
  }

  updateUserProfile(userData: Partial<User>): Observable<User> {
    return this.http.put<User>(`${this.apiUrl}/user/profile`, userData);
  }

  changePassword(oldPassword: string, newPassword: string): Observable<any> {
   const userId = this.getCurrentUser()?.id;  // Obtener el ID del usuario logueado
  return this.http.post(`${this.apiUrlCambio}/usuarios/change-password`, {
    userId: userId,
    oldPassword: oldPassword,
    newPassword: newPassword
  });
  }

  // ========== NUEVOS MÉTODOS PARA GESTIÓN DE USUARIOS (ADMIN) ==========

  /**
   * Obtiene todos los usuarios (para listados de administración)
   */
  getAllUsuarios(): Observable<User[]> {
    return this.http.get<User[]>(`${this.apiUrl}/api/v1/usuarios`);
  }

  /** Lista completa de usuarios — URL correcta relativa al proxy Nginx */
  getUsuariosList(): Observable<User[]> {
    return this.http.get<User[]>('/api/v1/usuarios');
  }

  /**
   * Obtiene un usuario por su ID
   */
  getUsuarioById(id: number): Observable<User> {
    return this.http.get<User>(`${this.apiUrl}/usuarios/${id}`);
  }

  /**
   * Obtiene un usuario por su DNI
   */
  getUsuarioByDni(dni: string): Observable<User> {
    return this.http.get<User>(`${this.apiUrl}/usuarios/dni/${dni}`);
  }

  /**
   * Crea un nuevo usuario (se espera que el backend hashee la contraseña)
   */
  createUsuario(usuario: Partial<User> & { password_hash: string }): Observable<User> {
    return this.http.post<User>(`${this.apiUrl}/usuarios`, usuario);
  }

  /**
   * Actualiza un usuario existente. Si se envía password_hash, se cambiará.
   */
  updateUsuario(id: number, usuario: Partial<User>): Observable<User> {
    return this.http.put<User>(`${this.apiUrl}/usuarios/${id}`, usuario);
  }

  /**
   * Elimina un usuario (opcional, según necesidades)
   */
  deleteUsuario(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/usuarios/${id}`);
  }

  // ========== MÉTODOS AUXILIARES EXISTENTES ==========
  // Método auxiliar para verificar roles
  hasRole(role: string): boolean {
    const user = this.getCurrentUser();
    return user ? user.rol === role : false;
  }

  // Método auxiliar para obtener nombre completo
  getFullName(): string {
    const user = this.getCurrentUser();
    return user ? `${user.nombre} ${user.apellido}` : 'Usuario';
  }

  


   // Obtener solo el nombre
  getNombre(): string {
    const user = this.getCurrentUser();
    return user ? user.nombre : '';
  }

  // Obtener solo el apellido
  getApellido(): string {
    const user = this.getCurrentUser();
    return user ? user.apellido : '';
  }

   // Guardar datos adicionales del usuario (para usar en diferentes componentes)
  saveUserData(key: string, value: any): void {
    const user = this.getCurrentUser();
    if (user) {
      // Crear un objeto extendido o usar localStorage específico
      localStorage.setItem(`user_${key}`, JSON.stringify(value));
    }
  }

}