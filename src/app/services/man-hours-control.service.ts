import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ManHoursControl } from '../models/man-hours-control';

@Injectable({ providedIn: 'root' })
export class ManHoursControlService {
  private apiUrl = '/api/v1/man-hours-control';

  constructor(private http: HttpClient) {}

  getByPeriodo(anio: string, mes: string, dni?: string): Observable<ManHoursControl[]> {
    let params = new HttpParams().set('anio', anio).set('mes', mes);
    if (dni) params = params.set('dni', dni);
    return this.http.get<ManHoursControl[]>(this.apiUrl, { params });
  }

  generar(anio: string, mes: string, dni?: string): Observable<any> {
    let params = new HttpParams().set('anio', anio).set('mes', mes);
    if (dni) params = params.set('dni', dni);
    return this.http.post(`${this.apiUrl}/generar`, null, { params });
  }
}
