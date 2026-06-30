import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { SeccionGerencia } from '../models/seccion-gerencia';

@Injectable({ providedIn: 'root' })
export class SeccionGerenciaService {

  private apiUrl = '/api/v1/secciones';
  private gerenciasUrl = '/api/v1/gerencias';

  constructor(private http: HttpClient) {}

  getAll(): Observable<SeccionGerencia[]> {
    return this.http.get<SeccionGerencia[]>(this.apiUrl);
  }

  getByGerenciaId(gerenciaId: number): Observable<SeccionGerencia[]> {
    return this.http.get<SeccionGerencia[]>(`/api/v1/gerencias/${gerenciaId}/secciones`);
  }

  create(gerenciaId: number, seccion: SeccionGerencia): Observable<SeccionGerencia> {
    return this.http.post<SeccionGerencia>(`${this.gerenciasUrl}/${gerenciaId}/secciones`, seccion);
  }

  update(id: number, seccion: SeccionGerencia): Observable<SeccionGerencia> {
    return this.http.put<SeccionGerencia>(`${this.apiUrl}/${id}`, seccion);
  }

  delete(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`, { responseType: 'text' });
  }
}
