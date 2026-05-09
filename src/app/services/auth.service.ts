import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { environment } from '../environment';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = environment.apiUrl;
  private apiUrlLogin = 'http://localhost:8080/api/v1';
  private tokenKey = 'semanapp_token';
  private userKey = 'semanapp_user';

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

  logout(): void {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.userKey);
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
}