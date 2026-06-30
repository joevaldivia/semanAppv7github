import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrlLogin        = '/api/v1';
  private tokenKey           = 'semanapp_token';
  private userKey            = 'semanapp_user';
  private workshopKey        = 'semanapp_workshop';
  private workshopTypeKey    = 'semanapp_workshop_type';
  private gerenteGerenciaKey = 'semanapp_gerente_gerencia';

  constructor(private http: HttpClient) {}

  login(username: string, password: string): Observable<any> {
    return this.http.post<any>(`${this.apiUrlLogin}/login`, { username, password })
      .pipe(
        tap(response => {
          if (response.success && response.token) {
            this.saveToken(response.token);
            localStorage.setItem(this.userKey, JSON.stringify(response.user));
          }
        }),
        catchError(error => {
          console.error('Login error:', error);
          return of({ success: false, message: 'Error en la autenticación' });
        })
      );
  }

  getWorkshop(): string {
    return localStorage.getItem(this.workshopKey) || '';
  }

  setWorkshop(workshop: string): void {
    if (workshop) {
      localStorage.setItem(this.workshopKey, workshop);
    } else {
      localStorage.removeItem(this.workshopKey);
    }
  }

  isCargoWorkshop(): boolean {
    return localStorage.getItem(this.workshopTypeKey) === 'cargo';
  }

  setWorkshopType(type: 'workshop' | 'cargo'): void {
    localStorage.setItem(this.workshopTypeKey, type);
  }

  logout(): void {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.userKey);
    localStorage.removeItem(this.workshopKey);
    localStorage.removeItem(this.workshopTypeKey);
    localStorage.removeItem(this.gerenteGerenciaKey);
    localStorage.removeItem('currentUser');
  }

  isLoggedIn(): boolean {
    return !!this.getToken();
  }

  getToken(): string | null {
    return localStorage.getItem(this.tokenKey);
  }

  saveToken(token: string): void {
    localStorage.setItem(this.tokenKey, token);
  }

  getStoredUser(): any {
    const user = localStorage.getItem(this.userKey);
    return user ? JSON.parse(user) : null;
  }

  isAdmin(): boolean {
    return this.getStoredUser()?.rol === 'admin';
  }

  isGerente(): boolean {
    return this.getStoredUser()?.rol === 'gerente';
  }

  /** True para admin o gerente — ambos ven todos los módulos */
  isAdminOrGerente(): boolean {
    return this.isAdmin() || this.isGerente();
  }

  /** Guarda la gerencia del gerente para filtrado en toda la app */
  setGerenteGerencia(gerencia: string): void {
    if (gerencia) {
      localStorage.setItem(this.gerenteGerenciaKey, gerencia);
    }
  }

  /** Devuelve la gerencia del gerente desde localStorage */
  getGerenteGerencia(): string {
    return localStorage.getItem(this.gerenteGerenciaKey) || '';
  }
}