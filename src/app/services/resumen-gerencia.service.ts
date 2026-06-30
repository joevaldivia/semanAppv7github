import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ResumenGerencia } from '../models/resumen-gerencia';

@Injectable({ providedIn: 'root' })
export class ResumenGerenciaService {
  private apiUrl = '/api/v1/resumen-gerencia';

  constructor(private http: HttpClient) {}

  getAll(): Observable<ResumenGerencia[]> {
    return this.http.get<ResumenGerencia[]>(this.apiUrl);
  }

  recalcular(anio: string, mes: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/recalcular`, null,
      { params: { anio, mes } }
    );
  }
}
